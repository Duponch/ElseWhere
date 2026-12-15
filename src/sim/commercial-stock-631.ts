import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {tradeCatalogueEntry} from './trade-catalogue.ts';
import {drawDrugStock398} from './drug-stock-398.ts';
import {mortarShellStock357,SHELL_ITEMS_357} from './ied-traps-357.ts';
import {MORTAR_BARREL_404} from './mortar-shells-404.ts';
import {commercialItemMassGrams} from './commercial-mass.ts';
import {MEALS_631,RAW_FOOD_631,TEXTILES_631,type PostKind631} from './commercial-goods-631.ts';

/** A finite draw over one private PRNG state. */
export interface PostDraw631 {integer:(min:number,max:number)=>number;random:()=>number}
export interface PostGood631 {item:ItemId;quantity:number}
/** The faction defs whose settlements trade like Core's tribal bases. Every
 * other humanlike faction uses `Base_Outlander_Standard`. */
export const postKindOfDef631=(def:string|undefined):PostKind631=>def==='TribeCivil'||def==='TribeRough'||def==='TribeSavage'||def==='PlayerTribe'?'neolithic':'outlander';
const buyable=(item:ItemId):boolean=>Object.hasOwn(ITEM_DEFINITIONS,item)&&tradeCatalogueEntry(item,631)?.playerCanBuy===true&&commercialItemMassGrams(item,631)!==undefined;
const pool=(items:readonly ItemId[]):ItemId[]=>items.filter(buyable);
/** Core StockGenerator_Category / MultiDef with a price budget: `defs` distinct
 * defs, each given a budget drawn from `price`, turned into a count by
 * Mathf.RoundToInt (halves go to the even integer). */
function category(draw:PostDraw631,items:readonly ItemId[],defs:readonly [number,number],price:readonly [number,number]):PostGood631[] {
  const remaining=pool(items),out:PostGood631[]=[];
  for(let k=draw.integer(defs[0],defs[1]);k>0&&remaining.length;k--){
    const item=remaining.splice(Math.min(remaining.length-1,Math.floor(draw.random()*remaining.length)),1)[0]!;
    const budget=price[0]+(price[1]-price[0])*draw.random(),units=budget/tradeCatalogueEntry(item,631)!.baseMarketValue,lo=Math.floor(units);
    const quantity=units-lo>.5||units-lo===.5&&lo%2!==0?lo+1:lo;
    if(quantity>0)out.push({item,quantity});
  }
  return out;
}
/** Core StockGenerator_SingleDef: a negative minimum is a chance of nothing. */
const single=(draw:PostDraw631,item:ItemId,min:number,max:number):PostGood631[]=>{
  const n=draw.integer(min,max);return n>0&&buyable(item)?[{item,quantity:n}]:[];
};
const RAW_RESOURCES=['gold','steel','plasteel','wood','uranium'] as const;
const SHELLS=[...SHELL_ITEMS_357,'shell-emp','shell-smoke','shell-firefoam'] as const;
const NEOLITHIC_DRUGS=['beer','smokeleaf-joint','psychite-tea'] as const;
/** The goods of Core 1.6 `Base_Outlander_Standard` and `Base_Neolithic_Standard`
 * that need no per-unit state, in the XML's order, drawn after the three
 * products the post has always sold. The caller has already drawn silver,
 * components and medicine; `drugs` is the luciferium draw's full result. */
export function drawPostGoods631(kind:PostKind631,draw:PostDraw631,drugs:readonly PostGood631[]):PostGood631[] {
  const out:PostGood631[]=[];
  const push=(rows:readonly PostGood631[])=>{for(const r of rows)out.push(r);};
  if(kind==='outlander'){
    push(single(draw,'advanced-component',1,6));push(single(draw,'steel',500,800));push(single(draw,'wood',400,700));push(single(draw,'plasteel',100,250));
    push(single(draw,'uranium',40,200));push(single(draw,'cloth',400,600));push(single(draw,'gold',100,200));push(single(draw,'neutroamine',50,200));
    push(single(draw,'chemfuel',300,500));push(single(draw,'chocolate',-30,70));push(single(draw,'beer',-40,100));
    push(single(draw,MORTAR_BARREL_404,1,4));
    push(mortarShellStock357(draw,[1,2],[20,40],SHELLS).filter(s=>buyable(s.item)));
    push(category(draw,TEXTILES_631,[1,2],[400,800]));
    push(category(draw,RAW_RESOURCES,[2,4],[400,800]));
    push(category(draw,RAW_FOOD_631,[2,4],[400,800]));
    push(pickMeals(draw,[1,2],[12,50]));
    push(drugs.filter(d=>d.item!=='luciferium'&&d.quantity>0&&buyable(d.item)));
  }else{
    push(single(draw,'steel',200,300));push(single(draw,'wood',500,600));push(single(draw,'cloth',200,300));push(single(draw,'gold',-40,120));
    push(single(draw,'pemmican',500,1000));push(single(draw,'herbal-medicine',15,30));
    push(category(draw,TEXTILES_631,[1,2],[300,700]));
    push(category(draw,RAW_RESOURCES,[3,3],[200,600]));
    push(category(draw,RAW_FOOD_631,[3,5],[300,800]));
    push(category(draw,NEOLITHIC_DRUGS,[1,2],[400,1000]));
  }
  return out;
}
/** StockGenerator_MultiDef with a count range: distinct defs, one count each. */
function pickMeals(draw:PostDraw631,defs:readonly [number,number],count:readonly [number,number]):PostGood631[] {
  const remaining=pool(MEALS_631),out:PostGood631[]=[];
  for(let k=draw.integer(defs[0],defs[1]);k>0&&remaining.length;k--){
    const item=remaining.splice(Math.min(remaining.length-1,Math.floor(draw.random()*remaining.length)),1)[0]!,quantity=draw.integer(count[0],count[1]);
    if(quantity>0)out.push({item,quantity});
  }
  return out;
}
