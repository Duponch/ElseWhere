import {captureGeographicGenerationReachability256} from './geographic-generation-reachability-256.ts';
import {localIrregularOreLump256} from './local-ore-scattering-256.ts';
import {ORE_MINEABLE_DEFS_256} from './local-mineable-owner-256.ts';
import {isNaturalTerrain256} from './local-terrain-definitions-256.ts';
import {markTerrainCellChanged} from './terrain-mutation-journal.ts';
import {scanOreDepositSize412} from './long-range-scanner-412.ts';
import type {LocalOre256} from './local-ore-scattering-256.ts';
import type {AncientRect256} from './local-ancient-placement-256.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {World} from './types.ts';

export const PRECIOUS_LUMP_SEED_412=1634184421;

/** Place actual mineable identities before resources, vegetation and fog.
 * The existing mining path owns extraction, quality and remaining damage. */
export function generateMineralLump412(world:World,ore:LocalOre256,usedRects:AncientRect256[],random:WorldGenerationRandom):AncientRect256 {
 const {width,height}=world,centreX=Math.floor(width/2),centreZ=Math.floor(height/2);
 const reach=captureGeographicGenerationReachability256(world);
 const size=scanOreDepositSize412(ore,random.float(3500,5000));
 const free=(cell:number)=>{
  const tile=world.tiles[cell],x=cell%width,z=Math.floor(cell/width);
  return !!tile&&isNaturalTerrain256(tile.terrain)&&!tile.floor&&!tile.bridge&&reach.physical.standable(cell)
   &&!usedRects.some(r=>x>=r.minX&&x<=r.maxX&&z>=r.minZ&&z<=r.maxZ);
 };
 let chosen:number[]=[];
 const radius=Math.floor(Math.min(width,height)/3);
 for(let i=0;i<240&&chosen.length<size;i++){
  const x=centreX+random.integer(-radius,radius+1),z=centreZ+random.integer(-radius,radius+1),cell=x+z*width;
  if(!free(cell)||!reach.canReachMapEdgeNoPassClosedDoorsOrWater(cell))continue;
  const tiles=localIrregularOreLump256(width,height,cell,size,free,random);
  if(tiles.length>chosen.length)chosen=tiles;
 }
 if(!chosen.length)throw Error('Aucun gisement exploitable ne peut être généré sur cette carte.');
 const rect={minX:width,minZ:height,maxX:0,maxZ:0};
 const naturalStone=world.tiles.find(t=>t.stone)?.stone??'granite';
 for(const cell of chosen){
  const tile=world.tiles[cell]!,x=cell%width,z=Math.floor(cell/width);
  if(!isNaturalTerrain256(tile.terrain))throw Error('Le support naturel du minerai a changé.');
  world.tiles[cell]={...tile,terrain:'rock',stone:naturalStone,ore,mineable:{id:world.nextId++,def:ORE_MINEABLE_DEFS_256[ore],terrain:tile.terrain}};
  markTerrainCellChanged(world.tiles,cell);
  rect.minX=Math.min(rect.minX,x);rect.maxX=Math.max(rect.maxX,x);
  rect.minZ=Math.min(rect.minZ,z);rect.maxZ=Math.max(rect.maxZ,z);
 }
 usedRects.push(rect);
 return rect;
}
