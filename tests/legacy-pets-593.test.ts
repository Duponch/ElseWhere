import {expect,test} from 'vitest';
import {animalHaulingCamp459} from './scenarios/animal-hauling-v459.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {constructFreshInitialWildAnimal256} from '../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../src/sim/initial-animal-data-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {advanceTameness,canTameSpecies,handlingFoodAllowed,handlingFoodCollectable,handlingStepDuration,handlingWanted,tameRefusal,TAMENESS_DECAY} from '../src/sim/animal-handling.ts';
import {animalTrainingDecayPeriodCore282,readAnimalTraining282,trainingRefusal282} from '../src/sim/animal-training-282.ts';
import {animalTrainingChance282,animalTrainingLesson282} from '../src/sim/animal-training-service-282.ts';
import {animalTrainability593,tamenessPeriod593,trainerSkill593} from '../src/sim/legacy-pets-593.ts';
import {drawAnimalLitter256,drawLegacyLitter593} from '../src/sim/animal-reproduction-v256.ts';
import {advanceCaravanAnimalBiology256,type AnimalBiologicalContext256} from '../src/sim/group-animal-biological-256.ts';
import * as migration from '../src/sim/legacy-pets-migration-593.ts';
import {homeAnimalThreatPoints329} from '../src/sim/animal-threat-points-329.ts';
import {veterinaryCareSpeciesAllowed} from '../src/sim/veterinary-rules.ts';
import {STARTING_PET_KINDS_256} from '../src/sim/starting-pet-selection-256.ts';
import {validCaravanAnimalRecord256} from '../src/sim/group-animal-record-save-256.ts';
import {animalNutritionMax,gestationTicks} from '../src/sim/animal-life.ts';
import {addMaterial,refreshStock} from '../src/sim/materials.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';
import type {Pawn,World} from '../src/sim/types.ts';

const FACTS={'red-fox':'Fox_Red','snow-hare':'Snowhare',hare:'Hare','fennec-fox':'Fox_Fennec',muffalo:'Muffalo'} as const;
type Species=keyof typeof FACTS;
/** The declared Labrador camp with another healthy adult built by the same real
 * constructor, wild unless owned; meat, berries and kibble are finite stacks. */
function camp(species:Species,owned?:number):{w:World;p:Pawn;a:WildAnimal} {
 const {world:w,handler:p,animal:dog}=animalHaulingCamp459();
 w.wildlife!.animals=w.wildlife!.animals.filter(a=>a!==dog);w.structures=w.structures.filter(s=>s.kind!=='animal-sleeping-spot');
 const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256[FACTS[species]],id:w.nextId,cell:{x:12,z:12},tick:w.tick,random:new WorldGenerationRandom(w.seed)});
 if(made.status!=='ready')throw Error(made.reason);
 const a=made.animal;w.nextId++;delete a.health;
 if(owned!==undefined)a.domestic={since:w.tick,care:'herbal',tameness:owned,nextDecay:w.tick+TAMENESS_DECAY};
 w.wildlife!.animals.push(a);
 addMaterial(w,'food',40,{type:'ground',x:9,z:12},'berries');addMaterial(w,'food',40,{type:'ground',x:9,z:13},'hare-meat');refreshStock(w);
 return {w,p,a};
}
const reload=(w:World)=>{expect(validateWorld(w)).toEqual([]);const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);return raw;};
const playTo=(w:World,done:()=>boolean,budget:number)=>{for(let i=0;i<budget&&!done();i++)stepWorld(w);expect(done(),`tick ${w.tick} ${JSON.stringify(w.pawns[0]!.animalHandling)}`).toBe(true);};
const order=(w:World,command:Parameters<typeof applyCommand>[1])=>expect(applyCommand(w,command)).toMatchObject({ok:true});

test('the Core values of the two species: skill 8, 7.5 days, only the fox is trainable',()=>{
 for(const species of ['red-fox','snow-hare'] as const){
  const {w,a}=camp(species,5);
  expect(trainerSkill593(species,593)).toBe(8);expect(trainerSkill593(species,592)).toBeUndefined();
  expect([canTameSpecies(species),canTameSpecies(species,592)]).toEqual([true,false]);
  expect(animalTrainingDecayPeriodCore282(a)).toBe(450000);expect(animalTrainingDecayPeriodCore282(a,592)).toBeUndefined();
  expect(trainingRefusal282(w,a,'tameness')).toBeUndefined();
  expect(trainingRefusal282({...w,schemaVersion:592},a,'tameness')).toMatch(/profil historique/);
  expect(['obedience','release','rescue','haul'].map(skill=>trainingRefusal282(w,a,skill as 'release')===undefined)).toEqual(species==='red-fox'?[true,true,false,false]:[false,false,false,false]);
  expect([undefined,{species}].map(owner=>veterinaryCareSpeciesAllowed(species,593,owner as WildAnimal|undefined))).toEqual([true,true]);
  expect(veterinaryCareSpeciesAllowed(species,592)).toBe(false);
 }
 expect(animalTrainability593('red-fox')).toBe(animalTrainability593('fennec-fox'));
 // Core MTB curve of the wildness for every other pet too: a warg (0.6) keeps 8.4 days, a timber wolf (0.85) 6.9.
 expect([tamenessPeriod593('warg',593),tamenessPeriod593('timber-wolf',593),tamenessPeriod593('warg',592)]).toEqual([50400,41400,45000]);
});

test('each species is fed with its own Core foods, for as long as Core feeds it',()=>{
 const w=camp('red-fox').w,foods=['berries','raw-fungus','kibble','hare-meat','hay','hops','simple-meal','milk'] as const;
 const list=(species:WildAnimal['species'],rule:typeof handlingFoodAllowed,version=593)=>foods.filter(item=>rule({...w,schemaVersion:version as typeof w.schemaVersion},item,{species} as WildAnimal));
 expect(list('red-fox',handlingFoodCollectable)).toEqual(['kibble','hare-meat']);
 expect(list('snow-hare',handlingFoodCollectable)).toEqual(['berries','raw-fungus','kibble']);
 expect(list('snow-hare',handlingFoodAllowed)).toEqual(['berries','raw-fungus','kibble','hay','hops']);
 expect(list('hare',handlingFoodCollectable,592)).toEqual(['berries','kibble']);
 const feed={kind:'tame',step:2} as const;
 expect((['hare','red-fox','muffalo'] as const).map(s=>handlingStepDuration(feed,s))).toEqual([45,33,27]);
 expect((['hare','red-fox','muffalo'] as const).map(s=>handlingStepDuration(feed,s,592))).toEqual([45,17,5]);
});

test.each([['red-fox','hare-meat'],['snow-hare','berries']] as const)('a wild %s is tamed in play with %s, saved at each phase and refused by schema 592',(species,item)=>{
 const {w,p,a}=camp(species);a.food=animalNutritionMax(a)*.6;
 w.piles=w.piles.filter(i=>i.item!=='kibble');refreshStock(w);
 expect(tameRefusal(w,a)).toBeUndefined();expect(tameRefusal({...w,schemaVersion:592} as unknown as World,a)).toMatch(/pas apprivoisable/);
 order(w,{type:'tame',animalId:a.id,enabled:true});
 const designated=reload(w);expect(()=>deserializeWorld(asOldSchema(designated,592))).toThrow(/Invalid version592 save.*taming designation/);
 const stock=()=>w.piles.filter(i=>i.item===item).reduce((n,i)=>n+i.quantity,0),before=stock();
 playTo(w,()=>p.animalHandling?.kind==='tame'&&p.animalHandling.step===2&&p.animalHandling.progress>0,3000);
 expect(w.piles.find(i=>i.id===p.animalHandling!.carryPileId)?.item).toBe(item);reload(w);
 playTo(w,()=>!!a.domestic,60000);
 expect(a.domestic).toMatchObject({tameness:5,nextDecay:a.domestic!.since+45000});expect(a.taming).toBeUndefined();
 expect(stock()).toBeLessThan(before);
 expect(w.events.some(e=>e.message.includes('a apprivoisé'))).toBe(true);reload(w);
},120000);

test('an owned red fox learns Obedience then Release in play, like a fennec fox',()=>{
 const {w,p,a}=camp('red-fox',5);
 order(w,{type:'animal-training',animalId:a.id,skill:'release',wanted:true});
 const asked=reload(w);expect(()=>deserializeWorld(asOldSchema(asked,592))).toThrow(/Invalid version592 save/);
 expect(applyCommand(w,{type:'animal-training',animalId:a.id,skill:'haul',wanted:true})).toMatchObject({ok:false});
 playTo(w,()=>w.piles.some(i=>i.owner.type==='inventory'&&i.owner.pawnId===p.id),3000);
 expect(w.piles.find(i=>i.owner.type==='inventory'&&i.owner.pawnId===p.id)!.item).toMatch(/^(kibble|hare-meat)$/);
 playTo(w,()=>readAnimalTraining282(a,'obedience').learned,30000);reload(w);
 expect(a.training?.masterId).toBe(p.id);
 playTo(w,()=>readAnimalTraining282(a,'release').learned,30000);reload(w);
 const fennec={...a,species:'fennec-fox'} as WildAnimal;
 expect(animalTrainingChance282(p,a)).toBe(animalTrainingChance282(p,fennec));expect(animalTrainingChance282(p,a,592)).toBe(0);
 // The fox can attack on order: it now weighs in the raids like any such animal.
 const points=homeAnimalThreatPoints329(w);expect(points).toBeCloseTo(.08*45*(.35+.65*1),1);
 expect(homeAnimalThreatPoints329({...w,schemaVersion:592} as unknown as World)).toBe(0);
},120000);

test.each(['red-fox','snow-hare'] as const)('the Tameness of an owned %s fades, is maintained, then the animal returns to the wild',species=>{
 const {w,p,a}=camp(species,5);
 a.domestic!.nextDecay=w.tick+1;playTo(w,()=>a.domestic!.tameness===4,3);
 expect(a.domestic!.nextDecay).toBe(w.tick+45000);
 expect(handlingWanted({...w,tick:w.tick+1500} as World,p,a.id)).toBe(true);
 playTo(w,()=>p.animalHandling?.kind==='maintain'&&p.animalHandling.phase==='interact',6000);
 const raw=reload(w);expect(()=>deserializeWorld(asOldSchema(raw,592))).toThrow(/Invalid version592 save/);
 playTo(w,()=>a.domestic!.tameness===5,30000);reload(w);
 // Nobody looks after it: one step per elapsed period, never two at once.
 p.priorities.handle=0;a.domestic!.tameness=2;
 const overdue={...w,tick:w.tick+200000} as World;advanceTameness(overdue);
 expect(a.domestic).toMatchObject({tameness:1,nextDecay:overdue.tick+45000});
 a.domestic!.nextDecay=w.tick;advanceTameness(w);
 expect(a.domestic).toBeUndefined();expect(w.events.at(-1)!.message).toMatch(/est retourné à l’état sauvage/);reload(w);
 expect(tameRefusal(w,a)).toBeUndefined();
},120000);

test('the fox a colony starts with keeps its bond and Obedience, and can now learn Release',()=>{
 const {w,p,a}=camp('red-fox',5);
 a.startingPet={revision:1,name:'Cendre-vive',masterId:p.id,bondedPawnId:p.id,obedience:{steps:3,wanted:true}};
 const old=JSON.parse(asOldSchema(serializeWorld(w),592));
 const back=deserializeWorld(JSON.stringify(old)),pet=back.wildlife!.animals[0]!;
 expect(pet).toEqual(a);expect(readAnimalTraining282(pet,'obedience')).toMatchObject({steps:3,learned:true});
 order(back,{type:'animal-training',animalId:pet.id,skill:'release',wanted:true});
 expect(pet.training).toMatchObject({masterId:p.id,obedience:{steps:3,learned:true,wanted:true},release:{steps:0,wanted:true}});
 playTo(back,()=>readAnimalTraining282(pet,'release').steps>0,30000);reload(back);
},120000);

test('a hare with a training tracker, as an imported one, gets its Tameness lessons',()=>{
 const {w,p,a}=camp('hare',4);
 a.training={revision:1,sinceCore:0,lastLocalCore:w.tick*10,nextDecayCore:w.tick*10+450000,tamenessWanted:true};
 expect(animalTrainingLesson282(w,p,a)).toBe('tameness');
 expect(animalTrainingLesson282({...w,schemaVersion:592} as unknown as World,p,a)).toBeUndefined();
 playTo(w,()=>a.domestic!.tameness===5,30000);reload(w);
},120000);

test('an older save keeps every animal as it was: the unused deadline starts now, nothing is granted',()=>{
 const {w,a}=camp('red-fox',5);a.domestic!.since=0;w.tick+=60000;
 const hare={...structuredClone(a),id:w.nextId++,species:'snow-hare',x:14} as WildAnimal,fennec={...structuredClone(a),id:w.nextId++,species:'fennec-fox',x:16} as WildAnimal;
 const inputs={schemaVersion:592,tick:100000,wildlife:{animals:[
  {...a,domestic:{...a.domestic!,nextDecay:45000}},{...hare,domestic:{...a.domestic!,nextDecay:45000}},{...fennec,domestic:{...a.domestic!,nextDecay:45000}},
  {...a,id:90,domestic:{...a.domestic!,nextDecay:120000}},{...a,id:91,domestic:undefined,pregnancy:{fatherId:3,progress:16983}}]}};
 const {startLegacyPetTameness593}=migration,before=structuredClone(inputs);startLegacyPetTameness593(inputs);
 expect(inputs.wildlife.animals.map(x=>x.domestic?.nextDecay)).toEqual([145000,145000,45000,120000,undefined]);
 expect(inputs.wildlife.animals.map(x=>x.domestic?.tameness)).toEqual([5,5,5,5,undefined]);
 expect(inputs.wildlife.animals[4]!.pregnancy!.progress).toBe(30000);
 for(const x of [...inputs.wildlife.animals,...before.wildlife.animals]){delete (x.domestic as {nextDecay?:number}|undefined)?.nextDecay;delete (x as Partial<WildAnimal>).pregnancy;}
 expect(inputs).toEqual(before);
});

test('a caravan animal does not lose its Tameness on the road; foxes have the Core gestation and litter',()=>{
 const {w,a}=camp('red-fox',5),group={lastPersonalTick:w.tick,items:[],animalOwners:{members:[a],origins:[{pawnId:a.id,context:{seed:1}}]}};
 const road={...w,group} as unknown as World,context={random:()=>.5,temperature:20,clinicalRest:()=>({resting:false,carried:false}),originForInventory:()=>undefined,retire:()=>{}} as AnimalBiologicalContext256;
 const left=a.domestic!.nextDecay-w.tick;
 for(let i=0;i<20;i++){road.tick++;group.lastPersonalTick=road.tick;advanceCaravanAnimalBiology256(road,group as never,context);}
 expect(a.domestic!.nextDecay-road.tick).toBe(left);
 expect([gestationTicks('red-fox'),gestationTicks('red-fox',592),gestationTicks('fennec-fox')]).toEqual([60000,33966,60000]);
 const seen=new Map<number,number>();
 for(let seed=0;seed<400;seed++){
  const one=new WorldGenerationRandom(seed),two=new WorldGenerationRandom(seed),n=drawLegacyLitter593('red-fox',()=>one.value());
  expect(n).toBe(drawAnimalLitter256('fennec-fox',()=>two.value()));seen.set(n,(seen.get(n)??0)+1);
 }
 expect([...seen.keys()].sort()).toEqual([1,2,3]);
});

test('the arrival pod accepts the deadline of every pet a colony can start with, up to 12 days',()=>{
 const deadlines=STARTING_PET_KINDS_256.map(kind=>{
  const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256[kind.defId as keyof typeof INITIAL_ANIMAL_FACTS_256],id:7,cell:{x:4,z:4},tick:0,random:new WorldGenerationRandom(5)});
  if(made.status!=='ready')throw Error(made.reason);
  const a=made.animal,nextDecay=tamenessPeriod593(a.species,593);a.domestic={since:0,care:'herbal',tameness:5,nextDecay};
  const record=(tamenessVersion593?:number)=>validCaravanAnimalRecord256(a,{context:{width:32,height:32},tick:0,nextId:99,version:256,...tamenessVersion593===undefined?{}:{tamenessVersion593}});
  expect([kind.defId,record(593)]).toEqual([kind.defId,true]);
  // Before 593 the bound stays 7.5 days.
  expect([kind.defId,record()]).toEqual([kind.defId,nextDecay<=45000]);
  a.domestic.nextDecay=nextDecay+1;expect([kind.defId,record(593)]).toEqual([kind.defId,nextDecay<45000]);
  return nextDecay;
 });
 expect(Math.max(...deadlines)).toBe(72000);
});
