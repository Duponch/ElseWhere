import type {ApparelItem} from './apparel-definitions.ts';
import {APPAREL_TRADE_ITEMS_279,ordinaryApparelBaseValue509} from './apparel-trade-279.ts';
import {WEAPON_QUALITIES} from './equipment-rules.ts';
import {CORE_FLAK_HELMET_PAIRS_503} from './metal-flak-helmet-503.ts';
import {ARMOR_STUFF_DEFINITIONS267,SMITHING_APPAREL_ITEMS267,smithingApparelStuff267,smithingApparelUnits267,smithingApparelWorkCore267} from './smithing-apparel-267.ts';
import {UTILITY_APPAREL_416,UTILITY_ITEMS_416,isPackApparel416,isUtilityApparel416} from './utility-apparel-content-416.ts';
import {roundToInt} from './verse-rand.ts';
import type {ApparelState} from './apparel-rules.ts';
import {apparelMaximum525,validApparelMaximum525} from './apparel-durability-525.ts';

export const APPAREL_MARKET_SCHEMA_509=509;
const f=Math.fround;
type Cost=readonly [units:number,unitValue:number];
function valueFromCost(workCore:number,costs:readonly Cost[]):number {
 let cost=0;
 for(const [units,unitValue] of costs)cost=f(cost+f(units*f(unitValue)));
 return f(cost+f(f(workCore)*f(.0036)));
}
const fixedFlak=valueFromCost(9000,[[30,1.5],[60,1.9],[1,32]]);
const base:Readonly<Record<ApparelItem,number>>=Object.freeze({
 ...Object.fromEntries(APPAREL_TRADE_ITEMS_279.map(item=>[item,ordinaryApparelBaseValue509(item)])),
 ...Object.fromEntries(SMITHING_APPAREL_ITEMS267.map(item=>[item,valueFromCost(smithingApparelWorkCore267(item),[[smithingApparelUnits267(item),ARMOR_STUFF_DEFINITIONS267[smithingApparelStuff267(item)].price]])])),
 ...Object.fromEntries(CORE_FLAK_HELMET_PAIRS_503.map(row=>[row.item,row.rawBaseValue])),
 ...Object.fromEntries(UTILITY_ITEMS_416.map(item=>[item,f(UTILITY_APPAREL_416[item].value)])),
 'flak-vest':fixedFlak,'flak-pants':fixedFlak,
 'flak-jacket':valueFromCost(14000,[[50,1.5],[70,1.9],[1,32]]),
 'shield-belt':valueFromCost(14000,[[2,32],[50,1.9],[20,9]]),
 'marine-armor':valueFromCost(60000,[[4,200],[100,9],[20,6]]),
 'marine-helmet':valueFromCost(21000,[[1,200],[40,9]]),
 'recon-armor':valueFromCost(45000,[[3,200],[80,9],[10,6]]),
 'recon-helmet':valueFromCost(15750,[[1,200],[30,9]]),
 'psychic-foil-helmet':250,
}) as Readonly<Record<ApparelItem,number>>;
export const apparelBaseValue509=(item:unknown):number|undefined=>typeof item==='string'&&Object.hasOwn(base,item)?base[item as ApparelItem]:undefined;

const health=[[0,0],[.5,.1],[.6,.5],[.9,1]].map(([x,y])=>[f(x!),f(y!)] as const);
function healthFactor(fraction:number):number {
 for(let i=1;i<health.length;i++){
  const [hi,value]=health[i]!;
  if(fraction>hi)continue;
  const [lo,prior]=health[i-1]!;
  return f(prior+f(f(value-prior)*f(f(fraction-lo)/f(hi-lo))));
 }
 return 1;
}
const qualityFactor=[.5,.75,1,1.25,1.5,2.5,5] as const;
const maxGain=[Infinity,Infinity,Infinity,500,1000,2000,3000] as const;

/** MarketValueBase's parts precede the MarketValue health curve and rounding. */
export function apparelMarketValue509(item:ApparelItem,state:ApparelState|undefined,baseValue:number):number|undefined {
 if(!state||!validApparelMaximum525(item,state,Number.MAX_SAFE_INTEGER)||!Number.isFinite(state.hitPoints))return undefined;
 const quality=WEAPON_QUALITIES.indexOf(isUtilityApparel416(item)?'normal':state.quality);
 if(quality<0)return undefined;
 let value=f(baseValue+Math.min(f(f(baseValue*qualityFactor[quality]!)-baseValue),maxGain[quality]!));
 if(state.corpseWear284)value=f(value*f(.1));
 if(isPackApparel416(item)){
  const {charges,chemfuel}=UTILITY_APPAREL_416[item];
  if(state.charges416===undefined)return undefined;
  if(state.charges416<charges)value=Math.max(0,f(value-f(chemfuel*f(2.3))));
 }
 const fraction=Math.min(1,Math.max(0,f(state.hitPoints/apparelMaximum525(item,state))));
 value=f(value*healthFactor(fraction));
 return value>200?f(roundToInt(f(value/5))*5):value;
}
