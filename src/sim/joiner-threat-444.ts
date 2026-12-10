import {isColonist} from './affiliation.ts';
import {pirateComposition571} from './pirate-raids-571.ts';
import {homeAnimalThreatPoints329} from './animal-threat-points-329.ts';
import {arrivalEntry} from './arrival-entry.ts';
import {threatModifiers382} from './game-profile.ts';
import {chooseRaidComposition331,RAID_FAMILY_BY_DEF_331,RAID_FAMILY_MIN_POINTS_331,type RaidFamily331} from './raid-factions-331.ts';
import {raidRandom,type RaidComposition} from './raid-state.ts';
import {chooseRaidComposition} from './raids.ts';
import {computeThreatPoints,summaryHealthPercent} from './threat-points.ts';
import {WORLD_FACTION_DEFINITIONS_256} from './world-faction-catalog.ts';
import {TICKS_PER_DAY,type Cell,type World} from './types.ts';
import {VerseRand} from './verse-rand.ts';
import {chooseQuestStream446} from './natural-quests-446.ts';

export interface JoinerThreat444 {entry:Cell;factionId:number;challenge:1|2|3;composition:RaidComposition}

export function joinerEnemyFactions446(world:World):{factionId:number;family:RaidFamily331}[] {
 return world.worldFactions?.factions.flatMap(f=>{
  const definition=WORLD_FACTION_DEFINITIONS_256[f.def],family=RAID_FAMILY_BY_DEF_331[f.def];
  return definition.permanentEnemy&&!f.hidden&&!definition.hidden&&!f.lifecycle259?.defeated&&!f.lifecycle259?.temporary&&family&&family!=='mechanoid'
   ?[{factionId:f.id,family}]:[];
 })??[];
}
/** The root's challenge, walk-in spot and enemy faction precede pawn birth;
 * Util_Raid's composition follows it. Core's uniform faction draw uses an
 * integer range, not floor(Value*count). The physical spot and raid maker
 * still use Elsewhere's existing arrival/composition implementations. */
export function prepareJoinerThreat446(world:World,random:VerseRand):Omit<JoinerThreat444,'composition'>&{family:RaidFamily331;budget:number}|undefined {
 if(!world.economy)return;
 const colonists=world.pawns.filter(p=>isColonist(p)&&p.state!=='dead'&&!p.prisoner&&!p.visitor);
 const points=computeThreatPoints({timeFactorWholeDays:true,animalPoints:homeAnimalThreatPoints329(world),knownWealth:world.economy.wealth.knownStorytellerWealth,freeColonists:colonists.length,
  colonistHealthSum:colonists.reduce((n,p)=>n+(p.health?summaryHealthPercent(p.health):1),0),elapsedDays:world.tick/TICKS_PER_DAY,adaptationDays:world.economy.adaptationDays,seedBucket:Math.floor(world.tick/250),difficulty:threatModifiers382(world)}).points;
 const rating=chooseQuestStream446(random,[1,2,3] as const,()=>true,n=>n===1?.60:n===2?.25:.15);
 if(rating===undefined)return;
 const entry=arrivalEntry(world,random.int);if(!entry)return;
 const faction=random.randomElement(joinerEnemyFactions446(world));if(!faction)return;
 return {entry,...faction,challenge:rating,budget:Math.min(10000,Math.max(RAID_FAMILY_MIN_POINTS_331[faction.family],Math.fround(points*rating)))};
}
export function finishJoinerThreat446(plan:NonNullable<ReturnType<typeof prepareJoinerThreat446>>,random:VerseRand,version=0):JoinerThreat444 {
 const adapted={rng:random.int>>>0||1};
 const composition=plan.family==='pirate'?pirateComposition571(version,plan.budget,adapted,chooseRaidComposition):chooseRaidComposition331(plan.budget,plan.family,adapted);
 return {entry:plan.entry,factionId:plan.factionId,challenge:plan.challenge,composition};
}

/** Core Util_RandomizePointsChallengeRating and QuestNode_GetFaction, evaluated
 * once when the offer is born. The letter and eventual raid use this receipt. */
export function planJoinerThreat444(world:World,random:{rng:number}):JoinerThreat444|undefined {
 const registry=world.worldFactions,economy=world.economy;
 if(!registry||!economy)return;
 const colonists=world.pawns.filter(p=>isColonist(p)&&p.state!=='dead'&&!p.prisoner&&!p.visitor);
 const points=computeThreatPoints({timeFactorWholeDays:true,animalPoints:homeAnimalThreatPoints329(world),
  knownWealth:economy.wealth.knownStorytellerWealth,freeColonists:colonists.length,
  colonistHealthSum:colonists.reduce((n,p)=>n+(p.health?summaryHealthPercent(p.health):1),0),
  elapsedDays:world.tick/TICKS_PER_DAY,adaptationDays:economy.adaptationDays,seedBucket:Math.floor(world.tick/250),difficulty:threatModifiers382(world)}).points;
 const draw=raidRandom(random),challenge=draw<.60?1:draw<.85?2:3;
 const entry=arrivalEntry(world,Math.floor(raidRandom(random)*0x100000000));
 if(!entry)return;
 const candidates=registry.factions.flatMap(f=>{
  const definition=WORLD_FACTION_DEFINITIONS_256[f.def],family=RAID_FAMILY_BY_DEF_331[f.def];
  return definition.permanentEnemy&&!definition.hidden&&!f.lifecycle259?.defeated&&!f.lifecycle259?.temporary&&family&&family!=='mechanoid'
   ?[{factionId:f.id,family}]:[];
 });
 if(!candidates.length)return;
 const {factionId,family}=candidates[Math.floor(raidRandom(random)*candidates.length)]!;
 const budget=Math.min(10000,Math.max(RAID_FAMILY_MIN_POINTS_331[family],Math.fround(points*challenge)));
 const composition=family==='pirate'?pirateComposition571(world.schemaVersion,budget,random,chooseRaidComposition):chooseRaidComposition331(budget,family,random);
 if(!composition.roster.length)return;
 return {entry,factionId,challenge,composition};
}

export function joinerThreatFaction444(world:World,id:number):RaidFamily331|undefined {
 const faction=world.worldFactions?.factions.find(f=>f.id===id);
 if(!faction)return;
 const definition=WORLD_FACTION_DEFINITIONS_256[faction.def],family=RAID_FAMILY_BY_DEF_331[faction.def];
 if(definition.permanentEnemy&&!definition.hidden&&family!=='mechanoid')return family;
}

export function describeJoinerThreat444(world:Pick<World,'worldFactions'>,threat:JoinerThreat444):string {
 const count=threat.composition.roster.length,name=world.worldFactions?.factions.find(f=>f.id===threat.factionId)?.name??'la faction ennemie';
 return `${count} ${count===1?'assaillant':'assaillants'} de ${name}`;
}
