import {recordTale659} from './tales-659.ts';
import {animalWildness315} from './animal-domestic-v256.ts';
import {campaignAnimals606} from './animal-bonds.ts';
import {animalMasterId657} from './animal-master-657.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import {VerseRand,hashCombineInt,stableStringHash} from './verse-rand.ts';
import {mastered659,type SkillRecord} from './skills.ts';
import {isColonist} from './affiliation.ts';
import {psychologicallyNude634} from './thoughts-634.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {Pawn,World} from './types.ts';

/* The tales whose condition is more than their moment (schema 659). Chances
 * are drawn apart from the campaign's stream. */
const has=(w:World):boolean=>Number(w.schemaVersion)>=659;
const draw=(w:World,key:string):number=>{
  const root=campaignAuthority(w);
  return new VerseRand(hashCombineInt(hashCombineInt(root.seed|0,effectiveCore297(root)|0),stableStringHash(key))).value;
};

/** InteractionWorker_RecruitAttempt.DoRecruit for an animal: the wilder it
 * was, the more likely the tale; and the fifth animal of the same master. */
export function tamedTale659(world:World,tamer:Pawn,animal:WildAnimal):void {
  if(!has(world))return;
  if(draw(world,`tamed:${animal.id}`)<.02+.98*Math.max(0,Math.min(1,animalWildness315(animal.species))))recordTale659(world,'TamedAnimal',[tamer,animal]);
  let owned=0;for(const other of campaignAnimals606(world))if(other.domestic&&other.state!=='dead'&&animalMasterId657(other)===tamer.id)owned++;
  if(owned>=5)recordTale659(world,'IncreasedMenagerie',[tamer,animal]);
}
/** MentalStateDef.tale, for a colonist or somebody the colony holds. */
const MENTAL_TALES:Readonly<Partial<Record<string,'MentalStateBerserk'|'MentalStateGaveUp'>>>={berserk:'MentalStateBerserk','give-up-exit':'MentalStateGaveUp','psychotic-wander':'MentalStateGaveUp'};
export function mentalTale659(world:World,pawn:Pawn,kind:string):void {
  const def=MENTAL_TALES[kind];
  if(def&&has(world)&&(isColonist(pawn)||pawn.prisoner))recordTale659(world,def,[pawn]);
}
/** JoyGiver games whose JobDef has the PlayedGame tale. */
export const PLAYED_GAMES_659:ReadonlySet<string>=new Set(['horseshoes','hoopstone','game-of-ur','chess','billiards','poker']);

/** SkillRecord.Learn: a skill reaching level 14. learnSkill knows neither the
 * world nor the person: it marks the record, and the same tick tells it. */
export function advanceMasteries659(world:World):void {
  if(!mastered659.size)return;
  if(has(world))for(const pawn of world.pawns)for(const [id,skill] of Object.entries(pawn.skills) as [string,SkillRecord|undefined][])
    if(skill&&mastered659.has(skill))recordTale659(world,skill.passion?'GainedMasterSkillWithPassion':'GainedMasterSkillWithoutPassion',[pawn],{detail:SKILL_NAMES[id]??id});
  mastered659.clear();
}
const SKILL_NAMES:Readonly<Record<string,string>>={shooting:'Tir',melee:'Mêlée',construction:'Construction',mining:'Minage',cooking:'Cuisine',plants:'Plantes',animals:'Animaux',crafting:'Artisanat',artistic:'Arts',medicine:'Médecine',social:'Social',intellectual:'Intellectuel'};

/** Pawn_ApparelTracker.ApparelTrackerTickInterval: once a day each. */
export function advanceNakedWalkers659(world:World):void {
  if(!has(world))return;
  const slot=world.tick%6000;
  for(const pawn of world.pawns)if(pawn.id%6000===slot&&isColonist(pawn)&&!pawn.visitor&&pawn.state!=='dead'&&psychologicallyNude634(pawn,world.piles,world.seed))recordTale659(world,'WalkedNaked',[pawn]);
}
