import {APPAREL,type ApparelItem} from './apparel-definitions.ts';
import {isSmithingApparel267,smithingApparelStuff267} from './smithing-apparel-267.ts';
import {isMetalFlakHelmet503} from './metal-flak-helmet-503.ts';
/** Core BurnableByRecipe, distinct from the physical fire flammability stat.
 * Delivered textiles and fixed flak/recon pieces burn; steel-stuff helmet does not. */
export const BURN_APPAREL_INPUTS:readonly ApparelItem[]=Object.freeze((Object.keys(APPAREL) as ApparelItem[]).filter(item=>!isMetalFlakHelmet503(item)&&(!isSmithingApparel267(item)||smithingApparelStuff267(item)==='wood')));
export const DISPOSAL_RECIPES_403=['burn-weapon','burn-drugs','destroy-weapon','destroy-apparel'] as const;
export type DisposalRecipe403=typeof DISPOSAL_RECIPES_403[number];
export type DisposalRecipe=DisposalRecipe403|'burn-apparel';
export const isDisposalRecipe403=(v:unknown):v is DisposalRecipe403=>v==='burn-weapon'||v==='burn-drugs'||v==='destroy-weapon'||v==='destroy-apparel';
export const isDisposalRecipe=(v:unknown):v is DisposalRecipe=>v==='burn-apparel'||isDisposalRecipe403(v);
export const isSmelterDisposal=(v:unknown):v is 'destroy-weapon'|'destroy-apparel'=>v==='destroy-weapon'||v==='destroy-apparel';
export const disposalAvailable=(recipe:DisposalRecipe,version:number)=>version>=(recipe==='burn-apparel'?251:403);
export const disposalStation=(recipe:DisposalRecipe,kind:unknown)=>isSmelterDisposal(recipe)?kind==='electric-smelter':kind==='campfire'||kind==='electric-crematorium';
/** 60 Core work / ten Core ticks per local tick. Campfire factor .5 is separate. */
export const BURN_APPAREL_WORK_TICKS=6;
