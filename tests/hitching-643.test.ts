/** Schema 643: caravan hitching spot as Core 1.6 (WorkGiver_TakeToPen with
 * GetHitchingPostAnimalShouldBeTakenTo, JobDriver_RopeRoamerToHitchingPost,
 * JobDriver_Unrope, Pawn_RopeTracker). Prepared yard, real transitions. */
import {expect,test} from 'vitest';
import {createWorld,stepWorld} from '../src/sim/engine.ts';
import {attachGeneratedAnimalGrowth256} from '../src/sim/animal-growth-runtime-256.ts';
import {adultAgeTicks,animalNutritionMax} from '../src/sim/animal-life.ts';
import {TAMENESS_DECAY} from '../src/sim/animal-handling.ts';
import {invalidateAnimalPens} from '../src/sim/animal-pens.ts';
import {newDoorState} from '../src/sim/door-rules.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {reconcileRopes643,ropeCancelledFormation643} from '../src/sim/hitching-643.ts';
import type {PreparingGroup} from '../src/sim/group-capture.ts';
import {ROPED_NEED_RADIUS643,ROPED_WANDER_RADIUS643} from '../src/sim/hitching-state-643.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import type {Cell,Structure,World} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';

/** One handler, muffalo outside, hitching spots and optionally a pen. */
function yard(animals:Cell[],options:{spots?:Cell[];pen?:boolean}={}){
  const world=createWorld(643,26,26),handler=world.pawns[0]!;
  world.pawns=[handler];
  world.tiles=world.tiles.map(()=>({terrain:'grass'}));world.resources=[];world.jobs=[];world.structures=[];world.piles=[];world.stockpiles=[];world.growingZones=[];
  refreshStock(world);Object.assign(handler,{x:3,z:3,path:[],hunger:100,rest:100});
  for(const work of Object.keys(handler.priorities) as (keyof typeof handler.priorities)[])handler.priorities[work]=0;
  handler.priorities.handle=1;handler.skills.animals={level:10,xp:0,dailyXp:0,passion:0};
  const add=(kind:Structure['kind'],x:number,z:number):Structure=>{
    const s:Structure={id:world.nextId++,kind,x,z,orientation:0,footprint:'standard',...kind==='caravan-packing-spot'?{}:{material:'wood' as const}};
    if(kind==='door')s.door=newDoorState(world.tick);
    if(kind==='pen-marker')s.pen={accepted:['muffalo']};
    world.structures.push(s);return s;
  };
  let marker:Structure|undefined;
  if(options.pen){
    for(let z=8;z<=16;z++)for(let x=14;x<=20;x++)if(x===14||x===20||z===8||z===16)add(x===14&&z===12?'door':'wall',x,z);
    marker=add('pen-marker',17,12);
  }
  const spots=(options.spots??[{x:12,z:20}]).map(c=>add('caravan-packing-spot',c.x,c.z));
  const list=animals.map(c=>{
    const a:WildAnimal={id:world.nextId++,species:'muffalo',sex:'female',x:c.x,z:c.z,ageTicks:adultAgeTicks('muffalo')+6000,food:0,rest:1,state:'idle',path:[],nextDecision:world.tick+1};
    attachGeneratedAnimalGrowth256(a,world.tick*10,world.schemaVersion);a.food=Math.fround(animalNutritionMax(a)*.8);
    a.domestic={since:world.tick,care:'herbal',tameness:5,nextDecay:world.tick+TAMENESS_DECAY,productFullness:0};
    return a;
  });
  world.wildlife={profile:'temperate-hares-v1',rng:643,animals:list,eatenPlants:0,eatenItems:0,eatenNutrition:0};
  invalidateAnimalPens(world);
  return {world,handler,animals:list,spots,marker};
}
function until(world:World,done:()=>boolean,limit=900){
  for(let i=0;i<limit&&!done();i++)stepWorld(world);
  expect(done(),JSON.stringify({tick:world.tick,h:world.pawns[0]&&{x:world.pawns[0].x,z:world.pawns[0].z,s:world.pawns[0].state,t:world.pawns[0].animalHandling},a:world.wildlife?.animals.map(a=>({id:a.id,x:a.x,z:a.z,s:a.state,r:a.domestic?.rope643}))})).toBe(true);
}

test('with no pen, a handler ropes the muffalo to the closest hitching spot and leaves them roped there',()=>{
  const {world,handler,animals,spots}=yard([{x:6,z:4},{x:8,z:6}],{spots:[{x:22,z:22},{x:12,z:20}]});
  expect(validateWorld(world)).toEqual([]);
  until(world,()=>handler.animalHandling?.kind==='lead');
  // The closest spot by Manhattan distance from the first animal (6,4): (12,20).
  expect(handler.animalHandling).toMatchObject({kind:'lead',hitch643:true,markerId:spots[1]!.id});
  // RopeRoamerToHitchingPost never assigns a pen.
  expect(animals[0]!.domestic?.penMarkerId).toBeUndefined();
  until(world,()=>animals.every(a=>a.domestic?.rope643?.spotId===spots[1]!.id)&&!handler.animalHandling);
  for(const a of animals){
    expect(a.domestic!.rope643).toEqual({x:12,z:20,spotId:spots[1]!.id});
    // HasRopeeArrived looks at the handler (2 cells of the spot); the followers are on the 8-cell rope.
    expect(Math.max(Math.abs(a.x-12),Math.abs(a.z-20))).toBeLessThanOrEqual(10);
  }
  expect(validateWorld(world)).toEqual([]);
  // Roped animals wander around the spot (JobGiver_WanderRoped, radius 6) and no handler re-ropes them.
  for(let i=0;i<600;i++){
    stepWorld(world);
    expect(handler.animalHandling).toBeUndefined();
    // Once back on the spot, the wander stays within its radius 6.
    if(i>300)for(const a of animals)expect((a.x-12)**2+(a.z-20)**2).toBeLessThanOrEqual((ROPED_WANDER_RADIUS643+2)**2);
  }
  expect(ROPED_NEED_RADIUS643).toBe(8);
});

test('a pen comes first: with a usable pen the handler leads to the pen, not the hitching spot',()=>{
  const {world,handler,marker}=yard([{x:6,z:4}],{pen:true});
  until(world,()=>handler.animalHandling?.kind==='lead');
  expect(handler.animalHandling!.hitch643).toBeUndefined();
  expect(handler.animalHandling!.markerId).toBe(marker!.id);
});

test('an animal roped to a spot without hitching post is unroped (JobDriver_Unrope), 30 ticks of work',()=>{
  const {world,handler,animals}=yard([{x:6,z:4}],{spots:[]});
  animals[0]!.domestic!.rope643={x:6,z:4};
  expect(validateWorld(world)).toEqual([]);
  until(world,()=>handler.animalHandling?.kind==='unrope643');
  until(world,()=>animals[0]!.domestic?.rope643===undefined);
  expect(handler.animalHandling?.kind).toBe('unrope643');
  expect(handler.animalHandling?.phase).toBe('interact');
  // Checkpoint during the work: the rest of the job replays identically.
  expect(validateWorld(world)).toEqual([]);
  const copy=deserializeWorld(serializeWorld(world));
  until(world,()=>!handler.animalHandling,20);
  while(copy.tick<world.tick)stepWorld(copy);
  expect(serializeWorld(copy)).toBe(serializeWorld(world));
});

test('the rope breaks when the animal is downed or its hitching spot is removed (Pawn_RopeTracker.RopingTick)',()=>{
  const {world,animals,spots}=yard([{x:12,z:20},{x:13,z:20}],{spots:[{x:12,z:20}]});
  for(const a of animals)a.domestic!.rope643={x:12,z:20,spotId:spots[0]!.id};
  expect(validateWorld(world)).toEqual([]);
  animals[0]!.state='downed';reconcileRopes643(world);
  expect(animals[0]!.domestic!.rope643).toBeUndefined();
  expect(animals[1]!.domestic!.rope643).toBeDefined();
  world.structures=world.structures.filter(s=>s.id!==spots[0]!.id);reconcileRopes643(world);
  expect(animals[1]!.domestic!.rope643).toBeUndefined();
});

test('a save in the middle of a hitching lead resumes the same ticks',()=>{
  const {world,handler,animals}=yard([{x:6,z:4},{x:8,z:6}]);
  until(world,()=>handler.animalHandling?.kind==='lead'&&(handler.animalHandling.ropees?.length??0)===2&&handler.animalHandling.ropeUntil377===undefined);
  expect(validateWorld(world)).toEqual([]);
  const copy=deserializeWorld(serializeWorld(world));
  until(world,()=>animals.every(a=>!!a.domestic?.rope643)&&!handler.animalHandling);
  while(copy.tick<world.tick)stepWorld(copy);
  expect(serializeWorld(copy)).toBe(serializeWorld(world));
});

test('below schema 643 a rope to a spot, a hitching lead and an unroping are refused and removed by asOldSchema',()=>{
  const {world,handler,animals,spots}=yard([{x:6,z:4},{x:12,z:20}]);
  animals[1]!.domestic!.rope643={x:12,z:20,spotId:spots[0]!.id};
  handler.animalHandling={animalId:animals[0]!.id,kind:'lead',markerId:spots[0]!.id,hitch643:true,phase:'approach',sourcePileId:0,carryPileId:null,quantity:0,step:0,progress:0};
  expect(validateWorld(world)).toEqual([]);
  const raw=JSON.parse(serializeWorld(world)) as Record<string,unknown>;raw.schemaVersion=642;
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  const old=deserializeWorld(asOldSchema(serializeWorld(world),642));
  expect(old.wildlife!.animals.every(a=>a.domestic?.rope643===undefined)).toBe(true);
  expect(old.pawns[0]!.animalHandling).toBeUndefined();
  // An unroping task, too.
  handler.animalHandling={animalId:animals[1]!.id,kind:'unrope643',phase:'approach',sourcePileId:0,carryPileId:null,quantity:0,step:0,progress:0};
  expect(validateWorld(world)).toEqual([]);
  const raw2=JSON.parse(serializeWorld(world)) as Record<string,unknown>;raw2.schemaVersion=642;
  expect(()=>deserializeWorld(JSON.stringify(raw2))).toThrow();
  expect(deserializeWorld(asOldSchema(serializeWorld(world),642)).pawns[0]!.animalHandling).toBeUndefined();
  // A rope naming a structure that is not a hitching spot is refused.
  animals[1]!.domestic!.rope643={x:12,z:20,spotId:handler.id};
  expect(validateWorld(world).length).toBeGreaterThan(0);
});

test('a cancelled formation leaves the gathered roamers roped at the meeting point (GatherAnimals.ProcessArrivedRopee)',()=>{
  const {world,animals,spots}=yard([{x:12,z:21},{x:4,z:4}],{spots:[{x:12,z:20}]});
  const lines=animals.map(a=>({animalId:a.id,mode:'lead',gathered:true}));
  const group={phase:'loading',rendezvous:{x:12,z:20},animalPreparation:{lines}} as unknown as PreparingGroup;
  ropeCancelledFormation643(world,group,()=>true);
  // Only the animal waiting within 2 cells of the meeting point is roped, to the hitching spot there.
  expect(animals[0]!.domestic!.rope643).toEqual({x:12,z:20,spotId:spots[0]!.id});
  expect(animals[1]!.domestic!.rope643).toBeUndefined();
  // Without a hitching spot at the meeting point the rope names no spot, and a handler later unropes it.
  const other={phase:'loading',rendezvous:{x:4,z:5},animalPreparation:{lines}} as unknown as PreparingGroup;
  ropeCancelledFormation643(world,other,()=>true);
  expect(animals[1]!.domestic!.rope643).toEqual({x:4,z:5});
  expect(validateWorld(world)).toEqual([]);
});
