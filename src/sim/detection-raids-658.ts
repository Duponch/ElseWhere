import {launchForcedRaid658} from './raids.ts';
import {enableCassandraRaids} from './cassandra-raids.ts';
import {detectionCountdown658,type CampPressure260} from './camp-pressure-state-260.ts';
import {raidFamilyOfFaction331} from './raid-factions-331.ts';
import {VerseRand,hashCombineInt} from './verse-rand.ts';
import type {World} from './types.ts';
import type {CampaignState,WorldMapRecord} from './world-map-state.ts';
import type {ItemStash263} from './world-sites-state-263.ts';

/** Schema 658: TimedDetectionRaids of the maps where a caravan attacks or
 * visits a place. Core starts the countdown when the map is generated:
 * Settlement.PostMapGenerate gives four days, Site.PostMapGenerate the longest
 * duration of its parts, times 0.85 to 1.15. Later visits of the same map keep
 * the countdown that runs; the map's removal ends it. */
export const SETTLEMENT_DETECTION_CORE_658=240000;
/** SitePartDef.forceExitAndRemoveMapCountdownDurationDays (Data/Core/Defs/Sites). */
export const SITE_DETECTION_DAYS_658=Object.freeze({default:4,'precious-lump':11,'downed-refugee':16,'prisoner-joiner':6});
/** MapParentTuning.SiteDetectionCountdownMultiplier. */
export const SITE_DETECTION_FACTOR_658=[.85,1.15] as const;

export function siteDetectionDays658(site:ItemStash263):number {
 return Math.max(SITE_DETECTION_DAYS_658.default,site.mineral412?SITE_DETECTION_DAYS_658['precious-lump']:0,site.rescue447?SITE_DETECTION_DAYS_658[site.rescue447.kind]:0);
}
/** The stream of one map's countdown, apart from the campaign's. */
const stream=(seed:number,mapId:number)=>new VerseRand(hashCombineInt(hashCombineInt(seed|0,mapId),0x658));
/** The countdown of a map just generated; the escape ship has none in Core. */
export function bornDetection658(seed:number,mapId:number,core:number,kind:'foreign-settlement'|'battlefield'|ItemStash263):CampPressure260|undefined {
 const random=stream(seed,mapId);
 if(typeof kind!=='object')return detectionCountdown658(core,SETTLEMENT_DETECTION_CORE_658,random);
 if(kind.escapeShip419)return;
 const days=Math.fround(siteDetectionDays658(kind)*random.rangeFloat(...SITE_DETECTION_FACTOR_658));
 return detectionCountdown658(core,Math.round(days*60000),random);
}
/** SettlementDefeatUtility.CheckDefeated: while its faction holds another base
 * the countdown goes on, already told; without one nobody comes any more. */
export function settlementDefeatedDetection658(record:WorldMapRecord,otherBase:boolean):void {
 if(!record.campPressure)return;
 if(!otherBase){delete record.campPressure;return;}
 record.campPressure={...record.campPressure,notifyAtCore:null,alert:false,raidsSent:0};
}
/** TimedDetectionRaids.RaidFaction: the place's own faction, or the mechanoids. */
export function detectionRaidFaction658(root:CampaignState,record:WorldMapRecord):number|undefined {
 const target=record.target263,own=target?.kind==='foreign-settlement'?target.factionId
  :target?.kind==='quest-site'?root.worldSites263?.entries.find(s=>s.id===target.siteId)?.factionId??undefined:record.battlefield261?.factionId??undefined;
 if(own!==undefined&&own!==root.worldFactions?.playerFactionId&&raidFamilyOfFaction331(root as unknown as World,own)!==undefined)return own;
 return root.worldFactions?.factions.find(f=>f.def==='Mechanoid')?.id;
}
/** IncidentDefOf.RaidEnemy with its faction already chosen: the strategies,
 * the arrivals and the goods of a home raid, on this map. The calendar it
 * needs is made with the first raid and never draws one by itself. */
export function launchDetectionRaid658(root:CampaignState,record:WorldMapRecord,map:World,points:number):boolean {
 const faction=detectionRaidFaction658(root,record);if(faction===undefined||!map.gameProfile)return false;
 if(!map.raids)enableCassandraRaids(map,true);
 return launchForcedRaid658(map,points,faction);
}
/** The faction as a complement: « de la Tribu X », « de mécanoïdes ». */
export function worldFactionPlural658(root:CampaignState,id:number|undefined):string {
 const faction=root.worldFactions?.factions.find(f=>f.id===id);
 return !faction||faction.def==='Mechanoid'?'de mécanoïdes':`de ${faction.name}`;
}
