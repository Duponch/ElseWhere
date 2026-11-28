import {groupPawnInterval256} from './group-core-cadence-256.ts';
import {medicalCivilTick271} from './suspended-human-clock-271.ts';
import type {MedicalRecord,MedicalRandom} from './injury-types.ts';
import type {MoodThought} from './mood.ts';
import type {Pawn} from './types.ts';

/** Independent, genuine Core hediffs already present on a human at load.
 * Ingestion, DrugPolicy and addiction are separate owners; merely holding
 * this state never produces a dose or a fictional last-take receipt. */
export interface AmbrosiaHediff382 {bornAtCore:number;ageCore:number;severity:number}
/** Core DrugTakeRecord remains present even after the effects have elapsed. */
export interface AmbrosiaTake383 {lastTakenCore:number;timesTaken:number;day:number}
export interface AmbrosiaClinical382 {high?:AmbrosiaHediff382;tolerance?:AmbrosiaHediff382;addiction?:AmbrosiaHediff382&{need:number};take383?:AmbrosiaTake383}
const f=Math.fround;
const changes=Object.freeze({high:f(f(-.75)*f(200/60000)),tolerance:f(f(-.020)*f(200/60000)),addiction:f(f(-.1)*f(200/60000))});
const keys=['high','tolerance','addiction'] as const;
export const AMBROSIA_INGEST_TICKS_383=8;
const factor=(tolerance:number)=>f(1-.75*tolerance);
const addictionMultiplier=(t:number)=>f(t<=.5?1+t*8:t<=f(.8)?5+(t-.5)/(f(.8)-.5)*10:15);
const int=(v:unknown,lo:number,hi:number)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=lo&&v<=hi;
function plain(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&Reflect.ownKeys(v).every(k=>typeof k==='string'&&Object.getOwnPropertyDescriptor(v,k)?.enumerable===true&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value'));}
export function validAmbrosiaClinical382(record:unknown,version:number,human:boolean):boolean {
 if(!record||typeof record!=='object')return false;
 const d=Object.getOwnPropertyDescriptor(record,'ambrosia382');if(!d)return !('ambrosia382'in record);
 if(version<382||!human||!d.enumerable||!Object.hasOwn(d,'value')||!plain(d.value))return false;
 const state=d.value,fields=Object.keys(state);if(!fields.length||fields.some(k=>!(k==='high'||k==='tolerance'||version>=383&&(k==='addiction'||k==='take383'))))return false;
 const now=medicalCivilTick271(record as MedicalRecord)*10+9;
 return fields.every(k=>{const h=state[k];if(!plain(h))return false;
  if(k==='take383')return Object.keys(h).length===3&&int(h.lastTakenCore,0,now)&&int(h.timesTaken,0,60000)&&int(h.day,0,Math.floor(now/60000));
  return Object.keys(h).length===(k==='addiction'?4:3)&&int(h.bornAtCore,0,now)&&int(h.ageCore,0,now-Number(h.bornAtCore)+9)&&typeof h.severity==='number'&&h.severity>0&&h.severity<=1&&f(h.severity)===h.severity&&(k!=='addiction'||typeof h.need==='number'&&h.need>=0&&h.need<=1&&f(h.need)===h.need);
 });
}
/** Called on one actual unsuspended clinical Core tick only. No allocations,
 * global random draws or work on humans without either hediff. */
export function advanceAmbrosiaClinical382(record:MedicalRecord,actorId:number,civilCore:number,needFrozen=false):void {
 const state=record.ambrosia382;if(!state||record.death)return;
 const due=groupPawnInterval256(actorId,civilCore,200,1);
 for(const key of keys){const h=state[key];if(!h)continue;h.ageCore++;
  if(due){const severity=f(h.severity+changes[key]);if(severity<=0)delete state[key];else h.severity=severity;}
 }
 if(state.addiction&&!needFrozen&&groupPawnInterval256(actorId,civilCore,150,1))state.addiction.need=Math.max(0,f(state.addiction.need-f(f(.5/60000)*150)));
 if(!state.high&&!state.tolerance&&!state.addiction&&!state.take383)delete record.ambrosia382;
}
export const activeAmbrosiaHediffs383=(record:MedicalRecord):boolean=>!!(record.ambrosia382?.high||record.ambrosia382?.tolerance||record.ambrosia382?.addiction);
/** No dose can be created by a policy preview. The caller removes exactly one
 * real fruit before entering this producer, at the actual medical frontier.
 * Float32 fields follow the Core stage data; ElseWhere's shared health random
 * stream supplies the acquisition draw, not an invented retroactive trial. */
export function ingestAmbrosiaDose383(record:MedicalRecord,bodySize:number,civilCore:number,draw:MedicalRandom):boolean {
 if(record.body!==undefined||record.death||!Number.isFinite(bodySize)||bodySize<=0||!int(civilCore,0,medicalCivilTick271(record)*10+9)||civilCore<(medicalCivilTick271(record)-1)*10)throw Error('Ambrosia requires its actual living human clinical owner');
 const state=record.ambrosia382??={},tolerance=state.tolerance?.severity??0,effect=factor(tolerance),hadAddiction=!!state.addiction;
 if(state.addiction)state.addiction.severity=Math.min(1,f(state.addiction.severity+f(.1)));
 else if(draw()<f(f(.01)*addictionMultiplier(tolerance))&&tolerance>=f(.15))state.addiction={bornAtCore:civilCore,ageCore:0,severity:f(.5),need:f(.8+draw()*.2)};
 if(state.addiction)state.addiction.need=Math.min(1,f(state.addiction.need+f(f(.9)*effect/bodySize)));
 const high=f(f(.5)*effect),gain=f(f(.032)*effect/bodySize);
 if(state.high)state.high.severity=Math.min(1,f(state.high.severity+high));else state.high={bornAtCore:civilCore,ageCore:0,severity:high};
 if(state.tolerance)state.tolerance.severity=Math.min(1,f(tolerance+gain));else state.tolerance={bornAtCore:civilCore,ageCore:0,severity:gain};
 const day=Math.floor(civilCore/60000),prior=state.take383;
 state.take383={lastTakenCore:civilCore,timesTaken:prior?.day===day?prior.timesTaken+1:1,day};
 return !hadAddiction&&!!state.addiction;
}
export const ambrosiaWithdrawal383=(pawn:Pawn):boolean=>!!pawn.health?.ambrosia382?.addiction&&pawn.health.ambrosia382.addiction.need<=f(.01);
const highThought: MoodThought=Object.freeze({id:'ambrosia-high',label:'Douceur d’ambroisie',kind:'situation',offset:5,description:'L’effet relaxant est présent tant que l’affection AmbrosiaHigh est active.'});
export const ambrosiaThought382=(pawn:Pawn):MoodThought|undefined=>pawn.health?.ambrosia382?.high?highThought:undefined;
const withdrawalThought:MoodThought=Object.freeze({id:'ambrosia-withdrawal',label:'Sevrage de l’ambroisie',kind:'situation',offset:-10,description:'Le besoin chimique est insatisfait ; la dépendance se résorbe avec l’abstinence.'});
export const ambrosiaWithdrawalThought383=(pawn:Pawn):MoodThought|undefined=>ambrosiaWithdrawal383(pawn)?withdrawalThought:undefined;
