import type { Cell } from './types.ts';
import type { MechanoidKind } from './mechanoid-definition.ts';

export interface MechanoidRaidPolicy {
  adoptedAt:number;
  rng:number;
  lastFaction?:'outlaws'|'mechanoid';
  ranged?:{adoptedAt:number};
}
export interface MechanoidRaidComposition { budget:number;roster:MechanoidKind[] }
/** Mechanical raids share the existing agenda, without human retreat state. */
export interface MechanoidRaidGroup {
  /** Actual Destroy(Vanish) after failed water-origin recovery, not a death. */
  vanished484?:number[];
  water481?:import('./raid-water-spawn-481.ts').WaterRaidArrival481;
  /** Schema 614: ImmediateAttackBreaching(Smart), its LordToil_AssaultColonyBreaching data. */
  breach614?:import('./raid-breach-614.ts').BreachLord614;
  /** Schema 650: the goods each machine still carries (raid-loot-650.ts), dropped at its destruction. */
  loot650?:import('./raid-loot-650.ts').MechLoot650[];
  /** Schema 657: a staged raid that did not walk in at one place: its mode,
   * the groups' entries and staging points, and its drop pods. */
  arrival657?:import('./raid-arrival-333.ts').RaidArrival333;
  shipReactor275?:import('./ship-reactor-threats-275.ts').ShipReactorRaidSource275;
  source260?:'camp-pressure';
  /** Schema 341: a Cassandra mechanoid raid born beside another raid group. */
  concurrent341?:true;
  id:number;startedAt:number;members:number[];lost:number[];
  phase:'staging'|'assault';
  stage:{point:Cell;activatedAtCore:number;delayCore:number};
  composition:MechanoidRaidComposition;
}
