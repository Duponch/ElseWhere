import type {VerseRand} from './verse-rand.ts';
/** Prospective shared quest stream. It is not the missing global Rand state
 * of a Steam save. Legacy content adapters retain their draw distributions. */
export interface QuestGenerationRandom447 {draw():number}
export function questGenerationRandom447(random:VerseRand):QuestGenerationRandom447 {
 return {draw:()=>Math.min(1-Number.EPSILON,random.value)};
}
