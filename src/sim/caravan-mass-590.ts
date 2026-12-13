import {SCHEMA_590} from './schema-590.ts';

/** Schema 590 (Core 1.6.4871, CollectionsMassCalculator, MassUtility,
 * Dialog_FormCaravan, JobDriver_PrepareCaravan_GatherItems, Caravan):
 * - a caravan's mass and capacity are sums over all its pawns: MassUsage adds
 *   every pawn's gear and inventory, MassCapacity every carrier's
 *   35 kg × BodySize; nothing checks one carrier against its own capacity;
 * - the form dialog refuses only a total usage above the total capacity
 *   (TooBigCaravanMassUsage); a reformed caravan may leave over capacity and is
 *   then immobilized (ImmobilizedByMass), as a travelling caravan already is;
 * - each hauled stack goes whole to one carrier (FindCarrier): the pack animal
 *   that is not over-encumbered with the best score, else the hauler itself if
 *   it is not over-encumbered, else the hauler anyway. A carrier may end above
 *   its own capacity; an object heavier than 35 kg is carried like any other.
 * Adaptations: Core's score also subtracts the distance to the hauler
 * (1 − encumbrance − distance/10 × 0.2); Elsewhere plans the whole loading at
 * the order, so the distance is left out and ties go to the lowest id. The
 * hauler of a line is the least busy member that reaches the stack, members
 * that are not over-encumbered first (Core's free members collect stacks into
 * their own inventory until over-encumbered, PrepareCaravanGatherState.Haul). */
export const caravanPooledMass590=(version:unknown):boolean=>Number(version)>=SCHEMA_590;
export const CARAVAN_TOO_HEAVY_590='La caravane est trop chargée : retirez des biens ou ajoutez des porteurs.';

export interface CarrierMass590 {readonly pawnId:number;readonly grams:number;readonly capacityGrams:number}
/** MassUtility.IsOverEncumbered: the unbounded encumbrance exceeds 1. */
export const overEncumbered590=(c:CarrierMass590):boolean=>c.grams>c.capacityGrams;
/** MassUtility.EncumbrancePercent, clamped to [0, 1]. */
export const encumbrance590=(c:CarrierMass590):number=>c.capacityGrams<=0?1:Math.min(1,Math.max(0,c.grams/c.capacityGrams));
/** Dialog_FormCaravan.CheckForErrors: MassUsage > MassCapacity. */
export const caravanTooHeavy590=(m:{grams:number;capacityGrams:number}):boolean=>m.grams>m.capacityGrams;

/** FindBestCarrier(onlyAnimals: true): an animal that can carry (pack animal)
 * and is not over-encumbered, the least encumbered first. */
export function bestAnimalCarrier590<T extends CarrierMass590>(animals:readonly T[]):T|undefined {
 let best:T|undefined,score=-Infinity;
 for(const c of [...animals].sort((a,b)=>a.pawnId-b.pawnId)){
  if(c.capacityGrams<=0||overEncumbered590(c))continue;
  const s=1-encumbrance590(c);if(best===undefined||s>score){best=c;score=s;}
 }
 return best;
}
/** The hauler of a line: members that are not over-encumbered first, then the
 * least busy, then the lowest id. */
export function haulerOrder590<T extends {id:number}>(members:readonly T[],mass:(id:number)=>CarrierMass590|undefined,busy:(id:number)=>number):T[] {
 const over=(p:T)=>{const c=mass(p.id);return c&&overEncumbered590(c)?1:0;};
 return [...members].sort((a,b)=>over(a)-over(b)||busy(a.id)-busy(b.id)||a.id-b.id);
}
