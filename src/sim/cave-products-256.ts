import {isNewMetalFlakHelmet503,METAL_FLAK_HELMET_SCHEMA_503} from './metal-flak-helmet-503.ts';
import {isMechCorpseItem612} from './mech-defenders-612.ts';
import {isNewMetalKnife502} from './metal-knife-content-502.ts';
import {isFarmAnimalItem454} from './farm-animals-454.ts';
import {isAlphabeaverItem423} from './alphabeaver-423.ts';
import {isOrbitalTargeter421} from './utility-apparel-content-416.ts';
import {isAnimalItem256,isAnimalItem382} from './animal-items-v256.ts';
import {isCoreStartingApparel256} from './starting-gear-256.ts';
import {isHumanLeather422,isPatchleather403,isFutureSpecialTextileItem383} from './special-textiles-383.ts';
export const CAVE_ITEM_DEFINITIONS_256={'raw-fungus':Object.freeze({label:'Champignons crus',kind:'food',stackLimit:75,nutrition:5,maxIngest:75,color:0xaf9a84})} as const;
export const isCaveProduct256=(item:unknown):item is 'raw-fungus'=>item==='raw-fungus';
/** Admission fence only, never an animal/diet classification. Prospective
 * mined jade and necessary initial supplies share it so RAW/full/delta/items/
 * loss ledgers keep one boundary. Never use this fence as a food classifier. */
export const isFutureEcologyItem256=(item:unknown):boolean=>item==='jade'||isCoreStartingApparel256(item)||isCaveProduct256(item)||isAnimalItem256(item);
/** Original 256 checks also refuse the new species' own products, including
 * special harvests, before 382 (including detached loss ledgers and deltas). */
export const BIRD_ITEMS_403=['chicken-meat','chicken-corpse','goose-corpse','chicken-egg-fertilized','chicken-egg-unfertilized','goose-egg-fertilized','goose-egg-unfertilized'] as const;
const birdItems403=new Set<unknown>(BIRD_ITEMS_403);
export const isHumanButcheryItem422=(item:unknown):boolean=>item==='human-meat'||isHumanLeather422(item);
export const unavailableEcologyItem=(item:unknown,version:number):boolean=>version<METAL_FLAK_HELMET_SCHEMA_503&&isNewMetalFlakHelmet503(item)||version<502&&isNewMetalKnife502(item)||version<454&&isFarmAnimalItem454(item)||version<428&&item==='centipede-burner-corpse'||version<612&&isMechCorpseItem612(item)||version<423&&isAlphabeaverItem423(item)||version<422&&isHumanButcheryItem422(item)||version<421&&isOrbitalTargeter421(item)||version<420&&(item==='flak-jacket'||item==='unfinished-flak-jacket')||version<412&&item==='elephant-tusk'||version<403&&(birdItems403.has(item)||isPatchleather403(item))||version<383&&isFutureSpecialTextileItem383(item)||version<382&&(item==='ambrosia'||item==='dye'||isAnimalItem382(item)||version<256&&isFutureEcologyItem256(item));
export const CAVE_PRODUCT_FACTS_256={massGrams:30,hitPoints:60,flammability:1,deterioration:6,rotDays:30,marketValue:1.1,nutrition:.05,foodPoisonHuman:.02,foodType:'Fungus',rawBad:true} as const;
