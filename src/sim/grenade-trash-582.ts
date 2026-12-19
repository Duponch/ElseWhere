import {blindSmokeOnLine402} from './blind-smoke-402.ts';
import {wornShield396} from './shield-belt-396.ts';
import {shootingAccuracyOffset361} from './traits.ts';
import {shootingAccuracyInspirationOffset360} from './inspirations-360.ts';
import {weatherShotFactor} from './weather-exposure.ts';
import {friendlyFireFactor} from './game-profile.ts';
import {hostileTo,distanceSquared} from './affiliation.ts';
import {equippedWeapon,isRangedWeaponItem} from './equipment-rules.ts';
import {findShotLine,type ShotGrid,type ShotLine,type ShotTarget} from './combat-space.ts';
import {shotAim,shotCover} from './combat-report.ts';
import {captureWorldShotGrid} from './combat-world.ts';
import {captureWorldProjectileTargets} from './projectile-world.ts';
import {emitOrdnance402,emitEmpProjectile} from './emp-emission.ts';
import {emitRevolverBullet} from './bullet-emission.ts';
import {ordnance402} from './ordnance-402.ts';
import {registerWorldProjectile} from './projectile-system.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {rangedWeaponProfile,shootingAccuracy,type ProjectileProfileId} from './ranged-statistics.ts';
import {healthRandom} from './health.ts';
import {pawnBody} from './health-rules.ts';
import {captureStandability} from './furniture-travel.ts';
import {candidateAccess} from './candidate-access.ts';
import {routeToCell} from './pathfinding.ts';
import {tacticalClaims} from './tactical-positions.ts';
import {smartAvoidance477,smartFiringFactor477} from './raid-avoidance-477.ts';
import {groundFire} from './fire-rules.ts';
import {damagePile} from './thing-damage.ts';
import {captureStructureNavigation} from './structure-navigation.ts';
import {spikeTrapKnowsOf} from './spike-trap-state.ts';
import {STRUCTURE_SHOT_FILL} from './combat-content.ts';
import {footprintCells} from './definitions.ts';
import {resourceAt} from './farming.ts';
import {breachThingCells635,isRock635,type BreachThing635} from './raid-breach-635.ts';
import type {BulletEmissionInput} from './bullet-emission.ts';
import type {Cell,Pawn,Structure,StructureKind,World} from './types.ts';

/** Schema 582: a raider whose equipment is a frag grenade trashes a building
 * by throwing one. TrashUtility.TrashJob takes the first equipment verb with
 * ai_IsBuildingDestroyer (Gun_FragGrenade's is one; molotovs and EMP grenades
 * are not, and Elsewhere has no termite thump cannon): UseVerbOnThing, whose
 * JobDriver_CastVerbOnce walks to a cast position then casts the verb once. */
export const GRENADE_TRASH_SCHEMA_582=582;
export const grenadeTrash582=(version:unknown):boolean=>Number(version)>=GRENADE_TRASH_SCHEMA_582;
const GRENADE='frag-grenades';
/** Building_Turret (ThingDef.building.IsTurret): an attack target of its own
 * (IAttackTarget) and a thing that benefits from cover. */
export const TURRET_KINDS_582=['mini-turret','autocannon-turret','uranium-slug-turret','rocket-swarm-turret','foam-turret','mortar'] as const satisfies readonly StructureKind[];
const TURRETS:ReadonlySet<string>=new Set(TURRET_KINDS_582);

/** The equipment holds the building-destroyer verb (Pawn_EquipmentTracker
 * AllEquipmentVerbs), usable or not: a shield belt or a missing hand only
 * makes the cast position search fail afterwards, as in Core. */
export function grenadesInHand582(w:World,p:Pawn):boolean {
 if(!grenadeTrash582(w.schemaVersion)||p.equipmentDropPending)return false;
 const weapon=equippedWeapon(w,p);return !!weapon?.weapon&&weapon.item===GRENADE;
}
/** A building as a shot target: its occupied cells (Verb.OutOfRange and
 * TryFindShootLineFromTo), its fillage, ThingDef.CanBenefitFromCover (only
 * turrets among buildings) and ShotReport's size factor fillPercent x size.x
 * x size.z x 2.5 (shotAim clamps it to 0.5..2). */
export interface StructureShotTarget582 extends ShotTarget {cell:Cell;cells:readonly Cell[];full:boolean;cover:boolean;size:number}
export function structureShotTarget582(s:BreachThing635):StructureShotTarget582 {
 // Schema 635: natural rock, a full 1 x 1 Mineable building.
 if(isRock635(s))return {cell:{x:s.x,z:s.z},cells:[{x:s.x,z:s.z}],full:true,leans:false,cover:false,size:2.5};
 const fill=STRUCTURE_SHOT_FILL[s.kind],cells=footprintCells(s);
 return {cell:{x:s.x,z:s.z},cells,full:fill>.99,leans:false,cover:TURRETS.has(s.kind),size:fill*cells.length*2.5};
}
/** The grenade verb itself: in hand and able to cast (no shield belt, a hand
 * to throw with). Its profile gives the range, warmup and cooldown. */
export function throwVerb582(w:World,p:Pawn){
 const weapon=equippedWeapon(w,p);
 if(!weapon?.weapon||weapon.item!==GRENADE||p.equipmentDropPending||wornShield396(w,p)||pawnBody(p).capacities.manipulation<=0)return;
 const profile=rangedWeaponProfile(weapon.item,weapon.weapon.quality);return profile?{weapon,profile}:undefined;
}
/** Schema 622: the primary verb of any equipped ranged weapon, for a breacher
 * that has no building-destroyer verb (BreachingUtility.FindVerbToUseForBreaching
 * falls back to the primary verb): a gun, a bow or a launcher fired at a wall
 * from a safe position. The same conditions as the grenade's. */
export function shootVerb622(w:World,p:Pawn){
 const weapon=equippedWeapon(w,p);
 if(!weapon?.weapon||!isRangedWeaponItem(weapon.item)||p.equipmentDropPending||wornShield396(w,p)||pawnBody(p).capacities.manipulation<=0)return;
 const profile=rangedWeaponProfile(weapon.item,weapon.weapon.quality);return profile?{weapon,profile}:undefined;
}
export interface StructureThrow582 {
 weapon:NonNullable<ReturnType<typeof equippedWeapon>>;target:StructureShotTarget582;
 profile:NonNullable<ReturnType<typeof rangedWeaponProfile>>;line:Extract<ShotLine,{ok:true}>;grid:ShotGrid;
}
/** The shot grid of one decision around the thrower and the building, with
 * the cells a lean or an adjacent cover reads. */
function throwGrid582(w:World,p:Cell,s:BreachThing635,margin:number):ShotGrid {
 let minX=p.x,minZ=p.z,maxX=p.x,maxZ=p.z;
 for(const c of breachThingCells635(s)){minX=Math.min(minX,c.x);minZ=Math.min(minZ,c.z);maxX=Math.max(maxX,c.x);maxZ=Math.max(maxZ,c.z);}
 return captureWorldShotGrid(w,{minX:minX-margin,minZ:minZ-margin,maxX:maxX+margin,maxZ:maxZ+margin});
}
/** Verb.CanHitTarget from the thrower's cell (Verb.TryStartCastOn, then
 * Stance_Warmup.StanceTick every tick of the warmup). */
export function structureThrow582(w:World,p:Pawn,s:BreachThing635,anyWeapon=false):StructureThrow582|null {
 const verb=anyWeapon?shootVerb622(w,p):throwVerb582(w,p);if(!verb)return null;
 const target=structureShotTarget582(s),grid=throwGrid582(w,p,s,2),line=findShotLine(grid,p,target,verb.profile.range);
 return line.ok?{...verb,target,line,grid}:null;
}
/** Verb_ShootOneUse: the launcher is spent by its last shot (schema 622, as
 * shooting.ts spends it for a shot at a person). */
export function consumeLauncher622(w:World,weapon:NonNullable<ReturnType<typeof equippedWeapon>>):void {
 if(weapon.weapon&&ordnance402(weapon.item)?.singleUse&&!damagePile(w,weapon,weapon.weapon.hitPoints,'bullet'))
  throw new RangeError('Cannot consume the spent launcher');
}
/** Verb_LaunchProjectile.TryCastShot at a building: the grenade's forced miss
 * (VerbUtility.CalculateAdjustedForcedMiss) or an aimed throw with the
 * building's ShotReport. Only Verb_Shoot teaches Shooting and a building is no
 * living target: no skill is learnt and no attack is recorded. */
export function emitStructureThrow582(w:World,p:Pawn,s:BreachThing635,plan:StructureThrow582,preventFriendlyFire=false):void {
 const {target,weapon,profile,line,grid}=plan,key=isRock635(s)?`rock:${s.index}`:`structure:${s.id}`,body=pawnBody(p).capacities;
 const cover=shotCover(grid,p,target.cell,key,target.cover);
 const aim=shotAim({distance:line.distance,pawnAccuracy:shootingAccuracy(p.skills.shooting.level,body.sight,body.manipulation,shootingAccuracyInspirationOffset360(p)+shootingAccuracyOffset361(p)).perCell,
  weaponAccuracy:profile.accuracy,targetSize:target.size,standing:true,weather:weatherShotFactor(w,p,target.cell),blindSmoke:blindSmokeOnLine402(w,line.from,line.to)},cover.passChance);
 const random={rng:w.rng},targets=captureWorldProjectileTargets(w);
 const lean=line.from.x!==p.x||line.from.z!==p.z?{x:line.from.x-p.x,z:line.from.z-p.z}:undefined;
 const origin={x:p.x+.5+(lean?.x??0)*.5,z:p.z+.5+(lean?.z??0)*.5};
 const input:BulletEmissionInput={grid,line,origin,launcherKey:`pawn:${p.id}`,equipmentKey:`pile:${weapon.id}`,
  target:{key,cell:target.cell,full:target.full,canBenefitFromCover:target.cover},aim,cover,profile,canHitOtherPawns:true,preventFriendlyFire,coverAnchor:k=>targets.anchor(k)};
 // Schema 622: any other launcher or gun fires as its own verb does (Verb_LaunchProjectile).
 const scatter=ordnance402(weapon.item)?.scatter,draw=()=>healthRandom(random);
 const emission=scatter?emitOrdnance402(input,draw,p,scatter):weapon.item==='emp-launcher'?emitEmpProjectile(input,draw,p):emitRevolverBullet(input,draw);
 registerWorldProjectile(w,emission.flight,profile.quality,{friendlyPawnIds:w.pawns.filter(q=>!hostileTo(p,q,w)).map(q=>q.id),friendlyFireFactor:friendlyFireFactor(w)},random.rng,effectiveCore297(w),weapon.item as ProjectileProfileId);
}

/** CastPositionFinder.TryFindCastPosition for Toils_Combat.GotoCastPosition:
 * maxRangeFromTarget = max(range, 1.42), no cover wanted. The caster's cell
 * first (kept at a preference of 1 or more, never reached without cover),
 * then the target's square on the caster's side of the perpendicular line,
 * the far side only when no spot scored over 0.33. A cell is standable,
 * reachable, not on fire, inside the range, the building can be hit from it,
 * it is no other pawn's destination (tacticalClaims, cast positions
 * included) and no known trap; a tree on it weighs 0.4. Every hostile human
 * faction reads the map's avoid grid here (TryGetAvoidGrid with
 * onlyIfLordAllows false); mechanoids and insects never. Ties keep the last
 * cell scanned. */
export function castPosition582(w:World,p:Pawn,s:BreachThing635,range:number,blocked:Uint8Array,breach614?:{maxRange:number;valid:(c:Cell)=>boolean}):{post:Cell;path:Cell[]}|undefined {
 const target=structureShotTarget582(s),at=target.cell;
 // Schema 614: BreachRangedCastPositionFinder asks maxRangeFromTarget itself
 // (the Lord's range cap) and a validator (safe, unmarked firing positions).
 const max=breach614?breach614.maxRange:Math.max(range,1.42),spread=Math.ceil(max),grid=throwGrid582(w,p,s,spread+2);
 const stands=captureStandability(w),claims=tacticalClaims(w,p),reach=candidateAccess(w,p,blocked,new Set());
 const fire=new Set((w.fires?.items??[]).filter(groundFire).map(f=>f.z*w.width+f.x));
 const avoid=p.raid&&!p.prisoner?smartAvoidance477(w):undefined,geometry=captureStructureNavigation(w);
 const f=Math.fround,max2=f(max*max),dx=p.x-at.x,dz=p.z-at.z;
 const slope=f(-1/(dx?f(dz/dx):100000000)),intercept=f(at.z-at.x*slope);
 const above=(c:Cell)=>c.z>c.x*slope+intercept;
 const casterSide=above(p),originRange=Math.sqrt(distanceSquared(p,at)),optimal=f(range*f(.8)*(range*f(.8)));
 let best:Cell|undefined,preference=f(.001);
 const evaluate=(post:Cell)=>{
  const index=post.z*w.width+post.x,toTarget=distanceSquared(post,at);
  if(toTarget>max2||!stands(post)||blocked[index]||!reach.has(index)||fire.has(index))return;
  const travelled=f(Math.sqrt(distanceSquared(p,post)));
  const effective=originRange>100?f(Math.max(0,travelled-(originRange-100))):travelled;
  let score=f(f(.3)*Math.pow(f(.967),effective));
  const relative=f(1-f(Math.abs(toTarget-optimal)/optimal));
  score=f(score*f(f(.7)+f(.3)*relative)*(toTarget<25?.5:1));
  // A PassThroughOnly thing on the cell: a tree (Elsewhere's other ones,
  // furniture, chunks and frames, are not standable here).
  if(resourceAt(w,index)?.kind==='tree')score=f(score*f(.4));
  if(avoid)score=f(score*smartFiringFactor477(avoid[index]??0));
  if(score<preference)return;
  if(!findShotLine(grid,post,target,range).ok||claims.has(index)||geometry.at(post).some(x=>x.spikeTrap&&spikeTrapKnowsOf(w,p,x))||breach614&&!breach614.valid(post))return;
  best={x:post.x,z:post.z};preference=score;
 };
 evaluate(p);
 if(preference<1){
  const scan=(side:boolean)=>{
   for(let z=Math.max(0,at.z-spread);z<=Math.min(w.height-1,at.z+spread);z++)
    for(let x=Math.max(0,at.x-spread);x<=Math.min(w.width-1,at.x+spread);x++){const post={x,z};if(above(post)===side)evaluate(post);}
  };
  scan(casterSide);
  if(!best||preference<=.33)scan(!casterSide);
 }
 if(!best)return;
 if(best.x===p.x&&best.z===p.z)return {post:best,path:[]};
 const path=routeToCell(w,best,reach);return path?{post:best,path}:undefined;
}
