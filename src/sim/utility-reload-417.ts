import {commitInventoryPickup,planInventoryPickup} from './inventory-pickup.ts';
import {pileCell,refreshStock,reservedSourcesByPile} from './materials.ts';
import {materialAllowedForPlayer256} from './material-permission-256.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {blockedCells,reachableCells,routeToBestCellByCostAndLength,workNeighbours} from './pathfinding.ts';
import {pileById,splicePileEntries} from './pile-identity-directory.ts';
import {PACK_RELOAD_CORE_416,UTILITY_APPAREL_416,type PackApparel416} from './utility-apparel-content-416.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';

interface Ammo417 {pileId:number;quantity:number}
interface Pickup417 extends Ammo417 {contact:Cell}
export interface UtilityReload417 {
  kind:'reload-417';
  itemId:number;
  pending:Pickup417[];
  held:Ammo417[];
  endCore?:number;
}

const distance=(a:Cell,b:Cell)=>(a.x-b.x)**2+(a.z-b.z)**2;
const touch=(a:Cell,b:Cell)=>Math.abs(a.x-b.x)<=1&&Math.abs(a.z-b.z)<=1;
const ownAmmo=(p:Pawn,pile:MaterialPile)=>pile.owner.type==='inventory'&&pile.owner.pawnId===p.id;
const matches=(p:Pawn,pile:MaterialPile|undefined):pile is MaterialPile=>
  !!pile&&pile.item==='chemfuel'&&materialAllowedForPlayer256(pile)&&(pile.owner.type==='ground'||ownAmmo(p,pile));

export function reserveReload417(w:World,p:Pawn,itemId:number,item:PackApparel416):UtilityReload417|undefined {
  let needed:number=UTILITY_APPAREL_416[item].chemfuel;
  const reserved=reservedSourcesByPile(w,p.id),pending:Pickup417[]=[],held:Ammo417[]=[];
  const candidates=w.piles.filter(pile=>matches(p,pile)&&pile.quantity>(reserved.get(pile.id)??0));
  for(const pile of candidates)if(ownAmmo(p,pile)){
    const quantity=Math.min(needed,pile.quantity-(reserved.get(pile.id)??0));
    held.push({pileId:pile.id,quantity});needed-=quantity;
    if(!needed)return {kind:'reload-417',itemId,pending,held};
  }
  const ground=candidates.flatMap(pile=>pile.owner.type==='ground'?[{pile,cell:pile.owner}]:[])
    .sort((a,b)=>distance(a.cell,p)-distance(b.cell,p)||a.pile.id-b.pile.id);
  if(ground.reduce((sum,{pile})=>sum+pile.quantity-(reserved.get(pile.id)??0),0)<needed)return;
  const grid=blockedCells(w);
  const contacts=ground.map(({cell})=>{
    return [cell,...workNeighbours(cell,undefined,true)].filter(c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height&&!grid[c.z*w.width+c.x]);
  });
  const reach=reachableCells(w,p,grid,new Set(),undefined,contacts.map(stops=>new Set(stops.map(c=>c.z*w.width+c.x))));
  for(let i=0;i<ground.length;i++){
    const {pile}=ground[i]!,path=routeToBestCellByCostAndLength(w,contacts[i]!,reach);
    if(!path)continue;
    const quantity=Math.min(needed,pile.quantity-(reserved.get(pile.id)??0));
    pending.push({pileId:pile.id,quantity,contact:path.at(-1)??{x:p.x,z:p.z}});
    needed-=quantity;
    if(!needed)return {kind:'reload-417',itemId,pending,held};
  }
}

/** Pending fuel remains at its actual source. A contact pickup conserves and
 * splits the original stack. The completed reload consumes owned fuel only. */
export function advanceReload417(w:World,p:Pawn,task:UtilityReload417,item:PackApparel416,gear:MaterialPile,core:number,context:NeedContext):'working'|'moving'|'done'|'stop' {
  const f=UTILITY_APPAREL_416[item],held=task.held.map(a=>({a,pile:pileById(w,a.pileId)}));
  if(gear.apparel!.charges416===f.charges||held.some(({a,pile})=>!matches(p,pile)||!ownAmmo(p,pile)||pile.quantity<a.quantity))return 'stop';
  const next=task.pending[0];
  if(next){
    const fuel=pileById(w,next.pileId);
    if(!matches(p,fuel)||fuel.owner.type!=='ground'||fuel.quantity<next.quantity)return 'stop';
    const cell=pileCell(w,fuel);
    if(!cell||!touch(cell,next.contact))return 'stop';
    if(!touch(p,cell)){context.move(next.contact,true);return 'moving';}
    const collect=planInventoryPickup(w,fuel,p.id,next.quantity);
    if(!collect||!commitInventoryPickup(w,collect))return 'stop';
    task.held.push({pileId:collect.carried.id,quantity:next.quantity});
    task.pending.shift();p.path=[];
    return 'working';
  }
  task.endCore??=core+PACK_RELOAD_CORE_416;
  if(core<task.endCore)return 'working';
  for(const {a,pile} of held){
    markPileContentWrite379(pile!).quantity-=a.quantity;
    if(!pile!.quantity)splicePileEntries(w.piles,w.piles.indexOf(pile!),1);
  }
  markPileContentWrite379(gear.apparel!).charges416=f.charges;
  refreshStock(w);
  return 'done';
}

export function validReload417(w:World,p:Pawn,version:number,task:UtilityReload417,item:PackApparel416,core:number):boolean {
  if(version<417||!Array.isArray(task.pending)||!Array.isArray(task.held)||task.pending.length+task.held.length>30||
    Object.keys(task).some(k=>!['kind','itemId','pending','held','endCore'].includes(k)))return false;
  if(Object.hasOwn(task,'endCore')&&(task.pending.length||!Number.isSafeInteger(task.endCore)||task.endCore!<=core||task.endCore!>core+PACK_RELOAD_CORE_416))return false;
  const seen=new Set<number>();
  let quantity=0;
  for(const entry of [...task.pending,...task.held]){
    if(!entry||!Number.isSafeInteger(entry.quantity)||entry.quantity<1||!Number.isSafeInteger(entry.pileId)||seen.has(entry.pileId))return false;
    seen.add(entry.pileId);quantity+=entry.quantity;
  }
  if(quantity!==UTILITY_APPAREL_416[item].chemfuel)return false;
  return task.pending.every(a=>{
    const pile=pileById(w,a.pileId),c=a.contact;
    return matches(p,pile)&&pile.owner.type==='ground'&&pile.quantity>=a.quantity&&c&&touch(c,pile.owner)&&
      Object.keys(a).length===3&&Object.keys(c).length===2&&Number.isInteger(c.x)&&Number.isInteger(c.z)&&c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height;
  })&&task.held.every(a=>{
    const pile=pileById(w,a.pileId);
    return Object.keys(a).length===2&&matches(p,pile)&&ownAmmo(p,pile)&&pile.quantity>=a.quantity;
  });
}
