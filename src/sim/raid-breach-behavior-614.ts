import {addBattleEntry653} from './battle-log-653.ts';
import {shiftActorPath297} from './actor-path-source-297.ts';
import {startTravel} from './movement.ts';
import {canStep,routeToCell} from './pathfinding.ts';
import {candidateAccess} from './candidate-access.ts';
import {newTactics} from './tactics-state.ts';
import {processTactics} from './tactics.ts';
import {processMelee} from './melee.ts';
import {cancelMelee} from './melee-state.ts';
import {cancelShooting} from './shooting-state.ts';
import {distanceSquared} from './affiliation.ts';
import {healthRandom} from './health.ts';
import {equippedWeapon,isRangedWeaponItem} from './equipment-rules.ts';
import {rangedWeaponProfile,shootingAccuracy} from './ranged-statistics.ts';
import {meleeTools} from './melee-statistics.ts';
import {isBreachAxeTool402} from './breach-axe-402.ts';
import {lordInDanger574,takeCombatDrug574} from './raider-gear-574.ts';
import {advanceTrash581,endTrash581,flammableBuilding581,keepTrash581,playerStructure581,markTrashDue581,trashOverrideDue581,trashStanceBusy582,BREACH_GIVER_614,type RaidTrash581,type TrashAct581} from './raid-trash-581.ts';
import {castPosition582,grenadesInHand582,shootVerb622,structureShotTarget582,throwVerb582} from './grenade-trash-582.ts';
import {findShotLine,type ShotGrid} from './combat-space.ts';
import {captureWorldShotGrid} from './combat-world.ts';
import {shotAim,shotCover} from './combat-report.ts';
import {captureWorldProjectileTargets} from './projectile-world.ts';
import {emitOrdnance402} from './emp-emission.ts';
import {emitRevolverBullet,type BulletEmissionInput} from './bullet-emission.ts';
import {burstNextShotDelay340} from './blowback-340.ts';
import {mechGunBreach638} from './raid-arrival-638.ts';
import {registerWorldProjectile} from './projectile-system.ts';
import {weatherShotFactor} from './weather-exposure.ts';
import {blindSmokeOnLine402} from './blind-smoke-402.ts';
import {friendlyFireFactor} from './game-profile.ts';
import {mechaAssessment} from './mechanoid-health.ts';
import {mechanoidGunId,mechanoidRangedProfile,THUMP_EXPLOSION_612} from './mechanoid-ranged-profile.ts';
import {captureStandability} from './furniture-travel.ts';
import {groundFire} from './fire-rules.ts';
import {structureById} from './structure-navigation.ts';
import {moveToward} from './travel.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {isBarrier} from './barriers.ts';
import {mechRaidGroup261} from './mechanical-raid-groups-261.ts';
import {breachThingById635,HARMED_FIGHT_RADIUS_635,isRock635,mechHarmedRecently635,type BreachThing635} from './raid-breach-635.ts';
import {
 BREACH_JOB_MIN_614,BREACH_JOB_MAX_614,BREACH_UPDATE_TICKS_614,MARKER_DANGER_614,MARKER_FIRING_614,
 assignBreachDuties614,blocksBreaching614,breachDutyOf614,breachMarkers614,breachReachable614,captureBreachMap614,findBuildingToBreach614,
 lineCells614,planBreach614,resetBreach614,shouldBreachBuilding614,visitDangerousCells614,
 type BreachDuty614,type BreachLord614,type BreachMap614,type BreachRole614,
} from './raid-breach-614.ts';
import type {RaidGroup} from './raid-state.ts';
import type {MechanoidRaidGroup} from './mechanoid-raid-state.ts';
import type {Mechanoid} from './mechanoid-state.ts';
import type {CandidateAccess} from './navigation-types.ts';
import type {NavigationGrid,SearchBudget} from './work-planner.ts';
import type {LightReader} from './light-environment.ts';
import type {Cell,Pawn,Structure,World} from './types.ts';

const EMPTY:ReadonlySet<number>=new Set();
/** JobGiver_AIFightEnemies of the Breaching duty: 12/15 cells, then 65/72;
 * the harmed-recently branch reads 600 ticks. */
const BREACH_FIGHT_RADIUS_614=12,HARMED_RECENTLY_CORE_614=600;
/** JobGiver_AIBreaching: the duty's focus within 5 cells is reached. */
const REACHED_DUTY_DIST_SQ_614=25;

/* ---- One map capture per tick ---- */

const captures=new WeakMap<World,{tick:number;structures:number;map:BreachMap614}>();
export function breachMap614(w:World):BreachMap614 {
 const c=captures.get(w);
 if(c&&c.tick===w.tick&&c.structures===w.structures.length&&c.map.w===w)return c.map;
 const map=captureBreachMap614(w);captures.set(w,{tick:w.tick,structures:w.structures.length,map});return map;
}

/* ---- The breaching verb (BreachingUtility.FindVerbToUseForBreaching) ---- */

export interface BreachVerb614 {
 /** throw: a frag grenade (ai_IsBuildingDestroyer); demolish: the breach axe;
  * thump: the termite's cannon; ranged: any other gun; melee: no destroyer */
 kind:'throw'|'demolish'|'thump'|'ranged'|'melee';
 range:number;rangedWeapon:boolean;
 /** IsSoloAttackVerb: ai_AvoidFriendlyFireRadius above 0 (a rocket launcher), */
 solo?:true;
 /** a verb of the Flame damage (CanDamageTarget: only a flammable target) */
 flame?:true;
 /** PaintSplashDamage radius, or -1 for a melee verb */
 splash:number;
}
/** Schema 622, the verbs the breach machinery meets on an ordinary weapon:
 * UsableVerb refuses a verb that does not harm health (EMP and smoke), the
 * rocket launchers carry ai_AvoidFriendlyFireRadius (5 and 8 cells), the
 * incendiary launcher and the Molotov cocktail deal Flame damage. */
const HARMLESS_VERBS_622:ReadonlySet<string>=new Set(['emp-launcher','emp-grenades','smoke-launcher']);
const AVOID_FRIENDLY_FIRE_622:Readonly<Record<string,number>>={'triple-rocket-launcher':5,'doomsday-rocket-launcher':8};
const FLAME_VERBS_622:ReadonlySet<string>=new Set(['incendiary-launcher','molotovs']);
export function humanBreachVerb614(w:World,p:Pawn):BreachVerb614|undefined {
 const weapon=equippedWeapon(w,p);if(!weapon?.weapon)return;
 if(grenadesInHand582(w,p)){const thrown=throwVerb582(w,p);return thrown?{kind:'throw',range:thrown.profile.range,rangedWeapon:true,splash:2}:undefined;}
 if(meleeTools(w,p).some(t=>isBreachAxeTool402(t.id)&&t.id.endsWith('-demolish')))return {kind:'demolish',range:0,rangedWeapon:false,splash:-1};
 // A verb that is not usable (a shield belt or a missing hand, the spent or
 // harmless weapon) leaves the pawn without any: an escort.
 const verb=shootVerb622(w,p);
 if(verb){
  if(HARMLESS_VERBS_622.has(weapon.item))return;
  return {kind:'ranged',range:verb.profile.range,rangedWeapon:true,splash:2,
   ...AVOID_FRIENDLY_FIRE_622[weapon.item]?{solo:true as const}:{},...FLAME_VERBS_622.has(weapon.item)?{flame:true as const}:{}};
 }
 return rangedWeaponProfile(weapon.item,weapon.weapon.quality)?undefined:{kind:'melee',range:0,rangedWeapon:false,splash:-1};
}
/** BreachingUtility.CanDamageTarget (natural rock never burns). */
export const canDamageTarget622=(verb:BreachVerb614,s:BreachThing635):boolean=>!verb.flame||!isRock635(s)&&flammableBuilding581(s);
export function mechBreachVerb614(m:Mechanoid):BreachVerb614|undefined {
 const profile=mechanoidRangedProfile(m.mechKind);if(!profile)return;
 // Schema 638: the centipede burner's inferno cannon is a Flame verb
 // (CanDamageTarget: a flammable target only).
 return m.mechKind==='termite'?{kind:'thump',range:profile.range,rangedWeapon:true,splash:Math.max(2,THUMP_EXPLOSION_612.radius)}
  :{kind:'ranged',range:profile.range,rangedWeapon:true,splash:2,...m.mechKind==='centipede-burner'?{flame:true as const}:{}};
}
const roleOf=(verb:BreachVerb614|undefined,mech:boolean):BreachRole614=>!verb||verb.kind==='melee'?'escort':!mech&&verb.solo?'solo':verb.kind==='demolish'?'melee-destructive':verb.kind==='ranged'?'ranged-general':'ranged-destructive';
const destroyer=(verb:BreachVerb614|undefined):verb is BreachVerb614=>!!verb&&(verb.kind==='throw'||verb.kind==='demolish'||verb.kind==='thump');

/* ---- The Lord (LordToil_AssaultColonyBreaching.UpdateAllDuties) ---- */

/** Lord.ownedPawns: standing members on the map; a downed one is lost. */
export function breachOwnedHumans614(w:World,group:RaidGroup):Pawn[] {
 const out:Pawn[]=[];
 for(const id of group.members){const p=w.pawns.find(q=>q.id===id);if(p&&p.state!=='dead'&&p.state!=='downed'&&!p.prisoner&&p.raid?.group===group.id&&!p.raid.exiting&&!p.raid.kidnap261)out.push(p);}
 return out;
}
export function breachOwnedMechs614(w:World,group:MechanoidRaidGroup):Mechanoid[] {
 const out:Mechanoid[]=[];
 for(const id of group.members){const m=w.mechanoids?.find(q=>q.id===id);if(m&&m.state!=='dead'&&m.state!=='downed'&&m.raid?.group===group.id&&m.psychicBerserk417===undefined)out.push(m);}
 return out;
}
/** Pawn.CanReach(breachStart) for each member: cells a hostile walker passes
 * (no building, no colony door). */
function reachesStart(m:BreachMap614,start:Cell):Uint8Array {
 const reached=new Uint8Array(m.width*m.height),pass=(i:number)=>!m.terrain[i]&&!m.solid[i]&&!m.door[i],origin=start.z*m.width+start.x;
 const queue=[origin];reached[origin]=1;
 for(let head=0;head<queue.length;head++){const i=queue[head]!,x=i%m.width,z=Math.floor(i/m.width);
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=m.width||nz>=m.height)continue;const j=nz*m.width+nx;
   if(!reached[j]&&pass(j)&&!(dx&&dz&&(!pass(z*m.width+nx)||!pass(nz*m.width+x)))){reached[j]=1;queue.push(j);}}}
 return reached;
}
function updateLord(w:World,lord:BreachLord614,owned:readonly (Cell&{id:number})[],verbOf:(id:number)=>BreachVerb614|undefined,mech:boolean,rangedOf?:(id:number)=>boolean):void {
 if(!owned.length)return;
 const m=breachMap614(w),draw=()=>healthRandom(w);
 // CreateBreachPath asks no pawn's avoid grid (MapGridRequest.For without a
 // pawn): the Smart variant changes the raiders' own paths only.
 if(!lord.dest)planBreach614(m,lord,owned[0]!,owned.length,draw);
 const reach=reachesStart(m,lord.start!);
 const members=owned.map(a=>{
  const verb=verbOf(a.id),cell=Math.round(a.z)*m.width+Math.round(a.x);
  return {id:a.id,role:reach[cell]?roleOf(verb,mech):'lost' as BreachRole614,range:verb?.range??0,rangedWeapon:rangedOf?rangedOf(a.id):!!verb?.rangedWeapon};
 });
 // A raider's ordinary gun fires at the wall from schema 622, a machine's
 // gun (a lancer's charge lance, a centipede's) from schema 638: Core's
 // pawnsRangedGeneral take the breach when nobody holds a destroyer verb.
 if(mech&&!mechGunBreach638(w.schemaVersion)&&!members.some(x=>x.role==='melee-destructive'||x.role==='ranged-destructive'))for(const x of members)if(x.role==='ranged-general')x.role='escort';
 assignBreachDuties614(lord,members,draw);
}
/** The Lord's duties every 300 Core ticks from the toil's start, and at once
 * when it has no path yet. */
export function updateHumanBreachLord614(w:World,group:RaidGroup,force=false):void {
 const lord=group.breach614;if(!lord||group.phase!=='assault')return;
 if(!force&&lord.dest&&(w.tick-group.startedAt)%BREACH_UPDATE_TICKS_614!==0)return;
 updateLord(w,lord,breachOwnedHumans614(w,group),id=>{const p=w.pawns.find(q=>q.id===id);return p&&humanBreachVerb614(w,p);},false,id=>{const p=w.pawns.find(q=>q.id===id);return !!p&&isRangedWeaponItem(equippedWeapon(w,p)?.item);});
}
export function updateMechBreachLord614(w:World,group:MechanoidRaidGroup,force=false,core=w.tick*10):void {
 const lord=group.breach614;if(!lord||group.phase!=='assault')return;
 if(!force&&lord.dest&&(core-group.stage.activatedAtCore)%(BREACH_UPDATE_TICKS_614*10)!==0)return;
 updateLord(w,lord,breachOwnedMechs614(w,group),id=>{const m=w.mechanoids?.find(q=>q.id===id);return m&&mechBreachVerb614(m);},true);
}

/* ---- The breaching target of one member (JobGiver_AIBreaching) ---- */

/** The solo attacker still holds a usable verb (Core reads a dead pawn's
 * dropped equipment the same way; a downed one has left the Lord). */
function soloArmed622(w:World,id:number):boolean {
 const p=w.pawns.find(q=>q.id===id);return !!p&&p.state!=='dead'&&p.state!=='downed'&&!!humanBreachVerb614(w,p);
}
/** LordToil_AssaultColonyBreaching.UpdateCurrentBreachTarget. A new target of
 * the colony may go to one solo attacker (a rocket launcher), one time in five
 * (schema 622); the others then stand down. */
function currentTarget(w:World,lord:BreachLord614):BreachThing635|undefined {
 if(lord.targetId!==null&&!breachThingById635(w,lord.targetId))lord.targetId=null;
 if(lord.soloId!==undefined&&!soloArmed622(w,lord.soloId))lord.targetId=null;
 if(lord.targetId!==null)return breachThingById635(w,lord.targetId);
 lord.targetId=findBuildingToBreach614(breachMap614(w),lord)?.id??null;
 delete lord.soloId;
 const target=breachThingById635(w,lord.targetId),solos=lord.duties.filter(d=>d.solo);
 // CanSoloAttackTargetBuilding: the player's buildings only (natural rock has no faction).
 if(target&&!isRock635(target)&&solos.length&&playerStructure581(w,target)&&healthRandom(w)<.2){
  const pick=solos[Math.floor(healthRandom(w)*solos.length)]!;
  if(soloArmed622(w,pick.id))lord.soloId=pick.id;
 }
 return target;
}
const splashOf=(w:World,lord:BreachLord614)=>(id:number)=>{
 const p=w.pawns.find(q=>q.id===id);if(p)return humanBreachVerb614(w,p)?.splash;
 const m=w.mechanoids?.find(q=>q.id===id);return m?mechBreachVerb614(m)?.splash:undefined;
};
/** SafeUseableFiringPosition. */
function safeFiringPosition(w:World,reach:Uint8Array,marker:Uint8Array,fire:ReadonlySet<number>,c:Cell):boolean {
 const i=c.z*w.width+c.x;return !!reach[i]&&marker[i]!==MARKER_FIRING_614&&!fire.has(i);
}
const groundFires=(w:World)=>new Set((w.fires?.items??[]).filter(groundFire).map(f=>f.z*w.width+f.x));
/** TryFindMeleeCastPosition: the attacker's own cell when it touches the
 * building, else the first safe reachable adjacent cell. */
function meleePost(w:World,actor:Cell,s:BreachThing635,reach:Uint8Array,marker:Uint8Array,access:CandidateAccess):Cell|undefined {
 const fire=groundFires(w);
 if(safeFiringPosition(w,reach,marker,fire,actor)&&Math.max(Math.abs(actor.x-s.x),Math.abs(actor.z-s.z))===1&&(actor.x===s.x||actor.z===s.z))return {x:actor.x,z:actor.z};
 for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]] as const){
  const c={x:s.x+dx,z:s.z+dz};if(c.x<0||c.z<0||c.x>=w.width||c.z>=w.height)continue;
  if(safeFiringPosition(w,reach,marker,fire,c)&&access.has(c.z*w.width+c.x))return c;
 }
}
/** The ranged validator: a safe cell from which no other breacher's firing
 * position lies in the line or the splash. */
function rangedValidator(w:World,reach:Uint8Array,marker:Uint8Array,s:BreachThing635,splash:number):(c:Cell)=>boolean {
 const fire=groundFires(w);
 return c=>{
  if(!safeFiringPosition(w,reach,marker,fire,c))return false;
  let danger=false;visitDangerousCells614(w,c,s,splash,i=>{if(marker[i]===MARKER_FIRING_614)danger=true;});
  return !danger;
 };
}
/** A breaching machine's cast position (CastPositionFinder with the Lord's
 * range and the validator): the machine's own cell first, then the target's
 * square, scored as castPosition582 without cover, avoid grid or traps. */
function mechPost(w:World,m:Mechanoid,s:BreachThing635,range:number,maxRange:number,valid:(c:Cell)=>boolean,access:CandidateAccess,grid:ShotGrid):Cell|undefined {
 const target=structureShotTarget582(s),at=target.cell,stands=captureStandability(w),f=Math.fround;
 const max2=f(maxRange*maxRange),spread=Math.ceil(maxRange),originRange=Math.sqrt(distanceSquared(m,at)),optimal=f(range*f(.8)*(range*f(.8)));
 let best:Cell|undefined,preference=f(.001);
 const evaluate=(post:Cell)=>{
  const index=post.z*w.width+post.x,toTarget=distanceSquared(post,at);
  if(toTarget>max2||!stands(post)||!access.has(index))return;
  const travelled=f(Math.sqrt(distanceSquared(m,post))),effective=originRange>100?f(Math.max(0,travelled-(originRange-100))):travelled;
  let score=f(f(.3)*Math.pow(f(.967),effective));
  score=f(score*f(f(.7)+f(.3)*f(1-f(Math.abs(toTarget-optimal)/optimal)))*(toTarget<25?.5:1));
  if(score<preference||!valid(post)||!findShotLine(grid,post,target,range).ok)return;
  best={x:post.x,z:post.z};preference=score;
 };
 evaluate(m);
 if(preference<1)for(let z=Math.max(0,at.z-spread);z<=Math.min(w.height-1,at.z+spread);z++)for(let x=Math.max(0,at.x-spread);x<=Math.min(w.width-1,at.x+spread);x++)evaluate({x,z});
 return best;
}
/** UpdateBreachingTarget for one member: the Lord's current building and a
 * firing position kept until it is no longer valid. */
function updateMemberTarget(w:World,lord:BreachLord614,duty:BreachDuty614,actor:Cell&{id:number},verb:BreachVerb614,access:()=>CandidateAccess,find:(s:BreachThing635,reach:Uint8Array,marker:Uint8Array)=>Cell|undefined):void {
 const current=currentTarget(w,lord),m=breachMap614(w);
 const marker=breachMarkers614(m,lord,splashOf(w,lord));
 let bt=duty.target,changed=false;
 if(bt){
  const s=breachThingById635(w,bt.id),here=Math.round(actor.z)*w.width+Math.round(actor.x);
  if(!s||current?.id!==bt.id||marker[here]===MARKER_DANGER_614
   ||bt.post&&verb.kind!=='demolish'&&!findShotLine(captureWorldShotGrid(w),bt.post,structureShotTarget582(s),verb.range).ok
   ||bt.post&&!access().has(bt.post.z*w.width+bt.post.x)
   ||lord.soloId!==undefined&&lord.soloId!==actor.id){bt=undefined;changed=true;}
 }
 if(!bt&&current){bt={id:current.id,post:null};changed=true;}
 // A solo verb only fires as the solo attacker; the others only while there is none.
 const mayFire=verb.solo?lord.soloId===actor.id:lord.soloId===undefined;
 if(bt&&!bt.post&&current&&mayFire&&canDamageTarget622(verb,current)){
  const post=find(current,breachReachable614(m,lord),marker);
  if(post){bt={id:bt.id,post};changed=true;}
 }
 if(changed){if(bt)duty.target=bt;else delete duty.target;delete duty.shot;}
}
/** Notify_ReachedDutyLocation: the focus within 5 cells and in the same room
 * (an unbroken straight line here). */
function reachedDest(m:BreachMap614,actor:Cell,dest:Cell):boolean {
 if(distanceSquared(actor,dest)>=REACHED_DUTY_DIST_SQ_614)return false;
 let clear=true;lineCells614({x:Math.round(actor.x),z:Math.round(actor.z)},dest,(x,z)=>{if(blocksBreaching614(m,z*m.width+x))clear=false;});
 return clear;
}

/** JobGiver_WanderNearDutyLocation (wanderRadius 8) of an escort already
 * within its radius: a random standable cell reachable within 8 cells of the
 * escortee (ten tries in the square, kept inside the disc). */
const ESCORT_WANDER_RADIUS_614=8;
export function wanderCell614(w:World,actor:Cell,root:Cell,access:CandidateAccess,r=ESCORT_WANDER_RADIUS_614):Cell|undefined {
 const stands=captureStandability(w);
 for(let k=0;k<10;k++){
  const dx=Math.floor(healthRandom(w)*(2*r+1))-r,dz=Math.floor(healthRandom(w)*(2*r+1))-r,c={x:Math.round(root.x)+dx,z:Math.round(root.z)+dz};
  if(dx*dx+dz*dz>r*r||c.x<0||c.z<0||c.x>=w.width||c.z>=w.height||c.x===Math.round(actor.x)&&c.z===Math.round(actor.z))continue;
  if(stands(c)&&access.has(c.z*w.width+c.x))return c;
 }
}

/* ---- People ---- */

const walk=(w:World,p:Pawn,getBlocked:NavigationGrid,getLight:LightReader):void=>{
 const next=p.path[0];if(!next){p.state='idle';return;}
 if(!canStep(w,p,next,getBlocked(),EMPTY)){p.path=[];p.raid!.goal=null;p.planCooldown=0;p.state='idle';return;}
 p.state='moving';if(startTravel(w,p,next,getLight))shiftActorPath297(p.path);
};
/** The Breaching and Escort duties of a breach raider. False when the raider
 * holds the backup AssaultColony duty (or none): the ordinary assault runs. */
export function processBreachRaider614(w:World,p:Pawn,group:RaidGroup,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader):boolean {
 const lord=group.breach614!,r=p.raid!,duty=breachDutyOf614(lord,p.id);
 if(!duty||duty.kind==='assault')return false;
 // JobGiver_TakeCombatEnhancingDrug: always for a breacher, in danger only for an escort.
 if(takeCombatDrug574(w,p,()=>duty.kind==='breach'||lordInDanger574(w,p,breachOwnedHumans614(w,group))))return true;
 let override:RaidTrash581|undefined;
 if(r.trash581){
  if(trashStanceBusy582(w,p)){if(!r.trash581.due&&trashOverrideDue581(w,p,r.trash581,getBlocked))markTrashDue581(p);if(advanceTrash581(w,p,getBlocked,budget,getLight))return true;}
  else if(!r.trash581.due&&!budget.remaining&&trashOverrideDue581(w,p,r.trash581,getBlocked)){markTrashDue581(p);p.state='idle';return true;}
  else if(r.trash581.due&&!budget.remaining){p.state='idle';return true;}
  else if(budget.remaining&&(r.trash581.due||trashOverrideDue581(w,p,r.trash581,getBlocked))){override=r.trash581;delete override.due;endTrash581(p);p.planCooldown=0;}
  else if(advanceTrash581(w,p,getBlocked,budget,getLight))return true;
 }
 if(p.melee?.order?.structure){if(w.structures.some(s=>s.id===p.melee!.order!.targetId&&isBarrier(s))){processMelee(w,p,getBlocked,budget,getLight);return true;}cancelMelee(p);p.path=[];r.goal=null;}
 // A fight under way goes on (JobGiver_AIFightEnemies keeps its target).
 if(p.tactics){processTactics(w,p,getBlocked,budget,getLight,undefined,false,true);if(p.tactics&&p.tactics.targetId!==null)return true;delete p.tactics;}
 if(!override&&p.path.length&&p.planCooldown){walk(w,p,getBlocked,getLight);return true;}
 if(!budget.remaining||p.planCooldown){if(override&&!r.trash581)r.trash581={...override,due:true};p.state='idle';return true;}
 const fight=(center:Cell|undefined,radius?:number):boolean=>{
  if(!budget.remaining)return false;
  p.planCooldown=0;p.tactics=newTactics();
  processTactics(w,p,getBlocked,budget,getLight,center&&radius!==undefined?{center:{x:center.x,z:center.z},radius}:undefined,false,true);
  if(p.tactics&&p.tactics.targetId!==null){r.goal=null;return true;}
  delete p.tactics;return false;
 };
 const finish=()=>{p.planCooldown=20;p.path=[];r.goal=null;p.state='idle';return true;};
 if(duty.kind==='escort'){
  const escortee=w.pawns.find(q=>q.id===duty.escortee&&q.state!=='dead');
  // JobGiver_AIDefendEscortee, then JobGiver_AIFollowEscortee.
  if(fight(escortee??p,65))return true;
  if(escortee&&distanceSquared(p,escortee)>(duty.radius??15)**2){moveToward(w,p,escortee,false,getBlocked,budget,false,getLight);r.goal=p.path.at(-1)??null;p.planCooldown=20;return true;}
  // JobGiver_WanderNearDutyLocation around the escortee.
  if(!escortee||!budget.remaining)return finish();
  budget.remaining--;const access=candidateAccess(w,p,getBlocked(),EMPTY),c=wanderCell614(w,p,escortee,access),path=c&&routeToCell(w,c,access);
  if(!path?.length)return finish();
  p.path=path;r.goal=path.at(-1)??null;p.planCooldown=20;walk(w,p,getBlocked,getLight);return true;
 }
 const harmed=p.harmAt574!==undefined&&w.tick*10-p.harmAt574<HARMED_RECENTLY_CORE_614;
 if(harmed&&fight(undefined))return true;
 if(fight(p,BREACH_FIGHT_RADIUS_614))return true;
 if(breachThink(w,p,lord,duty,override,getBlocked,budget,getLight))return true;
 if(fight(undefined))return true;
 return finish();
}
function breachThink(w:World,p:Pawn,lord:BreachLord614,duty:BreachDuty614,override:RaidTrash581|undefined,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader):boolean {
 const r=p.raid!,m=breachMap614(w);
 if(lord.dest&&reachedDest(m,p,lord.dest)){
  resetBreach614(lord);const group=w.raids?.active?.id===r.group?w.raids.active:w.raids?.extraActive261?.find(g=>g.id===r.group);
  if(group)updateHumanBreachLord614(w,group,true);
  return false;
 }
 const verb=humanBreachVerb614(w,p);if(!verb)return false;
 if(!budget.remaining)return false;
 budget.remaining--;
 let access:CandidateAccess|undefined;const reach=()=>access??=candidateAccess(w,p,getBlocked(),EMPTY);
 updateMemberTarget(w,lord,duty,p,verb,reach,(s,reachable,marker)=>verb.kind==='demolish'||verb.kind==='melee'
  ?meleePost(w,p,s,reachable,marker,reach())
  :castPosition582(w,p,s,verb.range,getBlocked(),{maxRange:lord.soloId===undefined?Math.min(lord.maxRange,verb.range):verb.range,valid:rangedValidator(w,reachable,marker,s,verb.splash)})?.post);
 const bt=duty.target;
 if(!bt){
  if(lord.dest&&reach().has(lord.dest.z*w.width+lord.dest.x)){
   const path=routeToCell(w,lord.dest,reach());
   if(path?.length){p.path=path;r.goal={...lord.dest};p.planCooldown=20;walk(w,p,getBlocked,getLight);return true;}
  }
  return false;
 }
 if(!bt.post)return false;
 const s=breachThingById635(w,bt.id);if(!s)return false;
 const act:TrashAct581=verb.kind==='demolish'?'demolish':verb.kind==='throw'?'throw':verb.kind==='ranged'?'shoot':'melee';
 if(act==='melee'&&(verb.kind!=='melee'||isRock635(s)))return false;
 const aimed=act==='throw'||act==='shoot';
 if(override&&override.giver===BREACH_GIVER_614&&override.targetId===s.id&&override.act===act){keepTrash581(p,override);}
 else {
  const interval=BREACH_JOB_MIN_614+Math.floor(healthRandom(w)*(BREACH_JOB_MAX_614-BREACH_JOB_MIN_614+1));
  r.trash581={targetId:s.id,giver:BREACH_GIVER_614,act,startCore:w.tick*10,interval,...aimed?{post:{...bt.post}}:{}};
  delete p.tactics;cancelShooting(p);p.path=[];r.goal=null;
  // Schema 635: a strike at natural rock is its own stance, without a melee order.
  if(isRock635(s))r.trash581.post={...bt.post};
  else if(!aimed)p.melee={order:{targetId:s.id,startedDowned:false,structure:true,auto:'trash581'},strike:p.melee?.strike??null};
 }
 p.planCooldown=0;
 if(!advanceTrash581(w,p,getBlocked,budget,getLight)){p.state='idle';}
 return true;
}

/* ---- Machines ---- */

/** Core's Breaching and Escort duties of a breach mechanoid, for the
 * controller's goal step (after JobGiver_AIFightEnemies found nothing). True
 * when the machine holds such a duty; m.path is then its walk, if any. */
export function mechBreachDuty614(w:World,m:Mechanoid):{lord:BreachLord614;duty:BreachDuty614;group:MechanoidRaidGroup}|undefined {
 const group=m.raid&&(w.raids?.mechActive?.id===m.raid.group?w.raids.mechActive:w.raids?.extraMechActive261?.find(g=>g.id===m.raid!.group));
 const lord=group?.breach614;if(!group||!lord||group.phase!=='assault')return;
 const duty=breachDutyOf614(lord,m.id);if(!duty||duty.kind==='assault')return;
 return {lord,duty,group};
}
/** Whether a breaching termite fights first: an enemy within 12 cells it can
 * hit (JobGiver_AIFightEnemies 12/15 before JobGiver_AIBreaching). Schema 635:
 * a machine harmed within 600 ticks (ThinkNode_HarmedRecently) answers any
 * enemy within 65 cells first; the ordinary fight then finds its position. */
export function mechFightsFirst614(w:World,m:Mechanoid,enemies:readonly (Cell&{id:number})[],grid:ShotGrid,harmed=false):boolean {
 const profile=mechanoidRangedProfile(m.mechKind);if(!profile)return false;
 if(harmed)for(const e of enemies)if(distanceSquared(m,e)<=HARMED_FIGHT_RADIUS_635**2)return true;
 for(const e of enemies)if(distanceSquared(m,e)<=BREACH_FIGHT_RADIUS_614**2&&findShotLine(grid,m,{cell:{x:Math.round(e.x),z:Math.round(e.z)}},profile.range).ok)return true;
 return false;
}
/** Schema 635: the breach Lord's record of its machines' last external harm. */
export const mechHarmedBreach635=(w:World,m:Mechanoid):boolean=>mechHarmedRecently635(mechRaidGroup261(w,m.raid?.group)?.breach614?.harmed635,m.id,effectiveCore297(w));
export type MechBreachStep614='busy'|'walk'|'none';
/** One decision of a breaching or escorting machine. 'busy': it stands
 * (warmup, cooldown, cast); 'walk': m.path holds its walk; 'none': nothing to
 * do (the controller idles it). */
export function mechBreachStep614(w:World,m:Mechanoid,blocked:Uint8Array,budget:SearchBudget):MechBreachStep614 {
 const own=mechBreachDuty614(w,m);if(!own)return 'none';
 const {lord,duty}=own,core=w.tick*10;
 if(duty.kind==='escort'){
  const escortee=w.mechanoids?.find(q=>q.id===duty.escortee&&q.state!=='dead');
  if(!escortee)return 'none';
  if(!budget.remaining)return 'busy';budget.remaining--;
  const access=candidateAccess(w,m,blocked,EMPTY,true);
  // Within its radius: JobGiver_WanderNearDutyLocation around the escortee.
  if(distanceSquared(m,escortee)<=(duty.radius??15)**2){const c=wanderCell614(w,m,escortee,access),path=c&&routeToCell(w,c,access);if(!path?.length)return 'none';m.path=path;return 'walk';}
  let best:Cell|undefined,bestD=Infinity;
  for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const c={x:escortee.x+dx,z:escortee.z+dz};if(c.x<0||c.z<0||c.x>=w.width||c.z>=w.height||!access.has(c.z*w.width+c.x))continue;const d=dx*dx+dz*dz;if(d<bestD){bestD=d;best=c;}}
  const path=best&&routeToCell(w,best,access);if(!path?.length)return 'none';
  m.path=path;return 'walk';
 }
 const verb=mechBreachVerb614(m);if(!verb||verb.kind!=='thump'&&(verb.kind!=='ranged'||!mechGunBreach638(w.schemaVersion)))return 'none';
 const profile=mechanoidRangedProfile(m.mechKind)!,shot=duty.shot;
 if(shot){
  const s=duty.target&&breachThingById635(w,duty.target.id);
  if(!shot.cast){
   const post=duty.target?.post,bursting=shot.shots!==undefined;
   if(!s||!post||m.x!==post.x||m.z!==post.z){
    // Verb.TryCastNextBurstShot: a burst that lost its target ends with the
    // weapon cooldown from this tick; a warmup is simply cancelled.
    if(bursting)duty.shot={untilCore:core+profile.cooldownCoreTicks,cast:true};else delete duty.shot;
   }else{
    const grid=captureWorldShotGrid(w),line=findShotLine(grid,m,structureShotTarget582(s),verb.range);
    if(!line.ok){if(bursting)duty.shot={untilCore:core+profile.cooldownCoreTicks,cast:true};else delete duty.shot;}
    else if(core<shot.untilCore){m.path=[];return 'busy';}
    else{
     emitMechBreachShot614(w,m,s,line,grid);
     if(!bursting)addBattleEntry653(w,{k:'fire',a:`mech:${m.id}`,b:isRock635(s)?'r:rock':`b:${s.kind}`,w:mechanoidGunId(m.mechKind)!,...(profile.burst?.shots??1)>1?{u:1}:{}});
     // Schema 638 Verb.WarmupComplete/TryCastNextBurstShot: a burst gun keeps
     // BurstShotCount - 1 shots, the first gap one tick shorter; the last
     // shot starts the weapon cooldown.
     const burst=profile.burst&&profile.burst.shots>1?profile.burst:undefined,left=bursting?shot.shots!-1:burst?burst.shots-1:0;
     duty.shot=left>0?{untilCore:core+burstNextShotDelay340(burst!,!bursting),shots:left}:{untilCore:core+profile.cooldownCoreTicks,cast:true};
     m.path=[];return 'busy';
    }
   }
  }else if(core<shot.untilCore){m.path=[];return 'busy';}
  else delete duty.shot;
 }
 const m0=breachMap614(w);
 if(lord.dest&&reachedDest(m0,m,lord.dest)){resetBreach614(lord);updateMechBreachLord614(w,own.group,true);return 'none';}
 if(!budget.remaining)return 'busy';budget.remaining--;
 let access:CandidateAccess|undefined;const reach=()=>access??=candidateAccess(w,m,blocked,EMPTY,true);
 const duty2=breachDutyOf614(lord,m.id);if(!duty2||duty2.kind!=='breach')return 'none';
 updateMemberTarget(w,lord,duty2,m,verb,reach,(s,reachable,marker)=>mechPost(w,m,s,verb.range,Math.min(lord.maxRange,verb.range),rangedValidator(w,reachable,marker,s,verb.splash),reach(),captureWorldShotGrid(w)));
 const bt=duty2.target;
 if(!bt){
  if(lord.dest&&reach().has(lord.dest.z*w.width+lord.dest.x)){const path=routeToCell(w,lord.dest,reach());if(path?.length){m.path=path;return 'walk';}}
  return 'none';
 }
 if(!bt.post)return 'none';
 if(m.x!==bt.post.x||m.z!==bt.post.z){const path=routeToCell(w,bt.post,reach());if(!path?.length){delete duty2.target;return 'none';}m.path=path;return 'walk';}
 // Verb.TryStartCastOn: the warmup (60 Core ticks for the thump cannon,
 // 102 for the charge lance...).
 duty2.shot={untilCore:core+profile.warmupCoreTicks};m.path=[];
 return 'busy';
}
/** Verb_Shoot of the machine's gun at a building, launched by the machine:
 * the thump cannon's and the inferno cannon's shells with their forced miss
 * (1.9 and 3.5), any other gun's bullet aimed. Schema 638: JobGiver_AIBreaching's
 * UseVerbOnThing sets preventFriendlyFire, for the machines too. */
function emitMechBreachShot614(w:World,m:Mechanoid,s:BreachThing635,line:Extract<ReturnType<typeof findShotLine>,{ok:true}>,grid:ShotGrid):void {
 const profile=mechanoidRangedProfile(m.mechKind)!,target=structureShotTarget582(s),key=isRock635(s)?`rock:${s.index}`:`structure:${s.id}`,c=mechaAssessment(m).capacities;
 const cover=shotCover(grid,m,target.cell,key,target.cover);
 const aim=shotAim({distance:line.distance,pawnAccuracy:shootingAccuracy(8,c.sight,c.manipulation).perCell,weaponAccuracy:profile.accuracy,targetSize:target.size,standing:true,
  weather:weatherShotFactor(w,m,target.cell),blindSmoke:blindSmokeOnLine402(w,line.from,line.to)},cover.passChance);
 const random={rng:w.rng},targets=captureWorldProjectileTargets(w),draw=()=>healthRandom(random);
 const input:BulletEmissionInput={grid,line,origin:{x:m.x+.5,z:m.z+.5},launcherKey:`mech:${m.id}`,equipmentKey:null,
  target:{key,cell:target.cell,full:target.full,canBenefitFromCover:target.cover},aim,cover,profile,canHitOtherPawns:true,preventFriendlyFire:mechGunBreach638(w.schemaVersion),coverAnchor:k=>targets.anchor(k)};
 const emission=m.mechKind==='termite'?emitOrdnance402(input,draw,m,THUMP_EXPLOSION_612.forcedMissRadius)
  :m.mechKind==='centipede-burner'?emitOrdnance402(input,draw,m,3.5):emitRevolverBullet(input,draw);
 registerWorldProjectile(w,emission.flight,'normal',{friendlyPawnIds:[],friendlyTargetKeys:(w.mechanoids??[]).filter(f=>f.psychicBerserk417===undefined).map(f=>`mech:${f.id}` as const),
  friendlyFireFactor:friendlyFireFactor(w)},random.rng,effectiveCore297(w),mechanoidGunId(m.mechKind)!);
}
export {shouldBreachBuilding614};
export {currentTarget as currentBreachTarget622};
