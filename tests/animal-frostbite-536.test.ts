import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {importAnimalHealth} from '../src/import/rimworld/import-animal-state.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave,type RwsThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {animalPartId256} from '../src/sim/animal-anatomy-v256.ts';
import {CORE_ANIMAL_BODIES_256} from '../src/sim/animal-anatomy-data-v256.ts';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256.ts';
import {ANIMAL_FROSTBITE_SCHEMA_536,frostbiteOpportunity536} from '../src/sim/animal-frostbite-536.ts';
import {advanceAnimalHealth} from '../src/sim/wildlife-health.ts';
import {animalThermalProfile466} from '../src/sim/animal-thermal-v466.ts';
import {healthRandom} from '../src/sim/health.ts';
import {constructFreshInitialWildAnimal256} from '../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../src/sim/initial-animal-data-256.ts';
import {nativeAnimalAnatomy256} from '../src/sim/native-animal-anatomy-256.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';

class FirstBirthEndpoints extends WorldGenerationRandom {
 constructor(){super(0);}
 override value(){return .999999;}
 override float(min:number){return Math.fround(min);}
 override integer(min:number){return min;}
}
function fixture(){
 const w=deconstructionCamp();
 const birth=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256.Fox_Red,id:w.nextId++,cell:{x:4,z:7},tick:w.tick,random:new FirstBirthEndpoints()});
 if(birth.status!=='ready')throw Error('Prepared fox refused: '+birth.reason);
 const a=birth.animal;
 w.wildlife={profile:'temperate-hares-v1',rng:1,animals:[a],eatenPlants:0,eatenNutrition:0,eatenItems:0};
 const body=nativeAnimalAnatomy256(a.species).body;
 return {w,a,body,parts:CORE_ANIMAL_BODIES_256[body].filter(row=>row.frostbiteVulnerability>0)};
}

test('only an existing severe condition on the map in subzero air can produce the wound',()=>{
 expect(frostbiteOpportunity536(0,400_000_000,-20,-10,true)).toBe(false);
 expect(frostbiteOpportunity536(370_000_000,370_000_000,-20,-10,true)).toBe(false);
 expect(frostbiteOpportunity536(380_000_000,380_000_000,-20,-10,false)).toBe(false);
 expect(frostbiteOpportunity536(380_000_000,380_000_000,-9,-10,true)).toBe(false);
 expect(frostbiteOpportunity536(380_000_000,380_000_000,0,1,true)).toBe(false);
 expect(frostbiteOpportunity536(380_000_000,380_000_000,-10,-10,true)).toBe(true);
});

test('clinical exposure draws an intact vulnerable part, resumes exactly and refuses the historical schema',()=>{
 const {w,a,body,parts}=fixture();
 a.health=createAnimalMedicalRecord256(w,a);
 a.health.hypothermia=375_000_000;
 w.rng=1;
 const old=asOldSchema(serializeWorld(w),ANIMAL_FROSTBITE_SCHEMA_536-1);
 expect(deserializeWorld(old)).toEqual(numberOnlyWorld(JSON.parse(old)));
 const oldBehavior=JSON.parse(old);
 advanceAnimalHealth(oldBehavior,oldBehavior.wildlife.animals[0],{temperature:animalThermalProfile466(a)!.min,mapHeld:true});
 expect(oldBehavior.rng).toBe(1);
 expect(oldBehavior.wildlife.animals[0].health.injuries).toEqual([]);
 // Replay the enumerable's independent draw on this literal set of parts.
 const random={rng:w.rng};
 expect(healthRandom(random)).toBeLessThan(.025*.375);
 let weight=0,chosen=parts[0]!;
 for(const part of parts){
  const total=Math.fround(weight+Math.fround(part.frostbiteVulnerability));
  if(weight&&Math.fround(healthRandom(random)*total)>=weight)chosen=part;
  weight=total;
 }
 advanceAnimalHealth(w,a,{temperature:animalThermalProfile466(a)!.min,mapHeld:true});
 expect(a.health.injuries).toMatchObject([{kind:'frostbite',part:animalPartId256(body,chosen.index),severity:Math.ceil(chosen.hp/2)*1000,bornAt:w.tick}]);
 const json=serializeWorld(w);
 expect(serializeWorld(deserializeWorld(json))).toBe(json);
 expect(()=>deserializeWorld(asOldSchema(json,ANIMAL_FROSTBITE_SCHEMA_536-1))).toThrow(/Invalid version/);
 a.health.injuries[0]!.part='torso';
 expect(validateWorld(w)).not.toEqual([]);
});

test('RWS retains a localized animal gelure and its source severity',()=>{
 const {w,a,body,parts}=fixture(),save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),notes=new ImportNotes();
 const ctx=new ImportContext(save,save.maps[0]!,w,notes,false),part=parts[0]!;
 const node=parseXml(`<thing Class="Pawn"><def>Fox_Red</def><healthTracker><hediffSet><hediffs><li Class="Hediff_Injury"><def>Frostbite</def><part><body>${body}</body><index>${part.index}</index></part><severity>1.5</severity></li></hediffs></hediffSet></healthTracker></thing>`);
 const source:RwsThing={node,cls:'Pawn',def:'Fox_Red',id:'Fox_Red9001',pos:{x:a.x,z:a.z},rot:0,stack:1,forbidden:false};
 importAnimalHealth(ctx,source,a);
 expect(a.health?.injuries).toMatchObject([{part:animalPartId256(body,part.index),kind:'frostbite',severity:1500}]);
 expect([...notes.tallies.get('health')!.values()]).toContainEqual(expect.objectContaining({def:'Fox_Red: Frostbite',status:'exact'}));
 expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
});
