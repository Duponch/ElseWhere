import type {VerseRand} from './verse-rand.ts';
/** Prospective shared quest stream. It is not the missing global Rand state
 * of a Steam save. Integer parameters use the same stream as float draws. */
export interface QuestGenerationRandom447 {draw():number;float(min:number,max:number):number;integer(min:number,maxExclusive:number):number;integerInclusive(min:number,max:number):number}
export function questGenerationRandom447(random:VerseRand):QuestGenerationRandom447 {
 return {draw:()=>Math.min(1-Number.EPSILON,random.value),float:(min,max)=>random.rangeFloat(min,max),integer:(min,max)=>random.range(min,max),integerInclusive:(min,max)=>random.rangeInclusive(min,max)};
}
