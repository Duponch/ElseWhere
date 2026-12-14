import type { LivingTargetKey } from './combat-target.ts';
export type RangedMechanoidKind='lancer'|'pikeman'|'centipede-burner'|'centipede-blaster'|'centipede-gunner'|'termite';
export type {IntrinsicMechGunId} from './mechanoid-ranged-profile.ts';
export interface MechanoidRangedOrder {
  targetKey:LivingTargetKey;admittedAtCore:number;jobUntilCore:number;
}
interface MechanoidBusyClock {
  targetKey:LivingTargetKey;startedAtCore:number;lastAdvancedAtCore:number;remainingCore:number;
}
export type MechanoidRangedStance=
  | (MechanoidBusyClock&{phase:'warmup';targetStartedDowned:boolean})
  | (MechanoidBusyClock&{phase:'cooldown'})
  /** Schema 612 Core Verb burst: remainingCore counts down to the next shot
   * (shotsLeft > 0) or, once Core's VerbTick reset it (stun), to the end of
   * the gap stance (shotsLeft 0), which then starts no weapon cooldown. */
  | (MechanoidBusyClock&{phase:'burst';shotsLeft:number});
export interface MechanoidRangedState {order:MechanoidRangedOrder|null;stance:MechanoidRangedStance|null}
/** Stop the voluntary preparation/intention; physical recovery remains owned. */
export function cancelMechanoidRanged(owner:{ranged?:MechanoidRangedState}):void {
  const phase=owner.ranged?.stance?.phase;
  if(phase==='cooldown'||phase==='burst')owner.ranged!.order=null;else delete owner.ranged;
}
