import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {importAnimalHealth} from '../src/import/rimworld/import-animal-state.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave,type RwsThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {animalFoodPerDay} from '../src/sim/animal-life.ts';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256.ts';
import {createAnimalThermalPass466} from '../src/sim/animal-thermal-air-v466.ts';
import {animalThermalProfile466} from '../src/sim/animal-thermal-v466.ts';
import {groupPawnInterval256} from '../src/sim/group-core-cadence-256.ts';
import {validCaravanAnimalRecord256} from '../src/sim/group-animal-record-save-256.ts';
import {constructFreshInitialWildAnimal256} from '../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../src/sim/initial-animal-data-256.ts';
import {assessMedical,medicalPain,reconcileMedicalDeath} from '../src/sim/injury-state.ts';
import {validateMedicalRecord} from '../src/sim/injury-validation.ts';
import {INSECT_COLD_MAX_534,INSECT_COLD_SCHEMA_534,insectColdModifiers534,nextInsectColdSeverity534} from '../src/sim/insect-cold-534.ts';
import {advanceOffmapThermal259} from '../src/sim/offmap-thermal-259.ts';
import {afterResurrection417} from '../src/sim/resurrection-effects-417.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {World} from '../src/sim/types.ts';
import {advanceAnimalHealth,reconcileAnimalHealth} from '../src/sim/wildlife-health.ts';
import {worldPawnMothballReadiness256} from '../src/sim/world-pawn-life-256.ts';
import type {WorldPawnOwner256} from '../src/sim/world-pawn-state-256.ts';
import {worstSerumCondition411} from '../src/sim/ultratech-artifact-use-411.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {animalInspectorView} from '../src/ui/animal-inspector.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';

/** Fixed birth endpoints prepare the original. Air exposure, clinical
 * reconciliation and owner admission below use the ordinary product paths. */
class LowerEndpoints extends WorldGenerationRandom {
 constructor(){super(0);}
 override value(){return .999999;}
 override float(min:number,_max:number){return Math.fround(min);}
 override integer(min:number,_max:number){return min;}
}
function fixture(def:'Megascarab'|'Spelopede'|'Megaspider'='Megascarab'){
 const w=deconstructionCamp(),cell={x:4,z:7};
 let id=w.nextId;
 while(!groupPawnInterval256(id,w.tick*10,60,10))id++;
 const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256[def],id,cell,tick:w.tick,random:new LowerEndpoints()});
 if(made.status!=='ready')throw Error('Prepared insect birth refused: '+made.reason);
 const a=made.animal;w.nextId=id+1;
 w.wildlife={profile:'temperate-hares-v1',rng:1,animals:[a],eatenPlants:0,eatenNutrition:0,eatenItems:0};
 return {w,a,minimum:animalThermalProfile466(a)!.min};
}

test.each(['Megascarab','Spelopede','Megaspider'] as const)('%s acquires its own Single hediff only at the actual cold opportunity',def=>{
 const {w,a,minimum}=fixture(def),rng=w.rng;
 w.thermal={regions:[{cells:[a.z*w.width+a.x],temperature:minimum-11}]};
 const opportunity=createAnimalThermalPass466(w)(a);
 expect(opportunity).toEqual({temperature:minimum-11,mapHeld:true});
 advanceAnimalHealth(w,a,opportunity);
 expect(a.health!.insectCold534).toBe(Math.fround(.00075));
 expect(a.health!.hypothermia).toBeUndefined();expect(w.rng).toBe(rng);
 const before=structuredClone(a.health);
 advanceAnimalHealth(w,a);expect(a.health).toEqual(before);
});

test('the insect cold kernel preserves Core Single boundaries and the pre-existing-heddiff recovery rule',()=>{
 expect(nextInsectColdSeverity534(0,-11,0)).toBe(Math.fround(.00075));
 expect(nextInsectColdSeverity534(0,-10,0)).toBe(0);
 expect(nextInsectColdSeverity534(Math.fround(.2),-10,0)).toBe(Math.fround(.2));
 expect(nextInsectColdSeverity534(Math.fround(.2),0,0)).toBe(Math.fround(.2));
 expect(nextInsectColdSeverity534(Math.fround(.2),1,0)).toBe(Math.fround(Math.fround(.2)-Math.fround(Math.fround(.2)*Math.fround(.027))));
 expect(nextInsectColdSeverity534(0,-11,0,true)).toBe(Math.fround(.00075));
 expect(nextInsectColdSeverity534(Math.fround(.00075),-11,0,true)).toBe(0);
 expect(nextInsectColdSeverity534(INSECT_COLD_MAX_534,-1e30,0)).toBe(INSECT_COLD_MAX_534);
});

test('every native stage has its declared capacities and hunger factor without hypothermia pain',()=>{
 const {w,a}=fixture();a.health=createAnimalMedicalRecord256(w,a);const h=a.health;
 const base=animalFoodPerDay(a);
 for(const [severity,consciousness,moving,manipulation,hunger] of [
  [.04,-.05,-.08,0,1],[.2,-.2,-.2,-.2,Math.fround(1+Math.fround(-.1))],
  [.35,-.4,-.4,-.5,Math.fround(1+Math.fround(-.4))],[.62,0,0,0,Math.fround(1+Math.fround(-.95))],
 ] as const){
  h.insectCold534=Math.fround(severity);
  expect(insectColdModifiers534(h.insectCold534)).toMatchObject({consciousnessOffset:Math.fround(consciousness),movingOffset:Math.fround(moving),manipulationOffset:Math.fround(manipulation),hungerFactor:hunger});
  expect(animalFoodPerDay(a)).toBe(Math.fround(Math.fround(base)*hunger));
  expect(medicalPain(h)).toBe(0);
 }
 h.insectCold534=Math.fround(.62);
 expect(assessMedical(h).capacities.consciousness).toBe(.1);
 reconcileAnimalHealth(w,a);expect(a.state).toBe('downed');
 h.insectCold534=INSECT_COLD_MAX_534;reconcileMedicalDeath(h);
 expect(h.death).toBeUndefined();expect(h.injuries).toEqual([]);
 expect(animalInspectorView(w,a.id)!.health).toContain('Ralentissement par le froid extrême');
});

test('the same original recovers through the active off-map frontier without receiving ordinary hypothermia',()=>{
 const {w,a,minimum}=fixture();a.health=createAnimalMedicalRecord256(w,a);a.health.insectCold534=Math.fround(.35);
 const expected=nextInsectColdSeverity534(a.health.insectCold534,minimum+1,minimum,true),rng=w.rng;
 advanceOffmapThermal259(a,[],w.tick*10,minimum+1,()=>createAnimalMedicalRecord256(w,a),w.schemaVersion);
 expect(a.health.insectCold534).toBe(expected);expect(a.health.hypothermia).toBeUndefined();expect(w.rng).toBe(rng);
});

test('a slowed original keeps native caravan admission and the no-comps WorldPawn mothball rule',()=>{
 const {w,a}=fixture();a.health=createAnimalMedicalRecord256(w,a);a.health.insectCold534=Math.fround(.35);
 reconcileAnimalHealth(w,a);
 expect(validCaravanAnimalRecord256(a,{context:w,tick:w.tick,nextId:w.nextId,version:w.schemaVersion})).toBe(true);
 const row:WorldPawnOwner256={kind:'animal',actor:a,factionId:null,originMapId:0,context:{seed:w.seed,width:w.width,height:w.height},clockCore:w.tick*10,enteredAtAbsCore:w.tick*10,mode:'active',items:[],packed:[]};
 expect(worldPawnMothballReadiness256(row,w.schemaVersion)).toBe('yes');
 a.health.heatstroke=10_000_000;
 expect(worldPawnMothballReadiness256(row,w.schemaVersion)).toBe('blocked');
});

test('the non-lethal insect condition survives resurrection and enters the visible miscellaneous serum choice',()=>{
 const {w,a}=fixture();a.health=createAnimalMedicalRecord256(w,a);const h=a.health;
 h.insectCold534=Math.fround(.00075);expect(worstSerumCondition411(h)).toBeUndefined();
 h.insectCold534=Math.fround(.35);
 const cure=worstSerumCondition411(h);
 expect(cure).toMatchObject({priority:7,weight:999});
 afterResurrection417(h,0,()=>.999999);
 expect(h.insectCold534).toBe(Math.fround(.35));
 cure!.apply();expect(h.insectCold534).toBeUndefined();
});

test('strict whole-save and publication admission retain slowdown and refuse future, wrong-race and malformed state',()=>{
 const {w,a}=fixture(),before=serializeWorld(w);
 const old=asOldSchema(before,INSECT_COLD_SCHEMA_534-1);
 expect(deserializeWorld(old)).toEqual(numberOnlyWorld(JSON.parse(old)));
 a.health=createAnimalMedicalRecord256(w,a);a.health.insectCold534=Math.fround(.35);
 reconcileAnimalHealth(w,a);expect(validateWorld(w)).toEqual([]);
 const json=serializeWorld(w);expect(serializeWorld(deserializeWorld(json))).toBe(json);
 const packet=structuredClone(new SnapshotEncoder().encode(w,0,0)),adoption=new SnapshotDecoder().adopt(packet);
 expect(adoption.status).toBe('applied');
 if(adoption.status!=='applied')throw Error('Insect owner was not adopted');
 expect(adoption.world.wildlife!.animals[0]!.health!.insectCold534).toBe(Math.fround(.35));
 expect(()=>deserializeWorld(asOldSchema(json,INSECT_COLD_SCHEMA_534-1))).toThrow(/Invalid version/);
 const h=a.health;
 for(const value of [0,-1,.35,Infinity,NaN,Number.MIN_VALUE,undefined]){
  const forged={...h,insectCold534:value};
  expect(validateMedicalRecord(forged,true,true,true,false,true,true,true,true,true,true,true,w.schemaVersion)).not.toBeNull();
 }
 const wrongRace={...h,body:'cow'};
 expect(validateMedicalRecord(wrongRace,true,true,true,true,true,true,true,true,true,true,true,w.schemaVersion)).not.toBeNull();
 expect(validateMedicalRecord(h,true,true,true,false,true,true,true,true,true,true,true,INSECT_COLD_SCHEMA_534-1)).not.toBeNull();
});

test('the pre-534 native thermal rule keeps insects free of the future cold field',()=>{
 const {w,a,minimum}=fixture();
 const historical={...w,schemaVersion:INSECT_COLD_SCHEMA_534-1} as World;
 advanceAnimalHealth(historical,a,{temperature:minimum-100,mapHeld:true});
 expect(a.health).toBeUndefined();
});

test('RWS retains the source insect slowdown as its own clinical state with exact health provenance',()=>{
 const {w,a}=fixture(),save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),notes=new ImportNotes();
 const ctx=new ImportContext(save,save.maps[0]!,w,notes,false);
 const node=parseXml('<thing Class="Pawn"><def>Megascarab</def><id>Megascarab9001</id><healthTracker><hediffSet><hediffs><li><def>HypothermicSlowdown</def><severity>0.35</severity></li></hediffs></hediffSet></healthTracker></thing>');
 const source:RwsThing={node,cls:'Pawn',def:'Megascarab',id:'Megascarab9001',pos:{x:a.x,z:a.z},rot:0,stack:1,forbidden:false};
 importAnimalHealth(ctx,source,a);
 expect(a.health!.insectCold534).toBe(Math.fround(.35));expect(a.health!.hypothermia).toBeUndefined();
 expect([...notes.tallies.get('health')!.values()]).toContainEqual(expect.objectContaining({def:'Megascarab: HypothermicSlowdown',status:'exact'}));
 expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
});
