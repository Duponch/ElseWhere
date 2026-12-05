import {expect,test} from 'vitest';
import {ANIMAL_AIR_BURN_SCHEMA_537,animalAirBurnOverage537,resolveAnimalAirBurn537} from '../src/sim/animal-air-burn-537.ts';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256.ts';
import {createAnimalThermalPass466} from '../src/sim/animal-thermal-air-v466.ts';
import {animalThermalProfile466} from '../src/sim/animal-thermal-v466.ts';
import {groupPawnInterval256} from '../src/sim/group-core-cadence-256.ts';
import {healthRandom} from '../src/sim/health.ts';
import {constructFreshInitialWildAnimal256} from '../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../src/sim/initial-animal-data-256.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {advanceAnimalHealth} from '../src/sim/wildlife-health.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';

class FirstBirthEndpoints extends WorldGenerationRandom {
 constructor(){super(0);}
 override value(){return .999999;}
 override float(min:number){return Math.fround(min);}
 override integer(min:number){return min;}
}
function fixture(def:'Boomrat'|'Spelopede'|'Thrumbo'|'Fox_Red'){
 const w=deconstructionCamp(),cell={x:4,z:7};
 // Find an actor due on both Core phases at the existing fixture clock.
 let id=w.nextId;
 while(!groupPawnInterval256(id,w.tick*10,60,10))id++;
 const build=()=>constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256[def],id,cell,tick:w.tick,random:new FirstBirthEndpoints()});
 let birth=build();
 while(birth.status==='ready'&&animalAirBurnOverage537(birth.animal,w.tick*10,1000)<=0){
  do{id++;}while(!groupPawnInterval256(id,w.tick*10,60,10));
  birth=build();
 }
 if(birth.status!=='ready')throw Error('Prepared animal refused: '+birth.reason);
 const a=birth.animal;
 w.nextId=id+1;w.wildlife={profile:'temperate-hares-v1',rng:1,animals:[a],eatenPlants:0,eatenNutrition:0,eatenItems:0};
 return {w,a,threshold:animalThermalProfile466(a)!.max+150,cell};
}

test('one exposed clinical opportunity in seven burns above the strict air threshold',()=>{
 const {w,a,threshold}=fixture('Fox_Red'),core=w.tick*10;
 for(let offset=1;offset<=7;offset++){
  expect(groupPawnInterval256(a.id,core+60*offset,60,10)).toBe(true);
  expect(animalAirBurnOverage537(a,core+60*offset,threshold+25)).toBe(offset===7?25:0);
 }
 expect(animalAirBurnOverage537(a,core,threshold)).toBe(0);
 const initial=serializeWorld(w),old=asOldSchema(initial,ANIMAL_AIR_BURN_SCHEMA_537-1);
 expect(deserializeWorld(old)).toEqual(numberOnlyWorld(JSON.parse(old)));
 const historical=JSON.parse(old);
 advanceAnimalHealth(historical,historical.wildlife.animals[0],{temperature:threshold+25,mapHeld:true});
 expect(historical.wildlife.animals[0].health.injuries).toEqual([]);
 expect(historical.rng).toBe(w.rng);
 w.thermal={regions:[{cells:[a.z*w.width+a.x],temperature:threshold+25}]};
 const dose=createAnimalThermalPass466(w)(a);
 expect(dose).toEqual({temperature:threshold+25,mapHeld:true});
 const rng=w.rng;
 advanceAnimalHealth(w,a,dose);
 expect(a.health?.injuries).toMatchObject([{kind:'burn',severity:3000}]);
 expect(a.burning).toBeUndefined();expect(w.fires).toBeUndefined();expect(w.rng).not.toBe(rng);
 delete w.thermal; // The synthetic point-reader fixture is no room layout.
 const json=serializeWorld(w);
 expect(serializeWorld(deserializeWorld(json))).toBe(json);
});

test('Heat armor can deflect all damage after the amount, angle and exterior choice',()=>{
 const {w,a}=fixture('Thrumbo'),h=createAnimalMedicalRecord256(w,a);
 let calls=0;
 // A zero roll never replaces a weighted reservoir's first positive part.
 resolveAnimalAirBurn537(a,h,25,()=>{calls++;return 0;});
 expect(calls).toBeGreaterThan(3);
 expect(h.injuries).toEqual([]);
});

test('the surviving original sends the air-burn memo to its own insect Lord',()=>{
 const {w,a,threshold}=fixture('Spelopede'),core=w.tick*10,id=w.nextId++;
 a.hive={lordId:id,factionId:7,spawnerId:null};
 w.wildlife!.hiveLords=[{id,factionId:7,aggressive:false,phase:'defend-expand',lastHarmCore:0,memberIds:[a.id],assignedHives:[]}];
 advanceAnimalHealth(w,a,{temperature:threshold+25,mapHeld:true});
 expect(a.health?.injuries).toMatchObject([{kind:'burn'}]);
 expect(a.state).not.toBe('dead');
 expect(w.wildlife!.hiveLords[0]).toMatchObject({phase:'defend-aggressive',lastHarmCore:core,memberIds:[a.id]});
});

test('a fatal air burn owns exactly one explosive outcome and refuses it atomically at capacity',()=>{
 const {w,a,threshold,cell}=fixture('Boomrat');
 // Make the first exterior (torso) win the real reservoir, on this source's
 // xorshift stream. Choose the seed before creating any clinical outcome.
 let seed=1;
 for(;seed<1000;seed++){
  const record=createAnimalMedicalRecord256(w,a),random={rng:seed};
  resolveAnimalAirBurn537(a,record,4000,()=>healthRandom(random));
  if(record.death&&record.injuries.some(i=>i.kind==='burn'&&i.part==='torso'))break;
 }
 expect(seed).toBeLessThan(1000);
 w.rng=seed;
 const allowedId=w.nextId;w.nextId=Number.MAX_SAFE_INTEGER;
 const refused=structuredClone(w),dose={temperature:threshold+4000,mapHeld:true};
 expect(()=>advanceAnimalHealth(w,a,dose)).toThrow('Cannot reserve animal death explosion');
 expect(w).toEqual(refused);
 w.nextId=allowedId;
 advanceAnimalHealth(w,a,dose);
 expect(a.state).toBe('dead');
 expect(a.health?.injuries).toEqual(expect.arrayContaining([expect.objectContaining({kind:'burn',part:'torso',severity:60000})]));
 expect(w.bombWaves).toMatchObject([{sourceId:a.id,center:cell}]);
 advanceAnimalHealth(w,a,dose);expect(w.bombWaves).toHaveLength(1);
});
