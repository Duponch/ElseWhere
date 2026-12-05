import {applyCoreBackstoryBody370,backstoryFiltersFor370} from './core-backstory-draw-370.ts';
import {BACKGROUND_ADULT_MIN_TICKS} from './colonist-backgrounds.ts';
import {drawStartingHumanAge446} from './starting-candidate-age-446.ts';
import {drawStartingShuffledBackground447,drawStartingTraits447} from './starting-bio-traits-447.ts';
import {drawStartingSolidBio487} from './starting-solid-bio-487.ts';
import {drawStartingHumanName490} from './starting-solid-name-490.ts';
import {drawStartingShuffledName,startingNameLabel,type StartingNameContext} from './starting-name-bank.ts';
import {drawStartingSkinColor447} from './starting-skin-color-447.ts';
import {drawStartingHairColor447} from './starting-hair-color-447.ts';
import {drawStartingStyles448} from './starting-styles-448.ts';
import {coreSkillRecords372} from './skill-generation-372.ts';
import {startingPawn} from './starting-pawns.ts';
import {createPawnAppearance} from './pawn-appearance.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import {DRIFTER_BOOK_AUTHOR_SCHEMA_518,generateDrifterAuthor518} from './drifter-author-518.ts';
import type {BookAuthorContext518} from './book-author-context-518.ts';

/** Book.GenerateBook calls TaleData_Pawn.GenerateRandom(true), whose kind is
 * Drifter and whose default faction is Pirate. The book's owner is not its
 * forced author. These facts are independent of player scenario. */
export const CORE_BOOK_AUTHOR_FACTS_513=Object.freeze({kind:'Drifter',faction:'Pirate',cryptosleepCommonality:.05,
 chemicalAddictionChance:.12,techHediffsChance:.15,apparelMoney:[90,280] as const,weaponMoney:[60,200] as const});

// Original lexical fallback, used only without an installed name bank.
const FIRST=['Ada','Noé','Mina','Iris','Sacha','Léonie','Tao','Émile','Alma','Nils','Salomé','Basile','Rose','Marin','Lou','Camille'] as const;
const LAST=['Aubier','Rivage','Deschamps','Clairbois','Vallon','Laforge','Dupré','Roche'] as const;
export interface GeneratedBookAuthor513 {name:string;years:number;childhood:string;adulthood?:string}

/** Reuses the native human age, solid/shuffled biography, name, trait, body,
 * colour, skills and style producers. The caller owns Book's private Rand
 * block. No author is inserted into the colony or made into its owner.
 *
 * The body below preserves the historical 513–517 producer. From 518 the
 * separate Drifter producer owns clinical state, gear and actual context.
 * Historical adaptation: this is not the complete NPC PawnGenerator.
 * Reuse/relations, the Drifter clinical/gear producers and their Thing-ID
 * allocations are not represented. Thus subsequent subject RESULTS are not
 * asserted identical to Core, even though their draw rules are exact. */
export function drawBookAuthor513(identity:number,random:WorldGenerationRandom,nameContext?:StartingNameContext,version=513,context?:BookAuthorContext518):GeneratedBookAuthor513 {
 if(version>=DRIFTER_BOOK_AUTHOR_SCHEMA_518)return generateDrifterAuthor518(identity,random,nameContext,context,version).credit;
 random.float(.9,1);random.float(.9,1); // Rest constructor and AddNeed.
 const sex=random.value()<.5?'male':'female';
 const age=drawStartingHumanAge446(random,'crashlanded',5500,CORE_BOOK_AUTHOR_FACTS_513.cryptosleepCommonality);
 random.integer(20,41);const rest=random.float(.9,1)*100;
 const filters=backstoryFiltersFor370('Drifter','Pirate');
 const solid=nameContext?drawStartingSolidBio487(random,'crashlanded',sex,nameContext,undefined,filters):undefined;
 // The absent installed solid biography catalogue remains an adapted branch;
 // the real 25% attempt still precedes shuffled biography generation.
 if(!nameContext?.bank.solidBios487?.length)random.value();
 const background=solid?{childhood:solid.childhood,...age.biologicalTicks>=BACKGROUND_ADULT_MIN_TICKS?{adulthood:solid.adulthood}:{}}:
  drawStartingShuffledBackground447(random,age.biologicalTicks,filters);
 const drawn=!solid&&nameContext?.bank.solidNames490&&nameContext.nameState490?drawStartingHumanName490(random,sex,nameContext):undefined;
 const triple=solid?.name??drawn?.name??(nameContext?drawStartingShuffledName(random,sex,nameContext):undefined);
 const name=triple?startingNameLabel(triple):`${FIRST[random.integer(0,FIRST.length)]} ${LAST[random.integer(0,LAST.length)]}`;
 const years=Math.floor(age.biologicalTicks/360000),pawn=startingPawn(identity,name,0,0,0,50,identity);
 pawn.age=age;pawn.background=background;pawn.rest=rest;delete pawn.health;
 pawn.appearance=createPawnAppearance(identity,identity,name,sex);
 const traits=drawStartingTraits447(random,sex,years,background);if(traits.length)pawn.traits=traits;
 if(background.adulthood)applyCoreBackstoryBody370(pawn);
 else pawn.appearance.bodyType=random.value()<.5?'Thin':sex==='female'?'Female':'Male';
 pawn.appearance.skinColor=drawStartingSkinColor447(random);
 pawn.appearance.hairColor=drawStartingHairColor447(random,pawn.appearance.skinColor,years);
 pawn.skills=coreSkillRecords372({draw:()=>random.value(),integer:(min,max)=>random.integer(min,max),ageYears:years,background,traits,kind:'Drifter'},-1);
 Object.assign(pawn.appearance,drawStartingStyles448(random,sex,false));
 return {name,years,childhood:background.childhood,...background.adulthood?{adulthood:background.adulthood}:{}};
}
