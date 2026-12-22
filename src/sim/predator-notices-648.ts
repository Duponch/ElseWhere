import {isColonist} from './affiliation.ts';
import {animalSpecies} from './animal-species.ts';
import {actors352} from './letter-producers-352.ts';
import {sendLetter352} from './letters-352.ts';
import {actualAnimalName256} from './starting-pet-state-256.ts';
import {isHumanPrey648,isPredatorHumansSchema648,predationPrey648,type PreyTarget648} from './wildlife-predation.ts';
import type {World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

/* Schema 648: what the player is told when a predator hunts one of his own
 * (Core 1.6.4871 JobDriver_PredatorHunt).
 * - CheckWarnPlayerInterval, on every tick of the hunt: once per hunt, when
 *   the prey belongs to the player's faction, more than 2 500 Core ticks after
 *   the predator's last such warning (Pawn_MindState
 *   lastPredatorHuntingPlayerNotificationTick, -99 999 at first) and within 60
 *   cells: a ThreatBig letter for a human, a ThreatBig message for an animal.
 * - The hit action: the first blow that lands sends MessageAttackedByPredator
 *   (ThreatSmall) about a pawn the player hears of (PawnUtility.
 *   ShouldSendNotificationAbout: his colonists, prisoners and animals).
 * Texts are Elsewhere's own French notices. */
export const PREDATOR_WARNING_INTERVAL_CORE_648=2500,PREDATOR_WARNING_RADIUS_648=60;
const animalName=(a:WildAnimal):string=>actualAnimalName256(a)??animalSpecies(a.species).label;
const preyName=(t:PreyTarget648):string=>isHumanPrey648(t)?t.name:animalName(t);
function message(w:World,text:string):void {
  w.events.push({tick:w.tick,type:'need',message:text});
  if(w.events.length>80)w.events.splice(0,w.events.length-80);
}
const playerFaction=(t:PreyTarget648):boolean=>isHumanPrey648(t)?isColonist(t)&&!t.prisoner:!!t.domestic;
const playerNotified=(t:PreyTarget648):boolean=>isHumanPrey648(t)?isColonist(t)||!!t.prisoner:!!t.domestic;

/** CheckWarnPlayerInterval for a hunting predator; once per confirmed tick. */
export function warnPlayerOfPredator648(w:World,a:WildAnimal):void {
  const hunt=a.predation;
  if(!hunt||hunt.warned648||!isPredatorHumansSchema648(w.schemaVersion))return;
  const prey=predationPrey648(w,a,hunt.targetId);
  if(!prey||prey.state==='dead'||!playerFaction(prey))return;
  const core=w.tick*10;
  if(core<=(a.predatorNotice648??-99999)+PREDATOR_WARNING_INTERVAL_CORE_648)return;
  if((prey.x-a.x)**2+(prey.z-a.z)**2>PREDATOR_WARNING_RADIUS_648**2)return;
  const predator=animalSpecies(a.species).label,name=preyName(prey);
  if(isHumanPrey648(prey)){
    const text=`Un ${predator} affamé a pris ${name} pour proie et le traque. Mobilisez des colons pour l’abattre, ou mettez ${name} à l’abri derrière une porte.`;
    message(w,text);
    sendLetter352(w,{cls:'threat-big',title:`Un ${predator} chasse ${name}`,text,targets:actors352([a.id,prey.id])});
  }else message(w,`Un ${predator} chasse ${name}, un animal de la colonie.`);
  a.predatorNotice648=core;hunt.warned648=true;
}
/** MessageAttackedByPredator, on the hunt's first blow. */
export function notifyAttackedByPredator648(w:World,a:WildAnimal,prey:PreyTarget648):void {
  if(!isPredatorHumansSchema648(w.schemaVersion)||!playerNotified(prey))return;
  message(w,`${preyName(prey)} est attaqué par un ${animalSpecies(a.species).label} !`);
}
