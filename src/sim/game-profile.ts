import {scenarioDates655} from './scenario-rules-655.ts';
import type {Scenario655} from './scenario-model-655.ts';
import { isColonist } from './affiliation.ts';
import type { Pawn,World } from './types.ts';
import {CORE_DIFFICULTIES_646,isDifficultyId646,validCustomDifficulty646,type CoreDifficulty646,type DifficultyId646} from './difficulty-646.ts';

/** Core TutorialState kept by a tutorial game (schema 347): the forced
 * content each given once, in Core ticks, and the handover (endTick). The
 * lessons' rectangles and starting items belong to the tutorial steps. */
export interface TutorialState347 {
  revision:1;
  /** Instruction AddBillSimpleMeal: 75 raw potatoes given. */
  potatoesAtCore?:number;
  /** Instruction MineSteel: the compacted steel lump scattered. */
  steelLumpAtCore?:number;
  /** Instruction DownRaider: the single-raider raid sent. */
  raidAtCore?:number;
  /** Core TutorialState.endTick: the ChooseStoryteller handover. */
  endedAtCore?:number;
  /** Schema 349: the lessons (src/sim/tutorial-lessons-349.ts). */
  lessons349?:TutorialLessons349;
}
/** Core Tutor.activeLesson and TutorialState of a tutorial created at schema
 * 349; the per-lesson fields exist only while their lesson is active. */
export interface TutorialLessons349 {
  revision:1;
  /** TutorialState.introDone. */
  introDone:boolean;
  /** TutorialState.startingItems: ids of the Things placed for the player at
   * the start (pods, near-start scatter); weapons only after UnforbidStartingResources. */
  startingItems:number[];
  /** The active lesson of the map (absent before GameStartDialogClosed and after the end). */
  active?:import('./tutorial-lessons-349.ts').TutorialLessonId349;
  /** TutorialState.roomRect (BuildRoomWalls onward). */
  roomRect?:import('./tutorial-347.ts').TutorialRect347;
  /** TutorialState.sandbagsRect (BuildSandbags onward). */
  sandbagsRect?:import('./tutorial-347.ts').TutorialRect347;
  /** Instruction_PlaceStockpile / Instruction_PlaceGrowingZone rect. */
  zoneRect?:import('./tutorial-347.ts').TutorialRect347;
  /** Instruction_MineSteel.mineCells (cell indices, ascending). */
  mineCells?:number[];
  /** Instruction_ExpandArea.startingAreaCount. */
  areaStart?:number;
  /** Instruction_FinishConstruction.initialBlueprintsCount. */
  blueprints?:number;
}
/** Applied creation choices. Absence preserves every historical camp rule.
 * Schema 347 adds the Core tutorial (Tutor storyteller, Easy difficulty,
 * scenario Tutorial); after its handover the same game carries the normal
 * Cassandra profile and keeps its ended tutorial record. */
export interface GameProfile {
  revision:1;
  storyteller:'cassandra-partial'|'phoebe-partial'|'randy-partial'|'tutor';
  /** Schema 646: every DifficultyDef of Core and Custom (before, Easy, Medium and Rough). */
  difficulty:DifficultyId646;
  /** Schema 646: GameInfo.permadeathMode, the Commitment mode chosen at creation. */
  saveMode:'reloadable'|'commitment';
  tutorial347?:TutorialState347;
  /** Schema 646: the values of a Custom difficulty (Core Storyteller.difficulty), present only with it. */
  customDifficulty646?:CoreDifficulty646;
  /** Schema 655: the scenario the player wrote (Core Game.Scenario); its rules hold for the whole game. The classic starts keep only their id. */
  scenario655?:Scenario655;
}
export function crashlandedProfile():GameProfile {
  return {revision:1,storyteller:'cassandra-partial',difficulty:'adventure-story',saveMode:'reloadable'};
}
/** Schema 646: Page_SelectStoryteller's choices beside the storyteller (GameInitData.permadeath). */
export interface CreationChoices646 {difficulty:DifficultyId646;custom?:CoreDifficulty646;commitment?:true}
export function validCreationChoices646(c:unknown):c is CreationChoices646 {
  if(typeof c!=='object'||c===null||Array.isArray(c))return false;
  const v=c as Record<string,unknown>,keys=Object.keys(v);
  if(!keys.every(k=>k==='difficulty'||k==='custom'||k==='commitment')||!isDifficultyId646(v.difficulty))return false;
  if(Object.hasOwn(v,'commitment')&&v.commitment!==true)return false;
  return v.difficulty==='custom'?validCustomDifficulty646(v.custom):!Object.hasOwn(v,'custom');
}
/** The profile born with a new game: Cassandra, Phoebe or Randy, the chosen difficulty and save mode. */
export function creationProfile646(storyteller:'randy'|'phoebe'|undefined,choices?:CreationChoices646):GameProfile {
  const profile:GameProfile={...crashlandedProfile(),...storyteller==='randy'?{storyteller:'randy-partial' as const}:storyteller==='phoebe'?{storyteller:'phoebe-partial' as const}:{}};
  if(!choices)return profile;
  profile.difficulty=choices.difficulty;
  if(choices.commitment)profile.saveMode='commitment';
  if(choices.difficulty==='custom')profile.customDifficulty646={...choices.custom!};
  return profile;
}
/** Core MainMenuDrawer.InitLearnToPlay: storyteller Tutor (hidden, no
 * storyteller comps, alerts and permadeath disabled) at its forced
 * difficulty Easy ("community builder"), scenario Tutorial. */
export function tutorialProfile347(lessons?:TutorialLessons349):GameProfile {
  return {revision:1,storyteller:'tutor',difficulty:'community-builder',saveMode:'reloadable',tutorial347:{revision:1,...lessons?{lessons349:lessons}:{}}};
}
/** Schema 347: the Core tutorial profile and its rules. */
export const isSchema347OrLater=(version:number):boolean=>Number(version)>=347;
type ProfileWorld=Pick<World,'gameProfile'>;
/** Core TutorSystem.TutorialMode: the current storyteller def is Tutor. */
export const tutorialMode347=(world:ProfileWorld):boolean=>world.gameProfile?.storyteller==='tutor';
/** A storyteller with incident comps tells the story (Cassandra). The Tutor
 * has none: no raid, visitor, disease, condition or quest is drawn for it. */
export const storytellerIncidents347=(world:ProfileWorld):boolean=>!!world.gameProfile&&world.gameProfile.storyteller!=='tutor';
/** Core StorytellerDef.disableAlerts (Tutor): the alerts readout is empty. */
export const alertsDisabled347=(world:ProfileWorld):boolean=>tutorialMode347(world);
/** A game that began as the tutorial (active or ended). */
export const tutorialOrigin347=(world:ProfileWorld):boolean=>!!world.gameProfile?.tutorial347;
/** The currently admitted ordinary profiles plus the tutorial's fixed profile.
 * Schema 646 admits every Core difficulty, Custom and the Commitment mode. */
export function supportedCoreProfile347(p:GameProfile|undefined):boolean {
  return !!p&&p.revision===1&&(p.saveMode==='reloadable'||p.saveMode==='commitment')&&((p.storyteller==='cassandra-partial'||p.storyteller==='phoebe-partial'||p.storyteller==='randy-partial')&&(p.difficulty==='custom'?!!p.customDifficulty646:Object.hasOwn(CORE_DIFFICULTIES_646,p.difficulty))||p.storyteller==='tutor'&&p.difficulty==='community-builder');
}

/** Core's explicit shared cycle parameters (ThreatBig and ThreatSmall).
 * Both narrators share the ClassicIntro and the home Misc components. */
export interface HomeThreatCycle382 {start:number;active:number;cycle:number;spacing:number;bigCount:1|2}
const CLASSIC_THREATS:Readonly<HomeThreatCycle382>=Object.freeze({start:66000,active:27600,cycle:63600,spacing:11400,bigCount:2});
const PHOEBE_THREATS:Readonly<HomeThreatCycle382>=Object.freeze({start:78000,active:48000,cycle:96000,spacing:0,bigCount:1});
export const isPhoebe382=(world:ProfileWorld):boolean=>world.gameProfile?.storyteller==='phoebe-partial';
/** Schema 629: Randy Random (StorytellerDef Randy), who draws every incident of his home
 * from one StorytellerComp_RandomMain instead of Cassandra's cycles (randy-main-629.ts). */
export const isRandy629=(world:ProfileWorld):boolean=>world.gameProfile?.storyteller==='randy-partial';
export const homeThreatCycle382=(world:ProfileWorld):Readonly<HomeThreatCycle382>=>isPhoebe382(world)?PHOEBE_THREATS:CLASSIC_THREATS;
/** The earliest tick a home raid can have started: Cassandra's and Phoebe's
 * first threat cycle, or day 1 (minDaysPassed of RandomMain) for Randy, whom any
 * game may have had since schema 646. A save-time lower bound. */
export const homeRaidFloor629=(world:ProfileWorld&{schemaVersion?:unknown}):number=>scenarioDates655(world)?100:isRandy629(world)||Number(world.schemaVersion)>=646?6000:homeThreatCycle382(world).start;

/** Core Difficulty values of the profile (schema 646: the six DifficultyDefs
 * and Custom, difficulty-646.ts). Medium keeps the constants the clone always used. */
type DifficultyValues347=CoreDifficulty646;
/** The profile's difficulty values; undefined without a creation profile
 * (historical camps keep their own neutral rules). */
export function difficultyValues347(world:ProfileWorld):Readonly<DifficultyValues347>|undefined {
  const p=world.gameProfile;if(!p)return undefined;
  return p.difficulty==='custom'?p.customDifficulty646:CORE_DIFFICULTIES_646[p.difficulty];
}
export interface ThreatModifiers382 {threatScale:number;adaptationEffectFactor:number;minimumCeiling:number}
const threatModifierCache=new WeakMap<object,Readonly<ThreatModifiers382>>();
/** O(1), shared immutable values. Medium and the historical tutorial keep
 * the existing formula, including its deliberately adapted RNG. */
export function threatModifiers382(world:ProfileWorld):Readonly<ThreatModifiers382>|undefined {
  const p=world.gameProfile;if(!p||p.storyteller==='tutor'||p.difficulty==='adventure-story')return undefined;
  const v=difficultyValues347(world);if(!v)return undefined;
  let m=threatModifierCache.get(v);
  if(!m){m=Object.freeze({threatScale:v.threatScale,adaptationEffectFactor:v.adaptationEffectFactor,minimumCeiling:v.minThreatPointsRangeCeiling});threatModifierCache.set(v,m);}
  return m;
}
/** StorytellerComp_Disease: the biome MTB times diseaseIntervalFactor (the tutorial keeps Medium's 1.5). */
export const diseaseIntervalFactor382=(world:ProfileWorld):number=>world.gameProfile?.storyteller==='tutor'?1.5:difficultyValues347(world)?.diseaseIntervalFactor??1.5;
/** Difficulty.DiseaseIntervalFactorCutoff: at 100 or more no disease is drawn at all. */
export const diseasesDisabled646=(world:ProfileWorld):boolean=>diseaseIntervalFactor382(world)>=100;
export const extremeWeatherAllowed382=(world:ProfileWorld):boolean=>world.gameProfile?.storyteller==='tutor'||(difficultyValues347(world)?.allowExtremeWeatherIncidents??true);
/** Storyteller.MakeIncidentsForInterval and IncidentWorker.CanFireNow drop every ThreatBig incident when allowBigThreats is off. */
export const bigThreatsAllowed646=(world:ProfileWorld):boolean=>difficultyValues347(world)?.allowBigThreats??true;
/** StorytellerComp_ClassicIntro: without allowIntroThreats, the day-5.4 raid becomes a Misc incident. */
export const introThreatsAllowed646=(world:ProfileWorld):boolean=>difficultyValues347(world)?.allowIntroThreats??true;
/** StatPart_Difficulty_ButcherYield and Thing.ButcherProducts: butcherYieldFactor; 1 without a profile. */
export const butcherYieldFactor646=(world:ProfileWorld):number=>difficultyValues347(world)?.butcherYieldFactor??1;
/** Difficulty.AllowedToBuild: traps, turrets and mortars may be forbidden by a Custom difficulty. */
export function allowedToBuild646(world:ProfileWorld,kind:'trap'|'turret'|'mortar'):boolean {
  const v=difficultyValues347(world);if(!v)return true;
  return kind==='trap'?v.allowTraps:kind==='mortar'?v.allowMortars:v.allowTurrets;
}
/** Core building.isTrap (spike trap, IEDs) and building.turretGunDef (IsMortar for the mortar). */
const DEFENSE_CLASS_646:Readonly<Record<string,'trap'|'turret'|'mortar'>>=Object.freeze({
  'spike-trap':'trap','ied-high-explosive':'trap','ied-incendiary':'trap','ied-antigrain':'trap','ied-smoke':'trap','ied-emp':'trap','ied-firefoam':'trap',
  'mini-turret':'turret','autocannon-turret':'turret','uranium-slug-turret':'turret','foam-turret':'turret','rocket-swarm-turret':'turret','mortar':'mortar',
});
/** Difficulty.AllowedToBuild, read by Designator_Build only (installing a minified turret stays allowed, as in Core). */
export function buildAllowedByDifficulty646(world:ProfileWorld,kind:unknown):boolean {
  const c=typeof kind==='string'&&Object.hasOwn(DEFENSE_CLASS_646,kind)?DEFENSE_CLASS_646[kind]!:undefined;
  return c===undefined||allowedToBuild646(world,c);
}

/** Core Need_Mood: colonistMoodOffset for a colonist or (schema 313) a prisoner of the colony. */
export const colonistMoodOffset=(world:Pick<World,'gameProfile'>&Partial<Pick<World,'schemaVersion'>>,pawn:Pawn):number=>world.gameProfile&&(isColonist(pawn)||Number(world.schemaVersion)>=313&&!!pawn.prisoner)?difficultyValues347(world)?.colonistMoodOffset??0:0;
/** Current Core player-faction multiplier applies when an exposed wound
 * reaches its infection deadline, not when the original wound is received. */
export const playerInfectionFactor=(world:Pick<World,'gameProfile'>,pawn:Pawn):number=>world.gameProfile&&isColonist(pawn)?difficultyValues347(world)?.playerPawnInfectionChanceFactor??1:1;
/** The profile's playerPawnInfectionChanceFactor for a caravan member; 1 without a profile. */
export const profileInfectionFactor347=(world:ProfileWorld):number=>difficultyValues347(world)?.playerPawnInfectionChanceFactor??1;
/** Core foodPoisonChanceFactor; 1 without a profile. */
export const foodPoisonFactor347=(world:ProfileWorld):number=>difficultyValues347(world)?.foodPoisonChanceFactor??1;
/** Core scariaRotChance; undefined without a profile (no current difficulty). */
export const scariaRotChance347=(world:ProfileWorld):number|undefined=>difficultyValues347(world)?.scariaRotChance;
/** Core deepDrillInfestationChanceFactor (schema 580); 0 (never) without a profile. */
export const deepDrillInfestationFactor580=(world:ProfileWorld):number=>difficultyValues347(world)?.deepDrillInfestationChanceFactor??0;
/** Core enemyDeathOnDownedChanceFactor; 1 without a profile. */
export const enemyDeathOnDownedFactor347=(world:ProfileWorld):number=>difficultyValues347(world)?.enemyDeathOnDownedChanceFactor??1;
/** Core ResearchManager.ResearchPerformed: researchSpeedFactor. */
export const researchSpeedFactor347=(world:ProfileWorld):number=>difficultyValues347(world)?.researchSpeedFactor??1;
/** Core Plant.YieldNow: cropYieldFactor (every plant def is affected). */
export const cropYieldFactor347=(world:ProfileWorld):number=>difficultyValues347(world)?.cropYieldFactor??1;
/** Core BuildingProperties.EffectiveMineableYield: RoundToInt(yield x mineYieldFactor). */
export function effectiveMineableYield347(world:ProfileWorld,mineableYield:number):number {
  const factor=difficultyValues347(world)?.mineYieldFactor??1;
  if(factor===1)return mineableYield;
  const value=Math.fround(Math.fround(mineableYield)*Math.fround(factor)),lower=Math.floor(value),fraction=value-lower;
  // Mathf.RoundToInt rounds a half to the even integer.
  return fraction<.5?lower:fraction>.5?lower+1:lower%2===0?lower:lower+1;
}
/** Core StoryWatcher_Adaptation: adaptationGrowthRateFactorOverZero. */
export const adaptationGrowthFactor347=(world:ProfileWorld):number=>difficultyValues347(world)?.adaptationGrowthRateFactorOverZero??CORE_DIFFICULTIES_646['adventure-story'].adaptationGrowthRateFactorOverZero;
/** Difficulty.friendlyFireChanceFactor: .40 for every preset and the historical camp; a Custom difficulty may set it. */
export const friendlyFireFactor=(world:Pick<World,'gameProfile'>):number=>difficultyValues347(world)?.friendlyFireChanceFactor??.4;

/** Map generation of camps, battlefields and quest maps under any admitted
 * ordinary profile (not the tutorial). Before, only Cassandra AdventureStory
 * was admitted, so a caravan ambush under Phoebe or another difficulty stalled
 * the game on its pending battlefield. */
export const ordinaryMapProfile565=(p:GameProfile|undefined):boolean=>supportedCoreProfile347(p)&&p!.storyteller!=='tutor';
/** DifficultyDef.nomadicMineableResourcesFactor: Peaceful 1, Easy 0.75, the others 0.5. */
export const nomadicMineableFactor565=(p:GameProfile|undefined):number=>p?(p.difficulty==='custom'?p.customDifficulty646?.nomadicMineableResourcesFactor??.5:CORE_DIFFICULTIES_646[p.difficulty]?.nomadicMineableResourcesFactor??.5):.5;
