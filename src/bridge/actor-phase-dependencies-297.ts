import {isDoubleBedKind} from '../sim/bed-kinds.ts';
import {isCorePhysicalSchema297} from '../sim/physical-schema-297.ts';
import {structureById} from '../sim/structure-navigation.ts';
import type {World,Pawn,Job,MaterialPile,Resource,Structure,Cell} from '../sim/types';
import {appearanceOf} from '../sim/pawn-appearance';
import {appearanceShape} from '../render/pawn-appearance-shape';
import {humanLimbVisualMask} from '../render/human-anatomy-presentation';
import {bodyBloodWord} from '../render/body-blood-word-297';
import {corpseVisualMask} from '../render/corpse-presentation';
import {WildlifeBodyScale} from '../render/wildlife-frame-state';
import {wildlifePresentationGroups} from '../render/wildlife-presentation-groups';
import {treeCargoKind} from '../render/tree-presentation';
import {pasteCollectionSource,pawnWorkPose,workApproach,meleeApproach,WORK_ACTIVITY,WORK_POSE} from '../render/work-presentation';
import {isSmithingRecipe267} from '../sim/smithing-content-267';
import {constructionWorkTarget} from '../sim/construction-rules';
import {footprintCells} from '../sim/definitions';
import {firePosition} from '../sim/fire-rules';
import {anestheticStage} from '../sim/anesthetic';
import {medicallyStopped} from '../sim/health-rules';
import {mechanoidVisualMask} from '../sim/mechanoid-presentation';
import {captureCorpseAbsence} from '../sim/corpse-anatomy';
import {corpseStage,CORPSE_ROT_TICKS,CORPSE_DESSICATION_TICKS} from '../sim/corpses';
import {humanCorpseAge} from '../sim/human-corpses';
import {coupleBed285} from '../sim/couple-bed-285';
import {pawnBedPlace660,bedSlotBodyCenter} from '../sim/bed-slots';
import {adjacentTable} from '../sim/dining';
import {groupHumanCarryPairs257} from '../sim/group-human-admission-257';
import {autoSlaughterTargets} from '../sim/auto-slaughter';
import {isColonist} from '../sim/affiliation';
import {frozenDataCopy297} from './core-frozen-copy-297';
import type {ActorPileJoin379} from './actor-pile-join-379';
import {televisionBedRest446} from '../sim/television-bed-state-446';

export const POSE_SLEEP=18,POSE_DEAD=19,POSE_FIGHT_READY=22,READING_ACTIVITY295=14;
export function seatedOnFurniture(pawn:Pawn):boolean {
  if(pawn.state==='eating')return pawn.need?.kind==='eat'&&typeof pawn.need.dining?.seatId==='number';
  if(pawn.state!=='recreating')return false;
  const task=pawn.recreation.task;
  return !!task&&(task.activity==='read'||task.activity==='watch-television'||task.activity==='chess'||task.activity==='poker'||task.activity==='game-of-ur'||task.activity==='social-relax'||task.activity==='visit-sick')&&typeof task.seatId==='number';
}

export function workActivity(pawn:Pawn):number {
  if(pawn.state!=='working'||pawn.stun)return 0;
  if(pawn.cooking){
    const recipe=pawn.cooking.recipe;
    if(recipe==='butcher-creature')return WORK_ACTIVITY.butcher;
    return isSmithingRecipe267(recipe)&&!recipe.endsWith('bow')?WORK_ACTIVITY.heavy:WORK_ACTIVITY.bench;
  }
  return pawn.research||pawn.deepWork||pawn.cryptosleepTask?WORK_ACTIVITY.careful:WORK_ACTIVITY.work;
}

export function animationPose(pawn:Pawn,workPose:number,smallMelee:boolean,seated:boolean,lyingAwake=false):number {
  if(pawn.state==='dead')return POSE_DEAD;
  if(pawn.state==='sleeping'||pawn.medicalSleep||anestheticStage(pawn.health?.anesthetic?.severity??0)==='sedated')return POSE_SLEEP;
  if(lyingAwake||televisionBedRest446(pawn))return 1;
  if(pawn.health?.foodPoisoning?.vomit||pawn.health?.flu?.vomit||pawn.health?.immuneDiseases?.malaria?.vomit)return 10;
  if(pawn.stun&&!medicallyStopped(pawn))return 9;
  if(pawn.melee?.strike)return smallMelee?WORK_POSE.groundMelee:8;
  if(pawn.shooting?.stance?.phase==='cooldown')return 15;
  if(pawn.shooting?.stance)return 7;
  if(pawn.social?.fight&&!medicallyStopped(pawn))return POSE_FIGHT_READY;
  if(pawn.state==='recreating'){
    const activity=pawn.recreation.task?.activity;
    if(activity==='horseshoes'||activity==='hoopstone'||activity==='billiards')return 4;
    if(activity==='skygaze')return 5;
    if(activity==='party')return 0;
    if(activity==='read'||activity==='watch-television'||activity==='chess'||activity==='poker'||activity==='game-of-ur'||activity==='social-relax'||activity==='visit-sick')return seated?3:0;
  }
  if(pawn.state==='resting'||medicallyStopped(pawn))return 1;
  if(pasteCollectionSource(pawn))return 0;
  if(pawn.state==='eating')return seated?3:2;
  return workPose;
}

export function humanCorpseVisualStage(world:World,pawn:Pawn,body?:MaterialPile,pileById?:ActorPileJoin379['byId']):0|1|2 {
  if(pawn.state!=='dead')return 0;
  const pile=body??(pawn.body?.pileId!==undefined?(pileById?pileById(pawn.body.pileId):world.piles.find(p=>p.id===pawn.body?.pileId)):undefined);
  if(pile){const stage=corpseStage(pile,world.tick);return stage==='desiccated'?2:stage==='rotting'?1:0;}
  const age=humanCorpseAge(world,pawn);
  return age>=CORPSE_DESSICATION_TICKS?2:age>=CORPSE_ROT_TICKS?1:0;
}

/** The exact opponent reader used by the full work contact. A renderer which
 * already holds the authoritative contact patch need not reconstruct the
 * rest of the work pose merely to look up this actor. */
export function humanContactOpponent297(pawn:Pawn,pawnsById:ReadonlyMap<number,Pawn>):Pawn|undefined {
 const pair=pawn.social?.fight?pawnsById.get(pawn.social.fight.opponentId):undefined;
 const socialOpponent=pair?.social?.fight?.opponentId===pawn.id&&!medicallyStopped(pair)?pair:undefined;
 return pawn.melee?.order&&!pawn.melee.order.structure?pawnsById.get(pawn.melee.order.targetId):socialOpponent;
}

/** Exact pure statements moved from PawnLayer; no new contact formula. */
export function humanWorkContact297(world:World,pawn:Pawn,pawnsById:ReadonlyMap<number,Pawn>,initialJobs:Map<number,Job>|undefined,initialYaw:number,pileById?:ActorPileJoin379['byId']) {
 let jobsById=initialJobs,yaw=initialYaw;
      const arriving=pawn.state==='moving'&&pawn.moveCooldown>0&&pawn.path.length===0&&!!pawn.motion&&pawn.motion.to.x===pawn.x&&pawn.motion.to.z===pawn.z;
      const job=pawn.jobId===null?undefined:(jobsById??=new Map(world.jobs.map(j=>[j.id,j]))).get(pawn.jobId);
      const garment=pawn.equipmentTask?.action==='wear'?(pileById?pileById(pawn.equipmentTask.itemId):world.piles.find(p=>p.id===pawn.equipmentTask!.itemId)):undefined;
      const dressing=garment?.owner.type==='ground'?garment.owner:undefined;
      const fighting=pawn.firefighting?world.fires?.items.find(f=>f.id===pawn.firefighting!.fireId):undefined;
      const fireTarget=fighting?firePosition(world,fighting):undefined;
      const fuelDestination=pawn.haul?.destination.type==='fuel'||pawn.haul?.destination.type==='turret'?pawn.haul.destination:undefined;
      const orbitalReady=pawn.orbitalTrade?.phase==='ready'&&!pawn.stun;
      const pasteCollect=pasteCollectionSource(pawn);
      const station=pawn.cryptosleepTask&&(pawn.state==='working'||arriving)?structureById(world,pawn.cryptosleepTask!.casketId):pasteCollect?structureById(world,pasteCollect.dispenserId):orbitalReady||arriving&&pawn.orbitalTrade ? structureById(world,pawn.orbitalTrade!.consoleId) : pawn.state==='working'||arriving ? pawn.deepWork ? structureById(world,pawn.deepWork!.structureId) : pawn.research ? structureById(world,pawn.research!.stationId) : pawn.cooking?.phase==='work' ? structureById(world,pawn.cooking!.stationId) : pawn.haul?.serviceProgress!==undefined&&fuelDestination ? structureById(world,fuelDestination.structureId) : undefined : undefined;
      const workPose=pawnWorkPose(pawn,job,station?.kind);
      const stationCell=station ? footprintCells(station).reduce((best,cell)=>Math.hypot(cell.x-pawn.x,cell.z-pawn.z)<Math.hypot(best.x-pawn.x,best.z-pawn.z)?cell:best) : undefined;
      const patient=pawn.feed?.phase==='feed'?pawnsById.get(pawn.feed.patientId):pawn.tend?.phase==='tend'?pawnsById.get(pawn.tend.patientId):pawn.surgery?.phase==='work'?pawnsById.get(pawn.surgery.patientId):undefined;
      const handledAnimal=pawn.animalFeed?.phase==='feed'?world.wildlife?.animals.find(a=>a.id===pawn.animalFeed!.animalId)
        :pawn.animalCare?.phase==='treat'?world.wildlife?.animals.find(a=>a.id===pawn.animalCare!.animalId)
        :pawn.animalHandling?.phase==='interact'?world.wildlife?.animals.find(a=>a.id===pawn.animalHandling!.animalId):undefined;
      const work = pawn.state==='working'||arriving ? fireTarget ?? (job?constructionWorkTarget(world,job):dressing) ?? (pawn.hunting?.phase==='finish' ? world.wildlife?.animals.find(a=>a.id===pawn.hunting!.animalId) : patient ?? handledAnimal ?? stationCell ?? pawn.cooking?.actionCell ?? pawn.haul?.pickupCell) : undefined;
      if(work&&pawn.state==='working'&&(work.x!==pawn.x||work.z!==pawn.z))yaw=Math.atan2(work.x-pawn.x,work.z-pawn.z);
      if(orbitalReady&&stationCell)yaw=Math.atan2(stationCell.x-pawn.x,stationCell.z-pawn.z);
      if(pasteCollect&&stationCell)yaw=Math.atan2(stationCell.x-pawn.x,stationCell.z-pawn.z);
      const contactPose=arriving?pawnWorkPose({...pawn,state:'working'},job,station?.kind):workPose;
      const atBench=station?.kind==='fueled-smithy'||station?.kind==='electric-smithy'||station?.kind==='electric-crematorium'||station?.kind==='electric-smelter'||station?.kind==='biofuel-refinery'||station?.kind==='deep-drill'||station?.kind==='ground-scanner'||station?.kind==='drug-lab'||station?.kind==='research-bench'||station?.kind==='hi-tech-research-bench'||station?.kind==='fabrication-bench'||station?.kind==='butcher-table'||station?.kind==='machining-table'||station?.kind==='stonecutter'||station?.kind==='art-bench'||station?.kind==='tailor-bench'||station?.kind==='electric-tailor-bench'||station?.kind==='electric-stove'||station?.kind==='fueled-stove';
      const clearance=job?.kind==='mine' ? .9 : atBench ? .88 : .82;
      const humanOpponent=humanContactOpponent297(pawn,pawnsById);
      const fightContact=humanOpponent&&humanOpponent.state!=='dead'&&!medicallyStopped(pawn)&&(pawn.state!=='moving'||arriving)
        ? meleeApproach(pawn,humanOpponent):undefined;
      const reach=fightContact&&(fightContact.x!==0||fightContact.z!==0)?fightContact
        :contactPose!==WORK_POSE.ground&&contactPose!==0&&!station?.kind.includes('spot') ? workApproach(pawn,work,clearance) : {x:0,z:0};

 return {arriving,workPose,contactPose,reach,humanOpponent,pasteCollect,yaw,jobsById};
}

/** Owned comparable data only; no value or predicate confers Native authority. */
export interface ActorPhaseDependencies297 {readonly format:'actor-phase-dependencies-297-1';readonly data:unknown}
const ownedDependencies297=new WeakSet<object>();
// Only keys of this module's deeply frozen copies are memoized. Live World
// records are always enumerated again, including unannounced in-place edits.
const ownedDependencyKeys297=new WeakMap<object,readonly string[]>();
function ownedKeys297(value:object):readonly string[] {
 let keys=ownedDependencyKeys297.get(value);if(keys===undefined){keys=Object.keys(value);ownedDependencyKeys297.set(value,keys);}return keys;
}
/** The left tree is an owned dependency capture; the right tree is either a
 * live candidate or another owned capture. Owned arrays are dense, and owned
 * records have only enumerable string data keys. These are copy guarantees,
 * never assumptions about a live record's identity, shape or writability. */
function equalOwnedDependencyValue297(x:unknown,y:unknown,rightOwned=false):boolean {
 if(Object.is(x,y))return true;if(x===null||y===null||typeof x!=='object'||typeof y!=='object')return false;
 if(Array.isArray(x)){
  if(!Array.isArray(y)||x.length!==y.length)return false;
  for(let i=0;i<x.length;i++)if(!equalOwnedDependencyValue297(x[i],y[i],rightOwned))return false;
  return true;
 }
 if(Array.isArray(y))return false;
 const keys=ownedKeys297(x),other=rightOwned?ownedKeys297(y):Reflect.ownKeys(y);if(keys.length!==other.length)return false;
 for(let i=0;i<keys.length;i++){const k=keys[i]!;if(!Object.hasOwn(y,k)||!equalOwnedDependencyValue297((x as Record<string,unknown>)[k],(y as Record<string,unknown>)[k],rightOwned))return false;}
 return true;
}
function cell(value:{x:number;z:number}|null|undefined){return value?[value.x,value.z]:null;}
function structure(value:Structure|undefined){return value?[value.id,value.kind,value.x,value.z,value.orientation,value.footprint,value.medical,value.prisoner]:null;}
function owner(value:MaterialPile['owner']){return {...value};}
function cargo(p:MaterialPile|undefined){
 if(!p)return null;
 return [p.id,p.item,p.kind,p.quantity,owner(p.owner),p.item==='minified-tree'?treeCargoKind(p.innerResource):undefined,
  p.corpse?[p.corpse.animalId,p.corpse.species,corpseVisualMask(p.corpse)]:undefined,
  p.humanCorpse?.pawnId,p.mechCorpse?[p.mechCorpse.mechKind,p.mechCorpse.heading,mechanoidVisualMask(p.mechCorpse)]:undefined];
}
/** After the ENTIRE macro suffix, plus actual prepareFull seeding. No BFS/RNG,
 * no Pawn/World/clinical record escapes; no clock or UI work counter is signed.
 * `held` is an earlier capture of this module: a row (or section) exactly equal
 * to its held owned copy keeps that copy instead of a new one, so the result
 * has the same values and unchanged rows compare by identity. */
export function captureActorPhaseDependencies297(world:World,held?:ActorPhaseDependencies297):ActorPhaseDependencies297 {
 return captureDependencies297(world,held);
}
/** Internal fixed publisher join. The ordinary exported capture above never
 * accepts a resolver or an authority flag and always discovers every value. */
export function captureActorPhaseDependenciesWithResourceJoin297(world:World,held:ActorPhaseDependencies297|undefined,resourceById:((id:number)=>Resource|undefined)|undefined,pileJoin?:ActorPileJoin379):ActorPhaseDependencies297 {
 return captureDependencies297(world,held,resourceById,pileJoin);
}
const dependencyScale=new WildlifeBodyScale();
function captureDependencies297(world:World,held?:ActorPhaseDependencies297,resourceById?:((id:number)=>Resource|undefined),pileJoin?:ActorPileJoin379):ActorPhaseDependencies297 {
 if(!isCorePhysicalSchema297(Number(world.schemaVersion)))throw Error('Dependency capture requires actual schema297');
 const prior=held&&ownedDependencies297.has(held)?held.data as Record<string,unknown>:undefined;
 const keep=(old:unknown,fresh:unknown):unknown=>old!==undefined&&equalOwnedDependencyValue297(old,fresh)?old:frozenDataCopy297(fresh);
 // Compare the freshly observed inputs at once. An unchanged collection
 // keeps its previous rows and never allocates a second array just to discard it.
 const keepRows=<Row>(old:unknown,source:readonly Row[],read:(row:Row,index:number)=>unknown):readonly unknown[]=>{
  const rows=Array.isArray(old)?old as readonly unknown[]:undefined;
  let out=rows?.length===source.length?undefined:new Array<unknown>(source.length);
  for(let i=0;i<source.length;i++){
   const row=keep(rows?.[i],read(source[i]!,i));
   if(!out&&row!==rows?.[i])out=rows!.slice(0,i);
   if(out)out[i]=row;
  }
  return out?Object.freeze(out):rows!;
 };
 const pawnsById=new Map(world.pawns.map(p=>[p.id,p])),jobs=new Map(world.jobs.map(j=>[j.id,j]));
 const bodies=new Map<number,MaterialPile>(),carried=new Map<number,MaterialPile>(),gear=new Map<number,string>(),apparel=new Map<number,unknown[]>(),pileRows=pileJoin?.rows??world.piles;
 for(const pile of pileRows){
  if(pile.humanCorpse)bodies.set(pile.humanCorpse.pawnId,pile);
  if(pile.owner.type==='pawn')carried.set(pile.owner.pawnId,pile);
  if(pile.owner.type==='equipment')gear.set(pile.owner.pawnId,pile.item);
  if(pile.owner.type==='apparel'){const list=apparel.get(pile.owner.pawnId)??[];list.push(pile.apparel?.activeColor383?[pile.item,pile.apparel.birthColor,pile.apparel.activeColor383]:[pile.item,pile.apparel?.birthColor]);apparel.set(pile.owner.pawnId,list);}
 }
 const packed=new Set((world.packed??[]).flatMap(p=>p.owner.type==='pawn'?[p.owner.pawnId]:[]));
 const pawnFires=new Map<number,unknown[]>(),animalFires=new Map<number,unknown[]>();
 for(const fire of world.fires?.items??[]){
  if(fire.attachedPawnId!==undefined){let rows=pawnFires.get(fire.attachedPawnId);if(!rows){rows=[];pawnFires.set(fire.attachedPawnId,rows);}rows.push([fire.id,fire.size]);}
  if(fire.attachedAnimalId!==undefined){let rows=animalFires.get(fire.attachedAnimalId);if(!rows){rows=[];animalFires.set(fire.attachedAnimalId,rows);}rows.push([fire.id,fire.size]);}
 }
 const quotas=autoSlaughterTargets(world);
 const human=keepRows(prior?.human,world.pawns,p=>{
  const contact=humanWorkContact297(world,p,pawnsById,jobs,0,pileJoin?.byId),couple=coupleBed285(world,p),viewing=televisionBedRest446(p),sleepId=p.need?.kind==='sleep'?p.need.bedId:viewing?.bedId??null;
  const bed=couple??((!!viewing||p.state==='sleeping'||p.state==='resting'||p.state==='downed')&&sleepId!==null?structureById(world,sleepId):undefined);
  const slot=bed?pawnBedPlace660(p,bed):undefined,seated=seatedOnFurniture(p),small=!!p.melee?.strike&&!!world.wildlife?.animals.some(a=>a.id===p.melee!.strike!.targetId&&a.species==='hare');
  // The scene reads leisure only once the actor is actually recreating.
  // Selecting a book or walking to a future seat is ordinary World state.
  const recreation=p.state==='recreating'?p.recreation.task:null,paste=pasteCollectionSource(p),identity=appearanceOf(p,world.seed),body=bodies.get(p.id),visitor=world.visitors?.groups.find(g=>g.id===p.visitor?.group);
  const dining=p.state==='eating'&&p.need?.kind==='eat'&&p.need.dining?adjacentTable(world,p):null;
  const leisure=recreation&&recreation.buildingId!==null?structureById(world,recreation.buildingId):undefined;
  const patient=recreation?.activity==='visit-sick'?pawnsById.get(recreation.patientId!):undefined;
  return [p.id,identity,appearanceShape(identity),apparel.get(p.id)??[],gear.get(p.id),isColonist(p),p.visitor?!!visitor?.hostile:undefined,
   humanLimbVisualMask(p),bodyBloodWord(p.health),humanCorpseVisualStage(world,p,body,pileJoin?.byId),
   [p.body?.pileId,p.body?.lostAt,body?owner(body.owner):undefined],
   [contact.workPose,contact.contactPose,contact.reach.x,contact.reach.z,contact.yaw],
   [animationPose(p,contact.workPose,small,seated,!!couple),workActivity(p),seated],
   [structure(bed),slot,isDoubleBedKind(bed?.kind)&&slot!==undefined?cell(bedSlotBodyCenter(bed,slot)):undefined,!!couple],
   dining?[dining.id,cell(dining.cell),p.need?.kind==='eat'?p.need.dining?.seatId:undefined]:null,
   recreation?[recreation.activity,recreation.activity==='read'?recreation.stage:undefined,recreation.phase,recreation.seatId,recreation.buildingId,recreation.patientId,structure(leisure),cell(patient)]:null,
   paste?[paste.dispenserId,cell(paste.spot)]:null,
   cargo(carried.get(p.id)),packed.has(p.id),
   p.rescue?[p.rescue.phase,p.rescue.patientId]:null,p.animalRescue?[p.animalRescue.phase,p.animalRescue.animalId]:null,
   p.cryptosleepTask?[p.cryptosleepTask.action,p.cryptosleepTask.phase,p.cryptosleepTask.patientId]:null,
   p.raid?.kidnap261?[p.raid.kidnap261.phase,p.raid.kidnap261.patientId]:null,
   pawnFires.get(p.id)??[]];
 });
 // Meal targets of the presented animals, found in one pass over resources
 // and piles: the first record with that id in array order, as find() gives
 // (a find per eating animal scanned all 21 000 resources of a large colony).
 const presented=[...wildlifePresentationGroups(world,undefined,pileRows)],plantMeals=new Map<number,Resource|undefined>(),pileMeals=new Map<number,MaterialPile|undefined>();
 for(const [,rows] of presented)for(const a of rows){const meal=a.meal;if(meal)(meal.kind==='plant'?plantMeals:pileMeals).set(meal.id,undefined);}
 if(plantMeals.size){
  if(resourceById)for(const id of plantMeals.keys())plantMeals.set(id,resourceById(id));
  else for(const r of world.resources)if(plantMeals.has(r.id)&&plantMeals.get(r.id)===undefined)plantMeals.set(r.id,r);
 }
 if(pileMeals.size){if(pileJoin)for(const id of pileMeals.keys())pileMeals.set(id,pileJoin.byId(id));else for(const p of world.piles)if(pileMeals.has(p.id)&&pileMeals.get(p.id)===undefined)pileMeals.set(p.id,p);}
 const priorGroups=Array.isArray(prior?.animalGroups)?prior.animalGroups as readonly (readonly unknown[])[]:undefined;
 let groups=priorGroups?.length===presented.length?undefined:new Array<readonly unknown[]>(presented.length);
 for(let i=0;i<presented.length;i++){
  const [species,rows]=presented[i]!,old=priorGroups?.[i],match=old?.[0]===species?old:undefined;
  const kept=keepRows(match?.[1],rows,a=>{
   const corpse=a.corpsePile?.corpse,medical=corpse?.health??a.health;
   const absence=corpse?captureCorpseAbsence(corpse):undefined;
   const blood=corpse?bodyBloodWord(corpse.health,absence):bodyBloodWord(medical);
   const mask=corpse?corpseVisualMask(corpse):a.health?corpseVisualMask({animalId:a.id,species:a.species,sex:a.sex,ageTicks:a.ageTicks,health:a.health}):0;
   const meal=a.meal,target=meal?.kind==='plant'?plantMeals.get(meal.id):meal?pileMeals.get(meal.id)?.owner:undefined;
   const doorId=a.manhunter?.door?.targetId,door=doorId===undefined?undefined:structureById(world,doorId);
   return [a.id,a.species,dependencyScale.read(corpse??a),blood,mask,a.domestic?.slaughter===true,quotas.has(a.id),
    meal?[meal.kind,meal.id,target&&'x' in target?cell(target):null]:null,structure(door),a.carrierId,
    a.corpsePile?[a.corpsePile.id,owner(a.corpsePile.owner),corpse?.facing]:null,
    animalFires.get(a.id)??[]];
  });
  const group=match&&kept===match[1]?match:Object.freeze([species,kept]);
  if(!groups&&group!==old)groups=priorGroups!.slice(0,i);
  if(groups)groups[i]=group;
 }
 const animalCargo=(world.wildlife?.animals??[]).flatMap(a=>{
  const t=a.haul;if(!a.domestic||a.state==='dead'||!t||t.phase==='pickup'||t.carryPileId===null)return [];
  const accept=(p:MaterialPile)=>p.id===t.carryPileId&&p.owner.type==='inventory'&&p.owner.pawnId===a.id&&p.quantity>0;
  const resolved=pileJoin?.byId(t.carryPileId),pile=pileJoin?resolved&&accept(resolved)?resolved:undefined:world.piles.find(accept);
  return pile?[[a.id,a.species,a.state,dependencyScale.read(a),cargo(pile)]]:[];
 });
 const mechanical=(world.mechanoids??[]).map(a=>[a.id,a.mechKind,mechanoidVisualMask(a)]);
 const mechanicalBodies=pileRows.filter(p=>p.mechCorpse&&(p.owner.type==='ground'||p.owner.type==='pawn')).map(p=>[p.id,owner(p.owner),p.mechCorpse!.mechKind,p.mechCorpse!.heading,mechanoidVisualMask(p.mechCorpse!)]);
 const departed=(world.raids?.departed??[]).map(a=>[a.pawnId,cell(a.cell)]);
 const data=Object.freeze({map:keep(prior?.map,[world.seed,world.width,world.height]),human,animalGroups:groups?Object.freeze(groups):priorGroups,
  animalCargo:keepRows(prior?.animalCargo,animalCargo,row=>row),mechanical:keepRows(prior?.mechanical,mechanical,row=>row),mechanicalBodies:keepRows(prior?.mechanicalBodies,mechanicalBodies,row=>row),departed:keepRows(prior?.departed,departed,row=>row),
  humanCarry:keepRows(prior?.humanCarry,groupHumanCarryPairs257(world),p=>[p.carrierId,p.patientId])});
 const result=Object.freeze({format:'actor-phase-dependencies-297-1' as const,data});ownedDependencies297.add(result);return result;
}
/* Plain loops, no callback per element (this runs over every dependency row
 * of every phase). Same result as every(): an index missing from x (a hole)
 * is skipped, as every() skips it. */
/** Exact own-data value equality (key order aside), as the dependency capture keeps an equal old copy. */
export const equalDependencyValue297=(x:unknown,y:unknown):boolean=>{
 if(Object.is(x,y))return true;if(x===null||y===null||typeof x!=='object'||typeof y!=='object')return false;
 if(Array.isArray(x)){
  if(!Array.isArray(y)||x.length!==y.length)return false;
  for(let i=0;i<x.length;i++)if(i in x&&!equalDependencyValue297(x[i],y[i]))return false;
  return true;
 }
 if(Array.isArray(y))return false;const keys=Reflect.ownKeys(x),other=Reflect.ownKeys(y);if(keys.length!==other.length)return false;
 for(let i=0;i<keys.length;i++){const k=keys[i]!;if(!Object.hasOwn(y,k)||!equalDependencyValue297((x as Record<PropertyKey,unknown>)[k],(y as Record<PropertyKey,unknown>)[k]))return false;}
 return true;
};
/** Exact type/presence/value comparison; unknown or copied wrappers refuse. */
export function equalActorPhaseDependencies297(a:ActorPhaseDependencies297,b:ActorPhaseDependencies297):boolean {
 if(!a||!b||!ownedDependencies297.has(a)||!ownedDependencies297.has(b))return false;
 return equalOwnedDependencyValue297(a.data,b.data,true);
}
/** Row slots of a human dependency row that frontier patches can carry: the
 * work contact (work pose, contact pose, reach, yaw), the animation pose, and
 * the carried pile (presented from the pile patch of the same packet). */
const HUMAN_CONTACT_SLOT297=11,HUMAN_POSE_SLOT297=12,HUMAN_CARGO_SLOT297=17;
const HUMAN_APPAREL_SLOT297=3,HUMAN_LEISURE_SLOT297=15;
const ANIMAL_MEAL_SLOT297=7;
type AnimalMealDependency297=readonly [string,number,readonly [number,number]|null]|null;
interface AnimalMealChange297 {id:number;target:Cell|null}
/** Frontier poses carry the complete Pawn. Ending a visible leisure action
 * needs no external reference. Starting one with no seat, site or patient
 * also has no dependence on a newer Full. Leave changes involving actual
 * furniture or a patient on the existing exact support boundary. */
function patchableLeisure297(before:unknown,after:unknown):boolean {
 if(after===null)return true;
 return before===null&&Array.isArray(after)&&after[3]===undefined&&after[4]===null&&after[5]===undefined&&after[6]===null&&after[7]===null;
}
/** Changes between two dependency captures that frontier patches can present:
 * `humans` lists contact, pose, self-contained leisure and carried-pile changes, `animalMeals` lists
 * meal contacts, and `cargo` tells whether a carried pile changed. A pose change is
 * derived from the human's own record and its work target, so a pose patch
 * (complete record + Worker-computed contact) presents it; a cargo change is
 * presented with the pile patch of the same packet (the changed piles' current
 * records). `undefined` means some other dependency changed: the caller must
 * keep requesting a genuine Full. The resident lane can keep the graphic
 * anchor for carrying, apparel and leisure by publishing their World delta
 * at the same frontier. An empty list means no change. */
export function patchableDependencyChanges297(a:ActorPhaseDependencies297,b:ActorPhaseDependencies297,residentActors=false):{humans:number[];cargo:boolean;animalMeals?:AnimalMealChange297[];residentActorSection?:true}|undefined {
 if(!a||!b||!ownedDependencies297.has(a)||!ownedDependencies297.has(b))return undefined;
 const x=a.data as Record<string,unknown>,y=b.data as Record<string,unknown>;
 const keys=Object.keys(x);if(keys.length!==Object.keys(y).length)return undefined;
 let residentActorSection=false;
 for(const key of keys)if(key!=='human'&&key!=='animalGroups'){
  if(!Object.hasOwn(y,key))return undefined;
  if(equalOwnedDependencyValue297(x[key],y[key],true))continue;
  if(residentActors&&key==='animalCargo')residentActorSection=true;else return undefined;
 }
 const before=x.human,after=y.human;if(!Array.isArray(before)||!Array.isArray(after)||before.length!==after.length)return undefined;
 const humans:number[]=[];let cargo=false;
 if(before!==after)for(let i=0;i<before.length;i++){
  const p=before[i] as unknown[],q=after[i] as unknown[];
  if(p===q)continue;if(!Array.isArray(p)||!Array.isArray(q)||p.length!==q.length||!Object.is(p[0],q[0]))return undefined;
  let changed=false;
  for(let slot=0;slot<p.length;slot++)if(!equalOwnedDependencyValue297(p[slot],q[slot],true)){
   if(slot===HUMAN_CARGO_SLOT297)cargo=true;
   else if(slot!==HUMAN_CONTACT_SLOT297&&slot!==HUMAN_POSE_SLOT297&&!(slot===HUMAN_LEISURE_SLOT297&&patchableLeisure297(p[slot],q[slot]))){
    if(residentActors&&(slot===HUMAN_APPAREL_SLOT297||slot===HUMAN_LEISURE_SLOT297))residentActorSection=true;else return undefined;
   }
   changed=true;
  }
  if(changed)humans.push(p[0] as number);
 }
 const animalMeals:AnimalMealChange297[]=[];
 if(x.animalGroups!==y.animalGroups){
  // Both captures are owned. Only the contact slot may differ in a species row.
  type Group=readonly [string,readonly (readonly unknown[])[]];
  const old=x.animalGroups as readonly Group[],current=y.animalGroups as readonly Group[];
  if(old.length!==current.length)return undefined;
  for(let i=0;i<old.length;i++){
   const prior=old[i]!,next=current[i]!;
   if(prior===next)continue;
   if(prior[0]!==next[0]||prior[1].length!==next[1].length)return undefined;
   for(let j=0;j<prior[1].length;j++){
    const p=prior[1][j]!,q=next[1][j]!;
    if(p===q)continue;
    if(p.length!==q.length)return undefined;
    for(let slot=0;slot<p.length;slot++)if(slot!==ANIMAL_MEAL_SLOT297&&!equalOwnedDependencyValue297(p[slot],q[slot],true))return undefined;
    const target=(q[ANIMAL_MEAL_SLOT297] as AnimalMealDependency297)?.[2];
    animalMeals.push({id:q[0] as number,target:target?{x:target[0],z:target[1]}:null});
   }
  }
 }
 const patches=animalMeals.length?{humans,cargo,animalMeals}:{humans,cargo};
 return residentActorSection?{...patches,residentActorSection:true}:patches;
}
/** Presentation equality of two material pile records: exact own-data
 * equality of every field except the rot clock (`rot`: progress, rate and
 * stamp advance on every stored food item, read only by the inspector, which
 * reads the complete publication). */
export function samePilePresentation297(a:MaterialPile,b:MaterialPile):boolean {
 if(a===b)return true;
 const x=Object.keys(a),y=Object.keys(b);let n=0;
 for(const k of x){if(k==='rot')continue;n++;if(!Object.hasOwn(b,k)||!equalDependencyValue297((a as unknown as Record<string,unknown>)[k],(b as unknown as Record<string,unknown>)[k]))return false;}
 for(const k of y)if(k!=='rot')n--;
 return n===0;
}
