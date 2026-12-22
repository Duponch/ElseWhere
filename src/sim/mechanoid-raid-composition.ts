import { isMechanoidKind,mechanoidDefinition,type MechanoidKind } from './mechanoid-definition.ts';
import { raidRandom } from './raid-state.ts';
import type { MechanoidRaidComposition } from './mechanoid-raid-state.ts';
import { isMechKind612 } from './mech-defenders-612.ts';

export function mechFactionCommonality(points:number):number {
  const curve=[[300,0],[700,1],[1400,1.8],[2800,2.2],[4000,2.6]] as const;
  if(points<=300)return 0;
  for(let i=1;i<curve.length;i++)if(points<=curve[i]![0]){
    const [x,y]=curve[i]!,[px,py]=curve[i-1]!;return py+(y-py)*(points-px)/(x-px);
  }
  return 2.6;
}
export function mechMaxPawnCost(budget:number):number {
  let cap=200;
  if(budget>400)cap=budget<=900?200+(budget-400)*100/500:300+(Math.min(budget,100000)-900)*9700/99100;
  return Math.max(Math.min(cap,budget),132);
}
export const mechanoidRaidCost=(kind:MechanoidKind):number=>mechanoidDefinition(kind).combatPower;
const F=Math.fround;
/** Schema 612: Core Mechanoid Combat group makers, in XML order. Only "ranged"
 * and "melee" existed before; "all", "centipede" and "breach" now draw the
 * centipede blaster, the centipede gunner and the breach termite. */
const MECH_GROUPS_612:readonly {commonality:number;options:readonly (readonly [MechanoidKind,number])[]}[]=[
  {commonality:100,options:[['scyther',10],['pikeman',10],['lancer',10],['centipede-blaster',10]]},
  {commonality:80,options:[['pikeman',10],['lancer',10]]},
  {commonality:70,options:[['scyther',10]]},
  {commonality:30,options:[['centipede-blaster',10],['centipede-gunner',5],['centipede-burner',5]]},
  {commonality:1,options:[['pikeman',10],['scyther',10],['lancer',10],['centipede-blaster',10],['termite',1]]},
];
/** Core PawnWeightFactorByMostExpensivePawnCostFractionCurve. */
const costFractionFactor=(fraction:number)=>fraction<=.2?.01:fraction<.3?F(.01+F(F((fraction-.2)/.1)*.29)):fraction<.5?F(.3+F(F((fraction-.3)/.2)*.7)):1;
/** Core PawnGroupMakerUtility.ChoosePawnGenOptionsByPoints for one maker:
 * the most expensive affordable cost persists over the whole group, and
 * GenCollection.TryRandomElementByWeight takes a lone option without a draw. */
function choosePawnGenOptions612(budget:number,options:readonly (readonly [MechanoidKind,number])[],draw:()=>number,required?:{kind:MechanoidKind;count:number}):MechanoidKind[] {
  const cap=mechMaxPawnCost(budget),roster:MechanoidKind[]=[];let remaining=F(budget),highest=-1;
  for(;;){
    // Schema 614: a breach raid's first members are its required breachers
    // (RaidStrategyWorker_WithRequiredPawnKinds.CanUsePawnGenOption).
    const list=options.filter(([kind])=>mechanoidRaidCost(kind)<=remaining&&mechanoidRaidCost(kind)<=cap&&(!required||roster.length>=required.count||kind===required.kind));
    if(!list.length)break;
    for(const [kind] of list)highest=Math.max(highest,mechanoidRaidCost(kind));
    const weights=list.map(([kind,weight])=>F(weight*costFractionFactor(F(mechanoidRaidCost(kind)/highest))));
    let chosen=list[0]![0];
    if(list.length>1){
      let ticket=F(weights.reduce((a,b)=>F(a+b),0)*draw());
      for(let i=0;i<list.length;i++){if(weights[i]!<=0)continue;ticket=F(ticket-weights[i]!);if(ticket<=0){chosen=list[i]![0];break;}}
    }
    roster.push(chosen);remaining=F(remaining-mechanoidRaidCost(chosen));
  }
  return roster;
}
/** Schema 614: the breach group of a mechanoid breach raid, a termite first. */
export const chooseMechBreachRoster614=(budget:number,draw:()=>number):MechanoidKind[]=>choosePawnGenOptions612(budget,MECH_GROUPS_612[4]!.options,draw,{kind:'termite',count:1});
/** A schema 612 roster the generic maker can produce: one maker's options,
 * each affordable when chosen, and none left affordable at the end. */
function validGenericRoster612(budget:number,roster:readonly MechanoidKind[]):boolean {
  const cap=mechMaxPawnCost(budget);
  return MECH_GROUPS_612.some(group=>{
    const kinds=group.options.map(([kind])=>kind);if(!roster.every(kind=>kinds.includes(kind)))return false;
    let remaining=F(budget);
    for(const kind of roster){const cost=mechanoidRaidCost(kind);if(cost>remaining||cost>cap)return false;remaining=F(remaining-cost);}
    return !kinds.some(kind=>mechanoidRaidCost(kind)<=remaining&&mechanoidRaidCost(kind)<=cap);
  });
}
export function validMechanoidComposition(value:unknown,ranged=false,version=0):value is MechanoidRaidComposition {
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const v=value as Record<string,unknown>,budget=v.budget,roster=v.roster;
  if(Object.keys(v).length!==2||!Object.hasOwn(v,'budget')||!Object.hasOwn(v,'roster')
    ||typeof budget!=='number'||!Number.isFinite(budget)||budget<(ranged?110:150)||budget>10000
    ||!Array.isArray(roster)||!roster.length||roster.length>90||Object.keys(roster).length!==roster.length
    ||roster.some(k=>!isMechanoidKind(k)||(k==='centipede-burner'||isMechKind612(k))&&version<612))return false;
  if(ranged&&version>=612&&validGenericRoster612(budget,roster as MechanoidKind[]))return true;
  if(roster.every(k=>k==='scyther'))return budget>=150&&mechMaxPawnCost(budget)>=150&&roster.length===Math.floor(budget/150);
  if(!ranged||roster.some(k=>k==='scyther'))return false;
  const cap=mechMaxPawnCost(budget);let remaining=budget;
  for(const kind of roster){const cost=mechanoidRaidCost(kind);if(cost>remaining||cost>cap)return false;remaining-=cost;}
  return remaining<110;
}
export function chooseMechanoidComposition(budget:number,random:{rng:number},ranged=false,version=0):MechanoidRaidComposition|null {
  if(ranged){
    if(!Number.isFinite(budget)||budget<110||budget>10000)return null;
    // PawnGroupMakerUtility.TryGetRandomPawnGroupMaker draws among the makers
    // CanGenerateFrom keeps: no centipede group while one costs more than the
    // cap (about 1 920 points), instead of a raid that never comes.
    const centipedes=version>=612?mechanoidRaidCost('centipede-blaster')<=Math.min(budget,mechMaxPawnCost(budget)):budget>=400;
    const envelope=budget<150?181:centipedes?281:251,draw=raidRandom(random)*envelope;
    if(draw>=180&&draw<250&&budget>=150)return {budget,roster:Array.from({length:Math.floor(budget/150)},()=> 'scyther' as const)};
    if(version>=612&&(draw<100||draw>=180)){
      // all [0,100), centipede [250,280) from 400 points, breach the last unit.
      const group=draw<100?MECH_GROUPS_612[0]!:envelope===281&&draw<280?MECH_GROUPS_612[3]!:MECH_GROUPS_612[4]!;
      const roster=choosePawnGenOptions612(budget,group.options,()=>raidRandom(random));
      return roster.length?{budget,roster}:null;
    }
    if(version>=612&&draw>=100&&draw<180){
      // The "ranged" group (pikeman, lancer): Core's own pawn-by-pawn draw, and no draw for a lone affordable option.
      const roster=choosePawnGenOptions612(budget,MECH_GROUPS_612[1]!.options,()=>raidRandom(random));
      return roster.length?{budget,roster}:null;
    }
    if(draw<100||draw>=180)return null;
    const roster:MechanoidKind[]=[],cap=mechMaxPawnCost(budget);let remaining=budget;
    while(remaining>=110){
      const options=(['pikeman','lancer'] as const).filter(k=>mechanoidRaidCost(k)<=remaining&&mechanoidRaidCost(k)<=cap);
      if(!options.length)break;
      // P110/L190 ratio exceeds .5 when both are affordable: the Core cost
      // weight curve is then1 and each XML selection weight is10.
      const selected=options[Math.min(options.length-1,Math.floor(raidRandom(random)*options.length))]!;
      roster.push(selected);remaining-=mechanoidRaidCost(selected);
    }
    return roster.length?{budget,roster}:null;
  }
  if(!Number.isFinite(budget)||budget<150||budget>10000||mechMaxPawnCost(budget)<150)return null;
  const envelope=budget<400?251:281,draw=raidRandom(random)*envelope;
  // all100/ranged80 are absent; only melee70 is implemented. No fallback.
  if(draw<180||draw>=250)return null;
  return {budget,roster:Array.from({length:Math.floor(budget/150)},()=> 'scyther' as const)};
}
