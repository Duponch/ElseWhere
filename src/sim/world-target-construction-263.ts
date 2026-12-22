import {generateRescueSiteMap447} from './rescue-site-map-447.ts';
import {isSchema263OrLater} from '../sim/schema-compatibility-257.ts';
import {generateSettlementBase651,SETTLEMENT_SEED_PART_651} from './settlement-base-651.ts';
import {SETTLEMENT_POINTS_651,draftMortarCrew651,draftSettlementPeople651} from './settlement-people-651.ts';
import {draftForeignRoster261} from './caravan-foreign-roster-261.ts';
import {generateItemStashStorage400263,ITEM_STASH_STORAGE_SEED_PART_263} from './item-stash-storage-263.ts';
import {populateWorldTargetDefenders263} from './world-target-defence-263.ts';
import {prepareSettlementInhabitants263} from './settlement-inhabitants-263.ts';
import {constructSiteOutpost400263,type SiteOutpostBuilt263} from './world-site-outpost-263.ts';
import {generateMineralLump412} from './mineral-site-412.ts';
import {generateEscapeShip419} from './escape-ship-map-419.ts';
import type {World} from './types.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {AncientRect256} from './local-ancient-placement-256.ts';

export type WorldTargetConstruction263=Readonly<{dimensions:Readonly<{width:number;height:number}>}&(
 {kind:'foreign-settlement';settlementId:number;factionId:number}|{kind:'quest-site';siteId:number;factionId:number|null})>;
export interface WorldTargetGenerated263 {
 readonly context:WorldTargetConstruction263;readonly storage:AncientRect256;
 readonly inhabitantIds:readonly number[];readonly recalled?:ReturnType<typeof prepareSettlementInhabitants263>;
 readonly outpost?:SiteOutpostBuilt263;
 readonly escapeReactorId419?:number;
}
export const worldTargetSeedPart263=(context:WorldTargetConstruction263)=>context.kind==='foreign-settlement'?SETTLEMENT_SEED_PART_651:ITEM_STASH_STORAGE_SEED_PART_263;
/** Exact target binding and map dimensions, before any generation allocation.
 * The campaign supplies real shared registry references, never a fabricated
 * world object or a target hidden in the historical Camp context. */
export function worldTargetConstructionReason263(c:Pick<World,'worldFactions'|'worldSites263'>&{schemaVersion:number},target:WorldTargetConstruction263,tile:number,size:number):string|undefined {
 if(!isSchema263OrLater(Number(c.schemaVersion))||!target||target.dimensions.width!==size||target.dimensions.height!==size||![200,225,250,275,300,325].includes(size))return 'Actual263 target/campaign dimensions required';
 if(target.kind==='foreign-settlement')return c.worldFactions?.settlements.some(s=>s.id===target.settlementId&&s.tile===tile&&s.factionId===target.factionId&&s.factionId!==c.worldFactions!.playerFactionId&&(!s.attack263||s.attack263.mapId===null))?undefined:'Actual unspawned foreign settlement required';
 return c.worldSites263?.entries.some(s=>s.id===target.siteId&&s.kind==='item-stash'&&!s.closed&&s.tile===tile&&s.factionId===target.factionId&&s.mapId===null)?undefined:'Actual unspawned ItemStash holder required';
}
/** This is a composition phase of the existing complete local generator,
 * called after terrain/roads and before plants, animals and fog. Private
 * candidates are discarded in full on failure; no source owner is written. */
export function constructWorldTarget400263(w:World,target:WorldTargetConstruction263,usedRects:AncientRect256[],random:WorldGenerationRandom):WorldTargetGenerated263 {
 if(target.kind==='quest-site'){
  const site=w.worldSites263!.entries.find(s=>s.id===target.siteId)!;
  if(site.kind!=='item-stash')throw Error('Actual Site kind changed');
  if(site.rescue447)return {context:target,storage:generateRescueSiteMap447(w,site,usedRects,random),inhabitantIds:[]};
  if(site.escapeShip419){
   const ship=generateEscapeShip419(w,usedRects,random);
   return {context:target,storage:ship.storage,inhabitantIds:[],escapeReactorId419:ship.reactorId};
  }
  const storage=site.mineral412?generateMineralLump412(w,site.mineral412,usedRects,random):generateItemStashStorage400263(w,target.factionId,usedRects,random);
  return {context:target,storage,inhabitantIds:[]};
 }
 const settlement=w.worldFactions!.settlements.find(s=>s.id===target.settlementId)!,old=settlement.attack263,source={kind:'foreign-settlement' as const,settlementId:target.settlementId};
 // Schema 651: the base is Core's (GenStep_Settlement, base-gen-symbols-651.ts).
 if(old){
  // Core keeps the inhabitants of a base whose map was left: the same people
  // come back to a base built anew, the mortars manned by the first of them.
  const layout=generateSettlementBase651(w,target.settlementId,target.factionId,old.inhabitantIds.length,usedRects,random),posts=layout.mortars.slice(0,Math.max(0,old.inhabitantIds.length-1));
  const cells=[...posts.map(m=>m.cell),...layout.groupCells],recalled=prepareSettlementInhabitants263(w.worldPawns!,old.inhabitantIds,target.factionId,w.tick,w.width,cells);
  if(recalled.people.length)populateWorldTargetDefenders263(w,source,target.factionId,{people:recalled.people,items:recalled.items,nextId:w.nextId},cells,layout.center,recalled.people.slice(0,posts.length).map((p,i)=>({pawnId:p.id,structureId:posts[i]!.structureId})));
  w.packed.push(...recalled.packed);
  return {context:target,storage:layout.rect,inhabitantIds:recalled.ids,recalled};
 }
 // SymbolResolver_Settlement: 1150 to 1600 points of the faction's Settlement group.
 const points=random.float(...SETTLEMENT_POINTS_651),stream={rng:(random.integerValue()>>>0)||1};
 const roster=draftSettlementPeople651(w,target.factionId,points,stream)??draftForeignRoster261(w,'combat',target.factionId,points,stream.rng);
 if(!roster)throw Error('Actual current foreign inhabitants producer refused');w.nextId=roster.nextId;
 const layout=generateSettlementBase651(w,target.settlementId,target.factionId,roster.people.length,usedRects,random);
 const crew=draftMortarCrew651(w,target.factionId,layout.mortars.length,{rng:(random.integerValue()>>>0)||1});if(crew)w.nextId=crew.nextId;
 const people=[...roster.people,...crew?.people??[]],cells=[...layout.groupCells,...layout.mortars.map(m=>m.cell)];
 populateWorldTargetDefenders263(w,source,target.factionId,{people,items:[...roster.items,...crew?.items??[]],nextId:w.nextId},cells,layout.center,(crew?.people??[]).map((p,i)=>({pawnId:p.id,structureId:layout.mortars[i]!.structureId})));
 return {context:target,storage:layout.rect,inhabitantIds:people.map(p=>p.id)};
}
/** Separate actual Outpost seed/phase, after the shared real storage400. */
export function constructWorldSiteOutpost400263(w:World,generated:WorldTargetGenerated263,usedRects:AncientRect256[],random:WorldGenerationRandom):WorldTargetGenerated263 {
 const context=generated.context;if(context.kind!=='quest-site')return generated;
 const site=w.worldSites263?.entries.find(s=>s.id===context.siteId);
 if(site?.kind!=='item-stash'||site.threat.kind!=='outpost')return generated;
 return {...generated,outpost:constructSiteOutpost400263(w,site,generated.storage,usedRects,random)};
}
