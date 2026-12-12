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
// preparation); formation, departure and the birth on the road are played.
const PATH='public/test-saves/v419/les-eclaircies.json';
// Migrated once (each step is revalidated by the suite), then reloaded.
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
function term(cow:WildAnimal){const duration=gestationTicks('cow');cow.pregnancy!.progress=duration-1;cow.pregnancy!.coreProgress399=Math.fround(1-.5/duration);}

test('a calf born in a travelling caravan joins it with its world entry receipt; the save stays valid (583)',()=>{
 const f=campaign();
 const home=f.root.planet!.homeTile;let destination=home+1;while(!groupDestinationValid(f.root.planet!,destination))destination++;
 const started=applyCommand(f.root,{type:'group-start',originMapId:registeredMapId(f.map)!,memberIds:[f.person.id],animalIds:[f.cow.id],sources:[],destination},f.runtime);
 expect(started.ok,started.reason).toBe(true);
 const id=f.root.worldGroups!.selectedGroupId!,state=()=>f.root.worldGroups!.groups.find(r=>r.state.id===id)?.state;
 f.until(()=>!!state()&&'members'in state()!,6000);
 const g=state() as Extract<ReturnType<typeof state>,{members:unknown}>&{animalOwners?:{members:WildAnimal[];origins:{pawnId:number;enteredAtAbsCore?:number}[]}};
 const mother=g.animalOwners!.members.find(a=>a.id===f.cow.id)!;term(mother);
 const before=g.animalOwners!.members.length;
 f.until(()=>((state() as typeof g|undefined)?.animalOwners?.members.length??0)>before,400);
 const now=state() as typeof g,calf=now.animalOwners!.members.find(a=>a.id!==f.cow.id&&a.parents?.motherId===f.cow.id)!;
 expect(calf).toBeDefined();
 const motherOrigin=now.animalOwners!.origins.find(o=>o.pawnId===f.cow.id)!,calfOrigin=now.animalOwners!.origins.find(o=>o.pawnId===calf.id)!;
 // A caravan formed by the real admission keeps a true exit receipt for each animal.
 expect(Number.isSafeInteger(motherOrigin.enteredAtAbsCore)).toBe(true);expect(Number.isSafeInteger(calfOrigin.enteredAtAbsCore)).toBe(true);
 expect(validateWorld(f.root)).toEqual([]);
},900_000);
