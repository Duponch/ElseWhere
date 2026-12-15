import {raidBreach614,breachSelectionWeight614,breachPointsFactor614,minGoodBreachers614} from './raid-breach-614.ts';
import {PIRATE_MAKERS_571,PIRATE_MAKER_ORDER_571,costFractionWeight,pirateRoleCost571} from './pirate-raids-571.ts';
import {RAID_KINDS_331,RAID_MAKERS_331,isGoodBreacherKind622,isRaidKind331,raidMaxPawnCost331,spendRaidPoints331,type RaidFamily331,type RaidMaker331} from './raid-factions-331.ts';
import {pirateMaxPawnCost,raidRandom,type RaidComposition,type RaidRole} from './raid-state.ts';
import {canUseWaterArrival481} from './raid-water-plan-481.ts';
import {chooseMechBreachRoster614} from './mechanoid-raid-composition.ts';
import type {MechanoidRaidComposition} from './mechanoid-raid-state.ts';
import type {World} from './types.ts';

const F=Math.fround;
/** Core isGoodBreacher kinds: the destructive grenadier (frag grenades) of the
 * pirates and the outlanders, the tribal breacher (breach axe, schema 622) and
 * the breach termite. */
const HUMAN_BREACHER='grenadier-destructive';
const BREACHER_COST=70,TERMITE_COST=110;
/** The cheapest good breacher of each human family (Tribal_Breacher 55). */
const FAMILY_BREACHER_COST:Readonly<Record<RaidFamily331,number>>={pirate:BREACHER_COST,tribe:RAID_KINDS_331['tribal-breacher'].cost,outlander:RAID_KINDS_331['grenadier-destructive'].cost};
/** Core MinPointsToGeneratePawnGroup(Combat) per family. */
const FAMILY_MIN:Readonly<Record<RaidFamily331,number>>={pirate:35,tribe:40,outlander:60};

/** RaidStrategyWorker_WithRequiredPawnKinds.CanUseWith for a human faction:
 * a Combat maker with a good breacher, points at least MinimumPoints (the
 * cheapest breacher), a selection weight above zero. Returns that weight. */
export function humanBreachWeight614(version:unknown,family:RaidFamily331|undefined,points:number):number {
 if(!raidBreach614(version)||!family)return 0;
 if(points<Math.max(FAMILY_MIN[family],FAMILY_BREACHER_COST[family]))return 0;
 return breachSelectionWeight614(points,false);
}
/** AdjustedRaidPoints for a breach raid: the strategy factor on the arrival's
 * points, then at least 1.05 times MinimumPoints. */
export const breachAdjustedPoints614=(points:number,mechanoid:boolean,family:RaidFamily331='pirate'):number=>{
 const p=F(points*breachPointsFactor614(points));
 return Math.max(p,F((mechanoid?TERMITE_COST:FAMILY_BREACHER_COST[family])*1.05));
};

/** ChoosePawnGenOptionsByPoints for a breach raid of the pirate faction: only
 * makers with a good breacher (CanUseWithGroupMaker), the first
 * MinRequiredPawnsForPoints members are breachers (CanUsePawnGenOption) and the
 * maximum pawn cost is at least 1.2 times the cheapest breacher. */
export function choosePirateBreachComposition614(budget:number,random:{rng:number},draw:()=>number=()=>raidRandom(random)):RaidComposition {
 if(!Number.isFinite(budget)||budget<BREACHER_COST||budget>10000)throw new RangeError('Invalid breach raid budget.');
 const makers=PIRATE_MAKER_ORDER_571.filter(m=>(PIRATE_MAKERS_571[m].maxTotalPoints??Infinity)>=budget
  &&PIRATE_MAKERS_571[m].options.some(o=>pirateRoleCost571(o.kind)<=budget)&&PIRATE_MAKERS_571[m].options.some(o=>o.kind===HUMAN_BREACHER));
 let maker=makers.at(-1)!;
 if(makers.length>1){
  const total=makers.reduce((sum,m)=>sum+PIRATE_MAKERS_571[m].commonality,0);let pick=draw()*total;
  for(const m of makers){pick-=PIRATE_MAKERS_571[m].commonality;if(pick<0){maker=m;break;}}
 }
 const need=minGoodBreachers614(budget,false),maxCost=Math.max(pirateMaxPawnCost(budget),BREACHER_COST*1.2);
 const leader=(role:RaidRole)=>isRaidKind331(role)&&RAID_KINDS_331[role].leader;
 const roster:RaidRole[]=[];let remaining=budget,leaderChosen=false,highest=-1;
 for(;;){
  const eligible=PIRATE_MAKERS_571[maker].options.filter(o=>{const cost=pirateRoleCost571(o.kind);
   return cost<=remaining&&cost<=maxCost&&!(leaderChosen&&leader(o.kind))&&(roster.length>=need||o.kind===HUMAN_BREACHER);});
  for(const o of eligible)highest=Math.max(highest,pirateRoleCost571(o.kind));
  if(!eligible.length)break;
  const weight=(o:{kind:RaidRole;weight:number})=>o.weight*costFractionWeight(pirateRoleCost571(o.kind)/highest);
  const total=eligible.reduce((sum,o)=>sum+weight(o),0);let pick=draw()*total,selected=eligible.at(-1)!;
  for(const o of eligible){pick-=weight(o);if(pick<0){selected=o;break;}}
  roster.push(selected.kind);remaining-=pirateRoleCost571(selected.kind);if(leader(selected.kind))leaderChosen=true;
 }
 return {budget,roster,group571:maker};
}
/** ChoosePawnGenOptionsByPoints for a breach raid of a tribe or of the
 * outlanders (schema 622): the makers with a good breacher (the tribal breach
 * maker alone, the outlanders' only one), the first MinRequiredPawnsForPoints
 * members breachers and a maximum pawn cost of at least 1.2 times the cheapest
 * breacher of the faction. */
export function chooseHumanBreachComposition622(family:Exclude<RaidFamily331,'pirate'>,budget:number,random:{rng:number},draw:()=>number=()=>raidRandom(random)):RaidComposition {
 const cheapest=FAMILY_BREACHER_COST[family];
 if(!Number.isFinite(budget)||budget<cheapest||budget>10000)throw new RangeError('Invalid breach raid budget.');
 const makers=(Object.keys(RAID_MAKERS_331) as RaidMaker331[]).filter(m=>RAID_MAKERS_331[m].family===family&&RAID_MAKERS_331[m].options.some(o=>isGoodBreacherKind622(o.kind)&&RAID_KINDS_331[o.kind].cost<=budget));
 let maker=makers.at(-1)!;
 if(makers.length>1){
  const total=makers.reduce((sum,m)=>sum+RAID_MAKERS_331[m].commonality,0);let pick=draw()*total;
  for(const m of makers){pick-=RAID_MAKERS_331[m].commonality;if(pick<0){maker=m;break;}}
 }
 const need=minGoodBreachers614(budget,false),maxCost=Math.max(raidMaxPawnCost331(family,budget),cheapest*1.2);
 return {budget,roster:spendRaidPoints331(maker,budget,maxCost,draw,need),group331:maker};
}
/** The breach composition of a human family, the pirates' or schema 622's. */
export const chooseHumanBreach614=(family:RaidFamily331,budget:number,random:{rng:number}):RaidComposition=>family==='pirate'?choosePirateBreachComposition614(budget,random):chooseHumanBreachComposition622(family,budget,random);
/** The breach strategy drawn for a human home raid, given the ticket in
 * [0, 2 + smart + 2 x breach) of ResolveRaidStrategy. */
export type HumanStrategy614='staged'|'immediate'|'smart'|'breach'|'breach-smart';
export function humanStrategyFromTicket614(ticket:number,smart:number,breach:number):HumanStrategy614 {
 if(ticket<1)return 'staged';
 if(ticket<2)return 'immediate';
 if(ticket<2+smart||breach<=0)return 'smart';
 return ticket<2+smart+breach?'breach':'breach-smart';
}

/** A mechanoid raid's strategy (StageThenAttack 1, EmergeFromWater,
 * the two breach strategies on the Mechanoid curve). No draw when only the
 * staged attack is possible, as before. */
export type MechStrategy614='staged'|'water'|'breach'|'breach-smart';
export function chooseMechStrategy614(w:World,points:number,random:{rng:number}):MechStrategy614 {
 const water=w.schemaVersion>=481&&points>500&&canUseWaterArrival481(w);
 const waterWeight=water?F(Math.min(.25,(points-500)/2000)):0;
 const breach=raidBreach614(w.schemaVersion)&&!!w.raids?.mechanoid?.ranged&&points>=TERMITE_COST?breachSelectionWeight614(points,true):0;
 if(!water&&breach<=0)return 'staged';
 const ticket=raidRandom(random)*(1+waterWeight+2*breach);
 if(ticket<1)return 'staged';
 if(ticket<1+waterWeight||breach<=0)return 'water';
 return ticket<1+waterWeight+breach?'breach':'breach-smart';
}
/** The breach group of the Mechanoid faction, its first member a termite. */
export function chooseMechBreachComposition614(points:number,random:{rng:number}):MechanoidRaidComposition|null {
 const budget=breachAdjustedPoints614(points,true);
 if(!Number.isFinite(budget)||budget<TERMITE_COST||budget>10000)return null;
 const roster=chooseMechBreachRoster614(budget,()=>raidRandom(random));
 return roster.length&&roster[0]==='termite'?{budget,roster}:null;
}
