import {actors352} from './letter-producers-352.ts';
import {notices659} from './notices-659.ts';
import {sendMessage659} from './messages-659.ts';
import {animalMessageLabel606} from './animal-bonds.ts';
import {startAnimalManhunter} from './animal-manhunter.ts';
import {tryStartAnimalConfusionLocal256} from './animal-condition-mental-runtime-256.ts';
import {animalCarrier} from './animal-rest-state.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {VerseRand,hashCombineInt,stableStringHash} from './verse-rand.ts';
import type {ActualAnimalMind256} from './animal-condition-mental-state-256.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {Pawn,World} from './types.ts';

/* Pawn_RelationsTracker.AffectBondedAnimalsOnMyDeath (schema 659): each
 * spawned animal bonded to a person who dies loses its head, one time in four
 * sad, dazed, berserk or manhunter. Read on the map of the death. */
export type BondGrief659='sad'|'psychotic'|'berserk'|'manhunter';
export const bondGrief659=(value:number):BondGrief659=>value<.25?'sad':value<.5?'psychotic':value<.75?'berserk':'manhunter';

function startGrief(world:World,animal:WildAnimal,grief:BondGrief659):boolean {
  if(animal.manhunter||animal.state==='downed')return false;
  // forceWake: the animal leaves its bed before the state is judged.
  if(animal.state==='sleeping'){animal.state='idle';delete animal.sleepUntilCore;delete animal.animalRest;}
  const core=effectiveCore297(world);
  if(grief==='berserk'||grief==='manhunter')return startAnimalManhunter(world,animal,core,false,false,grief==='berserk'?'psychic':'medical');
  const mind=animal as ActualAnimalMind256;
  if(!mind.wander)return false;
  delete mind.confusion;
  if(!tryStartAnimalConfusionLocal256(world,mind,core))return false;
  mind.confusion!.grief659=grief;return true;
}

/** Called once, where the death of a person is committed. */
export function bondedGrief659(world:World,deceased:Pawn):void {
  if(!notices659(world))return;
  const stream=new VerseRand(hashCombineInt(hashCombineInt(world.seed,effectiveCore297(world)),stableStringHash(`BondedDeath${deceased.id}`)));
  let count=0,last:WildAnimal|undefined;
  for(const animal of world.wildlife?.animals??[]){
    if(animal.startingPet?.bondedPawnId!==deceased.id||animal.state==='dead'||animal.health?.death||animalCarrier(world,animal.id))continue;
    count++;last=animal;startGrief(world,animal,bondGrief659(stream.value));
  }
  if(!last)return;
  sendMessage659(world,'ThreatSmall',count===1?`${animalMessageLabel606(last)} perd la tête à la mort de ${deceased.name}.`
    :`${count} animaux perdent la tête à la mort de ${deceased.name}.`,actors352([last.id])[0]);
}
