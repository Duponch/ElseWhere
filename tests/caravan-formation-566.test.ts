import {expect,test} from 'vitest';
import {animalHaulingCamp459} from './scenarios/animal-hauling-v459.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {constructFreshInitialWildAnimal256} from '../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../src/sim/initial-animal-data-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {TAMENESS_DECAY} from '../src/sim/animal-handling.ts';
import {startMoodPoolBreak350} from '../src/sim/mental-break.ts';
import {serializeCampaign,deserializeCampaign} from '../src/sim/serialization.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';
import type {Command,Structure,World} from '../src/sim/types.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {newDoorState} from '../src/sim/door-rules.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {productWanted} from '../src/sim/animal-products.ts';
import {formingCaravanAnimalIds566} from '../src/sim/forming-caravan-566.ts';
import {processGroupAnimalOnMap256} from '../src/sim/group-animal-formation-256.ts';
import {previewFormation} from '../src/sim/group-authority.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {registryCamp,markCaravanSourceAtHome,startOne} from './helpers/world-maps-v255.ts';
import {registeredMap,flushRegisteredMap} from '../src/sim/world-map-context.ts';
import type {PreparingGroup} from '../src/sim/group-capture.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {validateWorld as validateCurrent567,validateCampaignSchema566 as validate566,validateCampaignSchema565 as validate565} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION as CURRENT567} from '../src/sim/types.ts';
// Worlds pinned to an earlier schema are checked against that schema's own contract.
const validAt567=(w:{schemaVersion:number}):string[]=>w.schemaVersion===CURRENT567?validateCurrent567(w as never):w.schemaVersion===566?validate566(w):w.schemaVersion===565?validate565(w):validateCurrent567(w as never);

// Existing finite32² colony of animal-hauling-v459 (one handler, one Labrador),
// with a cow made by the same fresh constructor. Pen fences, the cow's place and
// the planet adoption are declared preparation, not played construction.
function camp(version:number){
 const f=animalHaulingCamp459();initialWorldRegistry(f.world);
 const w=f.world;(w as {schemaVersion:number}).schemaVersion=version;
 const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256.Cow,id:w.nextId,cell:{x:24,z:24},tick:w.tick,random:new WorldGenerationRandom(w.seed+1)});
 if(made.status!=='ready')throw Error('Declared cow construction blocked: '+made.reason);
 const cow=made.animal;w.nextId++;delete cow.health;
 cow.domestic={since:w.tick,care:'herbal',tameness:5,nextDecay:w.tick+TAMENESS_DECAY};
 w.wildlife!.animals.push(cow);
 expect(applyCommand(w,{type:'planet-adopt'}).ok).toBe(true);
 const food=w.piles.find(p=>p.item==='survival-meal'&&p.owner.type==='ground'&&p.quantity>=2)!;
 const cell=food.owner.type==='ground'?{x:food.owner.x,z:food.owner.z}:{x:0,z:0};
 expect(applyCommand(w,{type:'area',action:'home',from:cell,to:cell}).ok).toBe(true);
 return {...f,world:w,cow,food};
}
/** A closed ring of fences around the cow, optionally with one gate. */
function pen(w:World,gate:boolean){
 for(let z=21;z<=27;z++)for(let x=21;x<=27;x++){
  if(x!==21&&x!==27&&z!==21&&z!==27)continue;
  const s=fixtureBuilding(w,gate&&x===24&&z===21?'fence-gate':'fence',x,z);if(s.kind==='fence-gate')(s as Structure).door=newDoorState(w.tick);
 }
}
const start=(f:ReturnType<typeof camp>,animalIds:number[]):Command=>({type:'group-start',originMapId:0,memberIds:[f.handlerId],animalIds,sources:[{pileId:f.food.id,quantity:2}],destination:52});
const runtime=(w:World)=>{const run=new GroupCampaignRuntime256(createGroupCampaignGeometry256(w),new GroupCaravanPhysical256());run.bootstrap(w);return run;};
const preparing=(w:World):PreparingGroup|undefined=>w.worldGroups?.groups.map(r=>r.state).find((g):g is PreparingGroup=>'manifest'in g);

test('a roamer that cannot leave its gateless pen is refused like CaravanRoamerCannotReachSpots',()=>{
 const closed=camp(566);pen(closed.world,false);
 const refused=applyCommand(closed.world,start(closed,[closed.cow.id]));
 expect(refused.ok).toBe(false);expect(refused.reason).toMatch(/ne peut atteindre ni le point de rassemblement ni la sortie/);
 expect(preparing(closed.world)).toBeUndefined();
 const gated=camp(566);pen(gated.world,true);
 const accepted=applyCommand(gated.world,start(gated,[gated.cow.id]));expect(accepted.ok,accepted.reason).toBe(true);
 // A dog is not a roamer: fences never decide its formation.
 const dog=camp(566);pen(dog.world,false);
 const dogStart=applyCommand(dog.world,start(dog,[dog.animalId]));expect(dogStart.ok,dogStart.reason).toBe(true);
 // Before schema 566 the old admission is kept.
 const old=camp(565);pen(old.world,false);
 expect(applyCommand(old.world,start(old,[old.cow.id])).ok).toBe(true);
});

test('a member mental state pauses the formation, which stays valid and resumes afterwards',()=>{
 const f=camp(CURRENT567),w=f.world;
 expect(applyCommand(w,start(f,[f.animalId])).ok).toBe(true);
 const handler=w.pawns.find(p=>p.id===f.handlerId)!;
 const run=runtime(w);
 expect(startMoodPoolBreak350(w,handler,'psychotic-wander')).toBe(true);
 stepWorld(w,1,undefined,run);
 const g=preparing(w)!;expect(g).toBeDefined();expect(g.paused566).toBe(true);
 expect(w.events.some(e=>e.message.startsWith('Formation de la caravane en pause'))).toBe(true);
 for(let i=0;i<40;i++)stepWorld(w,1,undefined,run);
 expect(preparing(w)).toBe(g);expect(validAt567(w)).toEqual([]);
 const raw=serializeCampaign(w);expect(serializeCampaign(deserializeCampaign(raw))).toBe(raw);
 delete handler.mental!.crisis;
 // Prepared checkpoint: an ordinary idle wait taken while the formation was
 // paused. Core ends every lord pawn's job at Unpause (TransitionAction_EndAllJobs).
 Object.assign(handler,{idleWander300:{kind:'wait',at:{x:handler.x,z:handler.z},startedAtCore:Math.floor(effectiveCore297(w)),expiryIntervalCore:150}});handler.path=[];handler.state='idle';handler.moveCooldown=0;delete handler.motion;
 stepWorld(w,1,undefined,run);expect('idleWander300'in handler).toBe(false);
 expect(preparing(w)).toBe(g);expect(g.paused566).toBeUndefined();
 expect(w.events.some(e=>e.message==='Vos colons reprennent la formation de la caravane.')).toBe(true);
 expect(validAt567(w)).toEqual([]);
 // Before schema 566 the same break cancels the formation.
 const old=camp(565),ow=old.world;expect(applyCommand(ow,start(old,[old.animalId])).ok).toBe(true);
 expect(startMoodPoolBreak350(ow,ow.pawns.find(p=>p.id===old.handlerId)!,'psychotic-wander')).toBe(true);
 stepWorld(ow,1,undefined,runtime(ow));expect(preparing(ow)).toBeUndefined();
},60_000);

test('an animal on a caravan preparation line never starts to mate, nor is taken as a mate',async()=>{
 const {advanceAnimalLife}=await import('../src/sim/animal-life.ts');
 const runs=(version:number,prepared:boolean)=>{
  const f=camp(version),w=f.world,cow=f.cow;
  const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256.Cow,id:w.nextId,cell:{x:25,z:24},tick:w.tick,random:new WorldGenerationRandom(w.seed+2)});
  if(made.status!=='ready')throw Error(made.reason);const bull=made.animal;w.nextId++;delete bull.health;
  bull.domestic={since:w.tick,care:'herbal',tameness:5,nextDecay:w.tick+TAMENESS_DECAY};w.wildlife!.animals.push(bull);
  // Declared adult pair (sex and age set once, no draw rerolled).
  for(const [a,sex] of [[cow,'female'],[bull,'male']] as const){a.sex=sex;a.ageTicks=10*600_000;if(a.growthTracker)a.growthTracker={...a.growthTracker,value:1,nextCheckCore:null};delete a.pregnancy;}
  const ids=new Set(prepared?[bull.id]:[]);let mated=false;
  for(let i=0;i<250*400&&!mated;i++){w.tick++;advanceAnimalLife(w,()=>ids);mated=!!bull.mating;}
  return mated;
 };
 expect(runs(566,false)).toBe(true);
 expect(runs(566,true)).toBe(false);
 expect(runs(565,true)).toBe(true);
});

test('an animal of a forming caravan is not milked, sheared, trained or taken to its pen',()=>{
 const f=camp(566),w=f.world,handler=w.pawns.find(p=>p.id===f.handlerId)!;
 f.cow.domestic!.productFullness=1;f.cow.ageTicks=10*600_000;if(f.cow.growthTracker)f.cow.growthTracker={...f.cow.growthTracker,value:1,nextCheckCore:null};f.cow.sex='female';
 expect(productWanted(w,handler)).toBe(true);expect(formingCaravanAnimalIds566(w)).toBeUndefined();
 expect(applyCommand(w,start(f,[f.cow.id])).ok).toBe(true);
 expect([...formingCaravanAnimalIds566(w)!]).toEqual([f.cow.id]);expect(productWanted(w,handler)).toBe(false);
 const old=camp(565);old.cow.domestic!.productFullness=1;old.cow.ageTicks=10*600_000;if(old.cow.growthTracker)old.cow.growthTracker={...old.cow.growthTracker,value:1,nextCheckCore:null};old.cow.sex='female';
 expect(applyCommand(old.world,start(old,[old.cow.id])).ok).toBe(true);
 expect(formingCaravanAnimalIds566(old.world)).toBeUndefined();expect(productWanted(old.world,old.world.pawns.find(p=>p.id===old.handlerId)!)).toBe(true);
});

test('pack-animal loading is spread over the members (LordToil_PrepareCaravan_GatherItems)',()=>{
 const handlers=(version:number)=>{
  const root=registryCamp(),map=registeredMap(root,root.worldMaps!.rootMapId!)!;(map as {schemaVersion:number}).schemaVersion=version;
  const a={id:map.nextId++,species:'muffalo' as const,sex:'female' as const,ageTicks:adultAgeTicks('muffalo'),x:16,z:15,food:1,rest:1,state:'idle' as const,path:[],nextDecision:map.tick,domestic:{since:map.tick,care:'herbal' as const,tameness:5,nextDecay:map.tick+6000,productFullness:0}};
  map.wildlife={profile:'temperate-hares-v1',rng:1,animals:[a],eatenPlants:0,eatenNutrition:0,eatenItems:0};
  map.piles=map.piles.filter(p=>p.owner.type!=='ground'||p.item!=='survival-meal');
  // Declared provisions on the first four free ground cells near the animal.
  let placed=0;for(let z=10;z<22&&placed<4;z++)for(let x=10;x<22&&placed<4;x++){if(map.piles.some(p=>p.owner.type==='ground'&&p.owner.x===x&&p.owner.z===z))continue;try{addMaterial(map,'food',4,{type:'ground',x,z},'survival-meal');placed++;}catch{/* impassable cell */}}
  expect(placed).toBe(4);flushRegisteredMap(map);
  for(const pile of map.piles)if(pile.owner.type==='ground'&&pile.item==='survival-meal')markCaravanSourceAtHome(root,pile);
  const sources=map.piles.filter(p=>p.owner.type==='ground'&&p.item==='survival-meal').map(p=>({pileId:p.id,quantity:p.quantity}));
  const members=map.pawns.slice(0,2).map(p=>p.id);
  const ready=previewFormation(map,members,sources,52,[],[a.id]);if(ready.kind!=='ready')throw Error(JSON.stringify(ready));
  const lines=ready.loading.manifest.filter(l=>l.animalCarrierId===a.id);expect(lines.length).toBe(4);
  return new Set(lines.map(l=>l.carrierId)).size;
 };
 expect(handlers(566)).toBe(2);
 expect(handlers(565)).toBe(1);
},60_000);

test('an engaged formation waits for a member who collapses from exhaustion instead of cancelling',()=>{
 const run=(version:number)=>{
  const f=camp(version),w=f.world;expect(applyCommand(w,start(f,[f.animalId])).ok).toBe(true);
  const handler=w.pawns.find(p=>p.id===f.handlerId)!,rt=runtime(w);
  // Prepared checkpoint: the exhaustion collapse already rolled (Need_Rest at 0).
  handler.rest=0;handler.collapsePending=true;
  stepWorld(w,1,undefined,rt);
  return {g:preparing(w),handler,w};
 };
 const now=run(566);expect(now.g).toBeDefined();expect(now.handler.need?.kind).toBe('sleep');expect(validAt567(now.w)).toEqual([]);
 const old=run(565);expect(old.g).toBeUndefined();
},60_000);

test('a gathered animal waits at the meeting point while the items are loaded',()=>{
 const f=camp(566),w=f.world;expect(applyCommand(w,start(f,[f.animalId])).ok).toBe(true);
 const g=preparing(w)!,line=g.animalPreparation!.lines[0]!,dog=w.wildlife!.animals.find(a=>a.id===f.animalId)!;
 // Prepared checkpoint: the dog is already gathered, its handler away loading.
 line.gathered=true;g.phase='loading';const handler=w.pawns.find(p=>p.id===f.handlerId)!;
 const goals:{x:number;z:number}[][]=[];const mover={free:()=>true,route:(_a:unknown,c:{x:number;z:number}[])=>{goals.push(c);return null;},move:()=>{}};
 dog.x=g.rendezvous.x+6;dog.z=g.rendezvous.z;handler.x=g.rendezvous.x-6;handler.z=g.rendezvous.z;delete dog.motion;dog.path=[];
 expect(processGroupAnimalOnMap256(w,dog,mover)).toBe(true);
 expect(goals[0]!.every(c=>Math.max(Math.abs(c.x-g.rendezvous.x),Math.abs(c.z-g.rendezvous.z))<=2)).toBe(true);
 // Leaving: the animal follows its handler again (LordToil_PrepareCaravan_CollectAnimals).
 g.phase='leaving';goals.length=0;expect(processGroupAnimalOnMap256(w,dog,mover)).toBe(true);
 expect(goals[0]!.every(c=>Math.max(Math.abs(c.x-handler.x),Math.abs(c.z-handler.z))<=1)).toBe(true);
});

test('a forming member eats when hungry and keeps its place in the formation (Duties_Caravan.xml)',()=>{
 const run=(version:number)=>{
  const f=camp(version),w=f.world;expect(applyCommand(w,start(f,[f.animalId])).ok).toBe(true);
  const handler=w.pawns.find(p=>p.id===f.handlerId)!,rt=runtime(w);
  // Prepared checkpoint: an urgently hungry but rested member.
  handler.hunger=8;handler.rest=60;handler.needCooldown=0;
  stepWorld(w,1,undefined,rt);
  return {g:preparing(w),handler,w};
 };
 const now=run(566);expect(now.g).toBeDefined();expect(now.handler.need?.kind).toBe('eat');
 for(let i=0;i<30;i++)stepWorld(now.w,1,undefined,runtime(now.w));
 expect(preparing(now.w)).toBeDefined();expect(validAt567(now.w)).toEqual([]);
 // Before 566 the member keeps forming and never eats.
 const old=run(565);expect(old.handler.need).toBeNull();
},60_000);

test('schema 565 migrates by number only; a pause marker is refused before 566',()=>{
 // Declared registry camp; one ordinary formation started by its real command.
 const w=registryCamp();startOne(w);expect(preparing(w)).toBeDefined();
 const raw=serializeCampaign(w);
 expect(serializeCampaign(deserializeCampaign(asOldSchema(raw,565)))).toBe(asNumberOnly(raw,565));
 preparing(w)!.paused566=true;const paused=serializeCampaign(w);
 expect(serializeCampaign(deserializeCampaign(paused))).toBe(paused);
 expect(()=>deserializeCampaign(asOldSchema(paused,565))).toThrow();
});
