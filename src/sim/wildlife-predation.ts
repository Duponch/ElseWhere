import {animalCore256,isAnimalSpecies256} from './animal-core-v256.ts';
import {tutorialMode347} from './game-profile.ts';
import {actualAnimalProfile256} from './actual-animal-profile-256.ts';
import { animalBodySize,animalLifeStage } from './animal-life.ts';
import { freshMissing,partMissing } from './injury-state.ts';
import { medicalModel,animalPartBaseHp } from './body-model.ts';
import { HP_UNIT,injuryPartRules,isWithinPart } from './injury-rules.ts';
import type { Cell,MaterialPile,Pawn,World } from './types.ts';
import type { WildAnimal } from './wildlife-state.ts';
import {humanById379} from './human-roster-379.ts';
import {carrierOf} from './rescue-state.ts';
import {isColonist} from './affiliation.ts';
import {summaryHealthPercent} from './threat-points.ts';
import {difficultyValues347} from './game-profile.ts';
import {RAID_ROLE_COST,type PirateRaidRole} from './raid-state.ts';
import {RAID_KINDS_331,isRaidKind331} from './raid-factions-331.ts';

export const PREDATION_MAX_CORE=5000;
/** Read-only biological projection; no navigation, reservations or random draw. */
export function animalSummaryHealth(a:WildAnimal):number {
  if(a.state==='dead'||a.health?.death)return 0;
  const record=a.health;if(!record)return 1;
  const model=medicalModel(record),rules=injuryPartRules(model);
  let result=1;
  for(const injury of record.injuries)if(injury.scar?.pain===undefined)
    result*=1-Math.min(injury.severity/HP_UNIT/(75*model.healthScale),.95);
  for(const missing of record.missing){
    if(!freshMissing(record,missing)||record.missing.some(parent=>parent!==missing&&isWithinPart(missing.part,parent.part,model)))continue;
    const part=model.byId[missing.part];
    if(!part.groups.length&&!model.parts.some(child=>child.parent===part.id)&&rules[part.id].bleed<=0)continue;
    result*=1-Math.min(animalPartBaseHp(a.species,part.id,a.growthTracker?.value)/(75*model.healthScale),.95);
  }
  return Math.max(.05,Math.min(1,result));
}

export function acceptableAnimalPrey(predator:WildAnimal,prey:WildAnimal):boolean {
  const p=actualAnimalProfile256(predator),t=actualAnimalProfile256(prey);
  if(isAnimalSpecies256(prey.species)&&!animalCore256(prey.species).race.canBePredatorPrey)return false;
  if(!p.predator||predator.domestic||predator.id===prey.id||['dead','downed'].includes(predator.state)
    ||prey.state==='dead'||animalBodySize(prey)>(p.maxPreySize??0)
    ||!p.melee.some(tool=>!predator.health||(tool.sourceParts??[tool.sourcePart]).some(part=>!partMissing(predator.health!,part))))return false;
  const health=animalSummaryHealth(predator);
  if(health<.25&&prey.state!=='downed')return false;
  if(prey.state!=='downed'&&(t.combatPower>2*p.combatPower
    ||t.combatPower*animalSummaryHealth(prey)*animalBodySize(prey)>=p.combatPower*health*animalBodySize(predator)))return false;
  // A wild predator has no faction. A player's animal is still possible prey.
  return true;
}
export function animalPreyScore(predator:WildAnimal,prey:WildAnimal):number {
  const health=Math.min(animalSummaryHealth(prey),prey.state==='downed'?.2:1);
  const stage=({baby:.2,juvenile:.5,adult:1} as const)[animalLifeStage(prey)];
  return -Math.hypot(prey.x-predator.x,prey.z-predator.z)
    -56*health*health*(actualAnimalProfile256(prey).combatPower/actualAnimalProfile256(predator).combatPower)*stage;
}
/* Schema 648: a predator also hunts humans (Core 1.6.4871 FoodUtility).
 * - IsAcceptablePreyFor: no humanlike prey when the difficulty's
 *   predatorsHuntHumanlikes is off; body size at most maxPreyBodySize; unless
 *   downed, a combatPower at most twice the predator's, and combatPower x
 *   SummaryHealthPercent x BodySize below the predator's. A wild predator has
 *   no faction, so every human on the map qualifies.
 * - BestPawnToHuntForPredator: a predator below 25 % health takes downed prey
 *   only; in tutorial mode never a pawn of the player's faction.
 * - GetPreyScoreFor: -distance - 56 x health^2 x (combatPower ratio) x life
 *   stage factor, health capped at 0.2 when downed, and -35 for a humanlike. */
export const PREDATOR_HUMANS_SCHEMA_648=648;
/** GetPreyScoreFor's humanlike malus and BasePlayerPawnKind's combatPower. */
export const HUMANLIKE_PREY_MALUS_648=35,BASE_HUMAN_COMBAT_POWER_648=30;
export const isPredatorHumansSchema648=(version:unknown):boolean=>Number(version)>=PREDATOR_HUMANS_SCHEMA_648;
export type PreyTarget648=WildAnimal|Pawn;
export const isHumanPrey648=(t:PreyTarget648):t is Pawn=>!('species' in t);
/** PawnKindDef.combatPower: the raider's kind, else BasePlayerPawnKind's 30
 * (colonists, prisoners, visitors and other humans without a known kind). */
export function humanPreyCombatPower648(p:Pawn):number {
  const kind=p.raid?.kind334;
  if(kind===undefined)return BASE_HUMAN_COMBAT_POWER_648;
  return isRaidKind331(kind)?RAID_KINDS_331[kind].cost:RAID_ROLE_COST[kind as PirateRaidRole]??BASE_HUMAN_COMBAT_POWER_648;
}
/** Pawn.BodySize of an adult human; the 0.9 health scale is the smaller body (as human butchery). */
export const humanPreyBodySize648=(p:Pawn):number=>p.health?.humanHealthScale===Math.fround(.9)?.8:1;
const humanSummaryHealth648=(p:Pawn):number=>p.health?summaryHealthPercent(p.health):1;
/** A living human spawned on this map: not carried, not in a casket. */
export function humanPreyPresent648(w:World,p:Pawn):boolean {
  return p.state!=='dead'&&!p.health?.death&&!carrierOf(w,p.id)&&p.cryptosleepHeldAt271===undefined&&p.shipCryptosleepHeldAt277===undefined;
}
export function acceptableHumanPrey648(w:World,predator:WildAnimal,prey:Pawn):boolean {
  if(!isPredatorHumansSchema648(w.schemaVersion)||!(difficultyValues347(w)?.predatorsHuntHumanlikes??true))return false;
  const p=actualAnimalProfile256(predator);
  if(!p.predator||predator.domestic||['dead','downed'].includes(predator.state)||!humanPreyPresent648(w,prey)
    ||humanPreyBodySize648(prey)>(p.maxPreySize??0)
    ||!p.melee.some(tool=>!predator.health||(tool.sourceParts??[tool.sourcePart]).some(part=>!partMissing(predator.health!,part))))return false;
  const health=animalSummaryHealth(predator),downed=prey.state==='downed';
  if(health<.25&&!downed)return false;
  const power=humanPreyCombatPower648(prey);
  if(!downed&&(power>2*p.combatPower||power*humanSummaryHealth648(prey)*humanPreyBodySize648(prey)>=p.combatPower*health*animalBodySize(predator)))return false;
  return true;
}
export function humanPreyScore648(predator:WildAnimal,prey:Pawn):number {
  const health=Math.min(humanSummaryHealth648(prey),prey.state==='downed'?.2:1);
  return -Math.hypot(prey.x-predator.x,prey.z-predator.z)-56*health*health*(humanPreyCombatPower648(prey)/actualAnimalProfile256(predator).combatPower)-HUMANLIKE_PREY_MALUS_648;
}
/** Biological order only. The caller filters contact places with one shared field. */
export function animalPreyCandidates(w:World,predator:WildAnimal):PreyTarget648[] {
  // Core BestPawnToHuntForPredator: in tutorial mode the player's pawns are never prey.
  const tutorial=tutorialMode347(w);
  const animals=(w.wildlife?.animals??[]).filter(prey=>acceptableAnimalPrey(predator,prey)&&!(tutorial&&prey.domestic));
  if(!isPredatorHumansSchema648(w.schemaVersion))return animals.sort((a,b)=>animalPreyScore(predator,b)-animalPreyScore(predator,a)||a.id-b.id);
  const scored:{t:PreyTarget648;s:number}[]=animals.map(t=>({t,s:animalPreyScore(predator,t)}));
  for(const h of w.pawns)if(acceptableHumanPrey648(w,predator,h)&&!(tutorial&&isColonist(h)&&!h.prisoner))scored.push({t:h,s:humanPreyScore648(predator,h)});
  return scored.sort((a,b)=>b.s-a.s||a.t.id-b.t.id).map(row=>row.t);
}
/** The hunted animal, or from schema 648 the hunted human, by identity. */
export function predationPrey648(w:World,a:WildAnimal,id:number):PreyTarget648|undefined {
  const animal=w.wildlife?.animals.find(t=>t.id===id&&t.id!==a.id);
  if(animal||!isPredatorHumansSchema648(w.schemaVersion))return animal;
  return humanById379(w.pawns,id);
}
/** The prey's corpse on the ground: the animal corpse keeps the animal's
 * identity; a human corpse names its dead person. */
export function predationCorpse648(w:World,id:number):MaterialPile|undefined {
  const pile=w.piles.find(p=>p.id===id&&p.corpse);
  if(pile||!isPredatorHumansSchema648(w.schemaVersion))return pile;
  return w.piles.find(p=>p.kind==='corpse'&&p.humanCorpse?.pawnId===id&&p.owner.type==='ground');
}
/** Release the intention and its unstarted route, never the captured edge/recovery. */
export function cancelAnimalPredation(w:World,a:WildAnimal):void {
  if(!a.predation)return;
  delete a.predation;a.path=[];
  if(a.state==='moving'&&(a.motion?.end??0)<=w.tick)a.state='idle';
  a.nextDecision=Math.min(a.nextDecision,w.tick);
}
/** Dead retained actors and their same-ID corpse are transitions, not lost prey. */
export function animalPredationTarget(w:World,a:WildAnimal,core=w.tick*10):PreyTarget648|undefined {
  const hunt=a.predation;if(!hunt)return;
  const target=predationPrey648(w,a,hunt.targetId);
  if(!target||target.state==='dead'||isHumanPrey648(target)&&!humanPreyPresent648(w,target)||core>hunt.startedAtCore+PREDATION_MAX_CORE&&(target.x-a.x)**2+(target.z-a.z)**2>4)return;
  return target;
}
export function reconcileAnimalPredation(w:World,a:WildAnimal,core=w.tick*10):void {
  const hunt=a.predation;if(!hunt)return;
  const animal=w.wildlife?.animals.find(t=>t.id===hunt.targetId&&t.id!==a.id);
  let cell:Cell|undefined=animal;
  if(!animal){
    const corpse=w.piles.find(p=>p.id===hunt.targetId&&p.corpse?.animalId===hunt.targetId&&p.owner.type==='ground');
    if(corpse?.owner.type==='ground')cell=corpse.owner;
    else if(isPredatorHumansSchema648(w.schemaVersion)){
      // Schema 648: a hunted human, alive and present, or his corpse.
      const person=humanById379(w.pawns,hunt.targetId);
      if(person?.state==='dead'){
        // The body becomes a ground pile once its fall ends (human-corpses.ts).
        const body=predationCorpse648(w,person.id);
        if(body?.owner.type==='ground')cell=body.owner;
        else if(!body&&person.body?.pileId===undefined&&person.body?.lostAt===undefined&&!carrierOf(w,person.id))cell=person;
      }
      else if(person&&humanPreyPresent648(w,person))cell=person;
    }
  }
  if(!actualAnimalProfile256(a).predator||a.domestic||a.meal||a.burning||a.flee||['dead','downed'].includes(a.state)
    ||!cell||core>hunt.startedAtCore+PREDATION_MAX_CORE&&(cell.x-a.x)**2+(cell.z-a.z)**2>4)cancelAnimalPredation(w,a);
}
