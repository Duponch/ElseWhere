import {campaignAuthority} from './secondary-site-context.ts';
import type {World} from './types.ts';

/* What the notices must remember from one event to the next (schema 659):
 * the ore strikes already announced (MineStrikeManager.strikeRecords, kept
 * fifteen days) and the relatives already presented
 * (Pawn_RelationsTracker.everSeenByPlayer, kept for the related people only).
 * One record for the campaign, absent while empty. */
export interface OreStrike659 {x:number;z:number;def:string;core:number}
export interface Notices659 {strikes?:OreStrike659[];relatives?:number[]}
/** StrikeRecord.Expired: 900 000 ticks. */
export const STRIKE_LIFE_CORE_659=900_000;
const STRIKES_MAX=256,RELATIVES_MAX=1024;

export function rememberStrike659(world:World,strike:OreStrike659):void {
  const root=campaignAuthority(world),live=(root.notices659?.strikes??[]).filter(s=>s.core+STRIKE_LIFE_CORE_659>=strike.core);
  root.notices659={...root.notices659,strikes:[...live.slice(1-STRIKES_MAX),strike]};
}
/** RecentlyStruck: the same ore within twelve cells, whatever the map. */
export function recentlyStruck659(world:World,cell:{x:number;z:number},def:string,core:number):boolean {
  return (campaignAuthority(world).notices659?.strikes??[]).some(s=>s.def===def&&s.core+STRIKE_LIFE_CORE_659>=core&&(s.x-cell.x)**2+(s.z-cell.z)**2<=144);
}
export const relativeSeen659=(world:World,id:number):boolean=>campaignAuthority(world).notices659?.relatives?.includes(id)??false;
export function rememberRelatives659(world:World,ids:readonly number[]):void {
  const root=campaignAuthority(world),known=root.notices659?.relatives??[],fresh=[...new Set(ids)].filter(id=>!known.includes(id));
  if(fresh.length)root.notices659={...root.notices659,relatives:[...known,...fresh].slice(-RELATIVES_MAX)};
}

const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const whole=(v:unknown,min=0):boolean=>Number.isSafeInteger(v)&&Number(v)>=min;
const list=(v:unknown,max:number):v is unknown[]=>Array.isArray(v)&&v.length>0&&v.length<=max&&Reflect.ownKeys(v).length===v.length+1;
export function validNotices659(input:Record<string,unknown>,version:number):boolean {
  const descriptor=Object.getOwnPropertyDescriptor(input,'notices659'),value=descriptor&&'value'in descriptor?descriptor.value:input.notices659;
  if(value===undefined)return !descriptor||!('value'in descriptor);
  if(version<659||!plain(value))return false;
  const keys=Object.keys(value);
  return keys.length>0&&keys.every(k=>k==='strikes'||k==='relatives')
    &&(!('strikes'in value)||list(value.strikes,STRIKES_MAX)&&value.strikes.every(s=>plain(s)&&Object.keys(s).sort().join()==='core,def,x,z'&&whole(s.x)&&whole(s.z)&&whole(s.core)&&typeof s.def==='string'&&/^[a-z-]{1,40}$/.test(s.def)))
    &&(!('relatives'in value)||list(value.relatives,RELATIVES_MAX)&&value.relatives.every(id=>whole(id,1))&&new Set(value.relatives).size===value.relatives.length);
}
