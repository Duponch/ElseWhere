/** Whole-number portion of aEquipment.z. The low four bits keep vest and
 * headgear, the higher flags describe the exposed edges of the outfit. */
export const TRIBAL_HEM_FLAG=16;
export const JACKET_FLAG=32;
export const DUSTER_FRONT={bare:64,tshirt:128} as const;
/** aEquipment.y leaves three exact fractional bits beside the outfit. */
export const WORN_UTILITY_DYE_417=-45;
export const WORN_UTILITY_SCALE_417=8;
export const WORN_UTILITY_CODES_417={'firefoam-pack':1,'smokepop-belt':2,'orbital-power-beam-targeter':3,'orbital-bombardment-targeter':3,'tornado-generator':3,'psychic-shock-lance':3,'psychic-insanity-lance':4} as const;
