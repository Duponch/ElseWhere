import type {MechanicalWorldFaction259} from './mechanoid-world-faction-259.ts';
import type { Cell } from './types.ts';
import type { MedicalRecord } from './injury-types.ts';
import type { MeleeState } from './melee-state.ts';
import type { TravelSegment } from './travel-timing.ts';
import type { StaggerState } from './stagger.ts';
import type { StunState } from './stun.ts';
import type { MechanoidKind } from './mechanoid-definition.ts';
import type { MechanoidRangedState } from './mechanoid-ranged-state.ts';
import type { EmpAdaptationState } from './emp-state.ts';

/** Mechanical map owner. No human or animal needs, skills or inventory. */
export interface Mechanoid extends Cell { psychicBerserk417?:number; shipCryptosleepHeldAt277?:number; filthFeet?:import('./filth-rules.ts').FilthFeet; corpseDamage?:number;
  id:number;mechKind:MechanoidKind;
  /** True prospective faction instance, never synthesized for historical mechs. */
  worldFaction259?:MechanicalWorldFaction259;
  waterSpawnRecovery484?:import('./water-spawn-recovery-484.ts').WaterSpawnRecovery484;
  state:'idle'|'moving'|'working'|'downed'|'dead';
  /** Absence is the healthy mechanical body; first impact installs the record. */
  health?:MedicalRecord;
  path:Cell[];motion?:TravelSegment;heading:number;moveCooldown:number;planCooldown:number;
  raid?:{group:number;goal:Cell|null};
  temple?:import('./temple-mech-duty-256.ts').TempleMechDuty256;
  crashedShip462?:import('./crashed-ship-state-462.ts').CrashedShipMechDuty462;
  site263?:import('./world-site-mechanoids-263.ts').SiteMechDuty263;
  melee?:MeleeState;
  stagger?:StaggerState;stun?:StunState;
  emp?:EmpAdaptationState;
  ranged?:MechanoidRangedState;
  meleeThreat?:{attackerId:number;atCore:number};
  /** Schema 582: the AttackMelee trash job of an assaulting mechanoid */
  trash582?:import('./mech-trash-582.ts').MechTrash582;
  /** Schema 650: the rock an assaulting mechanoid mines (mech-sap-650.ts) */
  sap650?:import('./mech-sap-650.ts').MechSap650;
}
