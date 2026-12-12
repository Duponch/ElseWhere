/** Schema 580: the captive who wants to join (PrisonerWillingToJoin) is born
 * as Core's PawnKind Slave with its gear (PrisonerWillingToJoinQuestUtility.
 * GeneratePrisoner: faction = the captor, request tile = the Site tile,
 * forceAddFreeWarmLayerIfNeeded, allowFood). GenerateInitialHediffs (tech
 * hediffs 0.03, Poor) precedes GenerateGearFor: IndustrialBasic apparel of
 * quality Poor and wear 0.2~0.8, 20 pemmicans (invNutrition 1), the combat
 * drug Value at chance zero, and no weapon (no weaponTags: no draw at all).
 * Schema 588: its addictions (chemicalAddictionChance 0.05, the captor's
 * technology) are drawn before the gear on a private stream of their own, and
 * GiveDrugsIfAddicted adds their doses after the pemmicans; the captive now
 * satisfies that need (captive-chemical-need-588.ts). */
import type {MaterialPile,Pawn,World} from './types.ts';
import type {CampaignState} from './world-map-state.ts';
import type {VillagerApparelEnvironment53} from './assist-villager-apparel-53.ts';
import type {WorldFactionDef256} from './world-faction-catalog.ts';
import {WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import {combatApparelEnvironment490} from './combat-gear-570.ts';
import {equipCivilian575} from './civilian-gear-575.ts';
import {visitorRandom} from './visitor-state.ts';
import {calendarTick} from './calendar.ts';
import {initialSnowTwelfthMean256} from './initial-snow-256.ts';
import {geographicLongitudeOffsetCore256,geographicPlanetClimateDefinition256,TICKS_PER_YEAR} from './site-climate.ts';
import {suspendHeldRescueFood580} from './prisoner-joiner-held-580.ts';
import {captiveAddictionDoses588,captiveBirthRandom588,drawCaptiveAddictions588,isCaptiveChemical588} from './captive-addictions-588.ts';

/** Core TechLevel.Neolithic. */
const NEOLITHIC_580=2;

/** ApparelWarmthNeededNow with request.Tile: the current and next twelfths
 * of the Site tile, at its own local date (the home's calendar shifted by the
 * two tiles' longitude offsets, as a temporary map's climate is). Without a
 * geographic planet it falls back to the player's map climate when it is a
 * revision-4 climate, else to Core's default of 21 °C and any season.
 * The captor's tech level chooses the free warm layer catalogue
 * (CorrectFactionForApparel on HomeFaction). */
export function slaveApparelEnvironment580(root:Pick<CampaignState,'planet'>,home:World,tile:number,captorDef:WorldFactionDef256):VillagerApparelEnvironment53 {
 const planet=root.planet,climate=home.climate;
 let environment:VillagerApparelEnvironment53;
 if(planet?.revision===3&&climate?.revision===4){
  const definition=geographicPlanetClimateDefinition256(planet,tile);
  const local=calendarTick(home)+(geographicLongitudeOffsetCore256(definition.longitude)-geographicLongitudeOffsetCore256(climate.definition.longitude))/10;
  const year=((local%TICKS_PER_YEAR)+TICKS_PER_YEAR)%TICKS_PER_YEAR,twelfth=Math.floor(year/(TICKS_PER_YEAR/12));
  environment={twelfthTemperatures:[initialSnowTwelfthMean256(definition,twelfth),initialSnowTwelfthMean256(definition,(twelfth+1)%12)]};
 }else environment={...combatApparelEnvironment490(home)};
 if(WORLD_FACTION_TECH_LEVEL_259[captorDef]===NEOLITHIC_580)environment.neolithicHome580=true;
 return environment;
}
/** The captive's private gear stream, the same form as the downed refugee's
 * (schema 576): the quest's Verse stream does not move. */
export function prisonerJoinerGearStream580(campaignSeed:number,pawnId:number):()=>number {
 const state={rng:(campaignSeed^Math.imul(pawnId,0x9e3779b1)^0x0580c4a7)>>>0||1};
 return ()=>visitorRandom(state);
}
/** GenerateGearFor of the Slave, on the home map that births it; its food
 * is then suspended at the Site's holding frontier. */
export function equipPrisonerJoiner580(root:Pick<CampaignState,'planet'>,home:World,pawn:Pawn,nextId:number,campaignSeed:number,tile:number,captorDef:WorldFactionDef256,heldTick:number):{piles:MaterialPile[];nextId:number} {
 const tech=WORLD_FACTION_TECH_LEVEL_259[captorDef];
 const chemical=isCaptiveChemical588(home.schemaVersion)&&tech>=2&&tech<=5?(random=>({random,addictions:drawCaptiveAddictions588(pawn,'Slave',random,tech,heldTick)}))(captiveBirthRandom588(prisonerJoinerAddictionStream588(campaignSeed,pawn.id))):undefined;
 const gear=equipCivilian575(home,pawn,'slave',nextId,prisonerJoinerGearStream580(campaignSeed,pawn.id),slaveApparelEnvironment580(root,home,tile,captorDef));
 let next=gear.nextId;
 const piles=chemical?[...gear.piles,...captiveAddictionDoses588(pawn,chemical.random,chemical.addictions,tech,heldTick,()=>next++)]:gear.piles;
 suspendHeldRescueFood580(piles,heldTick);
 return {piles,nextId:next};
}
/** Schema 588: the captive's private addiction stream (GenerateInitialHediffs
 * precedes GenerateGearFor), distinct from its gear stream. */
export function prisonerJoinerAddictionStream588(campaignSeed:number,pawnId:number):()=>number {
 const state={rng:(campaignSeed^Math.imul(pawnId,0x9e3779b1)^0x0588ad1c)>>>0||1};
 return ()=>visitorRandom(state);
}
