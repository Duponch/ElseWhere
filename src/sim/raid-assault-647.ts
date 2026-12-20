/** Schema 647: the LordJob_AssaultColony of a home raid by a humanlike
 * faction (raid-state.ts `assault647`). Core 1.6 attaches to the assault toil
 * (and the breaching toil) four ways out: give up after a time (the existing
 * deadline), leave satisfied once the colony took enough damage
 * (Trigger_FractionColonyDamageTaken), kidnap a downed colonist
 * (LordJob_Kidnap, reusing the kidnap Lord of schema 261) or steal valuables
 * (LordJob_Steal, raid-steal-647.ts); the Lord also leaves when its faction
 * stops being hostile (Trigger_BecameNonHostileToPlayer). A siege, a
 * mechanoid raid, the ship reactor's countdown raids and the imported
 * assaults keep their own Lords and never carry this record. */
import {bornKidnapLord261,type KidnapLord261} from './caravan-kidnap-lord-261.ts';
import {registeredCampaign} from './world-map-context.ts';
import {summaryHealthPercent} from './threat-points.ts';
import {structureMaxHp} from './thing-damage-rules.ts';
import {isAncientRuin630} from './ancient-decor-data-628.ts';
import {isCrashedShipKind462} from './crashed-ship-state-462.ts';
import {isCrater439} from './crater-data-439.ts';
import {isAncientCasket256} from './ancient-casket-state-256.ts';
import {isAncientMonumentKind256} from './ancient-monument-props-256.ts';
import {isColonist} from './affiliation.ts';
import {VerseRand,hashCombineInt} from './verse-rand.ts';
import {HP_UNIT} from './injury-rules.ts';
import {raidStaging330,type RaidGroup} from './raid-state.ts';
import type {StealLord647} from './raid-steal-647.ts';
import type {Pawn,Structure,World} from './types.ts';

export const RAID_ASSAULT_SCHEMA_647=647;
export const raidAssault647=(version:unknown):boolean=>Number(version)>=RAID_ASSAULT_SCHEMA_647;
/** LordJob_AssaultColony: FloatRange(0.25, 0.35) of the colony's health, at least 900. */
export const SATISFIED_FRACTION_647=[.25,.35] as const;
export const SATISFIED_MIN_DAMAGE_647=900;

export interface AssaultLord647 {
  revision:1;
  /** The assaulting faction (assaulterFaction). */
  factionId:number;
  /** canKidnap: absent when no WorldPawns registry can take the victim off the map. */
  kidnapLord261?:KidnapLord261;
  /** LordJob_Steal's subgraph, once Trigger_HighValueThingsAround fired. */
  steal647?:StealLord647;
  /** Lord.lastPawnHarmTick, in Core ticks (-99999 before any harm). */
  lastPawnHarmCore:number;
  /** StealAIUtility.StartStealingMarketValueThreshold, fixed at the Lord's birth. */
  stealThreshold:number;
  /** Trigger_FractionColonyDamageTaken: the drawn fraction, the colony's
   * HealthTotal at the Lord's birth (Lord.initialColonyHealthTotal) and the
   * damage the colony took since the assault toil began (DamageWatcher). */
  satisfy:{fraction:number;initialHealth:number;taken:number};
}

/** A colony building for WealthWatcher.HealthTotal and DamageWatcher: an
 * artificial building of the player's faction. Ruins, wrecks, hives and
 * craters belong to nobody. */
export function colonyBuilding647(w:Pick<World,'worldFactions'>,s:Structure):boolean {
  if(s.factionId!==undefined&&(s.factionId===null||s.factionId!==w.worldFactions?.playerFactionId))return false;
  const k=s.kind;
  return !isAncientRuin630(k)&&!isCrashedShipKind462(k)&&!isCrater439(k)&&!isAncientMonumentKind256(k)&&!isAncientCasket256(s)&&k!=='insect-hive'&&k!=='glow-pod'&&k!=='ship-chunk'&&k!=='active-mech-drop-pod'&&k!=='ancient-cryptosleep-casket';
}
/** WealthWatcher.HealthTotal: the hit points of the player's buildings, plus
 * round(SummaryHealthPercent × 100) for each free colonist. */
export function colonyHealthTotal647(w:World):number {
  let total=0;
  for(const s of w.structures){if(!colonyBuilding647(w,s))continue;const max=structureMaxHp(s,w.schemaVersion);if(max>0)total+=Math.max(0,max-(s.damage??0));}
  for(const p of w.pawns)if(isColonist(p)&&p.state!=='dead'&&!p.prisoner)total+=Math.round((p.health?summaryHealthPercent(p.health):1)*100);
  return total;
}
/** Combat power of a raider kind, as Core's PawnKindDef.combatPower (the
 * roster costs carry it); 100 is Core's floor for the steal threshold. */
export function stealThreshold647(lordId:number,combatPowers:readonly number[]):number {
  // Rand.Seed = lord.loadID; StealThresholdValuePerCombatPowerRange (2, 10).
  const factor=new VerseRand(lordId).rangeFloat(2,10);
  let sum=0;for(const power of combatPowers)sum+=Math.max(power,100);
  return Math.fround(sum*factor);
}
/** The Lord of a new home raid. `kidnap`: the campaign has a WorldPawns
 * registry and a world map to take a victim to. */
export function bornAssaultLord647(w:World,groupId:number,factionId:number,combatPowers:readonly number[]):AssaultLord647 {
  const root=registeredCampaign(w),kidnap=!!root.worldPawns&&!!root.worldMaps;
  // The fraction is drawn when Core builds the graph; here from a private stream of the raid.
  const fraction=new VerseRand(hashCombineInt(w.seed>>>0,groupId)).rangeFloat(SATISFIED_FRACTION_647[0],SATISFIED_FRACTION_647[1]);
  return {revision:1,factionId,lastPawnHarmCore:-99999,...kidnap?{kidnapLord261:bornKidnapLord261(w.tick*10)}:{},stealThreshold:stealThreshold647(groupId,combatPowers),satisfy:{fraction,initialHealth:colonyHealthTotal647(w),taken:0}};
}
/** The Lord is still in its assault (or breaching) toil: no kidnapping or
 * stealing subgraph, no staging, no withdrawal. */
export function assaultToil647(g:RaidGroup):boolean {
  const l=g.assault647;return !!l&&g.phase==='assault'&&!raidStaging330(g)&&!l.steal647&&(l.kidnapLord261?.phase??'assault')==='assault';
}
const counting=(w:World):RaidGroup[]=>{
  const s=w.raids;if(!s)return [];
  const out:RaidGroup[]=[];
  if(s.active&&assaultToil647(s.active))out.push(s.active);
  for(const g of s.extraActive261??[])if(assaultToil647(g))out.push(g);
  return out;
};
/** DamageWatcher.Notify_DamageTaken for a colony building: the damage it
 * really took (a destroyed building its remaining hit points). */
export function noteColonyBuildingDamage647(w:World,s:Structure,amount:number):void {
  if(!raidAssault647(w.schemaVersion)||!(amount>0)||!w.raids||!colonyBuilding647(w,s))return;
  for(const g of counting(w))g.assault647!.satisfy.taken+=amount;
}
/** DamageWatcher.Notify_DamageTaken for a pawn of the player's faction: the
 * localized damage of the impact (its injury layers), in hit points. */
export function noteColonyPawnDamage647(w:World,p:Pawn,layers:readonly {severity:number}[]):void {
  if(!raidAssault647(w.schemaVersion)||!w.raids||!isColonist(p)||p.prisoner)return;
  let amount=0;for(const l of layers)amount+=l.severity;
  if(amount<=0)return;
  for(const g of counting(w))g.assault647!.satisfy.taken+=amount/HP_UNIT;
}
/** Trigger_FractionColonyDamageTaken.ActivateOn, every tick of the assault toil. */
export function colonySatisfied647(g:RaidGroup):boolean {
  const l=g.assault647;if(!l||!assaultToil647(g))return false;
  const needed=Math.max(Math.fround(l.satisfy.initialHealth*l.satisfy.fraction),SATISFIED_MIN_DAMAGE_647);
  return l.satisfy.taken>needed;
}
/** Trigger_BecameNonHostileToPlayer: from any toil of the assault. */
export function assaultFactionPeaceful647(w:World,g:RaidGroup):boolean {
  const l=g.assault647,f=registeredCampaign(w).worldFactions;if(!l||!f)return false;
  const player=f.playerFactionId,relation=f.relations.find(r=>r.aId===Math.min(player,l.factionId)&&r.bId===Math.max(player,l.factionId));
  return !!relation&&relation.kind!=='hostile';
}
/** The faction's plural for the messages (Core faction.def.pawnsPlural and its name). */
export function assaultFactionLabel647(w:World,g:RaidGroup):string {
  const f=registeredCampaign(w).worldFactions?.factions.find(x=>x.id===g.assault647?.factionId);
  return f?` de ${f.name}`:'';
}
