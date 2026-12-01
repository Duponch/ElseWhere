import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createAnimalMedicalRecord256} from '../../src/sim/animal-clinical-age-v256.ts';
import {adultAgeTicks} from '../../src/sim/animal-life.ts';
import type {AnimalSpeciesId} from '../../src/sim/animal-species.ts';
import {medicalModel} from '../../src/sim/body-model.ts';
import {constructFreshInitialWildAnimal256} from '../../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../../src/sim/initial-animal-data-256.ts';
import {addResolvedInjury} from '../../src/sim/injury-state.ts';
import type {World} from '../../src/sim/types.ts';
import type {WildAnimal} from '../../src/sim/wildlife-state.ts';
import {enableBiomeWildlife} from '../../src/sim/wildlife.ts';
import {WorldGenerationRandom} from '../../src/sim/world-generation-random.ts';
import {domesticColony} from './domestic-colony.ts';

/** Declared adult patient on the original teaching site. The species, growth
 * and medical clocks come from their native constructors. */
export function declaredAnimalClinicPatient(species:AnimalSpeciesId,care:'none'|'industrial') {
  const w=domesticColony(),doctor=w.pawns[0]!;
  const fact=Object.values(INITIAL_ANIMAL_FACTS_256).find(row=>row.species===species);
  if(!fact)throw Error(`Missing native animal facts for ${species}`);
  const random=new WorldGenerationRandom(w.seed);
  let a:WildAnimal|undefined;
  for(let attempt=0;attempt<16&&!a;attempt++){
    const made=constructFreshInitialWildAnimal256({fact,id:w.nextId,cell:{x:11,z:12},tick:w.tick,random,forcedSex:'male'});
    if(made.status==='ready'&&made.animal.ageTicks>=adultAgeTicks(species)&&!made.animal.health)a=made.animal;
  }
  if(!a)throw Error(`Missing healthy adult patient for ${species}`);
  w.nextId++;
  delete w.wildlife;enableBiomeWildlife(w,'temperate-forest');w.wildlife!.animals=[a];
  a.state='sleeping';a.food=.2;a.nextDecision=w.tick+80;
  a.domestic={since:w.tick,care,tameness:5,nextDecay:w.tick+45000,...(species==='muffalo'?{productFullness:0}:{})};
  a.health=createAnimalMedicalRecord256(w,a);
  const limb=medicalModel(a.health).parts.find(part=>part.nativeDefId==='Leg'||part.nativeDefId==='FrontLeg');
  if(!limb)throw Error(`Missing real limb for ${species}`);
  addResolvedInjury(a.health,limb.id,'cut',900,()=>.999999);
  return {w,a,doctor};
}

/** Historical teaching site saved by ed8a7cb7 (211) / 1ebc6478 (213). */
export function historicalAnimalClinic(version:211|213,species:AnimalSpeciesId) {
  const path=new URL(`../fixtures/legacy-animal-clinic-${version}.json.gz`,import.meta.url);
  const worlds=JSON.parse(gunzipSync(readFileSync(path)).toString('utf8')) as Partial<Record<AnimalSpeciesId,World>>;
  const w=worlds[species];
  if(!w||Number(w.schemaVersion)!==version)throw Error(`Missing schema ${version} patient ${species}`);
  return {w,a:w.wildlife!.animals[0]!,doctor:w.pawns[0]!,pile:w.piles[0]!};
}
