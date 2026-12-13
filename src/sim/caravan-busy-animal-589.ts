import {CARAVAN_ANIMALS_EXIT_SCHEMA_589} from './caravan-animals-exit-589.ts';
import {interruptAnimalHaul282} from './animal-hauling-282.ts';
import {interruptWork} from './interrupted-cargo.ts';
import {releaseWork} from './work-release.ts';
import type {World,Pawn} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

/** Schema 589 (CaravanFormingUtility.AllSendablePawns lists an animal whatever
 * its job; StartFormingCaravan then ends it with EndCurrentJob(InterruptForced),
 * which drops a hauled Thing Near). A colonist taming, training, milking or
 * shearing it stops by itself: JobDriver_InteractAnimal and
 * JobDriver_GatherAnimalBodyResources fail on FailOnNotCasualInterruptible,
 * and CanCasuallyInteractNow is false for an animal forming a caravan. Other
 * services (tending, feeding, rescue, leading to a pen, slaughter) still keep
 * the animal out of a new formation. */
export const caravanBusyAnimals589=(w:Pick<World,'schemaVersion'>):boolean=>Number(w.schemaVersion)>=CARAVAN_ANIMALS_EXIT_SCHEMA_589;
const CASUAL_SERVICES=new Set(['tame','maintain','train','milk','shear']);
function casualHandler(w:World,a:WildAnimal):Pawn|undefined {
 return w.pawns.find(p=>{const h=p.animalHandling;return !!h&&CASUAL_SERVICES.has(h.kind)&&h.animalId===a.id;});
}
/** What the formation ends for this animal: its local haul (not a dropped
 * load it still holds) and the colonist busy with it. */
export function busyFormationAnimal589(w:World,a:WildAnimal):{haul:boolean;handlerId?:number} {
 if(!caravanBusyAnimals589(w))return {haul:false};
 const handler=casualHandler(w,a);
 return {haul:!!a.haul&&a.haul.phase!=='holding',...handler?{handlerId:handler.id}:{}};
}
/** At the formation's commit, after every preview passed. */
export function interruptBusyFormationAnimal589(w:World,a:WildAnimal):void {
 if(!caravanBusyAnimals589(w))return;
 if(a.haul&&a.haul.phase!=='holding')interruptAnimalHaul282(w,a);
 // As applyTaming: the carried food is dropped; a cell-less drop falls back on
 // interruptWork's retained cargo, the service claim ends either way.
 for(const p of w.pawns){const h=p.animalHandling;if(h&&CASUAL_SERVICES.has(h.kind)&&h.animalId===a.id&&!releaseWork(w,p))interruptWork(w,p);}
}
