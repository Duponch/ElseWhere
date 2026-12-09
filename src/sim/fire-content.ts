import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {terrainExtinguishesFire256} from './natural-terrain-runtime-256.ts';
import { footprintCells } from './definitions.ts';
import { structureFlammability,pileFlammability,resourceFlammability } from './thing-damage-rules.ts';
import { firePosition } from './fire-rules.ts';
import { FLOOR_DEFINITIONS } from './flooring.ts';
import { isRoomDoor } from './door-rules.ts';
import { captureStructureNavigation } from './structure-navigation.ts';
import { resourcesAtCellKey } from './construction-rules.ts';
import { pileIndex } from './pile-index.ts';
import type { Cell,MaterialPile,Resource,Structure,World } from './types.ts';
export type FireTarget={kind:'structure';value:Structure}|{kind:'pile';value:MaterialPile}|{kind:'resource';value:Resource};
const index=(world:World,c:Cell)=>c.z*world.width+c.x;
const firefoamSchema=(world:World)=>{const v=Number(world.schemaVersion);return v>=290&&v<=296&&Number.isInteger(v)||isCorePhysicalSchema297(v);};
/** One synchronous fire batch, discarded after any destruction. No full tile scan.
 * `new FireContent(world,cell)` holds the same content for that one cell only and
 * refuses any other cell: an explosion reads its cells one by one and damages
 * between them (Core: `ExplosionAffectCell` reads `c.GetThingList(map)`), and a
 * whole-map batch per damaged cell cost seconds on a large colony. */
export class FireContent {
  private contents=new Map<number,FireTarget[]>();
  private solids=new Set<number>();
  private firefoam=new Set<number>();
  private readonly only:number|undefined;
  readonly world:World;
  constructor(world:World,only?:Cell){
    this.world=world;
    const key0=this.only=only&&index(world,only);
    if(key0!==undefined){this.oneCell(world,only!,key0);return;}
    if(firefoamSchema(world))for(const f of world.filth?.items??[])if(f.kind==='firefoam')this.firefoam.add(index(world,f));
    const add=(c:Cell,t:FireTarget)=>{const key=index(world,c),list=this.contents.get(key);if(list)list.push(t);else this.contents.set(key,[t]);};
    for(const r of world.resources)if(r.kind!=='rock')add(r,{kind:'resource',value:r});
    for(const p of world.piles)if(p.owner.type==='ground')add(p.owner,{kind:'pile',value:p});
    for(const s of world.structures)for(const c of footprintCells(s)){add(c,{kind:'structure',value:s});if(s.kind==='wall'||isRoomDoor(s.kind)||(s.kind==='cooler'||s.kind==='vent'))this.solids.add(index(world,c));}
    for(const p of world.packed)if(p.owner.type==='ground')add(p.owner,{kind:'structure',value:p.building});
  }
  /** The full constructor's entries for one cell, in the same order: resources,
   * piles, structures (shared structure index, source order) and packages. */
  private oneCell(world:World,only:Cell,key:number):void{
    if(firefoamSchema(world))for(const f of world.filth?.items??[])if(f.kind==='firefoam'&&index(world,f)===key)this.firefoam.add(key);
    const list:FireTarget[]=[];
    for(const r of resourcesAtCellKey(world,key))if(r.kind!=='rock')list.push({kind:'resource',value:r});
    // The pile index keeps in-map ground piles only; one outside the map could share this key.
    const piles=pileIndex(world);
    if(piles&&!piles.groundOutside){for(const p of piles.groundAt.get(key)??[])list.push({kind:'pile',value:p});}
    else for(const p of world.piles)if(p.owner.type==='ground'&&index(world,p.owner)===key)list.push({kind:'pile',value:p});
    // The index drops footprint cells outside the map; the queried cell is checked inside() before any read.
    if(this.inside(only))for(const s of captureStructureNavigation(world).at(only)){list.push({kind:'structure',value:s});if(s.kind==='wall'||isRoomDoor(s.kind)||(s.kind==='cooler'||s.kind==='vent'))this.solids.add(key);}
    for(const p of world.packed)if(p.owner.type==='ground'&&index(world,p.owner)===key)list.push({kind:'structure',value:p.building});
    if(list.length)this.contents.set(key,list);
  }
  private scoped(c:Cell):void{if(this.only!==undefined&&index(this.world,c)!==this.only)throw new Error('One-cell fire content read at another cell');}
  inside(c:Cell):boolean{return Number.isInteger(c.x)&&Number.isInteger(c.z)&&c.x>=0&&c.z>=0&&c.x<this.world.width&&c.z<this.world.height;}
  solid(c:Cell):boolean{this.scoped(c);return !this.inside(c)||this.world.tiles[index(this.world,c)]!.terrain==='rock'||this.solids.has(index(this.world,c));}
  allTargets(c:Cell):FireTarget[]{this.scoped(c);return this.inside(c)?this.contents.get(index(this.world,c))??[]:[];}
  targets(c:Cell):FireTarget[]{
    this.scoped(c);
    if(!this.inside(c)||(this.world.tiles[index(this.world,c)]!.terrain==='rock'||terrainExtinguishesFire256(this.world.tiles[index(this.world,c)]!)))return [];
    const list=this.contents.get(index(this.world,c))??[];
    // Full edifices shield other content, including the separate conduit layer.
    const full=list.find(t=>t.kind==='structure'&&(t.value.kind==='wall'||isRoomDoor(t.value.kind)||(t.value.kind==='cooler'||t.value.kind==='vent')));
    return (full?[full]:list).filter(t=>targetFlammability(t)>=.01);
  }
  chance(c:Cell):number {
    this.scoped(c);
    if(this.firefoam.has(index(this.world,c)))return 0;
    if(!this.inside(c)||this.world.fires?.items.some(f=>firePosition(this.world,f)?.x===c.x&&firePosition(this.world,f)?.z===c.z))return 0;
    return this.fuel(c);
  }
  bridgeFuel(c:Cell):number {return this.inside(c)&&this.world.tiles[index(this.world,c)]!.bridge&&!this.world.structures.some(s=>(s.kind==='wall'||s.kind==='cooler'||s.kind==='vent'||isRoomDoor(s.kind)&&!s.door?.open)&&footprintCells(s).some(p=>p.x===c.x&&p.z===c.z))?.8:0;}
  floorFuel(c:Cell):number {this.scoped(c);if(this.bridgeFuel(c))return .8;const floor=this.inside(c)&&!this.solids.has(index(this.world,c))&&this.world.tiles[index(this.world,c)]!.floor;return floor?FLOOR_DEFINITIONS[floor].flammability:0;}
  fuel(c:Cell):number{this.scoped(c);return this.targets(c).reduce((max,t)=>Math.max(max,targetFlammability(t)),this.floorFuel(c));}
  line(a:Cell,b:Cell):boolean {
    // Short exact grid traversal. Target may itself be a burning solid.
    let x=a.x,z=a.z;const dx=Math.abs(b.x-x),dz=Math.abs(b.z-z),sx=Math.sign(b.x-x),sz=Math.sign(b.z-z);let err=dx-dz;
    while(x!==b.x||z!==b.z){const oldX=x,oldZ=z,e=err*2;if(e>-dz){err-=dz;x+=sx;}if(e<dx){err+=dx;z+=sz;}
      if(x!==oldX&&z!==oldZ&&this.solid({x,z:oldZ})&&this.solid({x:oldX,z}))return false;
      if((x!==b.x||z!==b.z)&&this.solid({x,z}))return false;
    }return true;
  }
}
export const targetFlammability=(t:FireTarget)=>t.kind==='structure'?structureFlammability(t.value):t.kind==='resource'?resourceFlammability(t.value):pileFlammability(t.value);
