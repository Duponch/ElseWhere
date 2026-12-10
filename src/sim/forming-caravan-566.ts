import {localWorldGroups} from './world-map-context.ts';
import type {World} from './types.ts';

/** Schema 566 (PawnUtility.CanCasuallyInteractNow, IsFormingCaravan): an
 * animal on a caravan preparation line is part of a forming caravan, so no
 * colonist shears, milks, trains or tames it until the caravan leaves or the
 * formation is cancelled. Read once per pass from the existing group lines. */
export const FORMING_CARAVAN_SCHEMA_566=566;
export function formingCaravanAnimalIds566(w:World):ReadonlySet<number>|undefined {
  if(w.schemaVersion<FORMING_CARAVAN_SCHEMA_566)return;
  let ids:Set<number>|undefined;
  const add=(g:unknown)=>{if(!g||typeof g!=='object'||!('manifest'in g))return;const lines=(g as {animalPreparation?:{lines:readonly {animalId:number}[]}}).animalPreparation?.lines;if(lines)for(const l of lines)(ids??=new Set()).add(l.animalId);};
  for(const row of localWorldGroups(w))add(row.state);add(w.group);
  return ids;
}
