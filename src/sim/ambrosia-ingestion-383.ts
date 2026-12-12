import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {assignPileOwner,chemicalPiles383} from './pile-index.ts';
import {ambrosiaPolicyOf383,drugPolicyFor265,type BeerPolicy265} from './alcohol-policy-265.ts';
import {alcoholBodySize265,idleForChemicalJoy383} from './alcohol-ingestion-265.ts';
import {notifySocialDrugDesire392} from './chemical-desire-392.ts';
import {ingestAmbrosiaDose383} from './ambrosia-clinical-382.ts';
import {isColonist} from './affiliation.ts';
import {allowedAreaAllows} from './allowed-area-state.ts';
import {materialAllowedForPlayer256} from './material-permission-256.ts';
import {carrierOf} from './rescue-state.ts';
import {urgentMedicalTask} from './urgent-care.ts';
import {pawnBody} from './health-rules.ts';
import {reservedSource} from './materials.ts';
import {routeToJob} from './pathfinding.ts';
import {captureGroupMass} from './group-capture.ts';
import {planInventoryPickup,commitInventoryPickup} from './inventory-pickup.ts';
import {copyPileCondition} from './pile-condition.ts';
import {ticksUntilRot} from './food-preservation.ts';
import {assignmentAt} from './schedule.ts';
import {calendarTick} from './calendar.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {hashCombineInt,roundToInt,VerseRand} from './verse-rand.ts';
import {createMedicalRecord} from './injury-state.ts';
import {healthRandom,reconcilePawnHealth,updatePawnHealth} from './health.ts';
import {gainRecreation} from './recreation-rules.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,MaterialPile,NeedTask,Pawn,World} from './types.ts';

export type AmbrosiaReason383='ordered'|'addiction'|'scheduled'|'joy'|'inventory'|'binge';
type Eat=Extract<NeedTask,{kind:'eat'}>;
const f=Math.fround;
export const ambrosiaPile383=(p:MaterialPile|undefined):p is MaterialPile&{kind:'drug';item:'ambrosia'}=>!!p&&p.kind==='drug'&&p.item==='ambrosia'&&p.quantity>0;

/** Core's daily arrangement uses the actor's original ID when imported, a
 * separate seeded Rand and the local non-sleep timetable. It never consumes
 * the simulation's RNG. The shared world calendar is the local time owner. */
export function scheduledAmbrosiaDue383(p:Pawn,e:Readonly<BeerPolicy265>,civilCore:number,localHour:number,travelling=false,take:{lastTakenCore:number;timesTaken:number;day:number}|null=p.health?.ambrosia382?.take383??null):boolean {
 if(!e.allowScheduled||p.traits?.includes('teetotaler')||e.onlyIfMoodBelow<1&&p.mood>=e.onlyIfMoodBelow*100||e.onlyIfJoyBelow<1&&p.recreation.level>=e.onlyIfJoyBelow*100)return false;
 if(!take)return true;
 const day=Math.floor(civilCore/60000),today=take.day===day?take.timesTaken:0;
 let hours=0,before=0;
 const hour=Math.floor(localHour);
 if(travelling){hours=16;before=Math.max(0,Math.min(16,localHour-6));}
 else for(let i=0;i<24;i++)if(p.schedule[i]!=='sleep'){hours++;if(i<hour)before++;else if(i===hour)before+=localHour-hour;}
 const fraction=hours?f(before/hours):1;
 if(e.daysFrequency<1){
  const times=roundToInt(f(1/e.daysFrequency));if(today>=times)return false;
  const step=f(1/(times+1));let due=0;for(let i=0;i<times;i++)if(fraction>(i+1)*step-step*.5)due++;
  return today<due&&(!today||!hours||(civilCore-take.lastTakenCore)/(hours*2500)>=.6*step);
 }
 if(Math.abs(day-Math.floor(take.lastTakenCore/60000))<roundToInt(f(e.daysFrequency)))return false;
 return fraction>=new VerseRand(hashCombineInt(day,p.nativeHuman?.sourceThingId382??p.id)).rangeFloat(.1,.35);
}
const localHour=(world:World)=>((calendarTick(world)%6000+6000)%6000)/250;
const positiveDrugTrait383=(p:Pawn)=>p.traits?.includes('chemical-interest')||p.traits?.includes('chemical-fascination');
export function ambrosiaAddictionDue383(p:Pawn,e:Readonly<BeerPolicy265>):boolean {return !!(e.allowedForAddiction||positiveDrugTrait383(p))&&(p.health?.ambrosia382?.addiction?.need??1)<=f(.1);}
function choice(world:World,p:Pawn,e:Readonly<BeerPolicy265>,all:readonly MaterialPile[]):AmbrosiaReason383|undefined {
 if(ambrosiaAddictionDue383(p,e))return 'addiction';
 if(p.traits?.includes('teetotaler'))return;
 if(e.allowScheduled&&scheduledAmbrosiaDue383(p,e,effectiveCore297(world),localHour(world)))return 'scheduled';
 if(world.schemaVersion<394&&(e.allowedForJoy||positiveDrugTrait383(p)||all.some(q=>q.owner.type==='inventory'&&q.owner.pawnId===p.id&&q.quantity>0))&&!p.recreation.bored.chemical&&idleForChemicalJoy383(p)&&world.tick>=500&&p.hunger>20){
  const assignment=assignmentAt(world,p);
  if(assignment!=='work'&&assignment!=='sleep'&&p.recreation.level<(assignment==='anything'?35:95))return 'joy';
 }
 if(e.takeToInventory>0&&!e.allowScheduled&&idleForChemicalJoy383(p))return 'inventory';
}
function inventoryCount(all:readonly MaterialPile[],p:Pawn):number {let n=0;for(const pile of all)if(pile.owner.type==='inventory'&&pile.owner.pawnId===p.id)n+=pile.quantity;return n;}
function inventorySpace(world:World,p:Pawn,all:readonly MaterialPile[],reservedHandGrams=0):number {
 const held=world.piles.filter(q=>['inventory','equipment','apparel'].includes(q.owner.type)&&'pawnId'in q.owner&&q.owner.pawnId===p.id),packed=world.packed.filter(q=>q.owner.type==='inventory'&&q.owner.pawnId===p.id);
 const mass=captureGroupMass([p],held,true,world.schemaVersion,packed);if(!mass)return 0;
 return Math.max(0,Math.min(3-inventoryCount(all,p),Math.floor((mass.capacityGrams-mass.grams-reservedHandGrams)/100)));
}
function plan(world:World,p:Pawn,context:NeedContext,reason:AmbrosiaReason383,all:readonly MaterialPile[],policy:Readonly<BeerPolicy265>):{source:MaterialPile;task:Eat;path:Cell[]}|null|undefined {
 const wanted=reason==='inventory'?Math.min(policy.takeToInventory-inventoryCount(all,p),inventorySpace(world,p,all)):1;if(wanted<=0)return;
 const make=(source:MaterialPile,quantity:number):Eat=>({kind:'eat',ambrosiaReason383:reason,phase:'pickup',sourcePileId:source.id,carryPileId:null,quantity,progress:0,dining:null});
 if(reason!=='inventory'){
  const owned=all.find(q=>q.quantity>0&&q.owner.type==='inventory'&&q.owner.pawnId===p.id&&materialAllowedForPlayer256(q)&&ticksUntilRot(q,world.tick)>0);
  if(owned)return {source:owned,task:make(owned,1),path:[]};
 }
 if(reason==='joy'&&!policy.allowedForJoy&&!positiveDrugTrait383(p))return;
 const candidates=all.filter(q=>q.owner.type==='ground'&&materialAllowedForPlayer256(q)&&allowedAreaAllows(world,p,q.owner)&&!world.tiles[q.owner.z*world.width+q.owner.x]?.fogged&&q.quantity>reservedSource(world,q.id,p.id)&&ticksUntilRot(q,world.tick)>0);
 if(!candidates.length)return;
 const goals=new Set(candidates.map(q=>{const o=q.owner as Cell;return o.z*world.width+o.x;})),reach=context.search(goals);if(!reach)return null;
 let best:{source:MaterialPile;task:Eat;path:Cell[]}|undefined;
 for(const source of candidates){if(source.owner.type!=='ground')continue;const path=routeToJob(world,source.owner,reach,true);if(!path)continue;
  if(!best||path.length<best.path.length||path.length===best.path.length&&source.id<best.source.id)best={source,path,task:make(source,Math.min(wanted,source.quantity-reservedSource(world,source.id,p.id)))};
 }
 return best;
}
/** The same normal civil needs frontier as beer and the scheduled pill. The
 * already-owned pile index supplies candidates; there is no new census/tick. */
export function processAutomaticAmbrosia383(world:World,p:Pawn,context:NeedContext):boolean {
 if(world.schemaVersion<383||p.need||p.needCooldown>0||p.orders.active!==null||p.draft||!isColonist(p)||p.prisoner||p.visitor||p.raid||p.podRescue||p.state==='dead'||p.state==='downed'||p.state==='sleeping'||p.medicalSleep||p.health?.death||p.health?.body!==undefined||p.mental?.crisis)return false;
 const all=chemicalPiles383(world,'ambrosia');if(!all.length)return false;
 const policy=ambrosiaPolicyOf383(drugPolicyFor265(world,p)),reason=choice(world,p,policy,all);if(!reason)return false;
 if(carrierOf(world,p.id)||urgentMedicalTask(p,world)||p.interruptedCargo||p.burning||p.bombRefuge||p.heatRefuge||p.stun||p.melee||p.shooting)return false;
 const body=pawnBody(p);if(body.capacities.eating<=0||body.capacities.manipulation<=0)return false;
 const proposed=plan(world,p,context,reason,all,policy);if(proposed===null)return true;
 if(!proposed){p.needCooldown=20;return false;}
 if(proposed.task.quantity<proposed.source.quantity&&(world.piles.length>=32768||!Number.isSafeInteger(world.nextId+1)))return false;
 if(!context.release())return true;
 p.need=proposed.task;p.path=proposed.path;p.state='moving';p.planCooldown=0;p.needCooldown=0;return true;
}
export function completeAmbrosiaInventory383(world:World,p:Pawn,source:MaterialPile,task:Eat):boolean {
 if(task.ambrosiaReason383!=='inventory'||task.phase!=='pickup'||source.owner.type!=='ground'||!ambrosiaPile383(source))return false;
 const quantity=Math.min(task.quantity,inventorySpace(world,p,chemicalPiles383(world,'ambrosia')));if(quantity<1)return false;
 const pickup=planInventoryPickup(world,source,p.id,quantity);if(!pickup||!commitInventoryPickup(world,pickup))return false;
 p.need=null;p.path=[];p.state='idle';p.needCooldown=20;p.planCooldown=0;return true;
}
/** Core takes extra scheduled units before chewing. Our local contact can
 * transfer surplus at this same source; a separate second-pile route is not
 * manufactured. The remaining stock and foreign reservations stay original. */
export function restockAmbrosiaAtPickup383(world:World,p:Pawn,source:MaterialPile,task:Eat):void {
 if(task.ambrosiaReason383==='ordered'||task.ambrosiaReason383==='inventory'||source.owner.type!=='ground'||!ambrosiaPile383(source))return;
 // Schema 588: without a drug policy (prisoner, wild person) Core takes no extra unit.
 if(world.schemaVersion>=588&&!isColonist(p))return;
 const entry=ambrosiaPolicyOf383(drugPolicyFor265(world,p));if(!entry.allowScheduled||entry.takeToInventory<=0)return;
 const all=chemicalPiles383(world,'ambrosia'),held=inventoryCount(all,p);if(held>1)return;
 const count=Math.min(entry.takeToInventory-held,inventorySpace(world,p,all,100),source.quantity-reservedSource(world,source.id,p.id));if(count<1)return;
 const pickup=planInventoryPickup(world,source,p.id,count);if(pickup)commitInventoryPickup(world,pickup);
}
export function takeOwnedAmbrosia383(world:World,p:Pawn,source:MaterialPile,task:Eat):boolean {
 if(source.owner.type!=='inventory'||source.owner.pawnId!==p.id||task.quantity!==1||!ambrosiaPile383(source))return false;
 if(source.quantity===1){assignPileOwner(source,{type:'pawn',pawnId:p.id});task.carryPileId=source.id;}
 else {if(world.piles.length>=32768||!Number.isSafeInteger(world.nextId+1))return false;markPileContentWrite379(source).quantity--;const id=world.nextId++;appendPileEntries(world.piles,{id,item:'ambrosia',kind:'drug',quantity:1,owner:{type:'pawn',pawnId:p.id},...copyPileCondition(source)});task.carryPileId=id;}
 task.phase='choose-spot';p.path=[];p.state='moving';return true;
}
export function ingestAmbrosia383(world:World,p:Pawn):boolean {
 if(world.schemaVersion<383)throw Error('Future Ambrosia ingestion');
 if(p.health&&p.health.tick<world.tick)updatePawnHealth(world,p);
 p.health??=createMedicalRecord(world.tick);
 const acquired=ingestAmbrosiaDose383(p.health,alcoholBodySize265(p),effectiveCore297(world),()=>healthRandom(world));
 notifySocialDrugDesire392(p,world.schemaVersion);
 gainRecreation(p.recreation,'chemical',50);reconcilePawnHealth(world,p);return acquired;
}
