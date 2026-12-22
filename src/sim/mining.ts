import {struckOre659,minedValuable659} from './notices-659.ts';
import {playerHomeMap648} from './roaming-648.ts';
import {incrementRecord652} from './pawn-records-652.ts';
import {expandMinedVein437} from './mine-vein-437.ts';
import {markTerrainCellChanged} from './terrain-mutation-journal.ts';
import {effectiveMineableYield347} from './game-profile.ts';
import {collapsedRockAt256,excavatedCollapsedRock256} from './collapsed-rocks-256.ts';
import {prepareRemovedFogMineable256,commitRemovedFogBlocker256} from './exploration-runtime-256.ts';
import { ITEM_DEFINITIONS } from './items.ts';
import { ORE_DEFINITIONS, minedFloor } from './ore.ts';
import { CORE_MINING_YIELD_SCHEMA_532, miningPickDamage, pickDuration, CHUNK_CHANCE, rockMaxHP, chunkItem } from './mining-rules.ts';
import { addMaterial } from './materials.ts';
import { groundCapacity } from './ground-placement.ts';
import type { Job, Pawn, World } from './types.ts';
import { advanceWork, setWorkUnits, WORK_FRACTIONS } from './work-progress.ts';
import { invalidateAnimalPens } from './animal-pens.ts';
import { learnMining, miningWorkSpeed, miningYield } from './mining-skills.ts';
import type { BodyAssessment } from './body-capacities.ts';
import { medicallyStopped } from './health-rules.ts';
import { revertEnclosedSmoothedWalls367 } from './smooth-wall-367.ts';

function nextMiningDraw(rng:number):number {
  rng^=rng<<13;
  rng^=rng>>>17;
  rng^=rng<<5;
  return rng>>>0;
}

/** Returns true after excavation. Rock damage belongs to the tile, pick cadence
 * to the reserved job. Preview the RNG/drop before committing the final hit. */
export function advanceMining(world:World,pawn:Pawn,job:Job,lightFactor:()=>number=()=>1,body?:BodyAssessment):boolean {
  const i=job.z*world.width+job.x,tile=world.tiles[i]!;
  if(tile.terrain!=='rock'||medicallyStopped(pawn)||pawn.motion&&pawn.motion.end>world.tick||Math.max(Math.abs(pawn.x-job.x),Math.abs(pawn.z-job.z))!==1)return false;
  if(miningWorkSpeed(pawn,body)<=0)return false;
  pawn.path=[];pawn.state='working';
  // Core captures the first stroke before Learn. Later strokes capture the
  // current level only after the real tick's learning and successful contact.
  const strokeDuration=()=>pickDuration(miningWorkSpeed(pawn,body,lightFactor()));
  job.pickTicks??=strokeDuration();
  learnMining(pawn);
  advanceWork(job,1);
  const elapsed=job.progress*WORK_FRACTIONS+(job.workRemainder??0),duration=job.pickTicks*WORK_FRACTIONS/10;
  if(elapsed<duration)return false;
  // Carry the sub-tick overshoot instead of rounding every stroke to 10 Hz.
  setWorkUnits(job,elapsed-duration);
  // The successful final hit removes this job: do not rebuild illumination just
  // to capture a stroke that will never happen, after another miner opened rock.
  const nextStroke=()=>{job.pickTicks=strokeDuration();return false;};
  const minedOre=tile.ore;
  if(!strikeMineable(world,pawn,job,body,job.id))return nextStroke();
  incrementRecord652(world,pawn,'CellsMined');
  // Mineable.DestroyMined: MineStrikeManager.CheckStruckOre, then the yield's tales.
  struckOre659(world,pawn,job,minedOre);if(minedOre)minedValuable659(world,pawn,minedOre,playerHomeMap648(world));
  return true;
}

/** A physical mining stroke shared by designated work and an escaping visitor. */
export function strikeMineable(world:World,pawn:Pawn|undefined,cell:import('./types.ts').Cell,body?:BodyAssessment,jobId?:number,impact?:number):boolean {
  const i=cell.z*world.width+cell.x,tile=world.tiles[i]!;
  if(tile.terrain!=='rock')return false;
  const amount=impact??miningPickDamage(tile,world.schemaVersion);
  const priorDamage=tile.miningDamage??0,maxHP=rockMaxHP(tile),damage=priorDamage+amount;
  const ore=tile.ore?ORE_DEFINITIONS[tile.ore]:undefined;
  const coreYield=world.schemaVersion>=CORE_MINING_YIELD_SCHEMA_532;
  let rng=world.rng,contribution:number|undefined;
  if(ore){
    const previous=tile.miningYield??priorDamage/maxHP;
    const fraction=Math.min(amount,maxHP-priorDamage)/maxHP;
    if(coreYield){
      // Core rolls the amount of nonterminal Mining damage, even for an
      // integral pick. The final hit uses the exact remaining HP instead.
      if(pawn&&damage<maxHP)rng=nextMiningDraw(rng);
      const gained=pawn?Math.fround(Math.fround(fraction)*Math.fround(miningYield(pawn,body))):0;
      contribution=Math.min(1.25*Math.min(1,damage/maxHP),Math.fround(Math.fround(previous)+gained));
    }else{
      contribution=Math.min(1.25,Math.round((previous+fraction*(pawn?miningYield(pawn,body):1))*1e15)/1e15);
    }
  }
  if(damage<maxHP){world.tiles[i]={...tile,miningDamage:damage,...contribution!==undefined?{miningYield:contribution}:{}};world.rng=rng;markTerrainCellChanged(world.tiles,i);return false;}
  if(collapsedRockAt256(tile)){const removed=prepareRemovedFogMineable256(world,i);world.tiles[i]=excavatedCollapsedRock256(tile);markTerrainCellChanged(world.tiles,i);invalidateAnimalPens(world);commitRemovedFogBlocker256(world,removed,jobId);return true;}
  const vein=world.schemaVersion>=437&&jobId!==undefined&&(cell as Job).mineVein===true;
  if(vein&&!Number.isSafeInteger(world.nextId+world.width*world.height+1))return false;
  rng=nextMiningDraw(rng);
  const roll=rng/0x100000000;
  // Core EffectiveMineableYield: RoundToInt(yield x mineYieldFactor) (Easy 1.2).
  const rawQuantity=ore?effectiveMineableYield347(world,ore.yield)*contribution!:0;
  const nearest=Math.round(rawQuantity),roundedQuantity=coreYield?Math.fround(rawQuantity):Math.abs(rawQuantity-nearest)<=1e-12?nearest:rawQuantity;
  const baseQuantity=Math.floor(roundedQuantity);
  // Every Core ore has drop chance 1. Its rounding consumes a separate
  // value, including when there is no fractional part.
  if(coreYield&&ore)rng=nextMiningDraw(rng);
  const roundingRoll=rng/0x100000000;
  const quantity=ore?Math.max(1,baseQuantity+(roundingRoll<roundedQuantity-baseQuantity?1:0))
    :(coreYield?roll<=CHUNK_CHANCE:roll<CHUNK_CHANCE)?1:0;
  const item=ore?.item??chunkItem(tile),kind=ITEM_DEFINITIONS[item].kind;
  // A solid cell cannot contain an item. Validate the future floor in an isolated
  // one-cell view, retaining all live destination/service reservations.
  const floor=minedFloor(tile,world.schemaVersion);
  if(quantity) {
    if(world.piles.length>=32768||!Number.isSafeInteger(world.nextId+1))return false;
    const tiles=world.tiles.slice();tiles[i]=floor;
    if(groundCapacity({...world,tiles},cell,item)<quantity)return false;
  }
  const removed=prepareRemovedFogMineable256(world,i);
  // Schema 367: a mined smoothed wall reverts its enclosed smoothed neighbours first.
  revertEnclosedSmoothedWalls367(world,i);
  world.tiles[i]=floor;markTerrainCellChanged(world.tiles,i);world.rng=rng;invalidateAnimalPens(world);
  if(quantity)addMaterial(world,kind,quantity,{type:'ground',x:cell.x,z:cell.z},item);
  commitRemovedFogBlocker256(world,removed,jobId);
  if(vein)expandMinedVein437(world,cell,tile.ore);
  return true;
}
