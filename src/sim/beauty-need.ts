import {decorativePlants455} from './decorative-plants-441.ts';
import {beautyStumps408,stumpBeauty408} from './stump-beauty-408.ts';
import { daylilyBeauty } from './flower-pot.ts';
import { BeautyMap,BeautyMapCache,RoomBeautyCapture,floorBeauty,filthBeauty,groundObjectBeauty,markDefaultPerceptionCells,structureBeauty,type BeautyCell,type BeautyInput,type BeautyStructure } from './room-beauty.ts';
import type { RoomTopology } from './room-topology.ts';
import { TICKS_PER_DAY,type World } from './types.ts';
import { isShelfKind,shelfStorageCells } from './shelf-storage.ts';
import { naturalWallBeauty373 } from './rock-beauty-373.ts';
import { explorationEnabled256 } from './exploration-state-256.ts';
import {isBookcaseKind383} from './bookcase-383.ts';
import {coreBeauty311,furnitureQuality,QUALITY_BEAUTY} from './furniture-stats.ts';
import {isColonist} from './affiliation.ts';
import {pawnBody} from './health-rules.ts';
import {carrierOf} from './rescue-state.ts';
import type {MaterialPile,Structure} from './types.ts';

/** Stored book Beauty belongs to the bookcase's anchor, unlike ordinary
 * shelf contents. A book has Core base Beauty 1 and quality factor. */
const bookBeauty383=(p:MaterialPile)=>p.book?coreBeauty311(1,1,0,QUALITY_BEAUTY[furnitureQuality(p.book.quality)]):0;

export const BEAUTY_NEED_INTERVAL=20;
export const BEAUTY_PERCEPTION_SCHEMA_548=548;
const RISE_PER_HOUR=32,FALL_PER_HOUR=8;

/** Build the beauty input from physical world entities. Keeping this adapter
 * shared prevents the inspector from drifting away from the need simulation:
 * `beautyMapAt` below reads the same contributions, in the same order, and
 * must change with it. */
export function worldBeautyInput(world:World):BeautyInput {
  const protectedCells=new Set<number>();let bookcases:Map<number,Structure>|undefined;
  for(const s of world.structures)if(isShelfKind(s.kind))for(const c of shelfStorageCells(s)){const key=c.z*world.width+c.x;protectedCells.add(key);if(isBookcaseKind383(s.kind))(bookcases??=new Map()).set(key,s);}
  const objects=[...world.piles.flatMap(p=>{if(p.owner.type!=='ground')return [];const key=p.owner.z*world.width+p.owner.x,bookcase=bookcases?.get(key);return [{id:p.id,x:bookcase?.x??p.owner.x,z:bookcase?.z??p.owner.z,kind:p.kind,beauty:bookcase?bookBeauty383(p):p.kind==='corpse'?-20:-4,visible:!!bookcase||!protectedCells.has(key)}];}),
    ...world.packed.flatMap(p=>p.owner.type==='ground'?[{id:p.building.id,x:p.owner.x,z:p.owner.z,kind:'packed-furniture',beauty:-4}]:[]),
    ...world.structures.flatMap(s=>s.kind==='flower-pot'?[{id:s.id,x:s.x,z:s.z,kind:'flower',beauty:daylilyBeauty(s.flower?.plant)}]:[])];
  for(const p of decorativePlants455(world))objects.push({id:p.id,x:p.x,z:p.z,kind:'flower',beauty:p.kind==='daylily'?18:14});
  for(const p of beautyStumps408(world))objects.push({id:p.id,x:p.x,z:p.z,kind:'plant',beauty:stumpBeauty408(p)});
  // The pot keeps its material/quality contribution; the plant is additional.
  // A baseBeauty override on a furniture kind is ignored by structureBeauty.
  return {width:world.width,height:world.height,tiles:world.tiles,structures:world.structures,filth:world.filth?.items,objects,version:Number(world.schemaVersion)};
}
export function captureWorldBeauty(world:World,topology:RoomTopology,cache=new BeautyMapCache()):RoomBeautyCapture {
  return new RoomBeautyCapture(cache.read(worldBeautyInput(world)),topology,worldFog(world));
}
/** The fog the schema 373 perception skips (BeautyUtility: Fogged cells):
 * foggedCell256 with its map-wide test made once, none without exploration. */
export function worldFog(world:World):((index:number)=>boolean)|undefined {
  if(!explorationEnabled256(world))return undefined;
  const tiles=world.tiles;return index=>tiles[index]?.fogged===true;
}

/** The map `captureWorldBeauty` reads (BeautyMapCache.read of worldBeautyInput),
 * computed only at the cells the default perception of `perceivers` reads;
 * every other cell reads 0.
 * Each needed cell receives the same contributions, added in the same order
 * (structures, filth, then ground piles, packed furniture and flower pots),
 * so it holds the same value. */
export function beautyMapAt(world:World,perceivers:readonly BeautyCell[]):BeautyMap {
  const width=world.width,height=world.height,tiles=world.tiles;
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||tiles.length!==width*height)throw new RangeError('Invalid beauty map dimensions.');
  const size=width*height,version=Number(world.schemaVersion),needed=new Uint8Array(size);
  for(const cell of perceivers)markDefaultPerceptionCells(width,height,cell,needed);
  const inside=new Float64Array(size),outside=new Float64Array(size),thingsIn=new Float64Array(size),thingsOut=new Float64Array(size);
  for(let i=0;i<size;i++)if(needed[i]){
    const tile=tiles[i]!,value=floorBeauty(tile,false);inside[i]=value;
    outside[i]=!tile.floor&&(tile.terrain==='grass'||tile.terrain==='soil'||tile.terrain==='rich-soil'||tile.terrain==='gravel')?0:value;
    // Schemas 367 and 373: same natural wall contribution as BeautyMapCache.read.
    if(tile.terrain==='rock'){const wall=naturalWallBeauty373(tile,version);if(wall!==0){thingsIn[i]=wall;thingsOut[i]=wall;}}
  }
  const index=(cell:BeautyCell)=>Number.isInteger(cell.x)&&Number.isInteger(cell.z)&&cell.x>=0&&cell.z>=0&&cell.x<width&&cell.z<height?cell.z*width+cell.x:-1;
  let bookcases:Map<number,Structure>|undefined;
  for(const structure of world.structures as readonly (Structure&BeautyStructure)[]){const i=index(structure.beautyCell??structure);if(i<0||!needed[i])continue;const value=structureBeauty(structure,version);thingsIn[i]+=value;thingsOut[i]+=value;if(isBookcaseKind383(structure.kind))for(const c of shelfStorageCells(structure))(bookcases??=new Map()).set(c.z*width+c.x,structure);}
  for(const filth of world.filth?.items??[]){const i=index(filth);if(i<0||!needed[i])continue;thingsIn[i]+=filthBeauty(filth,false);thingsOut[i]+=filthBeauty(filth,true);}
  let protectedCells:Set<number>|undefined;
  for(const p of world.piles)if(p.owner.type==='ground'){
    const key=index(p.owner);if(key<0)continue;const bookcase=bookcases?.get(key),i=bookcase?index(bookcase):key;if(!needed[i])continue;
    if(bookcase){const value=bookBeauty383(p);thingsIn[i]+=value;thingsOut[i]+=value;continue;}
    protectedCells??=new Set(world.structures.filter(s=>isShelfKind(s.kind)).flatMap(s=>shelfStorageCells(s).map(c=>c.z*world.width+c.x)));
    const value=groundObjectBeauty({x:p.owner.x,z:p.owner.z,beauty:p.kind==='corpse'?-20:-4,visible:!protectedCells.has(p.owner.z*world.width+p.owner.x)});thingsIn[i]+=value;thingsOut[i]+=value;
  }
  for(const p of world.packed)if(p.owner.type==='ground'){const i=index(p.owner);if(i<0||!needed[i])continue;const value=groundObjectBeauty({x:p.owner.x,z:p.owner.z,beauty:-4});thingsIn[i]+=value;thingsOut[i]+=value;}
  for(const s of world.structures)if(s.kind==='flower-pot'){const i=index(s);if(i<0||!needed[i])continue;const value=groundObjectBeauty({x:s.x,z:s.z,beauty:daylilyBeauty(s.flower?.plant)});thingsIn[i]+=value;thingsOut[i]+=value;}
  for(const p of decorativePlants455(world)){const i=index(p);if(i>=0&&needed[i]){const beauty=p.kind==='daylily'?18:14;thingsIn[i]+=beauty;thingsOut[i]+=beauty;}}
  for(const p of beautyStumps408(world)){
    const i=index(p);if(i<0||!needed[i])continue;
    const value=stumpBeauty408(p);thingsIn[i]+=value;thingsOut[i]+=value;
  }
  return new BeautyMap(width,height,inside,outside,thingsIn,thingsOut,version);
}

/** Samples the physical surroundings on a fixed simulation cadence. One map is
 * built for the colony and reused by every colonist in this pulse; it holds
 * the cells their perception reads (the full map's values there). */
export function advanceBeautyNeeds(world:World,topology:RoomTopology):void {
  if(world.schemaVersion<90||world.tick%BEAUTY_NEED_INTERVAL)return;
  const pawns=world.pawns.filter(pawn=>!(pawn.state==='dead'||pawn.state==='sleeping'||pawn.medicalSleep));
  if(world.schemaVersion>=BEAUTY_PERCEPTION_SCHEMA_548){
    const sighted:typeof pawns=[],neutral:typeof pawns=[];
    for(const pawn of pawns){
      if(!isColonist(pawn)&&!pawn.prisoner||pawn.health?.death||pawn.cryptosleepHeldAt271!==undefined||pawn.shipCryptosleepHeldAt277!==undefined)continue;
      const body=pawnBody(pawn);
      if(!body.canBeAwake)continue;
      (body.capacities.sight<=0||carrierOf(world,pawn.id)?neutral:sighted).push(pawn);
    }
    const view=sighted.length?new RoomBeautyCapture(beautyMapAt(world,sighted),topology,worldFog(world)):undefined;
    for(const pawn of sighted){
      const beauty=Math.fround(view!.perceived(pawn));
      const target=100*Math.max(0,Math.min(1,Math.fround(Math.fround(.4)+Math.fround(beauty*Math.fround(.1)))));
      advanceBeautyLevel(pawn,target);
    }
    for(const pawn of neutral)advanceBeautyLevel(pawn,50);
    return;
  }
  const view=new RoomBeautyCapture(beautyMapAt(world,pawns),topology,worldFog(world));
  for(const pawn of pawns){
    const perceived=view.perceived(pawn),target=Math.max(0,Math.min(100,40+perceived*10));
    advanceBeautyLevel(pawn,target);
  }
}

/** Local beauty still shares its map sample. Use the same elapsed time per
 * pulse when applying the Core Seeker rise/fall rates to its new target. */
function advanceBeautyLevel(pawn:World['pawns'][number],target:number):void {
  const step=BEAUTY_NEED_INTERVAL*24/TICKS_PER_DAY;
  pawn.beauty=target>pawn.beauty?Math.min(target,pawn.beauty+RISE_PER_HOUR*step):Math.max(target,pawn.beauty-FALL_PER_HOUR*step);
}
