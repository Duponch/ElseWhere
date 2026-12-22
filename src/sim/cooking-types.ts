import { ANIMAL_MEAT_ITEMS } from './biome-items.ts';
import type { ProductionIngredient, ProductionRecipe } from './production-recipes.ts';
import type { Cell } from './types.ts';
import type { WeaponQuality } from './equipment-rules.ts';

export interface SmeltFilter {
  hpMin:number;hpMax:number;
  qualityMin:WeaponQuality;qualityMax:WeaponQuality;
}
export interface CremationFilter {
  colonists:boolean;strangers:boolean;
  fresh:boolean;rotting:boolean;desiccated:boolean;
}
/** V278: filters finished apparel counted toward a reserve, never ingredients
 * or the quality roll. Absence preserves the historical bill counter. */
export interface ApparelCountFilter278 {
  hpMin:number;hpMax:number;
  qualityMin:WeaponQuality;qualityMax:WeaponQuality;
  includeEquipped:boolean;
  /** Schema 374: Core Bill_Production.includeTainted. Absent on an older
   * filter (its historical count includes the apparel of the dead); a filter
   * made from 374 holds it, false by default as in Core. */
  includeTainted374?:boolean;
}

export type RawIngredient = 'raw-fungus' | 'rice' | 'berries' | 'agave-fruit' | typeof ANIMAL_MEAT_ITEMS[number] | 'potato' | 'corn';
export interface CookingBill {
  id:number;
  recipe:ProductionRecipe;
  mode:'times'|'until'|'forever';
  target:number;
  suspended:boolean;
  filters:Partial<Record<ProductionIngredient,boolean>>;
  radius:number;
  destination:'stockpile'|'drop';
  /** Shared HP/quality filter for whole weapons and apparel destruction. */
  smeltFilter?:SmeltFilter;
  biocodeFilter497?:import('./bill-weapon-biocode-497.ts').BillWeaponBiocode497;
  cremationFilter?:CremationFilter;
  /** Schema 660: special filters of the ingredients this bill unticked. */
  refused660?:import('./special-filters-660.ts').SpecialRefusals660;
  apparelCount?:ApparelCountFilter278;
  worker?:import('./bill-worker-state-283.ts').BillWorkerPolicy283;
  reservePause?:import('./bill-pause-state-289.ts').BillReservePause289;
  /** Schema 656: the one storage that receives the products (destination
   * 'stockpile' only), and the one storage a target count reads. */
  store656?:import('./bill-stores-656.ts').BillStoreRef656;
  count656?:import('./bill-stores-656.ts').BillStoreRef656;
}
// Admission has its own command: changing it must not cancel engaged work.
export type BillSettings=Omit<CookingBill,'id'|'recipe'|'worker'|'reservePause'>;
export interface CookingIngredient {
  pileId:number;
  item:ProductionIngredient;
  quantity:number;
  stage:'source'|'held'|'placed';
  cell:Cell;
}
/** Historical serialized envelope shared by meal and material production. */
export interface CookingTask {
  recipe?:'smelt-or-destroy'|'make-patchleather'|'make-shield-belt'|'make-firefoam-pack'|'make-smokepop-belt'|import('./core-drugs-395.ts').DrugRecipe395|'cloth-mask'|'war-veil'|'robe'|'cowboy-hat'|'bowler-hat'|'hood'|'tribal-headdress'|'make-penoxycyline'|'make-penoxycyline-bulk'|'tshirt'|'jacket'|'make-short-bow'|'make-recurve-bow'|'make-greatbow'|'make-pila'|'make-pump-shotgun'|'make-autopistol'|'make-machine-pistol'|'make-chain-shotgun'|'make-heavy-smg'|'make-lmg'|'make-assault-rifle'|'make-sniper-rifle'|import('./ordnance-402.ts').OrdnanceRecipe402|import('./firearms-401.ts').FirearmRecipe401|import('./shell-production-401.ts').ShellRecipe401|import('./prosthetic-content-273.ts').ProstheticRecipe273|'make-spear'|'make-longsword'|'make-mace'|import('./neolithic-weapons-403.ts').NeolithicWeaponRecipe403|'make-war-mask'|'make-breach-axe'|'make-plasteel-knife'|'make-plate-armor'|'make-simple-helmet'|'smelt-apparel'|'brew-wort'|'smelt-slag'|import('./burn-apparel-content.ts').DisposalRecipe|'make-pemmican'|'make-kibble'|'cremate-corpse'|'smelt-weapon'|'chemfuel-from-wood'|'chemfuel-from-organics'|'make-medicine'|'make-medicine-bulk'|'smash-mechanoid'|'shred-mechanoid'|'cook-survival-meal'|'cook-survival-meal-bulk'|'make-pemmican-bulk'|'small-sculpture'|'large-sculpture'|'grand-sculpture'|'make-revolver'|'make-bolt-action-rifle'|'make-emp-launcher'|'make-flak-vest'|'make-flak-pants'|'make-flak-jacket'|'make-flak-helmet'|'make-recon-helmet'|'make-marine-armor'|'make-marine-helmet'|'make-recon-armor'|'make-component'|'make-advanced-component'|'stone-blocks'|'tribalwear'|'shirt'|'pants'|'duster'|'parka'|'tuque'|'butcher-creature'|'fine-meal'|'cook-fine-meal-bulk'|'vegetarian-fine-meal'|'cook-vegetarian-fine-meal-bulk'|'carnivore-fine-meal'|'cook-carnivore-fine-meal-bulk'|'lavish-meal'|'cook-lavish-meal-bulk'|'vegetarian-lavish-meal'|'cook-vegetarian-lavish-meal-bulk'|'cook-carnivore-lavish-meal'|'cook-carnivore-lavish-meal-bulk'|'cook-simple-meal-bulk';
  stationId:number;
  billId:number;
  spot:Cell;
  actionCell:Cell;
  /** The source reached with a compatible ingredient already in hand. */
  pickupWithCargo449?:number;
  phase:'gather'|'work'|'output'|'interrupted';
  ingredients:CookingIngredient[];
  /** V36: integer neutral work units (10 000 per local work tick). */
  progress:number;
  /** V79: actual local work ticks; V206 medicine learns Intellectual at completion. */
  workTicks?:number;
  productId:number|null;
  storageId:number|null;
  storageQuantity?:number;
}
