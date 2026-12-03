import {createWorld} from '../../src/sim/engine';
import {refreshStock} from '../../src/sim/materials';
import {reconcileTemperature} from '../../src/sim/temperature';
import type {World} from '../../src/sim/types';
import {setDeclaredSubsystemTick297} from './initial-core-clock-v492';

/** Prepared closed room, deliberately separate from historical per-tick
 * thermal/expiry fixtures. It has no active heater or moving actor. */
export function environmentCadenceRoom468():World {
  const w=createWorld(81,32,32);w.tiles=w.tiles.map(()=>({terrain:'grass'}));
  w.resources=[];w.structures=[];w.piles=[];w.jobs=[];w.pawns=[];
  for(let x=2;x<=7;x++)for(const z of [2,7])wall(x,z);
  for(let z=3;z<7;z++)for(const x of [2,7])wall(x,z);
  const cells:number[]=[];for(let z=3;z<7;z++)for(let x=3;x<7;x++)cells.push(z*32+x);
  w.roofing={constructed:cells,build:[],remove:[],cursor:0};refreshStock(w);reconcileTemperature(w);
  w.thermal!.regions[0]!.temperature=5;
  return w;
  function wall(x:number,z:number){w.structures.push({id:w.nextId++,kind:'wall',x,z,orientation:0,footprint:'standard'});}
}
export function environmentCadenceClock468(w:World,core:number):void {
  const tick=Math.floor(core/10);if(tick!==w.tick)setDeclaredSubsystemTick297(w,tick);w.phaseCore297=core%10;
}
