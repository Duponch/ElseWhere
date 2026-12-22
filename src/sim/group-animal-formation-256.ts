import {assignPileOwner} from './pile-index.ts';
import {ropeCancelledFormation643} from './hitching-643.ts';
import {PEN_ANIMALS} from './animal-pens.ts';
import {isSchema263OrLater} from '../sim/schema-compatibility-257.ts';
import {notifyDuckFlightJob256} from './duck-flight-runtime-256.ts';
import {prospectiveHuman259} from './group-human-admission-259.ts';
import {healthRandom} from './health.ts';
import {cancelGroupPreparation} from './group-authority.ts';
import {captureGroupMass,formationHeldPile566} from './group-capture.ts';
import {groupCaravanPileMass256} from './group-caravan-mass-256.ts';
import type {World,Pawn,Cell} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {NeedContext} from './needs.ts';
import type {PreparingGroup,AwayGroup} from './group-capture.ts';
import type {GroupAnimalPreparation256,GroupAnimalPreparationLine256} from './group-animal-state-256.ts';
import {animalClaimed} from './animal-rest-state.ts';
import {animalBody} from './wildlife-health.ts';
import {slaughterContact} from './animal-slaughter.ts';
import {localWorldGroups,boundWorldGroup} from './world-map-context.ts';
import {animalFormationHold584,carryDownedAnimals584,isAnimalFormation584} from './group-animal-downed-584.ts';
import {endPetRescue415} from './animal-rescue-ledger-415.ts';
import {caravanAnimalsExit589,CARAVAN_ANIMAL_ARRIVAL_RADIUS_589,CARAVAN_ANIMAL_EXIT_SPREAD_589} from './caravan-animals-exit-589.ts';
import {busyFormationAnimal589} from './caravan-busy-animal-589.ts';
import {caravanPooledMass590,overEncumbered590,bestAnimalCarrier590} from './caravan-mass-590.ts';
const finished=(w:World,a:{motion?:{end:number}|null})=>!a.motion||a.motion.end<=w.tick;
export function groupAnimalPreparation(w:World,id:number):{group:PreparingGroup;line:GroupAnimalPreparationLine256}|undefined {
 for(const row of localWorldGroups(w)){const g=row.state;if(!('manifest'in g))continue;const line=g.animalPreparation?.lines.find(l=>l.animalId===id);if(line)return {group:g,line};}
 const g=w.group;if(g&&'manifest'in g){const line=g.animalPreparation?.lines.find(l=>l.animalId===id);if(line)return {group:g,line};}return;
}
/** Ids of every animal on a preparation line (the same lines as groupAnimalPreparation), read once per pass. */
export function groupAnimalPreparationIds256(w:World):Set<number> {
 const ids=new Set<number>(),add=(g:unknown)=>{if(g&&typeof g==='object'&&'manifest' in g)for(const l of (g as PreparingGroup).animalPreparation?.lines??[])ids.add(l.animalId);};
 for(const row of localWorldGroups(w))add(row.state);add(w.group);return ids;
}
/** Active services/captured edges are never erased to obtain an eligible animal. */
function animalFormationReason256(w:World,a:WildAnimal,preparing:boolean,ordinaryAdmission=false):string|undefined {
 if(w.schemaVersion<256||!w.wildlife?.animals.includes(a)||!a.domestic||a.state==='dead'||a.health?.death)return 'Animal domestique vivant et présent requis.';
 // Schema 589 (StartFormingCaravan ends its job; a colonist taming, training,
 // milking or shearing it stops): interruptBusyFormationAnimal589 at commit.
 const busy=ordinaryAdmission&&!preparing?busyFormationAnimal589(w,a):undefined;
 if(a.haul&&a.haul.phase!=='holding'&&!busy?.haul)return 'Cet animal doit terminer son transport local.';
 const held=groupAnimalPreparation(w,a.id);if(held&&(!preparing||held.group!==w.group))return 'Cet animal appartient déjà à une formation.';
 if(animalClaimed(w,a.id,preparing?held?.line.handlerId:busy?.handlerId)||a.burning||a.flee||a.threat||a.retaliation||a.strike||a.stun||a.predation||a.mating||a.exiting||a.manhunter||a.confusion||a.eggLay||a.exitFlight||(a.health?.foodPoisoning?.vomit||a.health?.cryptosleepSickness?.vomit||a.health?.toxicBuildup?.vomit||a.health?.toxicBuildup?.vomitRequestedAt!==undefined)||a.domestic.slaughter)return 'Cet animal doit terminer son activité ou son danger.';
 // Schema 584 (LordMaker.MakeNewLord ends the pawns' jobs): a walking, eating
 // or resting animal joins; interruptFormationAnimal584 ends that job.
 const ordinary=ordinaryAdmission&&(Number(w.schemaVersion)>=584?['idle','moving','eating','sleeping','hungry'].includes(a.state):a.state==='moving'&&a.wander?.job?.kind==='goto'&&!a.meal&&!a.animalRest)&&!a.flight&&!a.motion?.animalFlight&&!a.hiveJob;
 if(!preparing&&!ordinary&&(a.path.length||!finished(w,a)||!['idle','sleeping','downed'].includes(a.state)))return 'Cet animal doit terminer son déplacement.';
 return;
}
/** Historical admission, unloading and existing formations keep this contract. */
export function groupAnimalReason256(w:World,a:WildAnimal,preparing=false):string|undefined {return animalFormationReason256(w,a,preparing);}
/** New actual259/admission2 only. The existing ungathered line suppresses later
 * wandering decisions; the handler still waits for BOTH captured edges before
 * contact/gathering. No motion, health, service or dangerous task is cleared. */
export function groupAnimalFormationReason259(w:World,a:WildAnimal):string|undefined {return animalFormationReason256(w,a,false,Number(w.schemaVersion)>=584&&!w.group||(Number(w.schemaVersion)===259||Number(w.schemaVersion)===260||(Number(w.schemaVersion)===261||(Number(w.schemaVersion)===262||isSchema263OrLater(Number(w.schemaVersion)))))&&!w.group&&prospectiveHuman259(w));}
export function previewGroupAnimals256(w:World,ids:readonly number[],members:readonly Pawn[],reachable:(p:Pawn,c:Cell)=>boolean):{kind:'ready';animals:WildAnimal[];preparation?:GroupAnimalPreparation256}|{kind:'refused';reason:string} {
 if(!ids.length)return {kind:'ready',animals:[]};if(w.schemaVersion<256||!members.length||new Set(ids).size!==ids.length)return {kind:'refused',reason:'Sélection animale invalide.'};
 const animals:WildAnimal[]=[],lines:GroupAnimalPreparationLine256[]=[],carriers=new Set<number>();
 for(const id of ids){const a=w.wildlife?.animals.find(a=>a.id===id);if(!Number.isSafeInteger(id)||id<1||id>=w.nextId||!a)return {kind:'refused',reason:'Animal original absent.'};const reason=groupAnimalFormationReason259(w,a);if(reason)return {kind:'refused',reason};
  // Schema 566 (LordToil_PrepareCaravan_GatherAnimals): every colonist
  // gathers animals; the least busy reachable member leads the next one.
  const order=w.schemaVersion>=566?[...members].sort((x,y)=>lines.filter(l=>l.handlerId===x.id).length-lines.filter(l=>l.handlerId===y.id).length):members;
  const carry=a.state==='downed'||animalBody(a).capacities.moving<=0,handler=order.find(p=>(!carry||!carriers.has(p.id))&&reachable(p,a));if(!handler)return {kind:'refused',reason:'Un conducteur accessible est requis pour chaque animal ; chaque patient doit avoir son propre porteur.'};
  if(carry)carriers.add(handler.id);animals.push(a);lines.push({animalId:id,handlerId:handler.id,mode:carry?'carry':'lead',gathered:false});
 }
 return {kind:'ready',animals,preparation:{revision:1,lines}};
}
export function groupAnimalCarrier256(w:World,id:number):Pawn|undefined {const held=groupAnimalPreparation(w,id);return held?.line.mode==='carry'&&held.line.gathered?w.pawns.find(p=>p.id===held.line.handlerId):undefined;}
function followCarrier256(a:WildAnimal,p:Pawn):void {a.x=p.x;a.z=p.z;a.path=[];if(p.motion){a.motion={...p.motion,from:{...p.motion.from},to:{...p.motion.to},...p.motion.stagger?{stagger:p.motion.stagger.map(s=>({...s}))}:{},...p.motion.stuns?{stuns:p.motion.stuns.map(s=>({...s}))}:{}};delete a.motion.snowEntryPending;}else delete a.motion;}
/** Same effect as syncGroupCarriedAnimals256 for one pawn, reading only the
 * group lines it handles: an animal follows only when this pawn is its carrier. */
export function syncGroupAnimalsCarriedBy256(w:World,p:Pawn):void {
 const visit=(g:unknown)=>{
  if(!g||typeof g!=='object'||!('manifest'in g))return;
  for(const l of (g as PreparingGroup).animalPreparation?.lines??[])if(l.mode==='carry'&&l.gathered&&l.handlerId===p.id&&groupAnimalCarrier256(w,l.animalId)===p){
   const a=w.wildlife?.animals.find(a=>a.id===l.animalId);if(a)followCarrier256(a,p);
  }
 };
 const groups=localWorldGroups(w);for(const row of groups)visit(row.state);visit(w.group);
}
export function syncGroupCarriedAnimals256(w:World,p:Pawn):void {
 for(const a of w.wildlife?.animals??[])if(groupAnimalCarrier256(w,a.id)===p)followCarrier256(a,p);
}
/** Same effect and order as syncGroupCarriedAnimals256 for every pawn in turn.
 * An animal's carrier depends only on group preparation lines and the pawn
 * list, which these updates never change, so it is resolved once per animal
 * instead of once per (pawn, animal) pair. */
export function syncAllGroupCarriedAnimals256(w:World):void {
 const animals=w.wildlife?.animals;if(!animals?.length)return;
 let byCarrier:Map<Pawn,WildAnimal[]>|undefined;
 for(const a of animals){const carrier=groupAnimalCarrier256(w,a.id);if(!carrier)continue;byCarrier??=new Map();const list=byCarrier.get(carrier);if(list)list.push(a);else byCarrier.set(carrier,[a]);}
 if(!byCarrier)return;
 for(const p of w.pawns){const list=byCarrier.get(p);if(list)for(const a of list)followCarrier256(a,p);}
}
/** Runs inside the existing human group intent, before meeting/loading/exit.
 * No waypoint or carrying link is acquired until both original edges finish. */
/** Schema 566: gathered animals wait at the meeting point during loading. */
export const GATHERED_ANIMALS_WAIT_SCHEMA_566=566;
export function processGroupAnimalHandler256(w:World,g:PreparingGroup,p:Pawn,ctx:NeedContext):boolean {
 const lines=g.animalPreparation?.lines.filter(l=>l.handlerId===p.id)??[];for(const line of lines){const a=w.wildlife?.animals.find(a=>a.id===line.animalId);
  if(isAnimalFormation584(w.schemaVersion)){
   // Schema 584: a passing state waits, a downed animal is carried.
   const hold=animalFormationHold584(w,a);if(hold==='cancel'){cancelGroupPreparation(w);return true;}
   if(line.mode==='lead'&&(a!.state==='downed'||animalBody(a!).capacities.moving<=0)){if(!carryDownedAnimals584(w,g)){cancelGroupPreparation(w);return true;}continue;}
   if(hold==='wait')continue;
  }else if(!a||groupAnimalReason256(w,a,true)||line.mode==='lead'&&(a.state==='downed'||animalBody(a).capacities.moving<=0)){cancelGroupPreparation(w);return true;}
  if(!a){cancelGroupPreparation(w);return true;}
  if(!line.gathered){if(!finished(w,p)||p.moveCooldown>0)return true;if(!slaughterContact(w,p,a)){ctx.move(a,false);return true;}if(!finished(w,a))return true;
   delete a.animalThermalRefuge288;line.gathered=true;notifyDuckFlightJob256(w,a,'other',()=>healthRandom(w));a.path=[];delete a.animalRest;delete a.meal;if(line.mode==='carry')syncGroupCarriedAnimals256(w,p);
  }
  if(line.mode==='carry')syncGroupCarriedAnimals256(w,p);
  // Schema 589: the animal walks to the exit spot by itself; its handler goes on to its exit cell.
  else if(caravanAnimalsExit589(w,g))continue;
  else if(w.schemaVersion>=GATHERED_ANIMALS_WAIT_SCHEMA_566){
   // Schema 566: while the items are gathered the animal waits at the meeting
   // point and its handler loads freely; otherwise a handler too far from
   // its animal walks back to it (Core ropers go to the animal).
   if(g.phase!=='loading'&&Math.hypot(p.x-a.x,p.z-a.z)>8){if(!finished(w,p)||p.moveCooldown>0)return true;ctx.move(a,false);return true;}
  }
  else if(Math.hypot(p.x-a.x,p.z-a.z)>8){p.path=[];p.state='idle';return true;}
 }return false;
}
export interface GroupAnimalMove256 {route(a:WildAnimal,goals:Cell[]):Cell[]|null|undefined;move(a:WildAnimal):void;free(c:Cell):boolean}
/** Called by the existing wildlife pass AFTER clinical/need evolution, before
 * downed/moving/task fallbacks. route spends that pass's one shared search. */
export function processGroupAnimalOnMap256(w:World,a:WildAnimal,c:GroupAnimalMove256):boolean {
 const held=groupAnimalPreparation(w,a.id);if(!held||a.burning||a.flee||a.threat||a.retaliation||a.strike||a.stun||a.manhunter||(a.health?.foodPoisoning?.vomit||a.health?.cryptosleepSickness?.vomit||a.health?.toxicBuildup?.vomit||a.health?.toxicBuildup?.vomitRequestedAt!==undefined))return false;const {line}=held,p=w.pawns.find(p=>p.id===line.handlerId);if(!p)return false;
 if(!line.gathered)return true;if(a.state==='downed'&&line.mode==='lead')return true;if(line.mode==='carry'){syncGroupCarriedAnimals256(w,p);return true;}
 if(!finished(w,a))return true;
 // Schema 566 (LordToil_PrepareCaravan_GatherItems): a gathered animal waits
 // at the meeting point (PrepareCaravan_Wait) while the colonists load.
 const wait=w.schemaVersion>=GATHERED_ANIMALS_WAIT_SCHEMA_566&&held.group.phase==='loading';
 // Schema 589 (CollectAnimals, Leave): a fixed goal around the handler's exit
 // cell, so the animal routes once instead of at every step of its handler.
 const exit=caravanAnimalsExit589(w,held.group)?held.group.exits.find(e=>e.pawnId===line.handlerId)?.cell:undefined;
 const target:Cell=exit??(wait?held.group.rendezvous:p),radius=exit?CARAVAN_ANIMAL_EXIT_SPREAD_589:wait?2:1;
 if(exit||wait?Math.max(Math.abs(a.x-target.x),Math.abs(a.z-target.z))<=radius:Math.hypot(a.x-p.x,a.z-p.z)<=1.5){a.path=[];a.state='idle';return true;}
 const goals:Cell[]=[];for(let dz=-radius;dz<=radius;dz++)for(let dx=-radius;dx<=radius;dx++){const cell={x:target.x+dx,z:target.z+dz};if((!exit||cell.x>=0&&cell.z>=0&&cell.x<w.width&&cell.z<w.height)&&c.free(cell))goals.push(cell);}
 if(a.path.length){const end=a.path[a.path.length-1]!;if(!goals.some(c=>c.x===end.x&&c.z===end.z))a.path=[];}
 if(!a.path.length){const route=c.route(a,goals);if(route===null)return true;if(!route)return true;a.path=route;}
 if(a.path.length)c.move(a);return true;
}
export function groupAnimalsReadyForDeparture256(w:World,g:PreparingGroup):boolean {
 const leave=caravanAnimalsExit589(w,g);
 return !g.animalPreparation||g.animalPreparation.lines.every(l=>{const a=w.wildlife?.animals.find(a=>a.id===l.animalId),p=w.pawns.find(p=>p.id===l.handlerId);if(!a||!p||!l.gathered||groupAnimalReason256(w,a,true)||!finished(w,a)||!finished(w,p)||a.path.length)return false;
  if(l.mode==='carry')return a.x===p.x&&a.z===p.z;
  // Schema 589 (CheckArrived): within 10 cells of the exit spot, not of the handler.
  const exit=leave?g.exits.find(e=>e.pawnId===l.handlerId)?.cell:undefined;
  return exit?Math.hypot(a.x-exit.x,a.z-exit.z)<=CARAVAN_ANIMAL_ARRIVAL_RADIUS_589:Math.hypot(a.x-p.x,a.z-p.z)<=1.5;});
}
/** Cancellation releases future intent only. A carried original retains its
 * captured edge; it is neither teleported to its from-cell nor healed. */
export function releaseGroupAnimals256(w:World,g:PreparingGroup):void {if(!g.animalPreparation)return;ropeCancelledFormation643(w,g,a=>PEN_ANIMALS.includes(a.species));for(const p of w.pawns)syncGroupCarriedAnimals256(w,p);for(const l of g.animalPreparation.lines){const a=w.wildlife?.animals.find(a=>a.id===l.animalId);if(a){a.path=[];a.nextDecision=w.tick;}}}

export function processGroupAnimalDelivery256(w:World,g:PreparingGroup,p:Pawn,ctx:NeedContext):boolean {
 const line=g.manifest.slice(0,g.cursor).find(l=>l.animalCarrierId!==undefined&&!l.deliveredToAnimal&&l.carrierId===p.id);if(!line)return false;
 const a=w.wildlife?.animals.find(a=>a.id===line.animalCarrierId),pile=w.piles.find(i=>i.id===line.carriedPileId);
 // Schema 584: the delivery waits while the pack animal fights, flees or is tended.
 if(isAnimalFormation584(w.schemaVersion)&&a&&animalFormationHold584(w,a)==='wait'&&pile)return false;
 if(!a||groupAnimalReason256(w,a,true)||!pile||pile.owner.type!=='inventory'||pile.owner.pawnId!==p.id||pile.item!==line.item||pile.quantity!==line.quantity){cancelGroupPreparation(w);return true;}
 if(!finished(w,p)||p.moveCooldown>0)return true;if(!slaughterContact(w,p,a)){ctx.move(a,false);return true;}if(!finished(w,a))return true;
 const allAnimals=g.animalPreparation!.lines.map(l=>w.wildlife!.animals.find(a=>a.id===l.animalId)!),ids=new Set([...g.memberIds,...allAnimals.map(a=>a.id)]),items=w.piles.filter(p=>'pawnId'in p.owner&&ids.has(p.owner.pawnId)&&!formationHeldPile566(w,p)),mass=captureGroupMass(w.pawns.filter(p=>g.memberIds.includes(p.id)),items,!!g.freight,w.schemaVersion,w.packed.filter(p=>p.owner.type==='inventory'&&ids.has(p.owner.pawnId)),allAnimals,w),carrier=mass?.carriers.find(p=>p.pawnId===a.id),unit=groupCaravanPileMass256(pile,!!g.freight,w.schemaVersion,w);if(!carrier||unit===undefined||!caravanPooledMass590(w.schemaVersion)&&carrier.grams+pile.quantity*unit>carrier.capacityGrams){cancelGroupPreparation(w);return true;}
 // Schema 590 (IsUsableCarrier at contact, then FindCarrier): an over-encumbered
 // animal takes nothing more; the stack goes to the best other pack animal,
 // else stays with its hauler.
 if(caravanPooledMass590(w.schemaVersion)&&overEncumbered590(carrier)){
  const other=bestAnimalCarrier590(mass!.carriers.filter(c=>{const x=allAnimals.find(x=>x.id===c.pawnId);return !!x&&x.id!==a.id&&x.state!=='downed'&&!x.burning;}));
  if(other)line.animalCarrierId=other.pawnId;else{delete line.animalCarrierId;p.path=[];p.state='idle';}
  return true;
 }
 assignPileOwner(pile,{type:'inventory',pawnId:a.id});line.deliveredToAnimal=true;p.path=[];p.state='idle';return true;
}
export const pendingGroupAnimalDeliveries256=(g:PreparingGroup):boolean=>g.manifest.slice(0,g.cursor).some(l=>l.animalCarrierId!==undefined&&!l.deliveredToAnimal);

export function groupAnimalChoices256(w:World):readonly {animal:WildAnimal;ok:boolean;reason?:string}[] {return (w.wildlife?.animals??[]).filter(a=>!!a.domestic&&a.state!=='dead').map(animal=>{const reason=w.group?'Un groupe est déjà engagé.':groupAnimalFormationReason259(w,animal);return {animal,ok:!reason,...reason?{reason}:{}};});}
export function groupAnimalClaimed256(w:World,id:number,exceptPawn?:number):boolean {
 for(const row of localWorldGroups(w)){const g=row.state;if('manifest'in g){const l=g.animalPreparation?.lines.find(l=>l.animalId===id);if(l&&l.handlerId!==exceptPawn)return true;}else if(g.phase==='unloading'&&Number(w.schemaVersion)<658&&g.animalIds?.includes(id)&&!(exceptPawn!==undefined&&g.memberIds.includes(exceptPawn)))return true;}return false;
}
/** Schema 584: the formation ends the animal's own job (meal, rest, walk);
 * a motion edge in progress finishes in place, nothing is healed or moved. */
export function interruptFormationAnimal584(w:World,a:WildAnimal):void {
 if(Number(w.schemaVersion)<584)return;
 // A rescue it leads ends too, its patient laid down where it is.
 for(const task of [...w.wildlife?.petRescues415??[]])if(task.animalId===a.id)endPetRescue415(w,task);
 a.path=[];delete a.meal;delete a.animalRest;delete a.animalAreaReturn287;if(a.wander)delete a.wander.job;
 if(a.state==='eating'||a.state==='hungry'||a.state==='moving')a.state=finished(w,a)?'idle':'moving';
 a.nextDecision=w.tick;
}
