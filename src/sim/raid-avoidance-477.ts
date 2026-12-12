import {AUTOCANNON_MIN_RANGE_406,AUTOCANNON_PROFILE_406,URANIUM_TURRET_MIN_RANGE_410,URANIUM_TURRET_PROFILE_410} from './autocannon-406.ts';
import {ROCKET_SWARM_414} from './rocket-swarm-content-414.ts';
import {MINI_TURRET_PROFILE} from './mini-turret-profile.ts';
import {STRUCTURE_SHOT_FILL} from './combat-content.ts';
import {STRUCTURE_DEFINITIONS} from './definitions.ts';
import {isConduitKind} from './conduit-kinds-382.ts';
import {isRoomDoor} from './door-rules.ts';
import {naturalTerrainWalkable256} from './natural-terrain-movement-256.ts';
import {captureStructureNavigation,structuresOfKind,type StructureNavigationGeometry} from './structure-navigation.ts';
import {terrainJournalReadOwner,terrainReadScope} from './terrain-read-scope.ts';
import {terrainWriteCount,verifyTerrainWriteCaches} from './terrain-mutation-journal.ts';
import {smartRaid477} from './raid-smart-477.ts';
import {prisonBreakAvoidsTurrets544} from './prison-break-avoidance-544.ts';
import {raidExitAvoidsTurrets586,readsTurretAvoidance586,turretAvoidance586} from './cast-position-avoid-586.ts';
import type {NavigationCostLookup} from './navigation-costs.ts';
import type {Cell,Pawn,Structure,World} from './types.ts';

const TURRETS={
 'mini-turret':{range:MINI_TURRET_PROFILE.range,minimum:0},
 'autocannon-turret':{range:AUTOCANNON_PROFILE_406.range,minimum:AUTOCANNON_MIN_RANGE_406},
 'uranium-slug-turret':{range:URANIUM_TURRET_PROFILE_410.range,minimum:URANIUM_TURRET_MIN_RANGE_410},
 'rocket-swarm-turret':{range:ROCKET_SWARM_414.range,minimum:0},
} as const;
type DangerousTurret=keyof typeof TURRETS;
const TURRET_KINDS=Object.keys(TURRETS) as DangerousTurret[];
const NON_EDIFICES:ReadonlySet<Structure['kind']>=new Set(['wall-torch','wall-lamp','ship-chunk','active-mech-drop-pod','crater-small','crater-medium','crater-large']);
/** Building.def.building.isEdifice (conduits and wall attachments are not). */
export const edifice477=(s:Structure)=>!isConduitKind(s.kind)&&!NON_EDIFICES.has(s.kind);
const edifice=edifice477;
const EMPTY=new Uint8Array(0);

/** Core GenSight's axial cell traversal between opposite cell centers. The
 * start has passed WalkableByNormal and the end is the turret's own anchor. */
function seesTurret(width:number,opaque:Uint8Array,from:Cell,turret:Cell):boolean {
 const dx=Math.abs(turret.x-from.x),dz=Math.abs(turret.z-from.z);
 const sx=turret.x>from.x?1:-1,sz=turret.z>from.z?width:-width;
 const xAtCorner=dx!==0?from.x<turret.x:from.z<turret.z;
 let cell=from.z*width+from.x,error=dx-dz;
 for(let distance=1;distance<dx+dz;distance++){
  if(error>0||error===0&&xAtCorner){cell+=sx;error-=2*dz;}
  else{cell+=sz;error+=2*dx;}
  if(opaque[cell])return false;
 }
 return true;
}

function buildAvoidance(world:World,geometry:StructureNavigationGeometry,turrets:readonly Structure[]):Uint8Array {
 const {width,height}=world,length=width*height,avoidance=new Uint8Array(length);
 const opaque=new Uint8Array(length),edifices=new Uint8Array(length),closed=new Uint8Array(length);
 for(const {structure,cells} of geometry.entries){
  if(!edifice(structure))continue;
  const door=isRoomDoor(structure.kind);
  const hides=STRUCTURE_SHOT_FILL[structure.kind]>=1&&!(door&&structure.door?.open);
  const blocks=STRUCTURE_DEFINITIONS[structure.kind].blocksMovement&&!door;
  for(const i of cells){edifices[i]=1;if(hides)opaque[i]=1;if(blocks)closed[i]=1;}
 }
 for(let i=0;i<length;i++){
  const terrain=world.tiles[i]!.terrain;
  if(terrain==='rock'){edifices[i]=1;opaque[i]=1;}
  if(!naturalTerrainWalkable256(terrain))closed[i]=1;
 }
 for(const turret of turrets){
  const {minimum,range}=TURRETS[turret.kind as DangerousTurret];
  const maximum=Math.fround(range+4),maximum2=maximum**2,minimum2=Math.fround(minimum)**2;
  const radius=Math.floor(maximum);
  for(let z=Math.max(0,turret.z-radius);z<=Math.min(height-1,turret.z+radius);z++){
   for(let x=Math.max(0,turret.x-radius);x<=Math.min(width-1,turret.x+radius);x++){
    const i=z*width+x,distance=(x-turret.x)**2+(z-turret.z)**2;
    if(closed[i]||distance<=minimum2&&minimum>=1||distance>maximum2||!seesTurret(width,opaque,{x,z},turret))continue;
    avoidance[i]=Math.min(255,avoidance[i]!+45);
   }
  }
 }
 for(let i=0;i<length;i++){
  const threat=avoidance[i]!;
  if(!threat||edifices[i])continue;
  const x=i%width,z=Math.floor(i/width);
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
   const nextX=x+dx,nextZ=z+dz;
   if(nextX<0||nextZ<0||nextX>=width||nextZ>=height)continue;
   const neighbour=nextZ*width+nextX;
   if(edifices[neighbour]&&avoidance[neighbour]!<threat)avoidance[neighbour]=threat;
  }
 }
 return avoidance;
}

interface Capture {
 geometry:StructureNavigationGeometry; tiles:World['tiles']; writes:number;owner:object|undefined;scope:number|undefined;
 doors:string;turrets:Structure[];grid:Uint8Array;
}
const captures=new WeakMap<World,Capture>();
/** Lazily capture only for a Smart lord's actual path or firing decision. */
export function smartAvoidance477(world:World):Uint8Array {
 const turrets:Structure[]=[];
 for(const kind of TURRET_KINDS)for(const structure of structuresOfKind(world,kind)){
  if(!Object.hasOwn(structure,'factionId')||world.worldFactions&&structure.factionId===world.worldFactions.playerFactionId)turrets.push(structure);
 }
 if(!turrets.length)return EMPTY;
 const geometry=captureStructureNavigation(world);
 const owner=terrainJournalReadOwner(),scope=terrainReadScope(),writes=terrainWriteCount(world.tiles);
 const doors=geometry.roomDoors.map(s=>s.door?.open?'1':'0').join('');
 const prior=captures.get(world);
 // Door state and terrain invalidation also ensure the same derived grid on
 // fresh admission. The grid contains no authority that needs serialization.
 if(!verifyTerrainWriteCaches&&prior&&prior.geometry===geometry&&prior.tiles===world.tiles&&prior.writes===writes&&prior.doors===doors
  &&(owner!==undefined?prior.owner===owner:scope!==undefined&&prior.scope===scope)
  &&prior.turrets.length===turrets.length&&turrets.every((s,i)=>s===prior.turrets[i]))return prior.grid;
 const grid=buildAvoidance(world,geometry,turrets);
 if(scope!==undefined)captures.set(world,{geometry,tiles:world.tiles,writes,doors,turrets,owner,scope,grid});
 return grid;
}

export function smartFiringFactor477(avoidance:number):number {
 return Math.fround(Math.max(.1,(37.5-avoidance)/37.5));
}

/** PathFinder's TryGetAvoidGrid (onlyIfLordAllows true): the Lord toil must
 * set useAvoidGrid. Smart assaults (every toil), prison breaks and, from 586,
 * an ordinary raid's exit, flight and kidnap toils; from 586 the pawn's
 * faction must also still be hostile to the player, as for a Smart raid. */
function lordUsesAvoidance(world:World,pawn:Pawn):boolean {
 if(prisonBreakAvoidsTurrets544(world,pawn))return true;
 if(!turretAvoidance586(world.schemaVersion))return !!smartRaid477(world,pawn);
 return readsTurretAvoidance586(world,pawn)&&!!smartRaid477(world,pawn)||raidExitAvoidsTurrets586(world,pawn);
}

/** The grid's eightfold cost is additive in Core ticks, including consecutive
 * repeatable furniture. The physical walking delay is handled by local traps. */
export function lordNavigationAvoidance(world:World,pawn:Pawn,costs:NavigationCostLookup|undefined,floors:NavigationCostLookup):
 {costs:NavigationCostLookup|undefined;floors:NavigationCostLookup}|undefined {
 if(!lordUsesAvoidance(world,pawn))return;
 const grid=smartAvoidance477(world);
 if(!grid.length)return;
 const add=(base:NavigationCostLookup|undefined):NavigationCostLookup=>({
  maximum:(base?.maximum??0)+255*8,
  has:index=>!!grid[index]||!!base?.has(index),
  get:index=>grid[index]?(base?.get(index)??0)+8*grid[index]!:base?.get(index),
 });
 return {costs:add(costs),floors:add(floors)};
}
