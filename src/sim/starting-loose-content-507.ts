import type {ItemId} from './items.ts';

export const STARTING_EXTRA_LOOSE_ITEMS_SCHEMA_507=507;

/** Core StuffDefs order after filtering Metallic/Woody, before any faction
 * restrictions. GenerateStartingPossession uses uniform RandomStuffFor. */
export const STARTING_WEAPON_STUFF_507=['silver','gold','steel','plasteel','wood','uranium'] as const;
export type StartingWeaponStuff507=typeof STARTING_WEAPON_STUFF_507[number];
const weaponFamilies={MeleeWeapon_Mace:'mace',MeleeWeapon_Gladius:'gladius',MeleeWeapon_LongSword:'longsword',MeleeWeapon_Knife:'knife',MeleeWeapon_Spear:'spear'} as const;
const eggItems={
 EggChickenFertilized:'chicken-egg-fertilized',EggCobraFertilized:'cobra-egg-fertilized',
 EggIguanaFertilized:'iguana-egg-fertilized',EggTortoiseFertilized:'tortoise-egg-fertilized',
 EggCassowaryFertilized:'cassowary-egg-fertilized',EggEmuFertilized:'emu-egg-fertilized',
 EggOstrichFertilized:'ostrich-egg-fertilized',EggTurkeyFertilized:'turkey-egg-fertilized',
 EggDuckFertilized:'duck-egg-fertilized',EggGooseFertilized:'goose-egg-fertilized',
} as const satisfies Record<string,ItemId>;
const labels={
 EggChickenFertilized:'Œuf de poule fécondé',EggCobraFertilized:'Œuf de cobra fécondé',
 EggIguanaFertilized:'Œuf d’iguane fécondé',EggTortoiseFertilized:'Œuf de tortue fécondé',
 EggCassowaryFertilized:'Œuf de casoar fécondé',EggEmuFertilized:'Œuf d’émeu fécondé',
 EggOstrichFertilized:'Œuf d’autruche fécondé',EggTurkeyFertilized:'Œuf de dinde fécondé',
 EggDuckFertilized:'Œuf de canard fécondé',EggGooseFertilized:'Œuf d’oie fécondé',
 MeleeWeapon_Mace:'Masse',MeleeWeapon_Gladius:'Glaive',MeleeWeapon_LongSword:'Épée longue',
 MeleeWeapon_Knife:'Couteau',MeleeWeapon_Spear:'Lance',
} as const;
/** The chooser advertises a definition. Its actual stuff is drawn later,
 * when the selected group's map is born. */
export const startingExtraPossessionLabel507=(def:string):string|undefined=>Object.hasOwn(labels,def)?labels[def as keyof typeof labels]:undefined;

export function startingPossessionWeaponStuffs507(def:string):readonly StartingWeaponStuff507[]|undefined {
 if(!Object.hasOwn(weaponFamilies,def))return;
 return def==='MeleeWeapon_Knife'?STARTING_WEAPON_STUFF_507.filter(stuff=>stuff!=='wood'):STARTING_WEAPON_STUFF_507;
}
export function startingPossessionExtraItem507(def:string,stuff:unknown):ItemId|undefined {
 if(Object.hasOwn(eggItems,def))return stuff===undefined?eggItems[def as keyof typeof eggItems]:undefined;
 const allowed=startingPossessionWeaponStuffs507(def);
 if(!allowed||!allowed.includes(stuff as StartingWeaponStuff507))return;
 return `${stuff}-${weaponFamilies[def as keyof typeof weaponFamilies]}` as ItemId;
}
export const isExtraStartingPossession507=(def:string):boolean=>Object.hasOwn(eggItems,def)||Object.hasOwn(weaponFamilies,def);
