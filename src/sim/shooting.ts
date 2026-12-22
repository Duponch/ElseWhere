import {addBattleEntry653} from './battle-log-653.ts';
import {incrementRecord652} from './pawn-records-652.ts';
import {blindSmokeOnLine402} from './blind-smoke-402.ts';
import {assistMayFight482} from './assist-colony-state-482.ts';
import {wornShield396} from './shield-belt-396.ts';
import {aimedWarmup361} from './shooting-traits-361.ts';
import {aimingDelayFactor361,shootingAccuracyOffset361} from './traits.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {effectiveCore297} from './core-phase-297.ts';
import { huntingPermission } from './hunting-state.ts';
import { shootingAccuracyInspirationOffset360 } from './inspirations-360.ts';
import { violentWorkRefusal } from './colonist-backgrounds.ts';
import { weatherShotFactor } from './weather-exposure.ts';
import { friendlyFireFactor } from './game-profile.ts';
import { combatTarget,combatTargetKey,combatTargetSize,hostileTarget,isAnimalTarget,isPawnTarget,type LivingTarget } from './combat-target.ts';
import { automaticPermission,automaticTarget } from './automatic-combat-state.ts';
import { cancelMelee } from './melee-state.ts';
import { interruptDraftWork } from './drafting.ts';
import { isStunned } from './stun.ts';
import { assaultTarget,hostileTo,isColonist,distanceSquared } from './affiliation.ts';
import type { Cell,CommandResult,Pawn,World } from './types.ts';
import type { ShootingBurst340,ShootingCommand,ShootingStance,ShootingWeaponItem } from './shooting-state.ts';
import { burstGapStanceTicks340,burstNextShotDelay340,type RangedBurst340 } from './blowback-340.ts';
import { advanceShootingClock,cancelShooting,shootingOrderAuthority } from './shooting-state.ts';
import { equippedWeapon,isRangedWeaponItem } from './equipment-rules.ts';
import { pawnBody,medicallyStopped } from './health-rules.ts';
import { captureWorldShotGrid } from './combat-world.ts';
import { captureWorldProjectileTargets } from './projectile-world.ts';
import { findShotLine } from './combat-space.ts';
import { shotAim,shotCover } from './combat-report.ts';
import { emitRevolverBullet,type BulletEmissionInput } from './bullet-emission.ts';
import { emitEmpProjectile,emitOrdnance402 } from './emp-emission.ts';
import { ordnance402 } from './ordnance-402.ts';
import { notePyroUsed620 } from './pyro-used-620.ts';
import { damagePile } from './thing-damage.ts';
import { registerWorldProjectile } from './projectile-system.ts';
import { CORE_TICKS_PER_LOCAL,rangedWeaponProfile,shootingAccuracy,rangedTimings,type ProjectileProfileId } from './ranged-statistics.ts';
import { learnSkill,XP_SCALE } from './skills.ts';
import { healthRandom } from './health.ts';
import { captureStandability } from './furniture-travel.ts';

/** Captures are shared only during this synchronous, unchanged decision. */
export function shootingQueries(world:World,readGrid=()=>captureWorldShotGrid(world)) {
  let grid:ReturnType<typeof captureWorldShotGrid>|undefined,targets:ReturnType<typeof captureWorldProjectileTargets>|undefined;
  let stand:ReturnType<typeof captureStandability>|undefined,carried:Set<number>|undefined;
  const bodies=new Map<Pawn,ReturnType<typeof pawnBody>>();
  const body=(p:Pawn)=>{let b=bodies.get(p);if(!b){b=pawnBody(p);bodies.set(p,b);}return b;};
  return {body,carried:(id:number)=>(carried??=new Set(world.pawns.filter(p=>p.rescue?.phase==='carry').map(p=>p.rescue!.patientId))).has(id),grid:()=>grid??=readGrid(),targets:()=>targets??=captureWorldProjectileTargets(world),stands:()=>stand??=captureStandability(world)};
}
type Queries=ReturnType<typeof shootingQueries>;
const assistHunt482=(w:World,p:Pawn)=>w.schemaVersion>=482&&assistMayFight482(w,p);
export function shotPlan(world:World,pawn:Pawn,targetId:number,queries:Queries,automatic=pawn.shooting?.order?.auto?.kind) {
  const refusal=violentWorkRefusal(pawn);if(refusal)return {reason:refusal} as const;
  if(!pawn.draft&&isColonist(pawn)&&automatic!=='response'&&!huntingPermission(world,pawn,targetId)||automatic&&!automaticPermission(pawn,automatic)||medicallyStopped(pawn)||pawn.state==='sleeping'||pawn.need&&automatic!=='response'||pawn.collapsePending||queries.carried(pawn.id))return {reason:'Le tireur doit être mobilisé, éveillé et capable de tirer.'} as const;
  if(!queries.stands()(pawn))return {reason:'Le colon doit terminer le franchissement avant de viser.'} as const;
  if(world.schemaVersion>=396&&wornShield396(world,pawn))return {reason:'La ceinture bouclier empêche le tir.'} as const;
  const weapon=equippedWeapon(world,pawn);
  if(!weapon?.weapon||!isRangedWeaponItem(weapon.item)||pawn.equipmentDropPending||queries.body(pawn).capacities.manipulation<=0)return {reason:'Aucune arme à distance utilisable en main.'} as const;
  const ordnance=ordnance402(weapon.item);
  if(ordnance?.singleUse&&(automatic||!isColonist(pawn)))return {reason:'Ce lance-roquettes demande un tir commandé.'} as const;
  if(ordnance&&pawn.shooting?.order?.hunt)return {reason:'Une arme de chasse est nécessaire.'} as const;
  if(pawn.shooting?.order?.hunt&&weapon.item==='emp-launcher')return {reason:'Le lanceur EMP ne blesse pas les animaux : une arme de chasse est nécessaire.'} as const;
  const target=combatTarget(world,targetId);
  if(!target||target.id===pawn.id||target.state==='dead'||queries.carried(targetId))return {reason:'Cible absente ou invalide.'} as const;
  if(isAnimalTarget(target)&&target.domestic)return {reason:'Cet animal appartient à la colonie.'} as const;
  if(hostileTarget(pawn,target,world)&&target.state!=='downed'&&distanceSquared(pawn,target)<1.421**2)return {reason:'Un adversaire adjacent empêche le tir : utilisez la mêlée.'} as const;
  const profile=rangedWeaponProfile(weapon.item,weapon.weapon.quality)!,line=findShotLine(queries.grid(),pawn,{cell:target,leans:!isAnimalTarget(target)&&!['downed','resting','sleeping'].includes(target.state)},profile.range);
  if(!line.ok)return {reason:line.reason==='range'?'La cible est hors de portée.':'La ligne de tir est bloquée.'} as const;
  return {weapon,target,profile,line} as const;
}
function startAim(world:World,pawn:Pawn,core:number,queries:Queries):void {
  const order=pawn.shooting?.order;if(!order)return;
  if(isStunned(pawn,core)||pawn.melee?.strike||(pawn.motion?.end??0)*CORE_TICKS_PER_LOCAL>core)return;
  const plan=shotPlan(world,pawn,order.targetId,queries);
  if('reason' in plan||plan.weapon.id!==order.weaponId){cancelShooting(pawn);return;}
  pawn.shooting!.stance={phase:'aim',startedAtCore:core,endsAtCore:core+aimedWarmup361(plan.profile.warmupCoreTicks,aimingDelayFactor361(pawn)),targetStartedDowned:plan.target.state==='downed',...plan.weapon.item!=='revolver'?{weaponItem:plan.weapon.item as ShootingWeaponItem}:{},
    ...world.schemaVersion>=198?{clock:{lastAdvancedAtCore:core,pausedCore:0}}:{},
    ...world.schemaVersion>=238&&(plan.line.from.x!==pawn.x||plan.line.from.z!==pawn.z)?{lean:{x:plan.line.from.x-pawn.x,z:plan.line.from.z-pawn.z}}:{}};
  pawn.state='idle';
}
export function applyShootingCommand(world:World,command:ShootingCommand,preview=false):CommandResult {
  const reject=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
  if(!Array.isArray(command.pawnIds)||!command.pawnIds.length||command.pawnIds.some(id=>!Number.isSafeInteger(id))||new Set(command.pawnIds).size!==command.pawnIds.length||!Number.isSafeInteger(command.targetId))return reject('Ordre de tir invalide.');
  const queries=shootingQueries(world),plans=[];
  for(const id of [...command.pawnIds].sort((a,b)=>a-b)) {
    const pawn=world.pawns.find(p=>p.id===id);if(!pawn||!pawn.draft)return reject('Mobilisez le tireur.');
    const plan=shotPlan(world,pawn,command.targetId,queries);if('reason' in plan)return reject(`${pawn.name} : ${plan.reason}`);
    plans.push({pawn,plan});
  }
  // Atomic group acceptance. Preserve the captured edge and every cooldown.
  if(preview)return {ok:true};
  for(const {pawn,plan} of plans) {
    if(world.schemaVersion>=386)interruptDraftWork(world,pawn);
    cancelMelee(pawn);const stance=pawn.shooting?.stance;
    pawn.shooting={order:{targetId:command.targetId,weaponId:plan.weapon.id,startedDowned:plan.target.state==='downed'},stance:stance?.phase==='cooldown'?stance:null};
    pawn.draft!.target=null;pawn.draft!.queue=[];pawn.draft!.lastActiveTick=world.tick;pawn.path=[];
    if(!pawn.shooting.stance)startAim(world,pawn,isCorePhysicalSchema297(Number(world.schemaVersion))?effectiveCore297(world):world.tick*CORE_TICKS_PER_LOCAL,queries);
  }
  return {ok:true};
}

export type ShootingPass='core'|'revalidate';
/** Core clock is shared with flight. Caller invalidates queries after an impact.
 * Commands may revalidate/start a stance, but cannot advance its busy clock. */
export function advanceShooter(world:World,pawn:Pawn,core:number,queries:Queries,pass:ShootingPass='revalidate'):void {
  const shot=pawn.shooting;if(!shot)return;
  if(violentWorkRefusal(pawn)||medicallyStopped(pawn)||queries.body(pawn).capacities.manipulation===0){delete pawn.shooting;return;}
  const suspendedClock=world.schemaVersion>=198,stunned=isStunned(pawn,core);
  if(suspendedClock){
    if(!shootingOrderAuthority(world,pawn))cancelShooting(pawn);
    if(!pawn.shooting)return;
    if(shot.order){const weapon=equippedWeapon(world,pawn);
      if(!weapon?.weapon||!isRangedWeaponItem(weapon.item)||weapon.id!==shot.order.weaponId||pawn.equipmentDropPending
        ||shot.stance?.phase==='aim'&&(shot.stance.weaponItem??'revolver')!==weapon.item
        ||pawn.state==='sleeping'||pawn.need&&shot.order.auto?.kind!=='response'||pawn.collapsePending||queries.carried(pawn.id))cancelShooting(pawn);
    }
    if(!pawn.shooting)return;
    if(pawn.draft)pawn.draft.lastActiveTick=world.tick;
    if(shot.stance&&pass==='core'){
      // Adoption is prospective at the previous publication; no past stun is repaid.
      shot.stance.clock??={lastAdvancedAtCore:core-1,pausedCore:0};
      if(advanceShootingClock(shot.stance,core,stunned)==='duplicate')return;
      // Schema 340: Core VerbTick resets a burst on a stunned tick; its gap stance stays.
      if(stunned&&shot.stance.phase==='cooldown'&&shot.stance.burst&&shot.stance.burst.shotsLeft>0){
        if(ordnance402(shot.stance.weaponItem)?.singleUse)consumeRocket402(world,equippedWeapon(world,pawn));
        shot.stance.burst.shotsLeft=0;
      }
    }
    if(stunned&&shot.stance?.phase==='aim')return;
    if(shot.order&&(shot.order.hunt?!huntingPermission(world,pawn,shot.order.targetId)
      :shot.order.auto&&!automaticTarget(world,pawn,shot.order.targetId)))cancelShooting(pawn);
  }else if(shot.order){const a=shot.order.auto;if(shot.order.hunt?!huntingPermission(world,pawn,shot.order.targetId):a?(!automaticPermission(pawn,a.kind)||!automaticTarget(world,pawn,shot.order.targetId)||a.kind==='draft'&&pawn.draft?.holdFire||a.kind==='response'&&world.tick>=a.until):!pawn.draft&&isColonist(pawn))cancelShooting(pawn);}
  if(!pawn.shooting)return;
  if(shot.order) {
    const target=combatTarget(world,shot.order!.targetId);
    if(!target||target.state==='dead'||!shot.order.startedDowned&&target.state==='downed'||pawn.assist482!==undefined&&!assistHunt482(world,pawn)||!isColonist(pawn)&&(!hostileTarget(pawn,target,world)||isAnimalTarget(target)&&!assistHunt482(world,pawn)||isPawnTarget(target)&&!assaultTarget(pawn,target)))cancelShooting(pawn);
    if(!pawn.shooting)return;
  }
  if(pawn.draft)pawn.draft.lastActiveTick=world.tick;
  if(suspendedClock&&stunned)return;
  if(suspendedClock&&pass==='revalidate'&&shot.stance){
    if(shot.stance.phase==='aim'&&shot.order){const plan=shotPlan(world,pawn,shot.order.targetId,queries);
      if('reason' in plan||plan.weapon.id!==shot.order.weaponId||!shot.stance.targetStartedDowned&&plan.target.state==='downed')cancelShooting(pawn);
    }
    return;
  }
  if(shot.stance?.phase==='cooldown') {
    if(shot.stance.burst&&shot.stance.burst.shotsLeft>0){continueBurst340(world,pawn,core,queries);if(!pawn.shooting||shot.stance?.phase!=='cooldown')return;}
    if(core<shot.stance.endsAtCore)return;
    shot.stance=null;if(shot.order?.auto?.kind==='response'&&shot.order.auto.remaining===0)shot.order=null;if(!shot.order){delete pawn.shooting;return;}
  }
  if(isStunned(pawn,core)||pawn.melee?.strike)return;
  if(!shot.stance){startAim(world,pawn,core,queries);return;}
  if(shot.stance.phase!=='aim'||!shot.order)return;
  const plan=shotPlan(world,pawn,shot.order.targetId,queries);
  if('reason' in plan||plan.weapon.id!==shot.order.weaponId||!shot.stance.targetStartedDowned&&plan.target.state==='downed'){cancelShooting(pawn);return;}
  if(core<shot.stance.endsAtCore)return;
  const {target,weapon,profile}=plan;
  // The current18/102/210-Core warmups exceed Core lean saturation (14Core).
  // Capture the warmup offset, not the newly queried line. Legacy aims stay base.
  emitShot(world,pawn,core,queries,plan,world.schemaVersion>=238?shot.stance.lean:undefined);
  // Verb_LaunchProjectile.WarmupComplete: one entry for the whole burst.
  addBattleEntry653(world,{k:'fire',a:`pawn:${pawn.id}`,b:combatTargetKey(target),w:weapon.item,...(profile.burst?.shots??1)>1?{u:1}:{}});
  // Same projectile rules; only the documented hostile learning rate differs.
  // Core Verb_Shoot.WarmupComplete: one learning per burst, over its full cycle.
  if(target.state!=='downed')learnSkill(pawn.skills.shooting,(hostileTarget(pawn,target,world)?170:20)*rangedTimings(profile).learningCycleSeconds*XP_SCALE,pawn);
  pawn.lastAttack={targetId:target.id,atCore:core};
  if(shot.order.auto?.kind==='response')shot.order.auto.remaining--;
  if(shot.order.auto?.kind==='draft')shot.order=null;
  const singleUse=ordnance402(weapon.item)?.singleUse;
  if(singleUse)shot.order=null;
  const burst=profile.burst&&profile.burst.shots>1?profile.burst:undefined;
  if(burst){shot.stance=burstGapStance340(core,weapon.item as ShootingWeaponItem,burst,{targetId:target.id,shotsLeft:burst.shots-1});continueBurst340(world,pawn,core,queries);return;}
  if(singleUse)consumeRocket402(world,weapon);
  shot.stance={phase:'cooldown',startedAtCore:core,endsAtCore:core+profile.cooldownCoreTicks,...weapon.item!=='revolver'?{weaponItem:weapon.item as ShootingWeaponItem}:{},
    ...suspendedClock?{clock:{lastAdvancedAtCore:core,pausedCore:0}}:{}};
}

type ShotPlan=Extract<ReturnType<typeof shotPlan>,{weapon:unknown}>;
/** One projectile of a shot or a burst: cover, aim and emission are computed
 * at this Core tick, as Core's ShotReport for every TryCastShot. */
function emitShot(world:World,pawn:Pawn,core:number,queries:Queries,plan:Pick<ShotPlan,'target'|'weapon'|'profile'|'line'>,lean:Cell|undefined):void {
  const {target,weapon,profile,line}=plan,standing=!['sleeping','resting','downed'].includes(target.state),body=queries.body(pawn).capacities;
  const cover=shotCover(queries.grid(),pawn,target,combatTargetKey(target));
  const aim=shotAim({distance:line.distance,pawnAccuracy:shootingAccuracy(pawn.skills.shooting.level,body.sight,body.manipulation,shootingAccuracyInspirationOffset360(pawn)+shootingAccuracyOffset361(pawn)).perCell,weaponAccuracy:profile.accuracy,targetSize:combatTargetSize(target,world.schemaVersion),standing,weather:weatherShotFactor(world,pawn,target),blindSmoke:blindSmokeOnLine402(world,line.from,line.to)},cover.passChance);
  const random={rng:world.rng};
  const origin={x:pawn.x+.5+(lean?.x??0)*.5,z:pawn.z+.5+(lean?.z??0)*.5};
  const emissionInput:BulletEmissionInput={grid:queries.grid(),line,origin,launcherKey:`pawn:${pawn.id}`,equipmentKey:`pile:${weapon.id}`,target:{key:combatTargetKey(target),cell:target,full:false,canBenefitFromCover:true},aim,cover,profile,canHitOtherPawns:true,preventFriendlyFire:false,coverAnchor:key=>queries.targets().anchor(key)};
  // Forced-radius distance uses the logical pawn cell, independently of DrawPos.
  const spread=ordnance402(weapon.item)?.scatter,draw=()=>healthRandom(random);
  const emission=spread?emitOrdnance402(emissionInput,draw,pawn,spread):
    weapon.item==='emp-launcher'?emitEmpProjectile(emissionInput,draw,pawn):emitRevolverBullet(emissionInput,draw);
  incrementRecord652(world,pawn,'ShotsFired');
  registerWorldProjectile(world,emission.flight,profile.quality,{friendlyPawnIds:world.pawns.filter(p=>!hostileTo(pawn,p,world)).map(p=>p.id),friendlyFireFactor:friendlyFireFactor(world)},random.rng,core,weapon.item as ProjectileProfileId);
  if(ordnance402(weapon.item)?.damage==='flame')notePyroUsed620(world,pawn,weapon.item,target,profile.range);
}

function consumeRocket402(world:World,weapon:ReturnType<typeof equippedWeapon>):void {
  if(weapon?.weapon&&ordnance402(weapon.item)?.singleUse&&!damagePile(world,weapon,weapon.weapon.hitPoints,'bullet'))
    throw new RangeError('Cannot consume the spent launcher');
}

/** Schema 340: the busy stance between two burst shots (Core
 * Stance_Cooldown(ticksBetweenBurstShots + 1)), started at the last shot. */
function burstGapStance340(core:number,weaponItem:ShootingWeaponItem,burst:RangedBurst340,state:ShootingBurst340):ShootingStance {
  return {phase:'cooldown',startedAtCore:core,endsAtCore:core+burstGapStanceTicks340(burst),weaponItem,clock:{lastAdvancedAtCore:core,pausedCore:0},burst:state};
}
/** Core tick of the next shot of an active burst, from its gap stance. */
export function burstNextShotCore340(stance:ShootingStance,burst:RangedBurst340):number {
  if(stance.phase!=='cooldown'||!stance.burst)throw new Error('No burst');
  return stance.startedAtCore+burstNextShotDelay340(burst,stance.burst.shotsLeft===burst.shots-1);
}
/** Core Verb.VerbTick/TryCastNextBurstShot for a pawn whose gap stance holds
 * shots. Neither the order, its target's posture nor hostility matter: the
 * burst stops when the weapon is gone (the gap stance then runs out), or when
 * the target is gone or out of range or sight (the weapon cooldown starts at
 * this tick). Stun is handled by the caller (Core resets the burst). */
function continueBurst340(world:World,pawn:Pawn,core:number,queries:Queries):void {
  for(;;){
    const shot=pawn.shooting,stance=shot?.stance;
    if(!shot||stance?.phase!=='cooldown'||!stance.burst||stance.burst.shotsLeft<=0)return;
    const weapon=equippedWeapon(world,pawn),profile=weapon?.weapon&&weapon.item===stance.weaponItem&&!pawn.equipmentDropPending?rangedWeaponProfile(weapon.item,weapon.weapon.quality):undefined;
    const burst=profile?.burst;
    if(!weapon||!profile||!burst){stance.burst.shotsLeft=0;return;}
    if(core<burstNextShotCore340(stance,burst))return;
    const singleUse=ordnance402(weapon.item)?.singleUse;
    if(wornShield396(world,pawn)){if(singleUse)consumeRocket402(world,weapon);delete pawn.shooting;return;}
    const target=combatTarget(world,stance.burst.targetId);
    let line=target&&target.state!=='dead'&&target.id!==pawn.id&&!queries.carried(target.id)
      ?findShotLine(queries.grid(),pawn,{cell:target,leans:!isAnimalTarget(target)&&!['downed','resting','sleeping'].includes(target.state)},profile.range):undefined;
    if(weapon.item==='triple-rocket-launcher'&&target&&line&&!line.ok&&line.reason==='blocked'){
      line={ok:true,from:{x:pawn.x,z:pawn.z},to:{x:target.x,z:target.z},distance:Math.sqrt(distanceSquared(pawn,target))};
    }
    if(!target||!line?.ok){
      if(singleUse)consumeRocket402(world,weapon);
      shot.stance={phase:'cooldown',startedAtCore:core,endsAtCore:core+profile.cooldownCoreTicks,weaponItem:stance.weaponItem!,clock:{lastAdvancedAtCore:core,pausedCore:0}};return;
    }
    // A fresh shoot line per shot (Core TryFindShootLineFromTo), lean included.
    emitShot(world,pawn,core,queries,{target,weapon,profile,line},line.from.x!==pawn.x||line.from.z!==pawn.z?{x:line.from.x-pawn.x,z:line.from.z-pawn.z}:undefined);
    pawn.lastAttack={targetId:target.id,atCore:core};
    const left=stance.burst.shotsLeft-1;
    if(!left&&singleUse)consumeRocket402(world,weapon);
    shot.stance=left>0?burstGapStance340(core,stance.weaponItem!,burst,{targetId:target.id,shotsLeft:left})
      :{phase:'cooldown',startedAtCore:core,endsAtCore:core+profile.cooldownCoreTicks,weaponItem:stance.weaponItem!,clock:{lastAdvancedAtCore:core,pausedCore:0}};
  }
}

export function startAutonomousShot(world:World,pawn:Pawn,target:LivingTarget,queries:Queries):boolean {
  if(isColonist(pawn)||pawn.assist482!==undefined&&!assistHunt482(world,pawn)||!hostileTarget(pawn,target,world)||isAnimalTarget(target)&&!assistHunt482(world,pawn)||isPawnTarget(target)&&!assaultTarget(pawn,target)||pawn.shooting)return false;
  const plan=shotPlan(world,pawn,target.id,queries);if('reason' in plan)return false;
  pawn.path=[];pawn.shooting={order:{targetId:target.id,weaponId:plan.weapon.id,startedDowned:false},stance:null};
  startAim(world,pawn,isCorePhysicalSchema297(Number(world.schemaVersion))?effectiveCore297(world):world.tick*CORE_TICKS_PER_LOCAL,queries);return !!pawn.shooting;
}
