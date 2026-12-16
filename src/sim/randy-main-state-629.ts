import {isRandy629} from './game-profile.ts';
import type {World} from './types.ts';

/** Schema 629: the persisted shape of Randy Random's RandomMain comp and its
 * save validator, kept clear of the incident resolvers so the world types and
 * the serializer can read it. */
export const RANDY_SCHEMA_629=629;
export const isRandyMain629=(version:unknown):boolean=>typeof version==='number'&&Number.isSafeInteger(version)&&version>=RANDY_SCHEMA_629;
/** One Core storyteller interval (1000 Core ticks) is 100 Elsewhere ticks. */
export const RANDY_CHECK_INTERVAL=100;
/** Core skips a comp while DaysPassedSinceSettleFloat <= minDaysPassed (1): the first interval is day 1 plus one interval (6000 ticks a day). */
export const RANDY_FIRST_CHECK=6000+RANDY_CHECK_INTERVAL;
/** The incident categories of Randy's categoryWeights, in the order of Storytellers.xml. */
export const RANDY_CATEGORIES=Object.freeze([
  {id:'misc',weight:3.5},
  {id:'threat-big',weight:1.4},
  {id:'orbital-visitor',weight:1.1},
  {id:'faction-arrival',weight:2.4},
  {id:'threat-small',weight:.6},
  {id:'ship-chunk-drop',weight:.22},
] as const);
export type RandyCategory629=typeof RANDY_CATEGORIES[number]['id'];
export interface RandyMain629 {
  revision:1;
  /** The tick the comp began to run (prospectively: loading never invents a past draw). */
  adoptedAt:number;
  /** Private xorshift32 stream of every draw of the comp. */
  rng:number;
  /** The next storyteller interval to read, a multiple of 100 after the first check. */
  nextCheck:number;
  /** Intervals read since adoption (the MTB roll of each). */
  checks:number;
  /** Intervals whose MTB roll came true (an incident was due, whether or not a category could fire it). */
  rolls:number;
  /** Incidents fired per category, in RANDY_CATEGORIES order. */
  fired:number[];
  /** StoryState.LastThreatBigTick in Elsewhere ticks; -1 until a big threat fires. */
  lastThreatBigTick:number;
  /** StoryState.lastFireTicks of AnimalInsanitySingle (its 2-day refire delay); -1 when never. */
  lastSmallTick:number;
}

const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const int=(v:unknown,min:number,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
function closed(v:unknown,keys:readonly string[]):v is Record<string,unknown> {
  return plain(v)&&Reflect.ownKeys(v).every(k=>typeof k==='string'&&keys.includes(k)&&Object.getOwnPropertyDescriptor(v,k)?.enumerable===true&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value'))&&keys.every(k=>Object.hasOwn(v,k));
}
function dense(v:unknown):v is unknown[] {
  if(!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||Reflect.ownKeys(v).length!==v.length+1)return false;
  for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d?.enumerable||!Object.hasOwn(d,'value'))return false;}
  return true;
}
/** Absent before its schema and outside a Randy game; then the stream, the
 * calendar bounded by the ticks played and every count bounded by the
 * intervals read. */
export function validRandyMain629(input:unknown,version:number,w:Pick<World,'tick'|'gameProfile'>):boolean {
  if(!plain(input))return false;
  if(!Object.hasOwn(input,'randyMain629'))return !('randyMain629' in input);
  const field=Object.getOwnPropertyDescriptor(input,'randyMain629');
  if(!isRandyMain629(version)||!isRandy629(w)||!field?.enumerable||!Object.hasOwn(field,'value')||!closed(field.value,['revision','adoptedAt','rng','nextCheck','checks','rolls','fired','lastThreatBigTick','lastSmallTick']))return false;
  const s=field.value;
  if(s.revision!==1||!int(s.adoptedAt,0,w.tick)||!int(s.rng,1,0xffffffff)||!int(s.nextCheck,RANDY_FIRST_CHECK,Math.max(RANDY_FIRST_CHECK,w.tick+RANDY_CHECK_INTERVAL))||s.nextCheck%RANDY_CHECK_INTERVAL!==0)return false;
  const first=Math.max(RANDY_FIRST_CHECK,(Math.floor(s.adoptedAt/RANDY_CHECK_INTERVAL)+1)*RANDY_CHECK_INTERVAL);
  if(!int(s.checks,0,Math.max(0,Math.floor((w.tick-first)/RANDY_CHECK_INTERVAL)+1))||!dense(s.fired)||s.fired.length!==RANDY_CATEGORIES.length)return false;
  let total=0;
  for(const count of s.fired){if(!int(count,0))return false;total+=count;}
  if(!int(s.rolls,total,s.checks))return false;
  return int(s.lastThreatBigTick,-1,w.tick)&&int(s.lastSmallTick,-1,w.tick);
}
