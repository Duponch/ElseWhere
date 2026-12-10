import {expect,test} from 'vitest';
import {stepWorld} from '../src/sim/engine.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';
import {constructFreshInitialWildAnimal256} from '../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../src/sim/initial-animal-data-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {TAMENESS_DECAY} from '../src/sim/animal-handling.ts';
import {registryCamp,startOne} from './helpers/world-maps-v255.ts';
import {registeredMap,flushRegisteredMap} from '../src/sim/world-map-context.ts';
import {bestInventoryFood567} from '../src/sim/inventory-food-567.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import type {ItemId} from '../src/sim/items.ts';
import {ticksUntilRot} from '../src/sim/food-preservation.ts';
import {SCHEMA_VERSION,TICKS_PER_DAY,type MaterialPile,type Pawn,type World} from '../src/sim/types.ts';

// Declared finite camp (medicalCamp): one colonist, no stockpile. Food piles
// are placed as declared preparation; eating itself is played by stepWorld.
// The current schema (567 and later keep this rule); older ones as named.
function camp(version:number=SCHEMA_VERSION){
 const w=medicalCamp(1);(w as {schemaVersion:number}).schemaVersion=version;
 w.piles=w.piles.filter(p=>p.kind!=='food');
 const p=w.pawns[0]!;p.hunger=20;p.needCooldown=0;p.planCooldown=0;
 return {w,p};
}
const give=(w:World,p:{id:number},item:ItemId,quantity:number):MaterialPile=>{addMaterial(w,'food',quantity,{type:'inventory',pawnId:p.id},item);return w.piles.at(-1)!;};
const drop=(w:World,x:number,z:number,item:ItemId,quantity:number):MaterialPile=>{addMaterial(w,'food',quantity,{type:'ground',x,z},item);return w.piles.at(-1)!;};
const decide=(w:World,p:Pawn)=>{for(let i=0;i<40&&p.need?.kind!=='eat';i++)stepWorld(w,1);return p.need?.kind==='eat'?p.need:undefined;};
const eatAll=(w:World,p:Pawn)=>{for(let i=0;i<4000&&p.need?.kind==='eat';i++){stepWorld(w,1);if(i%97===0)expect(validateWorld(w)).toEqual([]);}};

test('a hungry colonist eats a meal from its own inventory when the map has no food (FoodUtility, canUseInventory)',()=>{
 const {w,p}=camp(),pem=give(w,p,'pemmican',30);
 const need=decide(w,p);expect(need?.sourcePileId).toBe(pem.id);expect(p.path).toEqual([]);
 const before=p.hunger;eatAll(w,p);
 expect(p.need).toBeNull();expect(p.hunger).toBeGreaterThan(before);expect(pem.quantity).toBeLessThan(30);expect(pem.owner).toEqual({type:'inventory',pawnId:p.id});
 // Before schema 567 the same colonist never touches its inventory.
 const old=camp(566);give(old.w,old.p,'pemmican',30);expect(decide(old.w,old.p)).toBeUndefined();
});

test('map food competes with the inventory meal at -32 optimality',()=>{
 // Fine meal 6 cells away: 56-6=50 beats pemmican 6-32=-26.
 {const {w,p}=camp(),pem=give(w,p,'pemmican',30),fine=drop(w,p.x+6,p.z,'fine-meal',1);
  expect(decide(w,p)?.sourcePileId).toBe(fine.id);expect(pem.quantity).toBe(30);}
 // Raw rice next to the colonist: -82-1 loses to the pemmican.
 {const {w,p}=camp(),pem=give(w,p,'pemmican',30);drop(w,p.x+1,p.z,'rice',20);
  expect(decide(w,p)?.sourcePileId).toBe(pem.id);}
});

test('raw food in the inventory is a last resort; map food comes first',()=>{
 {const {w,p}=camp(),rice=give(w,p,'rice',20);
  expect(decide(w,p)?.sourcePileId).toBe(rice.id);}
 {const {w,p}=camp();give(w,p,'rice',20);const ground=drop(w,p.x+4,p.z,'rice',20);
  expect(decide(w,p)?.sourcePileId).toBe(ground.id);}
});

test('a fresh inventory meal close to rotting is eaten before any map food',()=>{
 const {w,p}=camp(),meal=give(w,p,'simple-meal',1),fine=drop(w,p.x+1,p.z,'fine-meal',1);
 // Declared condition: the simple meal rots within half a day.
 // Core's 30 000 ticks are 3 000 Elsewhere ticks (one Elsewhere tick is ten).
 expect(meal.rot).toBeDefined();meal.rot!.progress=ticksUntilRot(meal,w.tick)-2_000;meal.rot!.atTick=w.tick;
 expect(ticksUntilRot(meal,w.tick)).toBeLessThan(TICKS_PER_DAY/2);expect(ticksUntilRot(meal,w.tick)).toBeGreaterThan(0);
 // Map optimality would prefer the adjacent fine meal; spoilage decides first.
 expect(decide(w,p)?.sourcePileId).toBe(meal.id);
});

test('without any other food, a colonist walks to a pack animal and takes its meal',()=>{
 const {w,p}=camp();
 const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256.Muffalo,id:w.nextId,cell:{x:p.x+5,z:p.z},tick:w.tick,random:new WorldGenerationRandom(w.seed+1)});
 if(made.status!=='ready')throw Error(made.reason);const a=made.animal;w.nextId++;
 a.domestic={since:w.tick,care:'herbal',tameness:5,nextDecay:w.tick+TAMENESS_DECAY};a.state='idle';a.path=[];
 w.wildlife??={profile:'temperate-hares-v1',rng:1,animals:[],eatenPlants:0,eatenNutrition:0,eatenItems:0};w.wildlife.animals.push(a);
 const pem=give(w,a,'pemmican',40);
 const need=decide(w,p);expect(need?.sourcePileId).toBe(pem.id);expect(need?.phase).toBe('pickup');expect(p.path.length).toBeGreaterThan(0);
 // A save on the way to the animal reloads; a 566 save cannot hold this task.
 const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
 expect(()=>deserializeWorld(asOldSchema(raw,566))).toThrow();
 for(let i=0;i<400&&need===p.need&&need.phase==='pickup';i++)stepWorld(w,1);
 expect(pem.quantity).toBeLessThan(40);expect(pem.owner).toEqual({type:'inventory',pawnId:a.id});
 expect(w.piles.some(i=>i.owner.type==='pawn'&&i.owner.pawnId===p.id&&i.item==='pemmican')).toBe(true);
});

test('the meal taken from the inventory is in hands at once and saves; schema 566 migrates by number only',()=>{
 const {w,p}=camp();give(w,p,'pemmican',30);const need=decide(w,p)!;expect(need.phase).toBe('choose-spot');
 expect(w.piles.find(i=>i.id===need.carryPileId)?.owner).toEqual({type:'pawn',pawnId:p.id});
 const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
 const {w:fresh}=camp();const clean=serializeWorld(fresh);
 expect(serializeWorld(deserializeWorld(asOldSchema(clean,566)))).toBe(asNumberOnly(clean,566));
});

test('a member of a forming caravan does not eat goods in its inventory (adaptation: loading is recounted at departure)',()=>{
 const root=registryCamp(),{person}=startOne(root),map=registeredMap(root,root.worldMaps!.rootMapId!)!;
 addMaterial(map,'food',30,{type:'inventory',pawnId:person.id},'pemmican');const pem=map.piles.at(-1)!;flushRegisteredMap(map);
 expect(bestInventoryFood567(map,person.id,person,['pemmican'],true)).toBeUndefined();
 const run=new GroupCampaignRuntime256(createGroupCampaignGeometry256(root),new GroupCaravanPhysical256());run.bootstrap(root);
 person.hunger=5;person.needCooldown=0;
 for(let i=0;i<40&&person.need?.kind!=='eat';i++)stepWorld(root,1,undefined,run);
 expect(person.need?.kind==='eat'&&person.need.sourcePileId===pem.id).toBe(false);expect(pem.quantity).toBe(30);
});
