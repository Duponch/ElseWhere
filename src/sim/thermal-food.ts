import {animalContentsLocation256} from './animal-local-contents-256.ts';
import { rotAge, rotRateAtTemperature,ticksUntilRot } from './food-preservation.ts';
import { TemperatureView } from './temperature.ts';
import { pawnContentsLocation,updateHumanCorpseTemperatures } from './human-corpses.ts';
import type { World } from './types.ts';
import type { ThermalLayout } from './thermal-topology.ts';
import {thermalPileOwners379} from './perishable-pile-owners-379.ts';

/** Checkpoint the old rate before adopting temperature at the actual new owner.
 * Warm piles keep their anchors: no age mutations or geometry rebuild per tick. */
export function updateFoodTemperatures(world:World,layout?:ThermalLayout):void {
  updateHumanCorpseTemperatures(world,layout);
  const piles=thermalPileOwners379(world);
  let hasRot=false;
  if(Array.isArray(piles))hasRot=piles.some(p=>p.rot);
  else for(const pile of piles)if(pile.rot){hasRot=true;break;}
  if(!hasRot&&!world.wildlife?.animals.some(a=>a.corpseRot))return;
  const view=new TemperatureView(world,layout);
  // The thermal layout and its temperatures stay fixed throughout this
  // synchronous pass. Share the same coefficient for all ground piles in
  // the same region while still reading the pile's current cell.
  const groundRates=layout?world.thermal?.regions.map(region=>rotRateAtTemperature(region?.temperature??view.outside)):undefined;
  const outdoorRate=rotRateAtTemperature(view.outside);
  const rareExpiry=world.schemaVersion>=469;
  // These membership captures are only needed by carried/reserved food. A
  // ground pile or retained animal corpse needs neither map; mutable owners
  // and their current positions are still read afresh on every invocation.
  let pawns:Map<number,World['pawns'][number]>|undefined,jobs:Map<number,World['jobs'][number]>|undefined;
  for(const pile of piles)if(pile.rot) {
    if(pile.humanCorpse)continue;
    const o=pile.owner,rot=pile.rot;
    // Most perishable piles already own their ground cell. They do not need
    // the holder lookup or its suspended-body tests at each thermal pass.
    let rate:number;
    if(o.type==='ground')rate=layout?groundRates?.[layout.indices[o.z*world.width+o.x]!]??outdoorRate:rotRateAtTemperature(view.at(world,o));
    else{
      if(rareExpiry&&pile.kind!=='corpse'&&ticksUntilRot(pile,world.tick)<=0)continue;
      const owner='pawnId' in o?(pawns??=new Map(world.pawns.map(p=>[p.id,p]))).get(o.pawnId):undefined;
      const contents=owner?.body?pawnContentsLocation(world,owner):!owner&&o.type==='inventory'&&world.schemaVersion>=256?animalContentsLocation256(world,o.pawnId):null;
      const cell=owner?(contents?.cell??(owner.body?null:owner)):contents?.cell??(o.type==='job'?(jobs??=new Map(world.jobs.map(j=>[j.id,j]))).get(o.jobId):null);
      if(!cell)continue;
      rate=contents?.suspended?0:rotRateAtTemperature(view.at(world,cell));
    }
    if(rate===(rot.rate??1))continue;
    // Keep the last pre-expiry anchor until the scheduled Rare retirement.
    // On the ground there is no need to test expiry for an unchanged rate.
    if(o.type==='ground'&&rareExpiry&&pile.kind!=='corpse'&&ticksUntilRot(pile,world.tick)<=0)continue;
    const next={...rot,progress:rotAge(pile,world.tick),atTick:world.tick};
    if(rate===1)delete next.rate;else next.rate=rate;
    pile.rot=next;
  }
  // Retained bodies have the same thermal timeline as already transferable
  // corpses, including commands changing a room between simulation ticks.
  for(const a of world.wildlife?.animals??[])if(a.corpseRot){
    const rot=a.corpseRot,rate=rotRateAtTemperature(view.at(world,a));
    if(rate!==(rot.rate??1)){
      const next={...rot,progress:rot.progress+(world.tick-rot.atTick)*(rot.rate??1),atTick:world.tick};
      if(rate===1)delete next.rate;else next.rate=rate;
      a.corpseRot=next;
    }
  }
}
