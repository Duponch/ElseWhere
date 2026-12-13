import {SCHEMA_589} from './schema-589.ts';
import type {World} from './types.ts';
import type {PreparingGroup} from './group-capture.ts';

/** Schema 589 (LordJob_FormAndSendCaravan, CollectAnimals then Leave): once the
 * items are loaded, the led animals are walked to the exit spot, where the
 * caravan waits for them; it leaves when each of them stands within 10 cells
 * of the spot (GatherAnimalsAndSlavesForCaravanUtility.CheckArrived). Before
 * 589 each animal followed its handler at 1.5 cells, re-routing at every step
 * of the handler, and the handler turned back for an animal left 8 cells
 * behind: a caravan leading several animals each never reached its exit. */
export const CARAVAN_ANIMALS_EXIT_SCHEMA_589=SCHEMA_589;
/** CheckArrived: Position.InHorDistOf(exitSpot, 10). */
export const CARAVAN_ANIMAL_ARRIVAL_RADIUS_589=10;
/** The led animals stand in the few cells around their handler's exit cell. */
export const CARAVAN_ANIMAL_EXIT_SPREAD_589=2;
export const caravanAnimalsExit589=(w:World,g:PreparingGroup):boolean=>
  Number(w.schemaVersion)>=CARAVAN_ANIMALS_EXIT_SCHEMA_589&&g.travelPreparation===true&&g.phase==='leaving';
