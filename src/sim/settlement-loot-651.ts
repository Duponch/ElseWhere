/** Schema 651: the loot scattered in a faction settlement, Core's
 * MapGen_DefaultStockpile (ThingSetMakerDef) worth 1 800 in 3 to 10 stacks:
 * weapons, clothing, raw resources or general goods, drawn once with equal
 * weight, then ThingSetMakerByTotalStatUtility's choice and stack growth. */
import {ITEM_DEFINITIONS} from './items.ts';
import {drawPostArms636,isPostArm636,postUnitState636} from './commercial-arms-636.ts';
import {commercialItemMassGrams} from './commercial-mass.ts';
import {isOrdnance402,ordnanceHasQuality402} from './ordnance-402.ts';
import {tradeCatalogueEntry} from './trade-catalogue.ts';
import {freshRot} from './food-preservation.ts';
import type {BaseRandom651} from './base-gen-map-651.ts';
import type {WeaponQuality} from './equipment-rules.ts';
import type {ItemId} from './items.ts';
import type {MaterialPile} from './types.ts';

export const SETTLEMENT_LOOT_651=Object.freeze({
 count:[3,10] as const,maxUnitValue:300,trash:.2,minShare:.9,
 goods:{meals:1,rawFood:.75,medicine:.234,drugs:.234,resources:.234},
});
export interface LootUnit651 {item:ItemId;quality?:WeaponQuality;quantity:number}
export type LootOption651='weapons'|'apparel'|'resources'|'goods';
const RAW_RESOURCES:readonly ItemId[]=['silver','gold','steel','plasteel','wood','uranium','jade','granite-blocks','limestone-blocks','marble-blocks','sandstone-blocks','slate-blocks','hops','psychoid-leaves','smokeleaf-leaves'];
const RAW_FOOD:readonly ItemId[]=(['rice','potato','corn','berries','milk','raw-fungus','insect-jelly','chicken-egg-unfertilized','goose-egg-unfertilized',...Object.keys(ITEM_DEFINITIONS).filter(k=>k.endsWith('-meat'))] as ItemId[]).filter(k=>Object.hasOwn(ITEM_DEFINITIONS,k));
const DRUGS_NEOLITHIC:readonly ItemId[]=['beer','smokeleaf-joint','ambrosia','psychite-tea'],DRUGS_INDUSTRIAL:readonly ItemId[]=[...DRUGS_NEOLITHIC,'yayo','flake','go-juice','wake-up','penoxycyline'];
const STONES:readonly ItemId[]=['sandstone-blocks','granite-blocks','limestone-blocks','slate-blocks','marble-blocks'];
const known=(items:readonly ItemId[],version:number)=>items.filter(i=>Object.hasOwn(ITEM_DEFINITIONS,i)&&tradeCatalogueEntry(i,version)!==undefined);
/** StatPart_Quality of MarketValue, normal gear: 0.5, 0.75, 1, 1.25, 1.5. */
const QUALITY_VALUE:Readonly<Record<WeaponQuality,number>>={awful:.5,poor:.75,normal:1,good:1.25,excellent:1.5,masterwork:2.5,legendary:5};
const inverseLerp=(a:number,b:number,v:number)=>a===b?0:Math.max(0,Math.min(1,(v-a)/(b-a)));
interface Pair {item:ItemId;quality?:WeaponQuality;value:number;max:number;stack:number;mass:number}

/** StuffProperties.commonality of the usual stuffs; hides and rare metals are
 * all near 0.05. An item without a stuff in its name has a single form. */
const COMMON_STUFF:Readonly<Record<string,number>>={steel:1,wood:1,cloth:1.4,synthread:.15,hyperweave:.12,devilstrand:.24};
const STUFFS:readonly string[]=[...STONES,'steel','wood','plasteel','uranium','silver','gold','jade',...(Object.keys(ITEM_DEFINITIONS) as ItemId[]).filter(k=>ITEM_DEFINITIONS[k].kind==='textile')].sort((a,b)=>b.length-a.length);
/** CalculateAllowedThingStuffPairs: five stuffs and qualities per model of a
 * settlement's level; no unit dearer than 300. */
function gearPairs(kind:'weapon'|'apparel',tech:number,random:BaseRandom651,quality:()=>WeaponQuality,version:number):Pair[] {
 const items=new Set<ItemId>(),models=new Map<string,{item:ItemId;weight:number}[]>(),out:Pair[]=[];
 if(tech<=2){const state={rng:(random.random.integerValue()>>>0)||1};for(let i=0;i<12;i++)for(const unit of drawPostArms636('neolithic',state,version))if(ITEM_DEFINITIONS[unit.item].kind===kind)items.add(unit.item);}
 else for(const item of Object.keys(ITEM_DEFINITIONS) as ItemId[])if(ITEM_DEFINITIONS[item].kind===kind&&isPostArm636(item))items.add(item);
 for(const item of items){
  const entry=tradeCatalogueEntry(item,version);if(!entry?.playerCanBuy||commercialItemMassGrams(item,version)===undefined||entry.baseMarketValue<=0||entry.baseMarketValue>SETTLEMENT_LOOT_651.maxUnitValue)continue;
  const stuff=STUFFS.find(s=>item.startsWith(`${s}-`)),model=stuff?item.slice(stuff.length+1):item,row:{item:ItemId;weight:number}={item,weight:stuff?COMMON_STUFF[stuff]??.05:1},rows=models.get(model);if(rows)rows.push(row);else models.set(model,[row]);
 }
 // The club, the grenades and the rocket launchers have no quality in Core.
 const graded=(model:string,item:ItemId)=>model!=='club'&&!(isOrdnance402(item)&&!ordnanceHasQuality402(item,version));
 for(const [model,rows] of models)for(let i=0;i<5;i++){
  const {item}=random.weighted(rows,r=>r.weight)!,q=graded(model,item)?quality():'normal',value=tradeCatalogueEntry(item,version)!.baseMarketValue*QUALITY_VALUE[q];out.push({item,quality:q,value,max:value,stack:1,mass:Math.max(1,commercialItemMassGrams(item,version)!)});
 }
 return out;
}
function resourcePairs(version:number):Pair[] {
 return known(RAW_RESOURCES,version).map((item):Pair=>{const value=tradeCatalogueEntry(item,version)!.baseMarketValue,stack=ITEM_DEFINITIONS[item].stackLimit;return {item,value,max:value*stack,stack,mass:Math.max(1,commercialItemMassGrams(item,version)??1)};}).filter(p=>p.value>0&&p.value<=SETTLEMENT_LOOT_651.maxUnitValue);
}
/** GenerateDefsWithPossibleTotalValue then IncreaseStackCountsToTotalValue. */
export function lootOfValue651(all:readonly Pair[],total:number,random:BaseRandom651):LootUnit651[] {
 const [least,most]=SETTLEMENT_LOOT_651.count,sorted=all.map(p=>p.max).sort((a,b)=>a-b);if(!sorted.length)return [];
 const half=sorted.length>>1,median=sorted.length%2?sorted[half]!:(sorted[half-1]!+sorted[half]!)/2;
 const trash=total/Math.max(least,Math.min(most,Math.ceil(total/median)))*SETTLEMENT_LOOT_651.trash,pairs=all.filter(p=>p.max>=trash);if(!pairs.length)return [];
 const low=(p:Pair)=>Math.max(p.value,trash),lowest=Math.max(trash,Math.min(...pairs.map(p=>p.value))),highest=Math.max(...pairs.map(p=>p.max)),chosen:Pair[]=[];let minSum=0,maxSum=0;
 do{
  let open=pairs.filter(p=>minSum+low(p)<=total&&(chosen.length>=least||minSum+lowest*(least-chosen.length-1)+low(p)<=total));
  if(maxSum<total*.5){const enough=open.filter(p=>maxSum+highest*(most-chosen.length-1)+p.max>=total*.5);if(enough.length)open=enough;}
  const dearest=Math.max(...open.map(low));
  const next=random.weighted(open,p=>{
   let a=1,b=1;if(chosen.length<most&&total>=maxSum)a=inverseLerp(0,(total-maxSum)/(most-chosen.length),p.max);
   if(chosen.length<least&&total>=minSum){const each=(total-minSum)/(least-chosen.length);if(low(p)>each)b=each/low(p);}
   let weight=Math.max(Math.min(a,b),1e-5);if(total>maxSum){const share=inverseLerp(0,dearest*.85,p.max*Math.max(least-chosen.length,1));weight*=share*share;}return weight;
  });
  if(!next)break;chosen.push(next);minSum+=low(next);maxSum+=next.max;
 }while(chosen.length<most&&(chosen.length<least||maxSum<total*SETTLEMENT_LOOT_651.minShare));
 const units=chosen.map(p=>({p,quantity:1})).sort((a,b)=>b.p.value/b.p.mass-a.p.value/a.p.mass);let value=units.reduce((s,u)=>s+u.p.value,0);
 const spread=(goal:number)=>{const each=(goal-value)/units.length;for(const u of units){const n=Math.min(Math.floor(each/u.p.value),u.p.stack-u.quantity);if(n>0){u.quantity+=n;value+=n*u.p.value;}}};
 if(value<total)spread(value+(total-value)*.1);if(value<total)spread(total);
 if(value<total)for(const u of units){const n=Math.min(Math.floor((total-value)/u.p.value),u.p.stack-u.quantity);if(n>0){u.quantity+=n;value+=n*u.p.value;}}
 return units.map(u=>({item:u.p.item,...u.p.quality?{quality:u.p.quality}:{},quantity:u.quantity}));
}
/** ThingSetMaker_RandomGeneralGoods. */
function generalGoods(tech:number,random:BaseRandom651,version:number):LootUnit651[] {
 const G=SETTLEMENT_LOOT_651.goods,out:LootUnit651[]=[],limit=(item:ItemId,n:number)=>Math.min(ITEM_DEFINITIONS[item].stackLimit,n);
 for(let left=random.inclusive(...SETTLEMENT_LOOT_651.count);left>0;left--){
  const type=random.weighted(Object.keys(G) as (keyof typeof G)[],k=>G[k])!;
  if(type==='meals'){const v=random.value(),item:ItemId=tech<=2?'pemmican':v<.5?'simple-meal':v<.75?'fine-meal':'survival-meal',n=limit(item,10);out.push({item,quantity:random.inclusive(Math.floor(n/2),n)});}
  else if(type==='rawFood'){const item=random.element(RAW_FOOD);out.push({item,quantity:random.inclusive(1,limit(item,75))});}
  else if(type==='medicine'){const item:ItemId=tech<=2?'herbal-medicine':random.value()<.75?'medicine':random.element(known(['herbal-medicine','medicine','glitterworld-medicine'],version));out.push({item,quantity:random.inclusive(1,limit(item,20))});}
  else if(type==='drugs'){const item=random.element(known(tech<=2?DRUGS_NEOLITHIC:DRUGS_INDUSTRIAL,version));out.push({item,quantity:random.inclusive(1,limit(item,25))});}
  else{const item:ItemId=tech<=2?'wood':random.element(STONES),n=limit(item,75);out.push({item,quantity:random.inclusive(Math.floor(n/2),n)});}
 }
 return out;
}
/** `count` 3~10, 1 800 of market value, the settlement's technology. */
export function drawSettlementLoot651(tech:number,total:number,random:BaseRandom651,quality:()=>WeaponQuality,version:number):{option:LootOption651;units:LootUnit651[]} {
 const option=random.element(['weapons','apparel','resources','goods'] as const);
 return {option,units:option==='goods'?generalGoods(tech,random,version):lootOfValue651(option==='resources'?resourcePairs(version):gearPairs(option==='weapons'?'weapon':'apparel',tech,random,quality,version),total,random)};
}
/** One forbidden pile on the ground, with the state a unit is born with. */
export function lootPile651(unit:LootUnit651,at:{x:number;z:number},id:number,tick:number,version:number,seed:number):MaterialPile {
 const def=ITEM_DEFINITIONS[unit.item],state=postUnitState636(unit.item,unit.quality,version,seed,id);
 if(state.weapon)state.weapon.forbidden=true;if(state.apparel)state.apparel.forbidden=true;
 return {id,kind:def.kind,item:unit.item,quantity:unit.quantity,owner:{type:'ground',x:at.x,z:at.z},...freshRot(unit.item,tick),...state,...state.weapon||state.apparel?{}:{forbidden:true as const}};
}
