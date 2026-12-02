import {rawFoodThought,type ItemId} from './items.ts';
import type {Memory,Pawn} from './types.ts';
import type {MoodPoolMemoryKind350} from './mood-pool-memories-350.ts';

export type FoodEater=Pick<Pawn,'traits'>;
export type FoodTasteThought=Extract<Memory['kind'],'ate-raw-food'|'ate-fine-meal'|'ate-lavish-meal'|'ate-kibble'>;
export const FOOD_TASTE_MOOD:Readonly<Record<FoodTasteThought,number>>=Object.freeze({
 'ate-raw-food':-7,'ate-fine-meal':5,'ate-lavish-meal':12,'ate-kibble':-12,
});

/** FoodUtility.ThoughtsFromIngesting: taste is absent for an Ascetic.
 * Cannibal's ingestion overrides also exclude AteRawFood for human meat.
 * Missing-table and paste's default ate-event thought are not tasteThoughts. */
export function foodTasteThought(food:ItemId|undefined,eater?:FoodEater,raw=food!==undefined&&rawFoodThought(food)):FoodTasteThought|undefined {
 if(eater?.traits?.includes('ascetic'))return;
 if(raw)return food==='human-meat'&&eater?.traits?.includes('cannibal')?undefined:'ate-raw-food';
 if(food==='fine-meal'||food==='vegetarian-fine-meal'||food==='carnivore-fine-meal')return 'ate-fine-meal';
 if(food==='lavish-meal'||food==='vegetarian-lavish-meal'||food==='carnivore-lavish-meal')return 'ate-lavish-meal';
 if(food==='kibble')return 'ate-kibble';
}

/** The supported HumanMeat ingredient fact is shared by the completed
 * ingestion and its read-only prediction. It is not inferred from a label. */
export function humanMeatIngestionThought(food:ItemId|undefined,humanIngredient:boolean|undefined,eater?:FoodEater):MoodPoolMemoryKind350|undefined {
 if(food!=='human-meat'&&!humanIngredient)return;
 return food==='human-meat'
  ?eater?.traits?.includes('cannibal')?'ate-human-raw-cannibal':'ate-human-raw'
  :eater?.traits?.includes('cannibal')?'ate-human-cooked-cannibal':'ate-human-cooked';
}

/** FoodUtility.FoodOptimalityEffectFromMoodCurve. The common +300 cancels
 * between candidates; each predicted thought is evaluated independently. */
export function foodMoodOptimality(mood:number):number {
 if(mood<=-100)return -600;
 if(mood<-10)return -600+(mood+100)*500/90;
 if(mood<-5)return -100+(mood+10)*6;
 if(mood<-1)return -70+(mood+5)*5;
 if(mood<0)return mood*50;
 return Math.min(mood,100)*8;
}
