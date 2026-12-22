import {STRUCTURE_DEFINITIONS,footprintCells} from '../sim/definitions.ts';
import {knownCell256} from '../sim/exploration-visibility-256.ts';
import {HYDROPONIC_FERTILITY} from '../sim/hydroponics.ts';
import {terrainGroundFertility256,terrainSupportsAffordance256} from '../sim/natural-terrain-runtime-256.ts';
import {outdoorTemperature} from '../sim/temperature.ts';
import type {Tile,World} from '../sim/types.ts';

/** Core PlaySettings: fertility, terrain support and temperature overlays.
 * Presentation only: one RGBA texel per map cell, read from the shown world. */
export interface MapDataModes657 {fertility:boolean;affordance:boolean;temperature:boolean}
type Rgb=readonly [number,number,number];
/** CellBoolDrawer.DefaultOpacity. */
export const MAP_DATA_OPACITY_657=.33;
const RED:Rgb=[255,0,0],YELLOW:Rgb=[255,235,4],GREEN:Rgb=[0,255,0],MEDIUM:Rgb=[150,250,150];

/** FertilityGrid without Biotech: nothing at or under 69 %. */
export function fertilityOverlayColor657(fertility:number):Rgb|undefined {
 return fertility<=.69?undefined:fertility<=.95?YELLOW:fertility<=1.1?MEDIUM:GREEN;
}
/** TerrainGrid.TryGetAffordanceDefToDraw: heavy ground is left clear, then the
 * affordance of highest order gives its colour; ground without any is red. */
export function affordanceOverlayColor657(tile:Tile,world:Pick<World,'schemaVersion'|'site'>):Rgb|undefined {
 if(tile.terrain==='water'&&!tile.bridge)return RED;
 const has=(need:Parameters<typeof terrainSupportsAffordance256>[1])=>terrainSupportsAffordance256(tile,need,world);
 return has('Heavy')?undefined:has('MovingFluid')?[0,0,200]:has('ShallowWater')?[0,0,100]:has('Medium')?[255,255,0]:has('Light')?[255,130,0]:RED;
}
/** MapTemperature.TemperatureColorMap, with ColorLibrary's colours. */
export const TEMPERATURE_COLORS_657:readonly (readonly [celsius:number,color:Rgb])[]=[[-25,[0x00,0x03,0x5b]],[0,[0x03,0x43,0xdf]],[25,[0x15,0xb0,0x1a]],[50,[0xff,0xff,0x14]],[100,[0xe5,0,0]]];
export function temperatureOverlayColor657(celsius:number):Rgb {
 const map=TEMPERATURE_COLORS_657;if(celsius<=map[0]![0])return map[0]![1];
 for(let i=1;i<map.length;i++){
  const [high,to]=map[i]!;if(high<=celsius)continue;
  const [low,from]=map[i-1]!,t=(celsius-low)/(high-low);
  return [0,1,2].map(k=>from[k]!+(to[k]!-from[k]!)*t) as unknown as Rgb;
 }
 return map.at(-1)![1];
}

/** Colours of every cell, row by row; alpha 0 where nothing is drawn. When
 * several overlays are on they stack in Core's draw order: terrain support and
 * temperature (render queue 3600), then fertility (3610). */
export function mapDataOverlayPixels657(world:World,modes:MapDataModes657):Uint8Array {
 const {width,height,tiles}=world,n=width*height,out=new Uint8Array(n*4);
 if(!modes.fertility&&!modes.affordance&&!modes.temperature)return out;
 // GenGrid.Filled and the cells without a room: rock, walls and doors.
 const filled=new Uint8Array(n),basins=new Set<number>();
 for(const s of world.structures){
  const full=STRUCTURE_DEFINITIONS[s.kind]?.blocksMovement||!!s.door,basin=s.kind==='hydroponics-basin';if(!full&&!basin)continue;
  for(const c of footprintCells(s))if(c.x>=0&&c.z>=0&&c.x<width&&c.z<height){const i=c.z*width+c.x;if(full)filled[i]=1;if(basin)basins.add(i);}
 }
 const support=new Map<string,Rgb|undefined>(),outside=modes.temperature?temperatureOverlayColor657(outdoorTemperature(world)):undefined;
 const indoors:(Rgb|undefined)[]=[];
 if(outside)for(const region of world.thermal?.regions??[]){const color=temperatureOverlayColor657(region.temperature);for(const i of region.cells)indoors[i]=color;}
 for(let i=0;i<n;i++){
  const tile=tiles[i]!;if(tile.terrain==='rock'||tile.collapsedRock||filled[i]||!knownCell256(world,i))continue;
  let r=0,g=0,b=0,a=0;
  const over=(color:Rgb|undefined):void=>{
   if(!color)return;
   const rest=a*(1-MAP_DATA_OPACITY_657),total=MAP_DATA_OPACITY_657+rest;
   r=(color[0]*MAP_DATA_OPACITY_657+r*rest)/total;g=(color[1]*MAP_DATA_OPACITY_657+g*rest)/total;b=(color[2]*MAP_DATA_OPACITY_657+b*rest)/total;a=total;
  };
  if(modes.affordance){
   const key=`${tile.terrain}|${tile.floor??''}|${tile.bridge?1:0}`;
   if(!support.has(key))support.set(key,affordanceOverlayColor657(tile,world));
   over(support.get(key));
  }
  if(outside)over(indoors[i]??outside);
  if(modes.fertility)over(fertilityOverlayColor657(basins.has(i)?HYDROPONIC_FERTILITY:terrainGroundFertility256(tile)));
  if(a){const at=i*4;out[at]=Math.round(r);out[at+1]=Math.round(g);out[at+2]=Math.round(b);out[at+3]=Math.round(a*255);}
 }
 return out;
}
