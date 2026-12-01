import {campaignAuthority} from './secondary-site-context.ts';
import {registeredMapId} from './world-map-context.ts';
import {structureById} from './structure-navigation.ts';
import {siteTile263} from './world-site-producer-263.ts';
import {healthRandom} from './health.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {LOCAL_ORE_ROWS_256,localRoundEven256,type LocalOre256} from './local-ore-scattering-256.ts';
import type {World,CommandResult} from './types.ts';
import type {ItemStash263,ItemStashThreat263} from './world-sites-state-263.ts';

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

/** It owns a deposit before anyone enters, never already harvested stacks. */
export function discoverMineralSite412(world:World,ore:LocalOre256):ItemStash263|undefined {
 const root=campaignAuthority(world),registry=root.worldSites263,planet=root.planet;
 if(world.schemaVersion<412||planet?.revision!==3||!registry||registry.entries.length>=4096||!root.worldFactions)return;
 const home=root.worldMaps?.sites.find(s=>s.id===registeredMapId(world));
 const origin=home?.tile??planet.homeTile,stream={rng:world.rng},draw=()=>healthRandom(stream);
 const tile=siteTile263(root,origin,draw,true);
 if(tile===undefined)return;
 let threat:ItemStashThreat263={kind:'none'};
 if(world.gameProfile?.storyteller!=='tutor'&&draw()<.5){
  // The geographic-site producer already instantiates these physical threats.
  const kinds=['ambush-edge','ambush-hidden','manhunters','sleeping-mechanoids'] as const;
  threat={kind:kinds[Math.floor(draw()*kinds.length)]!,points:Math.min(10000,300+world.pawns.length*50)};
 }
 const core=root.tick*10;
 const site:ItemStash263={kind:'item-stash',id:registry.nextId,tile,factionId:null,createdAtCore:core,mapId:null,
  expiresAtCore:core+30*60_000,heldAtCore:core,items:[],threat,mineral412:ore};
 registry.entries.push(site);registry.nextId++;world.rng=stream.rng;
 return site;
}

export function scanOreDepositSize412(ore:LocalOre256,value:number):number {
 const found=LOCAL_ORE_ROWS_256.find(row=>row.id===ore)!;
 return Math.max(1,localRoundEven256(value/(found.yield*found.value)));
}
