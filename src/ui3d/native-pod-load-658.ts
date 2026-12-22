/** Schema 658, Dialog_LoadTransporters: one window for the pods that stand on
 * touching launchers. People, animals, things by quantity and packed buildings
 * are chosen together, against the capacity of the whole group; the window also
 * shows the days of food and the visibility of those who leave. A second page
 * lists what is aboard and what is still to bring (ITab_ContentsTransporter). */
import type {Command,MaterialPile,Pawn,Structure,World} from '../sim/types.ts';
import type {WildAnimal} from '../sim/wildlife-state.ts';
import type {NativeControl,NativeGesture,NativeRow,NativeUiActions} from './native-contract.ts';
import {ITEM_DEFINITIONS} from '../sim/items.ts';
import {QUALITY_LABELS} from '../sim/equipment-rules.ts';
import {itemTitle} from '../lore/lore-text.ts';
import {animalBodySize} from '../sim/animal-life.ts';
import {caravanVisibility261} from '../sim/caravan-incident-calculation-261.ts';
import {estimateGroupTravel} from '../sim/group-travel-estimate.ts';
import {itemGrams409,podAlreadyOwned409,podMass409,podOriginTile658} from '../sim/transport-pods-409.ts';
import {podAnimalGrams658,podAnimalRefusal658,podCargoRefusal658,podPersonRefusal658} from '../sim/transport-freight-410.ts';
import {podPackOrderRefusal654} from '../sim/transport-pack-haul-654.ts';
import {podGroupOf658,podNeighbours658,planPodGroupLoad658} from '../sim/transport-group-658.ts';
import {POD_MASS_GRAMS_409} from '../sim/transport-pod-content-409.ts';
import {groupPackedMassGrams258} from '../sim/group-freight-mass-258.ts';
import {travelActorLabel256,travelAnimalNeeds256,travelPackLabel256} from '../ui/group-travel-readers-256.ts';
import {packedBuildingDetail654} from './native-post-extras-654.ts';
import {itemCard,buildingCard,infoControl} from './native-stat-card.ts';
import {adjustedCount} from './native-quantity.ts';

export interface PodLoadHost658 {
  world:()=>World;actions:NativeUiActions;
  send:(command:Command)=>Promise<void>;
  button:(id:string,label:string,action:(gesture?:NativeGesture)=>unknown,disabled?:boolean,active?:boolean,hint?:string)=>NativeControl;
  show:(title:string,rows:NativeRow[],controls?:NativeControl[])=>void;close:()=>void;
}
interface Draft {podId:number;pods:Set<number>;people:Set<number>;animals:Set<number>;items:Map<string,number>;packed:Set<number>;page:number;filter:string}
interface Goods {key:string;item:MaterialPile['item'];label:string;detail?:string;piles:MaterialPile[];total:number;grams:number}
const kg=(grams:number)=>`${(grams/1000).toLocaleString('fr-FR',{maximumFractionDigits:2})} kg`;
const near=(a:{x:number;z:number},b:{x:number;z:number})=>Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z));
const PAGE=20;

/** TransferableUtility: like stacks share one line; the nearest stacks give first. */
function goodsOf(world:World,pod:Structure):Goods[] {
  const queued=new Set((world.podLoadOrders410??[]).filter(o=>o.kind==='item').map(o=>o.id)),lines=new Map<string,Goods>();
  for(const pile of world.piles){
    if(pile.owner.type!=='ground'||queued.has(pile.id)||podCargoRefusal658(pile))continue;
    const grams=itemGrams409(pile.item,Number(world.schemaVersion));if(grams===undefined)continue;
    const quality=pile.book?.quality??pile.weapon?.quality??pile.apparel?.quality,health=pile.apparel?.hitPoints??pile.weapon?.hitPoints;
    const label=pile.book?pile.book.title:itemTitle(pile.item,ITEM_DEFINITIONS[pile.item].label);
    const detail=[quality&&QUALITY_LABELS[quality],health===undefined?undefined:`${health} PV`].filter(Boolean).join(' · ')||undefined;
    const key=`${pile.item}|${label}|${detail??''}`,line=lines.get(key);
    if(line){line.piles.push(pile);line.total+=pile.quantity;}else lines.set(key,{key,item:pile.item,label,detail,piles:[pile],total:pile.quantity,grams});
  }
  for(const line of lines.values())line.piles.sort((a,b)=>near(a.owner as {x:number;z:number},pod)-near(b.owner as {x:number;z:number},pod)||a.id-b.id);
  return [...lines.values()].sort((a,b)=>a.label.localeCompare(b.label,'fr')||a.key.localeCompare(b.key));
}
function pick(line:Goods,wanted:number):{pileId:number;quantity:number}[] {
  const taken:{pileId:number;quantity:number}[]=[];
  for(const pile of line.piles){if(wanted<=0)break;const quantity=Math.min(wanted,pile.quantity);taken.push({pileId:pile.id,quantity});wanted-=quantity;}
  return taken;
}

export function openPodLoad658(host:PodLoadHost658,podId:number):void {
  const world=host.world(),pod=world.structures.find(s=>s.id===podId&&s.kind==='transport-pod');
  if(!pod)throw Error('La capsule a disparu.');
  render(host,{podId,pods:new Set(podNeighbours658(world,pod).map(p=>p.id)),people:new Set(),animals:new Set(),items:new Map(),packed:new Set(),page:0,filter:''});
}
function render(host:PodLoadHost658,d:Draft):void {
  const world=host.world(),pod=world.structures.find(s=>s.id===d.podId&&s.kind==='transport-pod');
  if(!pod)throw Error('La capsule a disparu.');
  const again=()=>render(host,d),flip=(set:Set<number>,id:number)=>{if(!set.delete(id))set.add(id);again();};
  const neighbours=podNeighbours658(world,pod),version=Number(world.schemaVersion);
  for(const id of d.pods)if(!neighbours.some(p=>p.id===id))d.pods.delete(id);
  d.pods.add(pod.id);
  const goods=goodsOf(world,pod),byKey=new Map(goods.map(g=>[g.key,g]));
  for(const [key,n] of d.items){const line=byKey.get(key);if(!line)d.items.delete(key);else if(n>line.total)d.items.set(key,line.total);}
  const people=world.pawns.filter(p=>d.people.has(p.id)),beasts=(world.wildlife?.animals??[]).filter(a=>d.animals.has(a.id));
  const packs=world.packed.filter(p=>d.packed.has(p.building.id));
  const lines=[...d.items].map(([key,n])=>({line:byKey.get(key)!,n}));
  const held=[...d.pods].reduce((sum,id)=>{const c=world.structures.find(s=>s.id===id)?.podContents409;return sum+(c?podMass409(c,version)??0:0);},0);
  const personGrams=(p:Pawn)=>podMass409({people:[p],animals:[],piles:podAlreadyOwned409(world,p.id)},version)??0;
  const grams=held+people.reduce((n,p)=>n+personGrams(p),0)+beasts.reduce((n,a)=>n+podAnimalGrams658(world,a),0)
    +lines.reduce((n,l)=>n+l.line.grams*l.n,0)+packs.reduce((n,p)=>n+(groupPackedMassGrams258(p,version)??0),0);
  const capacity=d.pods.size*POD_MASS_GRAMS_409,over=grams>capacity;
  const rows:NativeRow[]=[{id:'pod-mass',label:'Masse',value:`${kg(grams)} / ${kg(capacity)}`,hint:over?'La charge dépasse ce que les capsules portent ensemble.':`${d.pods.size} capsule${d.pods.size>1?'s':''} de ${kg(POD_MASS_GRAMS_409)}, chargées et lancées ensemble.`}];
  if(people.length||beasts.length)rows.push(...travellersRows(world,people,beasts,lines));
  if(neighbours.length>1)rows.push({id:'pod-group',label:'Capsules du groupe',value:`${d.pods.size} / ${neighbours.length}`,controls:neighbours.map((p,i)=>
    host.button(`pod-group-${p.id}`,`Capsule ${i+1}`,()=>flip(d.pods,p.id),p.id===pod.id,d.pods.has(p.id),p.id===pod.id?'La capsule choisie fait toujours partie du chargement.':'Inclure ou laisser cette capsule voisine.'))});
  const queued=(kind:string,id:number)=>(world.podLoadOrders410??[]).some(o=>o.kind===kind&&o.id===id);
  for(const p of world.pawns){
    if(podPersonRefusal658(world,p)||queued('human',p.id))continue;
    rows.push({id:`pod-person-${p.id}`,label:p.name,value:kg(personGrams(p)),hint:[p.prisoner?'Prisonnier':undefined,p.state==='downed'?'À terre : quelqu’un l’amènera.':undefined].filter(Boolean).join(' · ')||undefined,
      controls:[host.button(`pod-person-${p.id}`,d.people.has(p.id)?'Choisi':'Choisir',()=>flip(d.people,p.id),false,d.people.has(p.id))]});
  }
  for(const a of world.wildlife?.animals??[]){
    if(!a.domestic||podAnimalRefusal658(a)||queued('animal',a.id))continue;
    rows.push({id:`pod-beast-${a.id}`,label:travelActorLabel256(a),value:kg(podAnimalGrams658(world,a)),hint:travelAnimalNeeds256(a),
      controls:[host.button(`pod-beast-${a.id}`,d.animals.has(a.id)?'Choisi':'Choisir',()=>flip(d.animals,a.id),false,d.animals.has(a.id))]});
  }
  if(goods.length>PAGE||d.filter)rows.push({id:'pod-filter',label:'Rechercher un objet',input:{value:d.filter,onCommit:text=>{d.filter=text.trim();d.page=0;again();return true;}}});
  const wanted=d.filter.toLocaleLowerCase('fr'),shown=goods.filter(g=>!wanted||g.label.toLocaleLowerCase('fr').includes(wanted)),pages=Math.max(1,Math.ceil(shown.length/PAGE));
  d.page=Math.min(d.page,pages-1);
  shown.slice(d.page*PAGE,d.page*PAGE+PAGE).forEach((line,index)=>{
    const id=`pod-goods-${index}`,value=d.items.get(line.key)??0,set=(n:number)=>{if(n)d.items.set(line.key,n);else d.items.delete(line.key);again();};
    const input:NonNullable<NativeRow['input']>={value:String(value),kind:'number',onCommit:text=>{const n=Number(text);if(text.trim()===''||!Number.isSafeInteger(n)||n<0||n>line.total)throw Error(`Entier de 0 à ${line.total} requis.`);set(n);return true;}};
    rows.push({id,label:`${line.label} · ${line.total}`,value:kg(line.grams),...line.detail?{detail:line.detail}:{},input,controls:[
      host.button(`${id}-none`,'<<',()=>set(0),!value,false,'Ne rien embarquer'),host.button(`${id}-less`,'−',g=>set(adjustedCount(value,-1,0,line.total,g)),!value),
      host.button(`${id}-more`,'+',g=>set(adjustedCount(value,1,0,line.total,g)),value>=line.total),host.button(`${id}-all`,'>>',()=>set(line.total),value>=line.total,false,'Tout embarquer'),
      infoControl(id,line.label,host.actions,()=>itemCard(line.item,undefined,line.piles[0]))]});
  });
  if(pages>1)rows.push({id:'pod-pages',label:'Objets',value:`${d.page+1} / ${pages}`,controls:[
    host.button('pod-prev','Précédents',()=>{d.page--;again();},d.page===0),host.button('pod-next','Suivants',()=>{d.page++;again();},d.page>=pages-1)]});
  for(const pack of world.packed){
    const id=pack.building.id;if(podPackOrderRefusal654(world,undefined,id)||queued('packed654',id))continue;
    const label=travelPackLabel256(pack),mass=groupPackedMassGrams258(pack,version);if(mass===undefined)continue;
    rows.push({id:`pod-pack-${id}`,label,value:kg(mass),detail:packedBuildingDetail654(pack.building,undefined,version)||undefined,
      controls:[host.button(`pod-pack-${id}`,d.packed.has(id)?'Choisi':'Choisir',()=>flip(d.packed,id),false,d.packed.has(id)),infoControl(`pod-pack-${id}`,label,host.actions,()=>buildingCard({...pack.building},world))]});
  }
  const accept=async()=>{
    const fresh=host.world(),podIds=neighbours.filter(p=>d.pods.has(p.id)).map(p=>p.id);
    const now=new Map(goodsOf(fresh,pod).map(g=>[g.key,g])),items=[...d.items].flatMap(([key,n])=>{const line=now.get(key);if(!line||line.total<n)throw Error('Une pile choisie n’est plus disponible en cette quantité.');return pick(line,n);});
    const choice={people:[...d.people],animals:[...d.animals],items,packed:[...d.packed]},plan=planPodGroupLoad658(fresh,podIds,choice);
    if(typeof plan==='string')throw Error(plan);
    await host.send({type:'pod-group-load658',podIds,...choice});
    host.close();
  };
  // CheckForErrors only warns about the travellers; the game asks nothing more.
  host.show(neighbours.length>1&&d.pods.size>1?'Charger les capsules':'Charger la capsule',rows,[
    host.button('pod-accept','Accepter',accept,over||!(people.length||beasts.length||lines.length||packs.length)),
    host.button('pod-reset','Réinitialiser',()=>openPodLoad658(host,d.podId))]);
}
/** DaysWorthOfFood and Visibility, as the header of the dialog shows them. */
function travellersRows(world:World,people:Pawn[],beasts:WildAnimal[],lines:readonly {line:Goods;n:number}[]):NativeRow[] {
  const rows:NativeRow[]=[],tile=podOriginTile658(world);
  if(tile!==undefined&&people.length){
    const items=[...lines.flatMap(({line,n})=>pick(line,n).map(p=>({...line.piles.find(x=>x.id===p.pileId)!,quantity:p.quantity}))),
      ...[...people,...beasts].flatMap(a=>podAlreadyOwned409(world,a.id)).filter(p=>p.owner.type==='inventory')];
    try{
      const food=estimateGroupTravel(world,{members:people,animals:beasts,items,route:[tile],mass:{grams:0,capacityGrams:1,carriers:[]}});
      if(food.ok)rows.push({id:'pod-food',label:'Jours de nourriture',value:food.foodDays>=600?'Illimités':`${food.foodDays.toLocaleString('fr-FR',{maximumFractionDigits:1})} j`,
        hint:food.warnings.includes('no-food')?'Aucune nourriture n’est emportée.':food.rotDays<food.foodDays?`Les vivres se gâtent en ${food.rotDays.toLocaleString('fr-FR',{maximumFractionDigits:1})} jours.`:undefined});
    }catch{/* No estimate for these travellers: the loading itself stays possible. */}
  }
  const size=people.length+beasts.reduce((n,a)=>n+animalBodySize(a),0);
  rows.push({id:'pod-visibility',label:'Visibilité',value:`${Math.round(caravanVisibility261(size,true)*100)} %`,hint:'Chance d’être repéré en route si les passagers forment une caravane à l’arrivée ; elle dépend du nombre et de la taille des voyageurs.'});
  return rows;
}

/** ITab_ContentsTransporter: what is aboard, then what is still to bring. */
export function podContentRows658(world:World,pod:Structure):NativeRow[] {
  const rows:NativeRow[]=[],group=podGroupOf658(world,pod),version=Number(world.schemaVersion);
  group.forEach((p,index)=>{
    const c=p.podContents409,name=group.length>1?`Capsule ${index+1} · `:'';
    if(!c)return;
    for(const person of c.people)rows.push({id:`pod-in-${p.id}-${person.id}`,label:`${name}${person.name}`,value:'À bord'});
    for(const animal of c.animals)rows.push({id:`pod-in-${p.id}-${animal.id}`,label:`${name}${travelActorLabel256(animal)}`,value:'À bord'});
    for(const pile of c.piles)if(pile.owner.type==='ground')rows.push({id:`pod-in-${p.id}-${pile.id}`,label:`${name}${itemTitle(pile.item,ITEM_DEFINITIONS[pile.item].label)}`,value:`× ${pile.quantity}`,hint:kg((itemGrams409(pile.item,version)??0)*pile.quantity)});
    for(const pack of c.packed654??[])rows.push({id:`pod-in-${p.id}-${pack.building.id}`,label:`${name}${travelPackLabel256(pack)}`,value:'À bord'});
  });
  const ids=new Set(group.map(p=>p.id));
  for(const order of world.podLoadOrders410??[]){
    if(!ids.has(order.podId))continue;
    const name=order.kind==='human'?world.pawns.find(p=>p.id===order.id)?.name??'Une personne':order.kind==='animal'?(()=>{const a=world.wildlife?.animals.find(x=>x.id===order.id);return a?travelActorLabel256(a):'Un animal';})()
      :order.kind==='packed654'?(()=>{const p=world.packed.find(x=>x.building.id===order.id);return p?travelPackLabel256(p):'Un meuble emballé';})():(()=>{const p=world.piles.find(x=>x.id===order.id);return p?itemTitle(p.item,ITEM_DEFINITIONS[p.item].label):'Une pile';})();
    rows.push({id:`pod-left-${order.podId}-${order.kind}-${order.id}`,label:name,value:order.kind==='item'?`Reste × ${order.remaining}`:'Attendu',hint:'Reste à charger.'});
  }
  return rows;
}
