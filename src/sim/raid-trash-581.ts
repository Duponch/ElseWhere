import {addBattleEntry653} from './battle-log-653.ts';
import {isConduitKind} from './conduit-kinds-382.ts';
import {isIedTrapKind357} from './ied-traps-357.ts';
import {structureFlammability,structureMaxHp} from './thing-damage-rules.ts';
import {VerseRand} from './verse-rand.ts';
import {meleeTools} from './melee-statistics.ts';
import {isBreachAxeTool402} from './breach-axe-402.ts';
import {FireContent,type FireTarget} from './fire-content.ts';
import {isCrop} from './plants.ts';
import {captureStructureNavigation,structureById} from './structure-navigation.ts';
import {closestCell368,igniteRoute368,isBurning368,staticFireCells368,targetCells368,touches368} from './fire-spree-368.ts';
import {fireTouch} from './firefighting.ts';
import {canStep,canStopAt,hasReachableCell,routeToCell} from './pathfinding.ts';
import {isRoofed} from './roof-rules.ts';
import {weatherRainRate} from './weather.ts';
import {clearShotSegment,type ShotGrid} from './combat-space.ts';
import {captureWorldShotGrid} from './combat-world.ts';
import {edifice477} from './raid-avoidance-477.ts';
import {resourceAt} from './farming.ts';
import {hourOfDay} from './schedule.ts';
import {calendarTick} from './calendar.ts';
import {healthRandom} from './health.ts';
import {candidateAccess} from './candidate-access.ts';
import {cancelMelee} from './melee-state.ts';
import {cancelShooting} from './shooting-state.ts';
import {processMelee} from './melee.ts';
import {groupPawnInterval256} from './group-core-cadence-256.ts';
import {actorObstacleWrites} from './combat-navigation.ts';
import {hostileTarget} from './combat-target.ts';
import {carrierOf} from './rescue-state.ts';
import {regionMapFor,regionSearchKey,regionTraversal} from './regions.ts';
import {structuresOfKind} from './structure-navigation.ts';
import {footprintCells} from './definitions.ts';
import {startTravel} from './movement.ts';
import {shiftActorPath297} from './actor-path-source-297.ts';
import {startFire} from './fire.ts';
import {IGNITE_COOLDOWN_CORE_368,IGNITE_FIRE_SIZE_368,IGNITE_WARMUP_CORE_368} from './pyromaniac-368.ts';
import {aimedWarmup361} from './shooting-traits-361.ts';
import {aimingDelayFactor361} from './traits.ts';
import {TURRET_KINDS_582,castPosition582,consumeLauncher622,emitStructureThrow582,grenadesInHand582,shootVerb622,structureThrow582,throwVerb582} from './grenade-trash-582.ts';
import {burstNextShotDelay340} from './blowback-340.ts';
import {ordnance402} from './ordnance-402.ts';
import {breachThingById635} from './raid-breach-635.ts';
import {strikeMineable} from './mining.ts';
import type {CandidateAccess} from './navigation-types.ts';
import type {NavigationGrid,SearchBudget} from './work-planner.ts';
import type {LightReader} from './light-environment.ts';
import type {Cell,Pawn,Resource,Structure,World} from './types.ts';

/** Schema 581: raiders trash colony buildings as Core's TrashUtility,
 * JobGiver_AITrashColonyClose and JobGiver_AITrashBuildingsDistant do
 * (AssaultColony and the duties that list them). This module holds the pure
 * rules: which building may be trashed, the seeded chance of an inert one and
 * the act a trash job chooses. Before 581 raiders never trash. */
export const RAID_TRASH_SCHEMA_581=581;
export const raidTrash581=(version:unknown):boolean=>Number(version)>=RAID_TRASH_SCHEMA_581;
/** Schema 582: Pawn_JobTracker's expiry and damage checks need no search
 * budget (only the think they ask for does), and run while stunned. */
export const trashTracker582=(version:unknown):boolean=>Number(version)>=582;

/** Core isInert (building properties): doors, walls, fences, columns,
 * sandbags, barricades, the pen marker, conduits and graves. */
const INERT_581:ReadonlySet<string>=new Set(['wall','door','autodoor','ornate-door','animal-flap','fence','fence-gate','column',
 'sandbags','barricade','pen-marker','power-conduit','waterproof-conduit','hidden-conduit','grave']);
/** Core ai_neverTrashThis. */
const NEVER_581:ReadonlySet<string>=new Set(['pen-marker','hidden-conduit','fence']);
/** Core Building_Door subclasses: never ignited by a trash job. */
const DOORS_581:ReadonlySet<string>=new Set(['door','autodoor','ornate-door','animal-flap','fence-gate']);

export const isInertBuilding581=(s:Pick<Structure,'kind'>):boolean=>INERT_581.has(s.kind)||isConduitKind(s.kind);
export const isDoorBuilding581=(s:Pick<Structure,'kind'>):boolean=>DOORS_581.has(s.kind);
const isTrap581=(kind:string):boolean=>kind==='spike-trap'||isIedTrapKind357(kind);

/** A building of the player's colony: no faction recorded, or the player's. */
export const playerStructure581=(w:Pick<World,'worldFactions'>,s:Pick<Structure,'factionId'>):boolean=>
 s.factionId===undefined||s.factionId===w.worldFactions?.playerFactionId;

/** ShouldTrashBuilding, building level: a player building that uses hit
 * points, is not ai_neverTrashThis and is not a trap. A building without a
 * faction is hostile to nobody in Core; Elsewhere's player buildings carry no
 * faction, so ownership is read as playerStructure581. */
export function trashableBuilding581(w:Pick<World,'worldFactions'|'schemaVersion'>,s:Structure):boolean {
 return playerStructure581(w,s)&&!NEVER_581.has(s.kind)&&!isTrap581(s.kind)&&structureMaxHp(s,Number(w.schemaVersion))>0;
}

/** Rand.ChanceSeeded(0.008, seed) of ShouldTrashBuilding for an inert building
 * when the pass does not attack every inert building. The seed mixes the
 * building, the pawn and the three-hour slot of the local hour with int32
 * wrap-around; it never consumes the world's random stream. */
export function inertTrashChance581(buildingId:number,pawnId:number,hourOfDay:number):boolean {
 const seed=Math.imul(buildingId,612361)^Math.imul(pawnId,391)^Math.imul(Math.floor(hourOfDay/3),73427324);
 return new VerseRand().chanceSeeded(.008,seed);
}

/** Thing.FlammableNow for a building: flammability at least 0.01. */
export const flammableBuilding581=(s:Structure):boolean=>structureFlammability(s)>=.01;

/** 'throw' (schema 582): a frag grenade thrown at the building. 'shoot'
 * (schema 622): any other ranged weapon fired at it, a breacher's fallback. */
export type TrashAct581='melee'|'demolish'|'ignite'|'throw'|'shoot';
export type TrashTarget581={
 /** a sown plant (not a building) */
 plant:boolean;
 flammableNow:boolean;
 burning:boolean;
 door:boolean;
 inert:boolean;
};
export type Trasher581={
 /** Core pawn.equipment != null: humanlike and mechanoid pawns */
 equipmentTracker:boolean;
 /** the first equipped verb with ai_IsBuildingDestroyer that Elsewhere can
  * use on a building: the breach axe's Demolish tool, or (schema 582) the
  * frag grenade thrown at it */
 destroyerVerb:false|'demolish'|'throw';
 /** Core IgniteVerb usable: intelligence ToolUser or more, not a mechanoid */
 canIgnite:boolean;
};

/** TrashUtility.TrashJob then FinalizeTrashJob. Draws, in Core's order, v1
 * (only with an equipment tracker), v2, then the expiry interval
 * RangeInclusive(450,500) only when a job is returned; a refused inert target
 * keeps the draws it consumed. */
export function trashJob581(next:()=>number,target:TrashTarget581,pawn:Trasher581,allowPunchingInert:boolean):{act:TrashAct581;interval:number}|null {
 let act:TrashAct581|undefined;
 if(target.plant){if(target.flammableNow)act='ignite';}
 else {
  if(pawn.equipmentTracker&&next()<.7&&pawn.destroyerVerb)act=pawn.destroyerVerb;
  if(act===undefined){
   if(next()<.35&&pawn.canIgnite&&target.flammableNow&&!target.burning&&!target.door)act='ignite';
   else if(target.inert&&!allowPunchingInert)return null;
   else act='melee';
  }
 }
 if(act===undefined)return null;
 return {act,interval:450+Math.floor(next()*51)};
}

/* ---- The trash job of a raider (RaiderState.trash581). ---- */

/** Which JobGiver produced the job: AITrashColonyClose, AITrashBuildingsDistant,
 * or AITrashBuildingsDistant with attackAllInert. */
export type TrashGiver581='close'|'distant'|'distant-inert'|'breach614'|'sapper650';
/** The trash job a raider holds. A melee or demolish job also holds the
 * structure melee order {auto:'trash581'}; an ignite job walks, warms up,
 * starts the fire and waits its cooldown here (JobDriver_Ignite); a throw job
 * (582) walks to its cast position, warms up, throws and waits its cooldown
 * here (JobDriver_CastVerbOnce). */
export interface RaidTrash581 {
 /** a structure, a sown plant or (schema 635, breach jobs only) natural rock,
  * the negative -(cell index + 1) (raid-breach-635.ts) */
 targetId:number;
 /** the target is a sown plant (a resource), only ever ignited */
 plant?:true;
 giver:TrashGiver581;
 act:TrashAct581;
 /** Job.startTick and the expiry interval of FinalizeTrashJob (450..500) */
 startCore:number;
 interval:number;
 /** Pawn_JobTracker damage check: the last damage that re-ran the think tree */
 damageCheckCore?:number;
 /** the expiry or a damage asked for a new think while the raider could not
  * think (melee recovery, walking an edge): its structure melee order is
  * dropped and the next decision thinks the duty again, keeping this job if
  * the think gives the same one */
 due?:true;
 /** ignite and throw: the warmup end, then (cast) the cooldown end */
 stanceCore?:number;
 cast?:true;
 /** shoot (622): the shots of the burst still to fire (the next due at stanceCore) */
 shots?:number;
 /** throw (582): the cast position chosen once when the walk started
  * (Toils_Combat.GotoCastPosition) */
 post?:Cell;
}
export const TRASH_GIVERS_581:readonly TrashGiver581[]=['close','distant','distant-inert'];
/** Schema 614: JobGiver_AIBreaching's job, FinalizeTrashJob with the
 * TrashJobCheckOverrideInterval 120..300. */
export const BREACH_GIVER_614='breach614' as const;
/** Schema 650: JobGiver_AISapper's UseVerbOnThing, a grenade thrown at the wall
 * or door on the sapper's path (450 to 550 ticks). */
export const SAPPER_GIVER_650='sapper650' as const;
export const TRASH_ACTS_581:readonly TrashAct581[]=['melee','demolish','ignite','throw','shoot'];
/** JobGiver_AITrashColonyClose: CellRect.CenteredOn(pawn, 5), 35 random cells. */
export const CLOSE_RADIUS=5,CLOSE_TRIES=35,DISTANT_TRIES=75;
/** Pawn_JobTracker.Notify_DamageTaken: at most one override check per 180 ticks. */
export const TRASH_DAMAGE_CHECK_CORE_581=180;
/** Pawn_JobTracker: an expiring job with expireRequiresEnemiesNearby asks
 * PawnUtility.EnemiesAreNearby(pawn, 25). */
const ENEMIES_NEARBY_REGIONS_581=25;

const EMPTY_581:ReadonlySet<number>=new Set();
/** Schema 582: a mechanoid has an equipment tracker (every Core mech race is a
 * ToolUser), no building-destroyer verb in Elsewhere (no termite) and no
 * ignite verb (Pawn_NativeVerbs skips mechanoids). */
export const MECH_TRASHER_582:Trasher581={equipmentTracker:true,destroyerVerb:false,canIgnite:false};
/** A pawn's trash capabilities, read once per think. */
function trasher581(w:World,p:Pawn):Trasher581 {
 return {
  equipmentTracker:true,
  destroyerVerb:grenadesInHand582(w,p)?'throw':meleeTools(w,p).some(t=>isBreachAxeTool402(t.id)&&t.id.endsWith('-demolish'))?'demolish':false,
  canIgnite:true,
 };
}
/** The thing a trash job holds, while it exists (structure or sown plant). */
function trashThing581(w:World,job:Pick<RaidTrash581,'targetId'|'plant'>):FireTarget|undefined {
 if(job.plant){const r=w.resources.find(x=>x.id===job.targetId);return r&&isCrop(r)?{kind:'resource',value:r}:undefined;}
 const s=structureById(w,job.targetId);return s?{kind:'structure',value:s}:undefined;
}
/** Thing.FlammableNow: flammability of 0.01 or more, not shielded by a full
 * edifice on its position (Elsewhere's fire targets of that cell). */
function flammableNow581(w:World,t:FireTarget):boolean {
 const at=t.kind==='structure'?{x:t.value.x,z:t.value.z}:{x:(t.value as Resource).x,z:(t.value as Resource).z};
 if(at.x<0||at.z<0||at.x>=w.width||at.z>=w.height)return false;
 return new FireContent(w,at).targets(at).some(x=>x.value===t.value);
}
/** TrashUtility.CanTrash: reachable by touch, not burning. */
interface TrashContext581 {w:World;actor:Cell&{id:number};now:number;hour:number;access:()=>CandidateAccess;fires:()=>ReadonlySet<number>;trasher:Trasher581;next:()=>number}
function canTrash581(c:TrashContext581,t:FireTarget):boolean {
 if(isBurning368(c.w,t,c.fires()))return false;
 const reach=c.access(),cells=targetCells368(c.w,t),w=c.w;
 for(const f of cells)for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
  const x=f.x+dx,z=f.z+dz;if(x<0||z<0||x>=w.width||z>=w.height)continue;
  const at={x,z};if(fireTouch(w,at,f)&&canStopAt(w,at,reach)&&hasReachableCell(reach,z*w.width+x))return true;
 }
 return false;
}
/** TrashUtility.ShouldTrashBuilding(pawn, b, attackAllInert). */
function shouldTrashBuilding581(c:TrashContext581,s:Structure,attackAllInert:boolean):boolean {
 if(!trashableBuilding581(c.w,s))return false;
 if(isInertBuilding581(s)&&!attackAllInert&&!inertTrashChance581(s.id,c.actor.id,c.hour))return false;
 return canTrash581(c,{kind:'structure',value:s});
}
/** TrashUtility.ShouldTrashPlant: a sown plant (not a tree), flammable now,
 * reachable and not burning, no static fire in the 5 x 5 square around it,
 * and not unroofed under rain heavier than 0.25. */
function shouldTrashPlant581(c:TrashContext581,r:Resource):boolean {
 const w=c.w,t:FireTarget={kind:'resource',value:r};
 if(!isCrop(r)||!flammableNow581(w,t)||!canTrash581(c,t))return false;
 const fires=c.fires();
 for(let z=Math.max(0,r.z-2);z<=Math.min(w.height-1,r.z+2);z++)for(let x=Math.max(0,r.x-2);x<=Math.min(w.width-1,r.x+2);x++)if(fires.has(z*w.width+x))return false;
 return !(!isRoofed(w,r.z*w.width+r.x)&&weatherRainRate(w)>.25);
}
function trashTarget581(c:TrashContext581,t:FireTarget):TrashTarget581 {
 const s=t.kind==='structure'?t.value:undefined;
 return {plant:!s,flammableNow:flammableNow581(c.w,t),burning:isBurning368(c.w,t,c.fires()),door:!!s&&isDoorBuilding581(s),inert:!!s&&isInertBuilding581(s)};
}
export interface TrashChoice581 {targetId:number;plant?:true;giver:TrashGiver581;act:TrashAct581;interval:number}
function choice581(c:TrashContext581,t:FireTarget,giver:TrashGiver581,allowPunchingInert:boolean):TrashChoice581|null {
 const job=trashJob581(c.next,trashTarget581(c,t),c.trasher,allowPunchingInert);
 return job&&{targetId:t.value.id,...(t.kind==='resource'?{plant:true as const}:{}),giver,...job};
}
/** JobGiver_AITrashColonyClose.TryGiveJob: 35 random cells of the 11 x 11
 * square on the pawn (not clipped), each read for its edifice then, as the
 * pawn can ignite, its plant, both in line of sight. */
function trashColonyClose581(c:TrashContext581):TrashChoice581|null {
 const {w,actor:p}=c,minX=p.x-CLOSE_RADIUS,minZ=p.z-CLOSE_RADIUS,span=2*CLOSE_RADIUS+1;
 let grid:ShotGrid|undefined;const sight=(cell:Cell)=>clearShotSegment(grid??=captureWorldShotGrid(w,{minX:p.x-CLOSE_RADIUS-1,minZ:p.z-CLOSE_RADIUS-1,maxX:p.x+CLOSE_RADIUS+1,maxZ:p.z+CLOSE_RADIUS+1}),p,cell);
 const geometry=captureStructureNavigation(w);
 for(let i=0;i<CLOSE_TRIES;i++){
  const x=minX+Math.floor(c.next()*span),z=minZ+Math.floor(c.next()*span);
  if(x<0||z<0||x>=w.width||z>=w.height)continue;
  const cell={x,z},edifice=geometry.at(cell).find(edifice477);
  if(edifice&&shouldTrashBuilding581(c,edifice,false)&&sight(cell)){
   const job=choice581(c,{kind:'structure',value:edifice},'close',false);if(job)return job;
  }
  if(c.trasher.canIgnite){
   const plant=resourceAt(w,z*w.width+x);
   if(plant&&shouldTrashPlant581(c,plant)&&sight(cell)){
    const job=choice581(c,{kind:'resource',value:plant},'close',false);if(job)return job;
   }
  }
 }
 return null;
}
/** JobGiver_AITrashBuildingsDistant.TryGiveJob: 75 picks, with replacement,
 * among every building of the colony. */
function trashBuildingsDistant581(c:TrashContext581,attackAllInert:boolean):TrashChoice581|null {
 const list=c.w.structures.filter(s=>playerStructure581(c.w,s));if(!list.length)return null;
 for(let i=0;i<DISTANT_TRIES;i++){
  const b=list[Math.floor(c.next()*list.length)]!;
  if(shouldTrashBuilding581(c,b,attackAllInert)){
   const job=choice581(c,{kind:'structure',value:b},attackAllInert?'distant-inert':'distant',attackAllInert);if(job)return job;
  }
 }
 return null;
}
/** One think of the trash givers listed after JobGiver_AIFightEnemies in
 * AssaultColony: close then distant (`inert`: the attackAllInert pass that
 * follows JobGiver_AIGotoNearestHostile). The reach is computed lazily, once. */
export function thinkTrash581(w:World,p:Pawn,stage:'close-distant'|'distant-inert',access:()=>CandidateAccess):TrashChoice581|null {
 return thinkTrashFor582(w,p,trasher581(w,p),stage,access);
}
/** The same think for any actor (schema 582: a mechanoid) with its trasher. */
export function thinkTrashFor582(w:World,actor:Cell&{id:number},trasher:Trasher581,stage:'close-distant'|'distant-inert',access:()=>CandidateAccess):TrashChoice581|null {
 let fires:ReadonlySet<number>|undefined;
 const c:TrashContext581={w,actor,now:w.tick*10,hour:hourOfDay(calendarTick(w)),access,fires:()=>fires??=staticFireCells368(w),trasher,next:()=>healthRandom(w)};
 if(stage==='distant-inert')return trashBuildingsDistant581(c,true);
 return trashColonyClose581(c)??trashBuildingsDistant581(c,false);
}
/** A lazily computed reach shared by one think. */
export function lazyAccess581(w:World,p:Cell&{id:number},getBlocked:NavigationGrid):()=>CandidateAccess {
 let access:CandidateAccess|undefined;return ()=>access??=candidateAccess(w,p,getBlocked(),EMPTY_581);
}
/** The same job (def, target and giver): Pawn_JobTracker keeps it. */
export const sameTrashJob581=(job:RaidTrash581,choice:TrashChoice581):boolean=>
 job.targetId===choice.targetId&&!!job.plant===!!choice.plant&&job.giver===choice.giver&&job.act===choice.act;
/** Starts a trash job: a melee or demolish job holds a structure melee order.
 * Schema 635: a demolish strike at natural rock keeps its own stance. */
const ownStance581=(act:TrashAct581,targetId=0):boolean=>act==='ignite'||act==='throw'||act==='shoot'||targetId<0;
export function startTrash581(w:World,p:Pawn,choice:TrashChoice581):void {
 const r=p.raid!;
 r.trash581={targetId:choice.targetId,...(choice.plant?{plant:true as const}:{}),giver:choice.giver,act:choice.act,startCore:w.tick*10,interval:choice.interval};
 delete p.tactics;cancelShooting(p);p.path=[];r.goal=null;
 if(ownStance581(choice.act)){if(p.melee?.order)cancelMelee(p);}
 else p.melee={order:{targetId:choice.targetId,startedDowned:false,structure:true,auto:'trash581'},strike:p.melee?.strike??null};
}
/** Ends the trash job (and its melee order), keeping a committed edge or a
 * melee recovery. */
export function endTrash581(p:Pawn):void {
 const r=p.raid;if(!r?.trash581)return;
 if(p.melee?.order?.auto==='trash581')cancelMelee(p);
 delete r.trash581;p.path=[];r.goal=null;
}
/** Building_Turret is an IAttackTarget (ThingRequestGroup.AttackTarget). */
/** PawnUtility.EnemiesAreNearby(pawn, regions): a breadth-first traversal of
 * the regions the pawn may enter (its own door verdicts, TraverseParms.For
 * (pawn)), at most `regions` regions that are not doors, finds a spawned
 * attack target hostile to it: a person, an animal or a mechanoid (downed
 * ones too; a carried one is not spawned), or a player turret, listed in the
 * regions it touches. A colonist walled in a room the raider cannot enter is
 * not near, whatever the distance. */
export function enemiesAreNearby581(w:World,p:Pawn,grid:Uint8Array,regions=ENEMIES_NEARBY_REGIONS_581):boolean {
 return enemiesNear582(w,p,grid,regions,{
  pawn:q=>q!==p&&hostileTarget(p,q,w),animal:a=>hostileTarget(p,a,w),mech:m=>hostileTarget(p,m,w),turrets:!!p.raid&&!p.prisoner});
}
/** Which spawned attack targets are hostile to the actor (Thing.HostileTo). */
export interface EnemyFilter582 {
 pawn(q:Pawn):boolean;
 animal(a:import('./wildlife-state.ts').WildAnimal):boolean;
 mech(m:import('./mechanoid-state.ts').Mechanoid):boolean;
 /** the player's turrets are hostile to the actor */
 turrets:boolean;
}
/** EnemiesAreNearby for any actor (schema 582: a mechanoid). */
export function enemiesNear582(w:World,p:Cell&{id:number},grid:Uint8Array,regions:number,hostile:EnemyFilter582):boolean {
 const map=regionMapFor(w,grid),width=w.width,size=map.regionOf.length,doors=new Map<number,0|1>();
 actorObstacleWrites(w,p,(index,value)=>{const r=index>=0&&index<size?map.regionOf[index]!:-1;if(r>=0&&map.doorCell[r]===index)doors.set(index,value);});
 const traversal=regionTraversal(map,p.z*width+p.x,r=>{const cell=map.doorCell[r]!;return cell<0||(doors.get(cell)??map.grid[cell])===0;});
 const reached=(cells:Iterable<number>)=>regionSearchKey(map,traversal,cells,regions)<Infinity;
 const own=(q:Cell)=>[Math.round(q.z)*width+Math.round(q.x)];
 for(const q of w.pawns)if(q.state!=='dead'&&!carrierOf(w,q.id)&&hostile.pawn(q)&&reached(own(q)))return true;
 for(const a of w.wildlife?.animals??[])if(a.state!=='dead'&&!carrierOf(w,a.id)&&hostile.animal(a)&&reached(own(a)))return true;
 for(const m of w.mechanoids??[])if(m!==p&&m.state!=='dead'&&!m.health?.death&&m.shipCryptosleepHeldAt277===undefined&&hostile.mech(m)&&reached(own(m)))return true;
 if(hostile.turrets)for(const kind of TURRET_KINDS_582)for(const s of structuresOfKind(w,kind)){
  if(!playerStructure581(w,s))continue;
  // An impassable building is listed in the regions around its rectangle.
  const cells:number[]=[];
  for(const c of footprintCells(s))for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const x=c.x+dx,z=c.z+dz;if(x>=0&&z>=0&&x<width&&z<w.height)cells.push(z*width+x);}
  if(reached(cells))return true;
 }
 return false;
}
/** checkOverrideOnExpire with expireRequiresEnemiesNearby, or a damage taken
 * at least 180 ticks after the last damage check: the think tree runs again.
 * The region grid is read only when the expiry interval comes round. */
export function trashOverrideDue581(w:World,p:Pawn,job:RaidTrash581,grid:()=>Uint8Array):boolean {
 const now=w.tick*10,harm=p.harmAt574;
 if(harm!==undefined&&harm>(job.damageCheckCore??job.startCore)&&(job.damageCheckCore===undefined||harm>=job.damageCheckCore+TRASH_DAMAGE_CHECK_CORE_581)){job.damageCheckCore=harm;return true;}
 if(now<job.startCore+job.interval||!groupPawnInterval256(p.id,now,job.interval,10))return false;
 // Schema 650: a sapper's job expires whether enemies are near or not.
 return job.giver===SAPPER_GIVER_650||enemiesAreNearby581(w,p,grid());
}
/** A due think found while the raider cannot think: the job is marked and its
 * melee order dropped, so a melee recovery ends without a new strike; a walk
 * stops after its current edge. */
export function markTrashDue581(p:Pawn):void {
 const r=p.raid,job=r?.trash581;if(!job)return;
 job.due=true;if(p.melee?.order?.auto==='trash581')cancelMelee(p);
 p.path=[];r!.goal=null;
}
/** One decision of the held trash job. False when the job has ended (or never
 * applied) and the caller thinks again. */
export function advanceTrash581(w:World,p:Pawn,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader):boolean {
 const r=p.raid!,job=r.trash581;if(!job)return false;
 if(ownStance581(job.act,job.targetId)&&job.cast&&trashTracker582(w.schemaVersion)){
  // Stance_Cooldown: CancelBusyStanceSoft (a failed or ended job) keeps it;
  // the job ends with it, even when its target is gone (582).
  p.path=[];r.goal=null;p.state='idle';
  if(w.tick*10>=job.stanceCore!){endTrash581(p);return false;}
  return true;
 }
 if(job.act==='throw'||job.act==='shoot')return advanceThrow582(w,p,job,getBlocked,budget,getLight);
 if(job.targetId<0)return advanceRockStrike635(w,p,job,getBlocked,budget,getLight);
 if(job.act!=='ignite'){
  const order=p.melee?.order;
  if(!order||order.auto!=='trash581'||order.targetId!==job.targetId||!order.structure){endTrash581(p);return false;}
  processMelee(w,p,getBlocked,budget,getLight);
  // An unreachable or vanished target ended the melee: the job ends with it.
  if(r.trash581&&p.melee?.order?.auto!=='trash581'){delete r.trash581;r.goal=null;}
  return true;
 }
 const now=w.tick*10,target=trashThing581(w,job);
 if(!target){endTrash581(p);return false;}
 if(job.stanceCore===undefined){
  // GotoThing(Touch).FailOnBurningImmobile.
  if(isBurning368(w,target,staticFireCells368(w))){endTrash581(p);return false;}
  if(touches368(w,p,target)){
   // Pawn_NativeVerbs.TryStartIgnite: a warmup of 3 s x AimingDelayFactor.
   p.path=[];r.goal=null;p.state='idle';
   job.stanceCore=now+aimedWarmup361(IGNITE_WARMUP_CORE_368,aimingDelayFactor361(p));
   return true;
  }
  if(!p.path.length){
   if(!budget.remaining||p.planCooldown){p.state='idle';return true;}
   budget.remaining--;p.planCooldown=20;
   const route=igniteRoute368(w,p,target,candidateAccess(w,p,getBlocked(),EMPTY_581));
   // ensureReachable: the job ends on an unreachable target.
   if(!route){endTrash581(p);return true;}
   p.path=route.path;r.goal=route.cell;p.planCooldown=0;
   if(!p.path.length){p.state='idle';return true;}
  }
  const next=p.path[0]!;
  if(!canStep(w,p,next,getBlocked(),EMPTY_581)){p.path=[];r.goal=null;p.planCooldown=0;p.state='idle';return true;}
  p.state='moving';if(startTravel(w,p,next,getLight))shiftActorPath297(p.path);
  return true;
 }
 p.path=[];r.goal=null;p.state='idle';
 if(!job.cast){
  // Stance_Warmup: cancelled when the caster no longer touches the target;
  // FailOnBurningImmobile ends the whole job when the target burns.
  if(!touches368(w,p,target)||isBurning368(w,target,staticFireCells368(w))){endTrash581(p);return true;}
  if(now<job.stanceCore)return true;
  // Verb_Ignite.TryCastShot: FireUtility.TryStartFireIn at the closest cell.
  startFire(w,closestCell368(w,target,p),IGNITE_FIRE_SIZE_368);
  job.cast=true;job.stanceCore=now+IGNITE_COOLDOWN_CORE_368;
  return true;
 }
 if(now>=job.stanceCore){endTrash581(p);return false;}
 return true;
}
/** CheckForJobOverride found the same job: Pawn_JobTracker keeps it as it was. */
export function keepTrash581(p:Pawn,job:RaidTrash581):void {
 const r=p.raid!;r.trash581=job;
 if(!ownStance581(job.act,job.targetId))p.melee={order:{targetId:job.targetId,startedDowned:false,structure:true,auto:'trash581'},strike:p.melee?.strike??null};
}
/** Schema 582: the busy stance of an ignite or a throw (its warmup, then its
 * cooldown) outlives a job override, for CheckForJobOverride starts the next
 * job with cancelBusyStances false: the warmup still casts, and a due think
 * waits for the end of the cooldown. */
export function trashStanceBusy582(w:World,p:Pawn):boolean {
 const job=p.raid?.trash581;
 return !!job&&trashTracker582(w.schemaVersion)&&ownStance581(job.act,job.targetId)&&job.stanceCore!==undefined&&(!job.cast||w.tick*10<job.stanceCore);
}
/** JobDriver_CastVerbOnce for a frag grenade (schema 582). GotoCastPosition
 * finds the post once (the job ends when there is none, or when the walk
 * fails), PatherArrival, then CastVerb: Verb.TryStartCastOn needs the building
 * in range and in sight from the post; the warmup (90 ticks x
 * AimingDelayFactor) is cancelled, and the job ended, as soon as it is no
 * longer; the throw is followed by the verb's cooldown, after which the job
 * ends (FinishedBusy). FailOnDespawnedOrNull ends it when the building is
 * gone. */
function advanceThrow582(w:World,p:Pawn,job:RaidTrash581,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader):boolean {
 const r=p.raid!,now=w.tick*10,s=breachThingById635(w,job.targetId),any=job.act==='shoot';
 // Schema 614: JobGiver_AIBreaching sets preventFriendlyFire on its job.
 const noFriendlyFire=job.giver===BREACH_GIVER_614;
 if(!s){endTrash581(p);return false;}
 if(job.stanceCore===undefined){
  if(!job.post){
   if(!budget.remaining||p.planCooldown){p.state='idle';return true;}
   budget.remaining--;
   const verb=any?shootVerb622(w,p):throwVerb582(w,p),found=verb&&castPosition582(w,p,s,verb.profile.range,getBlocked());
   if(!found){endTrash581(p);return true;}
   job.post=found.post;p.path=found.path;r.goal=found.path.length?{...found.post}:null;
  }
  const post=job.post;
  if(p.x!==post.x||p.z!==post.z){
   if(!p.path.length){
    // The pather repaths to the same destination.
    if(!budget.remaining||p.planCooldown){p.state='idle';return true;}
    budget.remaining--;p.planCooldown=20;
    const route=routeToCell(w,post,candidateAccess(w,p,getBlocked(),EMPTY_581));
    if(!route?.length){endTrash581(p);return true;}
    p.path=route;r.goal={...post};p.planCooldown=0;
   }
   const next=p.path[0]!;
   if(!canStep(w,p,next,getBlocked(),EMPTY_581)){p.path=[];r.goal=null;p.planCooldown=0;p.state='idle';return true;}
   p.state='moving';if(startTravel(w,p,next,getLight))shiftActorPath297(p.path);
   return true;
  }
  p.path=[];r.goal=null;p.state='idle';
  const plan=structureThrow582(w,p,s,any);
  if(!plan){endTrash581(p);return false;}
  job.stanceCore=now+aimedWarmup361(plan.profile.warmupCoreTicks,aimingDelayFactor361(p));
  return true;
 }
 p.path=[];r.goal=null;p.state='idle';
 if(!job.cast){
  const plan=structureThrow582(w,p,s,any),bursting=job.shots!==undefined;
  if(!plan){
   if(!bursting){endTrash581(p);return false;}
   // Verb.TryCastNextBurstShot: the burst loses its line, the weapon cooldown
   // starts at this tick (schema 622).
   const verb=shootVerb622(w,p);
   if(!verb){endTrash581(p);return false;}
   delete job.shots;job.cast=true;job.stanceCore=now+verb.profile.cooldownCoreTicks;
   if(ordnance402(verb.weapon.item)?.singleUse)consumeLauncher622(w,verb.weapon);
   return true;
  }
  if(now<job.stanceCore)return true;
  emitStructureThrow582(w,p,s,plan,noFriendlyFire);
  if(!bursting)addBattleEntry653(w,{k:'fire',a:`pawn:${p.id}`,b:'kind'in s?`b:${s.kind}`:'r:rock',w:plan.weapon.item,...(plan.profile.burst?.shots??1)>1?{u:1}:{}});
  // Verb.WarmupComplete/TryCastNextBurstShot: the next shot of a burst follows
  // after its gap, the last one the weapon cooldown.
  const burst=any&&plan.profile.burst&&plan.profile.burst.shots>1?plan.profile.burst:undefined;
  const left=bursting?job.shots!-1:burst?burst.shots-1:0;
  if(left>0){job.shots=left;job.stanceCore=now+burstNextShotDelay340(burst!,!bursting);return true;}
  delete job.shots;
  if(ordnance402(plan.weapon.item)?.singleUse)consumeLauncher622(w,plan.weapon);
  job.cast=true;job.stanceCore=now+plan.profile.cooldownCoreTicks;
  return true;
 }
 if(now>=job.stanceCore){endTrash581(p);return false;}
 return true;
}
/** Schema 635: JobDriver_CastVerbOnce of the breach axe's Demolish verb at a
 * natural rock wall (the Mineable building Core breaks like any other): the
 * walk to the melee position chosen by JobGiver_AIBreaching, one strike (the
 * Demolish tool's damage, randomised as a melee hit, then x 10 x 0.75 for an
 * impassable building, as melee.ts does to a wall), then the tool's recovery,
 * after which the job ends. The rock takes the damage as a non-mining one. */
function advanceRockStrike635(w:World,p:Pawn,job:RaidTrash581,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader):boolean {
 const r=p.raid!,now=w.tick*10,rock=breachThingById635(w,job.targetId);
 if(!rock||job.act!=='demolish'||!job.post){endTrash581(p);return false;}
 if(job.stanceCore!==undefined){p.path=[];r.goal=null;p.state='idle';if(now>=job.stanceCore){endTrash581(p);return false;}return true;}
 const post=job.post;
 if(p.x!==post.x||p.z!==post.z){
  if(!p.path.length){
   if(!budget.remaining||p.planCooldown){p.state='idle';return true;}
   budget.remaining--;p.planCooldown=20;
   const route=routeToCell(w,post,candidateAccess(w,p,getBlocked(),EMPTY_581));
   if(!route?.length){endTrash581(p);return true;}
   p.path=route;r.goal={...post};p.planCooldown=0;
  }
  const next=p.path[0]!;
  if(!canStep(w,p,next,getBlocked(),EMPTY_581)){p.path=[];r.goal=null;p.planCooldown=0;p.state='idle';return true;}
  p.state='moving';if(startTravel(w,p,next,getLight))shiftActorPath297(p.path);
  return true;
 }
 p.path=[];r.goal=null;p.state='idle';
 if(Math.max(Math.abs(post.x-rock.x),Math.abs(post.z-rock.z))!==1){endTrash581(p);return false;}
 // A melee recovery or a busy stance still running delays the strike.
 if(p.melee?.strike||p.shooting?.stance||(p.motion?.end??0)>w.tick)return true;
 const tool=meleeTools(w,p).find(t=>isBreachAxeTool402(t.id)&&t.id.endsWith('-demolish'));
 if(!tool){endTrash581(p);return false;}
 const state={rng:w.rng},raw=Math.max(1,tool.damage*(.8+healthRandom(state)*.4)),floor=Math.floor(raw),damage=floor+(healthRandom(state)<raw-floor?1:0);
 w.rng=state.rng;
 strikeMineable(w,undefined,{x:rock.x,z:rock.z},undefined,undefined,Math.round(damage*10*.75));
 job.cast=true;job.stanceCore=now+tool.cooldownCore;
 return true;
}
