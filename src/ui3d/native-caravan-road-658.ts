import type {NativeControl,NativeRow} from './native-contract';
import type {Command,MaterialPile,Pawn,World} from '../sim/types';
import type {PackedFurniture} from '../sim/furniture-rules';
import type {AwayGroup} from '../sim/group-capture';
import {isCarePatient} from '../sim/affiliation';
import {drugPolicyFor265,effectiveDrugPolicies265} from '../sim/alcohol-policy-265';
import {caravanGearPeople658,caravanGearPiles658,caravanGearRefusal658} from '../sim/caravan-gear-658';
import {animalSpecies} from '../sim/animal-species';
import {ITEM_DEFINITIONS} from '../sim/items';
import {CARAVAN_NOT_MOVING_FACTOR_658,groupBodySize658,groupMovingNow658,groupVisibility261} from '../sim/caravan-incident-calculation-261';
import {sellable658,type SellableTrader658} from '../sim/sellable-items-658';
import {buildingLabels} from '../ui/building-labels';
import {STORAGE_FILTER_TREE,storageNodeLeaves} from '../ui/storage-filter-tree';

/** Schema 658: a caravan on the road. */
const number=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2});
/** CaravanVisibilityCalculator.Visibility with its explanation: the chance
 * factor of the ambushes, demands and meetings of the road. */
export function visibilityRow658(g:AwayGroup):NativeRow {
 const moving=groupMovingNow658(g),lines=[`Taille totale des corps : ${number.format(groupBodySize658(g))}.`,...moving?[]:[`La caravane n’avance pas : × ${Math.round(CARAVAN_NOT_MOVING_FACTOR_658*100)} %.`]];
 return {id:'group-visibility',label:'Visibilité',value:`${Math.round(groupVisibility261(g)*100)} %`,detail:lines.join(' '),hint:`Plus une caravane est visible, plus on la rencontre ou on l’attaque en route.\n${lines.join('\n')}`};
}
export interface AbandonUi658 {
 send(command:Command):Promise<unknown>;
 confirm(id:string,title:string,lines:readonly string[],apply:()=>Promise<unknown>):void;
 /** Asks for a whole number from 1 to `max`, starting at `max`. */
 count(id:string,title:string,question:string,max:number,apply:(count:number)=>Promise<unknown>):void;
}
const LOST='Ce qui est abandonné est perdu pour de bon.';
/** CaravanAbandonOrBanishUtility: the two buttons of a line of the Items tab. */
export function abandonControls658(groupId:number,thing:MaterialPile|PackedFurniture,label:string,ui:AbandonUi658):NativeControl[] {
 const pack='building'in thing,id=pack?thing.building.id:thing.id,count=pack?1:thing.quantity;if(thing.owner.type!=='inventory')return [];
 const order=(quantity:number)=>()=>ui.send({type:'caravan-abandon658',groupId,thingId:id,quantity});
 const all:NativeControl={id:`group-good-${id}-abandon`,label:count===1?'Abandonner':'Tout abandonner',icon:'banish',hint:`${count===1?'Laisser cet objet sur place.':'Laisser toute la pile sur place.'}\n${LOST}`,
  onActivate:()=>ui.confirm(`group-abandon-${id}`,'Abandonner',[`Abandonner ${label}${count===1?'':` ×${count}`} ?`,LOST],order(count))};
 if(count===1)return [all];
 return [all,{id:`group-good-${id}-abandon-some`,label:'Abandonner en partie…',hint:`Choisir combien laisser sur place.\n${LOST}`,onActivate:()=>ui.count(`group-abandon-some-${id}`,'Abandonner',`Combien laisser sur place : ${label} ? ${LOST}`,count,n=>order(n)())}];
}
const choose=(id:string,label:string,hint:string,options:readonly {value:string;label:string;disabled?:boolean}[],apply:(value:string)=>unknown):NativeControl=>
 ({id,label,hint,onActivate:()=>undefined,select:{value:'',options,onChange:async value=>{await apply(value);}}});
/** WITab_Caravan_Gear, on the line of each weapon and garment: who may take
 * it, why the others may not, and the way back to an inventory. */
export function gearControls658(groupId:number,g:AwayGroup,pile:MaterialPile,ui:Pick<AbandonUi658,'send'>):NativeControl[] {
 if(!caravanGearPiles658(g).includes(pile))return [];
 const used=pile.owner.type!=='inventory',holder='pawnId'in pile.owner?pile.owner.pawnId:undefined,people=caravanGearPeople658(g).filter(p=>!used||p.id!==holder);
 const options=people.map(p=>{const refusal=caravanGearRefusal658(g,pile,p);return {value:String(p.id),label:refusal?`${p.name} : ${refusal}`:p.name,...refusal?{disabled:true}:{}};});
 const controls:NativeControl[]=options.length?[choose(`group-good-${pile.id}-gear`,used?'Donner à…':'Équiper…','Un changement immédiat, sans travail. Ce qui ne va plus avec rejoint les bagages.',options,value=>ui.send({type:'caravan-gear658',groupId,pileId:pile.id,pawnId:Number(value)}))]:[];
 if(used)controls.push({id:`group-good-${pile.id}-stow`,label:'Remettre dans les bagages',onActivate:()=>ui.send({type:'caravan-gear658',groupId,pileId:pile.id,pawnId:null})});
 return controls;
}
/** Dialog_AssignCaravanDrugPolicies. */
export function drugPolicyControls658(groupId:number,world:Pick<World,'drugPolicies'|'schemaVersion'>,pawn:Pawn,ui:Pick<AbandonUi658,'send'>):NativeControl[] {
 if(world.schemaVersion<658||!isCarePatient(pawn))return [];
 const current=drugPolicyFor265(world,pawn);
 return [{id:`group-person-${pawn.id}-drugs`,label:`Drogues : ${current.name}`,hint:'Politique de drogues suivie en route.',onActivate:()=>undefined,
  select:{value:String(current.id),options:effectiveDrugPolicies265(world).map(p=>({value:String(p.id),label:p.name})),onChange:async value=>{await ui.send({type:'caravan-drug-policy658',groupId,pawnId:pawn.id,policyId:Number(value)});}}}];
}
/** Dialog_SellableItems: categories in Core's order, then people and animals. */
export function sellableRows658(trader:SellableTrader658,version:number,lines:readonly string[]=[]):NativeRow[] {
 const found=sellable658(trader,version),items=new Set<string>(found.items),compare=(a:string,b:string)=>a.localeCompare(b,'fr'),rows:NativeRow[]=lines.map((label,i)=>({id:`sellable-restock-${i}`,label,presentation:'plain',compact:true}));
 const section=(id:string,label:string,names:readonly string[])=>{
  if(!names.length)return;
  rows.push({id:`sellable-${id}`,label:`${label} · ${names.length}`,emphasis:'heading',presentation:'plain',compact:true});
  names.forEach((name,i)=>rows.push({id:`sellable-${id}-${i}`,label:name,presentation:'plain',compact:true}));
 };
 for(const node of STORAGE_FILTER_TREE){
  if(node.id==='buildings'){section(node.id,node.label,[...new Set(found.buildings.map(kind=>buildingLabels[kind]??kind))].sort(compare));continue;}
  section(node.id,node.label,storageNodeLeaves(node).flatMap(leaf=>leaf!=='furniture'&&items.has(leaf)?[ITEM_DEFINITIONS[leaf].label]:[]).sort(compare));
 }
 section('pawns','Personnes et animaux',[...found.people?['Prisonniers']:[],...found.animals.map(species=>animalSpecies(species).label).sort(compare)]);
 return rows;
}
/** Settlement_TraderTracker: the line under the title. */
export const restockLines658=(restock:{nextInTicks:number}|'never-visited'|'restocked'|undefined):string[]=>restock===undefined?[]
 :restock==='never-visited'?['Votre colonie n’a encore jamais visité ce comptoir.']:restock==='restocked'?['Le comptoir s’est réapprovisionné depuis votre dernière visite.']
 :[`Prochain réapprovisionnement dans ${new Intl.NumberFormat('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1}).format(restock.nextInTicks/6000)} jours.`];
