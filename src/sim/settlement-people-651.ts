/** Schema 651: who lives in a faction settlement. Core's Settlement
 * pawnGroupMaker of each faction, its point spending, and the crew of the
 * manned mortars (Faction.RandomPawnKind). The people themselves are born by
 * foreign-combat-roster-572.ts, like every other combat group. */
import {RAID_FAMILY_MIN_POINTS_331,RAID_KINDS_331,RAID_MAKERS_331,costFractionWeight,isRaidKind331,raidFamilyOfFaction331,raidMaxPawnCost331} from './raid-factions-331.ts';
import {PIRATE_MAKERS_571,pirateRoleCost571} from './pirate-raids-571.ts';
import {pirateMaxPawnCost,raidRandom,type RaidRole} from './raid-state.ts';
import {draftCoreCombatPeople572,type CoreCombatPeople572} from './foreign-combat-roster-572.ts';
import type {World} from './types.ts';

type HumanFamily651='tribe'|'outlander'|'pirate';
interface Option651 {readonly kind:RaidRole;readonly weight:number}
const options=(o:Partial<Record<RaidRole,number>>):readonly Option651[]=>Object.freeze((Object.keys(o) as RaidRole[]).map(kind=>({kind,weight:o[kind]!})));
/** Factions_Misc.xml, pawnGroupMakers of kindDef Settlement. */
export const SETTLEMENT_GROUP_651:Readonly<Record<HumanFamily651,readonly Option651[]>>=Object.freeze({
 outlander:options({villager:10,'town-guard':10,'grenadier-destructive':1.5,'mercenary-slasher':7,'mercenary-gunner':10,'mercenary-elite':10,'town-councilman':10}),
 tribe:options({'tribal-warrior':7,'tribal-archer':10,'tribal-hunter':10,'tribal-heavy-archer':10,'tribal-berserker':7,'tribal-chief-ranged':10}),
 pirate:options({thrasher:3,pirate:10,'grenadier-destructive':2,'mercenary-slasher':3,'mercenary-sniper':10,'mercenary-gunner':10,'mercenary-elite':10,'pirate-boss':10}),
});
/** SymbolResolver_Settlement.DefaultPawnsPoints. */
export const SETTLEMENT_POINTS_651=Object.freeze([1150,1600] as const);
const PEACEFUL_OUTLANDER:readonly RaidRole[]=['villager','town-guard','town-councilman'];
export const settlementFamily651=(w:World,factionId:number):HumanFamily651|undefined=>{const f=raidFamilyOfFaction331(w,factionId);return f==='tribe'||f==='outlander'||f==='pirate'?f:undefined;};
/** ChoosePawnGenOptionsByPoints for the Settlement maker. */
export function settlementRoster651(family:HumanFamily651,points:number,draw:()=>number):RaidRole[] {
 const roster:RaidRole[]=[],maxCost=family==='pirate'?pirateMaxPawnCost(points):raidMaxPawnCost331(family,points),leader=(k:RaidRole)=>isRaidKind331(k)&&RAID_KINDS_331[k].leader;
 let left=points,led=false,highest=-1;
 for(;;){
  const open=SETTLEMENT_GROUP_651[family].filter(o=>{const cost=pirateRoleCost571(o.kind);return cost<=left&&cost<=maxCost&&!(led&&leader(o.kind));});if(!open.length)break;
  for(const o of open)highest=Math.max(highest,pirateRoleCost571(o.kind));
  const weights=open.map(o=>o.weight*costFractionWeight(pirateRoleCost571(o.kind)/highest)),total=weights.reduce((a,b)=>a+b,0);let pick=draw()*total,at=open.length-1;
  for(let i=0;i<open.length;i++){pick-=weights[i]!;if(pick<0){at=i;break;}}
  const kind=open[at]!.kind;roster.push(kind);left-=pirateRoleCost571(kind);if(leader(kind))led=true;
 }
 return roster;
}
/** Faction.RandomPawnKind: one kind among those of all the faction's groups,
 * each as often as the groups list it. */
export function factionKinds651(family:HumanFamily651):readonly RaidRole[] {
 const combat=family==='pirate'?Object.values(PIRATE_MAKERS_571).flatMap(m=>m.options.map(o=>o.kind)):Object.values(RAID_MAKERS_331).filter(m=>m.family===family).flatMap(m=>m.options.map(o=>o.kind as RaidRole));
 return [...combat,...family==='outlander'?PEACEFUL_OUTLANDER:[],...SETTLEMENT_GROUP_651[family].map(o=>o.kind)];
}
/** The settlement's people, or undefined when the faction has no Core group. */
export function draftSettlementPeople651(w:World,factionId:number,points:number,random:{rng:number}):CoreCombatPeople572|undefined {
 const family=settlementFamily651(w,factionId);if(!family||points<RAID_FAMILY_MIN_POINTS_331[family])return undefined;
 return draftCoreCombatPeople572(w,factionId,points,random,{budget:points,roster:settlementRoster651(family,points,()=>raidRandom(random))})??undefined;
}
/** One person per manned mortar, capable of violence. */
export function draftMortarCrew651(w:World,factionId:number,count:number,random:{rng:number}):CoreCombatPeople572|undefined {
 const family=settlementFamily651(w,factionId);if(!family||!count)return undefined;
 const kinds=factionKinds651(family),roster=Array.from({length:count},()=>kinds[Math.floor(raidRandom(random)*kinds.length)]!);
 return draftCoreCombatPeople572(w,factionId,SETTLEMENT_POINTS_651[0],random,{budget:SETTLEMENT_POINTS_651[0],roster})??undefined;
}
