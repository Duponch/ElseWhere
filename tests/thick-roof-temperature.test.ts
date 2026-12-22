import {expect,test} from 'vitest';
import {advanceWorldCore297} from '../src/sim/engine';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {DEEP_ROOF_TEMPERATURE,outdoorTemperature,reconcileTemperature} from '../src/sim/temperature';
import type {World} from '../src/sim/types';
import {environmentCadenceRoom468 as room} from './scenarios/environment-cadence';

/** The closed 4×4 room of the cadence fixture, its roof turned into overhead mountain on the first `thick` cells. */
function mountain(thick:number,temperature:number):World {
  const w=room(),cells=w.roofing!.constructed;
  w.roofing={...w.roofing!,constructed:cells.slice(thick),natural:{thin:[],thick:cells.slice(0,thick)}};
  reconcileTemperature(w);w.thermal!.regions[0]!.temperature=temperature;return w;
}
/** One RoomTempTracker interval (120 Core ticks): thin roof, walls, then overhead mountain. */
function interval(w:World,temperature:number,thickCells:number):number {
  const layout=reconcileTemperature(w),shape=layout.rooms[0]!,n=shape.cells.length,outside=outdoorTemperature(w);
  let change=(outside-temperature)*(1-thickCells/n)*.00005*120;
  for(const i of shape.equalize)change+=((layout.indices[i]===-2?(outside-temperature)/2:outside-temperature))*.00017*120/n;
  if(temperature>15)change+=(15-temperature)*thickCells/n*.00005*120;
  return temperature+change;
}
const pulse=(w:World)=>{for(let core=0;core<7;core++)advanceWorldCore297(w);return w.thermal!.regions[0]!.temperature;};

test('overhead mountain does not exchange with outside and only cools the room towards 15 °C',()=>{
  expect(DEEP_ROOF_TEMPERATURE).toBe(15);
  for(const [thick,temperature] of [[0,30],[16,30],[16,5],[6,30],[6,-10]] as const){
    const w=mountain(thick,temperature);expect(reconcileTemperature(w).rooms[0]!.thick??0).toBe(thick);
    const expected=interval(w,temperature,thick);
    expect(pulse(w),`${thick} thick cells at ${temperature} °C`).toBeCloseTo(expected,12);expect(validateWorld(w)).toEqual([]);
  }
  // Below 15 °C the rock gives no heat: only the walls act.
  const cold=mountain(16,5),thin=mountain(0,5),outside=outdoorTemperature(cold);
  expect(outside).not.toBe(5);expect(Math.abs(pulse(cold)-5)).toBeLessThan(Math.abs(pulse(thin)-5));
});

test('the same cells under another kind of roof renew the room; reload continues exactly',()=>{
  const w=mountain(16,30),before=reconcileTemperature(w);
  const cells=w.roofing!.natural!.thick;w.roofing={...w.roofing!,natural:{thin:[...cells],thick:[]}};
  const after=reconcileTemperature(w);expect(after).not.toBe(before);expect(after.rooms[0]!.thick).toBeUndefined();
  const hot=mountain(16,30);pulse(hot);const copy=deserializeWorld(serializeWorld(hot));
  for(let core=0;core<240;core++){advanceWorldCore297(hot);advanceWorldCore297(copy);}
  expect(copy).toEqual(hot);
});
