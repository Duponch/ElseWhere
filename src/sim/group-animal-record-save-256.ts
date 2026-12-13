import {validCoreGestation399} from './animal-gestation-399.ts';
import {validAnimalParents} from './animal-parentage-399.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {validationCore297} from './core-phase-297.ts';
import {isSchema287OrLater} from './schema-compatibility-257.ts';
import {validAnimalAreaField287} from './animal-area-save-287.ts';
import {isSchema277OrLater} from './schema-compatibility-257.ts';
import {isSchema282OrLater} from './schema-compatibility-257.ts';
import {validAnimalTrainingField282,validAnimalHaulField282} from './animal-training-save-282.ts';
import {medicalCivilTick271} from './suspended-human-clock-271.ts';
import {validFilthFeet} from './filth-save.ts';
import {validHeldDomesticAnimal277} from './domestic-save.ts';
import {isSchema263OrLater} from '../sim/schema-compatibility-257.ts';
import {validCaravanRestField266} from './caravan-rest-state-266.ts';
import {validPermanentManhunter261} from './animal-scaria-261.ts';
import {isSchema256Or257} from './schema-compatibility-257.ts';
import {validDetachedHiveInsect256} from './cave-hive-save-256.ts';
import {validHiveRuntimeFields256} from './cave-hive-runtime-save-256.ts';
import {validStartingPetHeader256} from './starting-pet-state-256.ts';
import {validToxicBuildupTransport256} from './toxic-buildup-save-256.ts';
import {validAnimalMindFields256} from './animal-condition-mental-state-256.ts';
import {validArrivalRotation256} from './arrival-rotation-256.ts';
import {validAnimalAgeCoreRemainder256} from './initial-animal-age-owner-256.ts';
import {validActorMapBedField256} from './actor-map-bed-256.ts';
import {validRetainedCorpseDamage256} from './retained-corpse-damage-256.ts';
import {validAnimalEggState256} from './animal-egg-save-v256.ts';
import {validAnimalClinicalOwner256} from './animal-clinical-age-v256.ts';
import {animalThermalFields466} from './animal-thermal-v466.ts';
import {animalMechanicalReadiness256} from './animal-readiness-v256.ts';
import {isAnimalSpecies256} from './animal-core-v256.ts';
import {isAnimalSpeciesInVersion,animalSpecies} from './animal-species.ts';
import {validDetachedDomesticAnimal} from './domestic-save.ts';
import {validateMedicalRecord} from './injury-validation.ts';
import {medicalStatus} from './injury-state.ts';
import {validCorpseRot} from './corpse-save.ts';
import {adultAgeTicks,gestationTicks,animalNutritionMax} from './animal-life.ts';
import type {WorldGroupRecord} from './world-map-state.ts';
/** `tamenessVersion593`: schema of the world when the animal itself still has
 * the shape of 256 (arrival pod); only its Tameness deadline depends on it. */
export interface GroupAnimalRecordContext256 {tamenessVersion593?:number;context:Pick<WorldGroupRecord['context'],'width'|'height'>;tick:number;nextId:number;version:number;physicalCore297?:number;mothballedWorldPawn256?:true;heldShipCasket277?:{heldAt:number;structures?:import('./types.ts').World['structures']}}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype&&Reflect.ownKeys(v).every(k=>typeof k==='string'&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value'));
const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const finite=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const keys=(v:Record<string,unknown>,required:string[],optional:string[]=[])=>required.every(k=>Object.hasOwn(v,k))&&Reflect.ownKeys(v).every(k=>typeof k==='string'&&(required.includes(k)||optional.includes(k)));
const dense=(v:unknown,max:number):v is unknown[]=>Array.isArray(v)&&Object.getPrototypeOf(v)===Array.prototype&&v.length<=max&&Reflect.ownKeys(v).length===v.length+1&&Array.from({length:v.length},(_,i)=>Object.hasOwn(v,i)&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,String(i))!,'value')).every(Boolean);
const animalKeys=['id','species','sex','x','z','food','rest','state','path','nextDecision','health','corpseRot','domestic','ageTicks','parents','pregnancy','manhunter'];
/** Shape only, with true personal clock. No terrain, pathfinder, climate generation or passive advance. */
export function validCaravanAnimalRecord256(a:unknown,c:GroupAnimalRecordContext256):boolean {
 const {nextId,version}=c;const physicalCoreNow297=validationCore297(version,c.tick,c.physicalCore297??c.tick*10);if(isCorePhysicalSchema297(version)&&!Number.isSafeInteger(physicalCoreNow297))return false;const held=c.heldShipCasket277;if(held&&(!isSchema277OrLater(version)||held.heldAt!==c.tick))return false;
 if(obj(a)){const d=Object.getOwnPropertyDescriptor(a,'shipCryptosleepHeldAt277');if(held?(!d?.enumerable||!Object.hasOwn(d,'value')||d.value!==held.heldAt):'shipCryptosleepHeldAt277'in a)return false;if(Object.hasOwn(a,'filthFeet')&&(!isSchema277OrLater(version)||!validFilthFeet(a.filthFeet,version)))return false;}
 if(c.mothballedWorldPawn256&&!isSchema256Or257(version))return false;
 if(!obj(a)||!validAnimalAreaField287(a,version,nextId)||!validDetachedHiveInsect256(a,version,nextId)||!validHiveRuntimeFields256(a,version,c.tick,nextId)||!validStartingPetHeader256(a,version)||!validAnimalMindFields256(a,version,c.tick,c.context.width,c.context.height,false)||!validArrivalRotation256(a,version)||!validAnimalAgeCoreRemainder256(a,version,c.tick)||!keys(a,['id','species','sex','x','z','food','rest','state','path','nextDecision','ageTicks'],[...animalKeys,...(version>=256?['corpseDamage','eggLayer','mapBed','caravanCarrySick','ageCoreRemainder','growthTracker','arrivalRotation','wander','confusion','startingPet','hive','hiveThink']:[]),...(version>=266?['caravanRest']:[]),...(isSchema277OrLater(version)?['filthFeet','taming']:[]),...(held?['shipCryptosleepHeldAt277']:[]),...(isSchema282OrLater(version)?['training']:[]),...(isSchema287OrLater(version)?['animalMapAreas287']:[])])||!int(a.id,1,nextId-1)||!isAnimalSpeciesInVersion(a.species,version)||!int(a.x,0,c.context.width-1)||!int(a.z,0,c.context.height-1)||!['female','male'].includes(String(a.sex))||!finite(a.food,0,a.growthTracker?animalNutritionMax(a as unknown as import('./wildlife-state.ts').WildAnimal):animalSpecies(a.species).nutrition)||!finite(a.rest,0,1)||!['idle','downed','dead'].includes(String(a.state))||!dense(a.path,0)||!int(a.nextDecision,0,c.tick+100)||!int(a.ageTicks))return false;
 const animal=a as unknown as import('./wildlife-state.ts').WildAnimal,h=animal.health;if(!validToxicBuildupTransport256(animal,version,c.tick))return false;if(a.health!==undefined&&!obj(a.health))return false;
 if(!validAnimalTrainingField282(animal,version,c.tick,nextId,held?{heldAt:held.heldAt}:undefined)||!validAnimalHaulField282(animal,version,c.tick,nextId,c.context.width,c.context.height,false))return false;
 if(!validActorMapBedField256(animal,version,nextId)||Object.hasOwn(a,'caravanCarrySick')&&typeof a.caravanCarrySick!=='boolean'||!validRetainedCorpseDamage256(animal,version)||!validAnimalEggState256(animal,version,{width:c.context.width,height:c.context.height,nextId,tick:c.tick}))return false;
 if(h&&Object.hasOwn(h,'animalBirthTick')&&!isAnimalSpecies256(animal.species)&&!animal.growthTracker)return false;
 if(isAnimalSpecies256(animal.species)&&!animalMechanicalReadiness256(animal.species).ok||h&&!validAnimalClinicalOwner256(h,animal.species,animal.ageTicks,c.tick))return false;
 if(h?.cryptosleepSickness?.vomit)return false;
 const thermal=animalThermalFields466(animal,version),heat=isSchema287OrLater(version)?thermal.heat:isSchema277OrLater(version),cold=isSchema287OrLater(version)?thermal.cold:isSchema277OrLater(version);
 if(h&&(validateMedicalRecord(h,true,true,heat,cold,true,true,true,true,true,true,true,version)!==null||h.body!==animal.species||(h.death||c.mothballedWorldPawn256?medicalCivilTick271(h)>c.tick:medicalCivilTick271(h)!==c.tick)||(medicalStatus(h)==='mobile'?['downed','dead'].includes(animal.state):animal.state!==medicalStatus(h))))return false;
 if(!validCaravanRestField266(a,version,Math.min(c.tick,h?.death?.tick??c.tick)))return false;
 if(!h&&['downed','dead'].includes(animal.state)||!(held?.structures?validHeldDomesticAnimal277(animal,c.tick,nextId,version,held.structures):validDetachedDomesticAnimal(animal,c.tick,nextId,c.tamenessVersion593??version)))return false;
 if(a.corpseRot!==undefined&&(animal.state!=='dead'||!h?.death||!validCorpseRot(a.corpseRot,c.tick,h.death.tick,version,h)))return false;
 if(Object.hasOwn(a,'taming')&&(!isSchema277OrLater(version)||!obj(a.taming)||!keys(a.taming,['designated'],['lastAttempt'])||typeof a.taming.designated!=='boolean'||a.taming.lastAttempt!==undefined&&!int(a.taming.lastAttempt,0,c.tick)||animal.domestic&&a.taming.designated))return false;
 if(!validAnimalParents(a.parents,animal.id,version))return false;
 const pregnancy=a.pregnancy;if(pregnancy!==undefined&&(!obj(pregnancy)||!keys(pregnancy,['fatherId','progress'],['coreProgress399'])||!int(pregnancy.fatherId,1,nextId-1)||pregnancy.fatherId===animal.id||!int(pregnancy.progress,0,gestationTicks(animal.species,version))||!validCoreGestation399(pregnancy,gestationTicks(animal.species,version),version)||animal.sex!=='female'||animal.ageTicks<adultAgeTicks(animal.species)))return false;
 if(!validPermanentManhunter261(animal,version))return false;
 const m=a.manhunter;return m===undefined||obj(m)&&keys(m,['startedAtCore','rng','zeroRestTicks'],['exhausted',...((version===261||(Number(version)===262||isSchema263OrLater(Number(version))))?['permanent261']:[])])&&int(m.startedAtCore,0,physicalCoreNow297)&&int(m.rng,1,0xffffffff)&&int(m.zeroRestTicks,0,physicalCoreNow297-m.startedAtCore+150)&&m.zeroRestTicks%150===0&&!animal.domestic&&(animal.state==='idle'||m.permanent261===true&&animal.state==='downed')&&(m.exhausted===undefined||m.exhausted===true&&m.zeroRestTicks>1000&&animal.rest<.0001);
}
