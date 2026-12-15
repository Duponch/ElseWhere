/** Schema 630: the ancient hermetic crate (AncientHermeticCrate, thingClass
 * Building_Crate through CrateBase, Buildings_Ancient_Active.xml).
 *
 * Original code from the Core 1.6.4871 classes. The crate is the one real
 * container of the base game: a 1x2 building (250 hit points, fill 0.40, PassThroughOnly,
 * path cost 50, rotatable) that holds Things in a ThingOwner and glows (radius 3,
 * colour (239,133,50)) while it holds any. A colonist opens it by walking up to
 * it and working OpenTicks = 100 ticks (JobDriver_Open, Toils_General.Wait); Open()
 * then marks the contents known and drops them near the crate on cells without an
 * edifice (Building_Crate.EjectContents), keeping the empty crate on the map.
 * A claim is refused while the crate holds Things it has not shown
 * (Building_Casket.ClaimableBy), and destroying or deconstructing a full crate
 * drops what it holds near its position (Building_Casket.Destroy).
 *
 * The contents are plain stacks owned by the structure, like a bookcase's books
 * or a casket's piles: they exist as items only once they are dropped. */
import {footprintCells,footprintContains} from './definitions.ts';
import {START_STRUCTURE_PHYSICS_256} from './player-start-physics-256.ts';
import {canStandAt} from './furniture-travel.ts';
import {nearbyGround,groundCapacity,groundPile,groundPileCells} from './ground-placement.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {refreshStock} from './materials.ts';
import {freshRot} from './food-preservation.ts';
import {eggSpeciesForItem256} from './animal-egg-content-v256.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import type {Cell,MaterialPile,Structure,World} from './types.ts';

export const ANCIENT_CRATE_KIND_630='ancient-hermetic-crate' as const;
/** Building_Crate.OpenTicks, in Core ticks (an Elsewhere tick is ten of them). */
export const ANCIENT_CRATE_OPEN_CORE_630=100;
/** CompProperties_Glower of the Def: radius 3, colour (239,133,50). */
export const ANCIENT_CRATE_GLOW_630=Object.freeze({radius:3,red:239,green:133,blue:50});
/** One stack of the crate's own ThingOwner. Its id is a Thing identity: it becomes the id of the item on the ground. */
export interface AncientCrateItem630 {id:number;item:ItemId;quantity:number}
export interface AncientCrateState630 {contentsKnown:boolean;items:AncientCrateItem630[]}
export type AncientCrate630=Structure&{kind:typeof ANCIENT_CRATE_KIND_630;crate630:AncientCrateState630};
export const isAncientCrate630=(s:unknown):s is AncientCrate630=>!!s&&typeof s==='object'&&Object.getOwnPropertyDescriptor(s,'kind')?.value===ANCIENT_CRATE_KIND_630&&!!(s as Structure).crate630;
/** Building_Casket.HasAnyContents. */
export const ancientCrateHasContents630=(s:AncientCrate630):boolean=>s.crate630.items.length>0;
/** IThingGlower.ShouldBeLitNow: the crate glows while it holds any Thing. */
export const ancientCrateLit630=(s:Structure):boolean=>s.kind===ANCIENT_CRATE_KIND_630&&(s.crate630?.items.length??0)>0;
/** Building_Casket.ClaimableBy: unknown contents forbid the claim. */
export const ancientCrateClaimable630=(s:Structure):boolean=>s.kind!==ANCIENT_CRATE_KIND_630||!s.crate630?.items.length||!!s.crate630.contentsKnown;

export function createAncientCrate630(id:number,x:number,z:number,orientation:0|1|2|3=0,items:readonly AncientCrateItem630[]=[],contentsKnown=false):AncientCrate630 {
  if(!Number.isSafeInteger(id)||id<1||!Number.isSafeInteger(x)||!Number.isSafeInteger(z)||x<0||z<0||![0,1,2,3].includes(orientation))throw Error('Invalid ancient hermetic crate');
  for(const i of items)if(!validCrateItem(i))throw Error('Invalid ancient hermetic crate content');
  return {id,kind:ANCIENT_CRATE_KIND_630,x,z,orientation,footprint:'standard',factionId:null,crate630:{contentsKnown,items:items.map(i=>({...i}))}};
}
const integer=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const data=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype&&Reflect.ownKeys(v).every(k=>{const d=typeof k==='string'?Object.getOwnPropertyDescriptor(v,k):undefined;return !!d&&d.enumerable&&'value'in d;});
/** The crate holds plain stacks: anything with a state of its own (a book, a weapon or garment, a corpse, an egg, a work in progress, a plant) is not representable here. */
export const ancientCrateAccepts630=(item:ItemId):boolean=>Object.hasOwn(ITEM_DEFINITIONS,item)&&!['book','plant','corpse','mech-corpse','unfinished','weapon','apparel','ai-core'].includes(ITEM_DEFINITIONS[item].kind)&&!eggSpeciesForItem256(item);
function validCrateItem(i:unknown):boolean {
  if(!data(i)||Reflect.ownKeys(i).length!==3||!Object.hasOwn(i,'id')||!Object.hasOwn(i,'item')||!Object.hasOwn(i,'quantity'))return false;
  const def=typeof i.item==='string'&&Object.hasOwn(ITEM_DEFINITIONS,i.item)?ITEM_DEFINITIONS[i.item as ItemId]:undefined;
  return !!def&&ancientCrateAccepts630(i.item as ItemId)&&integer(i.id,1)&&integer(i.quantity,1,def.stackLimit);
}
/** Strict shape of the persisted crate state; the identities are checked against the namespace by validateAncientCrates630. */
export function validAncientCrateState630(raw:unknown,version:number,nextId:number):boolean {
  if(version<630||!data(raw)||Reflect.ownKeys(raw).length!==2||typeof raw.contentsKnown!=='boolean'||!Array.isArray(raw.items)||Object.getPrototypeOf(raw.items)!==Array.prototype)return false;
  const items=raw.items as unknown[];
  if(items.length>64||Reflect.ownKeys(items).length!==items.length+1)return false;
  return items.every(i=>validCrateItem(i)&&integer((i as AncientCrateItem630).id,1,nextId-1));
}
/** Every crate of a world, shape and identities. Unique identities are registered by the caller's namespace. */
export function validateAncientCrates630(w:Pick<World,'structures'|'nextId'>,version:number):string[] {
  const errors:string[]=[];
  for(const s of w.structures)if(s&&typeof s==='object'&&(s as Structure).kind===ANCIENT_CRATE_KIND_630){
    const d=Object.getOwnPropertyDescriptor(s,'crate630');
    if(version<630||!d||!('value'in d)||!d.enumerable||!validAncientCrateState630(d.value,version,w.nextId))errors.push('Invalid or future ancient hermetic crate.');
  }else if(s&&typeof s==='object'&&Object.hasOwn(s,'crate630'))errors.push('Crate state on a building that is not a crate.');
  return errors;
}
/** The crate's contents are Things: register them in the save's identity namespace. */
export function registerAncientCrateThingIds630(w:World,version:number,ids:{has(id:number):boolean;add(id:number):unknown}):string[] {
  const errors=validateAncientCrates630(w,version);if(errors.length)return errors;
  for(const s of w.structures)if(isAncientCrate630(s))for(const i of s.crate630.items){
    if(ids.has(i.id))errors.push('Duplicate ancient crate Thing ID.');else ids.add(i.id);
  }
  return errors;
}

/** Cells a colonist can stand on next to the crate (PathEndMode.Touch: the crate has no interaction cell). Footprint order, deterministic. */
export function ancientCrateStandCells630(w:World,s:Structure):Cell[] {
  const own=new Set(footprintCells(s).map(c=>c.z*w.width+c.x)),seen=new Set<number>(),out:Cell[]=[];
  for(const c of footprintCells(s))for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]] as const){
    const x=c.x+dx,z=c.z+dz;if(x<0||z<0||x>=w.width||z>=w.height)continue;
    const i=z*w.width+x;if(own.has(i)||seen.has(i))continue;seen.add(i);
    if(canStandAt(w,{x,z}))out.push({x,z});
  }
  return out;
}
/** The standing cell the colonist works from: the one it is on, else the nearest (ties in footprint order). */
export function ancientCrateWorkCell630(w:World,s:Structure,from:Cell):Cell|null {
  const cells=ancientCrateStandCells630(w,s);if(!cells.length)return null;
  const here=cells.find(c=>c.x===from.x&&c.z===from.z);if(here)return here;
  let best=cells[0]!,bestDistance=Infinity;
  for(const c of cells){const d=(c.x-from.x)**2+(c.z-from.z)**2;if(d<bestDistance){best=c;bestDistance=d;}}
  return best;
}

const isEdificeAt=(w:World,cell:Cell):boolean=>w.structures.some(s=>(START_STRUCTURE_PHYSICS_256[s.kind as keyof typeof START_STRUCTURE_PHYSICS_256]?.edifice??true)&&footprintContains(s,cell));
export type AncientCrateReleasePlan630={ok:false;reason:string}|{ok:true;moved:number;retained:number;commit():{moved:number;retained:number}};
/** Building_Crate.EjectContents: every stack goes to the nearest free cell of
 * TryDropAll(position, Near) whose edifice is none, under the same ground capacity
 * as any other drop. A stack with no cell stays in the crate. Nothing is drawn. */
export function planAncientCrateRelease630(w:World,crate:AncientCrate630):AncientCrateReleasePlan630 {
  if(w.schemaVersion<630||!w.structures.includes(crate))return {ok:false,reason:'Caisse hermétique absente de la carte.'};
  const used=new Set<number>(groundPileCells(w)),near=nearbyGround(w,{x:crate.x,z:crate.z}),plan:{item:AncientCrateItem630;cell:Cell}[]=[];
  for(const item of crate.crate630.items){
    const pile:MaterialPile={id:item.id,kind:ITEM_DEFINITIONS[item.item].kind,item:item.item,quantity:item.quantity,owner:{type:'ground',x:crate.x,z:crate.z}};
    const cell=near.find(c=>!used.has(c.z*w.width+c.x)&&!groundPile(w,c)&&!isEdificeAt(w,c)&&groundCapacity(w,c,pile)>=item.quantity);
    if(!cell)continue;
    used.add(cell.z*w.width+cell.x);plan.push({item,cell});
  }
  const tick=w.tick,nextId=w.nextId,items=crate.crate630.items,count=w.piles.length;let spent=false;
  return {ok:true,moved:plan.length,retained:items.length-plan.length,commit(){
    if(spent||w.tick!==tick||w.nextId!==nextId||crate.crate630.items!==items||!w.structures.includes(crate)||w.piles.length!==count||w.piles.length+plan.length>32768)return {moved:0,retained:items.length};
    spent=true;
    const placed=new Set(plan.map(p=>p.item));
    for(const {item,cell} of plan)appendPileEntries(w.piles,{id:item.id,kind:ITEM_DEFINITIONS[item.item].kind,item:item.item,quantity:item.quantity,owner:{type:'ground',x:cell.x,z:cell.z},...freshRot(item.item,w.tick)} satisfies MaterialPile);
    crate.crate630.items=items.filter(i=>!placed.has(i));crate.crate630.contentsKnown=true;
    refreshStock(w);return {moved:plan.length,retained:crate.crate630.items.length};
  }};
}
