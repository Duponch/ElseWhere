import {allowedAreaAllows,captureAllowedArea} from './allowed-area-state.ts';
import {storageCapacity} from './ground-placement.ts';
import {findAsideDestination} from './haul-aside.ts';
import {healthRandom} from './health.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {blockedCells,reachableCells,routeToJob} from './pathfinding.ts';
import {storageCellAccepts,storageCells,type StorageCell} from './shelf-storage.ts';
import type {HaulDestination,MaterialPile,Pawn,World} from './types.ts';

export const PARTIAL_STORAGE_HAUL_VERSION=431;

export function validPartialStorageHaulShape431(task:Record<string,unknown>,version:number):boolean {
 const field=Object.getOwnPropertyDescriptor(task,'partialStorage431');if(!field)return true;
 const destination=task.destination as Partial<HaulDestination>|undefined;
 return version>=PARTIAL_STORAGE_HAUL_VERSION&&field.enumerable===true&&field.value===true&&task.phase==='deliver'&&Number.isSafeInteger(task.carryPileId)
    &&destination?.type==='stockpile'&&!Object.hasOwn(destination,'forHunting')&&task.whole===undefined&&task.constructionBatch379===undefined
    &&task.haulOpportunity379===undefined&&task.eggBox374===undefined&&task.serviceProgress===undefined;
}

export const divisibleStorageStack431=(pile:MaterialPile):boolean=>(ITEM_DEFINITIONS[pile.item]?.stackLimit??0)>1;

/** Core StoreUtility compares enabled groups by priority, then squared distance.
 * Within each group it may inspect a short random prefix before accepting a cell.
 * Called only after a real delivery leaves material in the carrier's hands. */
export function nextStorageHaulStop431(world:World,pawn:Pawn,pile:MaterialPile,previous:number):HaulDestination|undefined {
 const groups=new Map<number,StorageCell[]>();
 for(const cell of storageCells(world)){
  const key=cell.shelfId??cell.zoneId??cell.id,group=groups.get(key);
  if(group)group.push(cell);else groups.set(key,[cell]);
 }
 const priority=(group:StorageCell[])=>group[0]!.priority;
 const policy=captureAllowedArea(world,pawn),blocked=blockedCells(world);
 let reach:ReturnType<typeof reachableCells>|undefined,best:StorageCell|undefined,bestDistance=Infinity;
 for(const cells of [...groups.values()].sort((a,b)=>priority(b)-priority(a))){
  if(best&&priority(cells)<best.priority||priority(cells)<=0)break;
  if(!storageCellAccepts(world,cells[0]!,pile))continue;
  const prefix=Math.floor(Math.fround(cells.length*Math.fround(.005+.013*healthRandom(world))));
  for(let i=0;i<cells.length;i++){
   const cell=cells[i]!,distance=(pawn.x-cell.x)**2+(pawn.z-cell.z)**2;
   if(cell.id===previous||distance>bestDistance||!allowedAreaAllows(world,pawn,cell,policy)||storageCapacity(world,cell,pile,pawn.id)<=0)continue;
   reach??=reachableCells(world,pawn,blocked,new Set());
   if(!routeToJob(world,cell,reach,true))continue;
   best=cell;bestDistance=distance;
   if(i>=prefix)break;
  }
 }
 return best?{type:'stockpile',stockpileId:best.id}:findAsideDestination(world,pawn,pile,pile.quantity,blocked,{pairs:128},pawn)??undefined;
}
