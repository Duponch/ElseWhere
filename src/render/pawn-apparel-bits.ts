/** Whole-number portion of aEquipment.z. The low four bits keep vest and
 * headgear, the higher flags describe the exposed edges of the outfit. */
export const TRIBAL_HEM_FLAG=16;
export const JACKET_FLAG=32;
export const DUSTER_FRONT={bare:64,tshirt:128} as const;
