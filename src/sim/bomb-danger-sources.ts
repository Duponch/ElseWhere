import {actualBombSourceRadius256,actualBombWick256} from './ancient-casket-explosive-state-256.ts';
import {structureFamily379} from './structure-family-379.ts';
import {structureById} from './structure-navigation.ts';
import {registeredCampaign,registeredMapId} from './world-map-context.ts';
import type {Cell,Pawn,Structure,World} from './types.ts';

export function captureBombDangerSources(world:World):readonly Structure[] {
  if(world.schemaVersion<193)return [];
  return structureFamily379(world,'bomb-capable-buildings',kind=>(kind==='mini-turret'||kind==='autocannon-turret'||kind==='uranium-slug-turret'||kind==='rocket-swarm-turret')||kind==='ancient-cryptosleep-casket'||kind==='cryptosleep-casket'||kind==='ship-cryptosleep-casket'||kind==='ancient-fuel-node')
    .filter(s=>actualBombWick256(s));
}

// Active wicks are saved on the structure. The physical continuation rebuilds
// this index once when it attaches to a map; only actual wick writers add rows.
const tracked=new WeakMap<object,Set<Structure>>();

function mapOwner(world:World):object {
  const mapId=registeredMapId(world);
  return registeredCampaign(world).worldMaps?.sites.find(site=>site.id===mapId)??world;
}

export function trackBombDangerSources(world:World):Set<Structure> {
  const sources=new Set(captureBombDangerSources(world));
  tracked.set(mapOwner(world),sources);
  return sources;
}

export function addBombDangerSource(world:World,source:Structure):void {
  tracked.get(mapOwner(world))?.add(source);
}

export function removeBombDangerSource(world:World,source:Structure):void {
  tracked.get(mapOwner(world))?.delete(source);
}

const within=(cell:Cell,source:Cell,radiusSquared:number)=>(cell.x-source.x)**2+(cell.z-source.z)**2<=radiusSquared;

/** Let the regular danger dispatcher own the next decision. This checks only
 * the release of a settled movement edge; an admitted escape may continue. */
export function bombRefugeTakesTravel(world:World,pawn:Pawn,core:number,sources:Set<Structure>):boolean {
  let threatened=false,unsafeTarget=false;
  const refuge=pawn.bombRefuge;
  for(const source of sources){
    const wick=actualBombWick256(source);
    if(!wick||wick.endCore<core||structureById(world,source.id)!==source){sources.delete(source);continue;}
    const radiusSquared=actualBombSourceRadius256(source)**2;
    if(within(pawn,source,radiusSquared))threatened=true;
    if(refuge&&within(refuge.target,source,radiusSquared))unsafeTarget=true;
    if(threatened&&(!refuge||unsafeTarget))return true;
  }
  return false;
}
