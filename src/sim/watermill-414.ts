import {terrainSupportsAffordance256} from './natural-terrain-runtime-256.ts';
import {structuresOfKind} from './structure-navigation.ts';
import {terrainWriteCount} from './terrain-mutation-journal.ts';
import {WATERMILL_414,watermillGroundCells414,watermillUseRect414,watermillWaterCells414} from './watermill-content-414.ts';
import type {Cell,Structure,World} from './types.ts';

type MillPosition=Parameters<typeof watermillWaterCells414>[0];
function tileAt(w:World,c:Cell){
  return c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height?w.tiles[c.z*w.width+c.x]:undefined;
}
function movingWater(tile:World['tiles'][number]):boolean {
  return !tile.bridge&&tile.floor===undefined&&(tile.terrain==='river-shallow'||tile.terrain==='river-chest-deep');
}
/** PlaceWorker_WatermillGenerator.WaterCellsPresent. */
export const watermillOnWater414=(w:World,mill:MillPosition):boolean=>watermillWaterCells414(mill).every(c=>{const tile=tileAt(w,c);return !!tile&&movingWater(tile);});
export function watermillPlacementReason414(w:World,mill:MillPosition):string|undefined {
  if(!watermillGroundCells414(mill).every(c=>{
    const tile=tileAt(w,c);return !!tile&&terrainSupportsAffordance256(tile,'Heavy',w);
  }))return 'Les six cases du socle doivent porter une construction lourde.';
  if(!watermillOnWater414(w,mill))return 'Placez les cinq cases de la roue sur de l’eau courante.';
}

interface MillCache {tiles:World['tiles'];writes:number;mills:readonly Structure[];output:Map<number,number>}
const cache=new WeakMap<World,MillCache>();
/** Derived from the actual terrain and mill owners. The allocation and
 * overlap calculation run only after a terrain or structure change. */
export function watermillPotential414(w:World,mill:Structure):number {
  const mills=structuresOfKind(w,'watermill-generator');
  const writes=terrainWriteCount(w.tiles),known=cache.get(w);
  if(known&&known.tiles===w.tiles&&known.writes===writes&&known.mills===mills)return known.output.get(mill.id)??0;
  const output=new Map<number,number>();
  const regions=mills.map(owner=>({owner,rect:watermillUseRect414(owner)}));
  for(const {owner,rect} of regions){
    const working=watermillWaterCells414(owner).every(c=>{
      const tile=tileAt(w,c);return !tile||movingWater(tile);
    });
    const shared=working&&regions.some(other=>other.owner!==owner
      &&(other.owner.factionId===undefined||other.owner.factionId===w.worldFactions?.playerFactionId)
      &&Math.max(0,rect.left,other.rect.left)<=Math.min(w.width-1,rect.right,other.rect.right)
      &&Math.max(0,rect.top,other.rect.top)<=Math.min(w.height-1,rect.bottom,other.rect.bottom));
    output.set(owner.id,working?shared?WATERMILL_414.sharedPower:WATERMILL_414.power:0);
  }
  cache.set(w,{tiles:w.tiles,writes,mills,output});
  return output.get(mill.id)??0;
}
