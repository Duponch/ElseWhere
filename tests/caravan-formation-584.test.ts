import {expect,test} from 'vitest';
import {animalHaulingCamp459} from './scenarios/animal-hauling-v459.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {constructFreshInitialWildAnimal256} from '../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../src/sim/initial-animal-data-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {TAMENESS_DECAY} from '../src/sim/animal-handling.ts';
import {enableWildlife} from '../src/sim/wildlife.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {administerAnesthetic} from '../src/sim/anesthetic.ts';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {serializeCampaign,deserializeCampaign,validateWorld} from '../src/sim/serialization.ts';
import {validateWildlife} from '../src/sim/wildlife-save.ts';
import {SCHEMA_VERSION,type Command,type World} from '../src/sim/types.ts';
import type {PreparingGroup} from '../src/sim/group-capture.ts';
import type {Mechanoid} from '../src/sim/mechanoid-state.ts';
import {mechanoidMeleeTools} from '../src/sim/mechanoid-combat.ts';
import {strikeLivingTarget} from '../src/sim/living-melee.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';

// Existing finite32² colony of animal-hauling-v459: one handler, one Labrador
// and survival meals in the home area. Formation and departure are the real
// commands and engine; the anesthetic is a declared preparation.
function camp(version:number){
 const f=animalHaulingCamp459();initialWorldRegistry(f.world);
 const w=f.world;(w as {schemaVersion:number}).schemaVersion=version;
 expect(applyCommand(w,{type:'planet-adopt'}).ok).toBe(true);
 const food=w.piles.find(p=>p.item==='survival-meal'&&p.owner.type==='ground'&&p.quantity>=2)!;
 const cell=food.owner.type==='ground'?{x:food.owner.x,z:food.owner.z}:{x:0,z:0};
 expect(applyCommand(w,{type:'area',action:'home',from:cell,to:cell}).ok).toBe(true);
 return {...f,world:w,food};
}
const start=(f:ReturnType<typeof camp>):Command=>({type:'group-start',originMapId:0,memberIds:[f.handlerId],animalIds:[f.animalId],sources:[{pileId:f.food.id,quantity:2}],destination:52});
const runtime=(w:World)=>{const run=new GroupCampaignRuntime256(createGroupCampaignGeometry256(w),new GroupCaravanPhysical256());run.bootstrap(w);return run;};
const preparing=(w:World):PreparingGroup|undefined=>w.worldGroups?.groups.map(r=>r.state).find((g):g is PreparingGroup=>'manifest'in g);
const departed=(w:World)=>!preparing(w)&&!!w.worldGroups?.groups.length;
const sleep=(w:World,id:number)=>{const a=w.wildlife!.animals.find(a=>a.id===id)!;a.health??=createAnimalMedicalRecord256(w,a);expect(administerAnesthetic(a.health,()=>.5,true)).toBe(true);return a;};

test('a caravan dog knocked out during the formation is carried, as Core carries downed lord pawns; before 584 it cancels',()=>{
 const f=camp(SCHEMA_VERSION),w=f.world;
 expect(applyCommand(w,start(f)).ok).toBe(true);
 let run=runtime(w);for(let i=0;i<3;i++)stepWorld(w,1,undefined,run);
 const g=preparing(w)!;expect(g).toBeDefined();
 const dog=sleep(w,f.animalId);
 for(let i=0;i<5;i++)stepWorld(w,1,undefined,run);
 expect(dog.state).toBe('downed');expect(preparing(w)).toBe(g);
 const line=g.animalPreparation!.lines[0]!;expect(line.mode).toBe('carry');expect(line.handlerId).toBe(f.handlerId);
 expect(validateWorld(w)).toEqual([]);
 const raw=serializeCampaign(w);expect(serializeCampaign(deserializeCampaign(raw))).toBe(raw);
 // Carrying the dog, the handler cannot be drafted.
 let refused=false;
 for(let i=0;i<4000&&!departed(w);i++){
  stepWorld(w,1,undefined,run);if(i%500===0)run=runtime(w);
  if(!refused&&preparing(w)?.animalPreparation?.lines[0]?.gathered){const r=applyCommand(w,{type:'draft',pawnIds:[f.handlerId],enabled:true});expect(r.ok).toBe(false);expect(r.reason).toMatch(/porte quelqu’un/);refused=true;}
 }
 expect(refused).toBe(true);
 expect(departed(w)).toBe(true);
 const away=w.worldGroups!.groups[0]!.state as {animalOwners?:{members:{id:number}[]}};
 expect(away.animalOwners?.members.map(a=>a.id)).toContain(f.animalId);
 expect(validateWorld(w)).toEqual([]);
 const old=camp(583),ow=old.world;expect(applyCommand(ow,start(old)).ok).toBe(true);
 const orun=runtime(ow);for(let i=0;i<3;i++)stepWorld(ow,1,undefined,orun);
 sleep(ow,old.animalId);for(let i=0;i<5;i++)stepWorld(ow,1,undefined,orun);
 expect(preparing(ow)).toBeUndefined();
},600_000);

test('a forming member can be drafted, moved and released; the caravan waits and then leaves; before 584 the draft is refused',()=>{
 const f=camp(SCHEMA_VERSION),w=f.world;
 expect(applyCommand(w,start(f)).ok).toBe(true);
 let run=runtime(w);for(let i=0;i<3;i++)stepWorld(w,1,undefined,run);
 const g=preparing(w)!;
 const drafted=applyCommand(w,{type:'draft',pawnIds:[f.handlerId],enabled:true});expect(drafted.ok,drafted.reason).toBe(true);
 const p=w.pawns.find(p=>p.id===f.handlerId)!;
 const moved=applyCommand(w,{type:'draft-move',pawnIds:[p.id],target:{x:4,z:4},queue:false});expect(moved.ok,moved.reason).toBe(true);
 for(let i=0;i<60;i++)stepWorld(w,1,undefined,run);
 expect(preparing(w)).toBe(g);expect(p.draft).toBeTruthy();
 expect(validateWorld(w)).toEqual([]);
 const raw=serializeCampaign(w);expect(serializeCampaign(deserializeCampaign(raw))).toBe(raw);
 expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:false}).ok).toBe(true);
 for(let i=0;i<4000&&!departed(w);i++){stepWorld(w,1,undefined,run);if(i%500===0)run=runtime(w);}
 expect(departed(w)).toBe(true);expect(validateWorld(w)).toEqual([]);
 const old=camp(583),ow=old.world;expect(applyCommand(ow,start(old)).ok).toBe(true);
 const r=applyCommand(ow,{type:'draft',pawnIds:[old.handlerId],enabled:true});expect(r.ok).toBe(false);
},600_000);

test('a domestic animal struck by a mechanoid keeps it as its melee threat in a valid save from 584',()=>{
 for(const version of [SCHEMA_VERSION,583]){
  const f=camp(version),w=f.world,dog=w.wildlife!.animals.find(a=>a.id===f.animalId)!;
  dog.health??=createAnimalMedicalRecord256(w,dog);
  // Declared machine beside the dog, as emp-save-v273 declares its scyther.
  const mech:Mechanoid={id:w.nextId++,mechKind:'scyther',x:dog.x+1,z:dog.z,state:'idle',path:[],heading:0,moveCooldown:0,planCooldown:0};w.mechanoids=[mech];
  const tool=mechanoidMeleeTools(mech)[0]!,core=Math.floor(effectiveCore297(w));
  // A miss still registers the melee threat (Pawn_MindState.meleeThreat).
  let rng=1;do {mech.melee={order:{targetId:dog.id,startedDowned:false}} as Mechanoid['melee'];strikeLivingTarget(w,mech,dog,tool,core,{rng:rng++});}while(dog.threat?.targetId!==mech.id&&rng<50);
  expect(dog.threat?.targetId).toBe(mech.id);
  const errors=validateWildlife(w,version,new Set()).filter(e=>e.includes('animal melee threat'));
  expect(errors.length).toBe(version===583?1:0);
 }
});

test('an eating dog joins a forming caravan and stops its meal, as Core ends lord pawns jobs; before 584 it was refused',()=>{
 for(const version of [SCHEMA_VERSION,583]){
  const f=camp(version),w=f.world,dog=w.wildlife!.animals.find(a=>a.id===f.animalId)!;
  // Declared preparation: the dog is eating from the other meal pile.
  const meal=w.piles.find(p=>p.item==='survival-meal'&&p.id!==f.food.id)??f.food;
  Object.assign(dog,{state:'eating',meal:{kind:'pile',id:meal.id,quantity:1,progress:0},path:[]});
  const r=applyCommand(w,start(f));
  if(version===583){expect(r.ok).toBe(false);expect(r.reason).toMatch(/terminer son déplacement/);continue;}
  expect(r.ok,r.reason).toBe(true);expect(dog.meal).toBeUndefined();expect(dog.state).toBe('idle');
  let run=runtime(w);for(let i=0;i<4000&&!departed(w);i++){stepWorld(w,1,undefined,run);if(i%500===0)run=runtime(w);}
  expect(departed(w)).toBe(true);expect(validateWorld(w)).toEqual([]);
 }
},600_000);

// Declared preparation: three colonists of deconstructionCamp and a Labrador
// made by the same fresh constructor as animal-hauling-v459.
function crew(){
 const w=deconstructionCamp(3,48);initialWorldRegistry(w);
 const [a,b,c]=w.pawns;Object.assign(a!,{x:20,z:24});Object.assign(b!,{x:24,z:28});Object.assign(c!,{x:28,z:24});
 for(const p of w.pawns){p.path=[];p.state='idle';delete p.motion;p.priorities.handle=1;}
 const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256.LabradorRetriever,id:w.nextId,cell:{x:22,z:22},tick:w.tick,random:new WorldGenerationRandom(w.seed)});
 if(made.status!=='ready')throw Error('Declared Labrador construction blocked: '+made.reason);
 const dog=made.animal;w.nextId++;delete dog.health;dog.domestic={since:w.tick,care:'herbal',tameness:5,nextDecay:w.tick+TAMENESS_DECAY};
 enableWildlife(w,0);w.wildlife!.animals.push(dog);
 addMaterial(w,'food',6,{type:'ground',x:24,z:24},'survival-meal');
 expect(applyCommand(w,{type:'planet-adopt'}).ok).toBe(true);
 expect(applyCommand(w,{type:'area',action:'home',from:{x:22,z:22},to:{x:26,z:26}}).ok).toBe(true);
 const food=w.piles.find(p=>p.item==='survival-meal')!;
 const go=():Command=>({type:'group-start',originMapId:0,memberIds:w.pawns.map(p=>p.id),animalIds:[dog.id],sources:[{pileId:food.id,quantity:3}],destination:52});
 return {w,dog,go};
}

test('a carried dog and a downed colonist never share a carrier; the save stays valid and the caravan leaves',()=>{
 const {w,dog,go}=crew();const r=applyCommand(w,go());expect(r.ok,r.reason).toBe(true);
 let run=runtime(w);for(let i=0;i<3;i++)stepWorld(w,1,undefined,run);
 sleep(w,dog.id);for(let i=0;i<3;i++)stepWorld(w,1,undefined,run);
 const g=preparing(w)!;expect(g).toBeDefined();const line=g.animalPreparation!.lines[0]!;expect(line.mode).toBe('carry');
 // The dog's carrier is knocked out in turn: the dog goes to a member who carries nothing.
 const first=w.pawns.find(p=>p.id===line.handlerId)!;first.health=createMedicalRecord(w.tick);expect(administerAnesthetic(first.health,()=>.5)).toBe(true);
 for(let i=0;i<3;i++)stepWorld(w,1,undefined,run);
 expect(preparing(w)).toBe(g);
 const row=g.humanPreparation!.passengers.find(r=>r.pawnId===first.id)!;expect(row).toBeDefined();
 expect(row.carrierId).not.toBe(g.animalPreparation!.lines[0]!.handlerId);expect(g.animalPreparation!.lines[0]!.handlerId).not.toBe(first.id);
 expect(validateWorld(w)).toEqual([]);
 for(let i=0;i<6000&&!departed(w);i++){stepWorld(w,1,undefined,run);if(i%500===0){run=runtime(w);expect(validateWorld(w)).toEqual([]);}}
 expect(departed(w)).toBe(true);expect(validateWorld(w)).toEqual([]);
},600_000);

test('a dog fleeing during the loading is waited for; a slaughter designation still cancels',()=>{
 const f=camp(SCHEMA_VERSION),w=f.world;expect(applyCommand(w,start(f)).ok).toBe(true);
 let run=runtime(w);let g=preparing(w)!;
 for(let i=0;i<2000&&g.phase!=='loading';i++)stepWorld(w,1,undefined,run);
 expect(g.phase).toBe('loading');
 const dog=w.wildlife!.animals.find(a=>a.id===f.animalId)!;
 Object.assign(dog,{flee:{danger:{x:dog.x+2,z:dog.z},until:w.tick+200}});
 for(let i=0;i<20;i++)stepWorld(w,1,undefined,run);
 expect(preparing(w)).toBe(g);expect(validateWorld(w)).toEqual([]);
 for(let i=0;i<6000&&!departed(w);i++){stepWorld(w,1,undefined,run);if(i%500===0)run=runtime(w);}
 expect(departed(w)).toBe(true);
 const s=camp(SCHEMA_VERSION),sw=s.world;expect(applyCommand(sw,start(s)).ok).toBe(true);
 const srun=runtime(sw);stepWorld(sw,1,undefined,srun);
 sw.wildlife!.animals.find(a=>a.id===s.animalId)!.domestic!.slaughter=true;
 for(let i=0;i<3;i++)stepWorld(sw,1,undefined,srun);
 expect(preparing(sw)).toBeUndefined();
},600_000);
