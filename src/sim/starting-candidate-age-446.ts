import {tribalStart655} from './scenario-start-655.ts';
import type {HumanAge} from './human-age.ts';
import type {ClassicScenarioSelection436} from './classic-start-436.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';

/** Resolved Core 1.6.4871 PawnKinds_Player.xml and Factions_Player.xml.
 * Neither kind overrides minGenerationAge (0) or maxGenerationAge (999999).
 * No Biotech curve points or age exclusions are active in a Core-only game. */
export const STARTING_PAWN_KINDS_446=Object.freeze({
 Colonist:Object.freeze({faction:'PlayerColony',cryptosleepCommonality:1}),
 Tribesperson:Object.freeze({faction:'PlayerTribe',cryptosleepCommonality:0}),
});
export const startingPawnKind446=(scenario:ClassicScenarioSelection436):keyof typeof STARTING_PAWN_KINDS_446=>tribalStart655(scenario)?'Tribesperson':'Colonist';
/** StartingPawnUtility.DefaultStartingPawnRequest, without any DLC. Keeping
 * the request separate from the adapted constructor prevents scenario flavour
 * from silently imposing violence, forbidding addictions or forcing cryosleep. */
export function startingPawnRequest446(scenario:ClassicScenarioSelection436,tutorial=false){
 return {
  kind:startingPawnKind446(scenario),context:'PlayerStarter' as const,forceGenerateNewPawn:true,
  allowDead:false,allowDowned:false,canGeneratePawnRelations:true,mustBeCapableOfViolence:tutorial,
  colonistRelationChanceFactor:20,forceAddFreeWarmLayerIfNeeded:false,allowGay:true,
  allowPregnant:true,allowFood:true,allowAddictions:true,inhabitant:false,certainlyBeenInCryptosleep:false,
  developmentalStage:'Adult' as const,forcedXenotype:null,excludeBiologicalAgeRange:null,
 };
}
/** Human race curve with MayRequire points removed. HumanlikeTeenager has the
 * Adult developmental stage too: a Core-only starter may be younger than 18. */
export const STARTING_HUMAN_AGE_CURVE_446:readonly (readonly [number,number])[]=Object.freeze([
 [14,0],[16,100],[50,100],[60,30],[70,18],[80,10],[90,3],[100,0],
].map(p=>Object.freeze(p as [number,number])));
export type StartingAgeRandom446=Pick<WorldGenerationRandom,'float'|'value'|'integer'>;
const f=Math.fround;
const widths=STARTING_HUMAN_AGE_CURVE_446.slice(1).map(([x,y],i)=>{
 const [previousX,previousY]=STARTING_HUMAN_AGE_CURVE_446[i]!;
 return f(f(x-previousX)*f(y+previousY));
});
const total=widths.reduce((sum,w)=>f(sum+w),0);

/** The two-draw trapezoid sampler used by Rand.ByCurve. The second draw folds
 * the rectangular proposal across the segment, including flat segments.
 * Every stored intermediate follows single-precision Mono arithmetic. */
export function drawStartingBiologicalYears446(random:Pick<StartingAgeRandom446,'float'>):number {
 let remaining=random.float(0,total);
 for(let i=0;i<widths.length;i++){
  if(widths[i]!<remaining){remaining=f(remaining-widths[i]!);continue;}
  const [x,y]=STARTING_HUMAN_AGE_CURVE_446[i]!,[nextX,nextY]=STARTING_HUMAN_AGE_CURVE_446[i+1]!;
  const width=f(nextX-x),heights=f(y+nextY);let offset=f(remaining/heights);
  const fraction=Math.min(1,Math.max(0,f(offset/width))),height=f(y+f(f(nextY-y)*fraction));
  if(random.float(0,f(heights/2))>height)offset=f(width-offset);
  return f(offset+x);
 }
 throw Error('Starting age draw is outside the human curve');
}

/** GenerateRandomAge, restricted to the actual default Core starter request:
 * Adult stage, no fixed age, no age bounds, no forced cryptosleep. New starts
 * use year 5500; an in-game caller supplies its actual current year.
 * The supplied stream can be an actual captured Rand frontier. Preview uses
 * its private birth stream; it does not pretend to capture global PawnGenerator.
 * Core ticks are projected to local ticks once (at most nine ticks discarded). */
export function drawStartingHumanAge446(random:StartingAgeRandom446,scenario:ClassicScenarioSelection436,currentYear=5500,cryptosleepCommonality:number=STARTING_PAWN_KINDS_446[startingPawnKind446(scenario)].cryptosleepCommonality):HumanAge {
 return drawStartingAgeCore496(random,currentYear,cryptosleepCommonality).age;
}
function drawStartingAgeCore496(random:StartingAgeRandom446,currentYear:number,cryptosleepCommonality:number):{age:HumanAge;biologicalCore:number} {
 if(!Number.isSafeInteger(currentYear))throw Error('Invalid current year for human generation');
 const years=drawStartingBiologicalYears446(random),biologicalCore=Math.trunc(f(years*3600000));
 let extraYears=0;
 // This comparison consumes a draw even for the commonalities zero and one.
 if(random.value()<cryptosleepCommonality){
  const branch=random.value();
  extraYears=branch<f(.7)?random.integer(0,100):branch<f(.95)?random.integer(100,1000)
   :random.integer(1000,currentYear-2026-Math.floor(biologicalCore/3600000));
 }
 return {age:{biologicalTicks:Math.floor(biologicalCore/10),chronologicalTicks:Math.floor((biologicalCore+extraYears*3600000)/10)},biologicalCore};
}

/** These two draws are consecutive for the Core starter request and Human
 * race, which have no forced gender. Remaining portrait fields are local. */
export function drawStartingHumanBasics446(random:StartingAgeRandom446,scenario:ClassicScenarioSelection436):{sex:'male'|'female';age:HumanAge;biologicalCore:number} {
 const sex=random.value()<.5?'male':'female';
 return {sex,...drawStartingAgeCore496(random,5500,STARTING_PAWN_KINDS_446[startingPawnKind446(scenario)].cryptosleepCommonality)};
}
