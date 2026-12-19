import { allowedAreaServicesAllowed } from './allowed-area-services.ts';
import { interruptWork } from './interrupted-cargo.ts';
import { reconcileAnimalFeeding } from './animal-feeding.ts';
import { leadRopees } from './animal-leading.ts';
import { penRegion } from './animal-pens.ts';
import { hitchingSpot643 } from './hitching-state-643.ts';
import { productKind, productReady } from './animal-products.ts';
import { slaughterContact,slaughterHandlerAvailable } from './animal-slaughter.ts';
import { autoSlaughterTargets,slaughterIntent } from './auto-slaughter.ts';
import type { AnimalSpeciesId } from './animal-species.ts';
import { structuresOfKind } from './structure-navigation.ts';
import type { World } from './types.ts';
import {animalById379} from './animal-identity-directory-379.ts';
import {terrainJournalReadOwner} from './terrain-read-scope.ts';
import {verifyTerrainWriteCaches} from './terrain-mutation-journal.ts';

/** Schema 643: the animals on a hitching rope stay tame, alive and standing. */
function hitchRopeesValid643(world:World,h:{ropees?:number[]}):boolean {
  return (h.ropees??[]).every(id=>{const a=world.wildlife?.animals.find(x=>x.id===id);return !!a?.domestic&&a.state!=='dead'&&a.state!=='downed';});
}
/** Death, corpse conversion and loss of tameness can precede a travelling
 * worker's turn. Release claims immediately; physical cargo survives. */
export function reconcileDomesticWork(world:World):void {
  reconcileAnimalFeeding(world);
  const slaughterTargets=autoSlaughterTargets(world);
  let penMarkers:Map<number,readonly AnimalSpeciesId[]>|undefined;
  const owned=terrainJournalReadOwner()!==undefined;
  const validRopee=(id:number,marker:number|undefined):boolean=>{
    const matches=(a:NonNullable<World['wildlife']>['animals'][number])=>a.id===id&&!!a.domestic&&a.state!=='dead'&&a.state!=='downed'&&a.domestic.penMarkerId===marker;
    if(!owned)return !!world.wildlife?.animals.some(matches);
    const a=animalById379(world,id),answer=!!a&&matches(a);
    if(verifyTerrainWriteCaches&&answer!==!!world.wildlife?.animals.some(matches))throw Error('Ropee identity differs from live domestic reconciliation');
    return answer;
  };
  for(const animal of world.wildlife?.animals??[]){
    const id=animal.domestic?.penMarkerId;
    if(id===undefined)continue;
    // Marker assignments alone change in this loop. Capture current structures
    // once per pass, never retaining an index across commands, ticks or maps.
    if(!penMarkers){
      penMarkers=new Map();
      // The shared per-kind list: the pen markers of the array, in its order.
      for(const structure of structuresOfKind(world,'pen-marker'))if(structure.pen)
        penMarkers.set(structure.id,structure.pen.accepted);
    }
    if(!penMarkers.get(id)?.includes(animal.species))delete animal.domestic!.penMarkerId;
  }
  for(const pawn of world.pawns){
    const task=pawn.animalHandling??pawn.animalCare;if(!task)continue;
    if(!allowedAreaServicesAllowed(world,pawn)){interruptWork(world,pawn);continue;}
    if(pawn.animalHandling?.kind==='gather-training-food')continue;
    const animal=animalById379(world,task.animalId);
    const h=pawn.animalHandling;
    // Schema 556: medical care filters medicine only, so a « no care » animal
    // keeps its doctor for the ingredient-free Sterilize (WorkGiver_DoBill).
    if(h?.kind==='slaughter'&&(!animal||!(pawn.mental?.crisis?.kind==='slaughterer'?!!animal.domestic:slaughterIntent(world,animal,world.schemaVersion,slaughterTargets))||!slaughterHandlerAvailable(pawn))){interruptWork(world,pawn);continue;}
    // A later actor can close a diagonal flank or start a physical segment
    // after the handler's turn. Keep the intent, but never publish stale work.
    if(h?.kind==='slaughter'&&h.phase==='interact'&&animal
      &&(!slaughterContact(world,pawn,animal)||pawn.moveCooldown>0||(pawn.motion?.end??0)>world.tick||(animal.motion?.end??0)>world.tick)){
      h.phase='approach';h.progress=0;
    }
    if(!animal||animal.state==='dead'||(h?h.kind==='tame'?!animal.taming?.designated||!!animal.domestic:h.kind==='lead'?!animal.domestic||h.markerId===undefined||(h.hitch643?!hitchingSpot643(world,h.markerId)||!hitchRopeesValid643(world,h):animal.domestic.penMarkerId!==h.markerId||!penRegion(world,h.markerId)?.closed
      ||leadRopees(h).some(id=>!validRopee(id,h.markerId)))
      :h.kind==='milk'||h.kind==='shear'?!productReady(animal)||productKind(animal)!==h.kind||animal.state==='downed':!animal.domestic:!animal.domestic||animal.domestic.care==='none'&&!(pawn.animalCare?.operation466?.sterilize556&&animal.surgery466?.sterilize556)))interruptWork(world,pawn);
  }
}
