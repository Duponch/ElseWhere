import {medicalModel} from './body-model.ts';
import {createAnimalMedicalRecord256} from './animal-clinical-age-v256.ts';
import {animalSurgeryRequestReason466,type AnimalSurgeryOperation466} from './animal-surgery-466.ts';
import {STERILIZE_SCHEMA_556} from './animal-sterilize-556.ts';
import type {BodyPartId} from './body-definition.ts';
import type {World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

// The whole-body root depends on the species alone; one probe record per species.
const roots=new Map<string,BodyPartId>();
function rootPart(w:Pick<World,'tick'|'schemaVersion'>,a:WildAnimal):BodyPartId {
 if(a.health)return medicalModel(a.health).parts.find(p=>p.parent===null)!.id;
 let root=roots.get(a.species);
 if(root===undefined){root=medicalModel(createAnimalMedicalRecord256(w,a)).parts.find(p=>p.parent===null)!.id;roots.set(a.species,root);}
 return root;
}
/** The Animals tab column (Core PawnColumnWorker_Sterilize): the request, or
 * why it cannot be made. Another pending operation must be cancelled first. */
export function animalSterilizeChoice556(w:Pick<World,'tick'|'schemaVersion'>,a:WildAnimal):{operation:AnimalSurgeryOperation466;reason?:string}|undefined {
 if(w.schemaVersion<STERILIZE_SCHEMA_556||!a.domestic||a.state==='dead')return;
 const operation:AnimalSurgeryOperation466={part:rootPart(w,a),sterilize556:true};
 const reason=a.surgery466&&!a.surgery466.sterilize556?'Une autre opération est déjà prescrite.':animalSurgeryRequestReason466(w,a,operation);
 return reason?{operation,reason}:{operation};
}
