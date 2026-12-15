import {isRoughHewnStone557} from './rough-hewn-stone-557.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {structureAnchors} from './structure-navigation.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {isSchema277OrLater} from './schema-compatibility-257.ts';
import {isSmoothedStone281} from './smooth-floor-terrain-281.ts';
import {terrainAcceptsFilth256} from './natural-terrain-runtime-256.ts';
import { isRoofed } from './roof-rules.ts';
import { isGrowingTerrain } from './soil.ts';
import { captureCleanliness,shelteredPawnFilth383 } from './filth-room.ts';
import { ensureFilth,filthRandom,filthCheckPeriod,FILTH_DEFINITIONS,terrainFilth399,type FilthKind,type FilthRecord,type FilthFeet } from './filth-rules.ts';
import {STRAW_MATTING_365,filthHonoursMultiplier365,isStrawCouchSchema365} from './straw-couch-365.ts';
import {filthAtCell379,filthAtKind379,filthAppended379,filthRemoved379} from './filth-directory-379.ts';
import {CORE_ANIMAL_DATA_256} from './animal-core-data-v256.ts';
import {NATIVE_SEVEN_PROFILE_DATA_256} from './native-seven-profile-data-256.ts';
import {duckFlying256} from './duck-flight-state-256.ts';
import type {AnimalSpeciesId} from './animal-species.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type { Cell,Pawn,Tile,World } from './types.ts';
export type { FilthKind,FilthRecord,FilthState,FilthFeet } from './filth-rules.ts';
export { FILTH_KINDS,FILTH_DEFINITIONS } from './filth-rules.ts';
export { roomCleanliness,captureCleanliness } from './filth-room.ts';
const inside=(w:World,c:Cell)=>Number.isInteger(c.x)&&Number.isInteger(c.z)&&c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height;
/** Filth needs walkable ground, not an empty storage slot. Tables/chunks can
 * carry traces; walls, cooler shells and natural rock cannot. */
export function filthWalkable(w:World,c:Cell):boolean {
  if(!inside(w,c)||!terrainAcceptsFilth256(w.tiles[c.z*w.width+c.x]!))return false;
  // The structures anchored on this in-map cell, from the shared anchor index:
  // the same set as testing every structure's anchor against it.
  return !structureAnchors(w).anchoredAt(c.x,c.z).some(s=>s.kind==='vent'||s.kind==='wall'||s.kind==='cooler');
}
/** Literal terrain mask, *before* the separate Core roof/room exception. */
export const animalFilthPawnTerrain383=(tile:Pick<Tile,'terrain'|'floor'|'bridge'>):boolean=>!!tile.bridge||(tile.floor?tile.floor!=='broken-asphalt':isSmoothedStone281(tile.terrain)||isRoughHewnStone557(tile.terrain));
function accepted(w:World,c:Cell,kind:FilthKind,spontaneous=false):boolean {
  const tile=w.tiles[c.z*w.width+c.x]!;
  if(kind==='animal-filth'||w.schemaVersion>=383&&spontaneous&&kind==='slime'){
    // Core natural soil/roads accept Unnatural but not Terrain/Pawn. Rough
    // stone also accepts Terrain, unlike the full mask of smoothed floors.
    if(animalFilthPawnTerrain383(tile))return true;
    if(!spontaneous)return tile.terrain==='rough-stone'&&tile.floor===undefined;
    return shelteredPawnFilth383(w,c);
  }
  if(tile.floor||tile.bridge)return true;
  if(!spontaneous)return tile.terrain==='rough-stone'||isSmoothedStone281(tile.terrain)||isRoughHewnStone557(tile.terrain)||kind!=='dirt'&&kind!=='sand'&&kind!=='trash';
  if(isRoofed(w,c.z*w.width+c.x))return true;
  const room=captureCleanliness(w).room(c);return !!room&&room.cells.size-room.covered<Math.ceil(room.cells.size*.25);
}
/** Schema 365, Core FilthMaker.CanMakeFilth: a new filth on straw matting
 * (FilthMultiplier 0.05) is refused when Rand.Value exceeds the multiplier,
 * before any acceptance check; thickening an existing filth draws nothing.
 * The draw uses the filth stream and only happens on straw matting, which
 * exists only from 365. */
function strawMattingRefuses365(w:World,c:Cell,kind:FilthKind):boolean {
  if(w.tiles[c.z*w.width+c.x]!.floor!=='straw-matting'||!isStrawCouchSchema365(w.schemaVersion)||!filthHonoursMultiplier365(kind))return false;
  return filthRandom(ensureFilth(w))>STRAW_MATTING_365.filthMultiplier;
}
/** Filth.maxThickness: five layers, one for an oil smear (schema 628). */
const maxFilthThickness628=(kind:FilthKind):number=>kind==='oil-smear'||kind==='fuel-puddle'?1:5;
function put(w:World,c:Cell,kind:FilthKind,spontaneous=false):boolean {
  if(!filthWalkable(w,c))return false;
  const found=filthAtKind379(w,c,kind);
  if(found){if(found.thickness>=maxFilthThickness628(kind))return false;found.thickness++;found.grownCore=isCorePhysicalSchema297(Number(w.schemaVersion))?effectiveCore297(w):w.tick*10;return true;}
  if(strawMattingRefuses365(w,c,kind))return false;
  if(!accepted(w,c,kind,spontaneous)||!Number.isSafeInteger(w.nextId+1)||(w.filth?.items.length??0)>=w.width*w.height*(w.schemaVersion>=439?14:w.schemaVersion>=399?13:w.schemaVersion>=383?11:w.schemaVersion>=290?10:w.schemaVersion>=256?9:6))return false;
  const state=ensureFilth(w),d=FILTH_DEFINITIONS[kind],period=filthCheckPeriod(w),now=isCorePhysicalSchema297(Number(w.schemaVersion))?effectiveCore297(w):w.tick*10;
  // A cell's phase is stable; adding another trace never rerolls rain chronology.
  const phase=((Math.imul(c.z*w.width+c.x,1103515245)>>>0)%(period));
  const nextCheckCore=now+((phase-now%period+period)%period||period);
  const record={id:w.nextId++,kind,x:c.x,z:c.z,thickness:1,grownCore:now,expiresAfterCore:Math.floor((d.minDays+filthRandom(state)*(d.maxDays-d.minDays))*60000),nextCheckCore};state.items.push(record);filthAppended379(w,record);return true;
}
/** Actual deposits only. A blocked/full cell tries the eight neighbors in a
 * private shuffled order; rejected terrain alone does not spill outward. */
export function addFilth(w:World,c:Cell,kind:FilthKind,count=1,spontaneous=false):boolean {
  if(w.schemaVersion<89||w.schemaVersion<628&&(kind==='machine-bits'||kind==='oil-smear')||w.schemaVersion<630&&kind==='fuel-puddle'||w.schemaVersion<439&&kind==='loose-ground'||w.schemaVersion<399&&(kind==='amniotic-fluid'||kind==='sand')||w.schemaVersion<383&&kind==='animal-filth'||kind==='firefoam'&&(Number(w.schemaVersion)!==290&&(Number(w.schemaVersion)!==291&&(Number(w.schemaVersion)!==292&&(Number(w.schemaVersion)!==293&&(Number(w.schemaVersion)!==294&&(Number(w.schemaVersion)!==295&&(Number(w.schemaVersion)!==296&&!isCorePhysicalSchema297(Number(w.schemaVersion)))))))))||w.schemaVersion<256&&(kind==='rock-rubble'||kind==='building-rubble'||kind==='slime')||!inside(w,c)||!Object.hasOwn(FILTH_DEFINITIONS,kind)||!Number.isSafeInteger(count)||count<1||count>100)return false;
  let made=false;
  for(let n=0;n<count;n++){
    if(put(w,c,kind,spontaneous)){made=true;continue;}
    if(filthWalkable(w,c)&&!filthAtCell379(w,c).some(f=>f.kind===kind&&f.thickness>=maxFilthThickness628(kind)))continue;
    const around:Cell[]=[];for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(dx||dz)around.push({x:c.x+dx,z:c.z+dz});
    const state=ensureFilth(w);for(let i=around.length-1;i>0;i--){const j=Math.floor(filthRandom(state)*(i+1));[around[i],around[j]]=[around[j]!,around[i]!];}
    for(const target of around)if(inside(w,target)&&put(w,target,kind)){made=true;break;}
  }return made;
}
export function removeFilth(w:World,f:FilthRecord):void {
  if(!w.filth)return;const before=w.filth.items;w.filth.items=before.filter(v=>v!==f);filthRemoved379(w,before,f);
  for(const p of w.pawns)if(p.cleaning?.targets.includes(f.id)){
    const task=p.cleaning,active=task.targets[0]===f.id;task.targets=task.targets.filter(id=>id!==f.id);
    if(active){task.progress=0;task.phase='approach';p.path=[];}
    if(!task.targets.length){delete p.cleaning;p.planCooldown=0;if(p.state==='working')p.state='idle';}
  }
}
export function thinFilth(w:World,f:FilthRecord):void {if(f.thickness>1)f.thickness--;else removeFilth(w,f);}
export function advanceFilth(w:World,rainRate:number):void {
  if(!w.filth?.items.length)return;const state=w.filth,now=w.tick*10,period=filthCheckPeriod(w);
  for(const f of [...state.items])while(f.nextCheckCore<=now&&state.items.includes(f)){
    const when=f.nextCheckCore;f.nextCheckCore+=period;
    if(FILTH_DEFINITIONS[f.kind].rain&&!isRoofed(w,f.z*w.width+f.x)&&filthRandom(state)<Math.max(0,Math.min(1,rainRate)))thinFilth(w,f);
    if(when-f.grownCore>f.expiresAfterCore&&state.items.includes(f))removeFilth(w,f);
  }
}
/** Call once on physical entry, not on edge commitment (x/z can be ahead of
 * rendered arrival). No timers based on wall time or idle standing generation. */
export function recordFilthMovement(w:World,p:Pawn):void {
  if(w.schemaVersion<89||p.state==='dead')return;
  const state=ensureFilth(w),tile=w.tiles[p.z*w.width+p.x]!,feet=p.filthFeet??={carried:[]};
  if(filthRandom(state)<.05)for(let i=feet.carried.length-1;i>=0;i--){const c=feet.carried[i]!;if(filthWalkable(w,p)&&accepted(w,p,c.kind)&&addFilth(w,p,c.kind)){if(--c.thickness===0)feet.carried.splice(i,1);}}
  const gain=(kind:FilthKind)=>{const held=feet.carried.find(c=>c.kind===kind);if(held){if(held.thickness<5)held.thickness++;}else feet.carried.push({kind,thickness:1});};
  if(filthRandom(state)<.1){
    if(!tile.floor&&!tile.bridge&&isGrowingTerrain(tile.terrain)){feet.lastTerrain='dirt';if(!feet.carried.some(c=>c.kind==='dirt'))gain('dirt');}
    // Thinning a record thicker than 1 never removes it: the array stays as it is.
    for(const f of filthAtCell379(w,p))if(f.kind!=='loose-ground'&&f.kind!=='rock-rubble'&&f.kind!=='building-rubble'&&f.thickness>1&&w.tick*10-f.grownCore>400){gain(f.kind);thinFilth(w,f);}
  }
  if(filthRandom(state)<.005)addFilth(w,p,feet.lastTerrain&&filthRandom(state)<.66?'dirt':'trash',1,true);
  if(!feet.carried.length&&!feet.lastTerrain)delete p.filthFeet;
}
export function recordFilthMovement297(w:World,p:Pawn):boolean {
  if(!isCorePhysicalSchema297(Number(w.schemaVersion)))throw Error('Physical filth entry requires297');
  let changed=false;
  if(p.state==='dead')return false;
  const state=ensureFilth(w),tile=w.tiles[p.z*w.width+p.x]!,feet=p.filthFeet??={carried:[]};
  if(filthRandom(state)<.05)for(let i=feet.carried.length-1;i>=0;i--){const c=feet.carried[i]!;if(filthWalkable(w,p)&&accepted(w,p,c.kind)&&(c.kind!=='animal-filth'||!strawMattingRefuses365(w,p,c.kind))&&addFilth(w,p,c.kind)){changed=true;if(--c.thickness===0)feet.carried.splice(i,1);}}
  const gain=(kind:FilthKind)=>{const held=feet.carried.find(c=>c.kind===kind);if(held){if(held.thickness<5)held.thickness++;}else feet.carried.push({kind,thickness:1});};
  if(filthRandom(state)<.1){
    const dust=tile.floor||tile.bridge?undefined:w.schemaVersion>=399&&(tile.terrain==='sand'||tile.terrain==='soft-sand')?'sand':isGrowingTerrain(tile.terrain)?'dirt':undefined;
    if(dust){feet.lastTerrain=dust;if(!feet.carried.some(c=>c.kind===dust))gain(dust);}
    // Thinning a record thicker than 1 never removes it: the array stays as it is.
    for(const f of filthAtCell379(w,p))if(f.kind!=='loose-ground'&&f.kind!=='rock-rubble'&&f.kind!=='building-rubble'&&f.thickness>1&&effectiveCore297(w)-f.grownCore>400){
      gain(f.kind);if(w.schemaVersion>=399&&terrainFilth399(f.kind,w.schemaVersion))feet.lastTerrain=f.kind;
      thinFilth(w,f);changed=true;
    }
  }
  if(filthRandom(state)<.005)changed=addFilth(w,p,feet.lastTerrain&&filthRandom(state)<.66?feet.lastTerrain:'trash',1,true)||changed;
  if(!feet.carried.length&&!feet.lastTerrain)delete p.filthFeet;
  return changed;
}

/** Resolved Core FilthRate facts for *all* admitted animal definitions.
 * Snapshot once, not a stat reconstruction or definition walk on each step. */
export const ANIMAL_FILTH_RATES_383=Object.freeze(Object.fromEntries([
  ...Object.entries(CORE_ANIMAL_DATA_256).map(([id,f])=>[id,f.stats.FilthRate]),
  ...Object.entries(NATIVE_SEVEN_PROFILE_DATA_256).map(([id,f])=>[id,f.filthRate]),
]) as Record<AnimalSpeciesId,number>);
const ANIMAL_FILTH_CHANCES_383=Object.freeze(Object.fromEntries(Object.entries(ANIMAL_FILTH_RATES_383).map(([id,rate])=>[id,Math.fround(rate*Math.fround(.005))])) as Record<AnimalSpeciesId,number>);
// Core terrains whose generatedFilth is Filth_Dirt.
const DIRT_GENERATING_TERRAIN_383=new Set(['grass','soil','soil-natural','mossy-soil','marshy-soil','rich-soil','riverbank','gravel','mud','ice','packed-dirt','marsh']);
/** Pawn_FilthTracker.Notify_EnteredNewCell, Core animal producer. This is
 * called by the paid arrival owner once at the actual Core, never standing,
 * taking a decision, in inventory/capsules, or during an air path. Only the
 * three inexpensive draws happen on every step; lookup, pickup, deposition
 * and room/roof admission are done on their real successful branches. The
 * pre-existing private filth RNG and actual filth state remain the owners. */
export function recordAnimalFilthMovement383(w:World,a:WildAnimal):boolean {
  if(w.schemaVersion<383||a.state==='dead'||duckFlying256(a.flight))return false;
  const state=ensureFilth(w);let feet=a.filthFeet,changed=false;
  if(filthRandom(state)<.05&&feet)for(let i=feet.carried.length-1;i>=0;i--){
    const c=feet.carried[i]!;
    // Core CanDropAt first, then TryMakeFilth. An existing trace can be
    // thickened without a second matting draw; a new trace checks again.
    if(filthWalkable(w,a)&&accepted(w,a,c.kind)&&!strawMattingRefuses365(w,a,c.kind)&&addFilth(w,a,c.kind)){changed=true;if(--c.thickness===0)feet.carried.splice(i,1);}
  }
  if(filthRandom(state)<.1){
    const tile=w.tiles[a.z*w.width+a.x]!;
    const dust=tile.floor||tile.bridge?undefined:w.schemaVersion>=399&&(tile.terrain==='sand'||tile.terrain==='soft-sand')?'sand':DIRT_GENERATING_TERRAIN_383.has(tile.terrain)?'dirt':undefined;
    if(dust){
      feet??=a.filthFeet={carried:[]};feet.lastTerrain=dust;
      if(!feet.carried.some(f=>f.kind===dust))feet.carried.push({kind:dust,thickness:1});
    }
    // Core traverses the current cell's thing list backwards and can only
    // take mature traces thicker than 1. This never removes its ground owner.
    if(state.items.length){const rows=filthAtCell379(w,a),now=effectiveCore297(w);
      for(let i=rows.length-1;i>=0;i--){const f=rows[i]!;
        if(f.kind==='loose-ground'||f.kind==='rock-rubble'||f.kind==='building-rubble'||f.thickness<=1||now-f.grownCore<=400)continue;
        feet??=a.filthFeet={carried:[]};const held=feet.carried.find(v=>v.kind===f.kind);
        if(held){if(held.thickness<5)held.thickness++;}else feet.carried.push({kind:f.kind,thickness:1});
        if(w.schemaVersion>=399&&terrainFilth399(f.kind,w.schemaVersion))feet.lastTerrain=f.kind;
        thinFilth(w,f);changed=true;
      }
    }
  }
  if(filthRandom(state)<ANIMAL_FILTH_CHANCES_383[a.species]){
    const insect=a.species==='megascarab'||a.species==='spelopede'||a.species==='megaspider';
    // A walking pawn in shallow water stands on a valid cell, but the
    // water's zero terrain mask refuses filth. This is rejection, not the
    // separate Core propagation of a physically blocked/full destination.
    if(terrainAcceptsFilth256(w.tiles[a.z*w.width+a.x]!))changed=addFilth(w,a,insect?'slime':'animal-filth',1,true)||changed;
  }
  if(feet&&!feet.carried.length&&!feet.lastTerrain)delete a.filthFeet;
  return changed;
}
/** Parent supplies the actual medical bleed rate per day and posture, so a
 * transported patient deposits at their physical carrier rather than old cell. */
export function bleedFilth(w:World,cell:Cell,rate:number,lying:boolean,bodySize=1):boolean {
  if(w.schemaVersion<89||!Number.isFinite(rate)||rate<.1||!inside(w,cell))return false;
  return filthRandom(ensureFilth(w))<Math.min(1,rate*bodySize*(lying?.0004:.004)*10)&&addFilth(w,cell,'blood');
}

/** Only already-carried traces on the new animal/mechanical carrier. No new
 * ambient dirt/trash behaviour is inferred for their older controllers. */
export function recordShipCasketFilthMovement277(w:World,p:Cell&{state:string;filthFeet?:import('./filth-rules.ts').FilthFeet}):void {
 if(!isSchema277OrLater(w.schemaVersion)||p.state==='dead'||!p.filthFeet)return;const feet=p.filthFeet,state=ensureFilth(w);
 if(filthRandom(state)<.05)for(let i=feet.carried.length-1;i>=0;i--){const carried=feet.carried[i]!;if(filthWalkable(w,p)&&accepted(w,p,carried.kind)&&addFilth(w,p,carried.kind)&&--carried.thickness===0)feet.carried.splice(i,1);}
 if(!feet.carried.length&&!feet.lastTerrain)delete p.filthFeet;
}
