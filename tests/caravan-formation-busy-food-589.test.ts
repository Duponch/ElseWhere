import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {animalHaulingCamp459} from './scenarios/animal-hauling-v459.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {groupSourceChoices} from '../src/sim/group-authority.ts';
import {groupAnimalChoices256} from '../src/sim/group-animal-formation-256.ts';
import {busyFormationAnimal589,interruptBusyFormationAnimal589} from '../src/sim/caravan-busy-animal-589.ts';
import {CARAVAN_ANIMALS_EXIT_SCHEMA_589} from '../src/sim/caravan-animals-exit-589.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type MaterialPile,type World} from '../src/sim/types.ts';
import type {PreparingGroup} from '../src/sim/group-capture.ts';

// The current schema plays the rule (validateWorld reads only the current one).
const NEW=SCHEMA_VERSION,OLD=CARAVAN_ANIMALS_EXIT_SCHEMA_589-1;
const runtime=(w:World)=>{const run=new GroupCampaignRuntime256(createGroupCampaignGeometry256(w),new GroupCaravanPhysical256());run.bootstrap(w);return run;};
const preparing=(w:World):PreparingGroup|undefined=>w.worldGroups?.groups.map(r=>r.state).find((g):g is PreparingGroup=>'manifest'in g);
const valid=(w:World,label:string)=>{const errors=validateWorld(w);expect(errors,`${label}: ${errors.join(' | ')}`).toEqual([]);};
function depart(w:World){
 let rt=runtime(w),departed=false;
 for(let i=0;i<12000&&!departed;i++){stepWorld(w,1,undefined,rt);departed=!preparing(w)&&!!w.worldGroups?.groups.length;if(i%500===0){rt=runtime(w);valid(w,`formation ${w.tick}`);}}
 expect(departed).toBe(true);valid(w,'departed');
 return w.worldGroups!.groups[0]!.state as {items:MaterialPile[]};
}

// Declared preparation: three colonists of a 48² camp; six survival meals in
// the home area were cooked by an incompetent cook (food poison chance 25 %,
// CompFoodPoisonable). Formation and departure are the real commands.
function contaminatedCamp(version:number){
 const w=deconstructionCamp(3,48);initialWorldRegistry(w);(w as {schemaVersion:number}).schemaVersion=version;
 const [a,b,c]=w.pawns;Object.assign(a!,{x:20,z:24});Object.assign(b!,{x:24,z:28});Object.assign(c!,{x:28,z:24});
 for(const p of w.pawns){p.path=[];p.state='idle';delete p.motion;}
 addMaterial(w,'food',6,{type:'ground',x:24,z:24},'survival-meal');
 const meal=w.piles.find(p=>p.item==='survival-meal')!;meal.foodPoison={fraction:.25,cause:'incompetent-cook'};
 expect(applyCommand(w,{type:'planet-adopt'}).ok).toBe(true);
 expect(applyCommand(w,{type:'area',action:'home',from:{x:22,z:22},to:{x:26,z:26}}).ok).toBe(true);
 return {w,meal,start:()=>applyCommand(w,{type:'group-start',originMapId:0,memberIds:w.pawns.map(p=>p.id),animalIds:[],sources:[{pileId:meal.id,quantity:6}],destination:52})};
}

test('a contaminated meal is caravan food from 589 (AllReachableColonyItems never reads CompFoodPoisonable)',()=>{
 const old=contaminatedCamp(OLD);
 expect(groupSourceChoices(old.w).find(c=>c.pile.id===old.meal.id)?.reason).toBe('Provision contaminée.');
 expect(old.start().ok).toBe(false);
 const now=contaminatedCamp(NEW);
 expect(groupSourceChoices(now.w).find(c=>c.pile.id===now.meal.id)?.reason).toBeUndefined();
 const started=now.start();expect(started.ok,started.reason).toBe(true);
 const group=depart(now.w),carried=group.items.filter(p=>p.item==='survival-meal');
 expect(carried.reduce((n,p)=>n+p.quantity,0)).toBe(6);
 for(const p of carried)expect(p.foodPoison).toEqual({fraction:.25,cause:'incompetent-cook'});
 const copy=deserializeWorld(serializeWorld(now.w));expect(serializeWorld(copy)).toBe(serializeWorld(now.w));
},300_000);

// Declared preparation: the V459 camp (one handler, a domestic Labrador); the
// real training order puts the handler in the middle of a training session.
function training(version:number){
 const f=animalHaulingCamp459(),w=f.world;initialWorldRegistry(w);
 expect(applyCommand(w,{type:'animal-training',animalId:f.animal.id,skill:'haul',wanted:true}).ok).toBe(true);
 for(let i=0;i<600&&!(f.handler.animalHandling?.phase==='interact'&&f.handler.animalHandling.progress>0);i++)stepWorld(w);
 expect(f.handler.animalHandling).toMatchObject({kind:'train',phase:'interact',animalId:f.animal.id});
 expect(applyCommand(w,{type:'planet-adopt'}).ok).toBe(true);
 (w as {schemaVersion:number}).schemaVersion=version;
 return {...f,start:()=>applyCommand(w,{type:'group-start',originMapId:0,memberIds:[f.handler.id],animalIds:[f.animal.id],sources:[],destination:52})};
}

test('an animal being trained joins a new caravan from 589; the training ends (CanCasuallyInteractNow)',()=>{
 const old=training(OLD);
 expect(groupAnimalChoices256(old.world).find(c=>c.animal.id===old.animal.id)?.reason).toBe('Cet animal doit terminer son activité ou son danger.');
 expect(old.start().ok).toBe(false);expect(old.handler.animalHandling?.kind).toBe('train');
 const now=training(NEW);
 expect(groupAnimalChoices256(now.world).find(c=>c.animal.id===now.animal.id)?.ok).toBe(true);
 expect(busyFormationAnimal589(now.world,now.animal)).toEqual({haul:false,handlerId:now.handler.id});
 const started=now.start();expect(started.ok,started.reason).toBe(true);
 expect(now.handler.animalHandling).toBeUndefined();
 expect(preparing(now.world)?.animalPreparation?.lines.map(l=>l.animalId)).toEqual([now.animal.id]);
 valid(now.world,'formation started');
 depart(now.world);
},300_000);

test('a hauling animal is admitted from 589 and its haul ends at the formation (EndCurrentJob)',()=>{
 // Prepared: an active local haul record, read by the formation rules only.
 const f=training(NEW),a=f.animal;delete f.handler.animalHandling;
 a.haul={sourcePileId:f.woodId,quantity:5,phase:'pickup',destination:{type:'stockpile',stockpileId:f.world.stockpiles[0]!.id},carryPileId:null,startedAtCore:f.world.tick*10};
 expect(busyFormationAnimal589(f.world,a)).toEqual({haul:true});
 (f.world as {schemaVersion:number}).schemaVersion=OLD;
 expect(groupAnimalChoices256(f.world).find(c=>c.animal.id===a.id)?.reason).toBe('Cet animal doit terminer son transport local.');
 (f.world as {schemaVersion:number}).schemaVersion=NEW;
 expect(groupAnimalChoices256(f.world).find(c=>c.animal.id===a.id)?.ok).toBe(true);
 interruptBusyFormationAnimal589(f.world,a);expect(a.haul).toBeUndefined();
});
