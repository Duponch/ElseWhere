import { equippedWeapon } from './equipment-rules.ts';
import { DEATH_PLACEMENT_SCHEMA_575,dropRetainingIdentity } from './ground-placement.ts';
import { pawnBody } from './health-rules.ts';
import type { MaterialPile,Pawn,World } from './types.ts';

/** No disappearance on a saturated floor. A retained weapon is disabled and
 * retried on a staggered cadence; it is never confused with working cargo. */
export function dropIncapacitatedEquipment(world:World,pawn:Pawn,retry=false,weapon:MaterialPile|undefined=equippedWeapon(world,pawn)):void {
  if(!weapon){delete pawn.equipmentDropPending;return;}
  const inBed=pawn.need?.kind==='sleep'&&pawn.need.phase==='sleep'&&pawn.need.bedId!==null;
  if(!pawn.equipmentDropPending&&pawn.state!=='dead'&&!(pawn.state==='downed'&&!inBed)&&pawnBody(pawn).capacities.manipulation>0)return;
  // A roof can interrupt over a captured edge. Equipment is distinct from
  // carry cargo, but cannot be dropped at its future destination either.
  if(world.schemaVersion>=256&&(pawn.motion?.end??0)>world.tick){pawn.equipmentDropPending=true;return;}
  // Only the engine's once-per-pawn tick may retry a previously failed drop.
  // Health/command reconciliation can run several times within that tick.
  if(pawn.equipmentDropPending&&(!retry||world.tick%20!==pawn.id%20))return;
  // A weapon retained through a saturated death drop becomes body contents.
  // Moving the corpse must not retry a drop at the dead person's old position.
  if(world.schemaVersion>=226&&pawn.state==='dead'&&pawn.body?.pileId!==undefined)return;
  // Schema 575: the body takes the death cell first, the weapon lies near it.
  const leaveDeathCell=world.schemaVersion>=DEATH_PLACEMENT_SCHEMA_575&&pawn.state==='dead'&&pawn.body?.pileId===undefined;
  if(dropRetainingIdentity(world,weapon,pawn,false,leaveDeathCell)){
    weapon.weapon!.forbidden=true;delete pawn.equipmentDropPending;
    if(pawn.state==='downed'&&pawnBody(pawn).capacities.manipulation>0)pawn.droppedWeaponId=weapon.id;
  }else pawn.equipmentDropPending=true;
}

/** Schema 659: an escape that ends, other than by a fall, costs the weapon that
 * the prisoner had picked up; the drop waits as above when it cannot be made. */
export function dropEscapeWeapon659(world:World,pawn:Pawn):void {
  const weapon=equippedWeapon(world,pawn);
  if(!weapon||pawn.state==='dead'||pawn.state==='downed')return;
  if((pawn.motion?.end??0)<=world.tick&&dropRetainingIdentity(world,weapon,pawn)){weapon.weapon!.forbidden=true;delete pawn.equipmentDropPending;}
  else pawn.equipmentDropPending=true;
}
export function reconcileWeaponMemory(world:World,pawn:Pawn):void {
  if(pawn.droppedWeaponId!==undefined&&!world.piles.some(p=>p.id===pawn.droppedWeaponId&&p.kind==='weapon'&&p.owner.type==='ground'))delete pawn.droppedWeaponId;
}
