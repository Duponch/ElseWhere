import {groupHashOffset256} from './group-core-cadence-256.ts';

/** A memory's serialized Core age is not elapsed wall time. Each Need_Mood
 * interval adds 150 Core ticks. Anchor that age to the next committed local
 * macro containing the original pawn's interval, without counting a new
 * interval at load. There is no per-tick write for these records. */
export interface SocialCoreStamp383 {
 ageCore:number; anchor:number; phaseCore:number; next:number; moodPowerFactor:number;
}
export interface SocialStamped383 {core383?:SocialCoreStamp383;suspendedTicks?:number}
export interface SourceMemoryOrdinal383 {sourceMemoryOrdinal383?:number}
const integer=(n:unknown,lo:number,hi=Number.MAX_SAFE_INTEGER):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=lo&&n<=hi;

export function nextMemoryInterval383(id:number,tick:number,phase=0):number {
 const start=tick*10+phase,signed=(((start|0)+groupHashOffset256(id))|0),rem=signed%150;
 let delta=rem===0?150:rem<0?-rem:150-rem;
 // Signed Int32 hashing, including a wrap before the next multiple.
 if(signed>2147483647-delta)delta=2147483647-signed+1+(-(-2147483648%150));
 return Math.ceil((start+delta)/10);
}
export function socialStamp383(id:number,tick:number,ageCore:number,power:number,phase=0):SocialCoreStamp383 {
 return {ageCore,anchor:tick,phaseCore:phase,next:nextMemoryInterval383(id,tick,phase),moodPowerFactor:Math.fround(power)};
}
export function socialAgeCore383(stamp:SocialCoreStamp383,tick:number):number {
 return stamp.ageCore+(tick<stamp.next?0:(1+Math.floor((tick-stamp.next)/15))*150);
}
export function rebaseSocialStamp383(stamp:SocialCoreStamp383,id:number,tick:number,ageCore:number):SocialCoreStamp383 {
 return socialStamp383(id,tick,ageCore,stamp.moodPowerFactor);
}
/** The first observing macro on which age is strictly over the duration.
 * Core retains duration-exact occurrences (including its zero opinion then). */
export const socialCoreExpiry383=(stamp:SocialCoreStamp383,durationCore:number):number=>stamp.ageCore>durationCore?stamp.anchor:stamp.next+Math.floor((durationCore-stamp.ageCore)/150)*15;
export function validSocialStamp383(value:unknown,version:number,clock:number,ownerId:number):value is SocialCoreStamp383 {
 if(version<383||!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype)return false;
 const s=value as Record<string,unknown>;
 const keys=Reflect.ownKeys(s);return keys.length===5&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(s,k);return typeof k==='string'&&['ageCore','anchor','phaseCore','next','moodPowerFactor'].includes(k)&&d?.enumerable===true&&Object.hasOwn(d,'value');})&&integer(s.ageCore,0,2147483647)&&integer(s.anchor,0,clock)&&integer(s.phaseCore,0,9)&&s.next===nextMemoryInterval383(ownerId,s.anchor,s.phaseCore)&&typeof s.moodPowerFactor==='number'&&Number.isFinite(s.moodPowerFactor)&&s.moodPowerFactor>=0&&Math.fround(s.moodPowerFactor)===s.moodPowerFactor;
}
export function validSourceMemoryOrdinal383(memory:object,version:number):boolean {
 const d=Object.getOwnPropertyDescriptor(memory,'sourceMemoryOrdinal383');
 return d?version>=383&&d.enumerable===true&&Object.hasOwn(d,'value')&&integer(d.value,0):!('sourceMemoryOrdinal383'in memory);
}
