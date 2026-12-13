import {gestationTicks} from './animal-life.ts';
import {gestationProgress399} from './animal-gestation-399.ts';
import {SCHEMA_593} from './schema-593.ts';
import {tamenessPeriod593} from './legacy-pets-593.ts';

type Row=Record<string,unknown>;
const own=(v:unknown):v is Row=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const clock=(v:unknown):v is number=>Number.isSafeInteger(v)&&(v as number)>=0;

/** Migration 592 -> 593, for the red fox and the snow hare only, wherever the
 * animal is held (map, caravan, casket, world). Their Tameness starts to fade
 * now: an owned one whose old unused deadline has passed counts a whole period
 * from its own clock instead of losing the steps of all that time at once. The
 * gestation of a fox keeps its fraction over the longer Core duration. No
 * tameness, training, taming order or young is added or removed. */
export function startLegacyPetTameness593(input:unknown):void {
  const stack:[unknown,number][]=[[input,0]];
  while(stack.length){
    const [node,around]=stack.pop()!;
    if(Array.isArray(node)){for(const v of node)if(v!==null&&typeof v==='object')stack.push([v,around]);continue;}
    const row=node as Row;
    const now=clock(row.shipCryptosleepHeldAt277)?row.shipCryptosleepHeldAt277:clock(row.heldAt)?row.heldAt:clock(row.clockCore)?Math.floor(row.clockCore/10):clock(row.tick)?row.tick:around;
    for(const key in row){const v=row[key];if(v!==null&&typeof v==='object')stack.push([v,now]);}
    if(row.species!=='red-fox'&&row.species!=='snow-hare')continue;
    const domestic=row.domestic,pregnancy=row.pregnancy;
    if(own(domestic)&&!row.training&&clock(domestic.nextDecay)&&domestic.nextDecay<=now)
      domestic.nextDecay=now+tamenessPeriod593(row.species,SCHEMA_593);
    if(row.species==='red-fox'&&own(pregnancy)&&clock(pregnancy.progress)){
      const before=gestationTicks('red-fox',SCHEMA_593-1),after=gestationTicks('red-fox',SCHEMA_593);
      pregnancy.progress=typeof pregnancy.coreProgress399==='number'?gestationProgress399(pregnancy.coreProgress399,after)
        :Math.min(after,Math.floor(pregnancy.progress/before*after));
    }
  }
}
