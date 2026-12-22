import {CHEMREACTOR_SPAWN_641} from '../../sim/special-buildings-data-641.ts';
import {isSarcophagusSchema561} from '../../sim/sarcophagus-561.ts';
import {additionalStuff553} from '../../sim/stuff-buildings-553.ts';
import {metalFlakHelmetFromCoreStuff503} from '../../sim/metal-flak-helmet-503.ts';
import {metalKnifeFromCoreStuff502} from '../../sim/metal-knife-content-502.ts';
import {isAnimalBedKind440} from '../../sim/animal-bed-kinds-440.ts';
import {emptyGeographicLandscape256} from '../../sim/generation.ts';
import {geographicLocalSite256} from '../../sim/site-geographic-256.ts';
import {captureLocalMap,registeredMap,sharedCampaignData} from '../../sim/world-map-context.ts';
import {initializeGeographicRenewal262} from '../../sim/geographic-renewal-state-262.ts';
import {initializeActualWildFlora256} from '../../sim/wild-plant-actual-runtime-256.ts';
import {initializeGeographicSnowSurface256} from '../../sim/snow-surface.ts';
import {ensureFireState} from '../../sim/fire-rules.ts';
import {adoptFluIncidents} from '../../sim/flu-incidents.ts';
import {validateWorld} from '../../sim/serialization.ts';
import {newCorePathBudget297} from '../../sim/core-path-budget-297.ts';
import {createDeteriorationState} from '../../sim/deterioration-content.ts';
import {newBreakdownCalendar} from '../../sim/breakdowns.ts';
import {createApparelWearCalendar} from '../../sim/apparel-renewal.ts';
import type {ItemStash263} from '../../sim/world-sites-state-263.ts';
import {isWallAttachment} from '../../sim/wall-torch-413.ts';
import {isIedTrapKind357} from '../../sim/ied-traps-357.ts';
import type {WeaponItem} from '../../sim/equipment-rules.ts';
import {readWeaponBiocode495,adoptWeaponBiocode495,mergeWeaponBiocodes495,finalizeWeaponBiocodes495} from './import-weapon-biocoding-495.ts';
import {maxShieldEnergy396,SHIELD_BELT_396} from '../../sim/shield-belt-content-396.ts';
import {isConduitKind} from '../../sim/conduit-kinds-382.ts';
/** Converts a read RimWorld save into an Elsewhere World at the current
 * schema, with no new field: what Elsewhere cannot hold is adapted or left
 * out, and every such case is counted in the notes. */
import type {World,Structure,Cell,Tile,StockpileCell,GrowingZone,MaterialPile,Pawn,StructureKind,StorageFilters,MaterialKind} from '../../sim/types.ts';
import {saveCompatibility,decodeDefGrid,readThing,type RwsSave,type RwsThing,type RwsMap} from './rws-save.ts';
import {items as listItems,text,num,at,child,type XmlNode} from './xml.ts';
import {savedBytes} from './bytes.ts';
import {importArt391,importWeaponArt561} from './import-art.ts';
import {ImportNotes} from './notes.ts';
import {isDropped,lookup,mappingStatus} from './mapping.ts';
import {TERRAIN_MAP,ROOF_MAP,ROCK_MAP,COMPRESSED_CHUNKS,type TerrainSpec,type RockSpec} from './map-terrain.ts';
import {PLANT_MAP,DEAD_PLANT_MAP,zonePlant} from './map-plants.ts';
import {effectiveCore297} from '../../sim/core-phase-297.ts';
import {isMortarShell404,MORTAR_BARREL_SHOTS_404} from '../../sim/mortar-shells-404.ts';
import {newFoamTurret406} from '../../sim/foam-turret-406.ts';
import {newMortar404} from '../../sim/mortar-404.ts';
import {BUILDING_MAP,CONSTRUCTION_NOTE,type BuildingSpec} from './map-buildings.ts';
import {ITEM_MAP,STUFF_MAP,APPAREL_MAP,WEAPON_MAP,QUALITY_MAP} from './map-items.ts';
import {RESEARCH_MAP,STORAGE_PRIORITY,ZONE_MAP,AREA_MAP} from './map-colony.ts';
import {createBaseWorld} from './base-world.ts';
import {RwsLocalCoordinates,placeRwsFootprint,orientGeneratedImportBase} from './local-coordinates.ts';
import {ABSENT_ROTATION_FRONT_NOTE,FREE_FRONT_KINDS,faceAbsentRotationToRoom} from './absent-rotation-front.ts';
import {RoomFront} from '../../sim/room-front.ts';
import {importNaturalGeysers,admitImportedStructureOwner,importBuildingSnapshot,restoreImportedPowerState,importDeferredBuildingState} from './convert-building-state.ts';
import {importPeople} from './convert-pawns.ts';
import {importNullActivePod424} from './import-active-pods-424.ts';
import {importTransportPods410} from './import-transport-pods-410.ts';
import {placeRwsMaterial,placeRwsPacked,importRwsFilth,importRwsEggBoxContents,importRwsCarried,importRwsGearExtras,importUtilityCharges416} from './convert-items.ts';
import {importMineableCondition,importPlantCondition,importPottedDaylily,importSnow,importDeepResources,importWeather,importThermalTemperatures} from './convert-environment.ts';
import {importCoreHistory407} from './import-history-407.ts';
import {importHistory} from './convert-history.ts';
import {adoptRwsClock,finalizeRwsClock,reportRwsLifetimeLimits} from './import-clock.ts';
import {bindImportedEscapeShip,importRwsWorldQuests,type SecondaryShipPlan} from './import-world-quests.ts';
import {importActiveJobs} from './import-active-jobs.ts';
import {mapWithRescuePassengers418} from './import-rescue-418.ts';
import {importRwsDesignations} from './import-designations.ts';
import {PAINT_COLORS_438,isPaintColor438,paintableFloor438} from '../../sim/surface-paint-state-438.ts';
import {auditImportedReservations} from './import-reservation-audit.ts';
import {importAnimalJobs} from './import-animal-jobs.ts';
import {importVeterinaryBills466} from './import-veterinary-bills-466.ts';
import {importHerdMigrations463} from './import-herd-migration-463.ts';
import {importAnimalDesignations} from './import-animal-jobs.ts';
import {importRwsCorpses} from './import-corpses.ts';
import {importRwsMechanoids} from './convert-mechanoids.ts';
import {importLocalHumanHolders,importWorldPeople} from './import-world-people.ts';
import {importHumanSocial,peopleOnRwsMap} from './import-human-social.ts';
import {importProductionBills,importHaulDesignations,importUnfinishedWorks} from './convert-production.ts';
import {importConstructionPlans} from './convert-construction.ts';
import {importAllowedAreas} from './convert-allowed-areas.ts';
import {footprintCells} from '../../sim/definitions.ts';
import {sharesConstructionLayer,surfacePriority382} from '../../sim/power-grid.ts';
import {occupancyOf} from '../../sim/occupancy.ts';
import {builtDoorState,isPassageDoor} from '../../sim/door-rules.ts';
import {designateRoofArea} from '../../sim/roofing.ts';
import {isElectrical,newPowerState} from '../../sim/power-rules.ts';
import {newBatteryState} from '../../sim/power-battery.ts';
import {reconcilePower} from '../../sim/power.ts';
import {newHeaterState} from '../../sim/heater.ts';
import {newCoolerState} from '../../sim/cooler.ts';
import {isFueledBuilding,newBuildingFuel} from '../../sim/fuel.ts';
import {stationRecipes} from '../../sim/production-recipes.ts';
import {newShelfStorage,isShelfKind} from '../../sim/shelf-storage.ts';
import {isBookcaseKind383} from '../../sim/bookcase-383.ts';
import {groundCapacity,groundPilesAt,nearbyGround} from '../../sim/ground-placement.ts';
import {appendPileEntries} from '../../sim/pile-identity-directory.ts';
import {validTradeInventoryCustody} from '../../sim/trade-save.ts';
import {initialGrave} from '../../sim/burial.ts';
import {PEN_ANIMALS,animalPenAt,invalidateAnimalPens,penAnimalsForVersion} from '../../sim/animal-pens.ts';
import {createFlowerPotState} from '../../sim/flower-pot.ts';
import {newVentState} from '../../sim/vent.ts';
import {initialSpikeTrapState} from '../../sim/spike-trap-state.ts';
import {newMiniTurretState} from '../../sim/mini-turret-state.ts';
import {isBedKind,isDoubleBedKind} from '../../sim/bed-kinds.ts';
import {newFermentationState265} from '../../sim/fermentation-state-265.ts';
import {initializeHydroponicBasin,hydroponicBasinAt} from '../../sim/hydroponics.ts';
import {hydroponicPlantAllowed} from '../../sim/farming-save.ts';
import {admitImportedNaturalBuilding,importCollapsedRock,importGatheringPolicy,importHydroponicPolicy} from './convert-natural-buildings.ts';
import {importRwsInfestationTunnel461} from './import-infestation-461.ts';
import {importRwsMeteorite465} from './import-meteorite-465.ts';
import {admitRwsCrashedShip462,importRwsCrashedShipIncoming462} from './import-crashed-ships-462.ts';
import {importRwsHiveOwners} from './convert-hive-owners.ts';
import {initializeFirefoamPopper290} from '../../sim/firefoam-290.ts';
import {newWindTurbineState,adoptWind} from '../../sim/wind.ts';
import {structureMaxHp} from '../../sim/thing-damage-rules.ts';
import {expandedFurnitureMetal474,expandedLeisureFurnitureMetal} from '../../sim/furniture-stats.ts';
import {validConstructionMaterial,constructionMaterials,type ConstructionMaterial} from '../../sim/construction-materials.ts';
import {additionalWorkbenchStuff483} from '../../sim/workbench-stuff-483.ts';
import {CLOTH_MASK_MATERIALS} from '../../sim/apparel-definitions.ts';
import {markStockpileRowsChanged} from '../../sim/stockpile-zones.ts';
import {importName657} from '../../sim/names-657.ts';
import {createWildPlantResource256} from '../../sim/wild-plant-acquisition-v256.ts';
import {createPlantLife} from '../../sim/plant-life.ts';
import {PLANT_DEFINITIONS} from '../../sim/plants.ts';
import {FLORA_DEFINITIONS} from '../../sim/biome-flora.ts';
import {conduitKeepsPlant} from '../../sim/power-construction.ts';
import {isConstructionLightPlant,constructionFinalWipesPlants} from '../../sim/construction-plants.ts';
import {addMaterial,addGroundMaterial,refreshStock,materialCanFit} from '../../sim/materials.ts';
import {ITEM_DEFINITIONS,type ItemId} from '../../sim/items.ts';
import {setMaterialForbidden256} from '../../sim/material-permission-256.ts';
import {invalidateTerrainJournal} from '../../sim/terrain-mutation-journal.ts';
import {projectProgress,readProjectProgress,researchCost,researchPrerequisite,RESEARCH_SCALE,type ResearchProject} from '../../sim/research.ts';
import {terrainBridgeable256,terrainSupportsAffordance256} from '../../sim/natural-terrain-runtime-256.ts';
import {createGeographicSiteClimate256,climateDate} from '../../sim/site-climate.ts';

import type {CoreFactionNames} from '../../sim/world-faction-core-names.ts';

export interface ConvertOptions {
 /** Rebuild the save's planet and place the colony on its tile (default true). */
 planet?:boolean;
 /** Called at the start of each conversion stage (progress display); the long
  * colony stage also reports its advance (`part`, 0..1). */
 onStage?:(stage:RwsConvertStage,part?:number)=>void;
 /** The game's name data (read by a Node tool from an installed game, never
  * stored): when the planet must be regenerated from the seed, its factions
  * and settlements are named as the game names them. */
 names?:CoreFactionNames;
}
/** Conversion stages, in order; `planet` and `colony` only with a planet. */
export type RwsConvertStage='planet'|'colony'|'terrain'|'buildings'|'plants'|'people'|'items'|'zones'|'research'|'finish';
export interface RwsConversion {world:World;notes:ImportNotes;planetMode:'save'|'seed'|'none';thingIds:Map<string,number>}

export class ImportContext {
 readonly thingIds=new Map<string,number>();
 secondarySources?:Map<number,RwsMap>;
 readonly blocked=new Set<number>();
 readonly pendingChunks:{cell:number;def:string}[]=[];
 readonly coordinates:RwsLocalCoordinates;
 constructor(readonly save:RwsSave,readonly map:RwsMap,readonly w:World,readonly notes:ImportNotes,readonly geographic:boolean,readonly factionIds?:ReadonlyMap<string,number>){this.coordinates=new RwsLocalCoordinates(map.width,map.height);}
 /** Index and bounds of an already converted LOCAL cell. The source reader
  * never changes its own coordinates; use coordinates.cell/index first. */
 index(c:Cell){return c.z*this.w.width+c.x;}
 inside(c:Cell){return c.x>=0&&c.z>=0&&c.x<this.w.width&&c.z<this.w.height;}
}

/** Main entry: refuses an incompatible save with a French message. */
export function convertRwsSave(save:RwsSave,options:ConvertOptions={}):RwsConversion {
 const compatibility=saveCompatibility(save);
 if(!compatibility.ok)throw Error(compatibility.reasons.join(' '));
 const notes=new ImportNotes(),map=mapWithRescuePassengers418(save.maps[0]!);
 const stage=options.onStage??(()=>{});
 const base=createBaseWorld(save,notes,{planet:options.planet??true,onStage:stage,...options.names?{names:options.names}:{}}),w=base.world;
 const ctx=new ImportContext(save,map,w,notes,base.planetMode!=='none',base.planet?.factionIds);
 clearLocalContent(ctx);
 adoptRwsClock(ctx);
 importCalendar(ctx);
 orientGeneratedImportBase(w,ctx.coordinates);
 const flightOwners=listItems(save.world?.node,'worldObjects/worldObjects').some(n=>text(n,'def')==='TravellingTransporters');
 loadRwsLocalMap(ctx,stage,true,flightOwners);
 const recovered=importRwsWorldQuests(ctx,planSecondaryEscapeShip,flightOwners?()=>importWorldPeople(ctx):undefined);
 if(save.maps.length>1||flightOwners){
  const secondary=[...ctx.secondarySources??[]].flatMap(([id,source])=>{
   const world=registeredMap(w,id);return world?[{source,world}]:[];
  });
  importHumanSocial(ctx,peopleOnRwsMap(ctx,map,w),secondary);
 }
 const missing=save.maps.slice(1).filter(map=>!recovered.has(map.parent??'')).length;
 if(missing){
  notes.lost('world',`${missing} cartes secondaires restent à composer.`);
  notes.def('world','Cartes secondaires','dropped',undefined,'Parent ou contenu local sans représentation multicarte.',missing,'importer');
 }
 resumeRwsLocalMap(ctx);
 finalizeWeaponBiocodes495(ctx);
 reportRwsLifetimeLimits(ctx);
 return {world:w,notes,planetMode:base.planetMode,thingIds:ctx.thingIds};
}

function loadRwsLocalMap(ctx:ImportContext,stage:(stage:RwsConvertStage)=>void,primary:boolean,deferWorldPeople=false):void {
 const {w,map}=ctx;
 stage('terrain');importTerrain(ctx);
 stage('buildings');importBuildings(ctx);
 if(!primary)initializeGeographicSnowSurface256(w);
 importSnow(ctx);
 stage('plants');importPlants(ctx);
 stage('people');importPeople(ctx);
 importRwsCorpses(ctx);
 importTransportPods410(ctx);
 if(!primary)importLocalHumanHolders(ctx);else if(!deferWorldPeople)importWorldPeople(ctx);
 if(primary&&!deferWorldPeople&&ctx.save.maps.length===1)importHumanSocial(ctx,peopleOnRwsMap(ctx,map,w));
 importRwsMechanoids(ctx);
 importRwsHiveOwners(ctx);
 importDeferredBuildingState(ctx);
 stage('items');importGroundItems(ctx);
 importRwsFilth(ctx);
 importRwsEggBoxContents(ctx);
 importRwsCarried(ctx);
 stage('zones');importZones(ctx);
 importAllowedAreas(ctx);
 if(primary){stage('research');importResearch(ctx);}
 importProductionBills(ctx);
 importHaulDesignations(ctx);
 importUnfinishedWorks(ctx);
 importConstructionPlans(ctx);
 importRwsDesignations(ctx);
 importDeepResources(ctx);
 importWeather(ctx);
 if(primary){importHistory(ctx);importCoreHistory407(ctx);}
 stage('finish');finalize(ctx);
 importThermalTemperatures(ctx);
 if(primary)finalizeRwsClock(ctx);
}

function resumeRwsLocalMap(ctx:ImportContext):void {
 importAnimalDesignations(ctx);
 importActiveJobs(ctx);
 importHerdMigrations463(ctx);
 importAnimalJobs(ctx);
 importVeterinaryBills466(ctx);
 auditImportedReservations(ctx);
 // Normal command APIs restore source intent without adding history.
 ctx.w.events=[];
}

/** Stage just the actual source map. The geographic definition is borrowed
 * from the campaign, while local Things share one prospective id frontier. */
export function planSecondaryEscapeShip(ctx:ImportContext,parent:string,site:ItemStash263):SecondaryShipPlan|undefined {
 const {w,save,factionIds}=ctx,maps=w.worldMaps,planet=w.planet;
 if(!maps||planet?.revision!==3||!w.worldSites263)return;
 const source=save.maps.slice(1).filter(map=>map.parent===parent);
 if(source.length!==1)return;
 const map=mapWithRescuePassengers418(source[0]!);
 if(!map.grids.terrainTop||map.width!==maps.mapSize.width||map.height!==maps.mapSize.height)return;
 // No geographic/Thing generation: the source terrain and list of Things
 // are the physical originals. Local subsystems are attached before recovery.
 const geographic=geographicLocalSite256(planet,site.tile),seed=geographic.mapSeed>>>0;
 const {planet:_,worldMaps:__,...mutable}=sharedCampaignData(w);
 const shared=structuredClone(mutable);
 const local=Object.assign(emptyGeographicLandscape256(seed,map.width,map.height),shared,{planet});
 local.worldMaps={...maps,sites:[...maps.sites]};
 local.corePathBudget297=newCorePathBudget297(w.tick);
 local.deterioration=createDeteriorationState(seed,w.tick);
 local.breakdown=newBreakdownCalendar(seed,w.tick);
 local.apparelWear=createApparelWearCalendar(w.tick,(seed^0x0a77e1)>>>0);
 local.site=geographic;
 local.exploration={revision:1};
 local.roadInfo={revision:1,edgeCells:[]};
 local.climate=createGeographicSiteClimate256(planet,site.tile,{tick:w.tick,calendarOrigin:maps.calendarOrigin,schemaVersion:w.schemaVersion});
 const stageNotes=new ImportNotes(),secondary=new ImportContext(save,map,local,stageNotes,true,factionIds);
 clearLocalContent(secondary);
 adoptWind(local);ensureFireState(local);adoptFluIncidents(local);
 loadRwsLocalMap(secondary,()=>{},false);
 for(const id of secondary.thingIds.keys())if(ctx.thingIds.has(id))return;
 local.wildlife??={profile:'geographic-fauna-v3',rng:((seed^0x784caf31)>>>0)||1,animals:[],eatenPlants:0,eatenNutrition:0,eatenItems:0};
 initializeGeographicRenewal262(local);
 initializeActualWildFlora256(local);
 const shell={id:maps.nextMapId,tile:site.tile,createdAt:w.tick};
 const record=bindImportedEscapeShip(secondary,site,shell);
 if(!record)return;
 resumeRwsLocalMap(secondary);
 record.map=captureLocalMap(local);
 const nextMaps={...local.worldMaps,sites:[...maps.sites,record],nextMapId:record.id+1};
 const registry=w.worldSites263;
 const candidate={...w,...sharedCampaignData(local),worldMaps:nextMaps,
  worldSites263:{...registry,entries:[...registry.entries,site],nextId:site.id+1}};
 const errors=validateWorld(candidate);
 if(errors.length){
  ctx.notes.lost('world',`Carte du vaisseau visité refusée : ${errors[0]}`);
  return;
 }
 return {commit(){
  const {worldSites263:_,...accepted}=sharedCampaignData(local);
  Object.assign(w,accepted,{worldMaps:nextMaps});
  for(const [id,target] of secondary.thingIds)ctx.thingIds.set(id,target);
  (ctx.secondarySources??=new Map()).set(record.id,map);
  mergeWeaponBiocodes495(ctx,secondary);
  ctx.notes.merge(stageNotes);
 }};
}

// ---- Emptying the generated local map ----------------------------------------------
function clearLocalContent(ctx:ImportContext):void {
 const w=ctx.w,removed=new Set(w.pawns.map(p=>p.id));
 if(w.startingArrival){
  if(w.startingArrival.phase!=='opened')for(const pod of w.startingArrival.pods)removed.add(pod.pawn.id);
  // A synthetic arrival is NOT part of the RimWorld source. Use the existing
  // non-physical crashlanded provenance rather than invent an opened receipt.
  // The geographic scenario, difficulty and map authority remain available.
  delete w.startingArrival;
  if(w.scenario?.id==='crashlanded'&&w.scenario.revision===10)w.scenario={...w.scenario,revision:9};
  ctx.notes.adapted('time','Arrivée provisoire de la colonie de conversion abandonnée ; aucun contenu généré des capsules conservé.');
 }
 w.pawns=[];w.piles=[];w.resources=[];w.structures=[];w.jobs=[];w.stockpiles=[];w.growingZones=[];w.growingCursor=0;w.packed=[];
 // Generated animals, insect groups and flying ducks belong to the generated map.
 if(w.wildlife){w.wildlife.animals=[];if(w.wildlife.hiveLords)w.wildlife.hiveLords=[];if(w.wildlife.flyers)w.wildlife.flyers=[];}
 if(w.relationships)w.relationships.links=w.relationships.links.filter(l=>!removed.has(l.aId)&&!removed.has(l.bId));
 if(w.worldGroups)w.worldGroups.lostMemories=w.worldGroups.lostMemories.filter(m=>!removed.has(m.receiverId));
 delete w.home;delete w.snowClearArea;delete w.allowedAreas;
 if(w.filth)w.filth.items=[];
 if(w.fires)w.fires.items=[];
 w.roofing={constructed:[],build:[],remove:[],cursor:0,...ctx.geographic?{natural:{thin:[],thick:[]}}:{}};
 w.events=[];
}

// ---- Terrain, rock, roofs, fog ------------------------------------------------------
function importTerrain(ctx:ImportContext):void {
 const {map,w,notes}=ctx,cells=w.width*w.height;
 const terrainNames=Object.keys(TERRAIN_MAP),top=decodeDefGrid(map.grids.terrainTop,terrainNames),under=decodeDefGrid(map.grids.terrainUnder,terrainNames);
 const rockNames=[...Object.keys(ROCK_MAP),...COMPRESSED_CHUNKS],compressed=decodeDefGrid(map.grids.compressedThings,rockNames);
 const roofs=decodeDefGrid(map.grids.roofs,Object.keys(ROOF_MAP));
 const colors=decodeDefGrid(map.grids.color,Object.keys(PAINT_COLORS_438));
 for(const [hash,count] of [...top.unknown,...under.unknown])notes.def('terrain',`#${hash}`,'unknown',undefined,'Terrain inconnu : sol naturel.',count);
 // Rock things outside the compressed grid (damaged rock, mined ore…).
 const rockThings=new Map<number,RwsThing>();
 for(const t of map.things)if(t.pos&&Object.hasOwn(ROCK_MAP,t.def))rockThings.set(ctx.index(ctx.coordinates.cell(t.pos)),t);
 const dominantStone=(()=>{const n=new Map<string,number>();for(const v of compressed.values)if(v&&ROCK_MAP[v]&&!isDropped(ROCK_MAP[v]!)&&(ROCK_MAP[v] as {to:RockSpec}).to.stone)n.set(v,(n.get(v)??0)+1);const best=[...n].sort((a,b)=>b[1]-a[1])[0]?.[0];return best?(ROCK_MAP[best] as {to:RockSpec}).to.stone!:'granite';})();
 const natural=(name:string|undefined,cell:number):{tile:Tile;status:ReturnType<typeof mappingStatus>;note?:string}=>{
  const m=lookup(TERRAIN_MAP,name);
  if(!m||isDropped(m)||m.to.kind!=='ground')return {tile:{terrain:ctx.geographic?'soil-natural':'soil-natural'},status:m?mappingStatus(m):'unknown'};
  const spec=m.to;return {tile:{terrain:spec.terrain,...spec.stone?{stone:spec.stone}:spec.terrain==='rough-stone'||spec.terrain==='smoothed-stone'||spec.terrain==='rough-hewn-stone'?{stone:dominantStone}:{}},status:mappingStatus(m),...m.adapt?{note:m.adapt}:{}};
 };
 let floors=0,rocks=0,ores=0,bridges=0;
 for(let i=0;i<cells;i++){
  const source=ctx.coordinates.index(i),topName=top.values[source],m=lookup(TERRAIN_MAP,topName);let tile:Tile,layerLoss:string|undefined;
  if(m&&!isDropped(m)&&(m.to.kind==='floor'||m.to.kind==='bridge')){
   const base=natural(under.values[source],i).tile;
   tile=base;
   if(m.to.kind==='floor'){
    if(isWaterTerrain(base.terrain))layerLoss='Revêtement sur eau : cette superposition ne peut pas être représentée dans Elsewhere.';
    else{tile={...base,floor:m.to.floor};floors++;}
   }else if(terrainBridgeable256(base.terrain,w.schemaVersion)){tile={...base,bridge:true};bridges++;}
   else layerLoss='Pont sur un sous-sol qui ne peut pas le porter dans le modèle Elsewhere.';
  }else if(m&&!isDropped(m)){tile=natural(topName,i).tile;}
  else{tile=natural(under.values[source],i).tile;}
  // Natural rock and ore.
  const rockThing=rockThings.get(i),rockName=compressed.values[source]&&Object.hasOwn(ROCK_MAP,compressed.values[source]!)?compressed.values[source]:rockThing?.def;
  if(topName&&!rockName){
   if(layerLoss)notes.def('terrain',topName,'dropped',undefined,layerLoss,1,'model');
   else notes.def('terrain',topName,mappingStatus(m),describeTerrain(m?.['to' as keyof typeof m] as TerrainSpec|undefined),m&&'adapt' in m?m.adapt:m&&isDropped(m)?m.drop:undefined);
  }
  if(rockName){
   const rm=ROCK_MAP[rockName]!;
   const localAdapt=!isDropped(rm)&&!ctx.geographic&&(rm.to.collapsed||rm.to.smoothed);
   notes.def('terrain',rockName,localAdapt?'adapted':mappingStatus(rm),isDropped(rm)?undefined:rm.to.collapsed?'éboulis':rm.to.ore?`minerai ${rm.to.ore}`:`roche ${rm.to.stone}`,isDropped(rm)?rm.drop:localAdapt?'Propriétaire de roche géographique absent : roche ordinaire.':undefined);
   if(!isDropped(rm)){
    const stone=rm.to.stone??tile.stone??dominantStone,revealed=tile.terrain==='rough-stone'||tile.terrain==='smoothed-stone'||tile.terrain==='rough-hewn-stone'?'rough-stone':isNaturalGround(tile.terrain)?tile.terrain:'rough-stone';
    if(rm.to.collapsed&&ctx.geographic){tile=importCollapsedRock(ctx,tile,rockThing);}
    else{
     tile={terrain:'rock',stone,...rm.to.ore?{ore:rm.to.ore}:{}};
     if(ctx.geographic){tile.mineable={id:w.nextId++,def:mineableDef(rm.to,stone),terrain:revealed as never};if(rm.to.smoothed)tile.smoothedWall367=true;}
     if(rockThing)importMineableCondition(ctx,tile,rockThing);
    }
    if(rockThing?.id&&tile.mineable)ctx.thingIds.set(rockThing.id,tile.mineable.id);
    if(rm.to.ore)ores++;else rocks++;
   }
  }
  const paint=colors.values[source];
  if(paint&&w.schemaVersion>=438&&isPaintColor438(paint)&&paintableFloor438(tile)){tile.paint438=paint;notes.def('terrain','Peinture du sol','exact',paint);}
  else if(paint)notes.def('terrain','Peinture du sol','dropped',undefined,'Cette surface ne peut pas conserver la peinture.');
  w.tiles[i]=tile;
 }
 notes.mapped('terrain',`${cells} cases : ${floors} sols construits, ${bridges} ponts, ${rocks} cases de roche, ${ores} cases de minerai.`);notes.countBefore('terrain',cells);notes.countAfter('terrain',cells);
 // Chunks of the compressed grid become ordinary stone chunks on the ground.
 let chunks=0;
 for(let i=0;i<cells;i++){const name=compressed.values[ctx.coordinates.index(i)];if(name&&(COMPRESSED_CHUNKS as readonly string[]).includes(name)){ctx.pendingChunks.push({cell:i,def:name});chunks++;}}
 if(chunks)notes.mapped('items',`${chunks} morceaux de roche du sol repris.`);
 // Roofs.
 const roofing=w.roofing!,constructed:number[]=[],thin:number[]=[],thick:number[]=[];
 for(let i=0;i<cells;i++){const name=roofs.values[ctx.coordinates.index(i)];if(!name)continue;const r=lookup(ROOF_MAP,name);notes.def('roofs',name,mappingStatus(r),r&&!isDropped(r)?r.to:undefined);if(!r||isDropped(r))continue;
  if(r.to==='constructed'||!ctx.geographic)constructed.push(i);else(r.to==='thin'?thin:thick).push(i);}
 roofing.constructed=constructed;if(roofing.natural){roofing.natural.thin=thin;roofing.natural.thick=thick;}
 if(!ctx.geographic&&thin.length+thick.length===0&&roofs.values.some(v=>v==='RoofRockThin'||v==='RoofRockThick'))notes.adapted('roofs','Toits de roche : deviennent des toits construits (carte sans planète).');
 // Fog of war over undiscovered cells.
 if(map.grids.fog&&!ctx.geographic&&map.grids.fog.some(v=>v))notes.lost('terrain','Brouillard des zones inexplorées : sans planète, Elsewhere n’a pas d’exploration ; toute la carte est découverte.');
 if(map.grids.fog&&ctx.geographic){let fogged=0;for(let i=0;i<cells;i++)if(map.grids.fog[ctx.coordinates.index(i)]){w.tiles[i]!.fogged=true;fogged++;}if(fogged)notes.mapped('terrain',`${fogged} cases encore inexplorées restent dans le brouillard.`);}
 invalidateTerrainJournal(w.tiles);
}
const WATER=new Set(['water','water-shallow','water-deep','ocean-shallow','ocean-deep','river-shallow','river-chest-deep','marsh']);
const isWaterTerrain=(t:string)=>WATER.has(t);
const isNaturalGround=(t:string)=>t!=='rock'&&t!=='smoothed-stone'&&t!=='rough-hewn-stone'&&t!=='packed-dirt'&&!['grass','soil','water'].includes(t);
function mineableDef(spec:RockSpec,stone:string):never {
 const ore=spec.ore;const def=ore==='steel'?'MineableSteel':ore==='silver'?'MineableSilver':ore==='gold'?'MineableGold':ore==='uranium'?'MineableUranium':ore==='plasteel'?'MineablePlasteel':ore==='jade'?'MineableJade':ore==='machinery'?'MineableComponentsIndustrial':stone[0]!.toUpperCase()+stone.slice(1);
 return def as never;
}
function describeTerrain(spec:TerrainSpec|undefined):string|undefined {
 if(!spec)return undefined;return spec.kind==='floor'?`sol ${spec.floor}`:spec.kind==='bridge'?'pont':`${spec.terrain}${spec.stone?` (${spec.stone})`:''}`;
}

// ---- Buildings ------------------------------------------------------------------------
const BLOCKING=new Set<StructureKind>(['watermill-generator','wall','door','ornate-door','autodoor','fence','fence-gate','sandbags','barricade']);
function importBuildings(ctx:ImportContext):void {
 const {map,w,notes}=ctx,occupied=new Map<number,Structure>(),attachments=new Map<number,Structure[]>();
 const absentFronts:{def:string;s:Structure;adaptNote:string}[]=[];
 importNaturalGeysers(ctx);
 const structures:{thing:RwsThing;spec:BuildingSpec}[]=[];
 for(const t of map.things){
  if(importRwsInfestationTunnel461(ctx,t))continue;
  if(importRwsCrashedShipIncoming462(ctx,t))continue;
  if(importRwsMeteorite465(ctx,t))continue;
  if(!t.pos)continue;
  if(t.def==='SteamGeyser')continue;
  if(t.cls==='Frame'||t.cls.startsWith('Blueprint')){if(t.cls!=='Frame'&&t.cls!=='Blueprint_Build')notes.def('buildings',t.def,'dropped',undefined,CONSTRUCTION_NOTE);continue;}
  if(Object.hasOwn(ROCK_MAP,t.def)||Object.hasOwn(PLANT_MAP,t.def)||t.cls==='Plant'||t.cls==='Pawn'||t.cls==='Filth')continue;
  const m=lookup(BUILDING_MAP,t.def);if(!m){if(isBuildingClass(t.cls))notes.def('buildings',t.def,'unknown',undefined,'Bâtiment inconnu : non importé.');continue;}
  notes.countBefore('buildings');
  if(isDropped(m)){notes.def('buildings',t.def,'dropped',undefined,m.drop);continue;}
  structures.push({thing:t,spec:m.to});
 }
 // Walls and doors first (wall lamps need their wall), then floor buildings,
 // then independent attachments. Never replace the primary floor owner.
 const rank=(k:StructureKind)=>BLOCKING.has(k)?0:isWallAttachment(k)?2:1;
 structures.sort((a,b)=>rank(a.spec.kind)-rank(b.spec.kind));
 for(const {thing:t,spec} of structures){
  const m=BUILDING_MAP[t.def]!,placed=placeRwsFootprint(ctx.coordinates,spec.kind,t.pos!,t.rot,spec.size);
  if(!placed){notes.def('buildings',t.def,'dropped',spec.kind,'Emprise impossible à reproduire dans Elsewhere.');continue;}
  const s=buildStructure(ctx,t,spec.kind,placed);if(!s)continue;
  const cells=footprintCells(s);
  if(spec.kind==='waterproof-conduit'&&cells.some(c=>!ctx.inside(c)||!terrainSupportsAffordance256(w.tiles[ctx.index(c)]!,'WaterproofConduitable',w))){
   notes.def('buildings',t.def,'dropped',spec.kind,'Le conduit étanche exige le support Core WaterproofConduitable du terrain non recouvert.');continue;
  }
  if(cells.some(c=>{
   if(!ctx.inside(c))return true;
   const i=ctx.index(c),other=occupied.get(i),tile=w.tiles[i]!;
   return tile.terrain==='rock'||spec.kind!=='watermill-generator'&&spec.kind!=='waterproof-conduit'&&isWaterTerrain(tile.terrain)&&!tile.bridge||!!other&&(isWallAttachment(spec.kind)||isWallAttachment(other.kind)?sharesConstructionLayer(other.kind,s.kind,w.schemaVersion,other.orientation,s.orientation):!isConduitKind(spec.kind)&&!isConduitKind(other.kind))||isWallAttachment(spec.kind)&&(attachments.get(i)?.some(a=>sharesConstructionLayer(a.kind,s.kind,w.schemaVersion,a.orientation,s.orientation))??false);
  })){
   notes.def('buildings',t.def,'dropped',spec.kind,isWallAttachment(spec.kind)?'Applique murale : cellule pleine, terrain incompatible ou face déjà occupée.':'Emplacement occupé ou sur roche/eau dans Elsewhere.');continue;
  }
  if(!admitImportedStructureOwner(ctx,t,s)||!admitImportedNaturalBuilding(ctx,t,s)||!admitRwsCrashedShip462(ctx,t,s))continue;
  w.structures.push(s);for(const c of cells){const i=ctx.index(c),old=occupied.get(i);if(!old||surfacePriority382(s.kind,w.schemaVersion)>=surfacePriority382(old.kind,w.schemaVersion))occupied.set(i,s);if(isWallAttachment(s.kind)){const list=attachments.get(i);if(list)list.push(s);else attachments.set(i,[s]);}if(BLOCKING.has(spec.kind))ctx.blocked.add(i);}
  importGatheringPolicy(ctx,t,s);
  if(spec.kind==='hydroponics-basin'){initializeHydroponicBasin(w,s);importHydroponicPolicy(ctx,t,s);}
  if(spec.kind==='firefoam-popper')initializeFirefoamPopper290(w,s);
  ctx.thingIds.set(t.id,s.id);notes.countAfter('buildings');
  const adaptNote=['adapt' in m?m.adapt:undefined,placed.exact?undefined:'Orientation adaptée pour garder la même emprise.'].filter(Boolean).join(' ');
  // Walls, rock and every room barrier must be placed before reading a side.
  if(FREE_FRONT_KINDS.has(spec.kind)&&text(t.node,'rot')===undefined){absentFronts.push({def:t.def,s,adaptNote});continue;}
  notes.def('buildings',t.def,adaptNote?'adapted':'exact',spec.kind,adaptNote||undefined);
 }
 if(absentFronts.length){
  const front=new RoomFront(w);
  for(const {def,s,adaptNote} of absentFronts){
   const note=[adaptNote,faceAbsentRotationToRoom(front,s)?ABSENT_ROTATION_FRONT_NOTE:undefined].filter(Boolean).join(' ');
   notes.def('buildings',def,note?'adapted':'exact',s.kind,note||undefined);
  }
 }
 if(w.structures.some(s=>s.kind==='wind-turbine'))adoptWind(w);
}
const isBuildingClass=(cls:string)=>cls.startsWith('Building')||cls==='Building';
export function buildStructure(ctx:ImportContext,t:RwsThing,kind:StructureKind,placed:{x:number;z:number;orientation:0|1|2|3}):Structure|undefined {
 const w=ctx.w,s:Structure={id:w.nextId++,kind,x:placed.x,z:placed.z,orientation:isPassageDoor(kind)&&kind!=='ornate-door'||kind==='autocannon-turret'||kind==='uranium-slug-turret'||kind==='foam-turret'||kind==='rocket-swarm-turret'?0:placed.orientation,footprint:'standard'};
 // Material from stuff, validated by Elsewhere's own rules.
 const allowed=constructionMaterials(kind);
 if(allowed.length){
  const stuff=t.stuff?lookup(STUFF_MAP,t.stuff):undefined;
  const mapped=stuff&&!isDropped(stuff)?stuff.to:undefined;
  const raw=(kind==='animal-sleeping-box'||kind==='ornate-door'||kind==='barricade'||kind==='animal-flap'||kind==='foam-turret'||isBookcaseKind383(kind))&&t.stuff?lookup(ITEM_MAP,t.stuff):undefined;
  const metal=mapped?.metal;
  const wanted=expandedFurnitureMetal474(kind,metal)||expandedLeisureFurnitureMetal(kind,metal)||w.schemaVersion>=483&&additionalWorkbenchStuff483(kind,metal)||w.schemaVersion>=553&&additionalStuff553(kind,metal)||(kind==='small-sculpture'||kind==='large-sculpture'||kind==='grand-sculpture')&&metal!==undefined&&validConstructionMaterial(kind,metal,w.schemaVersion)?metal:raw&&!isDropped(raw)&&validConstructionMaterial(kind,raw.to,w.schemaVersion)?raw.to as ConstructionMaterial:mapped?.construction;
  let material:ConstructionMaterial|undefined=wanted&&validConstructionMaterial(kind,wanted,w.schemaVersion)?wanted:undefined;
  if(!material){material=allowed.find(m=>validConstructionMaterial(kind,m,w.schemaVersion));if(t.stuff&&material)ctx.notes.def('buildings',`${t.def} (${t.stuff})`,'adapted',`${kind} en ${material}`,'Matière non admise pour ce bâtiment dans Elsewhere : matière par défaut.');}
  if(material)s.material=material;
 }
 const quality=t.quality?QUALITY_MAP[t.quality]:undefined;
 if(QUALITY_KINDS.has(kind))s.quality=quality??'normal';
 if(kind==='small-sculpture'||kind==='large-sculpture'||kind==='grand-sculpture'){s.quality=quality??'normal';s.orientation=0;}
 if(isElectrical(kind))s.power=newPowerState(kind);
 if(kind==='battery')s.battery=newBatteryState();
 if(kind==='heater')s.heater=newHeaterState();
 if(kind==='cooler')s.cooler=newCoolerState();
 if(kind==='vent')s.vent=newVentState();
 if(kind==='moisture-pump'){
  const progress=num(t.node,'progressTicks')??0;
  s.moistureProgress413=Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Math.trunc(progress)));
  const exact=progress===s.moistureProgress413;
  ctx.notes.def('building-state','MoisturePump',exact?'exact':'adapted','moisture-pump',exact?undefined:'Durée de pompage ramenée à la plage admissible.');
 }
 // Schema 641: CompSpawner saves ticksUntilSpawn flat in the thing.
 if(kind==='infinite-chemreactor'&&w.schemaVersion>=641){
  const left=num(t.node,'ticksUntilSpawn')??CHEMREACTOR_SPAWN_641.intervalCore;
  s.chemfuelSpawn641=Math.max(0,Math.min(CHEMREACTOR_SPAWN_641.intervalCore,Math.trunc(left)));
  const exact=left===s.chemfuelSpawn641;
  ctx.notes.def('building-state','InfiniteChemreactor',exact?'exact':'adapted','infinite-chemreactor',exact?undefined:'Compte à rebours ramené à la plage admissible.');
 }
 if(kind==='wind-turbine')s.wind=newWindTurbineState();
 if(kind==='mini-turret'||kind==='autocannon-turret'||kind==='uranium-slug-turret')s.turret=newMiniTurretState(kind);
 if(kind==='foam-turret')s.foamTurret406=newFoamTurret406();
 if(kind==='rocket-swarm-turret')s.rocketSwarm414={};
 if(kind==='mortar'){
  const state=s.mortar404=newMortar404();
  const fuel=num(t.node,'fuel'),cooldown=num(t.node,'burstCooldownTicksLeft');
  if(fuel!==undefined)state.barrelShots=Math.max(0,Math.min(MORTAR_BARREL_SHOTS_404,Math.trunc(fuel)));
  if(cooldown!==undefined&&cooldown>0)state.cooldownUntilCore=effectiveCore297(w)+Math.trunc(cooldown);
  const def=text(t.node,'loadedShell'),loaded=def&&lookup(ITEM_MAP,def);
  if(loaded&&!isDropped(loaded)&&isMortarShell404(loaded.to)&&(num(t.node,'loadedCount')??0)>0)state.shell=loaded.to;
 }
 if(kind==='grave')s.grave=initialGrave();
 if(kind==='sarcophagus')s.grave={colonists:true,strangers:false,...isSarcophagusSchema561(w.schemaVersion)&&text(t.node,'everNonEmpty')==='True'?{everFilled561:true as const}:{}};
 if(kind==='pen-marker')s.pen={accepted:[...penAnimalsForVersion(w.schemaVersion)]};
 if(kind==='flower-pot')s.flower={...createFlowerPotState(),...(text(t.node,'plantDefToGrow')==='Plant_Rose'?{selectedSpecies:'rose' as const}:{})};
 if(kind==='fermenting-barrel')s.fermentation=newFermentationState265();
 if(kind==='spike-trap'||isIedTrapKind357(kind))s.spikeTrap=initialSpikeTrapState(w,s);
 if(isFueledBuilding(kind))s.fuel=newBuildingFuel(kind);
 if(stationRecipes(s).length||kind==='campfire')s.bills=[];
 if(isPassageDoor(kind))s.door=builtDoorState(w,s);
 if(isShelfKind(kind))s.shelf=newShelfStorage(footprintCells(s).map(()=>w.nextId++),w.schemaVersion,kind);
 if(t.def==='AncientBed'){
  s.ancientBed409=true;
  delete s.quality;
  if(ctx.geographic&&t.faction!==ctx.save.playerFaction)s.factionId=null;
 }
 if(isBedKind(kind)||isAnimalBedKind440(kind)){
  const prisoner=!isAnimalBedKind440(kind)&&text(t.node,'forOwnerType')==='Prisoner',medical=text(t.node,'medical')==='True';
  if(prisoner||medical){
   const supported=!isDoubleBedKind(kind);
   if(supported&&prisoner)s.prisoner=true;
   if(supported&&medical)s.medical=true;
   ctx.notes.def('buildings',`${t.def} (lit de prisonnier ou médical)`,supported?'exact':'adapted',kind,
    supported?undefined:'Le choix d’usage n’est pas disponible pour ce couchage double.');
  }
 }
 importBuildingSnapshot(ctx,t,s);
 // Hit points: the save's current value against Elsewhere's maximum.
 const max=structureMaxHp(s,w.schemaVersion);
 if(t.hp!==undefined&&max>0&&t.hp<max){const damage=Math.round(max-t.hp);if(damage>0)s.damage=Math.min(max-1,damage);}
 importArt391(ctx,t,s);
 return s;
}
const QUALITY_KINDS=new Set<StructureKind>(['animal-sleeping-box','animal-bed','bed','hospital-bed','double-bed','royal-bed','bedroll','sarcophagus','table','stool','dining-chair','armchair','end-table','dresser','table-square','table-long','flower-pot','chess-table','billiards-table','game-of-ur-board','poker-table','table-large','double-bedroll','couch']);

// ---- Plants -----------------------------------------------------------------------------
function importPlants(ctx:ImportContext):void {
 const {map,w,notes}=ctx,taken=new Set<number>();
 // Structures per cell: a plant is kept under one only where Elsewhere's own
 // rules admit it (crops over conduits, light plants under furniture that
 // keeps plants, sleeping spots, hydroponics basins).
 const pots=new Map<number,Structure>(w.structures.filter(s=>s.kind==='flower-pot').map(s=>[ctx.index(s),s]));
 const structuresAt=new Map<number,StructureKind[]>();
 for(const s of w.structures)for(const c of footprintCells(s)){const i=ctx.index(c);(structuresAt.get(i)??structuresAt.set(i,[]).get(i)!).push(s.kind);}
 const admitted=(kind:StructureKind,r:Pick<World['resources'][number],'kind'|'species'>)=>kind==='hydroponics-basin'&&!r.species||conduitKeepsPlant(kind,r.kind)||
  kind!=='flower-pot'&&isConstructionLightPlant(r)&&!constructionFinalWipesPlants(kind)||kind==='animal-sleeping-spot'||kind==='sleeping-spot'&&r.kind!=='tree';
 for(const t of map.things){
  if(!t.pos)continue;
  const dead=Object.hasOwn(DEAD_PLANT_MAP,t.def);
  if(t.cls!=='Plant'&&!dead)continue;notes.countBefore('plants');
  const m=lookup(dead?DEAD_PLANT_MAP:PLANT_MAP,t.def);if(!m||isDropped(m)){notes.def('plants',t.def,m?'dropped':'unknown',undefined,m&&isDropped(m)?m.drop:'Plante inconnue.');continue;}
  if((t.def==='Plant_Rose'||t.def==='Plant_Daylily')&&importPottedDaylily(ctx,t,pots))continue;
  if('pot' in m.to){if(!importPottedDaylily(ctx,t,pots))notes.def('plants',t.def,'dropped',undefined,'Aucun pot de fleurs compatible à cette case.');continue;}
  const local=ctx.coordinates.cell(t.pos),i=ctx.index(local),tile=w.tiles[i]!,growth=Math.max(0,Math.min(1,num(t.node,'growth')??1));
  const probe='wild' in m.to?{kind:FLORA_DEFINITIONS[m.to.wild].kind,species:m.to.wild}:{kind:m.to.crop};
  const basin=tile.floor&&!('wild' in m.to)&&(structuresAt.get(i)??[]).includes('hydroponics-basin')?hydroponicBasinAt(w,local):undefined;
  const hydroFloor=!!basin&&hydroponicPlantAllowed(w,basin.id,{kind:probe.kind,...local});
  const conflict=taken.has(i)?'une autre plante occupe déjà la case':(structuresAt.get(i)??[]).some(k=>!admitted(k,probe))?'un bâtiment occupe la case dans Elsewhere':tile.terrain==='rock'?'la case est de la roche':tile.floor&&!hydroFloor?'la case a un sol construit':isWaterTerrain(tile.terrain)?'la case est de l’eau':undefined;
  if(conflict){notes.def('plants',t.def,'dropped',undefined,`Case incompatible : ${conflict}.`);continue;}
  let r;
  if('wild' in m.to){
   const kind=m.to.wild;
   if(!w.flora&&w.site?.revision!==3){notes.def('plants',t.def,'dropped',kind,'Plante sauvage : une carte sans planète n’a pas de flore naturelle dans Elsewhere.');continue;}
   r=createWildPlantResource256(w,w.nextId,local.x,local.z,kind,growth,false);
   if(!r){notes.def('plants',t.def,'dropped',kind,'Plante refusée par Elsewhere à cet endroit.');continue;}
   w.nextId++;
  }else{
   const crop=m.to.crop;r={id:w.nextId++,kind:crop,x:local.x,z:local.z,amount:PLANT_DEFINITIONS[crop].yield,growth,growthTick:w.tick} as World['resources'][number];
   r.plantLife=createPlantLife(w,r);
  }
  // Plant life clocks belong to a world with a climate; a plain map has none.
  if(!w.climate)delete r.plantLife;
  importPlantCondition(ctx,r,t);
  w.resources.push(r);taken.add(i);ctx.thingIds.set(t.id,r.id);notes.countAfter('plants');
  notes.def('plants',t.def,mappingStatus(m),'wild' in m.to?m.to.wild:m.to.crop,'adapt' in m?m.adapt:undefined);
 }
}

// ---- Items on the ground, in shelves ----------------------------------------------------
function importGroundItems(ctx:ImportContext):void {
 const {map,w,notes}=ctx;
 const overflow:{thing:RwsThing;cell:Cell}[]=[];
 for(const t of map.things){
  if(!t.pos||t.cls==='Pawn'||t.cls==='Plant'||t.cls==='Filth'||isBuildingClass(t.cls)||Object.hasOwn(BUILDING_MAP,t.def)||t.cls==='Frame'||t.cls.startsWith('Blueprint')||Object.hasOwn(DEAD_PLANT_MAP,t.def)||Object.hasOwn(ROCK_MAP,t.def))continue;
  if(t.def==='ActiveDropPodMechanoid'){importNullActivePod424(ctx,t);continue;}
  if(t.cls==='Corpse')continue; // The dedicated physical owner importer handled it.
  if(t.cls==='RectTrigger'||t.cls.startsWith('SignalAction'))continue;
  if(t.cls==='UnfinishedThing'||t.def.startsWith('Unfinished'))continue; // Deferred until real bill identities have been rebound.
  const local=ctx.coordinates.cell(t.pos);
  if(t.def==='MinifiedThing'){placeRwsPacked(ctx,t,{type:'ground',...local});continue;}
  if(Object.hasOwn(APPAREL_MAP,t.def)||Object.hasOwn(WEAPON_MAP,t.def)){placeGear(ctx,t,{type:'ground',...local});continue;}
  if(t.stack>1){
   const mapping=lookup(ITEM_MAP,t.def);
   if(mapping&&!isDropped(mapping)&&t.stack>ITEM_DEFINITIONS[mapping.to].stackLimit){overflow.push({thing:t,cell:local});continue;}
  }
  placeRwsMaterial(ctx,t,{type:'ground',...local});
 }
 // Bookcase contents are original Things nested in the Core holder, not
 // spawned map Things. Project onto the admitted storage cells in their
 // source order; never conflate book identity/quality/text or move overflow.
 for(const t of map.things)if(t.def==='Bookcase'||t.def==='BookcaseSmall'){
  const s=w.structures.find(s=>s.id===ctx.thingIds.get(t.id)&&isBookcaseKind383(s.kind));
  const cells=s?footprintCells(s):[];
  for(const entry of listItems(at(t.node,'innerContainer/innerList'))){
   const book=readThing(entry),mapping=lookup(ITEM_MAP,book.def),mapped=mapping&&!isDropped(mapping)?mapping.to:undefined;
   if(mapped&&ITEM_DEFINITIONS[mapped]?.kind!=='book'){notes.countBefore('items');notes.def('items',book.def,'dropped',undefined,'Contenu de bibliothèque non admis : seul un livre Core peut occuper ce propriétaire.',1,'source');continue;}
   const cell=cells.find(c=>groundPilesAt(w,c).length<5&&(!mapped||groundCapacity(w,c,mapped)>=book.stack));
   if(!cell){notes.countBefore('items');notes.def('items',book.def,'dropped',undefined,'Contenu de bibliothèque : propriétaire ou emplacement de rangement absent.',1,'model');continue;}
   placeRwsMaterial(ctx,book,{type:'ground',...cell});
  }
 }
 for(const c of ctx.pendingChunks.splice(0)){const owner={type:'ground' as const,x:c.cell%w.width,z:Math.floor(c.cell/w.width)};placeRwsMaterial(ctx,{def:c.def,id:'',cls:'',pos:null,rot:0,stack:1,forbidden:false,node:{name:'thing',text:'',children:[],attrs:{}}},owner);}
 // Reserve ordinary source positions before spreading oversized stacks.
 for(const {thing,cell} of overflow)placeRwsMaterial(ctx,thing,{type:'ground',...cell});
 refreshStock(w);
}
function canAdd(w:World,cell:Cell,item:ItemId):boolean {
 const t=w.tiles[cell.z*w.width+cell.x];if(!t||t.terrain==='rock'||WATER.has(t.terrain))return false;
 const shelf=w.structures.some(s=>s.shelf&&footprintCells(s).some(c=>c.x===cell.x&&c.z===cell.z));
 return shelf||!w.piles.some(p=>p.owner.type==='ground'&&p.owner.x===cell.x&&p.owner.z===cell.z&&p.item!==item);
}
/** Apparel or weapon pile with stuff, quality and hit points. */
export function placeGear(ctx:ImportContext,t:RwsThing,owner:MaterialPile['owner']):MaterialPile|undefined {
 const {w,notes}=ctx,isApparel=Object.hasOwn(APPAREL_MAP,t.def),family=isApparel?'apparel':'weapons';notes.countBefore(family);
 const resolved=isApparel?resolveApparel(t):resolveWeapon(t);
 if('drop' in resolved){notes.def(family,t.def,resolved.status,undefined,resolved.drop);return undefined;}
 const bio=isApparel?undefined:readWeaponBiocode495(ctx,t,resolved.item as ItemId);
 if(bio&&!bio.ok){notes.def(family,t.def,'dropped',resolved.item,bio.reason,1,'model');return;}
 if(resolved.item==='elephant-tusk'){
  const quantity=Math.max(1,Math.trunc(t.stack)),max=owner.type==='equipment'?1:10;
  const hitPoints=Math.min(150,Math.max(1,Math.round(t.hp??150)));
  const pile:MaterialPile={id:w.nextId,kind:'weapon',item:'elephant-tusk',quantity,owner:{...owner},weapon:{hitPoints,quality:'normal'}};
  if(quantity>max||w.piles.length>=32768||!Number.isSafeInteger(w.nextId+1)||!validTradeInventoryCustody(w,pile,w.schemaVersion)){
   notes.def(family,t.def,'dropped',pile.item,'Quantité ou propriétaire de la pile de défenses non admissible.');return;
  }
  if(owner.type==='ground'&&t.forbidden)pile.weapon!.forbidden=true;
  let displaced=false;
  if(owner.type==='ground'){
   const free=(c:Cell)=>!groundPilesAt(w,c).length&&groundCapacity(w,c,pile)>=quantity;
   const cell=free(owner)?owner:nearbyGround(w,owner).find(free);
   if(cell){displaced=cell.x!==owner.x||cell.z!==owner.z;pile.owner={type:'ground',x:cell.x,z:cell.z};}
   else{notes.def(family,t.def,'dropped',pile.item,'Aucune place pour la pile de défenses.');return;}
  }
  w.nextId++;appendPileEntries(w.piles,pile);ctx.thingIds.set(t.id,pile.id);notes.countAfter(family);
  notes.def(family,t.def,displaced?'adapted':'exact',pile.item,displaced?'Pile déplacée vers une case disponible.':undefined);
  return pile;
 }
 // ResourceVerbBase horns stack in Core. Our weapon owner is individual;
 // preserve the actual count as distinct objects, with reported adaptation.
 const quantity=t.def==='ThrumboHorn'&&owner.type!=='equipment'&&owner.type!=='apparel'?t.stack:1;
 const before=w.piles.length;
 try{
  if(owner.type==='ground'&&!(canAdd(w,owner,resolved.item as ItemId)&&materialCanFit(w,isApparel?'apparel':'weapon',quantity,owner,resolved.item as ItemId)))addGroundMaterial(w,isApparel?'apparel':'weapon',quantity,owner,resolved.item as ItemId);
  else addMaterial(w,isApparel?'apparel':'weapon',quantity,owner,resolved.item as ItemId);
 }catch(error){notes.def(family,t.def,'dropped',resolved.item,`Refusé par Elsewhere (${error instanceof Error?error.message.slice(0,80):''}).`);return undefined;}
 const pile=w.piles.slice(before).find(p=>p.item===resolved.item)??w.piles.at(-1)!;
 const quality=t.quality?QUALITY_MAP[t.quality]:undefined;
 const state=pile.apparel??pile.weapon;
 if(state){if(quality)state.quality=quality;if(t.hp!==undefined){const max=state.hitPoints;state.hitPoints=Math.max(1,Math.min(max,Math.round(t.hp)));}}
 if(bio)adoptWeaponBiocode495(ctx,t,pile,bio);
 importWeaponArt561(ctx,t,pile);
 if(quantity>1)for(const horn of w.piles.slice(before)){if(horn.item!=='thrumbo-horn'||!horn.weapon)continue;horn.weapon.hitPoints=pile.weapon!.hitPoints;if(t.forbidden&&horn.owner.type==='ground')setMaterialForbidden256(horn,true);}
 importUtilityCharges416(t,pile.item,pile.apparel);
 if(pile.item==='shield-belt'&&pile.apparel&&w.schemaVersion>=396){
  const atCore=ctx.save.ticksGame,resetTicks=Math.max(0,Math.min(SHIELD_BELT_396.resetTicks,Math.trunc(num(t.node,'ticksToReset')??0)));
  const energy=resetTicks?0:Math.fround(Math.max(0,Math.min(maxShieldEnergy396(pile.apparel.quality),num(t.node,'energy')??0)));
  const flash=num(t.node,'lastKeepDisplayTick'),displayUntilCore=flash===undefined?0:Math.trunc(flash)+SHIELD_BELT_396.displayTicks;
  pile.apparel.shield396={energy,resetTicks,...owner.type==='apparel'?{atCore}: {},...owner.type==='apparel'&&displayUntilCore>atCore?{displayUntilCore}: {}};
 }
 if(pile.apparel&&text(t.node,'wornByCorpse')==='True'&&'corpseWear284' in pile.apparel)pile.apparel.corpseWear284=true;
 importRwsGearExtras(ctx,t,pile);
 if(t.forbidden&&owner.type==='ground')setMaterialForbidden256(pile,true);
 ctx.thingIds.set(t.id,pile.id);notes.countAfter(family);
 notes.def(family,t.stuff?`${t.def} (${t.stuff})`:t.def,resolved.note||quantity>1?'adapted':'exact',resolved.item,quantity>1?'Pile Core de cornes conservée sous formes de cornes individuelles ; références et regroupement ne sont pas identiques.':resolved.note);
 return pile;
}
type Resolved={item:string;note?:string}|{drop:string;status:'dropped'|'unknown'};
export function resolveApparel(t:RwsThing):Resolved {
 const m=lookup(APPAREL_MAP,t.def);if(!m)return {drop:'Vêtement inconnu.',status:'unknown'};if(isDropped(m))return {drop:m.drop,status:'dropped'};
 const notes:string[]=m.adapt?[m.adapt]:[],stuff=t.stuff?lookup(STUFF_MAP,t.stuff):undefined;
 if('item' in m.to){
  if(t.def==='Apparel_AdvancedHelmet'){const item=metalFlakHelmetFromCoreStuff503(t.stuff);if(item)return {item};}
  if(t.def==='Apparel_AdvancedHelmet'&&t.stuff&&t.stuff!=='Steel')notes.push('Matière de casque non représentée : acier.');
  return {item:m.to.item,...notes.length?{note:notes.join(' ')}:{}};
 }
 if('armor' in m.to){
  let metal=stuff&&!isDropped(stuff)?stuff.to.metal:undefined;
  if(!metal||m.to.armor==='simple-helmet'&&metal==='wood'){notes.push('Matière d’armure absente : acier.');metal='steel';}
  return {item:`${metal}-${m.to.armor}`,...notes.length?{note:notes.join(' ')}:{}};
 }
 let material=stuff&&!isDropped(stuff)?stuff.to.apparel:undefined;if(stuff&&!isDropped(stuff)&&stuff.adapt)notes.push(stuff.adapt);
 if(!material){notes.push(`Matière ${t.stuff??'inconnue'} absente pour ce vêtement : tissu.`);material='cloth';}
 const family=m.to.family;
 if((family==='tuque'||family==='cloth-mask'||family==='war-veil')&&!CLOTH_MASK_MATERIALS.some(fabric=>fabric===material)){notes.push('Matière non textile pour ce couvre-chef : devient en tissu.');material='cloth';}
 return {item:`${material}-${family}`,...notes.length?{note:notes.join(' ')}:{}};
}
import {STONE_CLUB_STUFF_403} from '../../sim/neolithic-weapons-403.ts';
const clubStone=(v:unknown):v is typeof STONE_CLUB_STUFF_403[number]=>STONE_CLUB_STUFF_403.some(item=>item===v);
export function resolveWeapon(t:RwsThing):Resolved {
 if(t.def==='MeleeWeapon_Knife'){const item=metalKnifeFromCoreStuff502(t.stuff);if(item)return {item};}
 if(t.def==='MeleeWeapon_Knife'&&t.stuff==='Jade')return {item:'jade-knife'};
 const m=lookup(WEAPON_MAP,t.def);if(!m)return {drop:'Arme inconnue.',status:'unknown'};if(isDropped(m))return {drop:m.drop,status:'dropped'};
 const notes:string[]=m.adapt?[m.adapt]:[];if('item' in m.to)return {item:m.to.item,...notes.length?{note:notes.join(' ')}:{}};
 const stuff=t.stuff?lookup(STUFF_MAP,t.stuff):undefined;let metal=stuff&&!isDropped(stuff)?stuff.to.metal:undefined;
 if(m.to.family==='club'&&stuff&&!isDropped(stuff)&&clubStone(stuff.to.construction))return {item:`${stuff.to.construction}-club`};
 if((m.to.family==='breach-axe'||m.to.family==='knife')&&metal==='wood')metal=undefined;
 if(!metal){notes.push(`Matière ${t.stuff??'inconnue'} absente pour cette arme : acier.`);metal='steel';}
 return {item:`${metal}-${m.to.family}` as WeaponItem,...notes.length?{note:notes.join(' ')}:{}};
}

// ---- Zones and areas ------------------------------------------------------------------------
import {storageSettingsFromCore as storageSettings} from './colony-filters.ts';
function importZones(ctx:ImportContext):void {
 const {map,w,notes}=ctx,used=new Set<number>();
 const storageBlocked=new Set(w.structures.flatMap(s=>occupancyOf(s.kind)?.zones===false?footprintCells(s).map(c=>ctx.index(c)):[]));
 const parseCell=(s:string)=>{const m=/\(\s*(-?\d+)\s*,\s*-?\d+\s*,\s*(-?\d+)\s*\)/.exec(s);return m?{x:Number(m[1]),z:Number(m[2])}:undefined;};
 for(const zone of map.zones){
  const cls=zone.attrs?.Class??'',m=lookup(ZONE_MAP,cls),label=text(zone,'label')??cls;
  notes.countBefore('zones');
  if(!m||isDropped(m)){notes.def('zones',cls,m?'dropped':'unknown',undefined,m&&isDropped(m)?m.drop:'Zone inconnue.');continue;}
  const cells=listItems(zone,'cells').map(n=>parseCell(n.text)).filter((c):c is Cell=>!!c&&ctx.inside(c)).map(c=>ctx.coordinates.cell(c));
  if(m.to==='stockpile'){
   const settings=storageSettings(child(zone,'settings'))??{filters:{wood:true,food:true},items:{},priority:2};
   let zoneId:number|undefined,kept=0;
   for(const c of cells){const i=ctx.index(c),tile=w.tiles[i]!;if(used.has(i)||storageBlocked.has(i)||tile.terrain==='rock'||WATER.has(tile.terrain))continue;
    const id=w.nextId++;zoneId??=id;const cell:StockpileCell={...settings,id,x:c.x,z:c.z,filters:{...settings.filters},priority:settings.priority,capacity:ITEM_DEFINITIONS.silver.stackLimit,zoneId,items:{...settings.items}};
    if(!kept)markStockpileRowsChanged(w);
    w.stockpiles.push(cell);used.add(i);kept++;}
   notes.def('zones',cls,kept===cells.length?'exact':'adapted','zone de stockage',kept===cells.length?undefined:`${cells.length-kept} cases sur ${cells.length} non admises (mur, roche, eau).`);
   // A bill may name this zone (Bill_Production.storeGroup, includeGroup).
   const loadId=text(zone,'ID');if(zoneId!==undefined&&loadId)ctx.thingIds.set('Zone_'+loadId,zoneId);
   if(zoneId!==undefined&&importName657(w,zoneId,text(zone,'label'),text(zone,'baseLabel')??''))notes.def('zones','Nom de zone','exact',text(zone,'label'));
   if(kept)notes.countAfter('zones');
  }else{
   const plant=zonePlant(text(zone,'plantDefToGrow'));
   if(!plant||isDropped(plant)){notes.def('zones',`${cls} (${text(zone,'plantDefToGrow')??'?'})`,'dropped',undefined,plant&&isDropped(plant)?`Champ abandonné : ${plant.drop}`:'Plante du champ inconnue.');continue;}
   const allowSow=text(zone,'allowSow')!=='False',allowCut=text(zone,'allowCut')!=='False';
   // Zone membership is separate from present surface occupation. The
   // grower planner will not sow on a fixed obstacle or harvest sterile
   // grass in a sow-disabled plot; keep the actual saved area.
   const ok=cells.map(c=>ctx.index(c)).filter(i=>!used.has(i)&&!storageBlocked.has(i)&&!w.tiles[i]!.floor&&w.tiles[i]!.terrain!=='rock'&&!WATER.has(w.tiles[i]!.terrain));
   if(!ok.length){notes.def('zones',cls,'dropped',undefined,'Aucune case cultivable.');continue;}
   for(const i of ok)used.add(i);
   const zoneRow:GrowingZone={id:w.nextId++,cells:ok.sort((a,b)=>a-b),plant:plant.to,allowSow,allowCut};
   w.growingZones.push(zoneRow);notes.countAfter('zones');
   if(importName657(w,zoneRow.id,text(zone,'label'),text(zone,'baseLabel')??''))notes.def('zones','Nom de zone','exact',text(zone,'label'));
   notes.def('zones',`${cls} (${text(zone,'plantDefToGrow')})`,plant.adapt||ok.length<cells.length?'adapted':'exact',`champ ${plant.to}`,[plant.adapt,ok.length<cells.length?`${cells.length-ok.length} cases non cultivables retirées.`:undefined].filter(Boolean).join(' ')||undefined);
  }
 }
 // Shelves keep their storage settings.
 for(const t of map.things){
  if(!['Shelf','ShelfSmall','Bookcase','BookcaseSmall'].includes(t.def))continue;const id=ctx.thingIds.get(t.id),s=w.structures.find(x=>x.id===id);if(!s?.shelf)continue;
  const settings=storageSettings(child(t.node,'settings'));if(!settings)continue;
  s.shelf.settings={...s.shelf.settings,...settings,filters:{...settings.filters},items:{...settings.items}};
 }
 // Areas.
 for(const area of map.areas){
  const cls=area.attrs?.Class??'',m=lookup(AREA_MAP,cls);
  if(!m||isDropped(m)){notes.def('zones',cls,m?'dropped':'unknown',undefined,m&&isDropped(m)?m.drop:'Aire inconnue.');continue;}
  const grid=child(area,'innerGrid'),deflated=child(grid,'arrDeflate'),plain=child(grid,'arr');
  if(!deflated&&!plain){continue;}
  const bytes=savedBytes((deflated??plain)!.text,!!deflated),cells:number[]=[];
  for(let i=0;i<w.width*w.height;i++){const source=ctx.coordinates.index(i);if((bytes[source>>3]??0)>>(source&7)&1)cells.push(i);}
  if(m.to==='home'){if(cells.length)w.home=cells;notes.def('zones',cls,'exact',`zone domestique (${cells.length} cases)`);}
  else if(m.to==='snow-clear'){if(cells.length){w.snowClearArea=cells;notes.def('zones',cls,'exact','zone de déneigement');}}
  else if(m.to==='build-roof'||m.to==='remove-roof'){designateRoofArea(w,cells,m.to);notes.def('zones',cls,'exact',`${m.to==='build-roof'?'zone à couvrir':'zone sans toit'} (${cells.length} cases)`);}
  else if(m.to!=='allowed')notes.def('zones',`${cls} ${text(area,'label')??''}`.trim(),'dropped',undefined,'Aire personnalisée non représentable.');
 }
}

// ---- Research -------------------------------------------------------------------------------
function importResearch(ctx:ImportContext):void {
 const {save,w,notes}=ctx;
 // Replace all provisional starting research with the actual source. Never
 // retain the synthetic ClassicStart grant after importing a nonclassic or
 // a partially researched colony. A source without points is genuinely locked.
 w.research={project:null,points:0,...w.schemaVersion>=382?{electricity:{points:0},passiveCooler:{points:0}}:{}};
 const progress=new Map<ResearchProject,{points:number;def:string}>();
 for(const [def,points] of save.research.progress){
  if(points<=0)continue;const m=lookup(RESEARCH_MAP,def);notes.countBefore('research');
  if(!m||isDropped(m)){notes.def('research',def,m?'dropped':'unknown',undefined,m&&isDropped(m)?m.drop:'Projet inconnu.');continue;}
  progress.set(m.to,{points,def});
 }
 // Prerequisites first: repeat until nothing more can be set.
 let changed=true;const done=new Set<ResearchProject>();
 while(changed){changed=false;
  for(const [project,{points,def}] of progress){
   if(done.has(project))continue;
   const cost=researchCost(project),scaled=Math.round(points*RESEARCH_SCALE);
   const complete=scaled>=cost;
   if(researchPrerequisite(w,project)!==undefined)continue;
   const record=projectProgress(w.research,project);
   if(complete){record.points=cost;record.completedAt=w.tick;}else record.points=Math.min(cost-1,scaled);
   done.add(project);changed=true;notes.countAfter('research');
   notes.def('research',def,'exact',project+(complete?' (terminé)':' (en cours)'),undefined,1,undefined);
  }
 }
 for(const [project,{def}] of progress)if(!done.has(project))notes.def('research',def,'dropped',project,'Prérequis d’Elsewhere non terminés : progrès non repris.');
 const current=save.research.current?lookup(RESEARCH_MAP,save.research.current):undefined;
 if(current&&!isDropped(current)&&researchPrerequisite(w,current.to)===undefined&&readProjectProgress(w.research,current.to)?.completedAt===undefined){
  // Selecting a project with no accrued points is itself real source state.
  projectProgress(w.research,current.to);w.research.project=current.to;
 }
}

// ---- Calendar ---------------------------------------------------------------------------------
function importCalendar(ctx:ImportContext):void {
 const {save,w,notes}=ctx,absCore=save.gameStartAbsTick+save.ticksGame;
 if(!ctx.geographic||!w.worldMaps||w.climate?.revision!==4||w.planet?.revision!==3){notes.lost('time','Date de la sauvegarde non reprise (carte sans planète) : calendrier d’Elsewhere par défaut.');return;}
 const civil=Math.floor(absCore/10);
 // Anchor so that the local clock now reads the save's absolute date.
 const anchor=civil-w.tick;
 try{
  const before={maps:w.worldMaps.calendarOrigin,climate:w.climate.calendarOrigin};
  w.worldMaps.calendarOrigin=anchor;
  const climate=createGeographicSiteClimate256(w.planet,w.climate.tileId,{tick:w.climate.adoptedAt,calendarOrigin:anchor});
  w.climate.calendarOrigin=climate.calendarOrigin;
  const date=climateDate(w),quadrums=['Aprimay','Jugust','Septober','Decembary'];
  notes.mapped('time',`Date reprise : jour ${date.day} de ${quadrums[date.quadrum]??date.quadrum}, année ${date.year} (${Math.floor(save.ticksGame/60000)} jours de jeu dans la sauvegarde ; ancre du calendrier ${before.maps} → ${anchor}).`);
  notes.def('time','Date du calendrier','exact',`${date.day} ${quadrums[date.quadrum]??date.quadrum} ${date.year}`);
 }catch(error){notes.lost('time',`Date non reprise (${error instanceof Error?error.message:String(error)}).`);}
}

// ---- Final reconciliation -----------------------------------------------------------------------
function finalize(ctx:ImportContext):void {
 const w=ctx.w;
 refreshStock(w);reconcilePower(w);restoreImportedPowerState(ctx);invalidateTerrainJournal(w.tiles);
 if(w.home)w.home=[...new Set(w.home)].sort((a,b)=>a-b);
 assignImportedPens(w);
}
/** RimWorld saves no pen assignment: a roamer standing in an enclosed pen
 * belongs to it (AnimalPenUtility.GetCurrentPenOf). Elsewhere keeps that
 * membership in domestic.penMarkerId, which holds the animal inside its pen;
 * without it an imported herd walked out whenever the gate opened. */
export function assignImportedPens(w:World):void {
 invalidateAnimalPens(w);
 for(const a of w.wildlife?.animals??[]){
  if(!a.domestic||a.domestic.penMarkerId!==undefined||!PEN_ANIMALS.includes(a.species))continue;
  const pen=animalPenAt(w,a.x,a.z);if(!pen?.closed)continue;
  const marker=w.structures.find(s=>s.id===pen.markerId);
  if(marker?.pen?.accepted.includes(a.species))a.domestic.penMarkerId=pen.markerId;
 }
}
