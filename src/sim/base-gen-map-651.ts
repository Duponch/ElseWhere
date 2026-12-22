/** Schema 651: the private working map of Core's BaseGen. A foreign settlement
 * is drawn on flat arrays (one edifice per cell, roofs, floors, crops, items)
 * and reaches the real World once, complete, in settlement-base-651.ts. The
 * reachability of the map edge and the rooms are flooded again only after a
 * wall, door or rock changed. No World is written here. */
import {OCCUPANCY} from './occupancy.ts';
import {footprintCells} from './definitions.ts';
import {START_STRUCTURE_PHYSICS_256} from './player-start-physics-256.ts';
import {naturalTerrainWalkable256} from './natural-terrain-movement-256.ts';
import {terrainBridgeable256,terrainGroundFertility256,terrainSupportsAffordance256,terrainSupportsFloor256} from './natural-terrain-runtime-256.ts';
import {removedMineableTile256} from './local-mineable-owner-256.ts';
import {buildingSupportNeed256} from './bridge-rules.ts';
import {LOCAL_BIOME_DATA_256} from './local-biome-data-v256.ts';
import {isRoofed} from './roof-rules.ts';
import {planetTile} from './planet-geography-256.ts';
import type {CropKind} from './crops.ts';
import type {FloorKind} from './flooring.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import {mortarContact404} from './mortar-404.ts';
import type {ConstructionMaterial} from './construction-materials.ts';
import type {WeaponQuality} from './equipment-rules.ts';
import type {ItemId} from './items.ts';
import type {Cell,Structure,StructureKind,Tile,World} from './types.ts';

export interface Rect651 {minX:number;minZ:number;maxX:number;maxZ:number}
/** Rot4: 0 north (+z), 1 east (+x), 2 south (-z), 3 west (-x). */
export type Rot651=0|1|2|3;
export const rect651=(x:number,z:number,width:number,height:number):Rect651=>({minX:x,minZ:z,maxX:x+width-1,maxZ:z+height-1});
export const width651=(r:Rect651):number=>r.maxX-r.minX+1;
export const height651=(r:Rect651):number=>r.maxZ-r.minZ+1;
export const area651=(r:Rect651):number=>Math.max(0,width651(r))*Math.max(0,height651(r));
export const contract651=(r:Rect651,by:number):Rect651=>({minX:r.minX+by,minZ:r.minZ+by,maxX:r.maxX-by,maxZ:r.maxZ-by});
export const contains651=(r:Rect651,x:number,z:number):boolean=>x>=r.minX&&x<=r.maxX&&z>=r.minZ&&z<=r.maxZ;
/** CellRect.EdgeCells: bottom row left to right, right column upwards, top row
 * right to left, left column downwards, no cell twice. */
export function edgeCells651(r:Rect651):Cell[] {
 const out:Cell[]=[];if(area651(r)===0)return out;
 for(let x=r.minX;x<=r.maxX;x++)out.push({x,z:r.minZ});
 for(let z=r.minZ+1;z<=r.maxZ;z++)out.push({x:r.maxX,z});
 if(height651(r)>1)for(let x=r.maxX-1;x>=r.minX;x--)out.push({x,z:r.maxZ});
 if(width651(r)>1)for(let z=r.maxZ-1;z>r.minZ;z--)out.push({x:r.minX,z});
 return out;
}
export const edgeCellCount651=(r:Rect651):number=>area651(r)===0?0:area651(r)===1?1:width651(r)===1?height651(r):height651(r)===1?width651(r):2*width651(r)+2*(height651(r)-2);
/** CellRect.GetEdgeCells(dir). */
export function sideCells651(r:Rect651,dir:Rot651):Cell[] {
 const out:Cell[]=[];
 if(dir===0||dir===2)for(let x=r.minX;x<=r.maxX;x++)out.push({x,z:dir===0?r.maxZ:r.minZ});
 else for(let z=r.minZ;z<=r.maxZ;z++)out.push({x:dir===1?r.maxX:r.minX,z});
 return out;
}

/** The Verse.Rand helpers the resolvers draw with. */
export class BaseRandom651 {
 constructor(readonly random:WorldGenerationRandom){}
 value():number{return this.random.value();}
 bool():boolean{return this.random.boolean();}
 float(min:number,max:number):number{return this.random.float(min,max);}
 /** Rand.RangeInclusive. */
 inclusive(min:number,max:number):number{return max<=min?min:this.random.integer(min,max+1);}
 /** Rand.Range(int,int). */
 below(count:number):number{return this.random.integer(0,count);}
 chance(p:number):boolean{return p<=0?false:p>=1?true:this.value()<p;}
 roundRandom(f:number):number{return Math.trunc(f)+(this.value()<f%1?1:0);}
 element<T>(list:readonly T[]):T{return list[this.below(list.length)]!;}
 shuffle<T>(list:T[]):T[]{for(let n=list.length-1;n>0;n--){const k=this.inclusive(0,n),v=list[k]!;list[k]=list[n]!;list[n]=v;}return list;}
 weighted<T>(list:readonly T[],weight:(item:T)=>number):T|undefined {
  const usable=list.filter(item=>weight(item)>0);if(usable.length<2)return usable[0];
  const total=usable.reduce((sum,item)=>sum+weight(item),0),ticket=this.value()*total;let at=0;
  for(const item of usable){at+=weight(item);if(at>=ticket)return item;}return usable[usable.length-1];
 }
 /** Enumerable.InRandomOrder, lazily. */
 *order<T>(source:Iterable<T>):Generator<T> {
  const left=[...source];while(left.length){const i=this.below(left.length),v=left[i]!;left[i]=left[left.length-1]!;left.pop();yield v;}
 }
 /** CellFinder.TryFindRandomCellInsideWith. */
 cellInside(r:Rect651,valid:(x:number,z:number)=>boolean):Cell|undefined {
  const size=area651(r);if(!size)return;
  const tries=Math.max(Math.round(Math.sqrt(size)),5);
  for(let i=0;i<tries;i++){const x=this.inclusive(r.minX,r.maxX),z=this.inclusive(r.minZ,r.maxZ);if(valid(x,z))return {x,z};}
  const all:Cell[]=[];for(let z=r.minZ;z<=r.maxZ;z++)for(let x=r.minX;x<=r.maxX;x++)all.push({x,z});
  return this.shuffle(all).find(c=>valid(c.x,c.z));
 }
 /** Rand.TryRangeInclusiveWhere. */
 where(min:number,max:number,valid:(n:number)=>boolean):number|undefined {
  const count=max-min+1;if(count<=0)return;
  const tries=Math.max(Math.round(Math.sqrt(count)),5);
  for(let i=0;i<tries;i++){const n=this.inclusive(min,max);if(valid(n))return n;}
  return this.shuffle(Array.from({length:count},(_,i)=>min+i)).find(valid);
 }
}

/** ThingDef.size of the buildings Core's settlements use (1x1 otherwise). */
const SIZE_651:Readonly<Partial<Record<StructureKind,readonly [number,number]>>>=Object.freeze({
 bed:[1,2],bedroll:[1,2],'sleeping-spot':[1,2],battery:[1,2],'table-square':[2,2],'wood-generator':[2,2],'solar-generator':[4,4],mortar:[2,2],
});
export const size651=(kind:StructureKind):readonly [number,number]=>SIZE_651[kind]??[1,1];
/** ThingDef.rotatable true among them. */
export const rotatable651=(kind:StructureKind):boolean=>['bed','bedroll','sleeping-spot','battery','fermenting-barrel','dining-chair','campfire','mortar'].includes(kind);
/** GenAdj.OccupiedRect(center, rot, size). */
export function occupied651(kind:StructureKind,x:number,z:number,rot:Rot651):Rect651 {
 const [w,d]=size651(kind);if(w===1&&d===1)return rect651(x,z,1,1);
 const sx=rot&1?d:w,sz=rot&1?w:d;
 if(rot===1&&sz%2===0)z--;else if(rot===2){if(sx%2===0)x--;if(sz%2===0)z--;}else if(rot===3&&sx%2===0)x--;
 return rect651(x-Math.trunc((sx-1)/2),z-Math.trunc((sz-1)/2),sx,sz);
}
export const rotatedSize651=(kind:StructureKind,rot:Rot651):readonly [number,number]=>{const [w,d]=size651(kind);return rot&1?[d,w]:[w,d];};
/** ThingUtility.InteractionCellWhenAt, (0,-1) turned with the building; the
 * mortar's is its real service cell here. */
export function interaction651(kind:StructureKind,x:number,z:number,rot:Rot651):Cell|undefined {
 if(kind==='mortar')return mortarContact404({id:0,kind,footprint:'standard',...placed651(kind,x,z,rot)} as Structure);
 if(kind!=='campfire')return;
 return rot===0?{x,z:z-1}:rot===1?{x:x-1,z}:rot===2?{x,z:z+1}:{x:x+1,z};
}
/** Rot4 of Core's mortar: the orientation whose gunner stands on the same side. */
const MORTAR_ORIENTATION_651:readonly Rot651[]=[2,1,0,3];
const placement=new Map<string,{dx:number;dz:number;orientation:Rot651}>();
/** Anchor and orientation of the Elsewhere building covering Core's cells. */
export function placed651(kind:StructureKind,x:number,z:number,rot:Rot651):{x:number;z:number;orientation:Rot651} {
 const r=occupied651(kind,x,z,rot),key=`${kind}:${rot}`;let at=placement.get(key);
 if(!at){
  const preferred:Rot651=kind==='mortar'?MORTAR_ORIENTATION_651[rot]!:rotatable651(kind)?rot:0,target=new Set<string>();
  for(let cz=r.minZ;cz<=r.maxZ;cz++)for(let cx=r.minX;cx<=r.maxX;cx++)target.add(`${cx},${cz}`);
  const turns:Rot651[]=rotatable651(kind)?[preferred]:[0,1,2,3];
  for(const orientation of turns){for(let cz=r.minZ;cz<=r.maxZ&&!at;cz++)for(let cx=r.minX;cx<=r.maxX&&!at;cx++){
   const cells=footprintCells({kind,x:cx,z:cz,orientation,footprint:'standard'});
   if(cells.length===target.size&&cells.every(c=>target.has(`${c.x},${c.z}`)))at={dx:cx-r.minX,dz:cz-r.minZ,orientation};
  }if(at)break;}
  if(!at)throw Error(`Core footprint of ${kind} has no Elsewhere placement`);
  placement.set(key,at);
 }
 return {x:r.minX+at.dx,z:r.minZ+at.dz,orientation:at.orientation};
}

export interface BaseThing651 {
 kind:StructureKind;x:number;z:number;orientation:Rot651;cells:number[];alive:boolean;
 material?:ConstructionMaterial;quality?:WeaponQuality;source?:Structure;
 stored?:number;fuelFraction?:number;wort?:number;progress?:number;
}
export interface BaseItem651 {item:ItemId;quantity:number}
export interface BasePlant651 {kind:CropKind;growth:number;age:number}
const DEEP:Readonly<Record<string,Tile['terrain']>>={'water-deep':'water-shallow','river-deep':'river-shallow','ocean-deep':'ocean-shallow'};

/** RCellFinder.TryFindRandomCellNearWith: thirty draws in a square around
 * `near`, then a square half as large again, until twice the map. */
export function randomCellNear651(width:number,height:number,near:Cell,radius:number,random:BaseRandom651,valid:(x:number,z:number)=>boolean):Cell|undefined {
 for(let tries=0;;){
  if(++tries>30){if(radius>width*2&&radius>height*2)return undefined;radius=Math.floor(Math.fround(radius*1.5));tries=0;}
  const x=random.inclusive(Math.max(0,near.x-radius),Math.min(width-1,near.x+radius)),z=random.inclusive(Math.max(0,near.z-radius),Math.min(height-1,near.z+radius));
  if(valid(x,z))return {x,z};
 }
}
export class BaseGenMap651 {
 readonly width:number;readonly height:number;readonly count:number;
 readonly tiles:Tile[];readonly changed=new Set<number>();readonly things:BaseThing651[]=[];
 /** Index of the edifice in `things`, -1 without one. */
 readonly top:Int32Array;readonly roof:Uint8Array;readonly newRoofs=new Set<number>();
 readonly items=new Map<number,BaseItem651>();readonly plants=new Map<number,BasePlant651>();
 readonly removedStructures=new Set<Structure>();readonly removedPiles=new Set<number>();readonly removedResources=new Set<number>();
 /** Terrain given to a cell no Core surface of ours can build on. */
 readonly firm:Tile['terrain'];
 #piles=new Map<number,number[]>();#resources=new Map<number,number[]>();
 #edge:Uint8Array|undefined;#district:Int32Array|undefined;#rooms:{cells:number;open:number;edge:boolean}[]=[];
 constructor(readonly world:World){
  this.width=world.width;this.height=world.height;const n=this.count=world.width*world.height;
  this.tiles=world.tiles.slice();this.top=new Int32Array(n).fill(-1);this.roof=new Uint8Array(n);
  for(let i=0;i<n;i++)if(isRoofed(world,i))this.roof[i]=1;
  for(const s of world.structures){
   const facts=START_STRUCTURE_PHYSICS_256[s.kind],cells=footprintCells(s).map(c=>c.z*this.width+c.x);
   const index=this.things.push({kind:s.kind,x:s.x,z:s.z,orientation:(s.orientation??0) as Rot651,cells,alive:true,source:s,...s.material!==undefined?{material:s.material}:{}})-1;
   if(facts?.edifice)for(const c of cells)this.top[c]=index;
  }
  for(const p of world.piles)if(p.owner.type==='ground'){const c=p.owner.z*this.width+p.owner.x,list=this.#piles.get(c);if(list)list.push(p.id);else this.#piles.set(c,[p.id]);}
  for(const r of world.resources){const c=r.z*this.width+r.x,list=this.#resources.get(c);if(list)list.push(r.id);else this.#resources.set(c,[r.id]);}
  this.firm=firmTerrain651(world);
 }
 index(x:number,z:number):number{return z*this.width+x;}
 inBounds(x:number,z:number):boolean{return x>=0&&z>=0&&x<this.width&&z<this.height;}
 clip(r:Rect651):Rect651{return {minX:Math.max(0,r.minX),minZ:Math.max(0,r.minZ),maxX:Math.min(this.width-1,r.maxX),maxZ:Math.min(this.height-1,r.maxZ)};}
 edifice(c:number):BaseThing651|undefined{const i=this.top[c]!;return i<0?undefined:this.things[i];}
 rock(c:number):boolean{return this.tiles[c]!.terrain==='rock';}
 #ground(c:number):boolean{const t=this.tiles[c]!;return t.bridge===true||t.terrain!=='rock'&&naturalTerrainWalkable256(t.terrain);}
 #pass(c:number):0|1|2{if(!this.#ground(c))return 2;const i=this.top[c]!;return i<0?0:START_STRUCTURE_PHYSICS_256[this.things[i]!.kind]?.passability as 0|1|2??2;}
 standable(c:number):boolean{return this.#pass(c)===0;}
 impassable(c:number):boolean{return this.#pass(c)===2;}
 wall(c:number):BaseThing651|undefined{const t=this.edifice(c);return t?.kind==='wall'?t:undefined;}
 door(c:number):boolean{const t=this.edifice(c);return !!t&&!!START_STRUCTURE_PHYSICS_256[t.kind]?.door;}
 hasItem(c:number):boolean{return this.items.has(c)||this.#piles.has(c)&&this.#piles.get(c)!.some(id=>!this.removedPiles.has(id));}
 /** Our furniture that nothing can lie on (occupancy.ts). */
 takesItem(c:number):boolean{const t=this.edifice(c);return !t||OCCUPANCY[t.kind].items;}
 #hasResource(c:number):boolean{return this.#resources.has(c)&&this.#resources.get(c)!.some(id=>!this.removedResources.has(id));}
 /** GridsUtility.GetFirstItem/GetFirstBuilding/thing list: anything at all. */
 empty(c:number):boolean{return this.top[c]!<0&&!this.rock(c)&&!this.hasItem(c)&&!this.plants.has(c)&&!this.#hasResource(c);}
 doorAdjacent(r:Rect651):boolean {
  for(let x=r.minX;x<=r.maxX;x++)if(this.#doorAt(x,r.minZ-1)||this.#doorAt(x,r.maxZ+1))return true;
  for(let z=r.minZ;z<=r.maxZ;z++)if(this.#doorAt(r.minX-1,z)||this.#doorAt(r.maxX+1,z))return true;
  return false;
 }
 #doorAt(x:number,z:number):boolean{return this.inBounds(x,z)&&this.door(this.index(x,z));}
 #need(kind:StructureKind,material:ConstructionMaterial|undefined){return buildingSupportNeed256({kind,material});}
 supports(c:number,kind:StructureKind,material?:ConstructionMaterial):boolean {
  const need=this.#need(kind,material);return !need||!this.rock(c)&&terrainSupportsAffordance256(this.tiles[c]!,need,this.world);
 }
 /** GenConstruct.TerrainCanSupport. */
 supportsAll(r:Rect651,kind:StructureKind,material?:ConstructionMaterial):boolean{for(const c of this.cells(r))if(!this.supports(c,kind,material))return false;return true;}
 *cells(r:Rect651):Generator<number>{for(let z=r.minZ;z<=r.maxZ;z++)for(let x=r.minX;x<=r.maxX;x++)yield z*this.width+x;}
 setTile(c:number,t:Tile):void{this.tiles[c]=t;this.changed.add(c);}
 #dirty():void{this.#edge=undefined;this.#district=undefined;}
 vanishRock(c:number):void {
  const t=this.tiles[c]!;if(t.terrain!=='rock')return;
  const next=t.mineable&&removedMineableTile256(t,t.mineable.id);if(!next)throw Error('A settlement cannot remove rock without its actual owner');
  this.setTile(c,next);this.#dirty();
 }
 destroyThing(t:BaseThing651):void {
  if(!t.alive)return;t.alive=false;const i=this.things.indexOf(t);for(const c of t.cells)if(this.top[c]===i)this.top[c]=-1;
  if(t.source)this.removedStructures.add(t.source);this.#dirty();
 }
 destroyEdifice(c:number):void{const t=this.edifice(c);if(t)this.destroyThing(t);this.vanishRock(c);}
 /** SymbolResolver_Clear: every destroyable thing of the cell goes. */
 clearCell(c:number):void {
  this.destroyEdifice(c);
  for(const t of this.things)if(t.alive&&t.source&&t.cells.includes(c))this.destroyThing(t);
  this.items.delete(c);this.plants.delete(c);
  for(const id of this.#piles.get(c)??[])this.removedPiles.add(id);for(const id of this.#resources.get(c)??[])this.removedResources.add(id);
 }
 /** Core builds on any terrain here; a building of ours needs real ground, so
  * a bridge comes first where it is enough, else the biome's firm soil. */
 #firmUp(c:number,need:ReturnType<typeof buildingSupportNeed256>):void {
  if(!need)return;const t=this.tiles[c]!;if(t.terrain==='rock'||terrainSupportsAffordance256(t,need,this.world))return;
  const {bridge:_bridge,floor:_floor,stone:_stone,...rest}=t;
  if(need==='Light'&&terrainBridgeable256(t.terrain,Number(this.world.schemaVersion)))this.setTile(c,{...rest,bridge:true});
  else this.setTile(c,{...rest,terrain:this.firm});
  this.#dirty();
 }
 /** GenSpawn.Spawn: wipes what stands on the cells, then places the building. */
 spawn(kind:StructureKind,x:number,z:number,rot:Rot651,material?:ConstructionMaterial,more:Partial<BaseThing651>={}):BaseThing651|undefined {
  const r=occupied651(kind,x,z,rot);if(!this.inBounds(r.minX,r.minZ)||!this.inBounds(r.maxX,r.maxZ))return;
  const cells=[...this.cells(r)],need=this.#need(kind,material),solid=!OCCUPANCY[kind].items;
  for(const c of cells){this.destroyEdifice(c);this.plants.delete(c);if(solid)this.items.delete(c);this.#firmUp(c,need);}
  const at=placed651(kind,x,z,rot),thing:BaseThing651={kind,...at,cells,alive:true,...material!==undefined?{material}:{},...more};
  const index=this.things.push(thing)-1;for(const c of cells)this.top[c]=index;this.#dirty();
  return thing;
 }
 /** SymbolResolver_Floor: a floor only where the ground carries it. */
 setFloor(c:number,floor:FloorKind):void {
  const t=this.tiles[c]!;if(t.bridge||t.terrain==='rock'||!terrainSupportsFloor256(t,this.world))return;
  const {snowDepth:_snow,...rest}=t as Tile&{snowDepth?:number};this.setTile(c,{...rest,floor});
 }
 setBridge(c:number):void {
  const t=this.tiles[c]!;if(t.bridge||t.floor||t.terrain==='rock')return;
  const deep=DEEP[t.terrain];
  if(terrainBridgeable256(t.terrain,Number(this.world.schemaVersion))||deep&&terrainBridgeable256(deep,Number(this.world.schemaVersion)))this.setTile(c,{...t,...deep?{terrain:deep}:{},bridge:true});
  else if(!naturalTerrainWalkable256(t.terrain))this.setTile(c,{...t,terrain:this.firm});
  else return;
  this.#dirty();
 }
 setRoof(c:number):void{if(this.roof[c])return;this.roof[c]=1;this.newRoofs.add(c);this.#district=undefined;}
 fertility(c:number):number{const t=this.tiles[c]!;return t.bridge||t.floor||t.terrain==='rock'?0:terrainGroundFertility256(t);}
 /** Reachability.CanReachMapEdge with TraverseMode.PassDoors. */
 reachesEdge(c:number):boolean {
  if(!this.#edge){
   const {width:w,height:h,count:n}=this,seen=this.#edge=new Uint8Array(n),queue=new Int32Array(n);let head=0,tail=0;
   const add=(i:number)=>{if(!seen[i]&&!this.impassable(i)){seen[i]=1;queue[tail++]=i;}};
   for(let x=0;x<w;x++){add(x);add((h-1)*w+x);}for(let z=0;z<h;z++){add(z*w);add(z*w+w-1);}
   while(head<tail){const i=queue[head++]!,x=i%w;if(x>0)add(i-1);if(x<w-1)add(i+1);if(i>=w)add(i-w);if(i+w<n)add(i+w);}
  }
  return this.#edge[c]===1;
 }
 #flood():Int32Array {
  if(this.#district)return this.#district;
  const {width:w,height:h,count:n}=this,ids=this.#district=new Int32Array(n).fill(-1),queue=new Int32Array(n);this.#rooms=[];
  for(let root=0;root<n;root++){
   if(ids[root]!>=0||this.impassable(root))continue;
   const id=this.#rooms.length,room={cells:0,open:0,edge:false},door=this.door(root);this.#rooms.push(room);let head=0,tail=1;queue[0]=root;ids[root]=id;
   while(head<tail){
    const i=queue[head++]!,x=i%w,z=(i-x)/w;room.cells++;if(!this.roof[i])room.open++;if(x===0||z===0||x===w-1||z===h-1)room.edge=true;if(door)continue;
    for(const next of [x>0?i-1:-1,x<w-1?i+1:-1,i>=w?i-w:-1,i+w<n?i+w:-1])if(next>=0&&ids[next]!<0&&!this.impassable(next)&&!this.door(next)){ids[next]=id;queue[tail++]=next;}
   }
  }
  return ids;
 }
 /** GetDistrict: -1 on an impassable cell; a door is its own district. */
 district(c:number):number{return this.#flood()[c]!;}
 /** Room.PsychologicallyOutdoors. */
 outdoors(c:number):boolean{const id=this.district(c),room=this.#rooms[id];return !room||room.open>=300||room.edge&&room.open/room.cells>=.5;}
}
/** BiomeDef.TerrainForAffordance(Heavy). */
export function firmTerrain651(w:World):Tile['terrain'] {
 const tile=w.site?.revision===3?w.site.tileId:undefined,biome=tile!==undefined&&w.planet?planetTile(w.planet,tile)?.biome:undefined;
 const rows=biome&&Object.hasOwn(LOCAL_BIOME_DATA_256,biome)?LOCAL_BIOME_DATA_256[biome as keyof typeof LOCAL_BIOME_DATA_256].terrainsByFertility:[];
 for(const row of rows){
  const terrain=({Soil:'soil-natural',SoilRich:'rich-soil',Sand:'sand',Ice:'ice'} as Record<string,Tile['terrain']>)[row.terrain];
  if(terrain&&terrainSupportsAffordance256({terrain},'Heavy',w))return terrain;
 }
 return 'soil-natural';
}
