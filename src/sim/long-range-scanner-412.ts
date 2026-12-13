import {campaignAuthority} from './secondary-site-context.ts';
import {registeredMapId} from './world-map-context.ts';
import {structureById} from './structure-navigation.ts';
import {siteTile263} from './world-site-producer-263.ts';
import {healthRandom} from './health.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {LOCAL_ORE_ROWS_256,localRoundEven256,type LocalOre256} from './local-ore-scattering-256.ts';
import type {World,CommandResult} from './types.ts';
import type {ItemStash263} from './world-sites-state-263.ts';
import {chooseQuestSiteParts,distantFightPoints,questPartRandom,questThreatRecord} from './quest-site-parts.ts';
import {sendLetter352} from './letters-352.ts';

/** LongRangeMineralScannerLump: the scanner's slate has no points. */
export const MINERAL_LUMP_SLATE_POINTS=0;
/** QuestNode_ViolentQuestsAllowed sets siteThreatChance to this. */
export const MINERAL_LUMP_THREAT_CHANCE=.5;
/** QuestNode_WorldObjectTimeout delay, disabled once the map is generated. */
export const MINERAL_LUMP_TIMEOUT_DAYS=30;

export const SCAN_ORES_412=['gold','silver','steel','plasteel','machinery','uranium','jade'] as const;
export interface ScannerTargetCommand412 {type:'scanner-target412';structureId:number;ore:LocalOre256}
export const isScanOre412=(ore:unknown):ore is LocalOre256=>typeof ore==='string'&&(SCAN_ORES_412 as readonly string[]).includes(ore);
export const scanOreLabel412=(ore:LocalOre256)=>ITEM_DEFINITIONS[ore==='machinery'?'component':ore].label;
export function applyScannerTarget412(world:World,command:ScannerTargetCommand412):CommandResult {
 const s=structureById(world,command.structureId);
 if(world.schemaVersion<412||s?.kind!=='long-range-scanner'||typeof s.factionId==='number'||!isScanOre412(command.ore))
  return {ok:false,code:'invalid-command',reason:'Sélectionnez un scanner minéral et un minerai admissible.'};
 (s.deepScanner??={daysWorking:0}).target412=command.ore;
 return {ok:true};
}

export function mineralScannerHasWorld412(world:World):boolean {
 const root=campaignAuthority(world);
 return root.planet?.revision===3&&!!root.worldSites263&&!!root.worldFactions;
}

/** CompLongRangeMineralScanner.DoFind, then the LongRangeMineralScannerLump
 * quest. The scanner's slate carries map, mineral and worker but no points:
 * Util_AdjustPointsForDistantFight reads the absent value as zero, so the
 * site's threat budget is the curve's floor. The tile is the existing
 * near-mode adaptation of TileFinder; Core's TestRun before the run is not
 * replayed, both share the world stream here. The quest letter is Core's
 * PositiveEvent; its title and text are French adaptations. */
export function discoverMineralSite412(world:World,ore:LocalOre256,workerName?:string):ItemStash263|undefined {
 const root=campaignAuthority(world),registry=root.worldSites263,planet=root.planet,factions=root.worldFactions;
 if(world.schemaVersion<412||planet?.revision!==3||!registry||registry.entries.length>=4096||!factions)return;
 const home=root.worldMaps?.sites.find(s=>s.id===registeredMapId(world));
 const origin=home?.tile??planet.homeTile,stream={rng:world.rng},draw=()=>healthRandom(stream);
 const points=distantFightPoints(MINERAL_LUMP_SLATE_POINTS);
 const tile=siteTile263(root,origin,draw,true);
 if(tile===undefined)return;
 // QuestNode_ViolentQuestsAllowed: every Elsewhere difficulty allows them.
 const parts=chooseQuestSiteParts(factions,points,MINERAL_LUMP_THREAT_CHANCE,questPartRandom(draw));
 if(!parts)return;
 const core=root.tick*10;
 const site:ItemStash263={kind:'item-stash',id:registry.nextId,tile,factionId:parts.factionId,createdAtCore:core,mapId:null,
  expiresAtCore:core+MINERAL_LUMP_TIMEOUT_DAYS*60_000,heldAtCore:core,items:[],threat:questThreatRecord(parts),mineral412:ore};
 registry.entries.push(site);registry.nextId++;world.rng=stream.rng;
 sendLetter352(world,{cls:'positive',title:mineralLumpQuestName(site),text:mineralLumpLetterText(site,workerName)});
 return site;
}

/** Core quest names vary by grammar; Elsewhere picks one adapted form per
 * site so that the letter and the quests tab agree. */
const ofOre=(ore:LocalOre256)=>{const label=scanOreLabel412(ore).toLowerCase();return /^[aeiouyh]/.test(label)?'d’'+label:'de '+label;};
export function mineralLumpQuestName(site:Pick<ItemStash263,'id'|'mineral412'|'sourceQuest580'>):string {
 if(site.sourceQuest580)return site.sourceQuest580.title;
 const ore=site.mineral412??'gold',label=scanOreLabel412(ore);
 const forms=[`Gisement ${ofOre(ore)}`,`Filon ${ofOre(ore)}`,`${label} repéré`,`Le gisement ${ofOre(ore)}`,`${label} lointain`];
 return forms[site.id%forms.length]!;
}
/** PreciousLumpHostileThreat appears when the site's threat points exceed zero. */
export const mineralLumpThreatened=(site:Pick<ItemStash263,'threat'>):boolean=>site.threat.kind!=='none'&&site.threat.points>0;
export function mineralLumpLetterText(site:ItemStash263,workerName?:string):string {
 const ore=site.mineral412??'gold';
 return `Grâce au scanner minéral à longue portée, ${workerName??'un colon'} a repéré un gisement ${ofOre(ore)} non loin de la colonie.\n\n`
  +`Il ne restera pas longtemps : d’autres l’extrairont d’ici ${MINERAL_LUMP_TIMEOUT_DAYS} jours si nous ne le faisons pas.`
  +(mineralLumpThreatened(site)?'\n\nLe scanner capte aussi de l’activité autour du gisement, probablement hostile.':'');
}
/** The WorldObjectTimeout letter (NeutralEvent) before the quest fails. */
export function mineralLumpExpiredLetter(site:ItemStash263):{title:string;text:string} {
 const name=mineralLumpQuestName(site);
 return {title:`Quête expirée : ${name}`,text:`D’autres ont extrait le gisement ${ofOre(site.mineral412??'gold')}. La quête « ${name} » a expiré.`};
}

export function scanOreDepositSize412(ore:LocalOre256,value:number):number {
 const found=LOCAL_ORE_ROWS_256.find(row=>row.id===ore)!;
 return Math.max(1,localRoundEven256(value/(found.yield*found.value)));
}
