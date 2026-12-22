import {rowDisabled655} from './scenario-rules-655.ts';
import {captureActualLocalDistricts256} from './actual-local-districts-256.ts';
import {terrainSupportsAffordance256} from './natural-terrain-runtime-256.ts';
import {foggedCell256} from './exploration-state-256.ts';
import {roofKindAt} from './roof-rules.ts';
import {footprintCells} from './definitions.ts';
import {isColonist} from './affiliation.ts';
import {meteoriteFootprint465} from './meteorite-state-465.ts';
import {caveRadialPattern256} from './local-cave-radial-256.ts';
import {hitSkyfallerRoof256} from './roofing.ts';
import {captureBombCells} from './bomb-cells.ts';
import {healthRandom} from './health.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {appendStructureEntries} from './structure-navigation.ts';
import {damageResource,resourceMaxHp} from './thing-damage.ts';
import {removeFilth} from './filth.ts';
import {createShipChunk256} from './ship-chunk-256.ts';
import {mtbEventOccurs360} from './inspirations-360.ts';
import {homeIncidentsBlocked261,tempMapModern261} from './temp-map-incidents-261.ts';
import {isRandy629,storytellerIncidents347} from './game-profile.ts';
import {recordHomeIncident341} from './recent-incidents-341.ts';
import type {MiniTurretBombWave} from './bomb-state.ts';
import {SHIP_CHUNK_CHECK_INTERVAL,SHIP_CHUNK_EXPLOSION_RADIUS,SHIP_CHUNK_INCOMING_LIMIT,isShipChunkDropSchema,type ShipChunkDropState} from './ship-chunk-drop-state.ts';
import type {World,Cell} from './types.ts';

/** Core StorytellerComp_ShipChunkDrop, IncidentWorker_ShipChunkDrop and the
 * ShipChunkIncoming skyfaller (1.6.4871).
 *
 * Every storyteller interval (1000 Core ticks, 100 Elsewhere ticks) one
 * Rand.MTBEventOccurs draw on a mean time of 20 days in the first year, 40,
 * 80 then 135 days at 2.75 years. A fired incident looks for a landing cell
 * near the map centre (CellFinderLoose.TryFindSkyfallerCell: 2x2, fogless,
 * standable, Light terrain, no thick roof, no item, building or skyfaller,
 * 10 cells from the edge, no colonist within 14 cells), drops 1 to 4 chunks
 * (weights 1, .95, .7, .4, the last three scaled down over the first 1.2
 * years) within 5 cells of the first, each falling 120 to 200 Core ticks.
 * At impact: roof punched 15 ticks before, a Bomb explosion of radius 2 and
 * 25 damage (explosionDamageFactor .5) that spares the chunk, then the chunk
 * itself (ShipChunk, 40 steel and 11 components when deconstructed). */
export {SHIP_CHUNK_DROP_SCHEMA,SHIP_CHUNK_CHECK_INTERVAL,SHIP_CHUNK_EXPLOSION_RADIUS,SHIP_CHUNK_EXPLOSION_DAMAGE,SHIP_CHUNK_INCOMING_LIMIT,isShipChunkDropSchema} from './ship-chunk-drop-state.ts';
export type {ShipChunkIncoming,ShipChunkDropState} from './ship-chunk-drop-state.ts';

function random(state:ShipChunkDropState):number {
  let value=state.rng;value^=value<<13;value^=value>>>17;value^=value<<5;
  state.rng=value>>>0;return state.rng/0x100000000;
}
const rangeInclusive=(draw:()=>number,min:number,max:number)=>min+Math.floor(draw()*(max-min+1));
const shipChunkCells=(cell:Cell):Cell[]=>[{x:cell.x,z:cell.z},{x:cell.x+1,z:cell.z},{x:cell.x,z:cell.z+1},{x:cell.x+1,z:cell.z+1}];

/** ShipChunkDropMTBDaysCurve over the years of play (TicksGame / 3600000). */
export function shipChunkDropMtbDays(years:number):number {
  const curve=[[0,20],[1,40],[2,80],[2.75,135]] as const;
  if(years<=curve[0][0])return curve[0][1];
  for(let i=1;i<curve.length;i++)if(years<=curve[i]![0]){
    const [x,y]=curve[i]!,[bx,by]=curve[i-1]!;return by+(years-bx)/(x-bx)*(y-by);
  }
  return curve[curve.length-1]![1];
}
/** RandomCountToDrop: one weighted draw, the extra chunks becoming rarer
 * over the first 1.2 years (factor 1 down to .1). */
export function shipChunkCount(years:number,draw:()=>number):number {
  const factor=Math.min(1,Math.max(.1,1+years/1.2*(.1-1)));
  const weights=[1,.95*factor,.7*factor,.4*factor];
  const roll=draw()*weights.reduce((sum,w)=>sum+w,0);
  let sum=0;for(let i=0;i<weights.length;i++){sum+=weights[i]!;if(sum>=roll)return i+1;}
  return weights.length;
}

/** One landing capture for an incident; rebuilt for each search because an
 * earlier chunk of the same incident occupies its cells. */
export function captureShipChunkLanding(w:World){
  const physical=captureActualLocalDistricts256(w),occupied=new Set<number>(),items=new Set<number>(),skyfallers=new Set<number>();
  for(const s of w.structures)for(const p of footprintCells(s))occupied.add(p.z*w.width+p.x);
  for(const j of w.jobs)if(j.construction==='frame')for(const p of footprintCells(j))occupied.add(p.z*w.width+p.x);
  // A steam geyser is a 2x2 Building of the map.
  for(const g of w.geysers?.items??[])for(let z=g.z;z<=g.z+1;z++)for(let x=g.x;x<=g.x+1;x++)occupied.add(z*w.width+x);
  for(const p of [...w.piles,...w.packed])if(p.owner.type==='ground')items.add(p.owner.z*w.width+p.owner.x);
  for(const p of w.meteorites465?.incoming??[])for(const c of meteoriteFootprint465(p.cell,p.reflected))skyfallers.add(c.z*w.width+c.x);
  for(const p of w.crashedShipIncoming462??[])for(let z=p.cell.z-1;z<=p.cell.z+1;z++)for(let x=p.cell.x-2;x<=p.cell.x+3;x++)skyfallers.add(z*w.width+x);
  if(w.startingArrival&&w.startingArrival.phase!=='opened')for(const p of w.startingArrival.pods)skyfallers.add(p.cell.z*w.width+p.cell.x);
  for(const p of w.shipChunkDrop?.incoming??[])for(const c of shipChunkCells(p.cell))skyfallers.add(c.z*w.width+c.x);
  const colonists=w.pawns.filter(p=>isColonist(p)&&p.state!=='dead'&&p.body?.pileId===undefined&&p.body?.lostAt===undefined);
  const admissible=(cell:Cell):boolean=>{
    for(const p of shipChunkCells(cell)){
      if(p.x<0||p.z<0||p.x>=w.width||p.z>=w.height)return false;
      const i=p.z*w.width+p.x,tile=w.tiles[i];
      if(!tile||foggedCell256(w,i)||!physical.standable(i)||roofKindAt(w,i)==='natural-thick'||!terrainSupportsAffordance256(tile,'Light',w)||items.has(i)||occupied.has(i)||skyfallers.has(i))return false;
    }
    // SkyfallerUtility.CanPossiblyFallOnColonist: the 2x2 rectangle expanded
    // by max(ceil(2) + 7, 14) cells, since the chunk explodes.
    if(colonists.some(p=>p.x>=cell.x-14&&p.x<=cell.x+15&&p.z>=cell.z-14&&p.z<=cell.z+15))return false;
    // minDistToEdge 10, on the root cell.
    return Math.min(cell.x,cell.z,w.width-cell.x-1,w.height-cell.z-1)>=10;
  };
  return {admissible};
}
/** CellFinder.TryFindRandomCellNear: twenty uniform tries in the square
 * (Core clamps it to the map size inclusive), then every cell of the square
 * in the order of two shuffled coordinate lists. */
export function findShipChunkCell(w:World,root:Cell,squareRadius:number,draw:()=>number,capture=captureShipChunkLanding(w)):Cell|undefined {
  const minX=Math.max(0,root.x-squareRadius),maxX=Math.min(w.width,root.x+squareRadius);
  const minZ=Math.max(0,root.z-squareRadius),maxZ=Math.min(w.height,root.z+squareRadius);
  for(let i=0;i<20;i++){
    const c={x:rangeInclusive(draw,minX,maxX),z:rangeInclusive(draw,minZ,maxZ)};
    if(capture.admissible(c))return c;
  }
  const shuffle=(min:number,max:number)=>{
    const list=Array.from({length:max-min+1},(_,i)=>min+i);
    for(let n=list.length;n>1;){n--;const index=rangeInclusive(draw,0,n),value=list[index]!;list[index]=list[n]!;list[n]=value;}
    return list;
  };
  const xs=shuffle(minX,maxX),zs=shuffle(minZ,maxZ);
  for(const x of xs)for(const z of zs)if(capture.admissible({x,z}))return {x,z};
  return undefined;
}

/** Adopted on the first played step of a storyteller with incident comps;
 * loading never adopts and no past interval is replayed. */
export function adoptShipChunkDrop(world:World):void {
  if(!isShipChunkDropSchema(world.schemaVersion)||world.shipChunkDrop||tempMapModern261(world)||homeIncidentsBlocked261(world)||!storytellerIncidents347(world))return;
  world.shipChunkDrop={revision:1,rng:((world.seed^0x5c1c0d40)>>>0)||1,incoming:[]};
}

/** Storyteller.TryFire of IncidentWorker_ShipChunkDrop. CanFireNow searches
 * once (the second check of the same tick reads Core's cached result), then
 * TryExecuteWorker searches again before dropping. */
export function fireShipChunkDrop(world:World,state:ShipChunkDropState,draw:()=>number=()=>random(state)):boolean {
  if(world.site?.revision!==3||world.width<=20||world.height<=20||rowDisabled655(world,'ship-chunk-drop'))return false;
  const centre={x:Math.floor(world.width/2),z:Math.floor(world.height/2)};
  if(!findShipChunkCell(world,centre,999999,draw))return false;
  const first=findShipChunkCell(world,centre,999999,draw);if(!first)return false;
  const core=effectiveCore297(world),years=core/3_600_000,count=shipChunkCount(years,draw);
  const spawn=(cell:Cell)=>{if(state.incoming.length<SHIP_CHUNK_INCOMING_LIMIT)state.incoming.push({bornAtCore:core,impactCore:core+rangeInclusive(draw,120,200),roofHit:false,cell});};
  spawn(first);
  for(let i=0;i<count-1;i++){const near=findShipChunkCell(world,first,5,draw);if(near)spawn(near);}
  recordHomeIncident341(world,'ship-chunk-drop');
  world.events.push({tick:world.tick,type:'command',message:'Des débris de vaisseau tombent du ciel près de la colonie. Démontez-les pour récupérer de l’acier et des composants.'});
  if(world.events.length>80)world.events.splice(0,world.events.length-80);
  return true;
}

/** The comp's interval: O(1) between checks, no draw at tick zero
 * (DaysPassedSinceSettleFloat <= minDaysPassed 0). */
export function advanceShipChunkDrop(world:World):void {
  const state=world.shipChunkDrop;
  // Schema 629: Randy has no ShipChunkDrop comp; his RandomMain draws the category.
  if(!state||!world.gameProfile||world.tick<=0||world.tick%SHIP_CHUNK_CHECK_INTERVAL!==0||homeIncidentsBlocked261(world)||!storytellerIncidents347(world)||isRandy629(world))return;
  const years=world.tick*10/3_600_000;
  if(!mtbEventOccurs360(shipChunkDropMtbDays(years),60000,1000,()=>random(state)))return;
  fireShipChunkDrop(world,state);
}

/** GenPlace.TryPlaceThing(Near) for the 2x2 chunk: the landing cell, then the
 * Core radial passes (9 cells, radius 3, radius 12.9). A cell is usable when
 * the whole rectangle is inside the map on Light terrain, its root walkable,
 * and holds no building, frame or rock (Elsewhere does not wipe edifices). */
export function shipChunkPlaceCell(w:World,centre:Cell):Cell|undefined {
  const physical=captureActualLocalDistricts256(w),pattern=caveRadialPattern256(12.9),middle=caveRadialPattern256(3).count;
  const occupied=new Set<number>();
  for(const s of w.structures)for(const p of footprintCells(s))occupied.add(p.z*w.width+p.x);
  for(const j of w.jobs)if(j.construction==='frame')for(const p of footprintCells(j))occupied.add(p.z*w.width+p.x);
  for(const g of w.geysers?.items??[])for(let z=g.z;z<=g.z+1;z++)for(let x=g.x;x<=g.x+1;x++)occupied.add(z*w.width+x);
  const usable=(c:Cell):boolean=>{
    if(c.x<0||c.z<0||c.x+1>=w.width||c.z+1>=w.height||!physical.normalWalkable(c.z*w.width+c.x))return false;
    return shipChunkCells(c).every(p=>{const i=p.z*w.width+p.x,tile=w.tiles[i]!;return !occupied.has(i)&&!tile.mineable&&!tile.collapsedRock&&terrainSupportsAffordance256(tile,'Light',w);});
  };
  for(const end of [9,middle,pattern.count])for(let i=0;i<end;i++){
    const offset=pattern.offsets[i]!,c={x:centre.x+offset[0],z:centre.z+offset[1]};
    if(usable(c))return c;
  }
  return undefined;
}

/** Skyfaller.Tick for every chunk in flight, at the actual Core frontier. */
export function advanceShipChunkImpacts(w:World,core=effectiveCore297(w)):{changed:boolean;unplaced:number}{
  const result={changed:false,unplaced:0},state=w.shipChunkDrop;
  if(!state?.incoming.length)return result;
  for(const p of [...state.incoming]){
    if(!p.roofHit&&core>=p.impactCore-15){hitSkyfallerRoof256(w,p.cell,core,shipChunkCells(p.cell));p.roofHit=true;result.changed=true;}
    if(core<p.impactCore)continue;
    if(!Number.isSafeInteger(w.nextId+2))throw Error('Ship chunk impact exhausted its real identity space');
    // GenMath.RoundRandom(50 * .5) reads one Value even for an integer.
    healthRandom(w);
    const chunkId=w.nextId++,waveId=w.nextId++;
    const wave:MiniTurretBombWave={id:waveId,sourceId:chunkId,center:{...p.cell},startedAtCore:core,advancedAtCore:core,
      cells:captureBombCells(w,p.cell,SHIP_CHUNK_EXPLOSION_RADIUS,true),nextCell:0,damagedThingKeys:[`structure:${chunkId}`],shipChunkDrop:true};
    (w.bombWaves??=[]).push(wave);w.bombWaves.sort((a,b)=>a.id-b.id);
    const cell=shipChunkPlaceCell(w,p.cell);
    if(cell){
      const inside=(c:Cell)=>c.x>=cell.x&&c.x<=cell.x+1&&c.z>=cell.z&&c.z<=cell.z+1;
      // WipeMode.Vanish: the pass-through chunk wipes plants and filth; items
      // and actors stay under it.
      for(const plant of w.resources.filter(inside))damageResource(w,plant,resourceMaxHp(plant),'replacement');
      for(const f of [...w.filth?.items??[]])if(inside(f))removeFilth(w,f);
      appendStructureEntries(w,createShipChunk256(chunkId,cell));
    }else result.unplaced++;
    state.incoming=state.incoming.filter(candidate=>candidate!==p);result.changed=true;
  }
  return result;
}

const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const int=(v:unknown,min:number,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
function closed(v:unknown,keys:readonly string[]):v is Record<string,unknown>{
  return plain(v)&&Reflect.ownKeys(v).every(k=>typeof k==='string'&&keys.includes(k)&&Object.getOwnPropertyDescriptor(v,k)?.enumerable===true&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value'))&&keys.every(k=>Object.hasOwn(v,k));
}
function dense(v:unknown):v is unknown[]{
  if(!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||Reflect.ownKeys(v).length!==v.length+1)return false;
  for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d?.enumerable||!Object.hasOwn(d,'value'))return false;}
  return true;
}
/** Absent before its schema; then the stream and the chunks still in flight,
 * each landing strictly after the saved Core frontier. */
export function validShipChunkDrop(input:unknown,version:number,w:Pick<World,'tick'|'width'|'height'|'schemaVersion'|'phaseCore297'>):boolean {
  if(!plain(input))return false;
  if(!Object.hasOwn(input,'shipChunkDrop'))return !('shipChunkDrop' in input);
  const field=Object.getOwnPropertyDescriptor(input,'shipChunkDrop');
  if(!isShipChunkDropSchema(version)||!field?.enumerable||!Object.hasOwn(field,'value')||!closed(field.value,['revision','rng','incoming']))return false;
  const state=field.value,now=effectiveCore297(w as World);
  if(state.revision!==1||!int(state.rng,1,0xffffffff)||!dense(state.incoming)||state.incoming.length>SHIP_CHUNK_INCOMING_LIMIT)return false;
  for(const p of state.incoming){
    if(!closed(p,['bornAtCore','impactCore','roofHit','cell'])||!int(p.bornAtCore,0,now)||!int(p.impactCore,Math.max(now+1,p.bornAtCore+120),p.bornAtCore+200)
      ||typeof p.roofHit!=='boolean'||p.roofHit&&now<p.impactCore-15||!closed(p.cell,['x','z'])||!int(p.cell.x,0,w.width-2)||!int(p.cell.z,0,w.height-2))return false;
  }
  return true;
}
