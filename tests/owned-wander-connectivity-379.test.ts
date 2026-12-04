import {expect,test} from 'vitest';
import {createWorld} from '../src/sim/engine.ts';
import {newDoorState} from '../src/sim/door-rules.ts';
import {candidatePageWork379} from '../src/sim/candidate-page-connectivity-379.ts';
import {withPileIndexScope} from '../src/sim/pile-index.ts';
import {withJournalTerrainReadScope} from '../src/sim/terrain-read-scope.ts';
import {animalNavigation} from '../src/sim/wildlife-navigation.ts';
import type {Structure} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';

test('owned wander connectivity tracks the door and leaves exact weighted paths and ties',()=>{
  const world=createWorld(42,40,40);
  world.tiles=world.tiles.map(()=>({terrain:'grass'}));
  const door=newDoorState(world.tick);
  world.structures=Array.from({length:world.height},(_,z):Structure=>({
    id:world.nextId++,kind:z===20?'door':'wall',x:20,z,orientation:0,footprint:'legacy-single',material:'wood',
    ...(z===20?{door}:{}),
  }));
  const animal={id:world.nextId++,species:'hare',x:2,z:20,state:'idle'} as WildAnimal;
  const targets=[{x:38,z:20},{x:17,z:24},{x:19,z:20}];
  const read=(origin:WildAnimal)=>withPileIndexScope(()=>{
    const search=animalNavigation(world).idleWanderSearch(origin);
    try{
      const reachable=targets.map(target=>search.canReach(target));
      const path=search.pathTo(targets[1]!);
      return {reachable,path,after:search.pathTo(targets[0]!)};
    }finally{search.release();}
  });
  const owner={};
  for(const open of [false,true]){
    door.open=open;door.from=Number(open);
    for(const origin of [animal,{...animal,x:20,z:0}]){
      const reference=read(origin),before=candidatePageWork379();
      expect(withJournalTerrainReadScope(owner,()=>read(origin))).toEqual(reference);
      expect(candidatePageWork379().queries).toBeGreaterThan(before.queries);
    }
    expect(read(animal).reachable).toEqual([open,true,true]);
  }
});
