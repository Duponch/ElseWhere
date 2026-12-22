import type { Cell,MaterialPile } from './types.ts';
import type {RwsAssault480 as RwsAssault480Source} from './raid-rws-assault-480.ts';

export interface RaiderState { group:number; exiting:boolean; goal:Cell|null; kidnap261?:import('./caravan-kidnap-261.ts').RaiderKidnap261;
  /** Schema 334: the raider's pawn kind (its roster role), read at capture for
   * the Core initial resistance range. Absent before 334 or without a roster. */
  kind334?:RaidRole;
  /** Schema 581: the trash job of an assaulting raider (raid-trash-581.ts). */
  trash581?:import('./raid-trash-581.ts').RaidTrash581;
  /** Schema 638: JobGiver_AISapper's mining of natural rock (raid-sapper-638.ts). */
  sap638?:import('./raid-sapper-638.ts').RaidSap638;
  /** Schema 647: JobGiver_Steal's job, the item and its count (raid-steal-647.ts). */
  steal647?:import('./raid-steal-647.ts').RaidSteal647 }
export interface RaidDeparture { group:number; pawnId:number; name:string; cell:Cell; tick:number; items:MaterialPile[];reason?:'released';capturedAt?:number;releasedAt?:number }
/** Available pirate projections only; these are Core pawn-kind combatPower
 * costs, not the market prices of their limited local equipment. */
export const RAID_ROLE_COST=Object.freeze({drifter:35,thrasher:50,scavenger:50,pirate:65} as const);
export type PirateRaidRole=keyof typeof RAID_ROLE_COST;
/** Schema 331: tribal and outlander Core pawn kinds join the pirate roles. */
export type RaidRole=PirateRaidRole|import('./raid-factions-331.ts').RaidKind331;
/** group331 (schema 331) names the tribal or outlander Core combat group
 * maker; absent, the roster is the historical pirate projection. */
export interface RaidComposition {budget:number;roster:RaidRole[];group331?:import('./raid-factions-331.ts').RaidMaker331;
  /** Schema 571: the Core pirate combat group maker (pirate-raids-571.ts). */
  group571?:import('./pirate-raids-571.ts').PirateMaker571}
export interface PirateRaidComposition {budget:number;roster:PirateRaidRole[]}
const PIRATE_MAX_PAWN_COST:readonly (readonly [number,number])[]=[[0,35],[70,50],[700,100],[1300,150],[100000,10000]];
/** Core Factions_Misc.xml pirate curve with MaxPawnCost's cheapest-kind floor.
 * The local immediate attack uses one required pawn, so that cap adds nothing. */
export function pirateMaxPawnCost(points:number):number {
  let value=PIRATE_MAX_PAWN_COST.at(-1)![1];
  for(let i=1;i<PIRATE_MAX_PAWN_COST.length;i++){
    const [x,y]=PIRATE_MAX_PAWN_COST[i]!;
    if(points<=x){const [priorX,priorY]=PIRATE_MAX_PAWN_COST[i-1]!;value=priorY+(y-priorY)*(points-priorX)/(x-priorX);break;}
  }
  return Math.max(35*1.2,value);
}
export type CaravanRaidProvenance261={revision:1;bornAtCore:number;factionId:number}&(
 |{kind:'assault';sourceGroupId:number;kidnapLord261?:import('./caravan-kidnap-lord-261.ts').KidnapLord261}|{kind:'defend-caravan';sourceGroupId:number;traderId:number;guardIds:number[];defendSpot:Cell}|{kind:'pressure';sourceMapId:number});
export interface RaidGroup {shipReactor275?:import('./ship-reactor-threats-275.ts').ShipReactorRaidSource275;tempIncident261?:import('./temp-map-raids-261.ts').TempRaidSource261; id:number; startedAt:number; deadline:number|null; lossPermille:number|null; members:number[]; lost:number[]; phase:'assault'|'withdraw';
  /** Schema 330 Core StageThenAttack: the group defends this point until the
   * Core tick untilCore or 30 % losses, then assaults (endedAtCore set; the
   * record stays, as the give-up deadline was pushed back by the planned
   * staging). Absent: immediate attack. */
  /** The active assault Lord uses the colony turret map and knows some traps. */
  smart477?:true;
  /** Schema 614: ImmediateAttackBreaching(Smart), its LordToil_AssaultColonyBreaching data. */
  breach614?:import('./raid-breach-614.ts').BreachLord614;
  /** Schema 644: LordJob_Siege (raid-siege-644.ts). */
  siege644?:import('./raid-siege-644.ts').SiegeLord644;
  /** Schema 647: LordJob_AssaultColony's kidnap, steal, satisfied and peace exits (raid-assault-647.ts). */
  assault647?:import('./raid-assault-647.ts').AssaultLord647;
  /** Schema 650: LordToil_AssaultColonySappers of the sappers' strategy (raid-sappers-650.ts) */
  sapper650?:import('./raid-sappers-650.ts').SapperLord650;
  rwsAssault480?:RwsAssault480Source;
  stage330?:{point:Cell;untilCore:number;endedAtCore?:number};
  /** Schema 333 Cassandra home raid: its Core arrival mode, entry points and
   * drop pods (raiders of an unopened pod are only reserved member IDs). */
  arrival333?:import('./raid-arrival-333.ts').RaidArrival333; reason?:'losses'|'timeout'|'colony-down'|'trader-lost'|'non-hostile'|'source-exit'|'satisfied'; composition?:RaidComposition; originQuestId?:number;caravan261?:CaravanRaidProvenance261;
  /** Schema 341: a Cassandra home raid that arrived while another raid group
   * held the map; it lives in extraActive261 (concurrent-raids-341.ts). */
  concurrent341?:true;
  /** Schema 347 tutorial or schema 542 ClassicIntro: the member Core forces downed
   * (PawnGroupMakerParms.forceOneDowned, the first generated pawn): never
   * killed by the downing roll. The tutorial raid and, after the handover,
   * Cassandra's introductory raid. */
  forcedDowned347?:number }
export interface RaidResult {rwsAssault480?:RwsAssault480Source;concurrent341?:true;destroyed277?:number;shipReactor275?:import('./ship-reactor-threats-275.ts').ShipReactorRaidSource275;tempIncident261?:import('./temp-map-raids-261.ts').TempRaidSource261; mechanoid?:true;mechComposition?:import('./mechanoid-raid-state.ts').MechanoidRaidComposition; id:number; tick:number; reason:'defended'|'withdrawn'|'colony-down'; killed:number; downed:number; escaped:number;captured?:number;composition?:RaidComposition; originQuestId?:number;caravan261?:CaravanRaidProvenance261;memberCount261?:number }
export interface RaidCalendar {extraMechActive261?:import('./mechanoid-raid-state.ts').MechanoidRaidGroup[];extraActive261?:RaidGroup[];extraResults261?:RaidResult[]; mechanoid?:import('./mechanoid-raid-state.ts').MechanoidRaidPolicy;mechActive?:import('./mechanoid-raid-state.ts').MechanoidRaidGroup; profile:'camp-raids-v1'|'cassandra-raids-v1'|'camp-pressure-v1'|'ship-reactor-raids-v1'; rng:number; nextCheck:number|null; serial:number; completed:number; active?:RaidGroup; last?:RaidResult; departed:RaidDeparture[];cassandra?:import('./cassandra-raids.ts').CassandraRaidAgenda;
  deferredWater481?:import('./raid-water-spawn-481.ts').DeferredWater481;
  /** Schema 331: world faction of the last Cassandra home raid (Core
   * StoryState.lastRaidFaction), whose next raid weight is multiplied by 0.4. */
  lastFaction331?:number }
/** True while a schema 330 group is still staging. */
export const raidStaging330=(g:Pick<RaidGroup,'stage330'>|undefined):boolean=>!!g?.stage330&&g.stage330.endedAtCore===undefined;
export function raidRandom(s:Pick<RaidCalendar,'rng'>):number {let x=s.rng;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0;return s.rng/4294967296;}
