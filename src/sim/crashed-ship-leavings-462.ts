import {isCrashedShipKind462} from './crashed-ship-state-462.ts';
import {planGroundPlacement,groundCapacity,groundPile} from './ground-placement.ts';
import {addMaterial,materialCanFit} from './materials.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {materialAllowedForPlayer256,setMaterialForbidden256} from './material-permission-256.ts';
import type {World,Structure,Cell} from './types.ts';

/** KilledLeavings in Core definition order. A kept fragment has no recipe or
 * deconstruction refund. The completed Near plan is committed by the existing
 * structure-destruction transaction, before callbacks can claim its cells. */
export function planCrashedShipKill462(world:World,part:Structure,origin:Cell,rng:number){
 if(world.schemaVersion<462||!isCrashedShipKind462(part.kind)||!part.crashedShip462)return null;
 const center:Cell={x:origin.x,z:origin.z};
 const view:World={...world,piles:world.piles.map(p=>({...p,owner:{...p.owner}}))};
 const products=[{item:'slag-steel-chunk',quantity:1},{item:'slag-steel-chunk',quantity:1},{item:'slag-steel-chunk',quantity:1},{item:'slag-steel-chunk',quantity:1},{item:'steel',quantity:60},{item:'component',quantity:1},{item:'plasteel',quantity:10},{item:'advanced-component',quantity:1}] as const;
 const drops:{item:ItemId;quantity:number;cell:Cell;forbidden:boolean}[]=[];
 for(const product of products){
  const forbidden=!(world.home??[]).includes(origin.z*world.width+origin.x);
  const placement:World={...view,piles:view.piles.map(p=>p.owner.type==='ground'&&p.item===product.item&&materialAllowedForPlayer256(p)===forbidden?{...p,quantity:ITEM_DEFINITIONS[p.item].stackLimit}:p)};
  const places=groundCapacity(placement,center,product.item)>=product.quantity?[{cell:center,quantity:product.quantity}]:planGroundPlacement(placement,product.quantity,center,product.item);
  if(!places)return null;
  for(const place of places){
   if(view.piles.length+Number(!groundPile(view,place.cell))>32768||!Number.isSafeInteger(view.nextId+1)||!materialCanFit(view,ITEM_DEFINITIONS[product.item].kind,place.quantity,{type:'ground',...place.cell},product.item))return null;
   addMaterial(view,ITEM_DEFINITIONS[product.item].kind,place.quantity,{type:'ground',...place.cell},product.item);
   const pile=groundPile(view,place.cell);if(!pile||pile.item!==product.item)return null;
   setMaterialForbidden256(pile,forbidden);drops.push({...place,item:product.item,forbidden});
  }
 }
 return {rng,drops,returned:new Map<ItemId,number>()};
}
