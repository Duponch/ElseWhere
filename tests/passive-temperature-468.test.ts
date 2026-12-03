import {expect,test} from 'vitest';
import {advanceWorldCore297} from '../src/sim/engine';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {advancePassiveTemperature468,advanceTemperature,outdoorTemperature,reconcileTemperature} from '../src/sim/temperature';
import {newCampfireFuel} from '../src/sim/fuel';
import type {World} from '../src/sim/types';
import {asOldSchema} from './scenarios/old-schema';
import {environmentCadenceRoom468 as room,environmentCadenceClock468 as clock} from './scenarios/environment-cadence';

test('468 passive exchange commits at physical Core7 and127, survives partial-phase reload, and leaves macro sources active',()=>{
  const w=room(),layout=reconcileTemperature(w),shape=layout.rooms[0]!,old=5;
  // Independent mean-wall/thin-roof model oracle; only its cadence changes.
  const expected=(outside:number,temperature:number)=>temperature+(outside-temperature)*.00005*120
    +shape.equalize.reduce((sum,i)=>sum+(layout.indices[i]===-2?(outside-temperature)/2:outside-temperature)*.00017*120/shape.cells.length,0);
  for(let core=1;core<=6;core++){const result=advanceWorldCore297(w);expect(result.core).toBe(core);expect(w.thermal!.regions[0]!.temperature).toBe(old);}
  const checkpoint=serializeWorld(w),copy=deserializeWorld(checkpoint);
  const due=advanceWorldCore297(w);advanceWorldCore297(copy);
  expect(due.core).toBe(7);
  expect(due.maps[0]).toMatchObject({requiresFull:true,requiresHardFull297:false,deferredFull297:true});
  expect(w.thermal!.regions[0]!.temperature).toBeCloseTo(expected(outdoorTemperature(w),old),12);
  expect(copy).toEqual(w);
  const at7=w.thermal!.regions[0]!.temperature;
  for(let core=8;core<=126;core++)advanceWorldCore297(w);
  expect(w.thermal!.regions[0]!.temperature).toBe(at7);
  const due127=advanceWorldCore297(w);expect(due127.core).toBe(127);
  expect(w.thermal!.regions[0]!.temperature).toBeCloseTo(expected(outdoorTemperature(w),at7),12);
  expect(validateWorld(w)).toEqual([]);
  const fire=room();fire.structures.push({id:fire.nextId++,kind:'campfire',x:4,z:4,orientation:0,footprint:'standard',fuel:newCampfireFuel(),bills:[]});
  clock(fire,20);const before=fire.thermal!.regions[0]!.temperature;
  advanceTemperature(fire,reconcileTemperature(fire));
  expect(fire.thermal!.regions[0]!.temperature).toBe(before+21/6/16);
});

test('468 keeps the validated467 passive continuation untouched; loading does not replay a missed thermal pulse',()=>{
  const w=JSON.parse(asOldSchema(serializeWorld(room()),467)) as World;
  clock(w,10);const layout=reconcileTemperature(w),outside=outdoorTemperature(w),shape=layout.rooms[0]!;
  advanceTemperature(w,layout);
  const expected=5+(outside-5)*.00005*10+shape.equalize.reduce((sum,i)=>sum+(outside-5)*(layout.indices[i]===-2?.5:1)*.00017*10/16,0);
  expect(w.thermal!.regions[0]!.temperature).toBeCloseTo(expected,12);
  clock(w,127);expect(advancePassiveTemperature468(w)).toBe(false);
  const future=room();for(let core=0;core<128;core++)advanceWorldCore297(future);const saved=serializeWorld(future);
  const resumed=deserializeWorld(saved);expect(resumed).toEqual(future);
  expect(advancePassiveTemperature468(resumed)).toBe(false);expect(serializeWorld(resumed)).toBe(saved);
});
