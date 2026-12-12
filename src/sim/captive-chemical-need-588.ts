/** Schema 588: JobGiver_SatisfyChemicalNeed for prisoners and wild people.
 *
 * Core puts this job giver in the prisoner's needs sorter (Humanlike,
 * ThinkNode_ConditionalPrisoner) and in MainWildManBehaviorCore. A chemical
 * need at Desire or Withdrawal (level 0.1 or less) is satisfied, lowest level
 * first: a dose of that chemical from the person's own inventory, else the
 * closest reachable one on the map. Neither a prisoner nor a wild person has
 * a drug policy (Pawn_DrugPolicyTracker exists only for the player's faction);
 * an arrested colonist keeps its own. Forbidden marks do not stop them
 * (ForbidUtility.CaresAboutForbidden is false for a prisoner held on a home
 * map; a person without faction reads no faction's forbidden mark). The dose
 * is a real reserved pile, carried and ingested by the existing ingestion
 * task, one unit (IngestAndTakeToInventoryJob without drug policy).
 *
 * Elsewhere's needs owner runs food and sleep first, as for colonists; Core's
 * sorter would put this need (9.25) before tiredness (8). A prisoner reaches
 * only its own room (prisonerAllowedCell), like its food. */
import {isCaptiveChemical588} from './captive-addictions-588.ts';
import {isWildHuman470} from './wild-man-state-470.ts';
import {isColonist} from './affiliation.ts';
import {CORE_DRUGS_395,coreDrugInVersion395,type CoreDrug395} from './core-drugs-395.ts';
import {ambrosiaPolicyOf383,coreDrugPolicyOf395,drugPolicyFor265} from './alcohol-policy-265.ts';
import {beerAllowedForAddiction392} from './alcohol-ingestion-265.ts';
import {chemicalDesireDegree392} from './chemical-desire-392.ts';
import {assignPileOwner,chemicalPiles383,coreDrugPiles395} from './pile-index.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {copyPileCondition} from './pile-condition.ts';
import {capturePrisonTopology,prisonerAllowedCell} from './prison-space.ts';
import {reservedSource} from './materials.ts';
import {cellIndex,interactionGoals,routeToJob} from './pathfinding.ts';
import {ticksUntilRot} from './food-preservation.ts';
import {pawnBody} from './health-rules.ts';
import {carrierOf} from './rescue-state.ts';
import {urgentMedicalTask} from './urgent-care.ts';
import type {RoomTopology} from './room-topology.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,MaterialPile,NeedTask,Pawn,World} from './types.ts';

type Eat=Extract<NeedTask,{kind:'eat'}>;
type Chemical588='alcohol'|'ambrosia'|'go-juice'|'luciferium'|'psychite'|'smokeleaf'|'wake-up';
/** Core NeedDef order (Chemical_Alcohol ... Chemical_WakeUp), the stable
 * order of equal levels in tmpChemicalNeeds.SortBy(CurLevel). */
const NEED_ORDER_588:readonly Chemical588[]=['alcohol','ambrosia','go-juice','luciferium','psychite','smokeleaf','wake-up'];
const CORE_CHEMICALS_588=['go-juice','luciferium','psychite','smokeleaf','wake-up'] as const;
const f=Math.fround;

/** A prisoner held (not released) or a wild person, from schema 588. */
export function captiveChemicalActor588(world:Pick<World,'schemaVersion'>,p:Pawn):boolean {
 return isCaptiveChemical588(world.schemaVersion)&&(p.prisoner?p.prisoner.releasedAt===undefined:isWildHuman470(p));
}
/** The ingestion task this provider admits for that person. */
export function captiveAddictionIntake588(world:Pick<World,'schemaVersion'>,p:Pawn,task:Eat):boolean {
 return captiveChemicalActor588(world,p)&&(task.alcoholReason==='addiction'||task.ambrosiaReason383==='addiction'||task.coreDrug395?.reason==='addiction');
}
/** Need_Chemical.CurCategory <= Desire, lowest level first. */
function wantedChemicals588(p:Pawn):Chemical588[] {
 const h=p.health;if(!h)return [];
 const wanted:{chemical:Chemical588;level:number}[]=[];
 const add=(chemical:Chemical588,level:number|null|undefined)=>{if(level!==undefined&&level!==null&&level<=f(.1))wanted.push({chemical,level});};
 add('alcohol',h.alcohol?.addiction?.need);
 add('ambrosia',h.ambrosia382?.addiction?.need);
 const core=h.drugs395?.addictions;
 if(core)for(const chemical of CORE_CHEMICALS_588)add(chemical,core[chemical]?.need);
 if(wanted.length>1)wanted.sort((a,b)=>a.level-b.level||NEED_ORDER_588.indexOf(a.chemical)-NEED_ORDER_588.indexOf(b.chemical));
 return wanted.map(w=>w.chemical);
}
/** DrugValidator's chemical and drug policy tests (the policy only for a
 * person of the player's faction: DrugDesire above zero overrides it). */
function chemicalDose588(world:World,p:Pawn,chemical:Chemical588,pile:MaterialPile):boolean {
 if(pile.quantity<=0)return false;
 const policy=isColonist(p)?drugPolicyFor265(world,p):undefined,desire=chemicalDesireDegree392(p)>0;
 if(chemical==='alcohol')return pile.kind==='beer'&&pile.item==='beer'&&(!policy||beerAllowedForAddiction392(p,policy.beer,world.schemaVersion));
 if(chemical==='ambrosia')return pile.kind==='drug'&&pile.item==='ambrosia'&&ticksUntilRot(pile,world.tick)>0&&(!policy||desire||ambrosiaPolicyOf383(policy).allowedForAddiction);
 if(pile.kind!=='drug'||!coreDrugInVersion395(pile.item,world.schemaVersion)||CORE_DRUGS_395[pile.item].chemical!==chemical)return false;
 return !policy||desire||coreDrugPolicyOf395(policy,pile.item).allowedForAddiction;
}
const sourcesOf=(world:World,chemical:Chemical588):readonly MaterialPile[]=>
 chemical==='alcohol'?chemicalPiles383(world,'beer'):chemical==='ambrosia'?chemicalPiles383(world,'ambrosia'):coreDrugPiles395(world);
function intake(source:MaterialPile,chemical:Chemical588):Eat {
 const base={kind:'eat' as const,phase:'pickup' as const,sourcePileId:source.id,carryPileId:null,quantity:1,progress:0,dining:null};
 return chemical==='alcohol'?{...base,alcoholReason:'addiction'}:chemical==='ambrosia'?{...base,ambrosiaReason383:'addiction'}
  :{...base,coreDrug395:{item:source.item as CoreDrug395,reason:'addiction'}};
}
/** Inventory first (Pawn_InventoryTracker order), then the closest reachable
 * unreserved spawned dose. 'pending' waits for this tick's search budget. */
function findDose588(world:World,p:Pawn,context:NeedContext,chemical:Chemical588,topology:()=>RoomTopology|undefined):{source:MaterialPile;path:Cell[]}|'pending'|undefined {
 const all=sourcesOf(world,chemical);
 if(!all.length)return;
 const owned=all.find(pile=>pile.owner.type==='inventory'&&pile.owner.pawnId===p.id&&chemicalDose588(world,p,chemical,pile));
 if(owned)return {source:owned,path:[]};
 const ground=all.filter(pile=>{
  const o=pile.owner;if(o.type!=='ground'||world.tiles[cellIndex(world,o.x,o.z)]?.fogged)return false;
  if(p.prisoner&&!prisonerAllowedCell(world,p,o,topology()))return false;
  return pile.quantity>reservedSource(world,pile.id,p.id)&&chemicalDose588(world,p,chemical,pile);
 });
 if(!ground.length)return;
 const reach=context.search(interactionGoals(world,ground.map(pile=>pile.owner as Cell)));if(!reach)return 'pending';
 let best:{source:MaterialPile;path:Cell[]}|undefined,distance=Infinity;
 for(const source of ground){
  const o=source.owner as Cell,d=(o.x-p.x)**2+(o.z-p.z)**2;if(d>=distance)continue;
  const path=routeToJob(world,o,reach,true);if(path){distance=d;best={source,path};}
 }
 return best;
}
/** Called by the prisoner and wild person owners after their ordinary needs.
 * Returns true when it admitted a dose or waits for navigation. */
export function processCaptiveChemicalNeed588(world:World,p:Pawn,context:NeedContext):boolean {
 if(!captiveChemicalActor588(world,p)||p.need||p.needCooldown>0)return false;
 const wanted=wantedChemicals588(p);if(!wanted.length)return false;
 if(p.orders.active!==null||p.draft||p.state==='dead'||p.state==='downed'||p.state==='sleeping'||p.medicalSleep||p.health?.death||p.health?.body!==undefined
  ||p.mental?.crisis||p.stun||p.burning||p.interruptedCargo||carrierOf(world,p.id)||urgentMedicalTask(p,world))return false;
 const {eating,manipulation}=pawnBody(p).capacities;if(eating<=0||manipulation<=0)return false;
 let map:RoomTopology|undefined;const topology=()=>p.prisoner?map??=capturePrisonTopology(world):undefined;
 for(const chemical of wanted){
  const found=findDose588(world,p,context,chemical,topology);
  if(found==='pending')return true;
  if(!found)continue;
  const {source,path}=found,held=source.owner.type==='inventory',core=chemical!=='alcohol'&&chemical!=='ambrosia';
  // A Core drug is taken into the hands at once, as the scheduled pill and
  // recreation intake do; beer and ambrosia leave the pocket at pickup.
  if(held&&core&&source.quantity>1&&(world.piles.length>=32768||!Number.isSafeInteger(world.nextId+1)))return false;
  if(!context.release())return true;
  const task=intake(source,chemical);
  if(held&&core){
   const owner={type:'pawn' as const,pawnId:p.id};
   if(source.quantity>1){
    markPileContentWrite379(source).quantity--;task.carryPileId=world.nextId++;
    appendPileEntries(world.piles,{id:task.carryPileId,item:source.item,kind:source.kind,quantity:1,owner,...copyPileCondition(source)});
   }else{assignPileOwner(source,owner);task.carryPileId=source.id;}
   task.phase='choose-spot';
  }
  p.need=task;p.path=path;p.state='moving';p.planCooldown=0;p.needCooldown=0;
  return true;
 }
 p.needCooldown=20;
 return false;
}
