import type {NativeControl,NativeRow} from './native-contract';
import type {Command,World} from '../sim/types';
import type {PreparingGroup} from '../sim/group-capture';
import {forceDepartWarning658,lateJoinRefusal658,waitingGoods658} from '../sim/forming-caravan-658';
import {unloadsEverything658} from '../sim/unload-everything-658';
import {ITEM_DEFINITIONS,type ItemId} from '../sim/items';
import {localWorldGroups} from '../sim/world-map-context';
import {travelActorLabel256,travelPackLabel256} from '../ui/group-travel-readers-256';

/** Schema 658: CaravanFormingUtility.GetGizmos and ITab_Pawn_FormingCaravan. */
export interface FormingUi658 {
 send(command:Command):Promise<unknown>;
 /** A confirmation dialog: its title, its lines, then the order. */
 confirm(id:string,title:string,lines:readonly string[],apply:()=>Promise<unknown>):void;
}
const goodsText=(rows:readonly {item:ItemId;quantity:number}[])=>rows.map(r=>`${ITEM_DEFINITIONS[r.item].label} ×${r.quantity}`).join(', ');
type Forming={id:number;state:PreparingGroup};
/** Caravans of this map that can still be corrected. */
function formings(w:World):Forming[] {
 if(!unloadsEverything658(w.schemaVersion))return [];
 return localWorldGroups(w).filter(r=>'manifest'in r.state&&r.state.travelPreparation===true&&!!r.state.humanPreparation&&!r.retreat261).map(r=>({id:r.state.id,state:r.state as PreparingGroup}));
}
const holds=(g:PreparingGroup,id:number)=>g.memberIds.includes(id)||!!g.animalPreparation?.lines.some(l=>l.animalId===id);
/** GetForceDepartWarningMessage: what is not loaded, who stays, and with what. */
export function forcedDepartureLines658(w:World,g:PreparingGroup):string[] {
 const warning=forceDepartWarning658(w,g),lines=['La caravane part tout de suite, avec ce qu’elle a déjà chargé.'];
 if(warning.waiting.length)lines.push(`Pas encore chargé, donc laissé ici : ${goodsText(warning.waiting)}.`);
 if(warning.packs.length)lines.push(`Meubles laissés ici : ${warning.packs.map(id=>w.packed.find(p=>p.building.id===id)).filter(p=>!!p).map(p=>travelPackLabel256(p)).join(', ')}.`);
 if(warning.staying.length)lines.push(`Ne partiront pas, à terre ou en crise : ${warning.staying.map(s=>s.name).join(', ')}.`);
 if(warning.held.length)lines.push(`Ils gardent ce qu’ils portent : ${goodsText(warning.held)}.`);
 return lines;
}
function departControl(w:World,f:Forming,ui:FormingUi658):NativeControl|undefined {
 if(f.state.phase==='leaving')return;
 return {id:`forming-depart-${f.id}`,label:'Forcer le départ',hint:'Partir sans finir de charger. Les personnes à terre ou en crise restent.',onActivate:()=>ui.confirm(`forming-depart-${f.id}`,'Forcer le départ',forcedDepartureLines658(w,f.state),()=>ui.send({type:'forming-depart658',groupId:f.id}))};
}
/** Gizmos of a selected person or animal. */
export function formingPawnControls658(w:World,id:number,ui:FormingUi658):NativeControl[] {
 const all=formings(w);if(!all.length)return [];
 const own=all.find(f=>holds(f.state,id));
 if(own){
  const depart=departControl(w,own,ui);
  return [{id:'forming-cancel',label:'Annuler la caravane',icon:'clear-orders',hint:'Arrêter la formation. Chacun dépose ce qu’il a chargé.',onActivate:()=>ui.send({type:'group-cancel',groupId:own.id})},
   {id:'forming-remove',label:'Retirer de la caravane',hint:'La caravane se forme sans cette personne ou cet animal, qui dépose ce qu’il a chargé.',onActivate:()=>ui.send({type:'forming-remove658',groupId:own.id,pawnId:id})},...depart?[depart]:[]];
 }
 // AllSendablePawns: nobody who could not leave is offered the button.
 if(lateJoinRefusal658(w,id))return [];
 const add=(f:Forming)=>()=>ui.send({type:'forming-add658',groupId:f.id,pawnId:id}),hint='Rejoindre la caravane qui se forme sur cette carte.';
 if(all.length===1)return [{id:'forming-add',label:'Ajouter à la caravane',hint,onActivate:add(all[0]!)}];
 return [{id:'forming-add',label:'Ajouter à la caravane',hint,onActivate:()=>undefined,select:{value:'',options:all.map((f,i)=>({value:String(f.id),label:`Caravane ${i+1}`})),onChange:async value=>{const f=all.find(f=>String(f.id)===value);if(f)await add(f)();}}}];
}
/** ITab_Pawn_FormingCaravan.DoStatusMessage. */
const status=(g:PreparingGroup):string=>g.paused566?'En pause : un membre est en crise':g.phase==='gathering'?'Rassemblement des personnes et des animaux':g.phase==='loading'?'Chargement des biens':'En route vers la sortie de la carte';
/** Rows of the caravan's page: status, what is left to load, who can join. */
export function formingRows658(w:World,groupId:number,ui:FormingUi658):{rows:NativeRow[];controls:NativeControl[];removals:ReadonlyMap<number,NativeControl>} {
 const f=formings(w).find(f=>f.id===groupId);if(!f)return {rows:[],controls:[],removals:new Map()};
 const g=f.state,left=waitingGoods658(g),packs=g.bedrollLoading?.manifest.filter(r=>!r.loaded)??[],rows:NativeRow[]=[{id:'forming-status',label:'Formation',value:status(g)}];
 rows.push({id:'forming-left',label:'Reste à charger',value:left.length||packs.length?undefined:'Rien : tout est chargé',detail:left.length?goodsText(left):undefined});
 for(const line of packs){const pack=w.packed.find(p=>p.building.id===line.structureId);if(pack)rows.push({id:`forming-left-pack-${line.structureId}`,label:travelPackLabel256(pack),value:'À emporter'});}
 const candidates:{id:number;name:string}[]=[...w.pawns.filter(p=>p.state!=='dead').map(p=>({id:p.id,name:p.name})),...(w.wildlife?.animals??[]).filter(a=>!!a.domestic&&a.state!=='dead').map(a=>({id:a.id,name:travelActorLabel256(a)}))].filter(c=>!lateJoinRefusal658(w,c.id));
 const controls:NativeControl[]=[];
 if(candidates.length)controls.push({id:'forming-add',label:'Ajouter…',hint:'Une personne ou un animal de plus dans la caravane.',onActivate:()=>undefined,select:{value:'',options:candidates.map(c=>({value:String(c.id),label:c.name})),onChange:async value=>{const c=candidates.find(c=>String(c.id)===value);if(c)await ui.send({type:'forming-add658',groupId,pawnId:c.id});}}});
 const depart=departControl(w,f,ui);if(depart)controls.push(depart);
 const removals=new Map<number,NativeControl>();
 for(const id of [...g.memberIds,...g.animalPreparation?.lines.map(l=>l.animalId)??[]])removals.set(id,{id:`forming-remove-${id}`,label:'Retirer',hint:'La caravane se forme sans lui ; il dépose ce qu’il a chargé.',onActivate:()=>ui.send({type:'forming-remove658',groupId,pawnId:id})});
 return {rows,controls,removals};
}
