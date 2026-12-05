import {raidArrivalWeights333,type RaidArrivalMode333} from './raid-arrival-333.ts';
import {raidFactionCandidates331,type RaidFactionChoice331,type RaidFamily331} from './raid-factions-331.ts';
import {tryRandomElementByWeight,VerseRand} from './verse-rand.ts';
import type {World} from './types.ts';

export const RAID_INTRO_TACTICS_SCHEMA_546=546;
const points=40;
const f=Math.fround;

/** ResolveRaidFaction draws from a materialized list. The one-faction case
 * does not consume a draw. Strategy and mode use an enumerable instead. */
export function drawIntroFaction546(world:World,draw:()=>number):RaidFactionChoice331|undefined {
 const first=raidFactionCandidates331(world,points,false);
 const choices=first.length?first:raidFactionCandidates331(world,points,true);
 const result=tryRandomElementByWeight({get value(){return f(draw());},rangeFloat:(min,max)=>f(min+f(f(max-min)*f(draw())))},choices,choice=>choice.weight);
 return result.found?result.value:undefined;
}

function weightedEnumerable<T>(rows:readonly T[],weight:(item:T)=>number,draw:()=>number):T|undefined {
 let total=0,picked:T|undefined;
 for(const row of rows){
  const value=f(weight(row)),next=f(total+value);
  if(total>0?f(f(draw())*next)>=total:value>0)picked=row;
  total=next;
 }
 return picked;
}

const strategies=[{mode:'immediate',weight:1},{mode:'smart',weight:f(f(points/1000)*.5)},{mode:'staged',weight:1}] as const;
export function drawIntroStrategy546(draw:()=>number):typeof strategies[number]['mode'] {
 return weightedEnumerable(strategies,row=>row.weight,draw)!.mode;
}
export function drawIntroArrival546(family:RaidFamily331,staged:boolean,draw:()=>number):RaidArrivalMode333 {
 return weightedEnumerable(raidArrivalWeights333(points,family,staged),row=>row.weight,draw)?.mode??'edge-walk-in';
}

/** MakeLords consumes one Int for the entire incident. The staging graph
 * uses an isolated seed and the integer range excludes 15,000. */
export function introStageDelay546(seed:number):number {
 return new VerseRand(seed).range(5000,15000);
}
