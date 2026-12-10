import {beforeAll,expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {registeredMap,flushRegisteredMap} from '../src/sim/world-map-context.ts';
import {constructFreshInitialWildAnimal256} from '../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../src/sim/initial-animal-data-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {TAMENESS_DECAY} from '../src/sim/animal-handling.ts';
import {gestationTicks} from '../src/sim/animal-life.ts';
import {createMedicalRecord,addResolvedInjury} from '../src/sim/injury-state.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import {worldPawnActiveBoundary256} from '../src/sim/world-pawn-life-256.ts';
import {attachGeneratedAnimalGrowth256} from '../src/sim/animal-growth-runtime-256.ts';
import {serializeCampaign,deserializeCampaign,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {preparePlanetNavigation256} from '../src/sim/planet-route-256.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {registeredMapId} from '../src/sim/world-map-context.ts';
import {groupDestinationValid} from '../src/sim/group-capture.ts';
import {validWorldPawnBirth569} from '../src/sim/world-pawn-birth-569.ts';
import type {World} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';
import type {WorldPawnOwner256} from '../src/sim/world-pawn-state-256.ts';

// Public geographic test colony Les Éclaircies (V419). One colonist leaves with
// an adult pregnant cow made by the real fresh constructor (declared
// preparation); formation, departure, the death on the road and the off-map
// life are played.
const PATH='public/test-saves/v419/les-eclaircies.json';
// Migrated once (each step is revalidated by the suite), then reloaded at 569.
let current='';
beforeAll(()=>{current=serializeCampaign(deserializeWorld(readFileSync(PATH,'utf8')));},600_000);
function campaign(){
 const root=deserializeCampaign(current) as World;if(root.planet?.revision===3)preparePlanetNavigation256(root.planet);
 const runtime=new GroupCampaignRuntime256(createGroupCampaignGeometry256(root),new GroupCaravanPhysical256());runtime.bootstrap(root);
 const until=(done:()=>boolean,limit:number)=>{for(let n=0;n<limit&&!done();n++)stepWorld(root,1,undefined,runtime);expect(done(),`tick ${root.tick}`).toBe(true);};
 const map=registeredMap(root,root.worldMaps!.selectedMapId!)!;
 const person=map.pawns.find(p=>isColonist(p)&&p.state!=='downed'&&p.state!=='dead'&&!p.mental?.crisis)!;
 const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256.Cow,id:map.nextId,cell:{x:person.x,z:person.z},tick:map.tick,random:new WorldGenerationRandom(map.seed+3)});
 if(made.status!=='ready')throw Error(made.reason);
 const cow=made.animal;map.nextId++;delete cow.health;
 const fatherId=map.nextId++;
 cow.sex='female';cow.ageTicks=10*600_000;if(cow.growthTracker)cow.growthTracker={...cow.growthTracker,value:1,nextCheckCore:null};
 cow.domestic={since:map.tick,care:'herbal',tameness:5,nextDecay:map.tick+TAMENESS_DECAY};
 cow.pregnancy={fatherId,progress:Math.floor(gestationTicks('cow')/2)};
 map.wildlife!.animals.push(cow);flushRegisteredMap(map);
 return {root,runtime,until,map,person,cow,fatherId};
}
const worldRow=(root:World,id:number)=>root.worldPawns?.owners.find(r=>r.actor.id===id);
/** Departure, then a declared lethal wound on the road: the only owner dies. */
function lost(f:ReturnType<typeof campaign>){
 const home=f.root.planet!.homeTile;let destination=home+1;while(!groupDestinationValid(f.root.planet!,destination))destination++;
 const started=applyCommand(f.root,{type:'group-start',originMapId:registeredMapId(f.map)!,memberIds:[f.person.id],animalIds:[f.cow.id],sources:[],destination},f.runtime);
 expect(started.ok,started.reason).toBe(true);
 const id=f.root.worldGroups!.selectedGroupId!,state=()=>f.root.worldGroups!.groups.find(r=>r.state.id===id)?.state;
 f.until(()=>!!state()&&'members'in state()!,6000);
 const p=f.person;p.health=createMedicalRecord(f.root.tick);addResolvedInjury(p.health,'left-hand','cut',6000,()=>.999);p.health.bloodLoss=BLOOD_UNIT-1;
 f.until(()=>!!worldRow(f.root,f.cow.id),400);
 return worldRow(f.root,f.cow.id)!;
}
/** Declared preparation: the same pregnancy brought to its last tick. */
function term(cow:WildAnimal){const duration=gestationTicks('cow');cow.pregnancy!.progress=duration-1;cow.pregnancy!.coreProgress399=Math.fround(1-.5/duration);}

test('a pregnant animal may pass to the world from schema 569; schema 568 keeps the refusal',()=>{
 const actor:WildAnimal={id:17,species:'cow',sex:'female',ageTicks:6_000_000,x:1,z:1,food:1,rest:1,state:'idle',path:[],nextDecision:1,pregnancy:{fatherId:18,progress:10}};
 attachGeneratedAnimalGrowth256(actor,0,256);
 const row:WorldPawnOwner256={kind:'animal',actor,factionId:null,originMapId:0,context:{seed:7,width:32,height:32},clockCore:0,enteredAtAbsCore:1000,mode:'active',items:[],packed:[]};
 expect(worldPawnActiveBoundary256(row,568,0)).toMatch(/bête gestante/);
 expect(worldPawnActiveBoundary256(row,569,0)).toBeNull();
});

test('a pregnant cow of a lost caravan keeps gestating off-map and gives birth to WorldPawns',()=>{
 const f=campaign(),root=f.root,mother=lost(f);
 expect(mother).toMatchObject({kind:'animal',mode:'active',entryKind259:'caravan-exit'});
 // WorldPawns tick before caravans: the interval the caravan had not paid is paid at entry.
 expect(mother.clockCore).toBe(root.worldPawns!.atCore);
 const cow=mother.actor as WildAnimal;expect(cow).toBe(f.cow);expect(cow.pregnancy).toBeDefined();
 expect(validateWorld(root)).toEqual([]);
 // Gestation keeps advancing in the registry (Hediff_Pregnant ticks on a world pawn).
 const before=cow.pregnancy!.coreProgress399??0;
 f.until(()=>(cow.pregnancy?.coreProgress399??0)>before,50);
 term(cow);const nextId=root.nextId;
 f.until(()=>!cow.pregnancy,20);
 const babies=root.worldPawns!.owners.filter(r=>r.worldBirth569?.motherId===f.cow.id);
 expect(babies.length).toBeGreaterThan(0);
 for(const b of babies){
  const a=b.actor as WildAnimal;
  expect(b).toMatchObject({kind:'animal',originMapId:null,mode:'active',free:true});
  expect(a.id).toBeGreaterThanOrEqual(nextId);expect(a.parents).toEqual({motherId:f.cow.id,fatherId:f.fatherId});
  expect(a.species).toBe('cow');expect(a.ageTicks).toBe(0);
 }
 expect(validateWorld(root)).toEqual([]);
 const raw=serializeCampaign(root);expect(serializeCampaign(deserializeCampaign(raw))).toBe(raw);
 // The newborns keep living in the registry.
 f.until(()=>babies.every(b=>(b.actor as WildAnimal).ageTicks>=5),20);
 expect(validateWorld(root)).toEqual([]);
},240_000);

test('an off-map birth witness is refused before schema 569 and in any other provenance',()=>{
 const f=campaign(),root=f.root,cow=lost(f).actor as WildAnimal;
 term(cow);f.until(()=>!cow.pregnancy,20);
 const baby=root.worldPawns!.owners.find(r=>r.worldBirth569)!,header=baby as unknown as Record<string,unknown>;
 expect(validWorldPawnBirth569(header,569,root.worldPawns!.atCore,root.nextId)).toBe(true);
 expect(validWorldPawnBirth569(header,568,root.worldPawns!.atCore,root.nextId)).toBe(false);
 // A newborn cannot also claim a map of origin, nor be born after now.
 baby.originMapId=root.worldMaps!.rootMapId!;expect(validateWorld(root)).not.toEqual([]);baby.originMapId=null;
 baby.worldBirth569!.atCore+=10;expect(validateWorld(root)).not.toEqual([]);baby.worldBirth569!.atCore-=10;
 expect(validateWorld(root)).toEqual([]);
},240_000);
