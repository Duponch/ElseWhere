/** The MarketValue of a person or an animal, as Core's StatWorker_MarketValue
 * computes it for a Pawn: the race's BaseMarketValue x
 * PriceUtility.PawnQualityPriceFactor + PriceUtility.PawnQualityPriceOffset,
 * then the MarketValue stat's roundToFiveOver 200.
 *
 * PawnQualityPriceFactor, for a person:
 * - Lerp(0.2, 1, SummaryHealthPercent);
 * - for each of Core's eleven capacities, 0.6 when the person is not capable
 *   of it, else Lerp(0.5, 1, its level for a trade price), a level that only
 *   counts the capacity modifiers of hediffs with priceImpact (implants and
 *   added parts) besides body part damage, missing parts and pain;
 * - AverageSkillCurve of the mean Level of the twelve skills (0 for a disabled
 *   skill): (0, 0.2), (5.5, 1), (20, 3);
 * - the life stage's marketValueFactor (baby 0.5, child 0.9, others 1);
 * - plus each trait's marketValueFactorOffset, plus 0.2 x PawnBeauty;
 * - at least 0.1.
 * PawnQualityPriceOffset adds, for each hediff with priceImpact or a
 * priceOffset, the BaseMarketValue of the part it gives back when removed
 * (bionics and other installed items; wooden parts and the denture have
 * neither). The Biotech age part of the MarketValue stat is absent from Core.
 * Nothing here is cached or saved: callers price people when they sample. */
import {ANIMAL_PRICE_CAPACITIES_261,animalMarketValue261,type AnimalPriceCapacity261,type AnimalPriceClinicalCapture261} from './caravan-animal-value-261.ts';
import {CARAVAN_ANIMAL_VALUE_DATA_261} from './caravan-animal-value-data-261.ts';
import {hasMedicalImplant405,artificialPartEfficiencies} from './artificial-parts-rules.ts';
import {assessBody,HEALTHY_BODY,type BodyAssessment,type BodyAssessmentInput,type BodyCapacities} from './body-capacities.ts';
import {medicalModel} from './body-model.ts';
import {BACKGROUND_SKILL_IDS} from './colonist-backgrounds.ts';
import {HUMAN_YEAR_TICKS} from './human-age.ts';
import {assessMedical,medicalPain} from './injury-state.ts';
import {HP_UNIT} from './injury-rules.ts';
import type {MedicalRecord} from './injury-types.ts';
import {isProstheticItem273} from './prosthetic-content-273.ts';
import {summaryHealthPercent} from './threat-points.ts';
import {pileMarketValue,roundTradeSilver} from './trade-prices.ts';
import {pawnBeauty361,type TraitId} from './traits.ts';
import {painShockThreshold362} from './trait-links-362.ts';
import type {Pawn} from './types.ts';
import {effectiveSkillLevel} from './work-types.ts';
import type {WildAnimal} from './wildlife-state.ts';
import {animalSummaryHealth} from './wildlife-predation.ts';

const f=Math.fround;
/** Races_Humanlike.xml, Human: statBases MarketValue. */
export const HUMAN_BASE_MARKET_VALUE=1750;
/** PriceUtility.AverageSkillCurve. */
export const AVERAGE_SKILL_CURVE:readonly (readonly [number,number])[]=Object.freeze([[0,.2],[5.5,1],[20,3]] as const);
/** LifeStages.xml marketValueFactor of the human life stages that set one
 * (HumanlikeBaby from 0 years, HumanlikeChild from 3; PreTeenager from 9,
 * Teenager and Adult keep 1). */
export const HUMAN_LIFE_STAGE_PRICE_FACTORS:readonly {readonly fromYears:number;readonly factor:number}[]=Object.freeze([{fromYears:0,factor:.5},{fromYears:3,factor:.9},{fromYears:9,factor:1}]);
/** TraitDefs marketValueFactorOffset (Traits_Singular.xml, Traits_Spectrum.xml). */
export const TRAIT_PRICE_OFFSETS:Readonly<Partial<Record<TraitId,number>>>=Object.freeze({
 abrasive:-.15,'annoying-voice':-.2,'creepy-breathing':-.1,pyromaniac:-.2,wimp:-.15,'chemical-fascination':-.15,'chemical-interest':-.1,
});
/** PriceUtility: PawnBeauty x 0.2, and the factor's floor. */
export const BEAUTY_PRICE_FACTOR=.2,MIN_PAWN_PRICE_FACTOR=.1;
/** MarketValue roundToFiveOver. */
export const ROUND_TO_FIVE_OVER=200;

const lerp=(a:number,b:number,t:number):number=>f(f(a)+f(f(f(b)-f(a))*f(Math.min(1,Math.max(0,t)))));
export function averageSkillFactor(mean:number):number {
 const c=AVERAGE_SKILL_CURVE;
 if(mean<=c[0]![0])return c[0]![1];
 for(let i=1;i<c.length;i++)if(mean<=c[i]![0]){const [x,y]=c[i]!,[bx,by]=c[i-1]!;return f(by+(mean-bx)/(x-bx)*(y-by));}
 return c[c.length-1]![1];
}
export function humanLifeStagePriceFactor(years:number):number {
 let factor=1;for(const stage of HUMAN_LIFE_STAGE_PRICE_FACTORS)if(years>=stage.fromYears)factor=stage.factor;return factor;
}
const CAPACITY_KEYS:Readonly<Record<AnimalPriceCapacity261,keyof BodyCapacities>>=Object.freeze({
 Consciousness:'consciousness',Moving:'moving',Manipulation:'manipulation',Talking:'talking',Eating:'eating',Sight:'sight',Hearing:'hearing',
 Breathing:'breathing',BloodFiltration:'bloodFiltration',BloodPumping:'bloodPumping',Metabolism:'digestion',
});
/** CalculateCapacityLevel(forTradePrice:true): body part damage, missing and
 * added parts, pain, and the capacity modifiers of priceImpact hediffs only
 * (the joywire's brain offset among Elsewhere's implants). */
export function tradeBody(record:MedicalRecord):BodyAssessment {
 const input:BodyAssessmentInput={
  damage:record.injuries.map(i=>({part:i.part,loss:i.severity/HP_UNIT})),missing:record.missing.map(m=>m.part),
  ...(record.artificialParts?{artificialParts:artificialPartEfficiencies(record)}:{}),
  pain:medicalPain(record),...(record.wimp362?{painShockThreshold:painShockThreshold362(record)}:{}),
  ...(hasMedicalImplant405(record,'joywire')?{partEfficiencyOffsets:[{part:'brain' as const,offset:-.2}]}:{}),
 };
 return assessBody(input,medicalModel(record));
}
function capacities(normal:BodyAssessment,trade:BodyAssessment):AnimalPriceClinicalCapture261['capacities'] {
 return Object.fromEntries(ANIMAL_PRICE_CAPACITIES_261.map(name=>{const key=CAPACITY_KEYS[name];return [name,{normal:normal.capacities[key],forTradePrice:trade.capacities[key]}];})) as AnimalPriceClinicalCapture261['capacities'];
}
/** PawnQualityPriceOffset: the installed items' BaseMarketValue. */
export function pawnPriceOffset(record:MedicalRecord|undefined):number {
 let sum=0;
 for(const part of record?.artificialParts??[]){
  if(!isProstheticItem273(part.kind))continue;
  const value=pileMarketValue({item:part.kind} as Parameters<typeof pileMarketValue>[0])??0;
  if(value>=1||value<=-1)sum+=value;
 }
 return sum;
}
/** PawnQualityPriceFactor of a person. */
export function humanPriceFactor(pawn:Pawn):number {
 const record=pawn.health;
 let factor=lerp(.19999999,1,record?summaryHealthPercent(record):1);
 const caps=record?capacities(assessMedical(record),tradeBody(record)):capacities(HEALTHY_BODY,HEALTHY_BODY);
 for(const name of ANIMAL_PRICE_CAPACITIES_261){
  const v=caps[name],capable=v.normal>(name==='Moving'?.15:0);
  factor=f(factor*(capable?lerp(.5,1,v.forTradePrice):f(.6)));
 }
 let skills=0;for(const id of BACKGROUND_SKILL_IDS){const record=pawn.skills[id];skills+=record?effectiveSkillLevel(pawn,id,record.level):0;}
 factor=f(factor*f(averageSkillFactor(skills/BACKGROUND_SKILL_IDS.length)));
 factor=f(factor*f(humanLifeStagePriceFactor(pawn.age?pawn.age.biologicalTicks/HUMAN_YEAR_TICKS:30)));
 for(const trait of pawn.traits??[])factor=f(factor+f(TRAIT_PRICE_OFFSETS[trait]??0));
 factor=f(factor+f(pawnBeauty361(pawn)*BEAUTY_PRICE_FACTOR));
 return Math.max(f(MIN_PAWN_PRICE_FACTOR),factor);
}
const finalValue=(value:number):number=>{
 let v=f(value);if(Math.abs(v)>ROUND_TO_FIVE_OVER)v=f(roundTradeSilver(f(v/5))*5);return Math.max(0,v);
};
/** Pawn.MarketValue of a living person. */
export function humanMarketValue(pawn:Pawn):number {
 return finalValue(f(f(HUMAN_BASE_MARKET_VALUE)*humanPriceFactor(pawn))+f(pawnPriceOffset(pawn.health)));
}
/** Pawn.MarketValue of a living animal, wounded or not; undefined only for a
 * species without market-value data. */
export function livingAnimalMarketValue(a:WildAnimal):number|undefined {
 const data=CARAVAN_ANIMAL_VALUE_DATA_261[a.species];if(!data||a.state==='dead'||a.health?.death)return;
 const record=a.health;
 if(!record){const result=animalMarketValue261(a);return result.ok?result.value:undefined;}
 const clinical:AnimalPriceClinicalCapture261={summaryHealth:animalSummaryHealth(a),capacities:capacities(assessMedical(record),tradeBody(record)),hediffPriceOffset:pawnPriceOffset(record),scenarioFactor:1};
 const result=animalMarketValue261(a,clinical);return result.ok?result.value:undefined;
}
