import {PAINT_COLORS_438} from '../sim/surface-paint-state-438';
import {ornateDoorSecondCell414} from '../sim/ornate-door-414.ts';
import { doorOrientations, isRoomDoor } from '../sim/door-rules';
import type { World } from '../sim/types';
import type { Placement } from './primitives';
import { buildingMaterialColor } from './building-material-color';
import { WORLD_SCALE } from '../world/scale';
import { penBoundaryAxes } from './pen-parts';
import { currentAssetSet } from './asset-set';
import { isPowerActive } from '../sim/power-rules';

/** The lintel meets the wall above a human-height opening. Cutaway retains
 * short leaves/jambs and removes every horizontal piece spanning the opening. */
export const doorLeafTop=(cutaway:boolean):number=>Math.min(WORLD_SCALE.futureDoorClearance,(cutaway?WORLD_SCALE.wallCutawayHeight:WORLD_SCALE.wallHeight)-.14);
export const DOOR_LEAF_BOTTOM=.035;
export const doorLeafColor=(material:World['structures'][number]['material']):number=>buildingMaterialColor(material,0x9b744b)??0x9b744b;

/** Closed leaves meet at the center and the frame's inner face. Their animated
 * sliding displacement remains the responsibility of the retained DoorLayer. */
export function doorLeafPartsForStructure(s:World['structures'][number],cutaway:boolean,axis:0|1):Placement[] {
  const gate=s.kind==='fence-gate',flap=s.kind==='animal-flap',top=gate?.94:doorLeafTop(cutaway),bottom=gate?.08:DOOR_LEAF_BOTTOM;
  const ornate=s.kind==='ornate-door',other=ornate?ornateDoorSecondCell414(s):s;
  const x=(s.x+other.x)/2,z=(s.z+other.z)/2,halfWidth=ornate?.90:gate?.37:.42,angle=axis*Math.PI/2;
  return [-1,1].map(side=>({targetId:s.id,key:s.id,x:x+side*halfWidth/2*Math.cos(angle),y:(top+bottom)/2,
    z:z-side*halfWidth/2*Math.sin(angle),sx:halfWidth,sy:top-bottom,sz:gate?.085:flap?.045:.14,ry:angle,color:s.paint438?PAINT_COLORS_438[s.paint438]:flap?(buildingMaterialColor(s.material,side===1?0xa29d78:0xb0a883)??0xa29d78):doorLeafColor(s.material)}));
}

export function doorLeafParts(world:World,cutaway:boolean,subjects:readonly World['structures'][number][]=world.structures):Placement[] {
  const axes=doorOrientations(world),gateAxes=penBoundaryAxes(world),parts:Placement[]=[];
  for(const s of subjects)if(isRoomDoor(s.kind)||s.kind==='fence-gate')parts.push(...doorLeafPartsForStructure(s,cutaway,
    (s.kind==='fence-gate'?gateAxes:axes).get(s.z*world.width+s.x)??0));
  return parts;
}

/** A door can be steel or stone while the room around it is timber. The
 * material above its opening belongs to the surrounding wall, not the leaf. */
type WallIndex=ReadonlyMap<number,World['structures'][number]>;
function indexWalls(world:World):Map<number,World['structures'][number]> {
  const walls=new Map<number,World['structures'][number]>();
  for(const structure of world.structures)if(structure.kind==='wall')walls.set(structure.z*world.width+structure.x,structure);
  return walls;
}
export function doorSurroundMaterial(world:World,x:number,z:number,axis:0|1,walls:WallIndex=indexWalls(world)):World['structures'][number]['material']|undefined {
  const directions=axis===0?[[1,0],[-1,0]]:[[0,1],[0,-1]];
  const neighbors=directions.map(([dx,dz])=>walls.get((z+dz!)*world.width+x+dx!));
  if(neighbors[0]?.material===neighbors[1]?.material)return neighbors[0]?.material;
  return neighbors[0]?.material??neighbors[1]?.material;
}
export function doorHasTimberSpan(world:World,x:number,z:number,woodWalls?:ReadonlySet<number>):boolean {
  const indexed=woodWalls??new Set([...indexWalls(world)].filter(([,wall])=>wall.material==='wood').map(([key])=>key));
  const wood=(atX:number,atZ:number)=>indexed.has(atZ*world.width+atX);
  return wood(x-1,z)&&wood(x+1,z)||wood(x,z-1)&&wood(x,z+1);
}

function shade(color:number,amount:number):number {
  const channel=(shift:number)=>Math.round(((color>>shift)&255)*amount);
  return (channel(16)<<16)|(channel(8)<<8)|channel(0);
}

/** Frame of the new asset set's doors, after the reference door: square dark
 * posts and a lintel block (masonry); a timber wall keeps its own timber above
 * the leaves, so only the posts frame the opening there. An autodoor has steel
 * posts and a header with its sensor light, dark without power. The sliding
 * leaves stay the door layer's. */
function newDoorFrame(parts:Placement[],s:World['structures'][number],ry:number,timber:boolean,cutaway:boolean,openingTop:number,lintelTop:number):void {
  const auto=s.kind==='autodoor',cos=Math.cos(ry),sin=Math.sin(ry);
  const post=auto?0x4b5661:s.material==='wood'?0x5c3c24:shade(doorLeafColor(s.material),.62);
  const depth=timber?.20:.36;
  for(const side of [-1,1])parts.push({targetId:s.id,x:s.x+side*.45*cos,z:s.z-side*.45*sin,y:openingTop/2,sx:auto?.12:.14,sy:openingTop,sz:depth,ry,color:post});
  if(cutaway||timber)return;
  parts.push({targetId:s.id,x:s.x,z:s.z,y:(openingTop+lintelTop)/2,sx:1.02,sy:lintelTop-openingTop,sz:.38,ry,color:auto?0x353d45:post});
  if(auto)parts.push({targetId:s.id,x:s.x,z:s.z,y:lintelTop-.03,sx:.28,sy:.05,sz:.40,ry,color:isPowerActive(s)?0x52ff9b:0x2f3a36});
}

export function doorParts(world:World,cutaway:boolean,subjects:readonly World['structures'][number][]=world.structures):Placement[] {
  const parts:Placement[]=[],height=cutaway?WORLD_SCALE.wallCutawayHeight:WORLD_SCALE.wallHeight;
  const openingTop=doorLeafTop(cutaway),lintelTop=cutaway?height:openingTop+.11;
  const axes=doorOrientations(world);
  const walls=indexWalls(world);
  const woodWalls=new Set([...walls].filter(([,wall])=>wall.material==='wood').map(([key])=>key));
  for(const s of subjects)if(isRoomDoor(s.kind)) {
    const axis=axes.get(s.z*world.width+s.x)??0;
    const ry=axis*Math.PI/2;
    if(s.kind==='ornate-door'&&currentAssetSet()==='new'){
      // Reference style: square dark posts with gold bands, a lintel block
      // capped in gold and a low pediment; the leaves stay the door layer's.
      const other=ornateDoorSecondCell414(s),x=(s.x+other.x)/2,z=(s.z+other.z)/2,post=shade(doorLeafColor(s.material),.56);
      for(const side of [-1,1]){
        const px=x+side*.97*Math.cos(ry),pz=z-side*.97*Math.sin(ry);
        parts.push({targetId:s.id,x:px,z:pz,y:openingTop/2,sx:.18,sy:openingTop,sz:.44,ry,color:post},
          {targetId:s.id,x:px,z:pz,y:openingTop*.72,sx:.21,sy:.07,sz:.47,ry,color:0xe3b448},
          {targetId:s.id,x:px,z:pz,y:.06,sx:.24,sy:.12,sz:.50,ry,color:0x3b3530});
      }
      if(!cutaway)parts.push({targetId:s.id,x,z,y:(openingTop+lintelTop)/2,sx:2.12,sy:lintelTop-openingTop,sz:.46,ry,color:post},
        {targetId:s.id,x,z,y:lintelTop-.02,sx:2.16,sy:.05,sz:.50,ry,color:0xe3b448});
      continue;
    }
    if(s.kind==='ornate-door'){
      const other=ornateDoorSecondCell414(s),x=(s.x+other.x)/2,z=(s.z+other.z)/2,color=shade(doorLeafColor(s.material),.68);
      if(!cutaway)parts.push({targetId:s.id,x,z,y:(openingTop+lintelTop)/2,sx:1.98,sy:lintelTop-openingTop,sz:.42,ry,color});
      for(const side of [-1,1]){
        const px=x+side*.96*Math.cos(ry),pz=z-side*.96*Math.sin(ry);
        parts.push({targetId:s.id,x:px,z:pz,y:openingTop/2,sx:.17,sy:openingTop,sz:.42,ry,color},
          {targetId:s.id,x:px,z:pz,y:openingTop*.69,sx:.195,sy:.075,sz:.445,ry,color:0xbba16c});
      }
      continue;
    }
    const timber=doorHasTimberSpan(world,s.x,s.z,woodWalls);
    if(currentAssetSet()==='new'){newDoorFrame(parts,s,ry,timber,cutaway,openingTop,lintelTop);continue;}
    const frameColor=s.material==='wood'?0x9e9e94:shade(doorLeafColor(s.material),.76);
    // The wall above the opening (timber from the leaf top, masonry above
    // this frame lintel) is the linked wall network's lintel, see WallLayer.
    if(timber)for(const face of [-1,1]) {
      const dx=face*.49*Math.sin(ry),dz=face*.49*Math.cos(ry);
      if(!cutaway)parts.push({targetId:s.id,x:s.x+dx,z:s.z+dz,y:(openingTop+lintelTop)/2,sx:.92,sy:lintelTop-openingTop,sz:.09,ry,color:frameColor});
      for(const side of [-1,1])parts.push({targetId:s.id,x:s.x+dx+side*.46*Math.cos(ry),z:s.z+dz-side*.46*Math.sin(ry),y:openingTop/2,sx:.08,sy:openingTop,sz:.09,ry,color:frameColor});
    } else {
      if(!cutaway)parts.push({targetId:s.id,x:s.x,z:s.z,y:(openingTop+lintelTop)/2,sx:.92,sy:lintelTop-openingTop,sz:.34,ry,color:frameColor});
      for(const side of [-1,1])parts.push({targetId:s.id,x:s.x+side*.46*Math.cos(ry),z:s.z-side*.46*Math.sin(ry),y:openingTop/2,sx:.08,sy:openingTop,sz:.34,ry,color:frameColor});
    }
  }
  return parts;
}
