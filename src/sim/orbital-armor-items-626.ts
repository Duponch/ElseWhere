import {isSmithingApparel267} from './smithing-apparel-267.ts';
import type {ItemId} from './items.ts';

/** Schema 626: the fixed-material defs of Core's `Armor` trade tag that this
 * game represents (flak, marine and recon armour and helmets, the war mask and
 * the two armour belts). Smithed plate armour and simple helmets carry the tag
 * too. Kept free of heavy imports: the apparel save validator reads it. */
export const ORBITAL_ARMOR_ITEMS_626:ReadonlySet<ItemId>=Object.freeze(new Set<ItemId>([
  'flak-vest','flak-pants','flak-jacket','marine-armor','recon-armor','wood-war-mask','flak-helmet','marine-helmet','recon-helmet','smokepop-belt','shield-belt',
])) as ReadonlySet<ItemId>;
export const isOrbitalArmorItem626=(item:unknown):boolean=>typeof item==='string'&&(ORBITAL_ARMOR_ITEMS_626.has(item as ItemId)||isSmithingApparel267(item));
