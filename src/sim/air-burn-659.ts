import {actors352} from './letter-producers-352.ts';
import {isColonist} from './affiliation.ts';
import {burnPawn} from './fire-damage.ts';
import {HEAT_EXCESS_POINTS} from './heat-severity.ts';
import {sendMessage659} from './messages-659.ts';
import {notices659} from './notices-659.ts';
import {VerseRand,hashCombineInt,stableStringHash} from './verse-rand.ts';
import type {Pawn,World} from './types.ts';

/* HediffGiver_Heat (schema 659): air 150 degrees above what a person bears
 * burns the skin, every 420 ticks. The animals have it since schema 537. */

/** BurnCheckInterval: one of seven health intervals of sixty ticks. */
export const AIR_BURN_MARGIN_659=150,AIR_BURN_EVERY_659=7,AIR_BURN_LEAST_659=3;
/** MessagesRepeatAvoider: once a minute, read as sixty seconds at speed one. */
const REPEAT_TICKS=360;

export function airBurnDamage659(excess:number,random:()=>number):number {
  const points=HEAT_EXCESS_POINTS;let adjusted=points.at(-1)![1] as number;
  for(let i=1;i<points.length;i++){
    const [x1,y1]=points[i-1]!,[x2,y2]=points[i]!;
    if(excess<=x2){adjusted=y1+(y2-y1)*(excess-x1)/(x2-x1);break;}
  }
  const amount=adjusted*.06;
  return Math.max(AIR_BURN_LEAST_659,Math.floor(amount)+Number(random()<amount%1));
}

/** Called on the health interval of the person (one tick in six). */
export function airBurn659(world:World,p:Pawn,air:number,comfortable:number):void {
  if(air<=comfortable+AIR_BURN_MARGIN_659||!notices659(world)||p.health?.death||p.state==='dead')return;
  if((Math.floor(world.tick/6)+p.id)%AIR_BURN_EVERY_659!==0)return;
  const stream=new VerseRand(hashCombineInt(hashCombineInt(world.seed,world.tick),stableStringHash(`AirBurn${p.id}`)));
  burnPawn(world,p,airBurnDamage659(air-comfortable-AIR_BURN_MARGIN_659,()=>stream.value));
  if(!isColonist(p)||world.events.some(e=>e.tick>world.tick-REPEAT_TICKS&&e.core659?.def==='ThreatSmall'&&e.message.endsWith(BURNED)))return;
  sendMessage659(world,'ThreatSmall',`${p.name}${BURNED}`,actors352([p.id])[0]);
}
const BURNED=' est brûlé par l’air surchauffé.';
