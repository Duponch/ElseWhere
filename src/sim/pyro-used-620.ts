/** Schema 620: PyroUsed (Thoughts_Memory_Misc, +8, 0.333 day, stack 1, only
 * for a pyromaniac, valid while despawned). Pawn.UpdatePyroVerbThought runs
 * after every use of an incendiary verb: the memory is gained when the target
 * is a valid hostile person, or when such a person stands within the weapon's
 * range of the target cell. Kept apart from the mood readers (thoughts-audit-620),
 * because it reads the combat and fog queries. */
import {isColonist} from './affiliation.ts';
import {activeCombatThreat,hostileCandidates,hostileTarget,type LivingTarget} from './combat-target.ts';
import {foggedCell256} from './exploration-state-256.ts';
import {gainMoodPoolMemory350} from './mood-pool-memories-350.ts';
import {incendiaryWeapon620,isAuditThoughts620} from './thoughts-audit-620.ts';
import type {Pawn,World} from './types.ts';

/** IsValidPyroThoughtTarget: a pawn that is not downed, not invisible, not in
 * the fog and hostile to the player. */
function pyroTarget(world:World,shooter:Pawn,target:LivingTarget):boolean {
  return hostileTarget(shooter,target,world)&&activeCombatThreat(target)&&!foggedCell256(world,Math.round(target.z)*world.width+Math.round(target.x));
}
/** Pawn.UpdatePyroVerbThought, called after every incendiary shot. Nothing
 * runs for any other shooter or weapon. */
export function notePyroUsed620(world:World,shooter:Pawn,weaponItem:unknown,target:LivingTarget,range:number):void {
  if(!isAuditThoughts620(world.schemaVersion)||!incendiaryWeapon620(weaponItem)||!shooter.traits?.includes('pyromaniac')||!isColonist(shooter)||shooter.state==='dead')return;
  if(!pyroTarget(world,shooter,target)){
    const limit=range*range;
    if(!hostileCandidates(world,shooter).some(t=>{const dx=t.x-target.x,dz=t.z-target.z;return dx*dx+dz*dz<=limit&&pyroTarget(world,shooter,t);}))return;
  }
  gainMoodPoolMemory350(shooter,'pyro-used',world.tick);
}
