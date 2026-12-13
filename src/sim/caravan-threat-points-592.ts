/** Schema 592: the points of a caravan incident, as Core's storyteller makes
 * them (StorytellerComp_CategoryIndividualMTBByBiome, then
 * StorytellerUtility.DefaultParmsNow for the incident's category).
 *
 * - Ambush and ManhunterAmbush are ThreatBig, CaravanDemand ThreatSmall and
 *   CaravanMeeting Misc: all need points, DefaultThreatPointsNow(caravan),
 *   drawn after the incident's MTB succeeds and before CanFireNow.
 * - Caravan.PlayerWealthForStoryteller: 0.7 x the equipment, apparel and
 *   inventory of every caravan pawn plus the MarketValue of the player's
 *   pawns, people and animals (pawn-market-value.ts); Elsewhere counts the
 *   caravan's goods and packed furniture as its inventory.
 * - Free colonists by the wealth curve, lerped 65 % toward their health;
 *   animals able to learn Release add 0.08 x combat power, x 0.7 for a
 *   caravan; then x CaravanPointsRandomFactorRange (0.7 to 0.9), adaptation,
 *   threat scale and days passed, clamped as for a map.
 * - IncidentWorker_CaravanDemand then multiplies its points by 1 to 1.7;
 *   ManhunterAmbush takes 0.75 of them (caravan-manhunter-261.ts);
 *   CaravanMeeting's guards take TraderCaravanUtility.GenerateGuardPoints,
 *   550 to 999. */
import {isColonist} from './affiliation.ts';
import {animalThreatPoints329} from './animal-threat-points-329.ts';
import {knownPileValue} from './colony-wealth.ts';
import {humanMarketValue,livingAnimalMarketValue} from './pawn-market-value.ts';
import {threatModifiers382} from './game-profile.ts';
import type {AwayGroup} from './group-capture.ts';
import {healthRandom} from './health.ts';
import {structureRoomMarketValue} from './room-market-value.ts';
import {SCHEMA_592} from './schema-592.ts';
import {computeThreatPoints,summaryHealthPercent,type ThreatPointsResult} from './threat-points.ts';
import type {CampaignState} from './world-map-state.ts';

const f=Math.fround;
export const caravanThreatPoints592On=(root:CampaignState):boolean=>Number(root.schemaVersion)>=SCHEMA_592;
/** Verse Rand.Range(float min, float max): Value x (max - min) + min, in float. */
const range=(random:{rng:number},min:number,max:number):number=>f(f(f(healthRandom(random))*f(f(max)-f(min)))+f(min));

/** Caravan.PlayerWealthForStoryteller: the MarketValue of what each member
 * carries (a corpse while it is fresh, at this tick) and of the player's pawns. */
export function caravanWealthForStoryteller592(g:AwayGroup,version:number,tick?:number):number {
 let sum=0;
 for(const pile of g.items){const value=knownPileValue(pile,version,tick);if(value!==undefined)sum+=value;}
 for(const p of g.members)if(isColonist(p)&&!p.prisoner&&p.state!=='dead'&&!p.health?.death)sum+=humanMarketValue(p);
 for(const a of g.animalOwners?.members??[])sum+=livingAnimalMarketValue(a)??0;
 for(const pack of g.packed??[]){
  try{sum+=structureRoomMarketValue(pack.building);}catch(error){if(!(error instanceof RangeError))throw error;}
 }
 return sum*.7;
}
/** DefaultThreatPointsNow(caravan): one draw, the random factor. */
export function caravanThreatPoints592(root:CampaignState,g:AwayGroup,random:{rng:number}):number {
 return caravanThreatPointsDetail592(root,g,random).points;
}
/** The same calculation with its terms, before and after the minimum. */
export function caravanThreatPointsDetail592(root:CampaignState,g:AwayGroup,random:{rng:number}):ThreatPointsResult {
 const version=Number(root.schemaVersion);
 const people=g.members.filter(p=>isColonist(p)&&!p.prisoner&&p.state!=='dead'&&!p.health?.death);
 let animals=0;for(const a of g.animalOwners?.members??[])animals+=animalThreatPoints329(a,version)*.7;
 const randomFactor=range(random,.7,.9);
 // Core's adaptation is global; Elsewhere keeps it on the home map.
 const economy='economy'in root?root.economy:undefined;
 return computeThreatPoints({timeFactorWholeDays:true,animalPoints:animals,randomFactor,knownWealth:caravanWealthForStoryteller592(g,version,root.tick),freeColonists:people.length,
  colonistHealthSum:people.reduce((n,p)=>n+(p.health?summaryHealthPercent(p.health):1),0),elapsedDays:root.tick/6000,adaptationDays:economy?.adaptationDays??0,
  seedBucket:Math.floor(root.tick/250),difficulty:threatModifiers382(root)});
}
/** IncidentWorker_CaravanDemand.IncidentPointsFactorRange (1 to 1.7). */
export const caravanDemandPoints592=(points:number,random:{rng:number}):number=>points*range(random,1,1.7);
/** TraderCaravanUtility.GenerateGuardPoints: Rand.Range(550, 1000), an integer. */
export const caravanGuardPoints592=(random:{rng:number}):number=>550+Math.floor(healthRandom(random)*450);
