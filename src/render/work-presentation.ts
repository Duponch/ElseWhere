import type { Cell,Job,Pawn,StructureKind } from '../sim/types';

/** Values 0–10 are the existing locomotion, rest and combat poses. */
export const WORK_POSE = { mine:11, chop:12, build:13, craft:14, ground:16, groundMelee:17 } as const;
export const WORK_ACTIVITY = { work:1, bench:2, careful:3, butcher:4, heavy:5 } as const;
/** Stroke -1 is contact, +1 is wind-up. The right-arm pairs are
 * [excursion, neutral angle] in the actor's frame; every pose pitches the
 * forearm. Chop raises the axe above the head and brings it down onto the
 * trunk (Saf, 12 December 2026: top to bottom, no longer a rising sweep). */
export const WORK_SWING = {
  rate:11, contact:1.5*Math.PI, lag:1.05, seedRate:1.7, rise:.055,
  mine:[-1.04,-2.34], chop:[-.80,-2.05], build:[-.57,-1.78], smooth:[-.24,-1.44],
  bench:[-.26,-1.24], careful:[-.13,-1.30], heavy:[-.60,-1.73], butcher:[-.43,-1.53],
  ground:[-.31,-.93], free:[.20,.48], head:[.075,.04],
} as const;
export const workStrokeSeed=(id:number):number=>Math.fround(id*WORK_SWING.seedRate);
export const CROUCH_PLANE={cos:Math.cos(.70),sin:Math.sin(.70)} as const;
/** The limb's reach peaks at the confirmed strike, when recoil already starts. */
export const MELEE_SWING_SECONDS=.25;

/** The already produced meal is in the ordinary cargo rig during recovery.
 * Only the persisted collect phase authorizes facing the service port. */
export function pasteCollectionSource(pawn:Pawn):{dispenserId:number;spot:Cell}|undefined {
  if(pawn.need?.kind==='eat'&&pawn.need.phase==='collect'&&pawn.need.paste?.producedAt!==undefined)return pawn.need.paste;
  if(pawn.feed?.phase==='collect'&&pawn.feed.paste?.producedAt!==undefined)return pawn.feed.paste;
}

/** A body may lean into a neighbouring target, but its feet must stay outside
 * the target's physical silhouette. The simulation cell is never changed. */
export function workApproach(pawn:Cell,target:Cell|undefined,clearance=.82):Cell {
  if(!target)return {x:0,z:0};
  const dx=target.x-pawn.x,dz=target.z-pawn.z,distance=Math.hypot(dx,dz);
  if(distance<.001||distance>1.5)return {x:0,z:0};
  const reach=Math.min(.30,Math.max(0,distance-clearance));
  return {x:dx/distance*reach,z:dz/distance*reach};
}

/** Presentation-only close stance for adjacent human melee. Both fighters may
 * use it, but each stays well inside its own logical cell; combat range and
 * pathfinding continue to use the unshifted cells. */
export function meleeApproach(pawn:Cell,target:Cell|undefined):Cell {
  if(!target)return {x:0,z:0};
  const dx=target.x-pawn.x,dz=target.z-pawn.z,distance=Math.hypot(dx,dz);
  if(distance<.001||distance>Math.SQRT2+.001)return {x:0,z:0};
  const reach=Math.min(.36,Math.max(0,distance-.76));
  return {x:dx/distance*reach,z:dz/distance*reach};
}

export function pawnWorkPose(pawn:Pawn,job:Job|undefined,stationKind?:StructureKind):number {
  if(pasteCollectionSource(pawn))return 0;
  // Contact opens a basket immediately; it is no timed crafting operation.
  if(pawn.orbitalTrade)return 0;
  if(pawn.state!=='working'||pawn.stun)return 0;
  if(job?.kind==='mine')return WORK_POSE.mine;
  if(job?.kind==='chop'||job?.clearance)return WORK_POSE.chop;
  if(job?.kind==='cut'||job?.kind==='harvest'||job?.kind==='sow'||job?.kind==='extract-tree'||job?.kind==='replant-tree'||job?.kind==='smooth-floor'||job?.kind==='lay-floor'||job?.kind==='remove-floor'||job?.kind==='build-bridge'||job?.kind==='remove-bridge'||pawn.hunting?.phase==='finish'||pawn.animalHandling?.kind==='slaughter'&&pawn.animalHandling.phase==='interact'||pawn.cleaning||pawn.burial||pawn.equipmentTask||pawn.haul&&!pawn.haul.serviceProgress||pawn.cooking&&pawn.cooking.phase!=='work')return WORK_POSE.ground;
  // Work spots are painted directly on the floor; there is no bench at hand
  // height to justify the upright crafting or butchering silhouette.
  if(pawn.cooking?.phase==='work'&&(stationKind==='crafting-spot'||stationKind==='butcher-spot'||stationKind==='campfire'))return WORK_POSE.ground;
  if(pawn.firefighting?.phase==='beat')return WORK_POSE.build;
  if(pawn.animalFeed?.phase==='feed'||pawn.feed?.phase==='feed'||pawn.tend?.phase==='tend'||pawn.surgery?.phase==='work'||pawn.animalCare?.phase==='treat'||pawn.animalHandling?.phase==='interact'||pawn.haul?.serviceProgress!==undefined)return WORK_POSE.craft;
  if(pawn.cryptosleepTask&&(pawn.cryptosleepTask.phase==='closing'||pawn.cryptosleepTask.phase==='opening'))return WORK_POSE.craft;
  if(pawn.cooking||pawn.research||pawn.deepWork||pawn.brewing)return WORK_POSE.craft;
  if(job)return WORK_POSE.build;
  return 0;
}
