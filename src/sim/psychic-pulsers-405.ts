import {animalCarrier} from './animal-rest-state.ts';
import {startAnimalManhunter} from './animal-manhunter.ts';
import {gainMoodPoolMemory350} from './mood-pool-memories-350.ts';
import {psychicSensitivity361} from './traits.ts';
import type {PsychicPulser405} from './psychic-pulser-content-405.ts';
import type {World} from './types.ts';

/** The target set is read at activation. Animals of the activating faction
 * are excluded by Core's target component. */
export function applyPsychicPulse405(world:World,item:PsychicPulser405):void {
  if(item==='psychic-animal-pulser'){
    for(const animal of world.wildlife?.animals??[])if(!animal.domestic&&animal.shipCryptosleepHeldAt277===undefined&&!animalCarrier(world,animal.id))startAnimalManhunter(world,animal,undefined,false,true);
    return;
  }
  for(const pawn of world.pawns)
    if(pawn.state!=='dead'&&pawn.cryptosleepHeldAt271===undefined&&pawn.shipCryptosleepHeldAt277===undefined&&psychicSensitivity361(pawn)>0)gainMoodPoolMemory350(pawn,'psychic-artifact-soothe',world.tick);
}
