import {refreshDuckWaterCell256} from './duck-water-256.ts';
import {dryTerrain413,MOISTURE_PUMP_413,moistureRadius413} from './moisture-pump-content-413.ts';
import {isPowerActive} from './power-rules.ts';
import {structuresOfKind} from './structure-navigation.ts';
import {markTerrainCellChanged} from './terrain-mutation-journal.ts';
import type {World} from './types.ts';

const offsets=(()=>{
  const cells:{x:number;z:number;distanceSquared:number}[]=[];
  const limit=Math.floor(MOISTURE_PUMP_413.maxRadius);
  for(let z=-limit;z<=limit;z++)for(let x=-limit;x<=limit;x++){
    const distanceSquared=x*x+z*z;
    if(distanceSquared<=MOISTURE_PUMP_413.maxRadius**2)cells.push({x,z,distanceSquared});
  }
  return cells.sort((a,b)=>a.distanceSquared-b.distanceSquared);
})();

/** The terrain journal, path costs and the water index observe the same
 * actual writes. A retained bridge is the top layer of its dried substrate. */
export function advanceMoisturePumps413(w:World):void {
  const freezing=w.site?.biome==='sea-ice';
  for(const pump of structuresOfKind(w,'moisture-pump')){
    if(pump.moistureProgress413===undefined||!isPowerActive(pump))continue;
    pump.moistureProgress413=Math.min(Number.MAX_SAFE_INTEGER,pump.moistureProgress413+MOISTURE_PUMP_413.intervalCore);
    const radius=moistureRadius413(pump.moistureProgress413),radiusSquared=radius*radius;
    for(const entry of offsets){
      if(entry.distanceSquared>radiusSquared)break;
      const x=pump.x+entry.x,z=pump.z+entry.z;
      if(x<0||x>=w.width||z<0||z>=w.height)continue;
      const index=z*w.width+x,tile=w.tiles[index]!;
      const dry=dryTerrain413[tile.terrain];
      if(!dry)continue;
      tile.terrain=freezing?'ice':dry;
      markTerrainCellChanged(w.tiles,index);
      refreshDuckWaterCell256(w,{x,z});
    }
  }
}
