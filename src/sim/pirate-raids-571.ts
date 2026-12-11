/** Schema 571: the Core pirate faction's combat group makers (Factions_Misc.xml)
 * and their point spending (PawnGroupMakerUtility.ChoosePawnGenOptionsByPoints).
 * Before 571 a pirate raid drew from four kinds only (raids.ts). */
import {RAID_KINDS_331,isRaidKind331} from './raid-factions-331.ts';
import {RAID_ROLE_COST,pirateMaxPawnCost,raidRandom,type PirateRaidRole,type RaidComposition,type RaidRole} from './raid-state.ts';

export const PIRATE_RAIDS_SCHEMA_571=571;
export type PirateMaker571='pirate-mixed'|'pirate-melee'|'pirate-ranged'|'pirate-explosive'|'pirate-snipers'|'pirate-drifters';
interface PirateMakerDefinition571 {commonality:number;maxTotalPoints?:number;options:readonly {kind:RaidRole;weight:number}[]}
const option=(kind:RaidRole,weight:number)=>({kind,weight});
/** The six Combat makers in Core order. Their disallowed Siege strategy has
 * no counterpart here (Elsewhere draws no siege). */
export const PIRATE_MAKERS_571:Readonly<Record<PirateMaker571,PirateMakerDefinition571>>=Object.freeze({
  'pirate-mixed':{commonality:100,options:[option('drifter',10),option('thrasher',3),option('scavenger',10),option('pirate',10),
    option('grenadier-emp',.25),option('grenadier-smoke',.25),option('grenadier-destructive',2),option('mercenary-gunner',10),
    option('mercenary-heavy',6),option('mercenary-slasher',3),option('mercenary-sniper',7),option('mercenary-elite',10),option('pirate-boss',5)]},
  'pirate-melee':{commonality:30,options:[option('thrasher',10),option('mercenary-slasher',10),option('pirate-boss',5)]},
  'pirate-ranged':{commonality:20,options:[option('scavenger',10),option('pirate',10),option('grenadier-emp',.25),option('grenadier-smoke',.25),
    option('grenadier-destructive',2),option('mercenary-gunner',10),option('mercenary-heavy',6),option('mercenary-sniper',7),option('mercenary-elite',10),option('pirate-boss',5)]},
  'pirate-explosive':{commonality:15,options:[option('grenadier-emp',.5),option('grenadier-smoke',.5),option('grenadier-destructive',10),
    option('mercenary-gunner',1),option('mercenary-heavy',10),option('mercenary-elite',1),option('pirate-boss',1)]},
  'pirate-snipers':{commonality:10,options:[option('mercenary-sniper',10)]},
  'pirate-drifters':{commonality:2.5,maxTotalPoints:1000,options:[option('drifter',10)]},
});
export const PIRATE_MAKER_ORDER_571=Object.keys(PIRATE_MAKERS_571) as PirateMaker571[];
export const isPirateMaker571=(v:unknown):v is PirateMaker571=>typeof v==='string'&&Object.hasOwn(PIRATE_MAKERS_571,v);
export const pirateRoleCost571=(role:RaidRole):number=>isRaidKind331(role)?RAID_KINDS_331[role].cost:RAID_ROLE_COST[role as PirateRaidRole];
const leader=(role:RaidRole)=>isRaidKind331(role)&&RAID_KINDS_331[role].leader;
const f=Math.fround;
/** PawnWeightFactorByMostExpensivePawnCostFractionCurve (clamped SimpleCurve). */
export function costFractionWeight(fraction:number):number {
  const points:readonly (readonly [number,number])[]=[[.2,.01],[.3,.3],[.5,1]];
  if(fraction<=points[0]![0])return points[0]![1];
  for(let i=1;i<points.length;i++){const [x,y]=points[i]!;if(fraction<=x){const [px,py]=points[i-1]!;return f(py+(y-py)*(fraction-px)/(x-px));}}
  return points.at(-1)![1];
}
/** Cheapest option still spendable, as the spending loop sees it. */
export function cheapestPirateOption571(maker:PirateMaker571,leaderChosen:boolean,maxCost:number):number {
  return Math.min(...PIRATE_MAKERS_571[maker].options.filter(o=>pirateRoleCost571(o.kind)<=maxCost&&!(leaderChosen&&leader(o.kind))).map(o=>pirateRoleCost571(o.kind)));
}
/** Core GeneratePawns for a pirate raid: draw a maker that can generate
 * from these points (maxTotalPoints, an option within them), then spend
 * the points weighting each option by its cost fraction of the most
 * expensive option seen so far; one faction leader (PirateBoss) at most. */
export function choosePirateComposition571(budget:number,random:{rng:number},draw:()=>number=()=>raidRandom(random)):RaidComposition {
  if(!Number.isFinite(budget)||budget<35||budget>10000)throw new RangeError('Invalid raid budget.');
  const makers=PIRATE_MAKER_ORDER_571.filter(m=>(PIRATE_MAKERS_571[m].maxTotalPoints??Infinity)>=budget&&PIRATE_MAKERS_571[m].options.some(o=>pirateRoleCost571(o.kind)<=budget));
  let maker=makers.at(-1)!;
  if(makers.length>1){
    const total=makers.reduce((sum,m)=>sum+PIRATE_MAKERS_571[m].commonality,0);let pick=draw()*total;
    for(const m of makers){pick-=PIRATE_MAKERS_571[m].commonality;if(pick<0){maker=m;break;}}
  }
  const roster:RaidRole[]=[],maxCost=pirateMaxPawnCost(budget);let remaining=budget,leaderChosen=false,highest=-1;
  for(;;){
    const eligible=PIRATE_MAKERS_571[maker].options.filter(o=>{const cost=pirateRoleCost571(o.kind);return cost<=remaining&&cost<=maxCost&&!(leaderChosen&&leader(o.kind));});
    for(const o of eligible)highest=Math.max(highest,pirateRoleCost571(o.kind));
    if(!eligible.length)break;
    const weight=(o:{kind:RaidRole;weight:number})=>o.weight*costFractionWeight(pirateRoleCost571(o.kind)/highest);
    const total=eligible.reduce((sum,o)=>sum+weight(o),0);let pick=draw()*total,selected=eligible.at(-1)!;
    for(const o of eligible){pick-=weight(o);if(pick<0){selected=o;break;}}
    roster.push(selected.kind);remaining-=pirateRoleCost571(selected.kind);if(leader(selected.kind))leaderChosen=true;
  }
  return {budget,roster,group571:maker};
}
/** A pirate raid's composition: Core's six makers from schema 571, the
 * historical four-kind projection before. */
export function pirateComposition571(version:number,budget:number,random:{rng:number},historical:(budget:number,random:{rng:number})=>RaidComposition,draw?:()=>number):RaidComposition {
  return version>=PIRATE_RAIDS_SCHEMA_571?choosePirateComposition571(budget,random,draw):historical(budget,random);
}
/** Saved schema 571 pirate roster: the maker's options within the pirate
 * maximum pawn cost, one leader at most, spending stopped only when no
 * option fits the points left. */
export function validPirateComposition571(maker:unknown,budget:number,roster:readonly unknown[]):boolean {
  if(!isPirateMaker571(maker)||(PIRATE_MAKERS_571[maker].maxTotalPoints??Infinity)<budget)return false;
  const maxCost=pirateMaxPawnCost(budget);let spent=0,leaders=0;
  for(const role of roster){
    const o=PIRATE_MAKERS_571[maker].options.find(candidate=>candidate.kind===role);if(!o)return false;
    const cost=pirateRoleCost571(o.kind);if(cost>maxCost)return false;spent+=cost;if(leader(o.kind))leaders++;
  }
  return roster.length>0&&leaders<=1&&spent<=budget&&budget-spent<cheapestPirateOption571(maker,leaders>0,maxCost);
}
