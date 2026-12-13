/** Save format: from this schema an animal's name record (starting-pet-state-256.ts)
 * may carry a bond formed in play, without the starting pet's obedience
 * receipt, and the numerical flag of a Core NameSingle (animal-bonds.ts).
 * Kept apart so the save validators import no bond rule. */
export const ANIMAL_BOND_SCHEMA=606;
export const isAnimalBondSchema=(version:unknown):boolean=>Number(version)>=ANIMAL_BOND_SCHEMA;
