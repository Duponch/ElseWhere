import {expect,test} from 'vitest';
import {animalHaulingCamp459} from './scenarios/animal-hauling-v459.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {initialWorldRegistry,withWorldGroup} from '../src/sim/world-map-context.ts';
import {constructFreshInitialWildAnimal256} from '../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../src/sim/initial-animal-data-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {TAMENESS_DECAY} from '../src/sim/animal-handling.ts';
import {processGroupAnimalOnMap256,groupAnimalsReadyForDeparture256} from '../src/sim/group-animal-formation-256.ts';
import {CARAVAN_ANIMALS_EXIT_SCHEMA_589} from '../src/sim/caravan-animals-exit-589.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type Command,type World} from '../src/sim/types.ts';
import type {PreparingGroup} from '../src/sim/group-capture.ts';
import type {Mechanoid} from '../src/sim/mechanoid-state.ts';
import {animalCombatCamp} from './scenarios/animal-combat.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {reconcileMedicalDeath} from '../src/sim/injury-state.ts';
import {advanceCorpses} from '../src/sim/corpses.ts';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256.ts';
import {reconcileAnimalHealth} from '../src/sim/wildlife-health.ts';
import {SCHEMA_589} from '../src/sim/schema-589.ts';

// Existing finite 32² colony of animal-hauling-v459 (one handler, one Labrador)
// with a cow made by the same fresh constructor; the cow's place and the planet
// adoption are declared preparation, the formation is the real command.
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
const start=(f:ReturnType<typeof camp>,animalIds:number[]):Command=>({type:'group-start',originMapId:0,memberIds:[f.handlerId],animalIds,sources:[{pileId:f.food.id,quantity:2}],destination:52});
const runtime=(w:World)=>{const run=new GroupCampaignRuntime256(createGroupCampaignGeometry256(w),new GroupCaravanPhysical256());run.bootstrap(w);return run;};
const preparing=(w:World):PreparingGroup|undefined=>w.worldGroups?.groups.map(r=>r.state).find((g):g is PreparingGroup=>'manifest'in g);
const before=CARAVAN_ANIMALS_EXIT_SCHEMA_589-1;

test('leaving: a led animal heads for the exit spot by itself, not for its handler (CollectAnimals, Leave)',()=>{
 for(const version of [SCHEMA_VERSION,before]){
  const f=camp(version),w=f.world;expect(applyCommand(w,start(f,[f.animalId])).ok).toBe(true);
  const g=preparing(w)!,line=g.animalPreparation!.lines[0]!,dog=w.wildlife!.animals.find(a=>a.id===f.animalId)!,handler=w.pawns.find(p=>p.id===f.handlerId)!;
  expect(g.travelPreparation).toBe(true);
  // Prepared checkpoint: the dog is gathered, the items loaded, its handler halfway to the exit.
  line.gathered=true;g.phase='leaving';const exit=g.exits.find(e=>e.pawnId===handler.id)!.cell!;
  handler.x=16;handler.z=16;dog.x=8;dog.z=8;delete dog.motion;dog.path=[];
  const goals:{x:number;z:number}[][]=[];const mover={free:()=>true,route:(_a:unknown,c:{x:number;z:number}[])=>{goals.push(c);return null;},move:()=>{}};
  expect(processGroupAnimalOnMap256(w,dog,mover)).toBe(true);
  const around=(c:{x:number;z:number},r:number)=>goals[0]!.every(g=>Math.max(Math.abs(g.x-c.x),Math.abs(g.z-c.z))<=r);
  if(version===SCHEMA_VERSION){expect(around(exit,2)).toBe(true);expect(goals[0]!.every(c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height)).toBe(true);}
  else expect(around(handler,1)).toBe(true);
 }
},120_000);

test('departure waits for each led animal within 10 cells of the exit spot, not next to its handler (CheckArrived)',()=>{
 for(const version of [SCHEMA_VERSION,before]){
  const f=camp(version),w=f.world;expect(applyCommand(w,start(f,[f.animalId])).ok).toBe(true);
  const g=preparing(w)!,line=g.animalPreparation!.lines[0]!,dog=w.wildlife!.animals.find(a=>a.id===f.animalId)!,handler=w.pawns.find(p=>p.id===f.handlerId)!;
  line.gathered=true;g.phase='leaving';const exit=g.exits.find(e=>e.pawnId===handler.id)!.cell!;
  Object.assign(handler,{x:exit.x,z:exit.z,path:[],state:'idle'});delete handler.motion;
  // The dog stands 6 cells inland from the exit: Core's caravan leaves, the old rule waited for it beside the handler.
  const inland={x:exit.x===0?6:exit.x===w.width-1?w.width-7:exit.x,z:exit.z===0?6:exit.z===w.height-1?w.height-7:exit.z};
  Object.assign(dog,{x:inland.x,z:inland.z,path:[],state:'idle'});delete dog.motion;
  // Checked from the group's own view, as the engine's departure pass does.
  const ready=()=>withWorldGroup(w,g.id,v=>groupAnimalsReadyForDeparture256(v,v.group as PreparingGroup));
  expect(ready()).toBe(version===SCHEMA_VERSION);
  // Twelve cells away: not arrived under either rule.
  const far={x:exit.x===0?12:exit.x===w.width-1?w.width-13:exit.x,z:exit.z===0?12:exit.z===w.height-1?w.height-13:exit.z};
  Object.assign(dog,far);expect(ready()).toBe(false);
 }
},120_000);

test('one handler leading two animals reaches the exit and the caravan leaves',()=>{
 const f=camp(SCHEMA_VERSION),w=f.world;expect(applyCommand(w,start(f,[f.animalId,f.cow.id])).ok).toBe(true);
 let rt=runtime(w),departed=false,i=0;
 for(;i<20000&&!departed;i++){stepWorld(w,1,undefined,rt);departed=!preparing(w)&&!!w.worldGroups?.groups.length;if(i%500===0)rt=runtime(w);if(i%1000===0)expect(validateWorld(w)).toEqual([]);}
 expect(departed).toBe(true);
 expect(validateWorld(w)).toEqual([]);
},900_000);

test('the corpse of an animal ends the melee order of the mechanoid that killed it (FailOnDespawnedOrNull)',()=>{
 for(const version of [SCHEMA_VERSION,SCHEMA_589-1]){
  const w=animalCombatCamp(),a=w.wildlife!.animals[0]!;(w as {schemaVersion:number}).schemaVersion=version;
  const core=w.tick*10,m:Mechanoid={id:w.nextId++,mechKind:'scyther',x:a.x+1,z:a.z,state:'idle',path:[],heading:0,moveCooldown:0,planCooldown:0,
   melee:{order:{targetId:a.id,startedDowned:false,jobUntilCore:core+300},strike:{targetId:a.id,atCore:core,untilCore:core+120,tool:'left-blade-cut',outcome:'hit'}}} as Mechanoid;
  w.mechanoids=[m];
  // The animal dies of the blow (blood loss), then its body becomes a corpse with the same id.
  a.health=createAnimalMedicalRecord256(w,a);a.health.bloodLoss=BLOOD_UNIT;reconcileMedicalDeath(a.health);reconcileAnimalHealth(w,a);advanceCorpses(w);
  expect(w.piles.find(p=>p.id===a.id)?.corpse).toBeDefined();
  if(version===SCHEMA_VERSION){expect(m.melee?.order).toBeNull();expect(m.melee?.strike?.targetId).toBe(a.id);}
  else expect(m.melee?.order?.targetId).toBe(a.id);
 }
});
