import {captureGeographicGenerationReachability256} from './geographic-generation-reachability-256.ts';
import {terrainSupportsAffordance256} from './natural-terrain-runtime-256.ts';
import {dryTerrain413} from './moisture-pump-content-413.ts';
import {markTerrainCellChanged} from './terrain-mutation-journal.ts';
import {shipPartRect298,type ShipPartKind298} from './ship-graph-298.ts';
import {newShipCasketHolder277} from './ship-casket-state-277.ts';
import {newPowerState} from './power-rules.ts';
import type {Orientation,Structure,World} from './types.ts';
import type {AncientRect256} from './local-ancient-placement-256.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';

export const ESCAPE_SHIP_SEED_419=860042045;
const intersects=(a:AncientRect256,b:AncientRect256)=>a.minX<=b.maxX&&b.minX<=a.maxX&&a.minZ<=b.maxZ&&b.minZ<=a.maxZ;

/** GenStep_EscapeShip uses an accessible unroofed center and a rectangular
 * Heavy or drainable substrate. The world-generation stream is isolated. */
export function generateEscapeShip419(w:World,usedRects:AncientRect256[],draw:WorldGenerationRandom):{storage:AncientRect256;reactorId:number} {
  const reach=captureGeographicGenerationReachability256(w);
  const {width,height}=w,shipWidth=draw.integer(20,29),shipHeight=draw.integer(34,43);
  const usable=new Uint8Array(w.tiles.length);
  for(let i=0;i<usable.length;i++){
    const tile=w.tiles[i]!,dries=dryTerrain413[tile.terrain];
    if(reach.physical.edifice(i)||reach.physical.roofed(i)||tile.mineable||tile.terrain==='rock')continue;
    if(reach.physical.heavy(i)||dries&&terrainSupportsAffordance256({...tile,terrain:dries},'Heavy',w))usable[i]=1;
  }
  const fits=(x:number,z:number):AncientRect256|undefined=>{
    const rect={minX:x,minZ:z,maxX:x+shipWidth-1,maxZ:z+shipHeight-1};
    if(usedRects.some(r=>intersects(r,rect)))return;
    const center=x+Math.floor(shipWidth/2)+(z+Math.floor(shipHeight/2))*width;
    if(!reach.physical.standable(center))return;
    for(let row=z;row<=rect.maxZ;row++)for(let col=x;col<=rect.maxX;col++)if(!usable[row*width+col])return;
    if(reach.canReachMapEdgeNoPassClosedDoorsOrWater(center))return rect;
  };
  let storage:AncientRect256|undefined;
  for(let i=0;i<180&&!storage;i++)storage=fits(draw.integer(0,width-shipWidth+1),draw.integer(0,height-shipHeight+1));
  for(let z=0;z<=height-shipHeight&&!storage;z++)for(let x=0;x<=width-shipWidth&&!storage;x++)storage=fits(x,z);
  if(!storage)throw Error('Aucun terrain porteur accessible pour le vaisseau d’évasion.');
  for(let z=storage.minZ;z<=storage.maxZ;z++)for(let x=storage.minX;x<=storage.maxX;x++){
    const i=z*width+x,tile=w.tiles[i]!,terrain=dryTerrain413[tile.terrain];
    if(terrain&&!reach.physical.heavy(i)){w.tiles[i]={...tile,terrain};markTerrainCellChanged(w.tiles,i);}
  }
  const left=storage.minX+Math.floor(shipWidth/2),top=storage.minZ+Math.floor((shipHeight-24)/2);
  const add=(kind:ShipPartKind298,x:number,z:number,orientation:Orientation=0):Structure=>{
    const offset=shipPartRect298({kind,x:0,z:0,orientation});
    const s:Structure={id:w.nextId++,kind,x:left+x-offset.x,z:top+z-offset.z,orientation,footprint:'standard',
      material:'steel',power:newPowerState(kind),
      ...kind==='ship-cryptosleep-casket'?{shipCryptosleep277:newShipCasketHolder277(w.tick)}:{}};
    w.structures.push(s);
    return s;
  };
  // Elsewhere's own connected layout. Core Ship_Pregen supplies the counts.
  for(const z of [0,6,12,18])add('ship-beam',0,z);
  add('ship-beam',2,9,1);
  const reactor=add('ship-reactor',-6,7);
  for(const z of [0,18])for(const x of [-3,2])add('ship-engine',x,z);
  add('ship-computer',6,7);add('ship-sensors',6,11);
  for(const z of [4,5,6,14,15,16,17,22,23])add('ship-cryptosleep-casket',-2,z,1);
  for(const z of [4,5,6,7,8,11,12,13,14])add('ship-cryptosleep-casket',2,z,3);
  usedRects.push(storage);
  return {storage,reactorId:reactor.id};
}
