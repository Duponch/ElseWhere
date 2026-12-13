import {isBedKind} from './bed-kinds.ts';
import {carrierOf} from './rescue-state.ts';
import {patientWork} from './patient-rest.ts';
import {structureById} from './structure-navigation.ts';
import {SCHEMA_596} from './schema-596.ts';
import type {Pawn,World} from './types.ts';

/** Core 1.6.4871 Pawn_HealthTracker.MakeUndowned: the job check runs while the
 * pawn is still downed, so ThinkNode_ConditionalMustKeepLyingDown keeps the
 * LayDown job given by Notify_TuckedIntoBed. The pawn stays in its bed, asleep
 * or awake, and only leaves it at a later job review (Toils_LayDown, every 211
 * ticks), which the lay-down service of schema 541 already plays. A doctor's
 * tending in progress is therefore not lost.
 *
 * Returns true when the lying task was kept. In a medical bed the ordinary
 * lay-down service does not apply: the person keeps lying as a patient when its
 * Patient or Bed rest work admits it (the medical service Elsewhere uses for a
 * LayDown in a medical bed), and gets up otherwise, as before. */
export function keepLyingWhenUndowned596(world:World,pawn:Pawn):boolean {
 if(world.schemaVersion<SCHEMA_596)return false;
 const task=pawn.need;
 if(task?.kind!=='sleep'||task.phase!=='sleep'||task.bedId===null||pawn.x!==task.target.x||pawn.z!==task.target.z
  ||pawn.moveCooldown>0||(pawn.motion?.end??0)>world.tick||pawn.path.length||carrierOf(world,pawn.id))return false;
 const bed=structureById(world,task.bedId);
 if(!bed||!isBedKind(bed.kind))return false;
 const asleep=!!pawn.medicalSleep;
 if(bed.medical){
  const work=patientWork(pawn,world.schemaVersion);
  if(!work)return false;
  task.medical=work;pawn.state='resting';
  return true;
 }
 delete task.medical;delete pawn.medicalSleep;
 pawn.state=asleep?'sleeping':'resting';
 return true;
}
