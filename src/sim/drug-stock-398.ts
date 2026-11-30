import {CORE_DRUGS_395,CORE_DRUG_ITEMS_395} from './core-drugs-395.ts';
import type {ItemId} from './items.ts';

// DrugBase descendants. Ambrosia is sellable by the player only.
const drugStockDefs:readonly (readonly [ItemId,number])[]=[
  ['beer',12],['penoxycyline',18],...CORE_DRUG_ITEMS_395.map(item=>[item,CORE_DRUGS_395[item].market] as const),
];
const drugTradeDefs:ReadonlySet<ItemId>=new Set([...drugStockDefs.map(([item])=>item),'ambrosia']);
export const drugStockCategory398=(item:ItemId):boolean=>drugTradeDefs.has(item);

/** StockGenerator_Category draws a different def for each slot. Its budget
 * is drawn per def and converted to an integer quantity by nearest-even. */
export function drawDrugStock398(random:()=>number,minDefs:number,maxDefs:number,minSilver:number,maxSilver:number):{item:ItemId;quantity:number}[] {
  const count=minDefs+Math.floor(random()*(maxDefs-minDefs+1));
  if(count<=0)return [];
  const candidates=[...drugStockDefs],stock:{item:ItemId;quantity:number}[]=[];
  for(let i=0;i<count;i++){
    const [item,price]=candidates.splice(Math.floor(random()*candidates.length),1)[0]!;
    const budget=Math.fround(minSilver+Math.fround((maxSilver-minSilver)*Math.fround(random())));
    const units=Math.fround(budget/price),lo=Math.floor(units);
    stock.push({item,quantity:units-lo>.5||units-lo===.5&&lo%2!==0?lo+1:lo});
  }
  return stock;
}
