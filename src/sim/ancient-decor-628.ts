/** Schema 628: the ruined Ancient* buildings of the base game as neutral,
 * inert originals. This module owns creation, the strict save validator and the
 * Kill leavings; the Core facts are in ancient-decor-data-628.ts and the map
 * generation pass in ancient-decor-generation-628.ts.
 *
 * Original code from the Core 1.6.4871 Defs (Buildings_Ancient_*.xml): a wreck
 * has no cost list, so deconstruction gives nothing back; destroyed by damage it
 * leaves its killedLeavings (slag chunks) and 1 to 3 building rubble. */
import {ANCIENT_DECOR_628,ANCIENT_DECOR_SCHEMA_628,ancientDecorCells628,isAncientDecor628,type AncientDecorKind628} from './ancient-decor-data-628.ts';
import {planGroundPlacement,groundCapacity,groundPile} from './ground-placement.ts';
import {addMaterial,materialCanFit} from './materials.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {materialAllowedForPlayer256,setMaterialForbidden256} from './material-permission-256.ts';
import type {Cell,Orientation,Structure,World} from './types.ts';

/** The one generated shape: no material, quality, power or role. A claimed
 * building keeps the player faction id in factionId; a neutral one has null. */
export interface AncientDecorStructure628 {
  id:number;kind:AncientDecorKind628;x:number;z:number;orientation:Orientation;
  footprint:'standard';factionId:null;damage?:number;
}
export function createAncientDecor628(kind:AncientDecorKind628,id:number,x:number,z:number,orientation:Orientation=0):AncientDecorStructure628 {
  if(!isAncientDecor628(kind)||!Number.isSafeInteger(id)||id<1||!Number.isSafeInteger(x)||!Number.isSafeInteger(z)||x<0||z<0)throw Error('Invalid ancient decor');
  if(!Number.isInteger(orientation)||orientation<0||orientation>3||!ANCIENT_DECOR_628[kind].rotatable&&orientation!==0)throw Error('Invalid ancient decor orientation');
  return {id,kind,x,z,orientation,footprint:'standard',factionId:null};
}
export const ancientDecorMaxHp628=(kind:AncientDecorKind628):number=>ANCIENT_DECOR_628[kind].hitPoints;
/** The cells a stored structure covers (GenAdj.OccupiedRect). */
export const ancientDecorStructureCells628=(s:{kind:AncientDecorKind628;x:number;z:number;orientation?:number}):Cell[]=>ancientDecorCells628(s);

const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const KEYS=new Set(['id','kind','x','z','orientation','footprint','damage','factionId']);
function playerFaction(w:Pick<World,'worldFactions'>,id:unknown):boolean {
  const r=w.worldFactions;
  return !!r&&r.revision===1&&Array.isArray(r.factions)&&id===r.playerFactionId&&r.factions.some(f=>f&&f.id===id&&(f.def==='PlayerColony'||f.def==='PlayerTribe'));
}
/** Strict structure-level validation. Overlap, terrain support and id
 * uniqueness stay with the general validators. A decor structure in a save
 * older than 628 is a future-shaped record and is refused. */
export function validateAncientDecor628(world:Pick<World,'structures'|'packed'|'jobs'|'width'|'height'|'nextId'|'worldFactions'>,version:number):string[] {
  const errors:string[]=[];
  for(const s of world.structures){
    if(!isAncientDecor628(record(s)?s.kind:undefined))continue;
    const facts=ANCIENT_DECOR_628[s.kind as AncientDecorKind628],d=Object.getOwnPropertyDescriptors(s),ownKeys=Reflect.ownKeys(s);
    const bad=version<ANCIENT_DECOR_SCHEMA_628
      ||ownKeys.some(k=>typeof k!=='string'||!KEYS.has(k)||!d[k]||!('value' in d[k]!)||!d[k]!.enumerable)
      ||!Object.hasOwn(s,'factionId')||!integer(s.id,1,world.nextId-1)||!integer(s.x,0,world.width-1)||!integer(s.z,0,world.height-1)
      ||s.footprint!=='standard'||!integer(s.orientation,0,facts.rotatable?3:0)
      ||s.damage!==undefined&&!integer(s.damage,1,facts.hitPoints-1)
      ||s.factionId!==null&&(!facts.claimable||!playerFaction(world,s.factionId));
    if(bad){errors.push('Invalid or future ancient ruin.');continue;}
    if(ancientDecorCells628(s as AncientDecorStructure628).some(c=>c.x<0||c.z<0||c.x>=world.width||c.z>=world.height))errors.push('Ancient ruin outside the map.');
  }
  for(const p of world.packed??[])if(isAncientDecor628(p.building?.kind))errors.push('Ancient ruin cannot be minified.');
  for(const j of world.jobs){
    if(isAncientDecor628(j.kind)||isAncientDecor628(j.furniture?.kind)){errors.push('Ancient ruin has no construction job.');continue;}
    const t=j.deconstruction;if(!t||!isAncientDecor628(t.kind))continue;
    const s=world.structures.find(o=>o.id===t.structureId);
    if(version<ANCIENT_DECOR_SCHEMA_628||j.kind!=='deconstruct'||Reflect.ownKeys(t).some(k=>k!=='kind'&&k!=='structureId')||!s||s.kind!==t.kind||!ANCIENT_DECOR_628[t.kind].deconstructible
      ||j.x!==s.x||j.z!==s.z||j.orientation!==s.orientation||j.footprint!==s.footprint)errors.push('Invalid ancient ruin deconstruction.');
  }
  return errors;
}

/** Core GenLeaving.DoLeavingsFor, mode Kill: killedLeavings in Defs order, each
 * ChunkSlagSteel stack of one placed Near the destroyed building, forbidden
 * outside the home area like the other generated wrecks. The plan is previewed
 * on a view: a refused placement consumes neither the building nor the RNG. */
export function planAncientDecorKill628(world:World,part:Structure,origin:Cell,rng:number){
  if(!isAncientDecor628(part.kind))return undefined;
  const slag=ANCIENT_DECOR_628[part.kind].slag;
  const drops:{item:ItemId;quantity:number;cell:Cell;forbidden:boolean}[]=[];
  if(!slag)return {rng,drops,returned:new Map<ItemId,number>()};
  const center:Cell={x:origin.x,z:origin.z};
  const view:World={...world,piles:world.piles.map(p=>({...p,owner:{...p.owner}}))};
  const item:ItemId='slag-steel-chunk';
  for(let n=0;n<slag;n++){
    const forbidden=!(world.home??[]).includes(origin.z*world.width+origin.x);
    const placement:World={...view,piles:view.piles.map(p=>p.owner.type==='ground'&&p.item===item&&materialAllowedForPlayer256(p)===forbidden?{...p,quantity:ITEM_DEFINITIONS[p.item].stackLimit}:p)};
    const places=groundCapacity(placement,center,item)>=1?[{cell:center,quantity:1}]:planGroundPlacement(placement,1,center,item);
    if(!places)return null;
    for(const place of places){
      if(view.piles.length+Number(!groundPile(view,place.cell))>32768||!Number.isSafeInteger(view.nextId+1)||!materialCanFit(view,ITEM_DEFINITIONS[item].kind,place.quantity,{type:'ground',...place.cell},item))return null;
      addMaterial(view,ITEM_DEFINITIONS[item].kind,place.quantity,{type:'ground',...place.cell},item);
      const pile=groundPile(view,place.cell);if(!pile||pile.item!==item)return null;
      setMaterialForbidden256(pile,forbidden);drops.push({...place,item,forbidden});
    }
  }
  return {rng,drops,returned:new Map<ItemId,number>()};
}
