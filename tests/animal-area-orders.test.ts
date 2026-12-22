import {expect,test} from 'vitest';
import {applyCommand} from '../src/sim/engine.ts';
import {huntingCamp} from './scenarios/hunting.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {queryArea} from '../src/sim/designation.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {isHuntingWeapon} from '../src/sim/hunting.ts';
import {nativeBulkOrderCommands} from '../src/ui3d/native-architect-orders.ts';
import {ORDERS_PALETTE_ORDER,toolDefinitions} from '../src/ui3d/native-catalog.ts';
import type {AreaAction,World} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';

const valid=(w:World)=>expect(validateWorld(w)).toEqual([]);
const area=(w:World,action:AreaAction,x0=2,z0=2,x1=12,z1=12)=>applyCommand(w,{type:'area',action,from:{x:x0,z:z0},to:{x:x1,z:z1}});
/** Two hares, a grizzly bear and two farm animals in one 11×11 rectangle, a third hare outside. */
function herd(){
  const w=huntingCamp(),model=w.wildlife!.animals[0]!;w.resources=[];w.jobs=[];
  w.pawns.forEach((p,i)=>{Object.assign(p,{x:20+i,z:20});});
  const make=(species:WildAnimal['species'],x:number,z:number):WildAnimal=>({...structuredClone(model),id:w.nextId++,species,sex:'female',ageTicks:adultAgeTicks(species),x,z});
  const hares=[make('hare',4,4),make('hare',5,6)],bear=make('grizzly-bear',8,8),cow=make('cow',10,4),sheep=make('sheep',11,5),far=make('hare',20,5);
  for(const a of [cow,sheep])a.domestic={since:w.tick,care:'none',tameness:5,nextDecay:w.tick+45000,lastTraining:w.tick,productFullness:0};
  w.wildlife={...w.wildlife!,animals:[...hares,bear,cow,sheep,far]};w.events=[];
  return {w,hares,bear,cow,sheep,far};
}
const said=(w:World,part:string)=>w.events.filter(e=>e.message.includes(part)).length;

test('a rectangle hunts every wild animal inside it, tames replace hunts and the reverse, as RemoveAllDesignationsOn',()=>{
  const {w,hares,bear,cow,far}=herd(),wild=[...hares,bear].map(a=>a.id);
  const query=queryArea(w,{type:'area',action:'hunt',from:{x:2,z:2},to:{x:12,z:12}});
  expect(query.ok&&query.cells).toEqual([4*32+4,6*32+5,8*32+8]);
  expect(area(w,'hunt')).toMatchObject({ok:true,affected:3,skipped:118});
  expect(w.hunting!.targets).toEqual(wild);expect(w.hunting!.targets).not.toContain(cow.id);expect(w.hunting!.targets).not.toContain(far.id);
  expect(area(w,'hunt')).toMatchObject({ok:false,code:'missing-target'});
  expect(area(w,'tame')).toMatchObject({ok:true,affected:3});
  expect(w.hunting!.targets).toEqual([]);expect([...hares,bear].every(a=>a.taming?.designated)).toBe(true);
  expect(applyCommand(w,{type:'hunt',animalId:bear.id,enabled:true}).ok).toBe(true);
  expect(bear.taming!.designated).toBe(false);expect(hares[0]!.taming!.designated).toBe(true);
  expect(deserializeWorld(serializeWorld(w)).hunting!.targets).toEqual([bear.id]);
});

test('warnings come once per kind: revenge when harmed or on a failed attempt, missing hunter, unskilled handler',()=>{
  const {w,hares,bear}=herd();
  for(const p of w.pawns){p.priorities.hunt=0;p.priorities.handle=1;p.skills.animals={level:3,xp:0} as never;}
  area(w,'hunt');
  expect(said(w,'Aucun colon n’est affecté à la chasse.')).toBe(1);
  expect(said(w,'de chances d’attaquer en cas de blessure')).toBe(1);
  w.events=[];area(w,'tame');
  expect(said(w,'Personne ne sait apprivoiser')).toBe(2);
  expect(said(w,'si l’apprivoisement échoue')).toBe(1);
  // The same order again says nothing.
  w.events=[];applyCommand(w,{type:'tame',animalId:bear.id,enabled:true});expect(w.events).toEqual([]);
  applyCommand(w,{type:'hunt',animalId:hares[0]!.id,enabled:true});expect(said(w,'Aucun colon n’est affecté')).toBe(1);
});

test('slaughter takes the colony animals only and names the person bonded to one',()=>{
  const {w,hares,cow,sheep}=herd();
  cow.startingPet={bondedPawnId:w.pawns[0]!.id} as never;
  expect(area(w,'slaughter')).toMatchObject({ok:true,affected:2});
  expect([cow,sheep].every(a=>a.domestic!.slaughter)).toBe(true);expect(hares[0]!.domestic).toBeUndefined();
  expect(said(w,`est lié à ${w.pawns[0]!.name} : l’abattre lui causera de la peine.`)).toBe(1);
});

test('the Cancel rectangle and its menu remove the orders of the animals inside',()=>{
  const {w,hares,bear,cow,sheep,far}=herd();
  area(w,'tame');applyCommand(w,{type:'hunt',animalId:bear.id,enabled:true});applyCommand(w,{type:'hunt',animalId:far.id,enabled:true});
  applyCommand(w,{type:'slaughter',animalId:cow.id,enabled:true});applyCommand(w,{type:'release-wild',animalId:sheep.id,enabled:true});
  expect(nativeBulkOrderCommands(w,'cancel')).toHaveLength(6);expect(nativeBulkOrderCommands(w,'hunt')).toHaveLength(2);expect(nativeBulkOrderCommands(w,'tame')).toHaveLength(2);
  expect(area(w,'cancel')).toMatchObject({ok:true,affected:5});
  expect(w.hunting!.targets).toEqual([far.id]);expect(hares.some(a=>a.taming!.designated)).toBe(false);
  expect(cow.domestic!.slaughter).toBeUndefined();expect(sheep.domestic!.release364).toBeUndefined();
  expect(area(w,'cancel')).toMatchObject({ok:false,code:'missing-target'});
  expect(applyCommand(w,{type:'cancel',x:far.x,z:far.z}).ok).toBe(true);expect(w.hunting!.targets).toEqual([]);
});

test('an exploding or EMP weapon does not hunt, as HasHuntingWeapon',()=>{
  for(const item of ['revolver','short-bow','pila','sniper-rifle'])expect(isHuntingWeapon(item),item).toBe(true);
  for(const item of ['emp-launcher','frag-grenades','molotovs','triple-rocket-launcher','plasteel-knife',undefined])expect(isHuntingWeapon(item),String(item)).toBe(false);
});

test('the Orders palette follows the order of Core',()=>{
  const orders=toolDefinitions.filter(t=>t.category==='orders'&&t.id!=='select').map(t=>t.id);
  expect([...ORDERS_PALETTE_ORDER].sort()).toEqual([...orders].sort());
  valid(herd().w);
});
