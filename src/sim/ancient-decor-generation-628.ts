/** Schema 628: the outdoor ruin decor of the base game, scattered on a new
 * map after the rest of its generation. Original code from Core 1.6.4871
 * GenStep_ScatterRoadDebris, GenStep_ScatterAncientFences and
 * GenStep_ScatterAncientMechs (and their Scatterer base: ten cells of spacing
 * between spots, a cell search that avoids the five-cell edge, a thing drawn
 * once per step and again after each placement).
 *
 * Adaptation, decided by the lead: Core without Ideology runs none of these
 * steps, and the reference maps contain none of their buildings. They are
 * added here as a late pass drawn on private seed streams (the Core SeedParts),
 * so that the same seed keeps its terrain, plants, ruins, animals and fog
 * exactly as before and only gains this decor on top. Nothing is replaced: a
 * cell holding any Thing is refused, and a fence cell holding one is skipped.
 * The pass keeps away from the colony start spot. */
import {ANCIENT_DECOR_628,ancientDecorCells628,type AncientDecorKind628} from './ancient-decor-data-628.ts';
import {createAncientDecor628} from './ancient-decor-628.ts';
import {captureGeographicGenerationReachability256} from './geographic-generation-reachability-256.ts';
import {findLocalNotEdgeCell256} from './local-cell-selection-256.ts';
import {isRoofed} from './roof-rules.ts';
import {terrainSupportsAffordance256,terrainIsWater256} from './natural-terrain-runtime-256.ts';
import {isRoadFloor256} from './road-ground-256.ts';
import {footprintCells} from './definitions.ts';
import {START_STRUCTURE_PHYSICS_256} from './player-start-physics-256.ts';
import {geyserCells256} from './local-geyser-state-256.ts';
import {addFilth} from './filth.ts';
import type {FilthKind} from './filth-rules.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {AncientRect256} from './local-ancient-placement-256.ts';
import type {Cell,Orientation,Structure,World} from './types.ts';

/** Core SeedParts of the three steps. */
export const ANCIENT_DECOR_SEEDS_628=Object.freeze({roadDebris:765346456,fences:344678634,mechs:1034745625});
/** Core values of the three steps (GenStep_Scatterer.minSpacing, the debris and fence counts, the fence square and run, the walker part chances);
 * only the cells kept clear around the colony start are Elsewhere's own. Read by the rules page. */
export const ANCIENT_DECOR_PARAMS_628=Object.freeze({
  minSpacing:10,startClearance:15,
  debrisCount:Object.freeze([1,2] as const),debrisCountOnRoads:Object.freeze([2,3] as const),engineBlockChance:.5,engineBlockRadius:10,
  fenceRuns:Object.freeze([1,3] as const),fenceSide:Object.freeze([6,12] as const),fenceRunShare:Object.freeze([.2,.4] as const),fenceSkipChance:.25,
  mechWrecks:1,walkerLegChance:.75,walkerClawChance:.75,
});
const P=ANCIENT_DECOR_PARAMS_628,MIN_SPACING=P.minSpacing,START_CLEARANCE=P.startClearance;
/** ScatterRoadDebris.Debris, in Core order. */
const ROAD_DEBRIS:readonly AncientDecorKind628[]=['ancient-rusted-car-frame','ancient-rusted-jeep','ancient-rusted-car','ancient-tank','ancient-pod-car','ancient-hydrant'];
const MECH_WRECKS:readonly AncientDecorKind628[]=['ancient-warwalker-torso','ancient-mini-warwalker-remains','ancient-warspider-remains','ancient-warwalker-foot'];
export interface AncientDecorStreams628 {roadDebris:WorldGenerationRandom;fences:WorldGenerationRandom;mechs:WorldGenerationRandom}
export interface AncientDecorReport628 {roadDebris:number;engineBlocks:number;fenceRuns:number;fenceCells:number;mechWrecks:number;mechParts:number;filth:number}

const chance=(random:WorldGenerationRandom,c:number)=>c>=1||c>0&&random.value()<c;
/** Mathf.RoundToInt: halves go to the even neighbour. */
const roundToInt=(x:number)=>{const r=Math.round(x);return Math.abs(x%1)===.5&&r%2!==0?r-1:r;};
/** IntVec3.RotatedBy(Rot4): north, east, south, west. */
const rotateOffset=(dx:number,dz:number,rot:number):[number,number]=>rot===1?[dz,-dx]:rot===2?[-dx,-dz]:rot===3?[-dz,dx]:[dx,dz];
const rectContains=(r:AncientRect256,x:number,z:number)=>x>=r.minX&&x<=r.maxX&&z>=r.minZ&&z<=r.maxZ;
const shuffle=<T>(items:T[],random:WorldGenerationRandom):T[]=>{for(let i=items.length-1;i>0;i--){const j=random.integer(0,i+1);[items[i],items[j]]=[items[j]!,items[i]!];}return items;};

export function generateAncientDecor628(w:World,input:{start:number;avoid:readonly AncientRect256[];streams:AncientDecorStreams628}):AncientDecorReport628 {
  const {width,height}=w,total=width*height,report:AncientDecorReport628={roadDebris:0,engineBlocks:0,fenceRuns:0,fenceCells:0,mechWrecks:0,mechParts:0,filth:0};
  const startX=input.start%width,startZ=Math.floor(input.start/width);
  const reach=captureGeographicGenerationReachability256(w);
  // Every cell holding a Thing, every edifice and every impassable cell, built once.
  const blocked=new Uint8Array(total),edifice=new Uint8Array(total),impassable=new Uint8Array(total);
  const mark=(mask:Uint8Array,x:number,z:number)=>{if(x>=0&&z>=0&&x<width&&z<height)mask[z*width+x]=1;};
  for(let i=0;i<total;i++){const t=w.tiles[i]!;if(t.terrain==='rock'||t.mineable||t.collapsedRock){blocked[i]=edifice[i]=impassable[i]=1;}}
  for(const s of w.structures){
    const facts=START_STRUCTURE_PHYSICS_256[s.kind];
    for(const c of footprintCells(s)){mark(blocked,c.x,c.z);if(facts.edifice)mark(edifice,c.x,c.z);if(facts.passability===2)mark(impassable,c.x,c.z);}
  }
  for(const r of w.resources)mark(blocked,r.x,r.z);
  for(const p of w.piles)if(p.owner.type==='ground')mark(blocked,p.owner.x,p.owner.z);
  for(const g of w.geysers?.items??[])for(const c of geyserCells256(width,g))if(c>=0&&c<total)blocked[c]=1;
  for(const a of w.wildlife?.animals??[])mark(blocked,a.x,a.z);
  for(const p of w.pawns)mark(blocked,p.x,p.z);
  for(const f of w.filth?.items??[])mark(blocked,f.x,f.z);
  const hasAncientRoads=w.tiles.some(t=>t.floor==='broken-asphalt');

  const cellsOf=(kind:AncientDecorKind628,x:number,z:number,rot:number)=>ancientDecorCells628({kind,x,z,orientation:rot});
  /** ScatterDebrisUtility.CanPlaceThingAt. */
  const canPlace=(kind:AncientDecorKind628,x:number,z:number,rot:number)=>{
    for(const c of cellsOf(kind,x,z,rot)){
      if(c.x<0||c.z<0||c.x>=width||c.z>=height)return false;
      const i=c.z*width+c.x;
      if(!terrainSupportsAffordance256(w.tiles[i]!,'Light',w)||isRoofed(w,i)||edifice[i]||blocked[i]||!reach.canReachMapEdgeNoPassClosedDoorsOrWater(i))return false;
    }
    return true;
  };
  const place=(kind:AncientDecorKind628,x:number,z:number,rot:number):Structure=>{
    const s=createAncientDecor628(kind,w.nextId++,x,z,(ANCIENT_DECOR_628[kind].rotatable?rot:0) as Orientation) as Structure;
    w.structures.push(s);
    for(const c of ancientDecorCells628(s as {kind:AncientDecorKind628;x:number;z:number;orientation:number})){const i=c.z*width+c.x;blocked[i]=edifice[i]=1;if(START_STRUCTURE_PHYSICS_256[kind].passability===2)impassable[i]=1;}
    return s;
  };
  /** ScatterDebrisUtility.ScatterFilthAroundThing. */
  const scatterFilth=(s:Structure,filth:FilthKind,random:WorldGenerationRandom,scatterChance=.5,expandBy=1)=>{
    const cells=ancientDecorCells628(s as {kind:AncientDecorKind628;x:number;z:number;orientation:number});
    const minX=Math.min(...cells.map(c=>c.x))-expandBy,maxX=Math.max(...cells.map(c=>c.x))+expandBy,minZ=Math.min(...cells.map(c=>c.z))-expandBy,maxZ=Math.max(...cells.map(c=>c.z))+expandBy;
    const around:Cell[]=[];for(let z=minZ;z<=maxZ;z++)for(let x=minX;x<=maxX;x++)around.push({x,z});
    for(const c of shuffle(around,random)){
      if(c.x<0||c.z<0||c.x>=width||c.z>=height||!chance(random,scatterChance))continue;
      if(addFilth(w,c,filth,1)){report.filth++;blocked[c.z*width+c.x]=1;}
    }
  };
  /** The shared Scatterer.CanScatterAt part: ruin layouts, spacing, colony start. */
  const baseAllows=(cell:number,used:number[])=>{
    const x=cell%width,z=Math.floor(cell/width);
    if(input.avoid.some(r=>rectContains(r,x,z)))return false;
    if(used.some(u=>(u%width-x)**2+(Math.floor(u/width)-z)**2<=MIN_SPACING*MIN_SPACING))return false;
    return (x-startX)**2+(z-startZ)**2>=START_CLEARANCE*START_CLEARANCE;
  };
  /** Rotatable things try the four turns from a random one (RangeInclusive(1,4)); the rest keep north. */
  const findRotation=(kind:AncientDecorKind628,x:number,z:number,random:WorldGenerationRandom):number|null=>{
    if(ANCIENT_DECOR_628[kind].rotatable){
      const first=random.integer(1,5);
      for(let i=0;i<4;i++){const rot=(i+first)%4;if(canPlace(kind,x,z,rot))return rot;}
      return null;
    }
    return canPlace(kind,x,z,0)?0:null;
  };

  // --- GenStep_ScatterRoadDebris -------------------------------------------------
  {
    const random=input.streams.roadDebris,used:number[]=[];
    const range=hasAncientRoads?P.debrisCountOnRoads:P.debrisCount,count=random.integer(range[0],range[1]+1);
    let thing=ROAD_DEBRIS[random.integer(0,ROAD_DEBRIS.length)]!;
    for(let n=0;n<count;n++){
      let rotation=0;
      const cell=findLocalNotEdgeCell256(width,height,5,c=>{
        if(!baseAllows(c,used))return false;
        const x=c%width,z=Math.floor(c/width);
        if(hasAncientRoads&&!isRoadFloor256(w.tiles[c]!.floor))return false;
        const rot=findRotation(thing,x,z,random);if(rot===null)return false;rotation=rot;return true;
      },random);
      if(cell===null)break;
      const x=cell%width,z=Math.floor(cell/width),s=place(thing,x,z,rotation);report.roadDebris++;
      scatterFilth(s,'machine-bits',random,.75);scatterFilth(s,'oil-smear',random,.25,0);
      const engineKind:AncientDecorKind628=random.boolean()?'ancient-rusted-engine-block':'ancient-large-rusted-engine-block';
      if(chance(random,P.engineBlockChance)){
        // RCellFinder.TryFindRandomCellNearWith: thirty draws per radius, the radius growing by half.
        let radius:number=P.engineBlockRadius,tries=0,found:Cell|null=null;
        while(!found){
          if(++tries>30){if(radius>Math.max(width,height)*2)break;radius=Math.floor(radius*1.5);tries=1;}
          const cx=random.integer(Math.max(0,x-radius),Math.min(width-1,x+radius)+1),cz=random.integer(Math.max(0,z-radius),Math.min(height-1,z+radius)+1);
          if(canPlace(engineKind,cx,cz,0))found={x:cx,z:cz};
        }
        if(found){const engine=place(engineKind,found.x,found.z,0);report.engineBlocks++;scatterFilth(engine,'machine-bits',random);scatterFilth(s,'oil-smear',random,.15,0);}
      }
      used.push(cell);
      thing=ROAD_DEBRIS[random.integer(0,ROAD_DEBRIS.length)]!;
    }
  }

  // --- GenStep_ScatterAncientFences ----------------------------------------------
  {
    const random=input.streams.fences,used:number[]=[],usedRects:AncientRect256[]=[];
    const count=random.integer(P.fenceRuns[0],P.fenceRuns[1]+1);
    let fenceCells:Cell[]=[],kind:AncientDecorKind628='ancient-fence';
    for(let n=0;n<count;n++){
      const cell=findLocalNotEdgeCell256(width,height,5,c=>{
        if(!baseAllows(c,used))return false;
        kind=random.boolean()?'ancient-fence':'ancient-razor-wire';
        const size=random.integer(P.fenceSide[0],P.fenceSide[1]+1),minX=c%width-Math.trunc(size/2),minZ=Math.floor(c/width)-Math.trunc(size/2);
        const rect:AncientRect256={minX,minZ,maxX:minX+size-1,maxZ:minZ+size-1};
        if(usedRects.some(r=>rect.minX<=r.maxX&&rect.maxX>=r.minX&&rect.minZ<=r.maxZ&&rect.maxZ>=r.minZ))return false;
        // CellRect.EdgeCells order: bottom row, right column, top row backwards, left column downwards.
        const edge:Cell[]=[];
        for(let x=rect.minX;x<=rect.maxX;x++)edge.push({x,z:rect.minZ});
        for(let z=rect.minZ+1;z<=rect.maxZ;z++)edge.push({x:rect.maxX,z});
        for(let x=rect.maxX-1;x>=rect.minX;x--)edge.push({x,z:rect.maxZ});
        for(let z=rect.maxZ-1;z>rect.minZ;z--)edge.push({x:rect.minX,z});
        for(const e of edge){
          if(e.x<0||e.z<0||e.x>=width||e.z>=height)return false;
          const i=e.z*width+e.x,tile=w.tiles[i]!;
          if(edifice[i]||isRoofed(w,i)||impassable[i]||terrainIsWater256(tile.terrain)||isRoadFloor256(tile.floor)||!terrainSupportsAffordance256(tile,'Light',w))return false;
        }
        usedRects.push(rect);fenceCells=edge;return true;
      },random);
      if(cell===null)break;
      const first=random.integer(0,fenceCells.length),run=roundToInt(fenceCells.length*random.float(P.fenceRunShare[0],P.fenceRunShare[1]));
      report.fenceRuns++;
      for(let i=0;i<run;i++){
        if(chance(random,P.fenceSkipChance))continue;
        const c=fenceCells[(i+first)%fenceCells.length]!,at=c.z*width+c.x;
        // Core wipes what stands there; nothing is destroyed here, the cell is skipped.
        if(blocked[at])continue;
        place(kind,c.x,c.z,0);report.fenceCells++;
      }
      used.push(cell);
    }
  }

  // --- GenStep_ScatterAncientMechs -----------------------------------------------
  {
    const random=input.streams.mechs,used:number[]=[];
    const thing=MECH_WRECKS[random.integer(0,MECH_WRECKS.length)]!;
    let rotation=0;
    const cell=findLocalNotEdgeCell256(width,height,5,c=>{
      if(!baseAllows(c,used))return false;
      const x=c%width,z=Math.floor(c/width);
      if(ANCIENT_DECOR_628[thing].rotatable){
        const first=random.integer(1,5);
        for(let i=0;i<4;i++){const rot=(i+first)%4;if(canPlace(thing,x,z,rot)){rotation=rot;return true;}}
      }
      rotation=0;return canPlace(thing,x,z,0);
    },random);
    if(cell!==null){
      const x=cell%width,z=Math.floor(cell/width),s=place(thing,x,z,rotation);report.mechWrecks++;
      scatterFilth(s,'machine-bits',random);scatterFilth(s,'oil-smear',random,.2,0);
      if(thing==='ancient-warwalker-torso'){
        const torso=ANCIENT_DECOR_628['ancient-warwalker-torso'],leg=ANCIENT_DECOR_628['ancient-warwalker-leg'],claw=ANCIENT_DECOR_628['ancient-warwalker-claw'];
        if(chance(random,P.walkerLegChance)){
          const back=Math.trunc(torso.depth/2)+Math.trunc(leg.depth/2)+random.integer(1,3),[dx,dz]=rotateOffset(random.integer(-3,3),-back,rotation),lx=x+dx,lz=z+dz;
          if(canPlace('ancient-warwalker-leg',lx,lz,rotation)){const part=place('ancient-warwalker-leg',lx,lz,rotation);report.mechParts++;scatterFilth(part,'machine-bits',random);}
        }
        if(chance(random,P.walkerClawChance)){
          const side=(Math.trunc(torso.width/2)+Math.trunc(claw.width/2)+random.integer(3,5))*(random.boolean()?1:-1),[dx,dz]=rotateOffset(side,random.integer(-1,1),rotation),cx=x+dx,cz=z+dz;
          if(canPlace('ancient-warwalker-claw',cx,cz,rotation)){const part=place('ancient-warwalker-claw',cx,cz,rotation);report.mechParts++;scatterFilth(part,'machine-bits',random);scatterFilth(part,'oil-smear',random,.2,0);}
        }
      }
    }
  }
  return report;
}
