import {notices659} from './notices-659.ts';
import {resolveHumanTendBatch} from './care-resolution.ts';
import {medicalTendSpeed,treatmentBatch,treatmentTargets} from './care-rules.ts';
import {infectionRoomFactor} from './infection-room.ts';
import {healthRandom,reconcilePawnHealth} from './health.ts';
import {incrementRecord652} from './pawn-records-652.ts';
import {pawnBody} from './health-rules.ts';
import {hostileTo} from './affiliation.ts';
import type {Pawn,World} from './types.ts';

/* ThinkNode_ConditionalNPCCanSelfTendNow and JobGiver_SelfTend (schema 659):
 * a visitor or a trader who is wounded, and left in peace, looks after one
 * wound at a time, without medicine. */

/** 600 Core ticks at speed one; five seconds of peace before and between. */
export const SELF_TEND_CORE_659=600,SELF_TEND_PAUSE_659=30;
/** Five regions around the person: no active threat within some 48 cells. */
const THREAT_CELLS=48;
export interface SelfTend659 {progress:number;duration:number;restUntil?:number}

function threatened(world:World,p:Pawn):boolean {
  const near=(o:{x:number;z:number}):boolean=>(o.x-p.x)**2+(o.z-p.z)**2<=THREAT_CELLS**2;
  return world.pawns.some(o=>o!==p&&o.state!=='dead'&&o.state!=='downed'&&!o.prisoner&&!!o.raid&&near(o)&&hostileTo(p,o,world))
    ||!!world.mechanoids?.some(m=>m.state!=='dead'&&m.state!=='downed'&&near(m))
    ||!!world.wildlife?.animals.some(a=>!!a.manhunter&&a.state!=='dead'&&a.state!=='downed'&&near(a));
}
/** `true` while the person tends a wound of their own. */
export function processSelfTend659(world:World,p:Pawn):boolean {
  if(!notices659(world)||!p.health){delete p.selfTend659;return false;}
  const task=p.selfTend659;
  if(task?.restUntil!==undefined){if(world.tick<task.restUntil)return false;delete p.selfTend659;}
  const targets=treatmentTargets(p),harmed=p.health.injuries.some(i=>world.tick-i.bornAt<SELF_TEND_PAUSE_659);
  if(!targets.length||p.mental?.crisis||p.need||p.rescue||p.tactics||p.melee?.order||pawnBody(p).capacities.manipulation<=0){delete p.selfTend659;return false;}
  if(!p.selfTend659){
    if((world.tick+p.id)%6!==0||harmed||threatened(world,p))return false;
    p.selfTend659={progress:0,duration:Math.max(1,Math.floor(SELF_TEND_CORE_659/medicalTendSpeed(p)))};
  }
  const tend=p.selfTend659;p.path=[];p.state='idle';tend.progress+=10;
  if(tend.progress<tend.duration)return true;
  const batch=treatmentBatch(targets,false);
  resolveHumanTendBatch(p,p,batch,{random:()=>healthRandom(world),awardJobXp:true,bedOffset:0,infectionRoomFactor:()=>infectionRoomFactor(world,p),schemaVersion:world.schemaVersion});
  incrementRecord652(world,p,'TimesTendedOther');incrementRecord652(world,p,'TimesTendedTo');
  p.selfTend659={progress:0,duration:0,restUntil:world.tick+SELF_TEND_PAUSE_659};
  reconcilePawnHealth(world,p);return true;
}
export function validSelfTend659(value:unknown,version:number,tick:number):boolean {
  if(value===undefined)return true;
  if(version<659||!value||typeof value!=='object'||Array.isArray(value))return false;
  const v=value as Record<string,unknown>,whole=(n:unknown):n is number=>Number.isSafeInteger(n)&&Number(n)>=0;
  if(Object.keys(v).some(k=>!['progress','duration','restUntil'].includes(k))||!whole(v.progress)||!whole(v.duration))return false;
  return v.restUntil===undefined?v.duration>0&&v.progress<v.duration
    :v.progress===0&&v.duration===0&&whole(v.restUntil)&&v.restUntil<=tick+SELF_TEND_PAUSE_659;
}
