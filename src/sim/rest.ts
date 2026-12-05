import {clinicalRestFall} from './human-need-rates.ts';
import {isDoubleBedKind,isGroundSleepingSpotKind} from './bed-kinds.ts';
import {humanRestGain} from './human-need-rates.ts';
import {isSchema285OrLater} from './schema-compatibility-257.ts';
import {groupHumanPendingPassenger259} from './group-human-admission-257.ts';
import { isBedKind } from './bed-kinds.ts';
import { bedSlotCell,pawnBedSlot } from './bed-slots.ts';
import { fallingAsleepBlocked } from './disturbance-state.ts';
import { carrierOf } from './rescue-state.ts';
import { TICKS_PER_DAY, type Pawn, type World } from './types.ts';
import { BUILDING_MATERIALS } from './building-materials.ts';
import { bedRestEffectiveness } from './furniture-stats.ts';
import { releaseIdleWander300 } from './idle-wander-300.ts';

import { BED_REST_PER_TICK,GROUND_REST_PER_TICK,depletedHumanRest } from './human-need-rates.ts';
import { parasiteRestFactor306 } from './parasites-306.ts';
import {awakeLayDown541} from './lay-down-541.ts';
export { REST_PER_TICK,LEGACY_REST_PER_TICK,BED_REST_PER_TICK,GROUND_REST_PER_TICK,restFallFactor } from './human-need-rates.ts';
const COLLAPSE_INTERVAL = TICKS_PER_DAY / 400;
export const SIMPLE_BED_QUALITY_REST_SCHEMA_526=526;


/** Reference MTB is in game days; our tick/day is one tenth of RimWorld's. */
export function collapseProbability(zeroTicks: number): number {
  if (zeroTicks <= 100) return 0;
  const days = zeroTicks < 1500 ? 0.25 : zeroTicks < 3000 ? 0.125 : zeroTicks < 4500 ? 1 / 12 : 0.0625;
  return COLLAPSE_INTERVAL / (days * TICKS_PER_DAY);
}

export function updateRest(world: World, pawn: Pawn,elapsedLocal=1): void {
  if(pawn.state==='dead')return;
  if(!elapsedLocal&&!pawn.medicalSleep&&pawn.state!=='downed'&&pawn.state!=='resting')return;
  if(carrierOf(world,pawn.id)){
    delete pawn.medicalSleep;
    if(elapsedLocal)pawn.rest=depletedHumanRest(pawn.rest,world.restRules==='legacy',clinicalRestFall(pawn.health,world.schemaVersion),elapsedLocal);
    return;
  }
  const coupleAwake285=isSchema285OrLater(world.schemaVersion)&&pawn.coupleTask285!==undefined;
  if(coupleAwake285)delete pawn.medicalSleep;
  if(!coupleAwake285&&(pawn.state==='downed'||pawn.state==='resting'&&!awakeLayDown541(pawn,world.schemaVersion))) {
    pawn.restZeroTicks=0;pawn.collapsePending=false;
    if(pawn.moveCooldown>0){delete pawn.medicalSleep;return;}
    if(pawn.medicalSleep&&pawn.rest>=100)delete pawn.medicalSleep;
    else if(!pawn.medicalSleep&&pawn.rest<75&&pawn.hunger>0&&!fallingAsleepBlocked(world,pawn)&&!groupHumanPendingPassenger259(world,pawn.id))pawn.medicalSleep=true;
    if(!elapsedLocal)return;
    const need=pawn.need,bed=pawn.moveCooldown===0&&need?.kind==='sleep'&&need.phase==='sleep'&&need.bedId!==null?world.structures.find(s=>{
      if(s.id!==need.bedId||!isBedKind(s.kind))return false;
      if(isDoubleBedKind(s.kind)){
        const slot=pawnBedSlot(pawn,s),cell=slot===undefined?undefined:bedSlotCell(s,slot);
        return !!cell&&!s.medical&&!s.prisoner&&(pawn.motion?.end??0)<=world.tick&&cell.x===pawn.x&&cell.z===pawn.z&&need.target.x===cell.x&&need.target.z===cell.z;
      }
      if(s.kind==='sleeping-spot')return (pawn.motion?.end??0)<=world.tick&&s.x===pawn.x&&s.z===pawn.z&&need.target.x===s.x&&need.target.z===s.z;
      return s.kind!=='hospital-bed'||s.x===pawn.x&&s.z===pawn.z&&need.target.x===s.x&&need.target.z===s.z;
    }):undefined;
    if(pawn.medicalSleep)pawn.rest=Math.min(100,pawn.rest+(bed&&!isGroundSleepingSpotKind(bed.kind)?BED_REST_PER_TICK*(world.schemaVersion>=SIMPLE_BED_QUALITY_REST_SCHEMA_526||bed.ancientBed409||bed.kind==='bedroll'||bed.kind==='hospital-bed'||isDoubleBedKind(bed.kind)?bedRestEffectiveness(bed):(bed.material?BUILDING_MATERIALS[bed.material].restFactor:1)):GROUND_REST_PER_TICK)*humanRestGain(pawn,world.schemaVersion)*elapsedLocal);
    else pawn.rest=depletedHumanRest(pawn.rest,world.restRules==='legacy',clinicalRestFall(pawn.health,world.schemaVersion),elapsedLocal);
    return;
  }
  if(!elapsedLocal)return;
  if (coupleAwake285||pawn.state !== 'sleeping') pawn.rest = depletedHumanRest(pawn.rest,world.restRules==='legacy',clinicalRestFall(pawn.health,world.schemaVersion),elapsedLocal);
  if (world.restRules === 'legacy') { pawn.restZeroTicks = 0; pawn.collapsePending = false; return; }
  pawn.restZeroTicks = pawn.rest < 0.01 && pawn.state !== 'sleeping' ? Math.min(4500, pawn.restZeroTicks + elapsedLocal) : 0;
  if (pawn.rest >= 0.01 || pawn.hunger <= 0 || pawn.need?.kind === 'sleep') { pawn.collapsePending = false; return; }
  if (pawn.collapsePending || elapsedLocal===1&&(world.tick + pawn.id) % COLLAPSE_INTERVAL !== 0) return;
  const probability = collapseProbability(pawn.restZeroTicks);
  if (!probability) return;
  // Same serialized PRNG as harvest; only eligible checks consume a draw.
  let rng = world.rng; rng ^= rng << 13; rng ^= rng >>> 17; rng ^= rng << 5;
  world.rng = rng >>> 0;
  pawn.collapsePending = world.rng / 0x100000000 < probability;
  // Keep the committed edge and release the remaining wander route.
  if(pawn.collapsePending)releaseIdleWander300(pawn);
}
