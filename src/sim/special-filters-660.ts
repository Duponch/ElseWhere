import {isApparelItem} from './apparel-rules.ts';
import {BURN_APPAREL_INPUTS} from './burn-apparel-content.ts';
import {isWeaponItem} from './equipment-rules.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {smeltCosts433} from './smelt-or-destroy-content-433.ts';
import {isUtilityApparel416} from './utility-apparel-content-416.ts';
import {isColonist} from './affiliation.ts';
import {ANIMAL_SPECIES} from './animal-species.ts';
import {adultAgeTicks,bodySizeAtAge} from './animal-life.ts';
import type {ProductionRecipe} from './production-recipes.ts';
import type {MaterialPile,Pawn} from './types.ts';

/** Core SpecialThingFilterDef: a check on the state of the object, apart from
 * the list of its kinds. A refusal bars every object the filter matches; a
 * colony without any refusal keeps the historical shape of its settings.
 * Fresh, rotten, quality and hit points have their own older fields, and the
 * two biocoding filters of a bill theirs (497). */
export const SPECIAL_FILTERS_SCHEMA_660=660;
export const SPECIAL_FILTERS_660=['corpse-colonist','corpse-stranger','corpse-large','unfinished',
 'apparel-smeltable','apparel-non-smeltable','apparel-burnable','apparel-non-burnable','apparel-clean','apparel-tainted',
 'weapon-smeltable','weapon-non-smeltable','weapon-burnable','weapon-non-burnable','weapon-biocoded','weapon-non-biocoded'] as const;
export type SpecialFilter660=typeof SPECIAL_FILTERS_660[number];
export type SpecialRefusals660=Partial<Record<SpecialFilter660,true>>;
export const SPECIAL_FILTER_LABELS_660:Readonly<Record<SpecialFilter660,{label:string;hint:string}>>=Object.freeze({
 'corpse-colonist':{label:'Cadavres de colons',hint:'Les corps des membres de votre colonie.'},
 'corpse-stranger':{label:'Cadavres d’étrangers',hint:'Les corps des personnes qui n’étaient pas de votre colonie.'},
 'corpse-large':{label:'Gros cadavres',hint:'Les corps des créatures de grande taille, qui n’entrent pas sur une étagère.'},
 unfinished:{label:'Ouvrages inachevés',hint:'Les objets commencés à un poste de travail et laissés en plan.'},
 'apparel-smeltable':{label:'Vêtements à fondre',hint:'Les vêtements et armures dont une fonderie électrique tire du métal.'},
 'apparel-non-smeltable':{label:'Vêtements impossibles à fondre',hint:'Les vêtements dont une fonderie ne tire rien.'},
 'apparel-burnable':{label:'Vêtements à brûler',hint:'Les vêtements qu’un feu de camp ou un crématorium peut brûler.'},
 'apparel-non-burnable':{label:'Vêtements impossibles à brûler',hint:'Les vêtements en métal, qui ne brûlent pas.'},
 'apparel-clean':{label:'Vêtements propres',hint:'Les vêtements que personne ne portait en mourant.'},
 'apparel-tainted':{label:'Vêtements de mort',hint:'Les vêtements qu’une personne portait en mourant.'},
 'weapon-smeltable':{label:'Armes à fondre',hint:'Les armes dont une fonderie électrique tire du métal.'},
 'weapon-non-smeltable':{label:'Armes impossibles à fondre',hint:'Les armes dont une fonderie ne tire rien.'},
 'weapon-burnable':{label:'Armes à brûler',hint:'Les armes de bois, qu’un feu de camp peut brûler.'},
 'weapon-non-burnable':{label:'Armes impossibles à brûler',hint:'Les armes qui ne brûlent pas.'},
 'weapon-biocoded':{label:'Armes à verrou biométrique',hint:'Les armes que seul leur propriétaire peut employer.'},
 'weapon-non-biocoded':{label:'Armes sans verrou biométrique',hint:'Les armes que tout le monde peut employer.'},
});
export const isSpecialFilter660=(value:unknown):value is SpecialFilter660=>typeof value==='string'&&(SPECIAL_FILTERS_660 as readonly string[]).includes(value);

/** Thing.Smeltable: the def and its stuff. An item id carries both here. */
export const smeltable660=(item:ItemId):boolean=>smeltCosts433(item)!==undefined;
let burnableApparel:ReadonlySet<string>|undefined;
/** Thing.BurnableByRecipe. Bows, pila and the wooden stuff of a melee weapon;
 * the psychic lances are the one apparel def that says no whatever its stuff. */
export function burnable660(item:ItemId):boolean {
 if(isApparelItem(item))return item!=='psychic-shock-lance'&&item!=='psychic-insanity-lance'&&(burnableApparel??=new Set<string>(BURN_APPAREL_INPUTS)).has(item);
 return isWeaponItem(item)&&(item==='short-bow'||item==='recurve-bow'||item==='greatbow'||item==='pila'||item.startsWith('wood-'));
}
/** ThingFilterUI hides a filter that no allowed kind can ever match
 * (SpecialThingFilterWorker.CanEverMatch); a refusal still needs its kind. */
export function specialFilterCanMatch660(filter:SpecialFilter660,item:ItemId):boolean {
 const kind=ITEM_DEFINITIONS[item].kind;
 switch(filter){
  case 'corpse-colonist':case 'corpse-stranger':return item==='human-corpse';
  case 'corpse-large':return kind==='mech-corpse'||kind==='corpse'&&(item==='human-corpse'||Object.values(ANIMAL_SPECIES).some(s=>s.corpseItem===item&&s.bodySize>=.75));
  case 'unfinished':return kind==='unfinished';
  case 'apparel-smeltable':return isApparelItem(item)&&smeltable660(item);
  case 'apparel-non-smeltable':return isApparelItem(item)&&!smeltable660(item);
  case 'apparel-burnable':return isApparelItem(item)&&burnable660(item);
  case 'apparel-non-burnable':return isApparelItem(item)&&!burnable660(item);
  // DeadmansApparel.CanEverMatch: apparel.careIfWornByCorpse, off for utility belts, packs and targeters.
  case 'apparel-clean':case 'apparel-tainted':return isApparelItem(item)&&!isUtilityApparel416(item)&&item!=='shield-belt';
  case 'weapon-smeltable':return isWeaponItem(item)&&smeltable660(item);
  case 'weapon-non-smeltable':return isWeaponItem(item)&&!smeltable660(item);
  case 'weapon-burnable':return isWeaponItem(item)&&burnable660(item);
  case 'weapon-non-burnable':return isWeaponItem(item)&&!burnable660(item);
  case 'weapon-biocoded':case 'weapon-non-biocoded':return isWeaponItem(item);
 }
}
/** Pawn.BodySize of a retained corpse; an adult human is 1, a mechanoid never less. */
function largeCorpse660(pile:MaterialPile):boolean {
 if(pile.corpse&&!pile.humanCorpse)return bodySizeAtAge(pile.corpse.species,pile.corpse.ageTicks??adultAgeTicks(pile.corpse.species),pile.corpse.growthTracker?.value)>=.75;
 return true;
}
/** SpecialThingFilterWorker.Matches on the actual object. Without the people of
 * the map a human corpse cannot be told apart, so neither filter bars it. */
export function specialFilterMatches660(filter:SpecialFilter660,pile:MaterialPile,people?:readonly Pawn[]):boolean {
 const kind=ITEM_DEFINITIONS[pile.item].kind;
 switch(filter){
  case 'corpse-colonist':case 'corpse-stranger':{
   if(pile.item!=='human-corpse'||!pile.humanCorpse)return false;
   const id=pile.humanCorpse.pawnId,person=people?.find(p=>p.id===id);
   return !!person&&isColonist(person)===(filter==='corpse-colonist');
  }
  case 'corpse-large':return (kind==='corpse'||kind==='mech-corpse')&&largeCorpse660(pile);
  case 'apparel-clean':return isApparelItem(pile.item)&&pile.apparel?.corpseWear284!==true;
  case 'apparel-tainted':return isApparelItem(pile.item)&&pile.apparel?.corpseWear284===true;
  case 'weapon-biocoded':return isWeaponItem(pile.item)&&pile.weapon?.biocode495!==undefined;
  case 'weapon-non-biocoded':return isWeaponItem(pile.item)&&pile.weapon?.biocode495===undefined;
  default:return specialFilterCanMatch660(filter,pile.item);
 }
}
export function specialFiltersAccept660(refused:SpecialRefusals660|undefined,pile:MaterialPile,people?:readonly Pawn[]):boolean {
 if(!refused)return true;
 for(const filter in refused)if(specialFilterMatches660(filter as SpecialFilter660,pile,people))return false;
 return true;
}
/** The same question for a kind alone: whether some object of it could pass.
 * SpecialThingFilterWorker.AlwaysMatches, or both halves of a pair unticked. */
export function specialFiltersAdmitItem660(refused:SpecialRefusals660|undefined,item:ItemId):boolean {
 if(!refused)return true;
 if(isApparelItem(item)&&refused['apparel-clean']&&(refused['apparel-tainted']||!specialFilterCanMatch660('apparel-tainted',item))
  ||isWeaponItem(item)&&refused['weapon-biocoded']&&refused['weapon-non-biocoded']
  ||item==='human-corpse'&&(refused['corpse-colonist']&&refused['corpse-stranger']||refused['corpse-large']))return false;
 for(const filter in refused)switch(filter as SpecialFilter660){
  case 'corpse-large':if(ITEM_DEFINITIONS[item].kind==='mech-corpse')return false;break;
  case 'corpse-colonist':case 'corpse-stranger':case 'apparel-clean':case 'apparel-tainted':case 'weapon-biocoded':case 'weapon-non-biocoded':break;
  default:if(specialFilterCanMatch660(filter as SpecialFilter660,item))return false;
 }
 return true;
}
/** What the object's state adds to its item for these filters: the caches of
 * the haulers group piles by this key. */
export function specialFilterKey660(pile:MaterialPile,people?:readonly Pawn[]):string {
 if(pile.apparel)return pile.apparel.corpseWear284===true?'t':'';
 if(pile.weapon)return pile.weapon.biocode495===undefined?'':'b';
 if(pile.item==='human-corpse')return specialFilterMatches660('corpse-colonist',pile,people)?'c':'s';
 return pile.corpse?largeCorpse660(pile)?'l':'':'';
}
/** A present record always bars something: an empty one is not a second
 * spelling of « nothing refused ». */
export function validSpecialRefusals660(value:unknown,version:number):value is SpecialRefusals660 {
 if(version<SPECIAL_FILTERS_SCHEMA_660||!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype)return false;
 const keys=Reflect.ownKeys(value);
 return keys.length>0&&keys.every(key=>isSpecialFilter660(key)&&(value as Record<string,unknown>)[key]===true);
}
/** One tick of the box, or a whole category. Returns undefined when nothing stays refused. */
export function withSpecialFilters660(refused:SpecialRefusals660|undefined,filters:readonly SpecialFilter660[],allow:boolean):SpecialRefusals660|undefined {
 const next:SpecialRefusals660={};
 for(const filter of SPECIAL_FILTERS_660)if(filters.includes(filter)?!allow:refused?.[filter]===true)next[filter]=true;
 return Object.keys(next).length?next:undefined;
}

/** The filters a bill shows (RecipeDef.forceHiddenSpecialFilters, the fixed
 * filter's own refusals and CanEverMatch taken away). Cremation keeps its older
 * record for colonists, strangers and rot; weapons theirs for the biocode. */
export function billSpecialFilters660(recipe:ProductionRecipe):readonly SpecialFilter660[] {
 switch(recipe){
  case 'butcher-creature':return ['corpse-colonist','corpse-stranger','corpse-large'];
  case 'cremate-corpse':return ['corpse-large'];
  case 'smelt-apparel':case 'burn-apparel':return ['apparel-clean','apparel-tainted'];
  case 'destroy-apparel':return SPECIAL_FILTERS_660.filter(f=>f.startsWith('apparel-'));
  case 'destroy-weapon':return ['weapon-smeltable','weapon-non-smeltable','weapon-burnable','weapon-non-burnable'];
  case 'smelt-or-destroy':return SPECIAL_FILTERS_660.filter(f=>f.startsWith('apparel-')||f.startsWith('weapon-')&&!f.endsWith('biocoded'));
  default:return [];
 }
}
/** A refusal that the recipe does not show would silently empty its sources. */
export function validBillSpecialRefusals660(value:unknown,recipe:ProductionRecipe,version:number):boolean {
 return validSpecialRefusals660(value,version)&&Object.keys(value).every(f=>billSpecialFilters660(recipe).includes(f as SpecialFilter660));
}
