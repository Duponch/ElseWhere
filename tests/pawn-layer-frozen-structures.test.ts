import {expect,test} from 'vitest';
import {bedSlotCell} from '../src/sim/bed-slots';
import type {Structure,World} from '../src/sim/types';
import {PawnLayer} from '../src/render/PawnLayer';
import {clearGroup} from '../src/render/primitives';
import {deconstructionCamp} from './scenarios/deconstruction';

/** Every instance attribute the colonist layer wrote for this World. */
function drawn(world:World):Record<string,number[]> {
  const layer=new PawnLayer();
  try{
    layer.update(world,1,true);
    return Object.fromEntries(Object.entries(layer.feedbackSource!.attributes).map(([name,attribute])=>[name,Array.from(attribute.array as ArrayLike<number>)]));
  }finally{clearGroup(layer.group);}
}

test('colonists find their bed in the frozen structures of a published World as in an open array',()=>{
  const world=deconstructionCamp(),sleeper=world.pawns[0]!;
  const bed=(id:number,x:number,z:number,orientation:Structure['orientation']):Structure=>({id,kind:'bed',x,z,orientation,footprint:'standard',material:'wood'});
  const first=bed(world.nextId++,10,10,1),second=bed(world.nextId++,14,12,2);
  world.structures=[...world.structures,first,{id:world.nextId++,kind:'wall',x:20,z:20,orientation:0,footprint:'standard',material:'wood'},second];
  const head=bedSlotCell(second,0)!;Object.assign(sleeper,head);sleeper.bedId=second.id;sleeper.motion=null;sleeper.state='sleeping';
  sleeper.need={kind:'sleep',phase:'sleep',bedId:second.id,target:head};
  const open=drawn(world);
  // The bed raises and turns the sleeper: without it the result differs.
  expect(drawn({...world,structures:world.structures.filter(s=>s.kind!=='bed')})).not.toEqual(open);
  const frozen={...world,structures:Object.freeze([...world.structures]) as Structure[]};
  expect(drawn(frozen)).toEqual(open);
  // The frozen array of the next World, its beds in another order, is read for itself.
  const next={...world,structures:Object.freeze([second,...world.structures.filter(s=>s!==second)]) as Structure[]};
  expect(drawn(next)).toEqual(open);
});
