import {crawlLabel649} from './sim/crawl-649';
import {mortarManLabel649} from './sim/mortar-man-649';
import {autoHomeActive578} from './sim/auto-home-578';
import {autoRebuildActive656} from './sim/auto-rebuild-656';
import {isPaintTool438,type PaintColor438} from './sim/surface-paint-state-438';
import {isThingAreaAction} from './sim/animal-area-orders';
let nativePaintColor438:PaintColor438='Structure_Red';
import {buildNativeLetterDialog,decisionLetterCommand} from './ui3d/native-letter-dialog';
import {buildingCard,itemCard,openStatCard} from './ui3d/native-stat-card';
import {ransomAcceptBlock604} from './sim/ransom-demand-604';
import {NativeWindowStack,nativeWindowLayer} from './ui3d/native-window-stack';
import {isConduitKind} from './sim/conduit-kinds-382.ts';
import { storedPriority } from './sim/work-types.ts';
import {isSchema300OrLater} from './sim/schema-compatibility-257.ts';
import {idleWanderTask300} from './sim/idle-wander-300.ts';
import {isSchema298OrLater} from './sim/schema-compatibility-257.ts';
import {isShipComputerSensorsKind298} from './sim/ship-computer-sensors-content-298';
import {isCorePhysicalSchema297} from './sim/physical-schema-297.ts';
import {updateShipAssemblyInspection276} from './ui/ship-assembly-inspection-276';
import {NativeStage} from './ui3d/NativeStage';
import {refreshNativePage} from './ui3d/native-page-refresh';
import {nativeTextEntitiesFor} from './ui3d/native-text-entities';
import {createNativeFrontMenu} from './ui3d/native-front';
import {browserRimWorldTexts} from './lore/rimworld-texts';
import {onLoreTextsChange} from './lore/lore-text';
import {buildNativePanel,buildNativeToolPalette,syncNativePanelState,resetNativePanelSession,selectNativeQuest} from './ui3d/native-panels';
import {buildNativeEncounter,buildNativeFactions,setNativeWorldTab,focusNativeCaravanTrade} from './ui3d/native-world';
import {nativeOrderPage,cancelNativeOrderPage} from './ui3d/native-orders';
import {nativeHelpPage} from './ui3d/native-help';
import {createNativeGuidance,type NativeGuidanceCard} from './ui3d/native-guidance-card';
import {loadingTips} from './ui3d/native-tips';
import {createGuidanceCardSession,startingArrivalPending} from './ui/guidance-card';
import {mainTabForKey,paletteToolForKey} from './ui/main-tab-hotkeys';
import {KEY_PREFERENCES_STORAGE,boundAmong,keyBound,parseKeyPreferences,serializeKeyPreferences,setKeyPreferences,type KeyPreferences} from './ui/key-bindings';
import {loadKeyboardLayoutLabels,physicalLetter} from './ui/physical-keys';
import {gotoLineRoots} from './ui/multi-goto';
import {CAMERA_CONTROLS_PREFERENCE_KEY,parseCameraControls,type CameraControlsPreference} from './ui/camera-controls-preference';
import {createNativeSaveManager} from './ui3d/native-saves';
import {createNativeLocalTrade} from './ui3d/native-local-trade';
import {createColonyNaming657} from './ui3d/native-names-657';
import {createNativeFactionComms298} from './ui3d/native-faction-comms-298';
import {buildNativeArrivals} from './ui3d/native-arrivals';
import type {NativeDomainAlert} from './ui3d/native-domain-alerts';
import {buildNativeInspector,setNativeInspectorTab,resetNativeInspectorSession} from './ui3d/native-inspector';
import {applyCardboardUiTheme} from './ui3d/prototype-art';
import {applyNativeInkTheme,NATIVE_INK} from './ui3d/native-ui-scale';
import {applyDomUiTheme,parseUiTheme,normalizeUiTheme,UI_THEME_PREFERENCE_KEY,type UiTheme} from './ui3d/ui-theme';
import {blueprintStorageSettings380} from './sim/blueprint-storage-380';
import {journalPictogram} from './ui/journal-events';
import {drawJournalPictogram} from './ui/journal-pictograms';
import {NativeHudCards} from './ui3d/native-hud';
import {NativeLetterStack} from './ui3d/native-letter-stack';
import {dueChoiceLetter390,isDecisionOffer,isWorldTarget659,LETTER_CLASSES_352,type Letter352,type LetterTarget352} from './sim/letters-352';
import {messageCueClasses659,MESSAGE_LIFE_MS_659,NativeMessageFeed659,type ShownMessage659} from './ui3d/native-messages-659';
import type {NativeHudViewAction} from './ui3d/native-hud';
import {NativeEnvironmentStatsReader,type NativeEnvironmentModes} from './ui3d/native-environment-stats';
import {NATIVE_DOCK_PREFERENCE_KEY,parseNativeDockPreferences,NATIVE_UI_SCALE_PREFERENCE_KEY,parseNativeUiScale,normalizeNativeUiScale,type NativeDockPreferences} from './ui3d/native-preferences';
import {GRAPHICS_STYLE_PREFERENCE_KEY,effectiveGraphicsStylePreferences,normalizeGraphicsStylePreferences,type GraphicsStylePreferences} from './ui3d/native-preferences';
import {GROUND_GRASS_PREFERENCE_KEY,TEXTURE_PREFERENCE_KEY,readColonyGraphicsPreferences} from './render/colony-graphics-preferences';
import {ASSET_SET_PREFERENCE_KEY,currentAssetSet,setCurrentAssetSet,type AssetSet} from './render/asset-set';
import {graphicsStyleComparisonsShareScene,type GraphicsStyleComparisonResult} from './render/graphics-style-comparison';
import {installNativeCardboardCursors} from './ui/native-cardboard-cursors';
import type {NativeUiState,NativeUiActions,NativePage,NativeControl} from './ui3d/native-contract';
import {NativeDialogPause} from './ui3d/native-dialog-pause';
import {createNativeShipTerminal298,readAdoptedShipCredits298} from './ui3d/native-ship-terminal-298';
import type {ConstructionMaterial} from './sim/construction-materials';
import type {CampEntryProgressMessage256,CaravanEncounterProgressMessage261} from './bridge/protocol';
import {isShipPartKind276,SHIP_PART_DEFAULT_ORIENTATION_276} from './sim/ship-part-content-276';
import {updateShipReactorInspection275} from './ui/ship-reactor-inspection-275';
import {SceneApplicationContext} from './render/SceneApplicationContext';
import {groupGeographicTradeTarget256} from './sim/group-geographic-post-256';
import {updateColonistCard} from './ui/colonist-card';
import {groupWorld} from './sim/world-map-authority';
import {CaravanEncounterDialog261} from './ui/caravan-encounter-dialog-261';
import {createMainWorldCreationCallbacks256} from './ui/world-creation-main';
import type {WorldCreationCallbacks256,WorldCreationTicket256} from './ui/world-creation-contract';
import {ancientMonumentDescription256} from './ui/ancient-monument-inspection-256';
import {geyserInspection256} from './ui/geyser-inspection-256';
import {knownPosition256,knownPile256,knownBuilding256,knownNutrition256} from './ui/exploration-readers-256';
import {explorationEnabled256} from './sim/exploration-state-256';
import {cellNotificationTarget,knownNotificationTarget256} from './ui/notification-focus';
import {localRoadPropDescription256} from './ui/local-road-prop-inspection-256';
import {eggSpeciesForItem256} from './sim/animal-egg-content-v256';
import {createSettlementLimitPreference,readSettlementLimit,SETTLEMENT_LIMIT_PREFERENCE_KEY,type SettlementLimit} from './ui/settlement-limit-settings';
import type {CampaignSummary} from './sim/world-map-state';
import {createMapRegistryPanel,createMapJumpTo,type JumpToEntry} from './ui/map-registry-panel';
import {adoptSettlementNames657,campaignUIFacts,mapDisplayName,readMapRegistryState,readJumpToEntries,readPlanetObjects,type CampaignUIState} from './ui/map-registry-adapter';
import {createPlanetView} from './ui/planet-view';
import type {ThreatPauseMode,ThreatPauseToken,UrgentThreatReceipt} from './bridge/urgent-threats';
import {THREAT_PAUSE_PREFERENCE_KEY,createThreatPausePreference,readThreatPausePreference,createDeferredResumeGuard} from './ui/threat-pause-settings';
import {createUrgentThreatFeedback,urgentThreatLabel,type UrgentThreatTarget} from './ui/urgent-threat-feedback';
import { createAllowedAreaControls } from './ui/allowed-area-controls';
import './ui/allowed-area-controls.css';
import { createFirstDayGuide,readFirstDayGuide } from './ui/first-day-guide';
import {createFirstGesturesLearning,FIRST_GESTURES_STORAGE_KEY} from './ui/first-gestures-learning';
import {createFirstGesturesGuide} from './ui/first-gestures-guide';
import {createLearningRuntime,installLearningCameraInput,LEARNING_TICK_MS,type LearningRuntime} from './ui/learning-runtime';
import {learningHighlightTags} from './ui/native-highlight-tags';
import {createTutorialEngine349,type TutorialEngine349} from './ui/tutorial-engine-349';
import {tutorialCommandActions349,tutorialInspectorTag349,tutorialMainTabEvent349,tutorialMainTabTag349,tutorialStuffTag349,tutorialToolTag349,type TutorialAction349} from './ui/tutorial-actions-349';
import {NativeTutorialCard} from './ui3d/native-tutorial-card';
import { createStartingArrivalUI } from './ui/starting-arrival';
let allowedAreaEditId:number|undefined;
import {PresentationQueue} from './render/PresentationQueue';
import {PresentationChanges} from './bridge/presentation-changes';
import {ConfirmedStructurePhaseReader} from './render/ConfirmedStructurePhases';
import {createClosedMainMapIntentReader} from './render/closed-main-map-intents';
import { isBedKind } from './sim/bed-kinds';
import { bedSlotsCount } from './sim/bed-slots';
import { bedRestEffectiveness } from './sim/furniture-stats';
import { mentalCrisisView } from './sim/mental-presentation';
import { bedHealPerDay,bedImmunityFactor,bedTendOffset,bedSurgeryFactor } from './sim/hospital-medical-stats';
import {vitalsMonitorInspection} from './ui/vitals-monitor-inspection';
import {toolCabinetInspection355} from './ui/tool-cabinet-inspection-355';
import { createCommercialUI } from './ui/commercial-panel';
import {appearanceOf} from './sim/pawn-appearance';
import {humanLimbVisualMask} from './render/human-anatomy-presentation';
import {portraitDataUrl,portraitExpressionOf,prewarmPortraitFaces,setPortraitPersonalizedTextures} from './ui/pawn-portrait';
import {updatePawnAppearanceInspection} from './ui/pawn-appearance-inspection';
import {pawnBaseColor} from './render/pawn-appearance-shape';
import { createColonyEconomyUI } from './ui/colony-economy';
import {QUALITY_LABELS,equippedWeapon,isRangedWeaponItem} from './sim/equipment-rules';
import {structureBeauty} from './sim/room-beauty';
import { floraDefinition } from './sim/biome-flora';
import { updateBurialControls } from './ui/burial-controls';
import { updateHygieneControls } from './ui/hygiene-controls';
import { isBuildableFloor } from './sim/flooring';
import { createOrbitalTradeUI } from './ui/orbital-trade-panel';
import { createTradeUI } from './ui/trade-panel';
import { climateControls } from './ui/climate-inspection';
import { createSiteHud } from './ui/site-hud';
import { createResourceLedger } from './ui/resource-ledger';
import { installArchitectWorkbench } from './ui/architect-workbench';
import { installTimeControls } from './ui/time-controls';
import { WEATHER } from './sim/weather-definitions';
import { perceivedWeather, weatherRainRate } from './sim/weather';
import { windIntensity } from './sim/wind-rules';
import { firePosition } from './sim/fire-rules';
import { calendarTick } from './sim/calendar';
import { GameSession, SAVE_KEY, PREVIOUS_KEY } from './ui/game-session';
import { BrowserSaveRepository } from './ui/save-repository';
import { AutosaveScheduler, AUTOSAVE_PREFERENCE_KEY, autosaveMinutes } from './ui/autosave';
import { createSaveManager } from './ui/save-manager';
import { fetchTestColonies, readSaveFile, readTestColony } from './ui/test-colonies';
import { startRimWorldImport } from './ui/rimworld-import';
import { createFrontMenu,type FrontMenuOptions } from './ui/front-menu';
import { bindRenderPerformanceControls } from './ui/render-performance-controls';
import { SHADOW_PREFERENCE_KEY, parseShadowSettings, type ShadowSettings } from './render/shadow-settings';
import { ANIMATION_PREFERENCE_KEY, parseAnimationSettings, type AnimationSettings } from './render/animation-settings';
import {DESIGNATION_VISIBILITY_KEY,designationMinCellPixels,designationVisibilityLabel} from './ui/designation-visibility';
import {ITEM_LABEL_VISIBILITY_KEY,itemLabelMinCellPixels,itemLabelVisibilityLabel} from './ui/item-label-visibility';
import {applyUiFont,readUiFont,saveUiFont,UI_FONT_CHOICES,type UiFontId} from './ui/ui-fonts';
import {DECOR_OCCLUSION_KEY} from './render/decor-occlusion-settings';
import {DIORAMA_PREFERENCE_KEY} from './render/diorama-settings';
import {ROOM_PREFERENCE_KEY} from './render/room-settings';
import {LIGHTING_PREFERENCE_KEY,DEFAULT_LIGHTING_SETTINGS,LIGHTING_CONTROLS,parseLightingSettings,lightingPercentLabel,type LightingSettings} from './render/lighting-settings';
import type { PawnTrack } from './bridge/motion-tracks';
import { SCENARIOS, type ScenarioId } from './sim/scenario-definitions';
import { INFECTION_UNIT,infectionStage } from './sim/infection-rules';
import { FLU_UNIT,fluStage } from './sim/flu-rules';
import { IMMUNE_DISEASE_UNIT,immuneDiseaseStage } from './sim/immune-diseases-rules';
import { IMMUNE_DISEASE_KINDS } from './sim/immune-diseases-types';
import { corpseStage } from './sim/corpses';
import { updateAnimalsPanel } from './ui/animals-panel';
import type { AutoSlaughterConfig } from './sim/auto-slaughter-state';
import { updateWildlifePanel } from './ui/wildlife-panel';
import { createHeatwaveUI } from './ui/heatwave';
import { createWeatherConditionUI, weatherConditionLabel } from './ui/weather-inspection';
import { createShortCircuitUI } from './ui/short-circuit';
import { createFlashstormUI } from './ui/flashstorm';
import { createSolarFlareUI } from './ui/solar-flare';
import { updateResearchPanel,type ResearchPanelActions } from './ui/research-panel';
import { specificWorkActivity } from './ui/work-activity';
import { actionProgress } from './render/action-feedback';
import {coupleActivity285} from './ui/couple-activity-285';
import { createScoutUI } from './ui/scout-panel';
import {createCampPreparationView256} from './ui/camp-preparation-view-256';
import { createGroupPanel } from './ui/group-panel';
import { createGroupAdapters, readGroupPanelSnapshot } from './ui/group-adapter';
import { createQuestUI } from './ui/quests';
import {storagePreset} from './ui/storage-presets';
import { mountStorageControls, type MountedStorageControls as StorageControls, type StorageControlSettings } from './ui/storage-item-controls';
import { stockpileZoneCells, stockpileZoneId, stockpileCellsByZoneId } from './sim/stockpile-zones';
import { isShelfKind } from './sim/shelf-storage';
import { storageFurnitureControlOptions,updateShelfInspection } from './ui/shelf-inspection';
import {createLinkedStorageControls286,linkedStoragePasteScope286} from './ui/linked-storage-286';
import {updateCryptosleepInspection271} from './ui/cryptosleep-inspection-271';
import {updateShipCasketInspection277} from './ui/ship-casket-inspection-277';
import './ui/zone-controls.css';
import './ui/storage-item-controls.css';
import { updateUnfinishedInspection } from './ui/unfinished-inspection';
import { createSocialInspection,updateSocialInspection } from './ui/social-inspection';
import { createRaidUI } from './ui/raids';
import { createStatusAlerts } from './ui/status-alerts';
import type { NotificationTarget } from './ui/notification-focus';
import { barrierHp,barrierMaxHp,isBarrier } from './sim/barriers';
import { resourceMaxHp, structureMaxHp } from './sim/thing-damage-rules';
import { rockMaxHP } from './sim/mining-rules';
import { createArrivalUI } from './ui/arrivals';
import { createMoodInspection,updateMoodInspection } from './ui/mood-inspection';
import { isColonist,activeThreat } from './sim/affiliation';
import { prisonBreakActive } from './sim/prison-break-state';
import { ShootingControls } from './ui/shooting-controls';
const shootingControls=new ShootingControls();
import { createDraftControls,updateDraftControls,toggleDraft,draftLabel,draftedPawns } from './ui/drafting-controls';
import { apparelProjection,apparelAppearance } from './render/character-apparel';
import { createEquipmentInspection,updateEquipmentInspection } from './ui/equipment-inspection';
import { equipmentProjection,equipmentDescription } from './render/character-equipment';
import { bedControls,updateBedControls } from './ui/bed-controls.ts';
import { medicalBleed } from './sim/injury-state';
import { createHealthInspection,updateHealthInspection,healthSurgeryActionsAvailable280 } from './ui/health-inspection';
import { createPrisonerInspection,updatePrisonerInspection } from './ui/prisoner-inspection';
import { createSkillsInspection, updateSkillsInspection, updateWorkSkills } from './ui/skills-inspection';
import { BACKGROUND_SKILL_IDS, backgroundSkillRefusal } from './sim/colonist-backgrounds';
import { BACKGROUND_SKILL_LABELS, backgroundSummary, backgroundRestrictionRows, updateBackgroundWorkControl } from './ui/background-inspection';
import { updateCoolerControls } from './ui/cooler-controls';
import { powerInspection } from './ui/power-inspection';
import { nutrientPasteInspection,pasteTaskLabel } from './ui/nutrient-paste-inspection';
import { televisionInspection } from './ui/television-inspection';
import { updatePowerControls } from './ui/power-controls';
import { buildingLabels } from './ui/building-labels';
import {workPlacementWarning} from './ui/work-placement-warning';
import { outdoorTemperature } from './sim/temperature';
import { SnapshotHud } from './ui/snapshot-hud';
import { isRoofArea } from './sim/roof-rules';
import { stationRecipe } from './sim/production-recipes';
import { RoomInspection } from './ui/room-inspection';
import { constructionControls, constructionDeliveryLabel, structureFootprintLabel,placementMaterial } from './ui/construction-controls';
import {ConstructionMaterialChoices} from './ui/construction-material-choice';
import {constructionThingLabel,constructionCostText} from './ui/construction-material-presentation';
import {registeredMapId} from './sim/world-map-context';
import { constructionRecipe } from './sim/construction-materials';
import { rockInspection } from './ui/geology-inspection';
import { hoverTemperatureText } from './ui/hover-temperature';
import { mapDataOverlayPixels657, type MapDataModes657 } from './ui/map-data-overlay-657';
import { cycledColonist } from './ui/colonist-cycle';
import { doorControls, updateDoorControls } from './ui/door-controls';
import { penControls, updatePenControls } from './ui/pen-controls';
import {firefoamControls290,updateFirefoamControls290} from './ui/firefoam-controls-290';
import {spikeTrapControls} from './ui/spike-trap-controls';
import { furnitureControls, updateFurnitureControls } from './ui/furniture-controls';
import { furnitureObject, furnitureIntentAt } from './sim/furniture-rules';
import { fireControls, updateFireControls } from './ui/fire-controls';
import { PawnSelection } from './ui/pawn-selection';
import { createAnimalInspector, updateAnimalInspector } from './ui/animal-inspector';
import type {AnimalAreaActions287} from './ui/animal-area-287';
import {isSchema286OrLater} from './sim/schema-compatibility-257';
import { updateAnimalSpotControls } from './ui/animal-sleeping-spot-inspection';
import { createMechanoidInspector, updateMechanoidInspector } from './ui/mechanoid-inspection';
import { mechanoidView } from './sim/mechanoid-presentation';
import './ui/animal-inspector.css';
import { animalSpecies } from './sim/animal-species';
import { OrderMenu } from './ui/order-menu';
import {personalOrderCommands378} from './ui/order-queue-378';
import type { SelectionGesture } from './render/PawnSelectionInput';
import { createScheduleControls } from './ui/schedule-controls';
import {createDrugPolicyControls265} from './ui/drug-policy-controls-265';
import {brewingInspection265} from './ui/brewing-inspection-265';
import { createFoodPolicyControls } from './ui/food-policy-controls';
import { createApparelPolicyControls } from './ui/apparel-policy-controls';
import { billControls, updateBillControls } from './ui/bill-controls';
import { growingControls } from './ui/growing-controls';
import { plantInspection, growingTemperatureInspection } from './ui/plant-inspection';
import { BIOME_LABELS,HILLINESS_LABELS } from './sim/site';
import { choppable,harvestable,isPlant } from './sim/plants';
import {growingPlantLabel291} from './sim/forestry-content-291';
import './style.css';
import './ui/colonist-inspector.css';
import './ui/cell-inspector.css';
import './ui/inspection-dossiers.css';
import { presentCellDescription, type CellHealth } from './ui/cell-inspector';
import { clickedMapObject,mapObjectExists,nextMapObject,type MapObjectSelection } from './ui/map-object-selection';
import { DEFAULT_PLAN_COLOR_369,planById369,planLabel369,type PlanColor369 } from './sim/plans-369';
import {mapObjectGroupCells,mergeMapObjectGroups} from './ui/map-object-group-selection';
import {mapObjectActions,mapObjectGroupActions,mapSelectionShortcut} from './ui/map-object-actions';
import {carpetEyedropper,stepGameSpeed} from './ui/map-interaction-shortcuts';
import {DRAW_STYLE_CATEGORIES,DRAW_STYLE_PREFERENCE,cycleDrawStyle,drawStyleCategory,readDrawStyleMemory,type DrawStyle} from './ui/designator-draw-styles';
import {uninstallStrokeTargets} from './ui/designator-uninstall';
import {createNativeMapSearch,type NativeMapSearchTarget} from './ui3d/native-map-search';
import { MapHoverLightCache,mapHoverLines } from './ui/map-hover-readout';
import {installHoverReadoutLayout} from './ui/hover-readout-layout';
import { mapCellDetails } from './ui/map-cell-details';
import './ui/map-details.css';
import './ui/cursors.css';
import { pictogramDataUrl } from './ui/pictograms';
import { isMinifiedTree } from './sim/tree-transfer';
import { installVisualIdentity, type UiIcon } from './ui/visual-identity';
import { installArchitectIcons } from './ui/architect-icons';
import { syncToolCursor } from './ui/tool-cursors';
import { mountColonistInspector, updateColonistInspector, colonistInspectorState, type ColonistInspectorState } from './ui/colonist-inspector';
import { installTooltips, dismissTooltip, setTooltip } from './ui/tooltip';
import { installTextSelectionGuard } from './ui/text-selection';
import { pawnNeedsMarkup, updatePawnInspection } from './ui/pawn-inspection';
import { openObjectInformation } from './ui/object-information';
import { itemInformation } from './ui/item-information';
import {deteriorationInspection} from './ui/deterioration-inspection';
import {minifiedTreeDescription} from './ui/minified-tree-inspection';
import { healthCapacityRows } from './ui/health-inspection';
import {captureFoodReadability,type FoodReadability} from './sim/food-readability';
import { ITEM_DEFINITIONS, availableNutrition } from './sim/items';
import { foodFreshnessLabel } from './ui/food-freshness';
import { SimulationClient } from './bridge/SimulationClient';
import type {SnapshotReader} from './bridge/SimulationClient';
import {readNativeCorePhaseInput297,createPrivateNativeCloneResidentLane379,type PrivateNativeCloneResidentLane379} from './bridge/native-clone-resident';
import {trustResidentActorClones} from './bridge/resident-actors-section';
import {MainFrameAdmissionFIFO} from './bridge/main-frame-admission-fifo';
import {readResidentWorkerMessage} from './bridge/resident-protocol';
import type { AudioCue } from './bridge/audio-cues';
import { AudioDirector } from './audio/AudioDirector';
import { alertCue, clockCue, commandCue, letterCue, nativeActivationCue, questOutcomeCues, tutorialLessonCue } from './audio/interface-cues';
import { MUSIC_TRACKS, MusicDirector, musicTimeOfDay } from './audio/MusicDirector';
import { climateDate } from './sim/site-climate';
import { loadGainOffsets } from './audio/gain-offsets';
import { developerPagesForMode } from './ui/developer-pages';
import { ambientCameraGain, FoliageAmbience, gameAmbienceSources, insectsCameraGain, windCameraGain } from './audio/ambience';
import { createNearbyFireCollector, createNearbyMachineCollector, MACHINE_LOOP_STRUCTURES, runningMachineAudioSource,ResidentContinuousStructures379 } from './audio/continuous';
import { createDeveloperMode } from './ui/developer-mode';
import { buildNativeDevPanel,devTargetId,DEV_PANEL_ID,type DevPanelHost,type DevPanelView } from './ui3d/native-dev-panel';
import type { DevAction } from './sim/dev-actions';
import { listenerPose, type AudioCamera } from './audio/spatial';
import { ColonyRenderer } from './render/ColonyRenderer';
import { SceneStructurePreparation } from './render/SceneStructurePreparation';
import { SceneLightTopology } from './render/SceneLightTopology';
import { EnvironmentLightField } from './render/EnvironmentLightField';
import { EnvironmentLighting } from './render/EnvironmentLighting';
import type { JobKind, Pawn, World, WorkType, Orientation, AreaAction, Cell, Command } from './sim/types';
import { TICKS_PER_DAY } from './sim/types';
import { DEFAULT_MAP_SIZE, MAP_SIZE_PRESETS } from './sim/map-config';
import { footprintCells, queryJobStatus, queryPawnStatus } from './sim/index';
import {STRUCTURE_DEFINITIONS} from './sim/definitions';
import { gameLayout, storageSettings, toolDefinitions, workColumns } from './ui/layout';
import {bindScenarioStats655} from './sim/scenario-stats-655';
import {planetDestroyed655} from './sim/scenario-rules-655';
import {SCENARIO_IMPACT_PAGE_655,SCENARIO_START_PAGE_655,scenarioImpactDialog655,scenarioStartDialog655} from './ui3d/native-scenario-start-655';
import {architectAvailabilityKey,architectToolAvailable,architectCategoryAvailable} from './ui/architect-availability';
import type { ArchitectCategory, Panel, Tool } from './ui/layout';
import { ROTATABLE_TOOLS } from './ui/placement-rotation';
import { updateMiniTurretControls } from './ui/mini-turret-controls';
import { miniTurretView,turretSeconds } from './sim/mini-turret-presentation';

import { updateRecreationInspection } from './ui/recreation-inspection';
import { gatherSpotControls, updateGatherSpotControls } from './ui/gather-spot-controls';
import './ui/visual-identity.css';
import './ui/site-hud.css';
import './ui/resource-ledger.css';
import './ui/architect-workbench.css';
import './ui/time-controls.css';
import './ui/first-day-guide.css';
import './ui/first-gestures-guide.css';
import {setResidentDeltaValidationInterval} from './bridge/resident-presentation-assembler';
import {LaunchProgress,type LaunchKind,type LaunchStage} from './ui/launch-progress';
import {buildNativeLaunchPage} from './ui3d/native-launch';
import {yieldToPaint} from './render/presentation-preparation-progress';
import {prewarmNativeGlobe} from './ui3d/NativeGlobe';
import {planetGeography256} from './sim/planet-geography-256';
// The Worker is this same build. Deep save-grade validation of every adopted
// delta froze the main thread on large colonies; sample it every 5 min
// (checkpoints and the first delta after them are always fully validated).
// A single deep pass costs ~100 ms on a large colony: a visible freeze, so
// it stays rare. Saves are validated on their own thread.
setResidentDeltaValidationInterval(300000);
const jobLabels: Record<JobKind, string> = {'animal-sleeping-box':'Construction de la caisse de couchage pour animal','animal-bed':'Construction du lit pour animal','flood-light':'Construction du projecteur','rocket-swarm-turret':'Construction de la tourelle lance-roquettes','ornate-door':'Construction de la porte ouvragée','watermill-generator':'Construction du moulin à eau','megascreen-television':'Télévision géante','psychic-emanator':'Installation de l’émetteur psychique','vanometric-power-cell':'Installation de la cellule vanométrique','infinite-chemreactor':'Installation du chimioréacteur infini','flatscreen-television':'Construction du téléviseur à écran plat','moisture-pump':'Construction de la pompe à humidité','wall-torch':'Construction de la torche murale','long-range-scanner':'Scanner minéral à longue portée','marriage-spot':'Lieu de mariage','party-spot':'Lieu de fête','caravan-packing-spot':'Point d’attache de caravane','pod-launcher':'Lanceur de capsules','transport-pod':'Capsule de transport', telescope:'Télescope','egg-box':'Construction de la boîte à œufs','tool-cabinet':'Construction de l’armoire à outils','ship-computer':'Construction de l’ordinateur de vaisseau','ship-sensors':'Construction des capteurs de vaisseau', 'firefoam-popper':'Construction du diffuseur de mousse', 'ship-cryptosleep-casket':'Construction du caisson spatial','ship-beam':'Construction de la poutre structurelle de vaisseau','ship-engine':'Construction du moteur Johnson–Tanaka', 'ship-reactor':'Construction du réacteur stellaire', 'cryptosleep-casket':'Construction du caisson de cryptosommeil', 'fueled-smithy':'Construction de la forge à combustible','electric-smithy':'Construction de la forge électrique', brewery:'Construction de la brasserie','fermenting-barrel':'Construction du fût de fermentation', 'geothermal-generator':'Construction de la centrale géothermique', column:'Construction de la colonne',urn:'Construction de l’urne','stele-large':'Construction de la grande stèle','stele-grand':'Construction de la stèle monumentale',sarcophagus:'Construction du sarcophage', 'torch-lamp':'Construction de la lampe-torche', 'build-bridge':'Construction du pont','remove-bridge':'Retrait du pont', vent:'Construction de la bouche d’aération', 'extract-tree':'Déracinement de l’arbre','replant-tree':'Replantation de l’arbre', 'sleeping-spot':'Couchage au sol', shelf:'Construction de l’étagère', 'small-shelf':'Construction de la petite étagère',bookcase:'Construction de bibliothèque','small-bookcase':'Construction de petite bibliothèque', 'spike-trap':'Construction du piège à pointes','ied-high-explosive':'Construction du piège EEI explosif','ied-incendiary':'Construction du piège EEI incendiaire','ied-emp':'Piège EEI à IEM','ied-smoke':'Piège EEI fumigène','ied-firefoam':'Piège EEI à mousse','ied-antigrain':'Piège EEI à ogive antigrain', 'electric-crematorium':'Construction du crématorium électrique','electric-smelter':'Construction de fonderie électrique','animal-sleeping-spot':'Emplacement de couchage animal', 'biofuel-refinery':'Construction de la raffinerie de biocarburant','chemfuel-generator':'Construction du générateur à biocarburant', 'nutrient-paste-dispenser':'Construction du distributeur de pâte nutritive',hopper:'Construction de la trémie', 'orbital-beacon':'Construction de la balise orbitale','comms-console':'Construction de la console de communication', 'deep-drill':'Construction de foreuse profonde','ground-scanner':'Construction du scanner souterrain', 'vitals-monitor':'Construction du moniteur vital', 'drug-lab':'Construction du laboratoire de chimie', 'hydroponics-basin':'Construction du bac hydroponique', 'mini-turret':'Construction de mini-tourelle automatique',mortar:'Construction du mortier','foam-turret':'Construction de la tourelle à mousse','autocannon-turret':'Construction de la tourelle autocanon','uranium-slug-turret':'Construction de la tourelle à uranium','animal-flap':'Construction de la chatière', 'tube-television':'Construction de télévision cathodique', sandbags: 'sacs de sable', barricade:'barricade', fence:'Clôture','fence-gate':'Portillon',autodoor:'Porte automatique','pen-marker':'Marqueur d’enclos', 'art-bench':'Atelier de sculpture','small-sculpture':'Petite sculpture','large-sculpture':'Grande sculpture','grand-sculpture':'Sculpture monumentale', 'machining-table':'Atelier d’usinage','fabrication-bench':'Établi de fabrication','hi-tech-research-bench':'Bureau de recherche haute technologie','multi-analyzer':'Multi-analyseur', grave:'Creuser une tombe','smooth-wall':'Lissage du mur','smooth-floor':'Lissage du sol','lay-floor':'Pose de sol','remove-floor':'Retrait de sol', heater:'Radiateur','wind-turbine':'Éolienne',flick:'Actionner un interrupteur', 'waterproof-conduit':'Construction de câble étanche','power-conduit':'Construction du câble','hidden-conduit':'Construction du câble dissimulé', 'power-switch':'Construction de l’interrupteur', battery:'Construction de la batterie', 'solar-generator':'Construction du générateur solaire', 'fueled-stove':'Cuisinière à bois','electric-stove':'Cuisinière électrique','butcher-table':'Table de boucherie', 'butcher-spot':'Emplacement de boucherie', cooler:'Climatiseur', 'research-bench':'Bureau de recherche','tailor-bench':'Établi de tailleur','electric-tailor-bench':'Établi de tailleur électrique', 'crafting-spot':'Emplacement d’artisanat', repair:'Réparation', 'fix-breakdown':'Remplacement du composant', 'wood-generator':'Construction du générateur à bois', 'sun-lamp':'Construction de la lampe horticole', 'standing-lamp':'Construction de la lampe', 'passive-cooler':'Construction du refroidisseur passif', 'build-roof':'Pose de toit', 'remove-roof':'Retrait de toit', door:'Construction de la porte', stonecutter:'Construction de la table de taille', mine:'Minage', uninstall:'Désinstallation',install:'Réinstallation', deconstruct: 'Déconstruction', chop: 'Abattage', harvest: 'Récolte', cut: 'Coupe de plante', sow: 'Semis', wall: 'Construction du mur', 'double-bed':'Construction du lit double', 'royal-bed':'Construction du lit royal', bedroll:'Construction du sac de couchage', bed: 'Construction du lit', 'hospital-bed':'Construction du lit d’hôpital', table: 'Construction de la table','table-square':'Construction de la table carrée','table-long':'Construction de la table longue','table-large':'Construction de la grande table','couch':'Construction du canapé','double-bedroll':'Construction du sac de couchage double','double-sleeping-spot':'Couchage au sol double','wall-lamp':'Construction de l’applique murale', stool: 'Construction du tabouret','dining-chair':'Construction de la chaise',armchair:'Construction du fauteuil','end-table':'Construction de la table de chevet',dresser:'Construction de la commode','flower-pot':'Construction du pot de fleurs', horseshoes: 'Construction du piquet de fers à cheval', 'chess-table': 'Construction de la table d’échecs','hoopstone-ring':'Construction de l’anneau de lancer de pierres','billiards-table':'Construction de la table de billard','game-of-ur-board':'Construction du plateau du jeu royal d’Ur','poker-table':'Construction de la table de poker', campfire: 'Construction du feu de camp' };
const stateLabels: Record<Pawn['state'], string> = { resting:'Au lit pour soins', downed:'À terre', dead:'Décédé', idle: 'Inoccupé', moving: 'En chemin', working: 'Au travail', sleeping: 'Se repose', hungry: 'A faim', eating: 'Mange', recreating: 'Se divertit' };
const rotatableTools=ROTATABLE_TOOLS;
const resourceLabels = { daylily:'Hémérocalle',rose:'Rosier',strawberry:'Fraisier',smokeleaf:'Fumefeuille',psychoid:'Psychoïde', tinctoria: 'Tinctoria', devilstrand:'Soie du diable', hops:'Houblon', 'wild-plant':'Plante sauvage', healroot:'Racine médicinale', haygrass:'Herbe à foin', potato:'Plant de pommes de terre',corn:'Plant de maïs', tree: 'Arbre', berries: 'Buisson de baies', rock: 'Pierre au sol', rice: 'Plant de riz', cotton: 'Cotonnier' };
const params = new URLSearchParams(location.search);
const nativeMode=!(import.meta.env.DEV&&params.get('ui')==='legacy');
if(nativeMode)installNativeCardboardCursors(document.documentElement);
let nativeUi:NativeStage|undefined;
let nativeShipTerminal298:ReturnType<typeof createNativeShipTerminal298>|undefined;
let nativeHud:NativeHudCards|undefined;
let nativeLetters:NativeLetterStack|undefined;
const messageFeed659=new NativeMessageFeed659();
const nativeWindows=new NativeWindowStack();
let nativeBaseInspector:NativePage|null=null,nativeBaseTab:NativePage|null=null;
let nativeGameOptions=false;
let nativeMapSearch:ReturnType<typeof createNativeMapSearch>|undefined,mapSearchOutlineShown=false,mapGizmoShortcutBusy=false;
/** Main-thread steps of the last launch with their time; diagnostics only. */
const launchTimeline:{stage:string;at:number}[]=[];
/** Graphics device and resident layers created while the Worker still loads
 * the first colony; adopted by the next prepareWorldView. */
let earlyRenderer:ReturnType<typeof MainColonyRenderer.create>|undefined;
/** Loading screen of the colony being opened; observation only. */
let launchProgress:LaunchProgress|undefined,launchTicker:ReturnType<typeof setInterval>|undefined,launchPaintQueued=false,legacyLaunchPanel:HTMLElement|undefined;
let nativeHudHiddenInspectorKey:string|undefined;
let nativeToolPalette:'orders'|'zones'|undefined;
let nativeDockPreferences:NativeDockPreferences=(()=>{try{return parseNativeDockPreferences(localStorage.getItem(NATIVE_DOCK_PREFERENCE_KEY));}catch{return parseNativeDockPreferences(null);}})();
let nativeUiScale=(()=>{try{return parseNativeUiScale(localStorage.getItem(NATIVE_UI_SCALE_PREFERENCE_KEY));}catch{return parseNativeUiScale(null);}})();
let nativeRightDockOpen=!nativeDockPreferences.notifications;
let nativeCampProgress:CampEntryProgressMessage256|undefined;
let nativeCaravanProgress:CaravanEncounterProgressMessage261|undefined;
let nativeEncounterKey:string|undefined;
let nativeConstructionMaterial:ConstructionMaterial='wood';
const nativeConstructionChoices=new ConstructionMaterialChoices();
let nativeConstructionChoiceEpoch=-1,nativeConstructionChoiceKey='',nativeResolvedMaterial:ConstructionMaterial|undefined;
function selectedConstructionMaterial(tool:Tool):ConstructionMaterial|undefined {
  if(!snapshot)return placementMaterial(tool,'wood');
  if(nativeConstructionChoiceEpoch!==session.generation){nativeConstructionChoices.reset();nativeConstructionChoiceEpoch=session.generation;nativeConstructionChoiceKey='';}
  const key=`${session.generation}:${nativePublicationRevision}:${registeredMapId(snapshot)??0}:${tool}`;
  if(key!==nativeConstructionChoiceKey){nativeConstructionChoiceKey=key;nativeResolvedMaterial=nativeConstructionChoices.resolve(snapshot,tool);}
  return nativeResolvedMaterial;
}
let nativeRoofsVisible=false,nativeZonesVisible=true,nativePerspective=false,nativeBedOwnersVisible=true;
// Core PlaySettings showFertilityOverlay, showTerrainAffordanceOverlay and showTemperatureOverlay.
const nativeMapData:MapDataModes657={fertility:false,affordance:false,temperature:false};
let nativeMapDataOwner:typeof renderer,nativeMapDataAt=0,nativeMapDataRevision=-1;
const nativeEnvironmentModes:NativeEnvironmentModes={room:false,beauty:false},nativeEnvironmentReader=new NativeEnvironmentStatsReader();
let nativeEnvironmentBlocked=true,nativePublicationRevision=0,nativeEnvironmentKey='',nativeEnvironmentAt=0;
let nativeCreationStorage:StorageControlSettings=storagePreset('stockpile');
const diagnosticStart = params.has('scenario');
document.querySelector<HTMLDivElement>('#app')!.innerHTML = gameLayout();
const creationStorageControls=mountStorageControls(document.getElementById('stockpile-items')!,storagePreset('stockpile'),()=>{});
let selectedStorageControls:StorageControls|undefined;
let selectedLinkedStorage:ReturnType<typeof createLinkedStorageControls286>|undefined;
let selectedStoragePending=0;
let storageClipboard:StorageControlSettings|undefined;
let zoneEditTarget:number|undefined;
/** Schema 369: the Planifier colour and the plan it holds (Core's SelectedPlan). */
let nativePlanColor369:PlanColor369=DEFAULT_PLAN_COLOR_369;
let planTarget369:number|undefined;
const legacyElements=new Map<string,HTMLElement>();
const el = <T extends HTMLElement = HTMLElement>(id: string) => (document.getElementById(id)??legacyElements.get(id)) as T;
const researchPanelActions:ResearchPanelActions={onOpenWork:()=>openResearchContext('work'),onOpenProduction:()=>openResearchContext('architect')};
function openResearchContext(panel:'work'|'architect'):void {
  void attempt(async()=>{await switchPanel(panel);if(panel==='architect')setCategory('production');});
}
// Only this fixed Worker/client and the fixed MAIN consumers can reach these
// decoders. The command facade exposes no adoption or World callback entry.
let firstGesturesLearning:ReturnType<typeof createFirstGesturesLearning>|undefined;
/** Learning helper: browser knowledge and real time only, never the World. */
let learningRuntime:LearningRuntime|undefined;
/** Schema 349: the tutorial's lessons (interface engine) and their card. */
let tutorialLessons:TutorialEngine349|undefined;
let nativeTutorialCard:NativeTutorialCard|undefined;
/** Core TutorSystem.AllowAction: refused with the lesson's instruction as a message. */
function tutorialAllows(action:TutorialAction349):boolean {
  const refusal=tutorialLessons?.allow(action);if(refusal===undefined)return true;
  if(refusal){audio.playInterface('ui.reject');notify(refusal,true);}
  return false;
}
/** Core TutorSystem.Notify_Event of an interface action. */
function tutorialNotify(tag:string|undefined):void {if(tag)tutorialLessons?.notify(tag);}
let drainMainAdmissionsBeforeFrame=()=>{};
let notifyMainAdmissionAvailability=()=>{};
let mainAdmissionCanFrame=()=>false;
const client = (() => {
  // External WeakMap survives virtual createDecoder during super(), without a
  // subclass field initializer overwriting the freshly created lane afterward.
  const lanes=new WeakMap<SimulationClient,PrivateNativeCloneResidentLane379>();
  const queues=new WeakMap<SimulationClient,MainFrameAdmissionFIFO>();
  // This display thread adopts only what the Worker created below publishes.
  trustResidentActorClones(true);
  class MainSimulationClient extends SimulationClient {
    protected override createDecoder():SnapshotReader {
      queues.get(this)?.close();lanes.get(this)?.close();const lane=createPrivateNativeCloneResidentLane379();lanes.set(this,lane);
      queues.set(this,new MainFrameAdmissionFIFO(()=>mainAdmissionCanFrame(),()=>this.stop('La file de présentation est saturée. Le résultat des opérations reste inconnu ; rechargez une colonie validée.'),undefined,()=>renderer?.suspendUntilNextFrame()));
      return lane.reader;
    }
    protected override createWorker():Worker {const lane=lanes.get(this);if(!lane)throw Error('Missing native clone lane');return lane.createWorker();}
    protected override bindWorkerOutput(source:Worker,dispatch:(raw:unknown)=>void,invalid:()=>void):void {const lane=lanes.get(this),queue=queues.get(this);if(!lane||!queue)throw Error('Missing fixed Native output');lane.bindOwnedOutput379(source,dispatch,(run,info)=>{queue.enqueue(run,info);},invalid);}
    protected override readNativeSnapshotDispatch379(raw:unknown){return lanes.get(this)?.readOwnedSnapshotDispatch379(raw);}
    // Saves are validated off the simulation thread (bridge/save-check.ts).
    protected override createSaveChecker():Worker {return new Worker(new URL('./bridge/save-check.worker.ts',import.meta.url),{type:'module'});}
    protected override readWorkerMessage(value:unknown){return readResidentWorkerMessage(value);}
    protected override dispatchWorkerFailure(_source:Worker,dispatch:()=>void):void {const queue=queues.get(this);if(queue)queue.enqueue(dispatch);else dispatch();}
    protected override workerStopped(_source:Worker):void {queues.get(this)?.close();lanes.get(this)?.close();}
    admissionFIFODiagnostics475(){return queues.get(this)?.diagnostics();}
    resetAdmissionFIFODiagnostics475():void {queues.get(this)?.resetDiagnostics();}
    protected override deliverCorePhase297(raw:unknown):void {const input=lanes.get(this)?.adoptCorePhase297(raw);if(!input)throw Error('Missing Native physical phase owner');latestCorePhaseInput297=input;renderer?.setCorePhase297(input);const projection=readNativeCorePhaseInput297(input);if(!projection)throw Error('Lost Native phase audio owner');if(projection.audioCues.length)receiveMainAudioCues(projection.audioCues);}
    protected override deliverSnapshot(world: World, cost: number, speed: number, replaced: boolean, motion?: PawnTrack[], coreInput297?:object): void {
      queues.get(this)?.recordApplied(world.tick);receiveMainSnapshot(world, cost, speed, replaced, motion, coreInput297);
    }
    protected override deliverCampaignOnly(summary:CampaignSummary,cost:number,speed:number,replaced:boolean):void {queues.get(this)?.recordApplied(summary.tick);receiveMainCampaignOnly(summary,cost,speed,replaced);}
    protected override deliverAudioCues(cues: readonly AudioCue[]): void { receiveMainAudioCues(cues); }
    protected override deliverUrgentThreats(receipt:UrgentThreatReceipt):void { receiveMainUrgentThreats(receipt); }
  }
  const native = new MainSimulationClient();
  drainMainAdmissionsBeforeFrame=()=>queues.get(native)?.drainFrame();
  notifyMainAdmissionAvailability=()=>queues.get(native)?.notifyAvailability();
  document.addEventListener('visibilitychange',()=>{queues.get(native)?.notifyAvailability();if(document.hidden)native.setActualView301(null);});
  let onError: SimulationClient['onError'] = () => {};
  let onFault: SimulationClient['onFault'] = () => {};
  let onRequestStatus: SimulationClient['onRequestStatus'] = () => {};
  let onOperationProgress: SimulationClient['onOperationProgress'] = () => {};
  let onCampProgress:SimulationClient['onCampProgress']=()=>{};
  let onCaravanEncounterProgress:SimulationClient['onCaravanEncounterProgress']=()=>{};
  let onCaravanTradeArrival:SimulationClient['onCaravanTradeArrival']=()=>{};
  let onShipCountdownState298:SimulationClient['onShipCountdownState298']=()=>{};
  // Invoke facade listeners as plain functions so their `this` cannot expose
  // the private client through the base client's method-style notification.
  native.onError = message => onError(message);
  native.onFault = fault => onFault(fault);
  native.onRequestStatus = status => onRequestStatus(status);
  native.onOperationProgress = progress => onOperationProgress(progress);
  native.onCampProgress=message=>onCampProgress(message);
  native.onCaravanEncounterProgress=message=>onCaravanEncounterProgress(message);
  native.onCaravanTradeArrival=message=>onCaravanTradeArrival(message);
  native.onShipCountdownState298=state=>onShipCountdownState298(state);
  return {
    generateWorldDraft256:(...args:Parameters<SimulationClient['generateWorldDraft256']>)=>native.generateWorldDraft256(...args),
    confirmWorldDraftSite256:(...args:Parameters<SimulationClient['confirmWorldDraftSite256']>)=>native.confirmWorldDraftSite256(...args),
    prepareWorldDraftPawns496:(...args:Parameters<SimulationClient['prepareWorldDraftPawns496']>)=>native.prepareWorldDraftPawns496(...args),
    startWorldDraft256:(...args:Parameters<SimulationClient['startWorldDraft256']>)=>native.startWorldDraft256(...args),
    hasConfirmedWorldDraft256:(...args:Parameters<SimulationClient['hasConfirmedWorldDraft256']>)=>native.hasConfirmedWorldDraft256(...args),
    setActualView301:(...args:Parameters<SimulationClient['setActualView301']>)=>native.setActualView301(...args),
    init: (...args: Parameters<SimulationClient['init']>) => native.init(...args),
    command: async (command:Parameters<SimulationClient['command']>[0]) => {
      // Schema 349: the tutorial's lesson filters the gated actions before
      // they are sent (designators, gizmos, the storyteller choice).
      const tutorial=tutorialLessons?.active?tutorialCommandActions349(command,snapshot):undefined;
      if(tutorial?.gate){const refusal=tutorialLessons!.allow(tutorial.gate);if(refusal!==undefined)throw new Error(refusal||'Action indisponible pendant cette étape du tutoriel.');}
      const learning=firstGesturesLearning,given=snapshot,token=learning?.prepare(command,given);
      const result=await native.command(command);
      {const cue=commandCue(command as {type:string}&Record<string,unknown>,result);if(cue)audio.playInterface(cue);}
      if(tutorial?.event)tutorialLessons?.notify(tutorial.event.tag);
      if(token)learning?.confirm(token,result);
      learningRuntime?.command(command,result,given);
      return result;
    },
    cancelCampEntry256:(...args:Parameters<SimulationClient['cancelCampEntry256']>)=>native.cancelCampEntry256(...args),
    get hasCampPreparation(){return native.hasCampPreparation;},
    get hasWorldCreationPreparation(){return native.hasWorldCreationPreparation;},
    get shipCountdownActive298(){return native.shipCountdownActive298;},
    launchShip298:(...args:Parameters<SimulationClient['launchShip298']>)=>native.launchShip298(...args),
    continueShipCredits298:(...args:Parameters<SimulationClient['continueShipCredits298']>)=>native.continueShipCredits298(...args),
    feedShipFrame298:(delta:number)=>native.feedShipFrame298(delta),
    cancelShipCountdown298:(reason:'menu'|'front')=>native.cancelShipCountdown298(reason),
    resumeShipFramesAfterPreparation298:()=>native.resumeShipFramesAfterPreparation298(),
    get hasPendingPresentationRequests(){return native.hasPendingPresentationRequests;},
    orderOptions: (...args: Parameters<SimulationClient['orderOptions']>) => native.orderOptions(...args),
    billWorkerOptions: (...args: Parameters<SimulationClient['billWorkerOptions']>) => native.billWorkerOptions(...args),
    pawnLog: (...args: Parameters<SimulationClient['pawnLog']>) => native.pawnLog(...args),
    setSpeed: (...args: Parameters<SimulationClient['setSpeed']>) => native.setSpeed(...args),
    setThreatPauseMode: (mode:ThreatPauseMode) => native.setThreatPauseMode(mode),
    setDevMode: (enabled:boolean,god:boolean) => native.setDevMode(enabled,god),
    setMaxSettlements:(value:SettlementLimit)=>native.setMaxSettlements(value),
    getThreatPauseToken: () => native.getThreatPauseToken(),
    save: () => native.save(),
    get hasActiveMap(){return native.hasActiveMap;},
    get campaignSummary(){return native.campaignSummary;},
    load: (...args: Parameters<SimulationClient['load']>) => native.load(...args),
    stop: (...args: Parameters<SimulationClient['stop']>) => native.stop(...args),
    restartForReplacement: () => native.restartForReplacement(),
    dispose: () => native.dispose(),
    get onError() { return onError; },
    set onError(callback: SimulationClient['onError']) { onError = callback; },
    get onFault() { return onFault; },
    set onFault(callback: SimulationClient['onFault']) { onFault = callback; },
    get onOperationProgress() { return onOperationProgress; },
    set onOperationProgress(callback: SimulationClient['onOperationProgress']) { onOperationProgress = callback; },
    get onRequestStatus() { return onRequestStatus; },
    set onRequestStatus(callback: SimulationClient['onRequestStatus']) { onRequestStatus = callback; },
    get onCaravanTradeArrival(){return onCaravanTradeArrival;},
    set onCaravanTradeArrival(callback:SimulationClient['onCaravanTradeArrival']){onCaravanTradeArrival=callback;},
    get onCaravanEncounterProgress(){return onCaravanEncounterProgress;},
    set onCaravanEncounterProgress(callback:SimulationClient['onCaravanEncounterProgress']){onCaravanEncounterProgress=callback;},
    get onCampProgress(){return onCampProgress;},
    set onCampProgress(callback:SimulationClient['onCampProgress']){onCampProgress=callback;},
    get onShipCountdownState298(){return onShipCountdownState298;},
    set onShipCountdownState298(callback:SimulationClient['onShipCountdownState298']){onShipCountdownState298=callback;},
  };
})();
const audio = new AudioDirector();
const music = new MusicDirector();
const musicHasWinterTracks = MUSIC_TRACKS.some(track => track.winterOnly);
let musicSeasonDay: number | undefined;
let musicWinter = false;
music.setMood('menu');
// Gain offsets of the sounds page (public/assets/audio/gain-offsets.json), applied once at load.
void loadGainOffsets().then(offsets => { audio.setGainOffsets(offsets); music.setGainOffsets(offsets); });
let snapshot: World | undefined;
let campaignOnly:CampaignSummary|undefined;
const caravanEncounterDialog261=new CaravanEncounterDialog261(c=>client.command(c));
client.onCaravanEncounterProgress=message=>{if(nativeUi){nativeCaravanProgress=message;refreshNativeUi();}else caravanEncounterDialog261.progress(message);if(message.phase==='complete'||message.phase==='refused')resumeNativeShipPreparation298();};
client.onShipCountdownState298=()=>nativeUi?.notifyCountdownFrameEligibility298();
const campaignState=():CampaignUIState|undefined=>snapshot??campaignOnly;
let latestFoodReadability:FoodReadability|undefined;
function confirmedFoodReadability():FoodReadability|undefined {
  if(!snapshot)return undefined;
  return latestFoodReadability??=captureFoodReadability(snapshot,{pileVisible:p=>knownPile256(snapshot!,p),structureVisible:s=>knownBuilding256(snapshot!,s)});
}
let guideAfterStartingArrival=false;
let introCinematicActive=false;
const forceIntroParam=params.get('intro')==='1';
const disableIntroParam=params.get('intro')==='0';
function shouldPlayIntroCinematic(isNewColony:boolean):boolean {
  if(disableIntroParam)return false;
  if(forceIntroParam)return true;
  if(!isNewColony||params.has('e2e')||diagnosticStart)return false;
  if(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return false;
  return true;
}
function applyIntroHudOpacity(opacity:number):void {
  nativeUi?.setIntroHudOpacity(opacity);
  if(!nativeMode){
    const clamped=String(Math.max(0,Math.min(1,opacity)));
    for(const child of shell.children){
      if(child.id==='viewport')continue;
      (child as HTMLElement).style.opacity=clamped;
    }
  }
}
/** Native advice card: interface state only, never written into a World. */
const guidanceSession=createGuidanceCardSession();
let nativeGuidance:NativeGuidanceCard|undefined,nativeGuidanceSync:((force?:boolean)=>void)|undefined;
let nativeViewport:{width:number;height:number;unitsPerPixel:number;bottom:number;left:number}|undefined;
let appliedGuidanceReserve=0;
let selectedPawn: number | undefined;
let colonistInspector: ColonistInspectorState | undefined;
let selectedCell: { x: number; z: number } | undefined;
let selectedObject:MapObjectSelection|undefined;
let selectedObjects:MapObjectSelection[]=[];
const objectGroupReads=new WeakMap<HTMLElement,{world:World;selection:string}>();
let hoveredCell:Cell|null=null;
let hoverReadoutLayout:ReturnType<typeof installHoverReadoutLayout>|undefined;
let lastHoverReadAt=0,lastHoverCopy='',lastHoverTemperatureAt=0;
let altInspectorHeld=false,lastAltReadAt=0,lastAltCopy='',mapPointerX=0,mapPointerY=0;
const mapHoverLight=new MapHoverLightCache();
let lastAudioSourceFocus={x:Infinity,z:Infinity};
let lastAudioSourceHeight=NaN;
let lastAudioCamera:AudioCamera|undefined;
const foliageAmbience = new FoliageAmbience();
const continuousStructureCensus=new ResidentContinuousStructures379();
function syncAudioSources(world: World,camera=lastAudioCamera): void {
  if (!soundEnabled) { audio.setContinuousSources([]); return; }
  // Rebuild on a snapshot or meaningful listener movement, never per image.
  // A low perspective view can place the ear far from the orbit target.
  const listener=camera?listenerPose(camera):undefined;
  const pose=listener??renderer?.audioFocus??{x:world.width/2,z:world.height/2};
  const focus={x:pose.x,z:pose.z};
  lastAudioSourceFocus=focus;
  lastAudioSourceHeight=listener?.y??NaN;
  const weatherCameraGain=camera?ambientCameraGain(camera):1,windGain=camera?windCameraGain(camera):1,insectsGain=camera?insectsCameraGain(camera):1;
  const nearby=createNearbyFireCollector(focus);
  const machinery=createNearbyMachineCollector(focus);
  for(const fire of world.fires?.items??[])if(fire.attachedPawnId===undefined&&fire.attachedAnimalId===undefined)
    nearby.add(`fire:${fire.id}`,fire.x,fire.z,Math.max(.2,Math.min(1,fire.size)));
  for(const structure of continuousStructureCensus.read(world)){
    if(structure.kind==='campfire'&&structure.fuel?.ticks)
      nearby.add(`campfire:${structure.id}`,structure.x,structure.z,.48);
    if(MACHINE_LOOP_STRUCTURES.has(structure.kind)){
      const machine=runningMachineAudioSource(structure,world);
      if(machine)machinery.add(machine.id,machine.kind,machine.x,machine.z,machine.gain);
    }
  }
  const sources=[...nearby.sources(),...machinery.sources()];
  const weather=perceivedWeather(world);
  if(weather==='rain'||weather==='rainy-thunderstorm'||weather==='foggy-rain') {
    const gain=Math.min(1,Math.max(0,weatherRainRate(world)));
    if(gain>.05)sources.push({id:'weather:rain',kind:'weather.rain',x:focus.x,z:focus.z,gain:gain*weatherCameraGain});
  }
  // One foliage loop follows wind and nearby canopy, using a snapshot census.
  const wind=Math.max(0,Math.min(1,windIntensity(world)/2));
  const rustle=wind*windGain*foliageAmbience.gain(focus.x,focus.z);
  if(rustle>.001)sources.push({id:'weather:wind',kind:'weather.wind',x:focus.x,z:focus.z,gain:rustle});
  sources.push(...gameAmbienceSources(world,focus,weather,windGain,insectsGain));
  audio.setContinuousSources(sources);
}
let lastColonyHistorySignature='';
let installationId:number|undefined;
let replantPileId:number|undefined;
let currentTool: Tool = 'select';
const drawStyleMemory=readDrawStyleMemory(window.localStorage.getItem(DRAW_STYLE_PREFERENCE));
const toolDrawStyleCategory=(tool:Tool)=>drawStyleCategory(isBuildableFloor(tool)?'lay-floor':tool);

function selectedDrawStyle(tool:Tool):DrawStyle|undefined {
  const category=toolDrawStyleCategory(tool);
  return category===undefined?undefined:drawStyleMemory[category]??DRAW_STYLE_CATEGORIES[category][0];
}
function syncDrawStylePanel():void {
  if(!nativeUi)return;
  const category=toolDrawStyleCategory(currentTool);
  nativeUi.setDrawStylePanel(category?DRAW_STYLE_CATEGORIES[category]:[],selectedDrawStyle(currentTool),chooseDrawStyle,advanceDrawStyle);
}
function chooseDrawStyle(style:DrawStyle):void {
  const category=toolDrawStyleCategory(currentTool);
  if(!category||!(DRAW_STYLE_CATEGORIES[category] as readonly DrawStyle[]).includes(style)||selectedDrawStyle(currentTool)===style)return;
  drawStyleMemory[category]=style;
  try{window.localStorage.setItem(DRAW_STYLE_PREFERENCE,JSON.stringify(drawStyleMemory));}catch{/* Keep the choice for this session. */}
  renderer?.setDrawStyle(style);syncDrawStylePanel();audio.playInterface('ui.click');
}
function advanceDrawStyle(delta:-1|1):void {
  const category=toolDrawStyleCategory(currentTool),current=selectedDrawStyle(currentTool);
  if(category&&current)chooseDrawStyle(cycleDrawStyle(category,current,delta));
}
let currentPanel: Panel = null;
const scoutUI=createScoutUI(el('scout-content'),c=>void attempt(()=>client.command(c)));
async function commercialCommand(command:Parameters<typeof client.command>[0]):Promise<unknown>{
  const resumeRevision=deferredResumeGuard.capture();
  const result=await client.command(command);
  if(['commercial-start','commercial-return','commercial-unload'].includes(command.type)&&currentSpeed===0&&deferredResumeGuard.allows(resumeRevision))await client.setSpeed(1);
  return result;
}
const commercialUI=createCommercialUI(el('commercial-content'),commercialCommand);
type WorldTab='maps'|'group'|'individual';
let worldTab:WorldTab='individual';
const groupUI=createGroupPanel(el('group-content'),createGroupAdapters({
  blocked:groupCommandsBlocked,
  send:sendCampaignCommand,
  pauseForReorganization:()=>{const token=client.getThreatPauseToken();return client.setSpeed(0,{explicit:true,token});},
  inspectPresentPawn:id=>{if(snapshot?.pawns.some(p=>p.id===id))selectPawn(id);},
}));
const campPreparationUI256=createCampPreparationView256(el('group-content'),(id,groupId)=>client.cancelCampEntry256(id,groupId));
client.onCampProgress=message=>{if(nativeUi){nativeCampProgress=message;refreshNativeUi();}else campPreparationUI256.update(message);if(!message)resumeNativeShipPreparation298();};
function groupCommandsBlocked():string|undefined {
 if(client.hasCampPreparation)return 'La pr\u00e9paration du camp attend encore sa d\u00e9cision.';
  if(simulationStopped)return 'La simulation est arrêtée. Chargez ou créez une colonie pour reprendre.';
  if(graphicsFault||graphicsRecovering)return 'Recréez l’affichage avant de commander le groupe.';
  if(replacingWorld||session.busy)return 'Une opération de partie est en cours.';
  if(!campaignState()||frontMenu.isOpen())return 'Ouvrez la partie avant de commander le groupe.';
  if(waitingRequests.size)return [...waitingRequests.values()].join(' ');
  return undefined;
}
let overviewTile:number|null=null;
const overviewGlobe=createPlanetView(el('maps-globe'),id=>{overviewTile=id;const state=campaignState();if(state)refreshWorldPanels(state);});overviewGlobe.setVisible(false);
const mapRegistry=createMapRegistryPanel(el('maps-list'),{
 view:async mapId=>{const result=await sendCampaignCommand({type:'map-view',mapId});if(snapshot&&campaignUIFacts(snapshot)?.activeMapId===mapId)setPanel(null);return result;},
 prepare:async mapId=>{await sendCampaignCommand({type:'map-view',mapId});await sendCampaignCommand({type:'group-select',groupId:null});worldTab='group';setPanel('world');},
 settle:mapId=>sendCampaignCommand({type:'map-settle',mapId}),
 abandon:mapId=>sendCampaignCommand({type:'map-abandon',mapId,confirm:true}),
});
const mapJumpTo=createMapJumpTo(el('map-jump-to-host'),jumpToCampaignTarget);
el('show-world-globe').onclick=()=>void attempt(()=>sendCampaignCommand({type:'map-view',mapId:null}));
async function ensureActiveMapView():Promise<void>{
 if(!client.hasActiveMap||!snapshot||renderer)return;
 graphicsRecovering=true;syncStorageButtons();
 try{await prepareWorld();if(client.hasActiveMap&&snapshot&&!renderer)await prepareWorld();}catch(error){notify(error instanceof Error?error.message:String(error),true);}
 finally{graphicsRecovering=false;syncStorageButtons();}
}
async function sendCampaignCommand(command:Parameters<typeof client.command>[0]):Promise<unknown>{
 deferredResumeGuard.cancel();menuResumeSpeed=undefined;
 if(command.type==='group-select'&&command.groupId!==null){
  const state=campaignState(),facts=state?campaignUIFacts(state):undefined,group=facts?.groups.find(group=>group.id===command.groupId);
  if(group?.localMapId!==null&&group?.localMapId!==undefined&&group.localMapId!==facts?.activeMapId)await client.command({type:'map-view',mapId:group.localMapId});
 }
 const result=await client.command(command);await ensureActiveMapView();if(command.type==='group-enter'&&snapshot)setPanel(null);renderState();return result;
}
async function jumpToCampaignTarget(target:JumpToEntry):Promise<void>{
 if(target.kind==='map'){await sendCampaignCommand({type:'map-view',mapId:target.id});if(snapshot&&campaignUIFacts(snapshot)?.activeMapId===target.id)setPanel(null);}
 else if(target.kind==='group'){await sendCampaignCommand({type:'group-select',groupId:target.id});worldTab='group';setPanel('world');}
 else {setPanel('quests');}
}
client.onCaravanTradeArrival=notice=>{const state=campaignState(),view=state&&groupWorld(state,notice.groupId),g=view?.group;if(!view||!g||!('members'in g))return;const target=groupGeographicTradeTarget256(view,g);if(!target||target.settlementId!==notice.settlementId||target.factionId!==notice.factionId||target.postId!==notice.postId)return;
 if(nativeUi){setNativeWorldTab('groups');setPanel('world');focusNativeCaravanTrade(readNativeState(),nativeActions(),notice.groupId);return;}
 worldTab='group';setPanel('world');refreshWorldPanels(state!);groupUI.focusTrade261();};
function refreshWorldPanels(world:CampaignUIState):void {
 const group=worldTab==='group',maps=worldTab==='maps',local='width' in world;
 el('group-content').hidden=!group;el('maps-content').hidden=!maps;el('individual-world-content').hidden=maps||group;
 el('world-panel').classList.toggle('world-group-active',maps||group);
 const groupState=readGroupPanelSnapshot(world);groupUI.setVisible(currentPanel==='world'&&group&&!!groupState);
 if(groupState&&group)groupUI.update(groupState);
 if(!maps&&!group&&local){scoutUI.update(world);commercialUI.update(world);}
 const registry=readMapRegistryState(world);if(registry)mapRegistry.update(registry);
 mapRegistry.setBlocked(groupCommandsBlocked());mapJumpTo.update(readJumpToEntries(world));mapJumpTo.setBlocked(groupCommandsBlocked());
 overviewGlobe.setVisible(currentPanel==='world'&&maps);
 if(currentPanel==='world'&&maps){overviewGlobe.setPlanet(world.planet);const facts=campaignUIFacts(world),selected=facts?.groups.find(group=>group.id===facts.selectedGroupId),state=selected?.state;overviewGlobe.setOverlay({selected:overviewTile,route:state&&'route' in state?state.route:[],...readPlanetObjects(world)});}
 for(const button of document.querySelectorAll<HTMLButtonElement>('[data-world-tab]')){const active=button.dataset.worldTab===worldTab;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;if(button.dataset.worldTab==='individual')button.disabled=!local;}
}
const worldTabs:WorldTab[]=['maps','group','individual'];
for(const button of document.querySelectorAll<HTMLButtonElement>('[data-world-tab]')){
 button.addEventListener('click',()=>{worldTab=button.dataset.worldTab as WorldTab;const state=campaignState();if(state)refreshWorldPanels(state);});
 button.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();const available=worldTabs.filter(tab=>snapshot||tab!=='individual'),index=available.indexOf(worldTab);worldTab=event.key==='Home'?available[0]!:event.key==='End'?available.at(-1)!:available[(Math.max(index,0)+(event.key==='ArrowLeft'?available.length-1:1))%available.length]!;
  const state=campaignState();if(state)refreshWorldPanels(state);el<HTMLButtonElement>(`world-tab-${worldTab}`).focus();
 });
}
let lastCommercialArrivalKey:string|undefined;
let currentCategory: ArchitectCategory = 'structure';
let placementOrientation: Orientation = 0;
let currentSpeed = 1, lastSpeed = 1, stepMs = 0;
const deferredResumeGuard=createDeferredResumeGuard();
let deadlineOpeningSpeed:number|undefined;
const nativeDialogPause=new NativeDialogPause({
  capture:()=>{
    const revision=deferredResumeGuard.capture(),generation=session.generation;
    return {speed:campaignState()&&!replacingWorld&&!simulationStopped?(deadlineOpeningSpeed??currentSpeed):0,
      canResume:()=>generation===session.generation&&!!campaignState()&&!replacingWorld&&!simulationStopped&&!graphicsFault&&deferredResumeGuard.allows(revision)};
  },
  setSpeed:speed=>client.setSpeed(speed),
  onError:error=>notify(error instanceof Error?error.message:String(error),true),
});
let wallCutaway = false, foliageVisible = true, replacingWorld = false;
let simulationStopped = false, graphicsFault = false, graphicsRecovering = false;
let presentationPreparation: Promise<void> | undefined;
function nativeShipPresentationEligible298():boolean {
  return session.hasWorld&&!replacingWorld&&!presentationPreparation&&!simulationStopped&&!graphicsFault&&!graphicsRecovering
    &&!client.hasCampPreparation&&!client.hasWorldCreationPreparation;
}
function nativeShipFrameEligible298():boolean {
  // Preserve the inactive primitive guard. Options and speed0 remain separate.
  return (client.shipCountdownActive298||nativeShipTerminal298?.closing===true&&!frontMenu.isOpen()&&!waitingRequests.size)
    &&!document.hidden&&nativeShipPresentationEligible298();
}
function nativeShipCurtainEligible298():boolean {
  return nativeShipPresentationEligible298()&&!frontMenu.isOpen()&&!waitingRequests.size;
}
function resumeNativeShipPreparation298():void {
  if(client.hasCampPreparation||client.hasWorldCreationPreparation)return;
  client.resumeShipFramesAfterPreparation298();nativeUi?.notifyCountdownFrameEligibility298();
}
let graphicsMessage = '', incidentPanel: HTMLElement | undefined;
const waitingRequests = new Map<number, string>();
// This instance never escapes MAIN. All Worlds come from the private client,
// all UI/audio/render aliases are fixed readers, and DEV exposes a clone.
// This observer lives only in the closed MAIN renderer. Source/public queues
// retain the complete historical projections; a journal alone grants no authority.
class MainPresentationChanges extends PresentationChanges {
  readonly #structures=new ConfirmedStructurePhaseReader();
  protected override readStructures(world:World):unknown { return this.#structures.read(world); }
}
class MainColonyRenderer extends ColonyRenderer {
  protected override onInspectWithShift():boolean{return shootingControls.mode==='melee';}
  protected override cameraOnlyInput():boolean{return nativeUi?.hasOpenGamePage(true)??false;}
  protected override createSelectionRectanglePort(){return nativeUi?(bounds:{left:number;top:number;width:number;height:number}|null)=>nativeUi!.setSelectionRectangle(bounds):undefined;}
  get admissionFrameReady():boolean {return !this.disposed&&!this.preparing&&!this.fatalError&&!this.presentationStopped;}
  // A frame held for surfaces in its own task is drawn right after its callback (resumeHeldFrame):
  // it keeps the view already announced; a hold that lasts announces the headless game at the next frame.
  protected override frame(now:number):void {this.resumeAfterFrameStarvation();this.beginPresentationFrame297();drainMainAdmissionsBeforeFrame();const frameNow=Math.max(now,this.hostPort.now());let ready=false;try{super.frame(frameNow);ready=this.admissionFrameReady;}finally{try{if(renderer===this){nativeUi?.gameCountdownFrame298(now,ready);if(ready||!this.frameHeldForSurfaces)client.setActualView301(ready&&mainAdmissionCanFrame()?this.readActualView301(frameNow):null,frameNow);}}finally{notifyMainAdmissionAvailability();}}}
  protected override createApplicationContext():SceneApplicationContext{return new SceneApplicationContext();}
  protected override createEnvironmentLighting():EnvironmentLighting {const context=this.applicationContext!;return new EnvironmentLighting(new EnvironmentLightField(context.topology,world=>context.read(world)?.lighting));}
  protected override createIntentReader(){return createClosedMainMapIntentReader();}
  protected override createPresentationQueue():PresentationQueue {
    return new PresentationQueue(this.confirmedIntentReader,()=>new MainPresentationChanges());
  }
  protected override createStructurePreparation():SceneStructurePreparation { return this.applicationContext!.structures; }
  protected override renderScene():void {
    super.renderScene();
    nativeUi?.renderOverlay(this.renderer);
    // The WebGPU canvas must be read in the same task as the rendered frame.
    const capture=pendingCanvasCapture;
    if(capture&&renderer===this){
      const done=capture.begin();
      try{this.renderer.domElement.toBlob(done,'image/png');}catch{done(null);}
    }
  }
}
let renderer: ColonyRenderer | undefined;
const SOUND_ENABLED_PREFERENCE_KEY = 'lisiere.audio.effects.enabled.v1';
const SOUND_VOLUME_PREFERENCE_KEY = 'lisiere.audio.effects.volume.v1';
const MUSIC_ENABLED_PREFERENCE_KEY = 'lisiere.audio.music.enabled.v1';
const MUSIC_VOLUME_PREFERENCE_KEY = 'lisiere.audio.music.volume.v1';
let {texturesEnabled,groundGrassEnabled,dioramaEnabled,roomEnabled,decorOcclusion:decorOcclusionPreference,
  lighting:lightingSettings,shadows:shadowSettings,animation:animationSettings,style:graphicsStylePreferences,
  designationMinCellPixels:designationIconThreshold,itemLabelMinCellPixels:itemLabelThreshold,assetSet:initialAssetSet}
  = readColonyGraphicsPreferences(key=>localStorage.getItem(key));
setPortraitPersonalizedTextures(graphicsStylePreferences.personalizedTextures);
setCurrentAssetSet(initialAssetSet);
let graphicsStyleChanging=false;
const graphicsMeasurements=new Map<string,GraphicsStyleComparisonResult>();
const graphicsSceneIds=new WeakMap<object,number>();let nextGraphicsSceneId=0;
let uiFont = readUiFont();
applyUiFont(uiFont);
let uiTheme=parseUiTheme(localStorage.getItem(UI_THEME_PREFERENCE_KEY));
applyNativeInkTheme(uiTheme);applyCardboardUiTheme(uiTheme);applyDomUiTheme(uiTheme);
const JOURNAL_BUBBLES_PREFERENCE_KEY='elsewhere.journal-bubbles.v1';
let journalBubblesEnabled=localStorage.getItem(JOURNAL_BUBBLES_PREFERENCE_KEY)!=='false';
let soundEnabled = true;
let soundVolume = 0.75;
let musicEnabled = true;
let musicVolume = 0.5;
let audioUnlockWarningShown = false;
const autosaveScheduler = new AutosaveScheduler();
let autosaveIntervalMinutes = autosaveMinutes(null);
try {
  autosaveIntervalMinutes = autosaveMinutes(localStorage.getItem(AUTOSAVE_PREFERENCE_KEY));
  soundEnabled = localStorage.getItem(SOUND_ENABLED_PREFERENCE_KEY) !== 'false';
  const storedVolume = Number(localStorage.getItem(SOUND_VOLUME_PREFERENCE_KEY));
  if (localStorage.getItem(SOUND_VOLUME_PREFERENCE_KEY) !== null && Number.isFinite(storedVolume)) soundVolume = Math.max(0, Math.min(1, storedVolume));
  musicEnabled = localStorage.getItem(MUSIC_ENABLED_PREFERENCE_KEY) !== 'false';
  const storedMusicVolume = Number(localStorage.getItem(MUSIC_VOLUME_PREFERENCE_KEY));
  if (localStorage.getItem(MUSIC_VOLUME_PREFERENCE_KEY) !== null && Number.isFinite(storedMusicVolume)) musicVolume = Math.max(0, Math.min(1, storedMusicVolume));
} catch { /* The defaults remain active when browser storage is unavailable. */ }
const threatPausePreference=createThreatPausePreference({
 initial:readThreatPausePreference(()=>localStorage.getItem(THREAT_PAUSE_PREFERENCE_KEY)),
 confirm:mode=>client.setThreatPauseMode(mode),
 store:mode=>{try{localStorage.setItem(THREAT_PAUSE_PREFERENCE_KEY,mode);return true;}catch{return false;}},
 changed:()=>syncRuntimeOptionControls(),
});
function syncThreatPauseControls():void {
 const pending=threatPausePreference.pending||settlementPreference.pending;for(const select of document.querySelectorAll<HTMLSelectElement>('[data-threat-pause-mode]')){select.value=threatPausePreference.mode;select.disabled=pending;}
 for(const status of document.querySelectorAll<HTMLElement>('[data-threat-pause-status]'))status.textContent=pending?'Application des options en attente…':'';
}
const settlementPreference=createSettlementLimitPreference({
 initial:readSettlementLimit(()=>localStorage.getItem(SETTLEMENT_LIMIT_PREFERENCE_KEY)),confirm:value=>client.setMaxSettlements(value),
 store:value=>{try{localStorage.setItem(SETTLEMENT_LIMIT_PREFERENCE_KEY,String(value));return true;}catch{return false;}},changed:()=>syncRuntimeOptionControls(),
});
function syncSettlementLimitControls():void {
 const pending=threatPausePreference.pending||settlementPreference.pending;for(const select of document.querySelectorAll<HTMLSelectElement>('[data-max-settlements]')){select.value=String(settlementPreference.value);select.disabled=pending;}
 for(const status of document.querySelectorAll<HTMLElement>('[data-max-settlements-status]'))status.textContent=pending?'Application des options en attente…':'';
}
function syncRuntimeOptionControls():void {syncThreatPauseControls();syncSettlementLimitControls();}
autosaveScheduler.setMinutes(autosaveIntervalMinutes);
function setAutosaveMinutes(minutes:number):boolean {
  autosaveIntervalMinutes=autosaveMinutes(minutes);
  autosaveScheduler.setMinutes(autosaveIntervalMinutes);
  saveManager?.refresh();
  try { localStorage.setItem(AUTOSAVE_PREFERENCE_KEY,String(autosaveIntervalMinutes));return true; }
  catch { return false; }
}
audio.setVolume(soundVolume);
audio.setMuted(!soundEnabled);
music.setVolume(musicVolume);
music.setEnabled(musicEnabled);
music.setHidden(document.hidden);
audio.setHidden(document.hidden);
function unlockAudioFromGesture(): void {
  if (!soundEnabled || !audio.needsUnlock) return;
  void audio.unlock().then(() => { audioUnlockWarningShown = false; }).catch(error => {
    if (audioUnlockWarningShown) return;
    audioUnlockWarningShown = true;
    const assetFailure = error instanceof Error && (error.message.includes('MP3') || error.message.includes('Audio manifest'));
    notify(assetFailure ? 'Le chargement des bruitages a échoué. Ouvrez Options → Son et cliquez sur « Essayer le son » pour réessayer.' : 'Le navigateur a bloqué le son. Cliquez à nouveau dans le jeu ou réactivez les effets sonores.', true);
  });
}
function setSoundEnabled(enabled: boolean): boolean {
  soundEnabled = enabled;
  el<HTMLInputElement>('sound-enabled').checked = enabled;
  audio.setMuted(!enabled);
  if (enabled) {
    if (snapshot) { foliageAmbience.adopt(snapshot,true); syncAudioSources(snapshot); }
    unlockAudioFromGesture();
  }
  else {audio.reset();foliageAmbience.reset();continuousStructureCensus.reset();}
  try { localStorage.setItem(SOUND_ENABLED_PREFERENCE_KEY, String(enabled)); return true; }
  catch { return false; }
}
function setSoundVolume(volume: number): boolean {
  soundVolume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.75));
  el<HTMLInputElement>('sound-volume').value = String(Math.round(soundVolume * 100));
  audio.setVolume(soundVolume);
  try { localStorage.setItem(SOUND_VOLUME_PREFERENCE_KEY, String(soundVolume)); return true; }
  catch { return false; }
}
function setMusicEnabled(enabled: boolean): boolean {
  musicEnabled = enabled;
  el<HTMLInputElement>('music-enabled').checked = enabled;
  music.setEnabled(enabled);
  try { localStorage.setItem(MUSIC_ENABLED_PREFERENCE_KEY, String(enabled)); return true; }
  catch { return false; }
}
function setMusicVolume(volume: number): boolean {
  musicVolume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.5));
  el<HTMLInputElement>('music-volume').value = String(Math.round(musicVolume * 100));
  music.setVolume(musicVolume);
  try { localStorage.setItem(MUSIC_VOLUME_PREFERENCE_KEY, String(musicVolume)); return true; }
  catch { return false; }
}
function syncMapMusic(world: World, replaced: boolean): void {
  if (replaced) musicSeasonDay = undefined;
  if (world.pawns.some(pawn => (pawn.faction === 'outlaws' && !pawn.prisoner || prisonBreakActive(pawn)) && activeThreat(pawn))
    || world.wildlife?.animals.some(animal=>animal.manhunter&&animal.state!=='dead'&&animal.state!=='downed')) {
    music.setMood('tension');
    return;
  }
  const civil = calendarTick(world);
  const day = Math.floor(civil / TICKS_PER_DAY);
  if (musicHasWinterTracks && day !== musicSeasonDay) {
    musicSeasonDay = day;
    musicWinter = climateDate(world).season === 'Hiver';
  }
  music.setMood(musicTimeOfDay((civil % TICKS_PER_DAY) / TICKS_PER_DAY), musicWinter);
}
const textureToggle = el<HTMLInputElement>('textures-enabled');
const fontSelect = el<HTMLSelectElement>('ui-font');
fontSelect.value = uiFont;
function setUiFontPreference(value:UiFontId):void {
  uiFont=value; fontSelect.value=value; applyUiFont(value); saveUiFont(value);
  nativeUi?.setTextFont(UI_FONT_CHOICES.find(choice=>choice.id===value)!.family);
}
function setUiThemePreference(value:UiTheme):boolean{
 const next=normalizeUiTheme(value);
 if(next.background!==uiTheme.background||next.text!==uiTheme.text){
  uiTheme=next;applyNativeInkTheme(next);const previous=applyCardboardUiTheme(next);applyDomUiTheme(next);
  renderer?.setActionGaugePalette(NATIVE_INK.gaugeBack,NATIVE_INK.gaugeMood);
  nativeHud?.refreshTheme();nativeGuidance?.refreshTheme();nativeUi?.refreshTheme(previous);
 }
 try{localStorage.setItem(UI_THEME_PREFERENCE_KEY,JSON.stringify(uiTheme));return true;}catch{return false;}
}
setKeyPreferences(parseKeyPreferences(localStorage.getItem(KEY_PREFERENCES_STORAGE)));
function saveKeyPreferences(value:KeyPreferences):boolean {
 setKeyPreferences(value);
 try{localStorage.setItem(KEY_PREFERENCES_STORAGE,serializeKeyPreferences(value));return true;}catch{return false;}
}
let cameraControls=parseCameraControls(localStorage.getItem(CAMERA_CONTROLS_PREFERENCE_KEY));
function setCameraControlsPreference(value:CameraControlsPreference):boolean{
 cameraControls={edgeScroll:value.edgeScroll===true,zoomToMouse:value.zoomToMouse===true};renderer?.setCameraControls(cameraControls);
 try{localStorage.setItem(CAMERA_CONTROLS_PREFERENCE_KEY,JSON.stringify(cameraControls));return true;}catch{return false;}
}
// The printed characters of the player's keys (labels on the gizmos only).
void loadKeyboardLayoutLabels().then(loaded=>{if(loaded)nativeUi?.invalidate();});
function setJournalBubblesPreference(enabled:boolean):boolean{
 journalBubblesEnabled=enabled;renderer?.setJournalBubblesEnabled(enabled);
 try{localStorage.setItem(JOURNAL_BUBBLES_PREFERENCE_KEY,String(enabled));return true;}catch{return false;}
}
const decorOcclusionToggle=el<HTMLInputElement>('decor-occlusion-enabled');
decorOcclusionToggle.checked=decorOcclusionPreference;
function setDecorOcclusionPreference(enabled:boolean):boolean {
  decorOcclusionPreference=enabled;decorOcclusionToggle.checked=enabled;
  renderer?.setDecorOcclusion(enabled);
  try{localStorage.setItem(DECOR_OCCLUSION_KEY,String(enabled));return true;}catch{return false;}
}
const designationSlider=el<HTMLInputElement>('designation-visibility');
const itemLabelSlider=el<HTMLInputElement>('item-label-visibility');
itemLabelSlider.value=String(itemLabelThreshold);
el('item-label-visibility-value').textContent=itemLabelVisibilityLabel(itemLabelThreshold);
function setItemLabelMinCellPixels(value:number):boolean {
  itemLabelThreshold=itemLabelMinCellPixels(value);
  itemLabelSlider.value=String(itemLabelThreshold);
  el('item-label-visibility-value').textContent=itemLabelVisibilityLabel(itemLabelThreshold);
  renderer?.setItemLabelMinCellPixels(itemLabelThreshold);
  try {localStorage.setItem(ITEM_LABEL_VISIBILITY_KEY,String(itemLabelThreshold));return true;}catch{return false;}
}
designationSlider.value=String(designationIconThreshold);
el('designation-visibility-value').textContent=designationVisibilityLabel(designationIconThreshold);
function setDesignationMinCellPixels(value:number):boolean {
  designationIconThreshold=designationMinCellPixels(value);
  designationSlider.value=String(designationIconThreshold);
  el('designation-visibility-value').textContent=designationVisibilityLabel(designationIconThreshold);
  renderer?.setDesignationMinCellPixels(designationIconThreshold);
  try {localStorage.setItem(DESIGNATION_VISIBILITY_KEY,String(designationIconThreshold));return true;}catch{return false;}
}
textureToggle.checked = texturesEnabled;
/** Base paint layer of the models (Pastel or Gouache). It is independent of
 * the custom drawings: base off with drawings on keeps the drawings over flat
 * colours, through the Pastel graph (effectiveGraphicsStylePreferences). */
async function setTexturesEnabled(enabled: boolean): Promise<boolean> {
  if (graphicsStyleChanging || graphicsRecovering || replacingWorld || presentationPreparation) throw new Error('La préparation de l’affichage est déjà en cours.');
  const previous = texturesEnabled, active = renderer;
  const next = effectiveGraphicsStylePreferences(graphicsStylePreferences, enabled);
  const styleChanges = next.style !== effectiveGraphicsStylePreferences(graphicsStylePreferences, previous).style;
  if (active && styleChanges) {
    graphicsStyleChanging = true; syncStorageButtons();
    try {
      // Enable before preparation so Gouache can stage its tree and plant banks.
      if (enabled) active.setTexturesEnabled(true);
      await active.setGraphicsStyleParameters(next);
      if (!enabled) active.setTexturesEnabled(false);
    } catch (error) {
      active.setTexturesEnabled(previous);
      throw error;
    } finally {
      graphicsStyleChanging = false; syncStorageButtons(); updateIncident();
    }
  } else active?.setTexturesEnabled(enabled);
  texturesEnabled = enabled;
  textureToggle.checked = enabled;
  try { localStorage.setItem(TEXTURE_PREFERENCE_KEY, String(enabled)); return true; }
  catch { return false; }
}
const groundGrassToggle = el<HTMLInputElement>('ground-grass-enabled');
groundGrassToggle.checked = groundGrassEnabled;
function setGroundGrassEnabled(enabled: boolean): boolean {
  groundGrassEnabled = enabled;
  groundGrassToggle.checked = enabled;
  renderer?.setGroundGrassEnabled(enabled);
  try { localStorage.setItem(GROUND_GRASS_PREFERENCE_KEY, String(enabled)); return true; }
  catch { return false; }
}
const dioramaToggle = el<HTMLInputElement>('diorama-enabled');
dioramaToggle.checked = dioramaEnabled;
function setDioramaEnabled(enabled: boolean): boolean {
  dioramaEnabled = enabled;
  dioramaToggle.checked = enabled;
  renderer?.setDioramaEnabled(enabled);
  try { localStorage.setItem(DIORAMA_PREFERENCE_KEY, String(enabled)); return true; }
  catch { return false; }
}
const roomToggle = el<HTMLInputElement>('room-enabled');
roomToggle.checked = roomEnabled;
function setRoomEnabled(enabled: boolean): boolean {
  roomEnabled = enabled;
  roomToggle.checked = enabled;
  renderer?.setRoomEnabled(enabled);
  try { localStorage.setItem(ROOM_PREFERENCE_KEY, String(enabled)); return true; }
  catch { return false; }
}
const lightingSliders = LIGHTING_CONTROLS.map(control => ({
  key: control.key, ambient: control.ambient, slider: el<HTMLInputElement>(`lighting-${control.key}`), output: el(`lighting-${control.key}-value`),
}));
const ambientLightingToggle = el<HTMLInputElement>('lighting-ambient-enabled');
function refreshLightingControls(): void {
  ambientLightingToggle.checked = lightingSettings.ambientEnabled;
  for (const { key, ambient, slider, output } of lightingSliders) {
    slider.value = String(Math.round(lightingSettings[key] * 100));
    slider.disabled = ambient && !lightingSettings.ambientEnabled;
    output.textContent = lightingPercentLabel(lightingSettings[key]);
  }
}
refreshLightingControls();
function setLightingSettings(settings: LightingSettings): boolean {
  lightingSettings = parseLightingSettings(settings);
  refreshLightingControls(); renderer?.setLightingSettings(lightingSettings);
  try { localStorage.setItem(LIGHTING_PREFERENCE_KEY, JSON.stringify(lightingSettings)); return true; }
  catch { return false; }
}
function setShadowSettings(settings: ShadowSettings): boolean {
  shadowSettings=parseShadowSettings(settings);renderer?.setShadowSettings(shadowSettings);refreshPerformanceControls();
  try { localStorage.setItem(SHADOW_PREFERENCE_KEY,JSON.stringify(shadowSettings));return true; } catch { return false; }
}
function setAnimationSettings(settings: AnimationSettings): boolean {
  animationSettings=parseAnimationSettings(settings);renderer?.setAnimationSettings(animationSettings);refreshPerformanceControls();
  try { localStorage.setItem(ANIMATION_PREFERENCE_KEY,JSON.stringify(animationSettings));return true; } catch { return false; }
}
async function setGraphicsStylePreferences(settings:GraphicsStylePreferences):Promise<boolean>{
 if(graphicsStyleChanging||graphicsRecovering||replacingWorld||presentationPreparation)throw new Error('La préparation de l’affichage est déjà en cours.');
 const next=normalizeGraphicsStylePreferences(settings),active=renderer;
 graphicsStyleChanging=true;syncStorageButtons();
 try{if(active)await active.setGraphicsStyleParameters(effectiveGraphicsStylePreferences(next,texturesEnabled));const changed=next.personalizedTextures!==graphicsStylePreferences.personalizedTextures;graphicsStylePreferences=next;if(changed){setPortraitPersonalizedTextures(next.personalizedTextures);nativeHud?.refreshPortraitTexturePreference();if(snapshot)renderState();}}
 finally{graphicsStyleChanging=false;syncStorageButtons();updateIncident();}
 try{localStorage.setItem(GRAPHICS_STYLE_PREFERENCE_KEY,JSON.stringify(graphicsStylePreferences));return true;}catch{return false;}
}
/** Display preference only: the same World is redrawn with the other models. */
function setAssetSetPreference(next:AssetSet):boolean{
 if(setCurrentAssetSet(next)){renderer?.refreshAssetSet();if(snapshot)renderState();}
 try{localStorage.setItem(ASSET_SET_PREFERENCE_KEY,next);return true;}catch{return false;}
}
function graphicsMeasurementText():string{
 const label=(result:GraphicsStyleComparisonResult)=>`${result.context.preferences.style==='origami'?'Gouache':'Pastel'} · dessins ${result.context.preferences.personalizedTextures?'activés':'désactivés'}`;
 const rows=[...graphicsMeasurements.values()].map(result=>{
  const style=label(result);
  if(result.status!=='complete')return `${style} : mesure interrompue (${result.reason??result.status}).`;
  return `${style} : intervalle médian ${result.frameIntervalsMs?.median.toFixed(2)} ms, p95 ${result.frameIntervalsMs?.p95.toFixed(2)} ms ; soumission CPU ${result.cpuSubmitMs?.mean.toFixed(2)} ms ; ${Math.round(result.drawCalls?.mean??0)} appels, ${Math.round(result.triangles?.mean??0)} triangles. GPU non mesuré.`;
 });
 const values=[...graphicsMeasurements.values()].filter(value=>value.status==='complete');
 for(let i=0;i<values.length;i++)for(let j=i+1;j<values.length;j++){
  const a=values[i]!,b=values[j]!;
  if(a.context.preferences.style!==b.context.preferences.style&&a.context.preferences.personalizedTextures!==b.context.preferences.personalizedTextures)continue;
  rows.push(`${label(a)} / ${label(b)} : ${graphicsStyleComparisonsShareScene(a.context,b.context)?'même scène, mesures comparables.':'refaire les mesures avec la même scène, caméra et paramètres.'}`);
 }
 return rows.join('\n')||'Mettez la colonie en pause. La mesure masque les Options et conserve votre caméra. Les résultats sont conservés séparément pour chaque style, avec et sans dessins.';
}
async function measureGraphicsStyle():Promise<void>{
 const active=renderer,world=snapshot,epoch=campaignPresentationEpoch;
 if(!active||!world||currentSpeed!==0||graphicsStyleChanging||graphicsRecovering||replacingWorld||presentationPreparation)throw new Error('Mettez une colonie affichée en pause avant de mesurer.');
 let id=graphicsSceneIds.get(world);if(id===undefined){id=++nextGraphicsSceneId;graphicsSceneIds.set(world,id);}
 const panel=currentPanel,tool=currentTool,selectionKey=[...selection.ids].join(','),objectKey=JSON.stringify(selectedObjects);
 setPanel(null,true);frontMenu.hide();
 try{
   const result=await active.measureGraphicsStyle(`${epoch}:${id}:${world.seed}:${world.tick}`,{scope:'paused-colony',ui:'game-hud',tool,selectionKey,objectKey},()=>renderer===active&&snapshot===world&&currentSpeed===0&&campaignPresentationEpoch===epoch&&!frontMenu.isOpen()&&currentPanel===null&&currentTool===tool&&[...selection.ids].join(',')===selectionKey&&JSON.stringify(selectedObjects)===objectKey&&!graphicsStyleChanging&&!graphicsRecovering&&!replacingWorld);
  graphicsMeasurements.set(`${result.context.preferences.style}:${result.context.preferences.personalizedTextures}`,result);
 }finally{if(epoch===campaignPresentationEpoch&&currentPanel===null)setPanel(panel,true);}
}
const refreshPerformanceControls=bindRenderPerformanceControls(document.querySelector('#menu-panel')!,'game-',{
  getShadows:()=>shadowSettings,setShadows:setShadowSettings,
  getAnimations:()=>animationSettings,setAnimations:setAnimationSettings,
  onStorageFailure:()=>notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.',true),
});
let noticeTimer: ReturnType<typeof setTimeout> | undefined;
let pawnSignature = '';
const colonistButtons = new Map<number, HTMLButtonElement>();
const selection=new PawnSelection();
const roomInspection = new RoomInspection();
const orderMenu=new OrderMenu(client,notify);
// An open management page repaints its whole sheet when its rows change:
// follow the World at 2 Hz there; actions still refresh at once.
// Two frames after the adopting frame: see SnapshotHud.
const snapshotHud=new SnapshotHud(()=>renderState(),()=>nativeUi&&currentPanel?500:200,34);
let latestMotion: PawnTrack[] | undefined;
let latestCoreFullInput297:object|undefined,latestCorePhaseInput297:object|undefined;
let menuResumeSpeed: number | undefined;
let menuTransition: Promise<unknown> = Promise.resolve();
const shell = document.querySelector<HTMLElement>('.game-shell')!;
if(!nativeMode){
  installVisualIdentity(document.querySelector<HTMLElement>('#app')!);
  installTooltips(document.body);installTextSelectionGuard(document.body);
  installArchitectIcons(document.querySelector<HTMLElement>('#app')!);
}
const siteHud = createSiteHud(document.querySelector<HTMLElement>('#app')!);
const resourceLedger = createResourceLedger(document.querySelector<HTMLElement>('#app')!);
const architectWorkbench = nativeMode?{close:()=>{}}:installArchitectWorkbench(document.querySelector<HTMLElement>('#app')!, () => {
  setPanel(null); clearSelection(); applyTool('select');
});
if(!nativeMode)hoverReadoutLayout=installHoverReadoutLayout(shell,{cell:()=>hoveredCell,refresh:()=>updateMapHover(true)});
// Workbench has already moved Orders/Zones out of Architect. Keep the
// resident catalogue and its icon/handler nodes; only visibility changes.
const architectToolButtons=[...el('architect-panel').querySelectorAll<HTMLButtonElement>('[data-tool-category]')]
  .map(button=>({button,tool:button.dataset.tool as Tool,category:button.dataset.toolCategory as ArchitectCategory}));
let lastArchitectAvailabilityKey='';
installTimeControls(document.querySelector<HTMLElement>('#app')!);
// Suppress browser chrome without cancelling the game's own order-menu handler.
document.querySelector('#app')!.addEventListener('contextmenu', event => {
  event.preventDefault();
  if(currentPanel==='architect'&&(event.target as Element).closest('.management-panel'))setPanel(null,true);
  if((event.target as Element).closest('.map-tools-dock'))architectWorkbench.close();
});
const saveRepository = new BrowserSaveRepository(() => localStorage, () => globalThis.indexedDB,
  status => { if (status.message) notify(status.message, true); });
let saveManager:ReturnType<typeof createSaveManager>|undefined;
let saveStorageReady=false;
const session = new GameSession(client, saveRepository, prepareWorld, () => {
  simulationStopped = false; menuResumeSpeed = undefined; nativeDialogPause.discardResume();nativeUi?.clearNotices();frontMenu.setHasGame(true);
  groupUI.resetForReplacement();mapRegistry.resetForReplacement();mapJumpTo.resetForReplacement();
  if(campaignOnly){worldTab='maps';if(!nativeUi)refreshWorldPanels(campaignOnly);}
  if(snapshot){worldTab=snapshot.scout||snapshot.commercialTrip?'individual':snapshot.planet||snapshot.group?'group':'individual';if(!nativeUi)refreshWorldPanels(snapshot);}
  updateIncident(); syncStorageButtons();
},()=>{queueMicrotask(()=>snapshotHud.request(true));});
const frontHost = document.createElement('div'); document.querySelector('#app')!.append(frontHost);
if(nativeMode){
  nativeUi=new NativeStage({globeEdgeScroll:()=>cameraControls.edgeScroll,onTools:kind=>{if(nativeToolPalette===kind||tutorialAllows({tag:'MainTab-Architect-Open'})){const opening=nativeToolPalette!==kind;showNativeToolPalette(kind);if(opening)tutorialNotify('MainTab-Architect-Open');}},onViewport:(w,h,k,bottom,left)=>{nativeViewport={width:w,height:h,unitsPerPixel:k,bottom:bottom??96,left};applyNativeHudViewport();},onWindowLayout:bounds=>{renderer?.refreshScreenEdgeScroll();return nativeHud?.setWindowBounds(bounds)??false;},onPointer:updateNativeDockPointer,onWorldHoverBlocked:blocked=>{nativeEnvironmentBlocked=blocked;updateNativeEnvironmentStats(true);},onAnimate:dt=>{const hud=nativeHud?.animate(dt)??false,letters=nativeLetters?.animate(dt)??false;return (nativeTutorialCard?.animate()??false)||hud||letters;},countdownFrame298:{canFeed:nativeShipFrameEligible298,canPresent:nativeShipCurtainEligible298,feed:delta=>{client.feedShipFrame298(delta);nativeShipTerminal298?.frame(delta);}},onPanel:id=>{
    nativeToolPalette=undefined;
    if(id==='factions'){if(nativeWindows.current?.id==='factions'){nativeWindows.remove('factions');refreshNativeUi();return;}if(!tutorialAllows({tag:'MainTab-Factions-Open'}))return;setPanel(null,true);nativeWindows.current=buildNativeFactions(readNativeState(),nativeActions());presentNativeWindows(nativeWindows.current);tutorialNotify('MainTab-Factions-Open');return;}
    void attempt(()=>switchPanel(currentPanel===id?null:id));
  },onEscape:()=>{cancelNativeOrderPage();nativeWindows.clear();renderer?.cancelSelection();renderer?.cancelDesignation();if(frontMenu.isOpen())return;setPanel(null);clearSelection();},
    onEscapeKey:page=>escapeOneLevel(page),
    onMapPressOutsideTab:()=>setPanel(null,true),
    onWindowFocus:page=>{nativeWindows.focus(page);presentNativeWindows();},
    onForcePause:active=>{
      nativeDialogPause.set(active);
      if(!active)queueMicrotask(()=>openDueChoice390(0));
    },
    onDisabled:message=>{audio.playInterface('ui.reject');notify(message,true);},
    onHudInspectorDismiss:()=>{resetNativeInspectorSession();nativeHudHiddenInspectorKey=nativePawnInspectorKey();refreshNativeUi();},onError:message=>{audio.playInterface('ui.reject');notify(message,true);},
    onGesture:()=>{unlockAudioFromGesture();music.unlock();},
    onActivate:id=>{const cue=nativeActivationCue(id,{panel:currentPanel,palette:nativeToolPalette});if(cue)audio.playInterface(cue,1,cue==='ui.click');},
    // Schema 349: the tutorial's intro absorbs every input; an inspector tab
    // is a gated action (InspectPaneUtility.InterfaceToggleTab).
    allowActivate:(id,control)=>{
      if(!tutorialLessons?.active)return true;
      if(tutorialLessons.introBlocking)return false;
      const tab=control?.active?undefined:tutorialInspectorTag349(id);
      if(tab&&!tutorialAllows({tag:tab}))return false;
      if(tab)tutorialNotify(tab);
      return true;
    },
    onCancelWorldInteraction:()=>{renderer?.cancelSelection();renderer?.cancelDesignation();},
  });
  nativeMapSearch=createNativeMapSearch({readState:()=>({world:snapshot,epoch:session.generation,publicationRevision:nativePublicationRevision,mapVisible:!!snapshot&&!!renderer&&!frontMenu.isOpen()&&!replacingWorld&&!simulationStopped&&!graphicsFault&&!launchProgress&&currentPanel===null}),
    showPage:page=>{nativeWindows.current=page;presentNativeWindows(page);},isCurrentPage:page=>nativeWindows.has(page)&&!frontMenu.isOpen(),
    focus:target=>{if(target.kind==='object'){selectObjects([target.object]);renderer?.focusCell(target.cell);}else if(target.kind==='cell'){renderer?.focusCell(target.cell);}else selectPawns({ids:[target.id],additive:false,toggle:false},true);},
    preview:highlightMapSearchTarget,close:()=>{if(nativeWindows.current?.id==='map-search'){nativeWindows.current=undefined;refreshNativeUi();}},
  });
  nativeShipTerminal298=createNativeShipTerminal298({readState:readNativeState,
    readEpoch:()=>session.generation,readCredits:()=>readAdoptedShipCredits298(snapshot,campaignOnly,session.hasWorld),
    canPresent:nativeShipCurtainEligible298,
    isPageCurrent:id=>nativeWindows.pages.some(page=>page.id===id),show:page=>{nativeWindows.current=page;presentNativeWindows(page);},
    close:id=>{if(nativeWindows.current?.id!==id)return;nativeWindows.current=undefined;renderState();},
    launch:id=>client.launchShip298(id),continueCredits:id=>client.continueShipCredits298(id),
    onFrameDemandChanged:()=>nativeUi?.notifyCountdownFrameEligibility298(),
    onPresentation:(ownerId,phase,fraction)=>nativeUi?.presentShipCurtain298(ownerId,phase,fraction),
  });
  nativeUi.setTextFont(UI_FONT_CHOICES.find(choice=>choice.id===uiFont)!.family);
  nativeHud=new NativeHudCards(nativeUi.art,nativeUi.anchors,{selectPawn,selectPortrait:(id,gesture)=>selectPawns({ids:[id],additive:gesture.shift,toggle:gesture.shift&&!gesture.double},!!gesture.double,id),readState:readNativeState,readFood:world=>world===snapshot?confirmedFoodReadability():undefined,isCurrentPage:page=>nativeWindows.has(page),refresh:refreshNativeUi,focus:(target,tab)=>{nativeWindows.current=undefined;focusNotification(target);if(tab)setNativeInspectorTab(tab);refreshNativeUi();},
    domain:openNativeDomainAlert,campaign:target=>{nativeWindows.current=undefined;void attempt(async()=>{const reason=await viewUrgentThreat(target);if(reason)throw Error(reason);});},
    context:context=>{nativeWindows.current=undefined;if(context.tool){setTool(context.tool);return;}if(context.worldTab)setNativeWorldTab(context.worldTab==='group'?'groups':'individual');void attempt(async()=>{await switchPanel(context.panel);if(context.category)setCategory(context.category);});},
    speed:value=>{learningRuntime?.speed(value);const token=client.getThreatPauseToken();void attempt(()=>changeSpeed(value,token));},view:applyNativeViewControl,
    // Core Notify_Started: bell for High/Critical, one critical notice (threat sound).
    alertStarted:started=>{const cue=alertCue(started);if(cue)audio.playInterface(cue);if(started.priority==='critical')notify(`Alerte critique : ${started.text}`,false,started.targets?.[0]);},
    showPage:page=>{nativeWindows.current=page;presentNativeWindows(page);}});
  nativeUi.setUiScale(nativeUiScale);
  // Schema 352: the Core letter stack, above the time board.
  nativeLetters=new NativeLetterStack(nativeUi.art,nativeHud.letterLayer,{open:openNativeLetter,openBundle:openNativeLetterBundle,hover:highlightLetterTargets,
    dismiss:letter=>{void attempt(async()=>{await nativeActions().command({type:'letter-dismiss',id:letter.id});});}});
  const viewport=nativeUi.getViewportMetrics();nativeHud.setLetterReserve(nativeLetters.setViewport(viewport.height));nativeHud.setViewport(viewport.width,viewport.height,viewport.unitsPerPixel,viewport.bottomDockHeight??96,viewport.leftHudBottom);nativeHud.setNotificationsAutoHide(nativeDockPreferences.notifications);nativeHud.setRightDockOpen(nativeRightDockOpen);nativeUi.setAutoHideBottom(nativeDockPreferences.bottom);
  const guidance=createNativeGuidance(nativeUi.art,nativeUi.anchors,{session:guidanceSession,learning:()=>firstGesturesLearning,world:()=>snapshot,
    // Core TutorialMode: adaptive training is off and the readout stays empty; the
    // card and its first steps wait until the tutorial ends.
    blocked:()=>frontMenu.isOpen()||replacingWorld||!!launchProgress||!!tutorialLessons?.active||introCinematicActive,sections:world=>readFirstDayGuide(world,confirmedFoodReadability()),now:()=>performance.now(),
    openHelp,guide:action=>{void attempt(()=>performNativeGuideAction(action));},invalidate:()=>nativeUi?.invalidate(),
    concepts:()=>learningRuntime?.helper.shown??[],markConcept:id=>learningRuntime?.helper.markLearned(id),
    afterSync:()=>{if(nativeGuidance&&nativeGuidance.reservedHeight!==appliedGuidanceReserve)applyNativeHudViewport();syncNativeHighlights();}});
  nativeGuidance=guidance.card;nativeGuidanceSync=guidance.sync;
  nativeTutorialCard=new NativeTutorialCard(nativeUi.art,nativeUi.hudRoot,()=>performance.now());
  nativeViewport={width:viewport.width,height:viewport.height,unitsPerPixel:viewport.unitsPerPixel,bottom:viewport.bottomDockHeight??96,left:viewport.leftHudBottom};applyNativeHudViewport();
  // Old controls are a disabled development witness only. Native scene layout
  // and input never read their measurements, values, handlers or visibility.
  for(const child of shell.children)if(child.id!=='viewport'){
    (child as HTMLElement).style.display='none';(child as HTMLElement).inert=true;
  }
}
// Help is shared by both entry points, outside the hidden/inert colony shell.
const helpDialog=el<HTMLDialogElement>('help');document.querySelector('#app')!.append(helpDialog);
let helpOpener:HTMLElement|null=null;
/** Opens the tool, panel or person named by a first-day advice, from the help
 * pages or the on-screen card. Interface routes only, never a game command. */
async function performNativeGuideAction(action:import('./ui/first-day-guide').FirstDayGuideAction):Promise<void> {
  nativeWindows.current=undefined;if(frontMenu.isOpen())frontMenu.hide();
  if(action.target){focusNotification(action.target);if(action.tab)setNativeInspectorTab(action.tab);refreshNativeUi();return;}
  if(action.worldTab)setNativeWorldTab(action.worldTab==='group'?'groups':'individual');
  if(action.tool){setTool(action.tool);return;}
  if(action.mapTools){await switchPanel('architect');setCategory(action.mapTools);return;}
  if(action.panel)await switchPanel(action.panel);if(action.category)setCategory(action.category);
}
/** Left column space of the advice card is taken from the resource list. */
function applyNativeHudViewport():void {
  const v=nativeViewport;if(!v)return;
  nativeGuidance?.setViewport(v.width,v.height,v.unitsPerPixel,v.left);
  // The card hangs straight from the HUD root, outside the scaled anchors: it
  // needs the real world size of a pixel, not the anchors' logical 0.01.
  nativeTutorialCard?.setViewport(v.width,v.height,nativeUi?.hudUnitsPerPixel()??v.unitsPerPixel);
  appliedGuidanceReserve=nativeGuidance?.reservedHeight??0;
  if(nativeLetters)nativeHud?.setLetterReserve(nativeLetters.setViewport(v.height));
  nativeHud?.setViewport(v.width,v.height,v.unitsPerPixel,v.bottom,v.left-appliedGuidanceReserve);
}
function syncNativeGuidance(force=false):void {nativeGuidanceSync?.(force);}
/** Core LearningReadout.HighlightAllTags: the controls named by the notions
 * painted on the advice card pulse; none once learned, folded or closed. */
function syncNativeHighlights():void {
  const helper=learningRuntime?.helper;
  const tags=helper&&nativeGuidance?learningHighlightTags(nativeGuidance.shownConcepts,id=>helper.concept(id)?.highlightTags):[];
  // Lesson_Instruction.highlightTags of the tutorial's active lesson.
  const lesson=tutorialLessons?.highlightTags()??[];
  nativeUi?.setHighlightTags(lesson.length?[...new Set([...tags,...lesson])].sort():tags);
}
/** Card, highlights and map outline of the tutorial's active lesson. */
let tutorialOutlineKey='',tutorialSoundLesson:{epoch:number;lesson?:string}|undefined;
function syncTutorialLesson():void {
  const engine=tutorialLessons;
  const shown=!!engine&&!replacingWorld&&!launchProgress&&(frontMenu.isOpen()?engine.inCreation:!!snapshot);
  const view=shown?engine!.view():undefined;
  if(shown){const previous=tutorialSoundLesson?.epoch===campaignPresentationEpoch?tutorialSoundLesson.lesson:undefined,cue=tutorialLessonCue(previous,view?.lesson);tutorialSoundLesson={epoch:campaignPresentationEpoch,...view?{lesson:view.lesson}:{}};if(cue&&nativeTutorialCard)audio.playInterface(cue);}
  if(nativeTutorialCard?.update(view,shown))nativeUi?.invalidate();
  const outline=shown&&!frontMenu.isOpen()?engine!.outline():null,key=JSON.stringify(outline);
  if(!mapSearchOutlineShown&&key!==tutorialOutlineKey){tutorialOutlineKey=key;renderer?.setMapOutline(outline);}
  syncNativeHighlights();
}
function openHelp():void {
  if(nativeUi){
    renderer?.cancelDesignation();altInspectorHeld=false;nativeUi.setWorldReadout(null);
    const close=()=>{nativeWindows.current=undefined;if(frontMenu.isOpen())frontMenu.showHome(session.hasWorld);else refreshNativeUi();};
    const card=nativeGuidance&&snapshot&&!frontMenu.isOpen()?{shown:guidanceSession.mode!=='closed',toggle:()=>{
      if(guidanceSession.mode==='closed')guidanceSession.reopen();else guidanceSession.close();close();syncNativeGuidance(true);}}:undefined;
    nativeWindows.current=nativeHelpPage({...nativeActions(),currentWorld:()=>snapshot,learning:firstGesturesLearning,close,guidanceCard:card,onGuideAction:performNativeGuideAction});
    presentNativeWindows(nativeWindows.current);return;
  }
  if(helpDialog.open)return;
  helpOpener=document.activeElement instanceof HTMLElement?document.activeElement:null;
  renderer?.cancelDesignation();altInspectorHeld=false;updateMapCellDetails(true);
  helpDialog.showModal();
}
// Keep keyboard navigation in the help, including its single-button form.
helpDialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab'||!helpDialog.open)return;
  const controls=[...helpDialog.querySelectorAll<HTMLElement>('button,input,select,textarea,a[href],[tabindex]')]
    .filter(node=>node.tabIndex>=0&&!node.matches(':disabled')&&node.getClientRects().length);
  const first=controls[0],last=controls.at(-1);
  if(!first||!last){event.preventDefault();helpDialog.focus();return;}
  const active=document.activeElement;
  if(!helpDialog.contains(active)||(event.shiftKey?active===first:active===last)){
    event.preventDefault();(event.shiftKey?last:first).focus({preventScroll:true});
  }
});
helpDialog.addEventListener('close',()=>{
  const opener=helpOpener;helpOpener=null;
  if(opener?.isConnected&&!opener.closest('[hidden],[inert]')&&opener.getClientRects().length)opener.focus({preventScroll:true});
});
// The measured counter remains visible over both the colony and the menu.
document.querySelector('#app')!.append(el('fps-counter'));
const worldCreationPlayer256=Object.freeze({scenario:'crashlanded',playerDef:'PlayerColony' as const,playerName:'Nouvelle colonie'});
const worldCreationBackend256:WorldCreationCallbacks256={
 generate:async(request,context)=>{
  await initialRuntimeOptions;await Promise.all([threatPausePreference.whenSettled(),settlementPreference.whenSettled()]);
  const leaderNames523=rimWorldTexts.startingNames?.();
  return client.generateWorldDraft256(request,{...context,...leaderNames523?{leaderNames523,leaderPreferredNames523:rimWorldTexts.preferredStartingNames?.()}:{}});
 },
 confirmSite:request=>client.confirmWorldDraftSite256(request),
 pawns:command=>client.prepareWorldDraftPawns496(command),
 start:(ticket,party,context)=>session.createConfirmedDraft(()=>client.startWorldDraft256(ticket,party,context)),
};
// « Textes de RimWorld » (Options): the player's installed RimWorld texts, read
// in their own Worker from the folder kept by this browser; Elsewhere's texts
// stay shown until then and whenever the folder cannot be read.
const rimWorldTexts=browserRimWorldTexts(()=>new Worker(new URL('./lore/game-lore.worker.ts',import.meta.url),{type:'module'}));
// Developer mode (docs/development/developer-mode.md): a browser preference, off
// by default, mirrored to the Worker as session flags (never in a save).
const developerMode=createDeveloperMode((()=>{try{return localStorage;}catch{return undefined;}})(),(enabled,god)=>{void client.setDevMode(enabled,god).catch(()=>undefined);});
let nativeDevPanelOpen=false;
let devArmed:{action:DevAction;args:Record<string,string>}|undefined;
const devView:DevPanelView={search:'',args:{},collapsed:new Set()};
const devPanelHost:DevPanelHost={view:devView,god:()=>developerMode.god(),setGod:on=>developerMode.setGod(on),run:(action,args)=>runDevAction(action,args),armed:()=>devArmed,
  cancelArmed:()=>{devArmed=undefined;},rebuild:()=>{if(nativeDevPanelOpen&&nativeUi){nativeWindows.current=buildNativeDevPanel(readNativeState(),devPanelHost);presentNativeWindows(nativeWindows.current);}},close:()=>closeNativeDevPanel()};
function closeNativeDevPanel():void {
  devArmed=undefined;
  if(nativeDevPanelOpen){nativeDevPanelOpen=false;if(nativeWindows.current?.id===DEV_PANEL_ID)nativeWindows.current=undefined;}
  syncDevBar();refreshNativeUi();
}
function toggleNativeDevPanel():void {
  if(!nativeUi||!snapshot||replacingWorld||!developerMode.enabled())return;
  if(nativeDevPanelOpen){closeNativeDevPanel();return;}
  setPanel(null,true);nativeToolPalette=undefined;nativeDevPanelOpen=true;
  nativeWindows.current=buildNativeDevPanel(readNativeState(),devPanelHost);presentNativeWindows(nativeWindows.current);syncDevBar();
}
function runDevAction(action:DevAction,args:Record<string,string>):void {
  if(!developerMode.enabled())return;
  if(action.target==='cell'){devArmed={action,args};notify('Cliquez une case de la carte pour appliquer « '+action.label+' » (Échap pour terminer).');devPanelHost.rebuild();return;}
  const targetId=devTargetId(readNativeState(),action.target);
  void attempt(async()=>{await client.command({type:'dev-action',action:action.id,...targetId!==undefined?{targetId}:{},args});notify('Mode développeur : '+action.label+'.');renderState();});
}
/** A map click while a map action is armed sends it with that cell (Core's ToolMap). */
function applyArmedDevAction(x:number,z:number):boolean {
  const armed=devArmed;if(!armed||!developerMode.enabled())return false;
  void attempt(async()=>{await client.command({type:'dev-action',action:armed.action.id,cell:{x,z},args:armed.args});renderState();});
  return true;
}
let devBarKey='';
function syncDevBar():void {
  if(!nativeUi)return;
  const on=developerMode.enabled(),key=on?`${nativeDevPanelOpen}|${developerMode.god()}`:'';
  if(key===devBarKey)return;devBarKey=key;
  nativeUi.setDevBar(on?[
    {id:'dev-bar-actions',label:'Actions',hint:'Mode développeur : liste des actions magiques (besoins, santé, objets, incidents…).',active:nativeDevPanelOpen,onActivate:()=>toggleNativeDevPanel()},
    {id:'dev-bar-god',label:'Mode divin',hint:'Construction instantanée et recherche immédiate.',active:developerMode.god(),onActivate:()=>developerMode.setGod(!developerMode.god())},
  ]:null);
}
developerMode.subscribe(()=>{
  if(!developerMode.enabled()&&(nativeDevPanelOpen||devArmed))closeNativeDevPanel();
  syncDevBar();devPanelHost.rebuild();
});
const frontOptions:FrontMenuOptions = {
  onReturnToGameMenu:()=>{if(currentPanel!=='menu')setPanel('menu');syncStorageButtons();},
  rimWorldTexts,
  developerPages:developerPagesForMode(import.meta.env.MODE),
  developerMode:{enabled:()=>developerMode.enabled(),set:enabled=>developerMode.setEnabled(enabled)},
  // Schema 349: the tutorial's first five lessons, on the creation pages.
  tutorialLessons:{begin:()=>{tutorialLessons?.beginCreation();syncTutorialLesson();},end:()=>{tutorialLessons?.endCreation();syncTutorialLesson();},
    notify:tag=>{tutorialLessons?.notify(tag);syncTutorialLesson();},allow:tag=>tutorialLessons?.allow({tag})},
  getUiAutoHide:()=>({...nativeDockPreferences}),onUiAutoHideChange:setNativeDockPreferences,
  getUiScale:()=>nativeUiScale,onUiScaleChange:setNativeUiScale,
  getWorldCreationPlayer:()=>({...worldCreationPlayer256}),
  worldCreation:createMainWorldCreationCallbacks256(worldCreationBackend256,{
    replaceConfirmedDraft:(ticket,operation)=>replaceColony(operation,ticket),
    afterCreated:()=>{guideAfterStartingArrival=!!snapshot?.startingArrival&&snapshot.startingArrival.phase!=='opened';learningReadout.open=!guideAfterStartingArrival;syncFirstDayGuide();},
  }),
  onHelp:openHelp,
  getMaxSettlements:()=>settlementPreference.value,getMaxSettlementsPending:()=>settlementPreference.pending||threatPausePreference.pending,onMaxSettlementsChange:value=>settlementPreference.set(value),
  getLearningHelperEnabled:()=>learningRuntime?.helper.enabled??true,onLearningHelperEnabledChange:value=>learningRuntime?.helper.setEnabled(value)??false,
  onLearningHelperReset:()=>learningRuntime?.helper.reset()??false,
  learningNotice:id=>{const concept=learningRuntime?.helper.modalIfNotKnown(id);return concept?{title:concept.title,text:concept.text}:undefined;},
  getThreatPauseMode:()=>threatPausePreference.mode,getThreatPausePending:()=>threatPausePreference.pending||settlementPreference.pending,onThreatPauseModeChange:mode=>threatPausePreference.set(mode),
  getAutosaveMinutes:()=>autosaveIntervalMinutes,onAutosaveMinutesChange:setAutosaveMinutes,
  onExport:exportCurrentColony,
  getShadowSettings:()=>({...shadowSettings}),onShadowSettingsChange:setShadowSettings,
  getAnimationSettings:()=>({...animationSettings}),onAnimationSettingsChange:setAnimationSettings,
  getGraphicsStylePreferences:()=>({...graphicsStylePreferences}),onGraphicsStylePreferencesChange:setGraphicsStylePreferences,
  getAssetSet:currentAssetSet,onAssetSetChange:setAssetSetPreference,
  getGraphicsStyleMeasurement:graphicsMeasurementText,onMeasureGraphicsStyle:measureGraphicsStyle,canMeasureGraphicsStyle:()=>!!renderer&&!!snapshot&&currentSpeed===0&&!graphicsRecovering&&!graphicsStyleChanging&&!presentationPreparation,
  getSaves: () => session.saves(),
  getTexturesEnabled: () => texturesEnabled,
  getUiFont:()=>uiFont,
  onUiFontChange:setUiFontPreference,
  getUiTheme:()=>({...uiTheme}),onUiThemeChange:setUiThemePreference,
  getJournalBubblesEnabled:()=>journalBubblesEnabled,onJournalBubblesEnabledChange:setJournalBubblesPreference,
  getCameraControls:()=>({...cameraControls}),onCameraControlsChange:setCameraControlsPreference,onKeyPreferencesChange:saveKeyPreferences,
  getDecorOcclusion:()=>decorOcclusionPreference,
  onDecorOcclusionChange:setDecorOcclusionPreference,
  getDesignationMinCellPixels:()=>designationIconThreshold,
  getItemLabelMinCellPixels:()=>itemLabelThreshold,
  onItemLabelMinCellPixelsChange:setItemLabelMinCellPixels,
  onDesignationMinCellPixelsChange:setDesignationMinCellPixels,
  onTexturesEnabledChange: setTexturesEnabled,
  getGroundGrassEnabled: () => groundGrassEnabled,
  onGroundGrassEnabledChange: setGroundGrassEnabled,
  getDioramaEnabled: () => dioramaEnabled,
  onDioramaEnabledChange: setDioramaEnabled,
  getRoomEnabled: () => roomEnabled,
  onRoomEnabledChange: setRoomEnabled,
  getLightingSettings: () => ({ ...lightingSettings }),
  onLightingSettingsChange: setLightingSettings,
  getSoundEnabled: () => soundEnabled,
  onSoundEnabledChange: setSoundEnabled,
  getSoundVolume: () => soundVolume,
  onSoundVolumeChange: setSoundVolume,
  onTestSound: () => audio.playPreview(),
  getMusicEnabled: () => musicEnabled,
  onMusicEnabledChange: setMusicEnabled,
  getMusicVolume: () => musicVolume,
  onMusicVolumeChange: setMusicVolume,
  onStart: async draft => {
    await replaceColony(() => session.create(draft.seed, draft.size, 'crashlanded',draft.site,draft.startingParty,draft.startingWorld), undefined, true);
    guideAfterStartingArrival=!!snapshot?.startingArrival&&snapshot.startingArrival.phase!=='opened';
    guidanceSession.newColony();
    learningReadout.open=!guideAfterStartingArrival;syncFirstDayGuide();
  },
  onLoad: async key => replaceColony(() => session.load(key)),
  getTestColonies: fetchTestColonies,
  onLoadTest: async save => replaceColony(() => session.loadExternal(() => readTestColony(save))),
  onImport: async file => replaceColony(() => session.loadExternal(() => readSaveFile(file))),
  // RimWorld save import: converted in its own Worker, then adopted like an imported save file.
  startRimWorldImport: (file, onProgress, developerTest) => {
    if(developerTest===true&&!developerMode.enabled())throw Error('Le mode développeur est requis pour cette carte de test.');
    return startRimWorldImport(file,onProgress,()=>new Worker(new URL('./import/rimworld/import.worker.ts',import.meta.url),{type:'module'}),developerTest);
  },
  onLoadConverted: async save => replaceColony(() => session.loadExternal(async () => save)),
  onResume: async () => {
    if (simulationStopped || waitingRequests.size > 0) throw new Error('Chargez une colonie validée pour reprendre.');
    await prepareWorld();
    if (simulationStopped || waitingRequests.size > 0) throw new Error('Chargez une colonie validée pour reprendre.');
    if(nativeUi){frontMenu.hide();setPanel(null);syncStorageButtons();await nativeDialogPause.whenSettled();return;}
    const speed = menuResumeSpeed ?? 0; menuResumeSpeed = undefined;
    frontMenu.hide(); setPanel(null); syncStorageButtons();
    await changeSpeed(deferredResumeGuard.held?0:speed);
  },
};
const frontMenu=nativeUi?createNativeFrontMenu(frontOptions,(page,origin)=>{
  // While a colony opens, its loading screen covers the menu pages.
  if(launchProgress){paintLaunch();return;}
  if(page&&origin==='game'){
    nativeGameOptions=true;
    if(page.id!=='front-confirm')nativeWindows.remove('front-confirm');
    if(page.id!=='front-learning-notice')nativeWindows.remove('front-learning-notice');
    const files=page.id==='front-load'||page.id==='front-tests'||page.id==='front-rimworld';
    nativeWindows.show({...page,forcePause:true,modal:true,...files?{windowType:'game-file-browser'}:{}});
    presentNativeWindows();return;
  }
  if(nativeGameOptions){
    nativeGameOptions=false;nativeWindows.remove('front-options');nativeWindows.remove('front-load');nativeWindows.remove('front-tests');nativeWindows.remove('front-rimworld');nativeWindows.remove('front-learning-notice');nativeWindows.remove('front-confirm');
    if(!page){presentNativeWindows();return;}
  }
  nativeUi!.setFrontVisible(page!==null,origin==='game');nativeHud?.setVisible(page===null&&!!snapshot);nativeGuidance?.setHudVisible(page===null&&!!snapshot);syncNativeGuidance();nativeUi!.showPage(page&&session.hasWorld?{...page,forcePause:true}:page);
}):createFrontMenu(frontHost,frontOptions);
const nativeSaveManager=nativeUi?createNativeSaveManager({
  readSaves:()=>session.saves(),refresh:()=>session.refreshSaves(),save,saveNamed:(label,key,revision)=>session.saveNamed(label,key,revision),
  deleteSave:(key,revision)=>session.deleteSave(key,revision),load:key=>replaceColony(()=>session.load(key)),exportSave:exportCurrentColony,
  show:page=>{if(page.id==='native-saves')nativeWindows.remove('native-saves-confirm');nativeWindows.show(page);presentNativeWindows();},
  close:()=>{nativeWindows.remove('native-saves-confirm');nativeWindows.remove('native-saves');setPanel('menu');},
  blocked:()=>!saveStorageReady||replacingWorld||session.busy||simulationStopped||waitingRequests.size>0,
}):undefined;
async function openNativeSaveManager():Promise<void>{await pauseForMenu();await nativeSaveManager?.open();}
async function openNativeOptions():Promise<void>{await pauseForMenu();frontMenu.setHasGame(session.hasWorld);frontMenu.showOptions?.('game');syncStorageButtons();}
function openNativeDomainAlert(alert:NativeDomainAlert):void {
  if(!nativeUi)return;
  if(alert.action.kind==='arrivals'){nativeWindows.current=buildNativeArrivals(readNativeState(),nativeActions());presentNativeWindows(nativeWindows.current);}
  else if(alert.action.kind==='quests'){nativeWindows.current=undefined;void attempt(()=>switchPanel('quests'));}
  else if(alert.action.kind==='trade')nativeLocalTrade?.openVisitors();
  else if(alert.action.kind==='orbital')openLearningOrbitalTrade(()=>nativeLocalTrade?.openOrbital());
}
function setNativeUiScale(value:number):boolean {
  nativeUiScale=normalizeNativeUiScale(value);nativeUi?.setUiScale(nativeUiScale);
  try{localStorage.setItem(NATIVE_UI_SCALE_PREFERENCE_KEY,JSON.stringify(nativeUiScale));return true;}catch{return false;}
}
function setNativeDockPreferences(value:NativeDockPreferences):boolean {
  nativeDockPreferences={bottom:value.bottom===true,notifications:value.notifications===true};
  nativeUi?.setAutoHideBottom(nativeDockPreferences.bottom);nativeHud?.setNotificationsAutoHide(nativeDockPreferences.notifications);
  nativeRightDockOpen=!nativeDockPreferences.notifications;nativeHud?.setRightDockOpen(nativeRightDockOpen);nativeUi?.invalidate();
  try{localStorage.setItem(NATIVE_DOCK_PREFERENCE_KEY,JSON.stringify(nativeDockPreferences));return true;}catch{return false;}
}
function updateNativeDockPointer(x:number,y:number):void {
  if(!nativeHud)return;const bounds=nativeHud.getRightDockBounds();
  const width=nativeUi?.getViewportMetrics().width??innerWidth;
  const open=!nativeDockPreferences.notifications||x>=Math.min(width-12,bounds.left)&&y>=bounds.top-15&&y<=bounds.bottom+20;
  if(open!==nativeHud.getRightDockOpen()){nativeRightDockOpen=open;nativeHud.setRightDockOpen(open);nativeUi?.invalidate();}
}
function showNativeToolPalette(kind:'orders'|'zones',toggle=true):void {
  if(!nativeUi||!snapshot||replacingWorld)return;
  if(toggle&&nativeToolPalette===kind){nativeToolPalette=undefined;nativeWindows.current=undefined;refreshNativeUi();return;}
  setPanel(null,true);nativeToolPalette=kind;nativeWindows.current=buildNativeToolPalette(readNativeState(),nativeActions(),kind);presentNativeWindows(nativeWindows.current);
}
function highlightMapSearchTarget(target:NativeMapSearchTarget|undefined):void {
  const cell=target?.cell;if(!cell||!snapshot||!renderer){if(mapSearchOutlineShown){mapSearchOutlineShown=false;tutorialOutlineKey='';syncTutorialLesson();}return;}
  if(!knownPosition256(snapshot,cell))return;
  mapSearchOutlineShown=true;const x=Math.max(0,cell.x-1),z=Math.max(0,cell.z-1);
  renderer.setMapOutline({x,z,width:Math.min(3,snapshot.width-x),height:Math.min(3,snapshot.height-z)});
}
function openNativeMapSearch():void {
  if(!nativeUi?.allowsMapSearch()||!nativeMapSearch||!snapshot||!renderer||replacingWorld)return;
  if(!nativeMapSearch.isOpen){setPanel(null);if(!nativeMapSearch.open())return;}
  nativeUi.focusMapSearchInput();
}
function applyNativeViewControl(action:NativeHudViewAction):void {
  if(action==='walls'){wallCutaway=!wallCutaway;renderer?.setWallCutaway(wallCutaway);}
  else if(action==='roofs'){nativeRoofsVisible=!nativeRoofsVisible;renderer?.setRoofsVisible(nativeRoofsVisible);}
  else if(action==='foliage'){foliageVisible=!foliageVisible;renderer?.setFoliageVisible(foliageVisible);}
  else if(action==='zones'){nativeZonesVisible=!nativeZonesVisible;renderer?.setZonesVisible(nativeZonesVisible);}
  else if(action==='bed-owners'){nativeBedOwnersVisible=!nativeBedOwnersVisible;renderer?.setBedOwnerLabelsVisible(nativeBedOwnersVisible);}
  else if(action==='room-stats'){nativeEnvironmentModes.room=!nativeEnvironmentModes.room;}
  else if(action==='beauty'){nativeEnvironmentModes.beauty=!nativeEnvironmentModes.beauty;}
  else if(action==='camera'){nativePerspective=renderer?.toggleCameraMode()==='perspective';}
  else if(action==='home'){const pawn=snapshot?.pawns[0];if(pawn)renderer?.focusPawn(pawn.id);}
  // Core PlaySettings.autoHomeArea: a campaign setting, changed by command.
  else if(action==='auto-home'){if(snapshot&&Number(snapshot.schemaVersion)>=578){const enabled=!autoHomeActive578(snapshot);void attempt(()=>client.command({type:'auto-home-mode',enabled}));audio.playInterface(enabled?'ui.toggle-on':'ui.toggle-off');}}
  else if(action==='fertility'||action==='affordance'||action==='temperature'){nativeMapData[action]=!nativeMapData[action];updateNativeMapData(true);}
  // Core PlaySettings.autoRebuild: also a campaign setting.
  else if(action==='auto-rebuild'){if(snapshot&&Number(snapshot.schemaVersion)>=656){const enabled=!autoRebuildActive656(snapshot);void attempt(()=>client.command({type:'auto-rebuild-mode',enabled}));audio.playInterface(enabled?'ui.toggle-on':'ui.toggle-off');}}
  // Core Checkbox_TurnedOn/Off for the view toggles (the walls cut away = on).
  const toggled=action==='walls'?wallCutaway:action==='roofs'?nativeRoofsVisible:action==='foliage'?foliageVisible:action==='zones'?nativeZonesVisible:action==='room-stats'?nativeEnvironmentModes.room:action==='beauty'?nativeEnvironmentModes.beauty:action==='bed-owners'?nativeBedOwnersVisible:action==='fertility'||action==='affordance'||action==='temperature'?nativeMapData[action]:undefined;
  if(toggled!==undefined)audio.playInterface(toggled?'ui.toggle-on':'ui.toggle-off');
  refreshNativeUi();
  if(action==='room-stats'||action==='beauty'){if(!nativeEnvironmentModes.room&&!nativeEnvironmentModes.beauty)clearNativeEnvironmentStats(true);else updateNativeEnvironmentStats(true);}
}
function readNativeState():NativeUiState {
  if(nativeUi){const material=selectedConstructionMaterial(currentTool);if(material&&material!==nativeConstructionMaterial){nativeConstructionMaterial=material;renderer?.setConstructionMaterial(material);}}
  if(shootingControls.active&&(!snapshot||!selectedAttackPawns(snapshot,shootingControls.mode!).length))shootingControls.cancel();
  return {world:snapshot,epoch:session.generation,publicationRevision:nativePublicationRevision,campaign:campaignOnly,panel:currentPanel,category:currentCategory,tool:currentTool,
    orientation:placementOrientation,constructionMaterial:nativeConstructionMaterial,creationStorage:nativeCreationStorage,selectedPawnIds:[...selection.ids],selectedCell,followedPawnId:renderer?.followedPawnId,
    selectedObjects,campProgress:nativeCampProgress,caravanProgress:nativeCaravanProgress,
    selectedAnimalId:selectedPawn!==undefined&&snapshot?.wildlife?.animals.some(animal=>animal.id===selectedPawn)?selectedPawn:undefined,
    selectedMechanoidId:selectedPawn!==undefined&&snapshot?.mechanoids?.some(actor=>actor.id===selectedPawn)?selectedPawn:undefined,
    speed:currentSpeed,hasGame:session.hasWorld,busy:session.busy||replacingWorld||waitingRequests.size>0,
    fault:simulationStopped?'La simulation s’est arrêtée. Rechargez une colonie validée.':graphicsFault?'Le rendu doit être rétabli.':undefined,
    saves:saveStorageReady?session.saves():[],paintColor438:nativePaintColor438,planColor369:nativePlanColor369,attackTargetMode:shootingControls.mode};
}
function nativeActions():NativeUiActions {
  return {
    openLetter352:id=>{const entry=snapshot?.letters352?.archive.find(e=>e.id===id);if(entry&&'cls'in entry)openNativeLetter(entry);},
    openFactions:()=>{if(!tutorialAllows({tag:'MainTab-Factions-Open'}))return;nativeWindows.current=buildNativeFactions(readNativeState(),nativeActions());presentNativeWindows(nativeWindows.current);tutorialNotify('MainTab-Factions-Open');},
    command:async command=>{
      if(replacingWorld||simulationStopped||graphicsFault||waitingRequests.size)throw Error('L’état courant ne permet pas encore cette commande.');
      const campaign=/^(group-|map-|caravan-)/.test(command.type);
      const result=campaign?await sendCampaignCommand(command):['commercial-start','commercial-return','commercial-unload'].includes(command.type)?await commercialCommand(command):await client.command(command);
      renderState();return result;
    },
    panel:panel=>switchPanel(panel),category:setCategory,tool:setTool,selectPawn,
    toggleFollowPawn:renderer?id=>{if(renderer?.toggleFollowPawn(id))refreshNativeUi();}:undefined,
    targetUtility416:(pawnId,itemId,target)=>{
      utilityTarget416={pawnId,itemId,target};mortarTarget404=undefined;shootingControls.cancel();
      notify(target==='corpse'?'Choisissez une dépouille. Échap ou clic droit pour annuler.':'Choisissez une cible vivante. Échap ou clic droit pour annuler.');
      renderState();
    },
    targetMortar:(structureId,others=[])=>{
      utilityTarget416=undefined;mortarTarget404=structureId;mortarTargetGroup660=others;shootingControls.cancel();
      notify('Choisissez la case à viser. Échap ou clic droit pour annuler.');
      renderState();
    },
    // LandInSpecificCell: the map of that tile is shown, then its landing cell chosen.
    targetPodLanding658:async(podIds,tile,mapId,partial)=>{
      const from=snapshot&&campaignUIFacts(snapshot)?.activeMapId;
      if(mapId!==undefined&&from!==undefined&&mapId!==from)await sendCampaignCommand({type:'map-view',mapId});
      nativeWindows.clear();setPanel(null,true);applyTool('select');
      utilityTarget416=undefined;mortarTarget404=undefined;shootingControls.cancel();
      podTarget658={podIds,tile,partial,...from!==undefined&&from!==null&&mapId!==undefined&&mapId!==from?{from}:{}};
      notify('Choisissez la case d’atterrissage. Échap ou clic droit pour annuler.');
      renderState();
    },
    targetAttack:mode=>{
      const active=shootingControls.mode===mode?null:mode;
      nativeWindows.current=undefined;nativeToolPalette=undefined;setPanel(null,true);applyTool('select');
      if(active&&snapshot&&selectedAttackPawns(snapshot,active).length){
        shootingControls.mode=active;
        notify('Choisissez une cible sur la carte. Échap ou clic droit : annuler.');
      }
      renderState();
    },
    speed:value=>{learningRuntime?.speed(value);const token=client.getThreatPauseToken();return changeSpeed(value,token);},rotate:direction=>{if(isShipComputerSensorsKind298(currentTool)||!rotatableTools.has(currentTool))return;placementOrientation=((placementOrientation+direction+4)%4) as Orientation;renderer?.setPlacementRotation(placementOrientation);refreshNativeUi();},
    material:material=>{if(isShipComputerSensorsKind298(currentTool))return;if(!tutorialAllows({tag:tutorialStuffTag349(currentTool,material)})||!nativeConstructionChoices.choose(currentTool,material))return;nativeConstructionChoiceKey='';nativeConstructionMaterial=material;renderer?.setConstructionMaterial(material);refreshNativeUi();},
    creationStorage:settings=>{nativeCreationStorage=structuredClone(settings);refreshNativeUi();},
    front:openFront,save,exportSave:exportCurrentColony,
    openSaveManager:openNativeSaveManager,openOptions:openNativeOptions,openHelp,
    showPage:page=>{
      if(page.floatMenu){
        const close=(control:NativeControl):NativeControl=>({...control,onActivate:gesture=>{nativeUi?.hideFloatMenu(menu);return control.onActivate(gesture);}});
        const menu={...page,rows:page.rows.map(row=>({...row,controls:row.controls?.map(close)})),actions:page.actions?.map(close)};
        nativeUi?.showPage(menu);return;
      }
      if(page.id===currentPanel){
        if(nativeWindows.current?.id===nativeUi?.focusedWindowId)nativeWindows.current=undefined;
      }else nativeWindows.current=page;
      presentNativeWindows(page);
    },refresh:()=>renderState(),clearSelection,
    // The inspector's own page (nativeBaseInspector) is shown too: the information
    // card rebuilt there must keep its close cross, Retour and search alive (Saf, 12 December 2026).
    readState:readNativeState,isCurrentPage:page=>(nativeWindows.has(page)||page===nativeBaseInspector)&&(!frontMenu.isOpen()||nativeGameOptions),closePage:()=>{nativeToolPalette=undefined;nativeWindows.current=undefined;renderState();},
    pawnActivity:id=>{const pawn=snapshot?.pawns.find(p=>p.id===id);return pawn&&snapshot?actionLabel(pawn,carriedPatientsOf(snapshot)):'';},
    openVisitorTrade:()=>nativeLocalTrade?.openVisitors(),openOrbitalTrade:id=>openLearningOrbitalTrade(()=>nativeLocalTrade?.openOrbital(id)),openFactionComms298:id=>{void attempt(async()=>nativeFactionComms298?.open(id));},
    launchShip298:id=>nativeShipTerminal298?.openLaunch(id),
    resizeZone:(kind,id,shrink)=>{nativeWindows.current=undefined;editZone(kind,id,shrink);},
    paintColor438:(color,tool)=>{nativePaintColor438=color;applyTool(tool);},
    planColor369:color=>{nativePlanColor369=color;if(nativeToolPalette)nativeWindows.current=buildNativeToolPalette(readNativeState(),nativeActions(),nativeToolPalette);applyTool('plan');planTarget369=undefined;},
    editPlan369:(planId,shrink)=>{const plan=snapshot?planById369(snapshot,planId):undefined;if(!plan)return;nativeWindows.current=undefined;setTool(shrink?'remove-plan':'plan');if(!shrink){nativePlanColor369=plan.color;planTarget369=planId;}refreshNativeUi();},
    paintAllowedArea:(id,enabled)=>{if(!snapshot?.allowedAreas?.some(area=>area.id===id))return;nativeWindows.current=undefined;setPanel(null);applyTool(enabled?'allowed-expand':'allowed-shrink');allowedAreaEditId=id;renderer?.setAllowedAreaTarget(id);},
    previewAllowedArea:id=>{
      if(id!==undefined&&!snapshot?.allowedAreas?.some(area=>area.id===id))return;
      const target=id===undefined?allowedAreaEditId:id;
      renderer?.setAllowedAreaTarget(target!==undefined&&snapshot?.allowedAreas?.some(area=>area.id===target)?target:undefined);
    },
    selectObject:object=>selectObjects([object]),
    readBillWorkers:(structureId,billId)=>client.billWorkerOptions(structureId,billId),
    readPawnLog:(query,mark)=>client.pawnLog(query,mark),
    cancelCampEntry:(id,groupId)=>client.cancelCampEntry256(id,groupId),
    placeFurniture:structureId=>{const object=snapshot&&furnitureObject(snapshot,structureId);if(!object)return;
      installationId=structureId;placementOrientation=object.orientation;applyTool('install');renderer?.setFurniturePlacement(object);setPanel(null,true);},
    replant:pileId=>{replantPileId=pileId;applyTool('replant-tree');renderer?.setTreePlacement(pileId);setPanel(null,true);},
  };
}
function nativePawnInspectorKey():string{return `${session.generation}:${campaignPresentationEpoch}:${[...selection.ids].join(',')}`;}
function presentNativeWindows(page?:NativePage):void {
  if(!nativeUi||frontMenu.isOpen()&&!nativeGameOptions)return;
  if(page&&page.id===currentPanel)nativeBaseTab=page;
  const pages=[...nativeBaseInspector?[nativeBaseInspector]:[],...nativeBaseTab?[nativeBaseTab]:[],...nativeWindows.pages];
  for(const item of pages){
    const main=item===nativeBaseTab||item.id==='factions';
    const close=item.onClose;
    if(main){item.windowLayer='main';item.closeOnOutside=true;item.preventCameraMotion=false;}
    else if(item.layout==='info'){item.closeOnOutside=true;item.forcePause=true;item.modal=true;}
    if(nativeWindows.has(item)&&!item.closeOwnsNavigation){
      item.closeOwnsNavigation=true;
      item.onClose=()=>{
        close?.();
        if(nativeWindows.has(item)){nativeWindows.remove(item.id);refreshNativeUi();}
      };
    }
  }
  pages.sort((a,b)=>nativeWindowLayer(a)-nativeWindowLayer(b));
  nativeUi.showWindowStack(pages);
}

function refreshNativeUi():void {
  if(!nativeUi)return;
  adoptSettlementNames657(snapshot??campaignOnly);
  nativeUi.setTextEntities(nativeTextEntitiesFor(snapshot,campaignOnly));
  nativeUi.setWorldVisible(!!snapshot&&!!renderer);nativeHud?.setVisible(!!snapshot&&(!frontMenu.isOpen()||nativeGameOptions));
  if(snapshot){nativeHud?.setSelection([...selection.ids]);nativeHud?.update(snapshot,currentSpeed,renderer?.stats.fps??0);}
  syncNativeLetters();
  nativeGuidance?.setHudVisible(!!snapshot&&(!frontMenu.isOpen()||nativeGameOptions)&&!launchProgress);syncNativeGuidance();
  nativeHud?.setViewState({walls:wallCutaway?'coupés':'hauts',roofs:nativeRoofsVisible,foliage:foliageVisible,zones:nativeZonesVisible,camera:nativePerspective?'perspective':'iso',roomStats:nativeEnvironmentModes.room,beauty:nativeEnvironmentModes.beauty,bedOwners:nativeBedOwnersVisible,autoHome:snapshot?autoHomeActive578(snapshot):true,autoRebuild:!!snapshot&&autoRebuildActive656(snapshot),...nativeMapData});
  updateNativeEnvironmentStats();updateNativeMapData();
  if(launchProgress){paintLaunch();return;}
  const state=readNativeState(),actions=nativeActions(),terminalPage=nativeShipTerminal298?.update(state);
  if(frontMenu.isOpen()&&!nativeGameOptions)return;
  if(state.fault||waitingRequests.size){updateIncident();return;}
  if(terminalPage)nativeWindows.show(terminalPage);
  else for(const page of nativeWindows.pages.slice())if(nativeShipTerminal298?.ownsPage(page.id))nativeWindows.remove(page.id);
  syncNativePanelState(state,actions);
  nativeMapSearch?.refresh();
  if(nativeToolPalette&&nativeWindows.current?.id==='map-tools-'+nativeToolPalette)nativeWindows.show(buildNativeToolPalette(state,actions,nativeToolPalette));
  if(nativeDevPanelOpen){if(nativeWindows.pages.some(page=>page.id===DEV_PANEL_ID))nativeWindows.show(buildNativeDevPanel(state,devPanelHost));else{nativeDevPanelOpen=false;devArmed=undefined;}}
  syncDevBar();
  nativeLocalTrade?.update();nativeFactionComms298?.update();colonyNaming657?.update();
  const encounter=buildNativeEncounter(state,actions);
  if(nativeEncounterKey&&nativeEncounterKey!==encounter?.id)nativeWindows.remove(nativeEncounterKey);
  nativeEncounterKey=encounter?.id;
  if(encounter)nativeWindows.show({...encounter,closable:false,windowLayer:'main'});
  nativeWindows.refresh(page=>refreshNativePage(page,state,actions));
  nativeBaseInspector=nativeHudHiddenInspectorKey!==undefined&&nativeHudHiddenInspectorKey===nativePawnInspectorKey()?null:buildNativeInspector(state,actions);
  nativeBaseTab=currentPanel?buildNativePanel(state,actions):null;
  presentNativeWindows();
}
onLoreTextsChange(()=>refreshNativeUi());
void rimWorldTexts.restore();
const initialRuntimeOptions=(async()=>{await attempt(()=>threatPausePreference.initialize());await attempt(()=>settlementPreference.initialize());})();
async function pauseForMenu(): Promise<void> {
  renderer?.cancelDesignation(); orderMenu.close();
  if(nativeUi)return;
  if(simulationStopped){menuResumeSpeed=0;return;}
  await menuTransition;
  if(simulationStopped){menuResumeSpeed=0;return;}
  if (campaignState() && menuResumeSpeed === undefined) {
    const speed = currentSpeed,resumeRevision=deferredResumeGuard.capture();
    await client.setSpeed(0); menuResumeSpeed = deferredResumeGuard.allows(resumeRevision)?speed:0;
  }
}
async function openFront(page: 'home' | 'create' | 'load'): Promise<void> {
  if (session.busy || replacingWorld) return;
  const fromGameMenu=page==='load'&&currentPanel==='menu'&&!frontMenu.isOpen()&&session.hasWorld&&!simulationStopped&&!graphicsFault&&!waitingRequests.size;
  client.cancelShipCountdown298('front');
  await pauseForMenu();
  if(page==='load')await session.refreshSaves();
  frontMenu.setHasGame(session.hasWorld);
  if (page === 'create') frontMenu.showCreation();
  else if (page === 'load') frontMenu.showLoad(fromGameMenu?'game':'home');
  else frontMenu.showHome(session.hasWorld);
  if(!fromGameMenu||!nativeUi)setPanel(null);syncStorageButtons();
}
async function switchPanel(panel: Panel, preserveTool = false): Promise<void> {
  // Core MainButtonWorker.InterfaceTryActivate: an opening tab is a gated
  // action (never the Menu), then MainTab-<tab>-Open is told.
  const openingTab=panel!==null&&panel!==currentPanel;
  if(openingTab){const tag=tutorialMainTabTag349(panel);if(tag&&!tutorialAllows({tag}))return;}
  try{await switchPanelInner(panel,preserveTool);}finally{if(openingTab&&currentPanel===panel)tutorialNotify(tutorialMainTabEvent349(panel));}
}
async function switchPanelInner(panel: Panel, preserveTool: boolean): Promise<void> {
  if (panel === 'menu') {
    client.cancelShipCountdown298('menu');
    // Show the menu at once: the pause and the saves it lists follow behind it.
    setPanel(panel, preserveTool);
    await pauseForMenu();
    // Closed before the pause was confirmed: resume as an ordinary menu exit.
    if(!nativeUi&&currentPanel!=='menu'&&menuResumeSpeed!==undefined&&!replacingWorld&&!frontMenu.isOpen()){const speed=menuResumeSpeed;menuResumeSpeed=undefined;void attempt(()=>client.setSpeed(deferredResumeGuard.held?0:speed));}
    void session.refreshSaves().then(()=>{saveManager?.refresh();if(currentPanel==='menu')refreshNativeUi();},error=>notify(error instanceof Error?error.message:String(error),true));
    return;
  }
  setPanel(panel, preserveTool);
}
/** Schema 655: the start text of the scenario, then normal speed (Core's
 * GameStartDialog closes on TimeSpeed.Normal). */
function openScenarioStart655(generation:number):void {
  if(!nativeUi||!snapshot||session.generation!==generation||replacingWorld||frontMenu.isOpen())return;
  const page=scenarioStartDialog655(snapshot,async()=>{
    nativeWindows.remove(SCENARIO_START_PAGE_655);refreshNativeUi();await nativeDialogPause.whenSettled();
    if(session.generation===generation&&currentSpeed===0)await changeSpeed(1);
  });
  if(page){nativeWindows.show(page);presentNativeWindows();}
}
/** The planetkiller's impact ends the game: the simulation stands still and
 * only the main menu is offered. */
function showPlanetImpact655():void {
  if(!nativeUi||frontMenu.isOpen()||nativeWindows.pages.some(page=>page.id===SCENARIO_IMPACT_PAGE_655))return;
  nativeWindows.show(scenarioImpactDialog655(()=>{nativeWindows.clear();refreshNativeUi();frontMenu.showHome(session.hasWorld);}));presentNativeWindows();
}
async function replaceColony(action: () => Promise<void>,confirmedDraft?:WorldCreationTicket256,isNewColony=!!confirmedDraft): Promise<void> {
  renderer?.stopIntroCinematic();
  if(introCinematicActive){introCinematicActive=false;applyIntroHudOpacity(1);}
  mortarTarget404=undefined;utilityTarget416=undefined;podTarget658=undefined;
  cancelNativeOrderPage();nativeWindows.clear();nativeBaseInspector=nativeBaseTab=null;
  firstGesturesLearning?.cancelPending();
  await initialRuntimeOptions;
  await Promise.all([threatPausePreference.whenSettled(),settlementPreference.whenSettled()]);
  if(confirmedDraft){if(!client.hasConfirmedWorldDraft256(confirmedDraft))throw Error('La préparation est perdue. Générez le monde à nouveau.');}
  else client.restartForReplacement();
  latestFoodReadability=undefined;
  lastCommercialArrivalKey=undefined;
  const previousGeneration=session.generation;
  replacingWorld = true; syncStorageButtons();
  beginLaunch(confirmedDraft?'create':'load');
  try {
    await action(); menuResumeSpeed = undefined;deferredResumeGuard.cancel();deferredResumeGuard.confirm(false);urgentThreatUI.reset(); updateIncident();
    if (simulationStopped) throw new Error('La simulation s’est arrêtée pendant la préparation de l’affichage. Chargez une colonie validée pour reprendre.');
    statusAlerts.reset();raidUI.reset();heatwaveUI.reset();flashstormUI.reset();weatherConditionUI.reset();tradeUI.reset();
    guideAfterStartingArrival=false;learningReadout.open=false;firstDayGuide.reset();firstGesturesGuide.reset();startingArrivalUI.reset();
    // A created colony opens the advice card after its pods; a loaded one keeps a tab.
    if(confirmedDraft)guidanceSession.newColony();else guidanceSession.loadedColony();
    learningRuntime?.levelLoaded();
    if(snapshot&&!introCinematicActive)startingArrivalUI.update(snapshot,currentSpeed);
    clearSelection(); setPanel(campaignOnly?'world':null); frontMenu.hide();
    const wantIntro=shouldPlayIntroCinematic(isNewColony)
      &&!!renderer&&!!snapshot&&snapshot.tick===0
      &&snapshot.startingArrival?.phase==='incoming'&&snapshot.startingArrival.pods.length>0;
    let introStarted=false;
    if(wantIntro&&renderer&&snapshot){
      const expectedGeneration=session.generation;
      introCinematicActive=true;
      applyIntroHudOpacity(0);
      // The colonist bar first appears right after the cinematic: build its portrait mesh now.
      prewarmPortraitFaces();
      introStarted=await renderer.startIntroCinematic({
        overlayHost:document.querySelector<HTMLElement>('#app'),
        isSoundEnabled:()=>soundEnabled,
        getSoundVolume:()=>soundVolume,
        onHudOpacity:opacity=>{if(session.generation===expectedGeneration)applyIntroHudOpacity(opacity);},
        onPreUnpause:()=>{
          if(session.generation!==expectedGeneration||replacingWorld||frontMenu.isOpen())return;
          if(currentSpeed===0)void attempt(()=>changeSpeed(1));
        },
        onHandoffToSimulation:()=>{
          if(session.generation!==expectedGeneration||replacingWorld||frontMenu.isOpen())return;
          if(currentSpeed===0)void attempt(()=>changeSpeed(1));
        },
        onComplete:()=>{
          if(session.generation!==expectedGeneration)return;
          introCinematicActive=false;
          applyIntroHudOpacity(1);
          if(snapshot)startingArrivalUI.update(snapshot,currentSpeed);
          refreshNativeUi();
          if(confirmedDraft)openScenarioStart655(expectedGeneration);
        },
      });
      if(!introStarted){introCinematicActive=false;applyIntroHudOpacity(1);}
    }
    if(!introStarted){
      if (snapshot?.pawns[0]) renderer?.focusPawn(snapshot.pawns[0].id);
      else if(snapshot?.startingArrival&&snapshot.startingArrival.phase!=='opened')renderer?.focusCell(snapshot.startingArrival.pods[0]!.cell);
      // After the creation pages have closed.
      if(confirmedDraft){const generation=session.generation;setTimeout(()=>openScenarioStart655(generation),0);}
    }
  } catch (error) {
    // A validated checkpoint already acknowledged by GameSession is not a
    // refused creation. Do not send the player back to the consumed draft
    // (or invite them to load again) when only the presentation failed.
    if(session.generation!==previousGeneration){
      frontMenu.hide();
      if(!simulationStopped&&!graphicsFault)await handleGraphicsFailure(error instanceof Error?error.message:String(error));
      updateIncident();
    }
    throw error;
  } finally { replacingWorld = false; endLaunch(); syncStorageButtons(); }
}
/** Panels whose first opening builds many pieces (tables, catalogues). */
const PREWARMED_PANELS:readonly Exclude<Panel,null>[]=['wildlife','animals','work','schedule','assign','research','architect'];
let uiPrewarm:{cancelled:boolean}|undefined;
/** Builds large panels in slices during a quiet pause. Their first opening
 * borrows the painted pieces without delaying a confirming publication. */
function startUiPrewarm():void {
  if(uiPrewarm){uiPrewarm.cancelled=true;nativeUi?.cancelPrewarmPage();}
  if(!nativeUi)return;
  const token={cancelled:false};uiPrewarm=token;
  const pause=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));
  let view='',stillSince=0;
  const idle=()=>{
    const now=performance.now(),current=renderer?JSON.stringify(renderer.captureGraphicsView()):'';
    if(current!==view){view=current;stillSince=now;}
    return !!renderer&&!!snapshot&&currentSpeed===0&&currentPanel===null&&!nativeWindows.current&&!nativeUi?.hasOpenGamePage()&&!frontMenu.isOpen()&&!launchProgress&&!replacingWorld&&!presentationPreparation&&!simulationStopped&&!graphicsFault&&!document.hidden&&!client.hasPendingPresentationRequests&&now-stillSince>=1000;
  };
  void (async()=>{
    for(const panel of PREWARMED_PANELS){
      let page:NativePage|undefined,observed:World|undefined,delay=400;
      for(;;){
        await pause(delay);
        if(token.cancelled)return;
        if(!idle()){delay=400;continue;}
        let done=true;
        try{
          if(!page||observed!==snapshot){observed=snapshot;page=buildNativePanel({...readNativeState(),panel},nativeActions())??undefined;}
          if(page)done=!!nativeUi?.prewarmPage(page);
        }
        catch{/* Optional: the panel builds its pieces when opened. */}
        if(done)break;
        delay=16;
      }
    }
    if(uiPrewarm===token)uiPrewarm=undefined;
  })();
}
function beginLaunch(kind:LaunchKind):void {
  endLaunch();launchTimeline.length=0;if(uiPrewarm){uiPrewarm.cancelled=true;uiPrewarm=undefined;nativeUi?.cancelPrewarmPage();}
  launchProgress=new LaunchProgress(kind,performance.now(),session.hasWorld&&!simulationStopped);
  launchTicker=setInterval(paintLaunch,500);paintLaunch();
  startEarlyRenderer();
}
/** The renderer does not need the World: create it during the Worker's load
 * instead of after it. Only for a first colony (no renderer to reuse). */
function startEarlyRenderer():void {
  if(renderer||earlyRenderer||!nativeUi||graphicsFault||simulationStopped)return;
  shell.hidden=false;
  const creation=MainColonyRenderer.create(el('viewport'),pickCell,groundGrassEnabled,effectiveGraphicsStylePreferences(graphicsStylePreferences,texturesEnabled));
  earlyRenderer=creation;creation.catch(()=>{if(earlyRenderer===creation)earlyRenderer=undefined;});
}
async function takeRenderer():ReturnType<typeof MainColonyRenderer.create> {
  const early=earlyRenderer;earlyRenderer=undefined;
  if(early)try{return await early;}catch{/* A fresh creation reports its own failure. */}
  return MainColonyRenderer.create(el('viewport'),pickCell,groundGrassEnabled,effectiveGraphicsStylePreferences(graphicsStylePreferences,texturesEnabled));
}
function endLaunch():void {
  if(!launchProgress)return;
  launchProgress=undefined;clearInterval(launchTicker);launchTicker=undefined;loadingTips.reset();
  // A refused or mapless launch keeps the menu: hide the unused viewport again.
  if(!renderer&&!(client.hasActiveMap&&snapshot))shell.hidden=true;
  if(campaignOnly&&earlyRenderer){const unused=earlyRenderer;earlyRenderer=undefined;void unused.then(view=>view.dispose(),()=>{});}
  legacyLaunchPanel?.remove();legacyLaunchPanel=undefined;
  if(nativeUi){nativeUi.setFrontVisible(frontMenu.isOpen()&&!nativeGameOptions,frontMenu.isGameOverlay()&&!nativeGameOptions);refreshNativeUi();}
  if(client.hasActiveMap&&snapshot)startUiPrewarm();
}
function reportLaunch(stage:LaunchStage,completed=0,total=1,phase?:string):void {
  if(!launchProgress)return;
  launchProgress.report(stage,completed,total,phase);
  if(launchPaintQueued)return;launchPaintQueued=true;
  const paint=()=>{if(!launchPaintQueued)return;launchPaintQueued=false;paintLaunch();};
  requestAnimationFrame(paint);setTimeout(paint,100);
}
function paintLaunch():void {
  // A stopped simulation or a graphics fault keeps its own incident page.
  if(!launchProgress||simulationStopped||graphicsFault)return;
  const view=launchProgress.view(performance.now());
  if(nativeUi){
    const waiting=waitingRequests.size?{message:'La simulation ne signale plus d’avancement. Le résultat reste inconnu ; vous pouvez attendre ou arrêter la simulation.',onStop:()=>client.stop()}:undefined;
    nativeUi.setFrontVisible(true);nativeHud?.setVisible(false);nativeGuidance?.setHudVisible(false);nativeUi.showPage(buildNativeLaunchPage(view,waiting,loadingTips.current(performance.now())));return;
  }
  if(!legacyLaunchPanel){
    legacyLaunchPanel=document.createElement('section');legacyLaunchPanel.id='launch-progress';legacyLaunchPanel.setAttribute('role','status');
    legacyLaunchPanel.style.cssText='position:fixed;z-index:10001;top:50%;left:50%;transform:translate(-50%,-50%);width:min(480px,90vw);padding:20px;background:#fff8ec;color:#292b31;border:2px solid #cda598;border-radius:12px;box-shadow:0 8px 28px #0005';
    legacyLaunchPanel.innerHTML='<strong></strong><progress max="1" style="display:block;width:100%;margin:12px 0"></progress><p></p><small></small>';
    document.body.append(legacyLaunchPanel);
  }
  legacyLaunchPanel.querySelector('strong')!.textContent=view.title;
  legacyLaunchPanel.querySelector('progress')!.value=view.fraction;
  legacyLaunchPanel.querySelector('p')!.textContent=view.detail?`${view.stage} · ${view.detail}`:view.stage;
  legacyLaunchPanel.querySelector('small')!.textContent=`${Math.floor(view.fraction*100)} % · ${view.elapsedSeconds} s`;
}


function notify(message: string, error = false,target?:NotificationTarget) {
  if(nativeUi){
    const generation=session.generation,map=snapshot?registeredMapId(snapshot):undefined;
    nativeUi.showNotice(message,error,target?()=>{
      if(snapshot&&session.generation===generation&&registeredMapId(snapshot)===map)focusNotification(target);
    }:undefined);return;
  }
  el('notice').textContent = message;
  el('notice').classList.toggle('error', error);
  el('notice').hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { el('notice').hidden = true; }, error ? 8000 : 4000);
}
async function attempt(action: () => Promise<unknown>) {
  try { await action(); } catch (error) { audio.playInterface('ui.reject'); notify(error instanceof Error ? error.message : String(error), true); }
}
const scheduleUI = createScheduleControls(el('schedule-panel'), command => attempt(async () => {
  await client.command(command); renderState();
}));
const foodPolicyUI = createFoodPolicyControls(el('assign-panel'), async command => {
  try { await client.command(command); renderState(); return null; }
  catch(error) {return error instanceof Error ? error.message : String(error);}
});
const drugPolicyUI = createDrugPolicyControls265(el('assign-panel'), async command => {
  try {await client.command(command);renderState();return null;}catch(error){return error instanceof Error?error.message:String(error);}
});
const apparelPolicyUI = createApparelPolicyControls(el('assign-panel'), async command => {
  try { await client.command(command); renderState(); return null; }
  catch(error) {return error instanceof Error ? error.message : String(error);}
});
const allowedAreaUI=nativeMode?undefined:createAllowedAreaControls(el('assign-panel'),async command=>{
  try{await client.command(command);renderState();return null;}catch(error){return error instanceof Error?error.message:String(error);}
},(id,enabled)=>{setPanel(null);applyTool(enabled?'allowed-expand':'allowed-shrink');allowedAreaEditId=id;renderer?.setAllowedAreaTarget(id);},id=>renderer?.setAllowedAreaTarget(id));
const animalAreaActions287:AnimalAreaActions287={
  current(animalId){
    const world=snapshot;if(!world||!client.hasActiveMap||!world.wildlife?.animals.some(a=>a.id===animalId))return;
    return {world,mapId:campaignUIFacts(world)?.activeMapId??0,epoch:campaignPresentationEpoch,
      blocked:replacingWorld||session.busy||simulationStopped||campaignFocusBusy||frontMenu.isOpen()};
  },
  async send(command,anchor){
    const context=animalAreaActions287.current(command.animalId);
    if(!context||context.blocked||context.epoch!==anchor.epoch||context.mapId!==anchor.mapId||command.animalId!==anchor.animalId)
      throw new Error('La carte ou l’animal a changé. Reprenez le choix depuis son état confirmé.');
    return client.command(command);
  },
  onManage:()=>allowedAreaUI?.open(),
  onPendingChange:()=>queueMicrotask(()=>renderState()),
};
const constructionUI = constructionControls(() => applyTool(currentTool));
function setCategory(category: ArchitectCategory) {
  if(nativeUi){currentCategory=category;nativeWindows.current=undefined;refreshNativeUi();return;}
  if(category==='orders'||category==='zones')return;
  currentCategory = category;
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-category]')) {button.classList.toggle('active',button.dataset.category===category);if(button.dataset.category==='ship')button.hidden=!snapshot||!architectCategoryAvailable(snapshot,'ship');}
  syncArchitectAvailability(true);
}

function syncArchitectAvailability(force=false):void {
  if(nativeUi){if(snapshot&&!architectToolAvailable(snapshot,currentTool))applyTool('select');return;}
  const key=`${currentCategory}:${snapshot?architectAvailabilityKey(snapshot):'no-world'}`;
  if(!force&&key===lastArchitectAvailabilityKey)return;
  lastArchitectAvailabilityKey=key;
  const shipCategory=document.querySelector<HTMLButtonElement>('[data-category="ship"]');if(shipCategory)shipCategory.hidden=!snapshot||!architectCategoryAvailable(snapshot,'ship');
  for(const {button,tool,category} of architectToolButtons){
    const hidden=category!==currentCategory||!snapshot||!architectToolAvailable(snapshot,tool);
    if(button.hidden!==hidden)button.hidden=hidden;
  }
  if(snapshot&&!architectToolAvailable(snapshot,currentTool)){
    renderer?.cancelDesignation();
    applyTool('select');
  }
}
function selectedColonyIds():number[]{return snapshot?.pawns.filter(p=>selection.ids.has(p.id)&&isColonist(p)&&!p.prisoner).map(p=>p.id)??[];}
function selectedAttackPawns(world:World,type:'shoot'|'melee',targetId?:number):Pawn[]{
  return draftedPawns(world.pawns.filter(p=>selection.ids.has(p.id)&&p.id!==targetId)).filter(p=>type==='melee'||isRangedWeaponItem(equippedWeapon(world,p)?.item));
}
function renderWildlife(world:World){
  const attack=(type:'shoot'|'melee',targetId:number,shift:boolean)=>void attempt(async()=>{
    for(const order of personalOrderCommands378(world,{type,pawnIds:selectedColonyIds(),targetId},shift))await client.command(order);
    renderState();
  });
  updateWildlifePanel(el('wildlife-content'),world,id=>selectPawn(id),
    ()=>void attempt(async()=>{await client.command({type:'enable-wildlife'});renderState();}),
    [...selection.ids],(id,shift)=>attack('shoot',id,shift),(id,shift)=>attack('melee',id,shift),
    (id,enabled)=>void attempt(async()=>{await client.command({type:'hunt',animalId:id,enabled});renderState();}),
    (id,enabled)=>void attempt(async()=>{await client.command({type:'tame',animalId:id,enabled});renderState();}));
}
function setPanel(panel: Panel, preserveTool = false) {
  if(nativeUi){
    cancelNativeOrderPage();
    nativeToolPalette=undefined;
    if(!snapshot&&campaignOnly&&panel===null)panel='world';
    const previous=currentPanel;if(previous!==panel&&!preserveTool)resetNativePanelSession(previous);currentPanel=panel;
    nativeWindows.remove('factions');nativeWindows.remove('map-tools-orders');nativeWindows.remove('map-tools-zones');
    if(panel!=='architect'&&!preserveTool&&currentTool!=='select')applyTool('select');
    nativeUi.setPanel(panel);refreshNativeUi();return;
  }
  if(!snapshot&&campaignOnly&&panel===null)panel='world';
  if(!snapshot&&campaignOnly&&panel!==null&&panel!=='world'&&panel!=='menu'&&panel!=='quests')return;
  hoverReadoutLayout?.reset();
  architectWorkbench.close();
  dismissTooltip();
  // Every exit path (tabs, map, portraits and shortcuts) releases this pause.
  if (currentPanel === 'menu' && panel !== 'menu' && menuResumeSpeed !== undefined && !replacingWorld && !frontMenu.isOpen()) {
    const speed = menuResumeSpeed; menuResumeSpeed = undefined;
    menuTransition = client.setSpeed(deferredResumeGuard.held?0:speed);
    void attempt(() => menuTransition);
  }
  orderMenu.close();
  currentPanel = panel;
  syncStorageButtons();
  scheduleUI.cancel();
  for (const name of ['architect', 'work', 'schedule', 'assign', 'history', 'menu', 'research', 'wildlife', 'animals', 'world', 'quests'] as const) el(`${name}-panel`).hidden = panel !== name;
  groupUI.setVisible(panel==='world'&&worldTab==='group');overviewGlobe.setVisible(panel==='world'&&worldTab==='maps');
  const campaign=campaignState();if(panel==='world'&&campaign)refreshWorldPanels(campaign);
  if(panel==='animals'&&snapshot)updateAnimalsPanel(el('animals-content'),snapshot,id=>selectPawn(id),designateAnimalSlaughter,updateAutoSlaughterPolicy,designateAnimalTraining,animalAreaActions287);
  if(panel==='wildlife'&&snapshot)renderWildlife(snapshot);
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-panel]:not(:disabled)')) {
    const active = button.dataset.panel === panel;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  if (panel === 'schedule' && snapshot) scheduleUI.update(snapshot);
  if (panel === 'assign' && snapshot) {foodPolicyUI.update(snapshot,confirmedFoodReadability());apparelPolicyUI.update(snapshot);drugPolicyUI.update(snapshot);allowedAreaUI?.update(snapshot);}
  if (panel === 'research' && snapshot) updateResearchPanel(el('research-content'),snapshot,c=>void attempt(()=>client.command(c)),researchPanelActions);
  el('inspector').hidden = panel !== null || preserveTool&&currentTool!=='select' || (!selection.ids.size && !selectedCell);
  if (panel !== 'architect' && !preserveTool) applyTool('select');
  if (panel === null && snapshot) {
    const cell = selectedCell ?? snapshot.pawns.find(p => p.id === selectedPawn);
    if (cell) roomInspection.update(el('inspector'), snapshot, cell);
  }
  if (panel === 'work' && snapshot) updateWorkPanel(snapshot,carriedPatientsOf(snapshot));
}
function applyTool(tool: Tool) {
  // Core Designator.ProcessInput: selecting a designator is a gated action;
  // leaving the tool is ClearDesignatorSelection.
  if(tool!==currentTool&&tool!=='select'){const tag=tutorialToolTag349(tool);if(tag&&!tutorialAllows({tag}))return;audio.playInterface('ui.tool-select');}
  if(tool==='select'&&currentTool!=='select')queueMicrotask(()=>tutorialNotify('ClearDesignatorSelection'));
  planTarget369=undefined;
  if(nativeUi){
    zoneEditTarget=undefined;renderer?.setZoneTarget(undefined);allowedAreaEditId=undefined;renderer?.setAllowedAreaTarget(undefined);shootingControls.cancel();
    if(tool==='ship-cryptosleep-casket'&&currentTool!==tool){placementOrientation=2;renderer?.setPlacementRotation(placementOrientation);}
    if(isShipPartKind276(tool)&&currentTool!==tool){placementOrientation=SHIP_PART_DEFAULT_ORIENTATION_276[tool];renderer?.setPlacementRotation(placementOrientation);}
    if(isShipComputerSensorsKind298(tool)){placementOrientation=0;renderer?.setPlacementRotation(0);}
    // A ghost turns only for a rotatable tool (the designate command sends north otherwise).
    renderer?.setPlacementRotation(rotatableTools.has(tool)?placementOrientation:0);
    currentTool=tool;syncToolCursor(el('viewport'),tool);
    if(tool!=='install'){installationId=undefined;renderer?.setFurniturePlacement(undefined);}
    if(tool!=='replant-tree'){replantPileId=undefined;renderer?.setTreePlacement(undefined);}
    renderer?.setFloorSelection(isBuildableFloor(tool)?tool:undefined);renderer?.setTool(isBuildableFloor(tool)?'lay-floor':mapTool(tool),selectedDrawStyle(tool));syncDrawStylePanel();
    renderer?.setRoofAreasVisible(isRoofArea(tool));const material=isShipComputerSensorsKind298(tool)?'steel':selectedConstructionMaterial(tool);
    if(material)nativeConstructionMaterial=material;renderer?.setConstructionMaterial(material);
    refreshNativeUi();return;
  }
  hoverReadoutLayout?.reset();
  architectWorkbench.close();
  zoneEditTarget=undefined;renderer?.setZoneTarget(undefined);allowedAreaEditId=undefined;renderer?.setAllowedAreaTarget(undefined);
  shootingControls.cancel();
  if(tool!=='install'){installationId=undefined;renderer?.setFurniturePlacement(undefined);}
  if(tool!=='replant-tree'){replantPileId=undefined;renderer?.setTreePlacement(undefined);}
  if(tool==='ship-cryptosleep-casket'&&currentTool!==tool){placementOrientation=2;renderer?.setPlacementRotation(placementOrientation);}
  if(isShipPartKind276(tool)&&currentTool!==tool){placementOrientation=SHIP_PART_DEFAULT_ORIENTATION_276[tool];renderer?.setPlacementRotation(placementOrientation);}
  if(isShipComputerSensorsKind298(tool)){placementOrientation=0;renderer?.setPlacementRotation(0);}
  currentTool = tool;
  syncToolCursor(el('viewport'), tool);
  renderer?.setFloorSelection(isBuildableFloor(tool)?tool:undefined);renderer?.setTool(isBuildableFloor(tool)?'lay-floor':mapTool(tool),selectedDrawStyle(tool));
  renderer?.setRoofAreasVisible(isRoofArea(tool));
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-tool]')) {
    const active = button.dataset.tool === tool;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  el('tool-instruction').textContent = constructionUI.update(tool, tool==='replant-tree'?'Choisissez un sol fertile, sans toit pour replanter cet arbre. Échap ou clic droit : annuler.':tool==='allowed-expand'||tool==='allowed-shrink'?'Tracer un rectangle pour modifier la zone autorisée. Échap ou clic droit : quitter.':toolDefinitions.find(item => item.id === tool)?.hint??'Choisissez le nouvel emplacement du meuble. Q/E : rotation. Échap : annuler.');
  renderer?.setConstructionMaterial(isShipComputerSensorsKind298(tool)?'steel':constructionUI.material(tool));
  el('placement-controls').hidden = !rotatableTools.has(tool);
  el('storage-options').hidden = tool !== 'stockpile';
  updateMapHover(true);
}
function setTool(tool: Tool,keepCategory?:true) {
  if(!snapshot||!architectToolAvailable(snapshot,tool))return;
  const definition = toolDefinitions.find(item => item.id === tool);
  if(!definition)return;
  // An order armed from the Architect leaves its category as it was (Core).
  if(nativeUi&&keepCategory){applyTool(tool);setPanel(null,true);return;}
  if(nativeUi&&(definition.category==='orders'||definition.category==='zones')){setPanel(null,true);setCategory(definition.category);applyTool(tool);showNativeToolPalette(definition.category,false);return;}
  setCategory(definition.category);
  setPanel('architect');
  applyTool(tool);
  setPanel(null,true);
}
function beginTreePlacement(pileId:number):void {
  if(!snapshot||!snapshot.piles.some(p=>p.id===pileId&&p.owner.type==='ground'&&isMinifiedTree(p)))return;
  setPanel('architect');applyTool('replant-tree');replantPileId=pileId;renderer?.setTreePlacement(pileId);setPanel(null,true);
}
function selectPawn(id: number) {
  selectPawns({ids:[id],additive:false,toggle:false},true);
}
function clearNativeEnvironmentStats(reset=false):void{
  if(nativeEnvironmentKey||reset){nativeEnvironmentKey='';nativeUi?.setEnvironmentStats(null);renderer?.setEnvironmentStats(null);}
  if(reset)nativeEnvironmentReader.clear();
}
/** No map/beauty reader is called when the two display settings are off.
 * Read a changed cell immediately; on a moving simulation coalesce updates
 * to the latest accepted publication at the same cadence as the hover HUD. */
function updateNativeEnvironmentStats(force=false):void{
  const world=snapshot,cell=hoveredCell;
  if(!nativeEnvironmentModes.room&&!nativeEnvironmentModes.beauty||nativeEnvironmentBlocked||!nativeUi||!renderer||!world||!cell||currentTool!=='select'||currentPanel!==null||frontMenu.isOpen()||replacingWorld||graphicsFault||simulationStopped||launchProgress||document.hidden){clearNativeEnvironmentStats();return;}
  const key=`${nativePublicationRevision}:${cell.x}:${cell.z}:${Number(nativeEnvironmentModes.room)}:${Number(nativeEnvironmentModes.beauty)}`,now=performance.now();
  if(key===nativeEnvironmentKey||!force&&nativeEnvironmentKey&&now-nativeEnvironmentAt<250)return;
  nativeEnvironmentKey=key;nativeEnvironmentAt=now;
  const stats=nativeEnvironmentReader.read(world,cell,nativeEnvironmentModes,nativePublicationRevision);
  nativeUi.setEnvironmentStats(stats);renderer.setEnvironmentStats(stats);
}
/** Nothing is read while the three overlays are off. The map is read again at
 * most once a second (MapTemperature.TemperatureOverlayUpdateInterval) and on
 * each new renderer. */
function updateNativeMapData(force=false):void {
  const world=snapshot,on=nativeMapData.fertility||nativeMapData.affordance||nativeMapData.temperature;
  if(!renderer||!world||!on){if(nativeMapDataOwner){nativeMapDataOwner=undefined;renderer?.setMapDataOverlay(null);}return;}
  const now=performance.now();
  if(!force&&nativeMapDataOwner===renderer&&(nativeMapDataRevision===nativePublicationRevision||now-nativeMapDataAt<1000))return;
  nativeMapDataOwner=renderer;nativeMapDataAt=now;nativeMapDataRevision=nativePublicationRevision;
  renderer.setMapDataOverlay(mapDataOverlayPixels657(world,nativeMapData));
}
function updateMapHover(force=false):void {
  if(nativeUi){
    const cell=hoveredCell;
    updateNativeEnvironmentStats(force);
    // Core GlobalControls.TemperatureString follows the mouse cell, tabs open or not.
    if(snapshot&&nativeHud){const now=performance.now();if(force||now-lastHoverTemperatureAt>=250){lastHoverTemperatureAt=now;nativeHud.setHoverTemperature(hoverTemperatureText(snapshot,cell));}}
    if(currentTool!=='select'||!snapshot||!cell||currentPanel!==null||frontMenu.isOpen()||replacingWorld){nativeUi.setWorldReadout(null);return;}
    if(altInspectorHeld){updateMapCellDetails(force);return;}
    const now=performance.now();if(!force&&now-lastHoverReadAt<250)return;lastHoverReadAt=now;
    nativeUi.setWorldReadout(mapHoverLines(snapshot,cell,mapHoverLight.lightAt(snapshot,cell,now)));return;
  }
  const readout=el('map-hover-readout'),cell=hoveredCell??hoverReadoutLayout?.retainedCell;
  if(currentTool!=='select'||!snapshot||!cell||currentPanel!==null||frontMenu.isOpen()||replacingWorld||document.querySelector('dialog[open]')){
    const changed=!readout.hidden||lastHoverCopy!=='';
    readout.hidden=true;if(lastHoverCopy)readout.replaceChildren();lastHoverCopy='';
    if(changed)hoverReadoutLayout?.changed();
    updateMapCellDetails(true);return;
  }
  const now=performance.now();
  if(!force&&now-lastHoverReadAt<250)return;
  lastHoverReadAt=now;
  const lines=mapHoverLines(snapshot,cell,mapHoverLight.lightAt(snapshot,cell,now));
  const copy=lines.join('\n'),changed=copy!==lastHoverCopy||readout.hidden!==!lines.length;
  if(copy!==lastHoverCopy){readout.replaceChildren(...lines.map(line=>{const span=document.createElement('span');span.textContent=line;return span;}));lastHoverCopy=copy;}
  readout.hidden=!lines.length;
  if(changed)hoverReadoutLayout?.changed();
  updateMapCellDetails(force);
}
function positionMapCellDetails():void {
  if(nativeUi)return;
  const panel=el('map-cell-details');if(panel.hidden)return;
  const bounds=shell.getBoundingClientRect();
  const x=mapPointerX-bounds.left,y=mapPointerY-bounds.top;
  panel.style.left=`${Math.max(8,Math.min(bounds.width-panel.offsetWidth-8,x+26))}px`;
  panel.style.top=`${Math.max(8,Math.min(bounds.height-panel.offsetHeight-8,y+26))}px`;
}
function updateMapCellDetails(force=false):void {
  if(nativeUi){
    if(!altInspectorHeld){updateMapHover(force);return;}
    if(currentTool!=='select'||!snapshot||!hoveredCell||frontMenu.isOpen()||replacingWorld)return;
    const now=performance.now();if(!force&&now-lastAltReadAt<160)return;lastAltReadAt=now;
    const details=mapCellDetails(snapshot,hoveredCell,mapHoverLight.lightAt(snapshot,hoveredCell,now));
    nativeUi.setWorldReadout(details?[details.heading,...details.things,...details.rows.map(row=>`${row.label} : ${row.value}`)]:null);return;
  }
  const panel=el('map-cell-details');
  if(currentTool!=='select'||!altInspectorHeld||!snapshot||!hoveredCell||frontMenu.isOpen()||replacingWorld
    ||document.elementFromPoint(mapPointerX,mapPointerY)!==document.querySelector('#viewport canvas')){
    panel.hidden=true;lastAltCopy='';return;
  }
  const now=performance.now();if(!force&&now-lastAltReadAt<160)return;
  lastAltReadAt=now;
  const details=mapCellDetails(snapshot,hoveredCell,mapHoverLight.lightAt(snapshot,hoveredCell,now));
  if(!details){panel.hidden=true;lastAltCopy='';return;}
  const copy=JSON.stringify(details);
  if(copy!==lastAltCopy){
    const heading=document.createElement('div');heading.className='map-cell-detail-heading';heading.textContent=details.heading;
    const things=details.things.map(value=>{const node=document.createElement('div');node.className='map-cell-detail-thing';node.textContent=value;return node;});
    const rows=details.rows.map(({label,value})=>{const node=document.createElement('div');node.className='map-cell-detail-row';const name=document.createElement('span');name.textContent=label;const datum=document.createElement('strong');datum.textContent=value;node.append(name,datum);return node;});
    panel.replaceChildren(heading,...things,...rows);lastAltCopy=copy;
  }
  panel.hidden=false;positionMapCellDetails();
}
function selectPawns(gesture:SelectionGesture,focus=false,focusId?:number) {
  if(!snapshot||replacingWorld||frontMenu.isOpen())return;
  nativeHudHiddenInspectorKey=undefined;
  shootingControls.cancel();
  selection.apply(gesture,new Set([...snapshot.pawns.filter(p=>knownPosition256(snapshot!,p)).map(p=>p.id),...(snapshot.wildlife?.animals??[]).filter(a=>knownPosition256(snapshot!,a)).map(a=>a.id),...(snapshot.mechanoids??[]).filter(m=>knownPosition256(snapshot!,m)).map(m=>m.id)]));
  selectedPawn=selection.single;selectedCell=undefined;
  selectedObject=undefined;selectedObjects=[];renderer?.setSelectedObject(undefined);
  renderer?.setSelectedPawns(selection.ids);if(selection.ids.size)audio.playInterface('ui.select');
  if(!nativeMapSearch?.isOpen)setPanel(null);
  if(focus){const target=focusId??selectedPawn;if(target!==undefined&&selection.ids.has(target))renderer?.focusPawn(target);}
  if(!nativeUi)rebuildInspector(); renderState();
}
let mortarTarget404:number|undefined;
/** Pods waiting for their landing cell; `from`: the map they leave, when another one is shown. */
let podTarget658:{podIds:number[];tile:number;partial:boolean;from?:number}|undefined;
function endPodTarget658(cell?:Cell):void {
  const pending=podTarget658;podTarget658=undefined;if(!pending)return;
  void attempt(async()=>{
    if(pending.from!==undefined)await sendCampaignCommand({type:'map-view',mapId:pending.from});
    if(cell)await client.command({type:'pod-launch409',podIds:pending.podIds,arrival:{kind:'land',tile:pending.tile,cell},...pending.partial?{partial658:true as const}:{}});
    renderState();
  });
}
/** Command_VerbTarget.groupedVerbs: the other selected guns take the same target. */
let mortarTargetGroup660:readonly number[]=[];
let utilityTarget416:{pawnId:number;itemId:number;target?:'corpse'|'cell'}|undefined;
function pickUtilityTarget416(targetId:number|undefined):void {
  const pending=utilityTarget416;utilityTarget416=undefined;
  if(pending&&targetId!==undefined){
    const {pawnId,itemId}=pending;
    if(pending.target==='cell'){
      const point=snapshot?.pawns.find(p=>p.id===targetId)??snapshot?.wildlife?.animals.find(a=>a.id===targetId)??snapshot?.mechanoids?.find(m=>m.id===targetId);
      if(point)void attempt(()=>client.command({type:'utility-use',pawnId,itemId,targetCell:{x:point.x,z:point.z}}));
    }else void attempt(()=>client.command({type:'utility-use',pawnId,itemId,targetId}));
  }
  renderState();
}
function pickCell(x: number, z: number, preferred?: MapObjectSelection, shift=false) {
  if (!snapshot || replacingWorld || frontMenu.isOpen()) return;
  if(utilityTarget416){
    if(utilityTarget416.target==='cell'){
      const {pawnId,itemId}=utilityTarget416;
      utilityTarget416=undefined;
      void attempt(()=>client.command({type:'utility-use',pawnId,itemId,targetCell:{x,z}}));
      renderState();
    }else if(utilityTarget416.target==='corpse'){
      const body=snapshot.piles.find(p=>(p.corpse||p.humanCorpse)&&p.owner.type==='ground'&&p.owner.x===x&&p.owner.z===z&&(preferred?.kind!=='pile'||p.id===preferred.id));
      pickUtilityTarget416(body?.id);
    }else pickUtilityTarget416([...snapshot.pawns,...snapshot.wildlife?.animals??[],...snapshot.mechanoids??[]].find(p=>p.x===x&&p.z===z)?.id);
    return;
  }
  if(applyArmedDevAction(x,z))return;
  if(podTarget658){if(knownPosition256(snapshot,{x,z}))endPodTarget658({x,z});else audio.playInterface('ui.reject');return;}
  if(mortarTarget404!==undefined){const ids=[mortarTarget404,...mortarTargetGroup660],kinds=new Map(snapshot.structures.map(s=>[s.id,s.kind]));mortarTarget404=undefined;
    const fire=(structureId:number):Command=>({type:kinds.get(structureId)==='rocket-swarm-turret'?'rocket-swarm-fire':'mortar-fire',structureId,target:{x,z}});
    if(knownPosition256(snapshot,{x,z}))void attempt(()=>client.command(ids.length===1?fire(ids[0]!):{type:'gizmo-group-660',commands:ids.map(fire)}));
    renderState();return;
  }
  if(shootingControls.active){
    if(!knownPosition256(snapshot,{x,z})){shootingControls.cancel();renderState();return;}
    const target=shootingControls.mode==='melee'?snapshot.structures.find(s=>isBarrier(s)&&(preferred?.kind==='structure'?s.id===preferred.id:s.x===x&&s.z===z)):undefined;
    const pawnIds=selectedAttackPawns(snapshot,'melee').map(p=>p.id);
    const world=snapshot;
    shootingControls.cancel();
    if(target&&pawnIds.length)void attempt(async()=>{
      for(const command of personalOrderCommands378(world,{type:'melee',pawnIds,targetId:target.id,structure:true},shift))await client.command(command);
      renderState();
    });else renderState();return;
  }
  if (currentTool !== 'select') {
    const tool = currentTool;
    if((tool==='allowed-expand'||tool==='allowed-shrink')&&allowedAreaEditId!==undefined){paintAllowedArea(allowedAreaEditId,tool==='allowed-expand',{x,z},{x,z});return;}
    if(tool==='plan'||tool==='remove-plan'){designatePlans369(tool,{x,z},{x,z});return;}
    void attempt(() => {
      if(tool==='allow'||tool==='forbid'||tool==='strip'||isThingAreaAction(tool))return client.command({type:'area',action:tool,from:{x,z},to:{x,z}});
      if(isBuildableFloor(tool))return client.command({type:'area',action:'lay-floor',floor:tool,from:{x,z},to:{x,z}});
      if(tool==='build-bridge'||tool==='remove-bridge')return client.command({type:'area',action:tool,from:{x,z},to:{x,z}});
      if(tool==='smooth-floor'||tool==='smooth-wall'||tool==='smooth-surface')return client.command({type:'area',action:tool,from:{x,z},to:{x,z}});
      if(tool==='remove-floor')return client.command({type:'area',action:'remove-floor',from:{x,z},to:{x,z}});
      if(tool==='replant-tree'){if(replantPileId===undefined)throw new Error('Sélectionnez un arbre à replanter.');return client.command({type:'replant-tree',pileId:replantPileId,x,z}).then(()=>{applyTool('select');setPanel(null);});}
      if(tool==='install'){if(installationId===undefined)throw new Error('Sélectionnez un meuble à installer.');return client.command({type:'install',structureId:installationId,x,z,orientation:['animal-sleeping-box','animal-bed','sun-lamp','flood-light','standing-lamp','table-large','small-sculpture','large-sculpture','grand-sculpture'].includes(furnitureObject(snapshot!,installationId)?.kind??'')?0:placementOrientation}).then(()=>{applyTool('select');setPanel(null);});}
      if (tool==='snow-clear'||tool==='remove-snow-clear'||tool==='home'||tool==='remove-home'||isRoofArea(tool) || tool === 'haul-chunks' || tool === 'growing' || tool === 'remove-growing') return client.command({type:'area',action:tool,from:{x,z},to:{x,z},...(zoneEditTarget===undefined?{}:{targetZoneId:zoneEditTarget})});
      if (tool==='stockpile'||tool==='dumping-stockpile'||tool==='remove-stockpile')return client.command({type:'area',action:mapTool(tool) as 'stockpile'|'remove-stockpile',from:{x,z},to:{x,z},...(zoneEditTarget===undefined?{}:{targetZoneId:zoneEditTarget}),...(tool!=='remove-stockpile'?readStorageSettings():{})});
      const objects = tool==='deconstruct'||tool==='uninstall' ? snapshot?.structures.filter(s=>footprintCells(s).some(c=>c.x===x&&c.z===z))??[] : [];
      const target = objects.find(s=>!isConduitKind(s.kind))??objects[0];
      const material=isShipComputerSensorsKind298(tool)?'steel':nativeUi?selectedConstructionMaterial(tool):constructionUI.material(tool);
      const world=snapshot;
      return client.command(tool === 'cancel' ? { type: 'cancel', x, z } : { type: 'designate', kind: tool as JobKind, ...(target?{targetId:target.id}:{}), orientation: tool==='animal-sleeping-box'||tool==='animal-bed'||isShipComputerSensorsKind298(tool)||tool==='geothermal-generator'||tool==='mini-turret'||tool==='foam-turret'||tool==='autocannon-turret'||tool==='mortar'||tool==='sandbags'||tool==='barricade'||tool==='solar-generator'||tool==='power-conduit'||tool==='waterproof-conduit'||tool==='hidden-conduit'||tool==='power-switch'||tool==='wood-generator'||tool==='chemfuel-generator'||tool==='sun-lamp'||tool==='flood-light'||tool==='standing-lamp'||tool==='table-large'||tool==='door'||tool==='autodoor'||tool==='passive-cooler'||!rotatableTools.has(tool)?0:placementOrientation, x, z, ...(material ? {material} : {}) }).then(()=>{const slow=world&&tool in STRUCTURE_DEFINITIONS?workPlacementWarning(world,tool as import('./sim/types').StructureKind,{x,z}):undefined;if(slow)notify(slow);});
    });
    return;
  }
  // A click on a model drawn over another cell selects that thing first.
  const cell={x,z},object=clickedMapObject(snapshot,cell,selectedCell?.x===x&&selectedCell.z===z?selectedObject:undefined,preferred);
  if(!object){clearSelection();return;}
  selection.clear();renderer?.setSelectedPawns(selection.ids);
  selectedPawn = undefined; selectedCell = cell;selectedObject=object;selectedObjects=[object];renderer?.setSelectedObject(object);
  if(!nativeMapSearch?.isOpen)setPanel(null); if(!nativeUi)rebuildInspector(); renderState();
}
function paintAllowedArea(id:number,enabled:boolean,from:Cell,to:Cell,cells?:readonly number[]):void {
  if(!snapshot||replacingWorld||frontMenu.isOpen())return;
  void attempt(async()=>{await client.command({type:'allowed-area-paint',areaId:id,enabled,from,to,...cells?{cells}:{}});renderState();});
}
/** Schema 369: Planifier adds to the plan it holds (or to the one plan of its
 * colour met), then holds the plan the Worker reports, as Core selects it; a
 * click on a plan of its colour only picks that plan. */
function designatePlans369(action:'plan'|'remove-plan',from:Cell,to:Cell,cells?:readonly number[]):void {
  if(!snapshot||replacingWorld||frontMenu.isOpen())return;
  void attempt(async()=>{
    let response:string|undefined;
    try{response=await client.command({type:'area',action,from,to,...cells?{cells}:{},...action==='plan'?{planColor369:nativePlanColor369,...(planTarget369===undefined?{}:{targetPlanId369:planTarget369})}:{}});}
    catch(error){if(error instanceof Error&&error.message==='Aucune case compatible dans ce rectangle.')return;throw error;}
    const result=JSON.parse(response!) as {affected:number;skipped:number;planId369?:number};
    if(action==='plan'&&result.planId369!==undefined)planTarget369=result.planId369;
    const held=result.planId369===undefined||!snapshot?undefined:planById369(snapshot,result.planId369);
    if(result.affected===0){if(held)notify(`${planLabel369(held)} choisi : les prochains tracés de cette couleur l’agrandissent.`);return;}
    notify(`${result.affected} case(s) ${action==='plan'?'planifiée(s)':'retirée(s) des plans'}.`);
  });
}
function designateArea(action: AreaAction, from: Cell, to: Cell, cells?:readonly number[]) {
  if (!snapshot || replacingWorld || frontMenu.isOpen()) return;
  if(isPaintTool438(action)){void attempt(()=>client.command({type:'area',action,from,to,...cells?{cells}:{},...action.startsWith('paint-')?{paintColor438:nativePaintColor438}:{}}));return;}
  if(action==='plan'||action==='remove-plan'){designatePlans369(action,from,to,cells);return;}
  void attempt(async () => {
    let response:string|undefined;
    try {response = await client.command(action==='allow'||action==='forbid'||action==='strip'||isThingAreaAction(action)?{type:'area',action,from,to}:{ type: 'area', action, from, to, ...cells?{cells}:{}, ...(action==='lay-floor'&&isBuildableFloor(currentTool)?{floor:currentTool}:{}), ...(action === 'stockpile' ? readStorageSettings() : {}),...(zoneEditTarget===undefined?{}:{targetZoneId:zoneEditTarget}) });}
    catch(error) {
      // Core Designator.Finalize: Designate_Failed when nothing was designated.
      if(error instanceof Error && error.message==='Aucune case compatible dans ce rectangle.'){audio.playInterface('ui.reject');return;}
      throw error;
    }
    const result = JSON.parse(response!) as { affected: number; skipped: number };
    if(result.affected===0)return;
    const label = action==='hunt'?'animal ou animaux à chasser':action==='tame'?'cible(s) à apprivoiser':action==='slaughter'?'animal ou animaux à abattre':action==='claim'?'bâtiment(s) revendiqué(s)':action==='strip'?'cible(s) désignée(s) pour être dépouillée(s)':action==='allow'?'objet(s) autorisé(s)':action==='forbid'?'objet(s) interdit(s)':action==='snow-clear'||action==='remove-snow-clear'?'case(s) de déneigement modifiée(s)':action==='build-bridge'||action==='remove-bridge'?'ordre(s) de pont créé(s)':action==='smooth-floor'||action==='smooth-wall'||action==='smooth-surface'?'ordre(s) de lissage créé(s)':action==='lay-floor'||action==='remove-floor'?'ordre(s) de sol créé(s)':action==='home'||action==='remove-home'?'case(s) de foyer modifiée(s)':isRoofArea(action) ? 'case(s) de zone de toiture modifiée(s)' : action === 'growing' ? 'case(s) de culture créée(s)' : action === 'remove-growing' ? 'case(s) de culture retirée(s)' : action === 'cancel' ? 'ordre(s) annulé(s)' : action === 'remove-stockpile' ? 'case(s) de réserve retirée(s)' : action === 'stockpile' ? 'case(s) de réserve créée(s)' : 'ordre(s) de collecte créé(s)';
    notify(`${result.affected} ${label}${result.skipped&&action!=='strip'&&!isThingAreaAction(action) ? ` · ${result.skipped} case(s) ignorée(s)` : ''}.`,false,cellNotificationTarget('designation',from));
  });
}
function clearSelection() {
  shootingControls.cancel();
  resetNativeInspectorSession();
  nativeHudHiddenInspectorKey=undefined;
  selection.clear();renderer?.setSelectedPawns(selection.ids);orderMenu.close();
  selectedPawn = undefined; selectedCell = undefined;selectedObject=undefined;selectedObjects=[];renderer?.setSelectedObject(undefined);
  if(!nativeUi)rebuildInspector();renderState();
}
function selectObjects(objects:MapObjectSelection[],additive=false):void {
  if(!snapshot||replacingWorld||frontMenu.isOpen())return;
  if(shootingControls.active){shootingControls.cancel();renderState();return;}
  nativeHudHiddenInspectorKey=undefined;
  selectedObjects=mergeMapObjectGroups(snapshot,selectedObjects,objects,additive);
  selectedObject=selectedObjects[0];selectedCell=selectedObject?mapObjectGroupCells(snapshot,[selectedObject])[0]?.[0]:undefined;
  selection.clear();selectedPawn=undefined;renderer?.setSelectedPawns(selection.ids);renderer?.setSelectedObjects(selectedObjects);
  if(selectedObjects.length)audio.playInterface('ui.select');
  if(!nativeMapSearch?.isOpen)setPanel(null);if(!nativeUi)rebuildInspector();renderState();
}
/** Core Escape, one level per press: the top window (WindowStack.Notify_PressedCancel;
 * the Architect or a tool palette closes and its armed designator stays), then
 * the armed designator (DesignatorManager: Deselect and EndDrag), then the
 * attack targeter, the follow camera, then the selection (Selector.SelectorOnGUI), and with
 * nothing left the Menu (UIRoot_Play.OpenMainMenuShortcut). The inspect pane
 * is not such a window: Core's MainTabWindow_Inspect.closeOnCancel is false.
 * False lets the page close itself (other windows, the Menu, front pages). */
function escapeOneLevel(page:NativePage|null):boolean {
  if(frontMenu.isOpen()||!snapshot||replacingWorld)return false;
  if(page&&page.layout!=='inspector'){
    if(page.layout==='palette'&&nativeToolPalette){nativeToolPalette=undefined;nativeWindows.current=undefined;refreshNativeUi();return true;}
    if(page.layout==='architect'&&currentPanel==='architect'&&currentTool!=='select'){setPanel(null,true);return true;}
    return false;
  }
  if(utilityTarget416){utilityTarget416=undefined;audio.playInterface('ui.cancel-mode');renderState();return true;}
  if(podTarget658){endPodTarget658();audio.playInterface('ui.cancel-mode');return true;}
  if(mortarTarget404!==undefined){mortarTarget404=undefined;audio.playInterface('ui.cancel-mode');renderState();return true;}
  if(shootingControls.active){shootingControls.cancel();audio.playInterface('ui.cancel-mode');renderState();return true;}
  if(devArmed){devArmed=undefined;devPanelHost.rebuild();return true;}
  if(renderer?.cancelSelection())return true;
  if(currentTool!=='select'){renderer?.cancelDesignation();applyTool('select');audio.playInterface('ui.cancel-mode');return true;}
  if(renderer?.cancelDesignation())return true;
  if(renderer?.stopFollowingPawn()){renderState();return true;}
  if(selection.ids.size||selectedObjects.length||selectedCell!==undefined){if(page?.onClose)page.onClose();else clearSelection();return true;}
  void attempt(()=>switchPanel('menu'));return true;
}
/** Core ScreenshotModeHandler (F11): the interface is hidden, the map stays playable. */
let screenshotMode=false;
function toggleScreenshotMode():void {
  screenshotMode=!screenshotMode;nativeUi?.setInterfaceHidden(screenshotMode);renderer?.refreshScreenEdgeScroll();
  if(!nativeUi)document.body.classList.toggle('screenshot-mode',screenshotMode);
}
/** Core ScreenshotTaker (F10): the next rendered image of the map canvas is saved. */
let pendingCanvasCapture:{begin:()=>BlobCallback}|undefined;
let canvasCaptureInProgress=false;
async function takeCanvasCapture():Promise<void> {
  if(!renderer||canvasCaptureInProgress)return;
  canvasCaptureInProgress=true;
  const blob=await new Promise<Blob|null>(resolve=>{
    const timer=setTimeout(()=>{pendingCanvasCapture=undefined;resolve(null);},2000);
    pendingCanvasCapture={begin:()=>{
      pendingCanvasCapture=undefined;
      return blob=>{clearTimeout(timer);resolve(blob);};
    }};
  }).finally(()=>{canvasCaptureInProgress=false;});
  if(!blob)throw Error('La capture d’écran a échoué.');
  const at=new Date(),pad=(value:number)=>String(value).padStart(2,'0');
  const name=`Elsewhere ${at.getFullYear()}-${pad(at.getMonth()+1)}-${pad(at.getDate())} ${pad(at.getHours())}-${pad(at.getMinutes())}-${pad(at.getSeconds())}.png`;
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
  if(!screenshotMode)notify(`Capture d’écran enregistrée : ${name}`);
}
/** A keyboard gesture submits the same exact selected-target commands offered
 * by the inspector; it never arms an area tool or retargets a later map. */
function activateMapGizmoShortcut(key:string):boolean {
  if(!snapshot||!selectedObjects.length||currentPanel!==null||currentTool!=='select'||mapGizmoShortcutBusy||nativeUi&&!nativeUi.allowsMapGizmoShortcuts())return false;
  const action=mapSelectionShortcut(snapshot,selectedObjects,key);if(!action?.commands.length)return false;
  const generation=session.generation,epoch=campaignPresentationEpoch;mapGizmoShortcutBusy=true;
  void attempt(async()=>{try{if(session.generation!==generation||campaignPresentationEpoch!==epoch||!snapshot||replacingWorld||simulationStopped||graphicsFault)throw Error('La colonie ou la carte a changé.');await client.command(action.commands.length===1?action.commands[0]!:{type:'gizmo-group-660',commands:action.commands});renderState();}finally{mapGizmoShortcutBusy=false;}});
  return true;
}
function objectGroupControls():void {
  if(!snapshot||!selectedObject)return;
  el('object-group-title').textContent=`${selectedObjects.length} objets sélectionnés`;
  const host=el('object-group-actions'),selectionKey=selectedObjects.map(o=>`${o.kind}:${o.id}`).join('|');
  const previous=objectGroupReads.get(host);
  if(previous?.world===snapshot&&previous.selection===selectionKey)return;
  const actions=mapObjectGroupActions(snapshot,selectedObjects);
  objectGroupReads.set(host,{world:snapshot,selection:selectionKey});
  const key=actions.map(a=>`${a.id}:${a.label}`).join('|');if(host.dataset.actions===key)return;
  host.dataset.actions=key;host.replaceChildren(...actions.map(action=>{
    const button=document.createElement('button');button.type='button';button.className='secondary-action';button.textContent=action.label;
    button.dataset.objectGroupAction=action.id;
    button.onclick=()=>void attempt(async()=>{
      if(!snapshot)return;
      const commands=mapObjectGroupActions(snapshot,selectedObjects).find(a=>a.id===action.id)?.commands??[];
      if(commands.length)await client.command(commands.length===1?commands[0]!:{type:'gizmo-group-660',commands});
      rebuildInspector();renderState();
    });return button;
  }));
}
/** Core Designator_ZoneAddStockpile_Dumping: the same zone, another preset. */
function mapTool(tool:Tool):Exclude<Tool,'dumping-stockpile'> {return tool==='dumping-stockpile'?'stockpile':tool;}
function readStorageSettings(){return currentTool==='dumping-stockpile'?{...storagePreset('dumping'),dumping:true as const}:nativeUi?nativeCreationStorage:creationStorageControls.read();}
function editZone(kind:'stockpile'|'growing',id:number,shrink=false):void {
  setTool(kind==='stockpile'?(shrink?'remove-stockpile':'stockpile'):(shrink?'remove-growing':'growing'));
  zoneEditTarget=id;renderer?.setZoneTarget(id);
}
function zoneActions(kind:'stockpile'|'growing',id:number):HTMLElement {
  const actions=document.createElement('div');actions.className='zone-actions';
  for(const [label,shrink] of [['Agrandir la zone',false],['Réduire la zone',true]] as const){
    const button=document.createElement('button');button.type='button';button.textContent=label;button.dataset.zoneAction=shrink?'shrink':'expand';
    button.onclick=()=>editZone(kind,id,shrink);actions.append(button);
  }
  const remove=document.createElement('button');remove.type='button';remove.textContent='Supprimer la zone';remove.dataset.zoneAction='delete';
  remove.onclick=()=>void attempt(async()=>{await client.command({type:'delete-zone',kind,zoneId:id});clearSelection();});actions.append(remove);
  return actions;
}

function rotatePlacement(direction = 1) {
  if(isShipComputerSensorsKind298(currentTool))return;
  if(currentTool==='install'&&snapshot&&installationId!==undefined&&furnitureObject(snapshot,installationId)?.kind==='firefoam-popper')return;
  placementOrientation = ((placementOrientation + direction + 4) % 4) as Orientation;
  renderer?.setPlacementRotation(placementOrientation);
  el('placement-orientation').textContent = `${placementOrientation * 90}°`;
}
function rebuildInspector() {
  if(nativeUi){refreshNativeUi();return;}
  dismissTooltip();
  selectedLinkedStorage?.dispose();selectedLinkedStorage=undefined;
  selectedStorageControls?.dispose();selectedStorageControls=undefined;selectedStoragePending=0;
  const panel = el('inspector');
  panel.hidden = currentPanel !== null || (!selection.ids.size && !selectedCell);
  panel.classList.remove('colonist-inspector-host','animal-inspector-host','mechanoid-inspector-host','cell-inspector-host','stockpile-inspector-host');
  delete panel.dataset.colonistInspectorPawn;
  delete panel.dataset.colonistInspectorTab;
  delete panel.dataset.mechanoidId;
  if(selectedObjects.length>1){
    panel.innerHTML='<div class="panel-heading"><h2 id="object-group-title"></h2><button id="inspect-close" aria-label="Fermer l’inspection">×</button></div><div id="object-group-actions" class="zone-actions"></div><p class="muted">Double clic : objets du même type visibles à l’écran. Sélection limitée à 200 objets.</p>';
    objectGroupControls();
  } else if(selection.ids.size>1) {
    panel.innerHTML='<div class="panel-heading"><h2 id="group-title"></h2><button id="inspect-close" aria-label="Fermer l’inspection">×</button></div><div id="group-members"></div><p class="muted">Choisissez un individu pour consulter son dossier.</p>';
    for(const id of selection.ids) {
      const button=document.createElement('button');button.dataset.groupPawn=String(id);button.onclick=()=>selectPawn(id);el('group-members').append(button);
    }
  } else if(selectedPawn!==undefined&&snapshot?.wildlife?.animals.some(a=>a.id===selectedPawn)) {
    createAnimalInspector(panel,{animalAreas:animalAreaActions287,onRescue:(pawnId,animalId,shift)=>void attempt(async()=>{if(!snapshot)return;await client.command(personalOrderCommands378(snapshot,{type:'order-animal-rescue',pawnId,animalId},shift)[0]!);renderState();}),onSlaughter:designateAnimalSlaughter,onTraining:designateAnimalTraining,onTame:(animalId,enabled)=>void attempt(async()=>{await client.command({type:'tame',animalId,enabled});renderState();}),onCarePolicy:(animalId,care)=>void attempt(async()=>{await client.command({type:'animal-care-policy',animalId,care});renderState();}),onHunt:(animalId,enabled)=>void attempt(async()=>{await client.command({type:'hunt',animalId,enabled});renderState();}),onClose:clearSelection});
  } else if(selectedPawn!==undefined&&snapshot?.mechanoids?.some(m=>m.id===selectedPawn)) {
    const current=()=>{const actor=snapshot?.mechanoids?.find(m=>m.id===selectedPawn);return snapshot&&actor?{world:snapshot,actor}:undefined;};
    createMechanoidInspector(panel,current,clearSelection);
  } else if (selectedPawn !== undefined && snapshot?.pawns.some(p=>p.id===selectedPawn)) {
    const inspected=snapshot.pawns.find(p=>p.id===selectedPawn)!;
    const managed=isColonist(inspected)&&!inspected.prisoner;
    const current=()=>{const pawn=snapshot?.pawns.find(p=>p.id===selectedPawn);return snapshot&&pawn?{world:snapshot,pawn}:undefined;};
    const send=(command:Command)=>void attempt(()=>client.command(command));
    panel.innerHTML = `<div class="panel-heading"><h2 id="selected-name"></h2><button id="selected-information" aria-label="Informations sur le personnage">i</button><button id="inspect-close" aria-label="Fermer l’inspection">×</button></div><p id="selected-action"></p>${pawnNeedsMarkup()}${managed?'<button class="secondary-action" id="manage-work">Gérer le travail</button>':''}`;
    el('selected-information').onclick=()=>{const state=current();if(!state)return;
      const pawn=state.pawn;
      openObjectInformation({title:pawn.name,description:actionLabel(pawn,carriedPatientsOf(state.world)),rows:[
        {category:'Passé',label:'Profil',value:backgroundSummary(pawn),description:'Enfance et activité adulte enregistrées. Bio présente leurs récits et effets initiaux.'},
        ...backgroundRestrictionRows(pawn).map(row=>({category:'Incapacités',label:row.label,value:'Indisponible',description:row.reason})),
        ...healthCapacityRows(pawn).map(row=>({...row,category:'Capacités',description:'Capacité actuelle du personnage. Les détails anatomiques et facteurs actifs se consultent dans Santé.'})),
        ...BACKGROUND_SKILL_IDS.flatMap(skill=>{const value=pawn.skills[skill];if(!value)return [];
          const refusal=backgroundSkillRefusal(pawn,skill);
          return [{category:'Compétences',label:BACKGROUND_SKILL_LABELS[skill],value:refusal?`Indisponible (niveau enregistré ${value.level} / 20)`:`${value.level} / 20`,description:refusal??'Niveau actuel. Bio expose l’expérience et les effets sur les travaux.'}];}),
      ]});};
    setTooltip(el('selected-information'),{title:'Informations',body:'Afficher les statistiques disponibles du personnage.'});
    createMoodInspection(panel);
    createSocialInspection(panel,renderState);
    createSkillsInspection(panel);
    createEquipmentInspection(panel,current,send);
    createHealthInspection(panel,()=>current()?.pawn,send,managed,healthSurgeryActionsAvailable280(inspected,snapshot.schemaVersion)?{version:()=>current()?.world.schemaVersion,request:(pawnId,part)=>send({type:'surgery-request',pawnId,part}),cancel:pawnId=>send({type:'surgery-cancel',pawnId}),install:(pawnId,part,implant)=>send({type:'surgery-install',pawnId,part,implant}),remove:(pawnId,part)=>send({type:'surgery-remove-prosthetic',pawnId,part}),removePart:(pawnId,part)=>send({type:'surgery-remove-part',pawnId,part}),exciseCarcinoma:(pawnId,part,conditionId)=>send({type:'surgery-excise-carcinoma',pawnId,part,conditionId}),common:(pawnId,operation)=>send({type:'surgery-common',pawnId,part:'torso',operation})}:undefined);
    if(inspected.prisoner)createPrisonerInspection(panel,current,send);
    if(managed){
      el('manage-work').onclick = () => setPanel('work');
      const orders=document.createElement('p');orders.id='selected-orders';panel.append(orders);
      const cancel=document.createElement('button');cancel.id='clear-orders';cancel.textContent='Annuler les ordres directs';
      cancel.onclick=()=>{if(selectedPawn!==undefined)send({type:'clear-orders',pawnId:selectedPawn});};panel.append(cancel);
      setTooltip(el('manage-work'),{title:'Travail',body:'Ouvrir les priorités de travail de la colonie.'});
      setTooltip(cancel,{title:'Annuler les ordres',body:'Interrompre les ordres directs de ce colon et lui rendre son autonomie.'});
    }
  } else if (selectedCell) {
    panel.classList.add('cell-inspector-host');
    panel.innerHTML = `<div class="cell-summary"><div class="cell-card"><div class="panel-heading cell-heading"><span class="cell-illustration ui-icon" aria-hidden="true"></span><h2 id="cell-title"></h2><button id="inspect-close" aria-label="Fermer l’inspection">×</button></div><div id="cell-description"></div><p id="cell-materials"></p><p id="cell-job"></p></div><div class="cell-actions" role="group" aria-label="Commandes de l’objet"><button id="weapon-permission" class="secondary-action" hidden></button><button id="cell-material-permission" type="button" class="secondary-action" hidden></button><button id="cell-chop" class="secondary-action" hidden>Couper du bois</button><button id="cell-harvest" class="secondary-action" hidden>Récolter</button><button id="cell-cut" class="secondary-action" hidden>Couper</button><button id="cell-extract" class="secondary-action" hidden>Déraciner</button><button id="cell-replant" class="secondary-action" hidden>Replanter</button><button id="cell-deconstruct" class="secondary-action" hidden>Déconstruire</button><button id="cell-cancel" class="secondary-action" hidden>Annuler cet ordre</button></div></div><div id="cell-storage" hidden><div id="selected-stockpile-items"></div></div>`;
    for(const [id,label] of [['mine','Miner'],['haul-chunks','Transporter']] as const){
      const button=document.createElement('button');button.id=`cell-${id}`;button.className='secondary-action';button.hidden=true;button.textContent=label;panel.querySelector('.cell-actions')!.append(button);
    }
    const storageCell = selectedObject?.kind==='stockpile'?snapshot?.stockpiles.find(item => item.id===selectedObject!.id):undefined;
    const shelf = selectedObject?.kind==='structure'?snapshot?.structures.find(item=>item.id===selectedObject!.id&&isShelfKind(item.kind)):undefined;
    const blueprintStorage=snapshot&&selectedObject?.kind==='job'?blueprintStorageSettings380(snapshot,selectedObject.id):undefined;
    const storage = storageCell??shelf?.shelf?.settings??blueprintStorage;
    if(storage){
      panel.classList.add('stockpile-inspector-host');
      const stockpileId=storageCell?.id,structureId=shelf?.id,jobId=blueprintStorage?selectedObject!.id:undefined,storageEpoch=campaignPresentationEpoch,
        storageMap=campaignUIFacts(snapshot!)?.activeMapId??0;let pending=0,needsRollback=false;
      const storageCurrent=()=>!!snapshot&&client.hasActiveMap&&storageEpoch===campaignPresentationEpoch
        &&(campaignUIFacts(snapshot)?.activeMapId??0)===storageMap&&!replacingWorld&&!session.busy&&!simulationStopped
        &&selectedObject?.kind===(jobId!==undefined?'job':structureId!==undefined?'structure':'stockpile')
        &&selectedObject.id===(jobId??structureId??stockpileId);
      const sendSettings=(settings:StorageControlSettings)=>{
        if(!storageCurrent()||selectedLinkedStorage?.pending)return;
        pending++;selectedStoragePending=pending;
        void attempt(async()=>{
          try{await client.command(jobId!==undefined?{type:'blueprint-storage-policy',jobId,settings}:structureId!==undefined?{type:'shelf-policy',structureId,settings}:{type:'stockpile-policy',stockpileId:stockpileId!,settings});}
          catch(error){needsRollback=true;throw error;}
          finally{pending--;if(selectedStorageControls===controls){selectedStoragePending=pending;const current=jobId!==undefined&&snapshot?blueprintStorageSettings380(snapshot,jobId):structureId!==undefined?snapshot?.structures.find(s=>s.id===structureId)?.shelf?.settings:snapshot?.stockpiles.find(cell=>cell.id===stockpileId);if(!pending&&current){controls.show(current,needsRollback);needsRollback=false;}renderState();}}
        });
      };
      const controls=mountStorageControls(el('selected-stockpile-items'),storage,sendSettings,shelf||blueprintStorage?storageFurnitureControlOptions(shelf?.kind??snapshot?.jobs.find(j=>selectedObject?.kind==='job'&&j.id===selectedObject.id)?.kind):undefined);selectedStorageControls=controls;
      if(shelf)controls.element.dataset.shelfControls=String(shelf.id);
      if(shelf&&isSchema286OrLater(snapshot?.schemaVersion)){
        const linked=createLinkedStorageControls286({
          current:()=>storageCurrent()&&snapshot?{world:snapshot,mapId:storageMap,epoch:storageEpoch,structureId:shelf.id,blocked:selectedStoragePending>0}:undefined,
          onPendingChange:pending=>{
            if(selectedStorageControls!==controls)return;controls.element.inert=pending;
            const paste=panel.querySelector<HTMLButtonElement>('[data-zone-action="paste"]');if(paste)paste.disabled=!storageClipboard||pending;
          },
          send:async(command,context)=>{
            if(!storageCurrent()||context.mapId!==storageMap||context.epoch!==storageEpoch||context.structureId!==shelf.id||selectedStoragePending)
              throw Error('La carte ou l’inspection du stockage a changé.');
            const result=await client.command(command);renderState();return result;
          },
        });
        selectedLinkedStorage=linked;panel.querySelector('#cell-storage')?.prepend(linked.element);linked.update();
      }
      const commands=storageCell?zoneActions('stockpile',stockpileZoneId(storageCell)):document.createElement('div');
      if(shelf||blueprintStorage)commands.className='zone-actions';
      const copy=document.createElement('button');copy.type='button';copy.textContent='Copier les réglages';copy.dataset.zoneAction='copy';
      copy.onclick=()=>{storageClipboard=structuredClone(controls.read());rebuildInspector();renderState();};commands.append(copy);
      const paste=document.createElement('button');paste.type='button';paste.textContent='Coller les réglages';paste.dataset.zoneAction='paste';paste.disabled=!storageClipboard;
      if(shelf&&snapshot)setTooltip(paste,{body:linkedStoragePasteScope286(snapshot,shelf.id)});
      paste.onclick=()=>{if(storageClipboard&&storageCurrent()&&!selectedLinkedStorage?.pending){const settings=structuredClone(storageClipboard);controls.show(settings);sendSettings(settings);}};commands.append(paste);
      panel.querySelector('.cell-card')?.append(commands);
    }
    el('cell-deconstruct').onclick=()=>{if(selectedCell)void attempt(()=>client.command({type:'designate',kind:'deconstruct',...selectedCell!}));};
    el('cell-cancel').onclick=()=>{if(selectedCell)void attempt(()=>client.command({type:'cancel',...selectedCell!}));};
    if(selectedObject?.kind==='structure'){
      const console=snapshot?.structures.find(s=>s.id===selectedObject!.id&&s.kind==='comms-console');
      if(console){const button=document.createElement('button');button.dataset.orbitalOpen=String(console.id);button.textContent='Appeler un vaisseau';button.onclick=()=>orbitalUI.open(console.id);panel.querySelector('.cell-actions')?.append(button);}
      doorControls(panel,()=>snapshot,()=>selectedCell,c=>void attempt(()=>client.command(c)));
      penControls(panel,()=>snapshot,()=>selectedCell,c=>void attempt(()=>client.command(c)));
      gatherSpotControls(panel,(structureId,enabled)=>attempt(async()=>{await client.command({type:'gather-spot',structureId,enabled});renderState();}));
      bedControls(panel,()=>snapshot,()=>selectedCell,c=>void attempt(()=>client.command(c)));
      const popper=snapshot?.structures.find(s=>s.id===selectedObject!.id&&s.kind==='firefoam-popper');
      if(popper&&[290,291,292,293,294,295,296].includes(Number(snapshot?.schemaVersion)))panel.append(firefoamControls290(snapshot!,popper,command=>client.command(command).then(()=>renderState())));
      const trap=snapshot?.structures.find(s=>s.id===selectedObject!.id&&(s.kind==='spike-trap'||(s.kind==='ied-high-explosive'||s.kind==='ied-incendiary')&&!!snapshot?.research?.ieds?.completedAt));
      if(trap)panel.append(spikeTrapControls(trap,command=>void attempt(async()=>{await client.command(command);rebuildInspector();renderState();})));
    }
    if(selectedObject?.kind==='structure'||selectedObject?.kind==='packed'){
      furnitureControls(panel,()=>snapshot,()=>selectedCell,()=>selectedObject?.id,c=>void attempt(()=>client.command(c)),id=>{const object=furnitureObject(snapshot!,id);if(!object)return;setPanel('architect');applyTool('install');installationId=id;placementOrientation=object.orientation;renderer?.setPlacementRotation(placementOrientation);renderer?.setFurniturePlacement(object);if(object.kind==='firefoam-popper'){el('placement-controls').hidden=true;el('tool-instruction').textContent='Choisissez le nouvel emplacement du diffuseur. Échap ou clic droit : annuler.';}setPanel(null,true);});
      panel.querySelector('.cell-actions')?.append(...panel.querySelectorAll('#cell-uninstall, #cell-install'));
    }
    const fire=selectedObject?.kind==='structure'?snapshot?.structures.find(s=>s.id===selectedObject!.id&&(stationRecipe(s)!==null||s.kind==='wall-torch'||s.kind==='torch-lamp'||s.kind==='passive-cooler'||s.kind==='wood-generator'||s.kind==='chemfuel-generator')):undefined;
    if(fire) {
      const send=(command:Command)=>command.type==='bill-worker-policy'||command.type==='bill-pause-policy'||command.type==='bill-pause-resume'?client.command(command).then(()=>{renderState();}):void attempt(async()=>{await client.command(command);rebuildInspector();renderState();});
      if(fire.fuel)panel.append(fireControls(fire,send));if(stationRecipe(fire))panel.append(billControls(fire,send,billId=>client.billWorkerOptions(fire.id,billId),snapshot?.schemaVersion));
    }
    const zone = selectedObject?.kind==='growing'?snapshot?.growingZones.find(z=>z.id===selectedObject!.id):selectedObject?.kind==='structure'?snapshot?.growingZones.find(z=>z.basinId===selectedObject!.id):undefined;
    if(zone){panel.append(growingControls(zone,command=>void attempt(async()=>{await client.command(command);renderState();}),snapshot));if(zone.basinId===undefined)panel.querySelector('.cell-card')?.append(zoneActions('growing',zone.id));}
  } else panel.replaceChildren();
  if(selectedCell&&selectedObject){
    const heading=panel.querySelector('.cell-heading');
    if(heading){const info=document.createElement('button');info.id='cell-information';info.textContent='i';info.setAttribute('aria-label','Informations sur l’objet');
      info.onclick=()=>{if(!snapshot||!selectedObject)return;const pile=selectedObject.kind==='pile'?snapshot.piles.find(p=>p.id===selectedObject!.id):undefined;
        if(pile){openObjectInformation(itemInformation(pile,snapshot));return;}
        const rows=[...panel.querySelectorAll<HTMLElement>('.cell-facts>p')].map(line=>({category:'Propriétés',label:line.querySelector('span')?.textContent?.replace(/\s*:\s*$/,'')??'État',value:line.querySelector('strong')?.textContent??line.textContent??'',description:line.textContent??''}));
        const health=panel.querySelector('.cell-health-caption strong');if(health)rows.unshift({category:'Propriétés',label:'Points de vie',value:health.textContent??'',description:'État réel de cet objet.'});
        openObjectInformation({title:panel.querySelector('#cell-title')?.textContent??'Objet',description:panel.querySelector('#cell-description')?.textContent??'',rows});};
      setTooltip(info,{title:'Informations',body:'Afficher les propriétés de cet objet et rechercher une statistique.'});heading.querySelector('#inspect-close')?.before(info);}
  }
  if(selection.ids.size&&snapshot?.pawns.some(p=>selection.ids.has(p.id)&&isColonist(p))){createDraftControls(panel,()=>snapshot?.pawns.filter(p=>selection.ids.has(p.id)&&isColonist(p)&&!p.prisoner)??[],c=>void attempt(async()=>{await client.command(c);renderState();}));shootingControls.create(panel,()=>snapshot?.pawns.filter(p=>selection.ids.has(p.id)&&isColonist(p)&&!p.prisoner)??[],()=>renderState());}
  const inspected = snapshot?.pawns.find(p => p.id === selectedPawn);
  if (inspected && selection.ids.size <= 1) {
    colonistInspector = colonistInspectorState(colonistInspector, inspected.id, !!inspected.prisoner);
    mountColonistInspector(panel, { ...colonistInspector, prisoner: !!inspected.prisoner, onTabChange: tab => {
      colonistInspector = { pawnId: inspected.id, activeTab: tab }; renderState();
    } });
  }
  const close = document.getElementById('inspect-close');
  if (close) close.onclick = clearSelection;
}
function carriedPatientsOf(world: World): ReadonlySet<number> {
  const patients = new Set<number>();
  for (const pawn of world.pawns) if (pawn.rescue?.phase === 'carry') patients.add(pawn.rescue.patientId);
  return patients;
}
function actionLabel(pawn: Pawn, carriedPatients: ReadonlySet<number>) {
  const couple=snapshot&&coupleActivity285(snapshot,pawn);if(couple)return couple.label;
  if((pawn.health?.foodPoisoning?.vomit||pawn.health?.alcohol?.vomit)&&pawn.state!=='dead')return 'Vomit';
  if(pawn.cleaning)return pawn.cleaning.phase==='clean'?'Nettoie':'Rejoint des traces à nettoyer';
  if(pawn.burial)return pawn.burial.phase==='bury'?'Inhume une dépouille':pawn.burial.phase==='carry'?'Transporte une dépouille vers une tombe':'Va chercher une dépouille';
  if(pawn.burning)return pawn.burning.phase==='panic'?'En feu · panique':'Éteint les flammes sur lui';
  if(pawn.firefighting)return pawn.firefighting.phase==='approach'?'Rejoint un incendie':'Éteint un incendie';
  if(prisonBreakActive(pawn))return pawn.melee?.strike?'Révolte · récupération après attaque':pawn.melee?'Révolte · force le passage':'Révolte · cherche à s’échapper';
  if(pawn.bombRefuge||pawn.prisoner)return queryPawnStatus(snapshot!,pawn,confirmedFoodReadability()).reason;
  if(pawn.mental?.crisis)return queryPawnStatus(snapshot!,pawn,confirmedFoodReadability()).reason;
  if(pawn.flee)return pawn.path.length||pawn.moveCooldown>0?'Fuit une menace':'Reste à couvert après la fuite';
  if(pawn.stun)return 'Étourdi';
  if(pawn.melee)return pawn.melee.strike?'Mêlée · récupération':pawn.path.length?'Mêlée · approche':'Mêlée · au contact';
  if(pawn.faction==='outlaws'&&pawn.tactics&&activeThreat(pawn)&&pawn.state==='moving')return 'Hors-la-loi · rejoint sa position de combat';
  if(pawn.faction==='outlaws'&&activeThreat(pawn))return pawn.shooting?.stance?.phase==='aim'?'Hors-la-loi · vise':pawn.shooting?'Hors-la-loi · récupération après tir':'Hors-la-loi · surveille les alentours';
  if(pawn.shipCasketTask277){const task=pawn.shipCasketTask277;return task.phase==='closing'?`Prépare le cryptosommeil spatial · ${Math.floor(task.progressCore/500*100)} %`:task.phase==='carry'?'Porte un patient vers le caisson spatial':task.action==='carry'?'Va chercher le patient pour le caisson spatial':'Rejoint le caisson spatial pour y entrer';}
  // Schema 649: the colonist manning a mortar, drafted or not.
  {const mortar=snapshot?.structures.find(s=>s.mortar404?.man649?.pawnId===pawn.id);if(mortar)return mortarManLabel649(mortar);}
  if(pawn.draft)return draftLabel(pawn);
  if(pawn.shooting)return pawn.shooting.stance?.phase==='cooldown'?'Récupération après tir':pawn.shooting.stance?.phase==='aim'?'Riposte · vise':'Riposte · rejoint sa position';
  if(pawn.equipmentTask)return ({equip:'Va équiper son arme',drop:'Dépose son arme',wear:pawn.state==='working'?'Enfile un vêtement':'Va chercher un vêtement',remove:'Retire un vêtement','use-neurotrainer':pawn.state==='working'?'Utilise un neurotrainer':'Rejoint un neurotrainer','use-pulser':pawn.state==='working'?'Active un pulsateur psychique':'Rejoint le pulsateur psychique','use-artifact411':pawn.state==='working'?'Utilise un artefact':'Rejoint un artefact',dress:pawn.equipmentTask.phase==='pickup'?'Va chercher un vêtement':pawn.equipmentTask.phase==='carry'?'Apporte un vêtement':'Habille quelqu’un',administer640:pawn.equipmentTask.phase==='pickup'?'Va chercher une drogue':pawn.equipmentTask.phase==='carry'?'Apporte une drogue':'Fait prendre une drogue',stock657:pawn.state==='working'?'Ramasse un objet':'Va ramasser un objet'})[pawn.equipmentTask.action];
  const pasteLabel=pasteTaskLabel(snapshot!,pawn);if(pasteLabel)return pasteLabel;
  if(pawn.ward||pawn.prisoner||pawn.feed||pawn.tend||pawn.surgery||pawn.state==='resting'||pawn.rescue||carriedPatients.has(pawn.id))return queryPawnStatus(snapshot!,pawn,confirmedFoodReadability()).reason;
  if(pawn.state==='downed'&&pawn.crawl649)return crawlLabel649(pawn);
  if(pawn.state==='downed'||pawn.state==='dead')return stateLabels[pawn.state];
  if(pawn.interruptedCargo)return pawn.state==='sleeping'?'Se repose · cargaison à déposer':'Cargaison à déposer · sol proche encombré';
  if(pawn.animalHandling)return ({tame:'Apprivoisement',maintain:'Entretien de la familiarité',train:'Dressage animal','gather-training-food':'Prépare la nourriture de dressage',lead:pawn.animalHandling.hitch643?'Mène un animal au poste d’attache':'Conduit un animal vers son enclos',unrope643:'Détache un animal',milk:'Trait un dromadaire',shear:'Tond un mufalo',slaughter:'Abattage domestique',release:pawn.animalHandling.phase==='carry'?'Porte un animal hors de la colonie':'Relâche un animal dans la nature'})[pawn.animalHandling.kind];
  if(pawn.animalRescue?.transportPod421)return pawn.animalRescue.phase==='carry'?'Porte un animal vers la capsule':'Rejoint un animal à embarquer';
  if(pawn.animalRescue)return pawn.animalRescue.phase==='carry'?'Porte un animal vers un couchage':'Secourt un animal';
  if(pawn.animalCare)return 'Soins vétérinaires';
  if(pawn.animalFeed)return 'Alimentation assistée animale';
  if(pawn.cooking)return queryPawnStatus(snapshot!,pawn,confirmedFoodReadability()).reason;
  if(pawn.need?.kind==='eat'&&pawn.need.drugReason337)return pawn.need.phase==='ingest'?'Prend une dose de pénoxycyline':'Va prendre une dose de pénoxycyline';
  if(pawn.need?.kind==='eat'&&pawn.need.alcoholReason)return pawn.need.alcoholReason==='inventory'?'Prend des bières pour son inventaire':pawn.need.phase==='ingest'?'Boit une bière':'Rejoint une bière';
  if(pawn.brewing)return pawn.path.length||pawn.moveCooldown>0?'Rejoint le fût de fermentation':'Extrait la bière du fût';
  if (pawn.need) return queryPawnStatus(snapshot!,pawn,confirmedFoodReadability()).reason;
  if(isSchema300OrLater(Number(snapshot?.schemaVersion))&&idleWanderTask300(pawn))return queryPawnStatus(snapshot!,pawn,confirmedFoodReadability()).reason;
  if(pawn.recreation.task)return queryPawnStatus(snapshot!,pawn,confirmedFoodReadability()).reason;
  const comms298=(pawn as import('./sim/faction-comms-state-298').FactionCommsPawn298).factionComms298;if(comms298)return comms298.phase==='ready'?'Communication de faction · au contact de la console':'Communication de faction · rejoint la console';
  if(pawn.orbitalTrade)return pawn.orbitalTrade.phase==='ready'?'Commerce orbital · au contact de la console':'Commerce orbital · rejoint la console';
  if(pawn.assist482!==undefined){
    const group=snapshot?.assistColony482?.groups.find(owner=>owner.id===pawn.assist482);
    if(group)return {hunt:'Renfort allié · cherche les menaces',travel:'Renfort allié · rejoint la bordure',defend:'Renfort allié · défend le point de repli',exit:'Renfort allié · quitte la carte',dig:'Renfort allié · dégage une sortie',panic:'Renfort allié · fuit en panique'}[group.phase];
  }
  if(pawn.visitor)return pawn.visitor.phase==='leaving'?'Visiteur · quitte la carte':pawn.visitor.phase==='arriving'?'Visiteur · rejoint la colonie':pawn.visitor.role==='trader'?'Marchand · séjourne dans la colonie':'Visiteur · séjourne dans la colonie';
  if(pawn.haul?.destination.type==='fuel'||pawn.haul?.destination.type==='turret')return queryPawnStatus(snapshot!,pawn,confirmedFoodReadability()).reason;
  if (pawn.haul) {
    const destination = pawn.haul.destination.type === 'job' ? 'chantier' : pawn.haul.destination.type === 'aside' ? 'bord du champ' : pawn.haul.destination.type==='hopper'?'trémie':pawn.haul.destination.type==='fermenting-barrel'?'fût de fermentation':'réserve';
    const carried = snapshot?.piles.find(pile => pile.id === pawn.haul!.carryPileId);
    return pawn.haul.phase === 'pickup' ? `Prélèvement · ${pawn.haul.quantity} unités pour ${destination}`
      : `Livraison · ${carried?.quantity ?? pawn.haul.quantity} ${carried ? ITEM_DEFINITIONS[carried.item].label : 'unités'} → ${destination}`;
  }
  const specificActivity = snapshot && specificWorkActivity(snapshot, pawn);
  if (specificActivity) return specificActivity;
  const job = snapshot?.jobs.find(item => item.id === pawn.jobId);
  if (!job) return stateLabels[pawn.state];
  // The panel reads the same measured counter as the bar above the work
  // (Saf, 12 December 2026): construction, chopping, mining, sowing…
  const progress = pawn.state === 'working' && snapshot ? actionProgress(snapshot, pawn) : undefined;
  const percentage = progress && (progress.kind === 'job' || progress.kind === 'clearing') ? ` (${Math.min(99, Math.floor(100 * progress.fraction))} %)` : '';
  return `${stateLabels[pawn.state]} · ${jobLabels[job.kind].toLocaleLowerCase('fr')}${percentage}`;
}
function rebuildPawns(world: World) {
  colonistButtons.clear();
  el('colonists').replaceChildren(...world.pawns.filter(isColonist).map((pawn, index) => {
    const button = document.createElement('button');
    button.className = 'colonist'; button.dataset.pawn = String(pawn.id);
    button.innerHTML = `<span class="portrait portrait-generated"><span class="portrait-head"></span><span class="portrait-body"></span><span class="portrait-vest"></span><span class="pawn-symbol"></span></span><strong></strong><span class="pawn-mood"><i></i></span>`;
    button.onclick = event => selectPawns({ids:[pawn.id],additive:event.shiftKey,toggle:event.shiftKey},!event.shiftKey);
    colonistButtons.set(pawn.id, button);
    return button;
  }));
  el('work-rows').replaceChildren(...world.pawns.filter(p=>isColonist(p)&&!p.prisoner).map(pawn => {
    const row = document.createElement('tr'); row.dataset.worker = String(pawn.id);
    const name = document.createElement('th'); name.scope = 'row'; name.textContent = pawn.name; row.append(name);
    for (const {id: work, label} of workColumns) {
      const cell = document.createElement('td'), select = document.createElement('select');
      select.dataset.work = work; select.dataset.owner = String(pawn.id);
      select.setAttribute('aria-label', `Priorité ${label} ${pawn.name}`);
      for (let value = 0; value <= 4; value++) { const option = document.createElement('option'); option.value = String(value); option.textContent = String(value); select.append(option); }
      select.onchange = () => { void attempt(async () => { try { await client.command({ type: 'priority', pawnId: pawn.id, work, value: Number(select.value) }); } finally { renderState(); } }); };
      cell.append(select); row.append(cell);
    }
    const activity = document.createElement('td'); activity.className = 'work-activity'; row.append(activity); return row;
  }));
}
function updateWorkPanel(world: World, carriedPatients: ReadonlySet<number>): void {
  for (const pawn of world.pawns.filter(isColonist)) {
    const row = document.querySelector<HTMLElement>(`[data-worker="${pawn.id}"]`);
    if (!row) continue;
    updateWorkSkills(row,pawn);
    row.querySelector('.work-activity')!.textContent = actionLabel(pawn, carriedPatients);
    for (const select of row.querySelectorAll<HTMLSelectElement>('select')) {
      const work=select.dataset.work as WorkType;select.value=String(storedPriority(pawn,work));
      updateBackgroundWorkControl(select,pawn,work);
    }
  }
}
function designateAnimalSlaughter(animalId:number,enabled:boolean):void {
  void attempt(async()=>{await client.command({type:'slaughter',animalId,enabled});renderState();});
}
function designateAnimalTraining(animalId:number,skill:'obedience'|'haul',wanted:boolean):void {
  void attempt(async()=>{await client.command({type:'animal-training',animalId,skill,wanted});renderState();});
}
async function updateAutoSlaughterPolicy(config:AutoSlaughterConfig):Promise<void> {
  await client.command({type:'auto-slaughter-policy',config});renderState();
}

function handleCommercialArrival(world:World):void {
  if(world.commercialTrip?.phase!=='at-post')return;
  const trip=world.commercialTrip,key=[world.seed,trip.pawn.id,trip.departedAt,trip.arrivedAt].join(':');
  if(key===lastCommercialArrivalKey)return;
  lastCommercialArrivalKey=key;
  worldTab='individual';if(nativeUi)setNativeWorldTab('individual');
  if(currentSpeed!==0)void client.setSpeed(0);
  if(currentPanel!=='menu')setPanel('world');
}
function renderState() {
  if(nativeUi){
    if(snapshot)handleCommercialArrival(snapshot);
    if(snapshot&&explorationEnabled256(snapshot)){
      const visible=new Set([...snapshot.pawns,...(snapshot.wildlife?.animals??[]),...(snapshot.mechanoids??[])].filter(actor=>knownPosition256(snapshot!,actor)).map(actor=>actor.id));
      const kept=new Set([...selection.ids].filter(id=>visible.has(id)));
      if(kept.size!==selection.ids.size){selection.ids=kept;selectedPawn=selection.single;cancelNativeOrderPage();renderer?.setSelectedPawns(kept);}
    }
    refreshNativeUi();return;
  }
  caravanEncounterDialog261.update(snapshot??campaignOnly);
  if (!snapshot) {if(campaignOnly)renderCampaignOnly();return;}
  shell.classList.remove('campaign-only');
  const world = snapshot,food=confirmedFoodReadability()!;
  if(explorationEnabled256(world)){
    const visibleActors=new Set([...world.pawns,...(world.wildlife?.animals??[]),...(world.mechanoids??[])].filter(a=>knownPosition256(world,a)).map(a=>a.id));
    const keptActors=new Set([...selection.ids].filter(id=>visibleActors.has(id)));
    if(keptActors.size!==selection.ids.size){selection.ids=keptActors;selectedPawn=selection.single;renderer?.setSelectedPawns(selection.ids);rebuildInspector();}
    const keptObjects=selectedObjects.filter(o=>mapObjectExists(world,o));
    if(keptObjects.length!==selectedObjects.length){selectedObjects=keptObjects;selectedObject=selectedObjects[0];renderer?.setSelectedObjects(selectedObjects);rebuildInspector();}
  }
  syncArchitectAvailability();
  const colonists = world.pawns.filter(isColonist);
  const living = colonists.filter(pawn => pawn.state !== 'dead');
  const colonistIds = new Set(colonists.map(pawn => pawn.id));
  const selectedColonists = colonists.filter(pawn => selection.ids.has(pawn.id) && !pawn.prisoner);
  const carriedPatients = carriedPatientsOf(world);
  if(currentPanel==='animals')updateAnimalsPanel(el('animals-content'),world,id=>selectPawn(id),designateAnimalSlaughter,updateAutoSlaughterPolicy,designateAnimalTraining,animalAreaActions287);
  if(currentPanel==='wildlife')renderWildlife(world);
  if(currentPanel==='research')updateResearchPanel(el('research-content'),world,c=>void attempt(()=>client.command(c)),researchPanelActions);
  mapJumpTo.update(readJumpToEntries(world));
  if(currentPanel==='world')refreshWorldPanels(world);
  handleCommercialArrival(world);
  if(currentPanel==='schedule')scheduleUI.update(world);
  if(currentPanel==='assign'){foodPolicyUI.update(world,food);apparelPolicyUI.update(world);drugPolicyUI.update(world);} allowedAreaUI?.update(world);
  const totals = {blocks:0,medicine:0,silver:0,component:0,cloth:0,steel:0,chemfuel:0,gold:0,uranium:0,plasteel:0,'advanced-component':0,carried:0,delivered:0};
  const stockCounts = new Map<World['piles'][number]['item'],number>();
  for (const pile of world.piles) {
    if(!knownPile256(world,pile))continue;
    const owner = pile.owner;
    if (owner.type === 'job') totals.delivered += pile.quantity;
    const colony = owner.type === 'ground' || ('pawnId' in owner && colonistIds.has(owner.pawnId));
    if (!colony) continue;
    stockCounts.set(pile.item,(stockCounts.get(pile.item)??0)+pile.quantity);
    if (pile.kind === 'blocks') totals.blocks += pile.quantity;
    if (pile.kind === 'medicine') totals.medicine += pile.quantity;
    if (pile.item === 'silver') totals.silver += pile.quantity;
    if (pile.item === 'component') totals.component += pile.quantity;
    if (pile.item === 'cloth') totals.cloth += pile.quantity;
    if (pile.item === 'steel') totals.steel += pile.quantity;
    if (pile.item === 'chemfuel' || pile.item === 'gold' || pile.item === 'uranium' || pile.item === 'plasteel' || pile.item === 'advanced-component') totals[pile.item] += pile.quantity;
    if (owner.type === 'pawn') totals.carried += pile.quantity;
  }
  el('blocks').textContent=String(totals.blocks);
  el('medicine').textContent=String(totals.medicine);
  el('silver').textContent=String(totals.silver);
  el('component').textContent=String(totals.component);
  el('cloth').textContent=String(totals.cloth);el('cloth-stock').hidden=totals.cloth===0;
  el('steel').textContent=String(totals.steel);
  for(const item of ['chemfuel','gold','uranium','plasteel','advanced-component'] as const){el(item).textContent=String(totals[item]);el(`${item}-stock`).hidden=totals[item]===0;}
  el('wood').textContent = String(explorationEnabled256(world)?stockCounts.get('wood')??0:world.stock.wood); const nutrition = explorationEnabled256(world)?knownNutrition256(world):availableNutrition(world);el('food').textContent = nutrition.toFixed(1);
  const physicalFoodLabel=el('food').previousElementSibling;if(physicalFoodLabel)physicalFoodLabel.textContent='Stock physique';
  setTooltip(el('food').parentElement!,{title:'Stock physique de nutrition',body:'Compteur physique existant, indépendant des régimes. Il ne mesure ni fraîcheur, accès, réservation, partage ni autonomie.'});
  resourceLedger.update(stockCounts);
  const carried = totals.carried, delivered = totals.delivered;
  el('material-status').textContent = `${carried} portées · ${delivered} au chantier`;
  el('scenario-current').textContent=(world.scenario?SCENARIOS[world.scenario.id].label:'Partie historique · départ non renseigné')+(world.site?` · ${BIOME_LABELS[world.site.biome]} · ${HILLINESS_LABELS[world.site.hilliness]}`:'');
  el('biome-current').textContent=world.site?BIOME_LABELS[world.site.biome]:'Site historique';
  el('population').textContent = String(living.length); el('map-size').textContent = `${world.width} × ${world.height}`;
  siteHud.update(world,outdoorTemperature(world),weatherConditionLabel(world));
  const climateKey=world.climate?`${world.climate.adoptedAt}:${Math.floor(world.tick/TICKS_PER_DAY)}`:'historical';
  const climateRoot=el('climate-options');if(climateRoot.dataset.key!==climateKey){climateRoot.dataset.key=climateKey;climateRoot.replaceChildren(climateControls(world,c=>void attempt(()=>client.command(c))));}
  el('pause-banner').hidden = currentSpeed !== 0;
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-speed]')) {
    const active = Number(button.dataset.speed) === currentSpeed;
    button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active));
  }
  const signature = JSON.stringify(colonists.map(pawn => [pawn.id, pawn.name, !!pawn.prisoner]));
  if (signature !== pawnSignature) { pawnSignature = signature; rebuildPawns(world); }
  const equipment=equipmentProjection(world),apparel=apparelProjection(world);
  for (const pawn of colonists) {
    const button = colonistButtons.get(pawn.id)!;
    const rawLook=apparelAppearance(apparel.get(pawn.id)),look={...rawLook,color:rawLook.color??pawnBaseColor(pawn.id)};
    const url=portraitDataUrl(appearanceOf(pawn,world.seed),look,equipment.get(pawn.id)?.item,portraitExpressionOf(pawn),humanLimbVisualMask(pawn));
    const crisis=mentalCrisisView(world,pawn,s=>buildingLabels[s.kind]);
    updateColonistCard(button,{
      selected:selection.ids.has(pawn.id),drafted:!!pawn.draft,name:pawn.name,
      title:`${pawn.name} · ${actionLabel(pawn,carriedPatients)} · ${equipmentDescription(equipment.get(pawn.id),pawn)} · ${look.description}`,
      equipment:equipment.get(pawn.id)?.item??'',apparel:look.signature,portrait:url,
      bodyColor:look.color!==undefined?`#${look.color.toString(16)}`:'',vest:!!look.vest,
      symbol:pawn.state==='dead'?'†':pawn.state==='downed'?'!':crisis?crisis.symbol:pawn.state === 'sleeping' ? 'Z' : pawn.state === 'hungry' ? '!' : '',
      symbolLabel:crisis?`${crisis.label}${crisis.target?` · cible : ${crisis.target.label}`:''}`:'',
      mentalCrisis:crisis?.kind??'',symbolState:pawn.state==='dead'?'dead':pawn.state==='sleeping'?'sleep':'',mood:pawn.state==='dead'?0:pawn.mood,
    });
  }
  if (currentPanel === 'work') updateWorkPanel(world,carriedPatients);
  updateDraftControls(el('inspector'),selectedColonists);
  shootingControls.update(el('inspector'),selectedColonists);
  if(selectedObjects.length>1){objectGroupControls();}
  else if(selection.ids.size>1) {
    el('group-title').textContent=`${selection.ids.size} individus sélectionnés`;
    for(const button of el('group-members').querySelectorAll<HTMLButtonElement>('button')) {
      const pawn=world.pawns.find(p=>p.id===Number(button.dataset.groupPawn));
      const animal=world.wildlife?.animals.find(a=>a.id===Number(button.dataset.groupPawn));
      const mech=world.mechanoids?.find(m=>m.id===Number(button.dataset.groupPawn));
      const mechView=mech?mechanoidView(world,mech):undefined;
      button.textContent=pawn?`${pawn.name} · ${actionLabel(pawn,carriedPatients)}`:animal?`${animalSpecies(animal.species).label} ${animal.id}`:mechView?`${mechView.label} · ${mechView.action}`:'Individu absent';
    }
  } else if (selectedPawn !== undefined) {
    const pawn = world.pawns.find(item => item.id === selectedPawn);
    if(pawn){const look=apparelAppearance(apparel.get(pawn.id));updatePawnAppearanceInspection(el('inspector'),world,pawn,{...look,color:look.color??pawnBaseColor(pawn.id)},equipment.get(pawn.id)?.item);}
    if (!pawn) {const actor=world.mechanoids?.find(m=>m.id===selectedPawn);if(actor)updateMechanoidInspector(el('inspector'),{world,actor});else if(!updateAnimalInspector(el('inspector'),world,selectedPawn))clearSelection();}
    else if(pawn.prisoner){
      el('selected-name').textContent=pawn.name;el('selected-action').textContent=actionLabel(pawn,carriedPatients);
      updatePrisonerInspection(el('inspector'),world,pawn);
    }
    else if(!isColonist(pawn)){el('selected-name').textContent=pawn.name;el('selected-action').textContent=actionLabel(pawn,carriedPatients);}
    else {
      el('selected-name').textContent = pawn.name; el('selected-action').textContent = actionLabel(pawn,carriedPatients);
      const queued=pawn.orders.queue.length+(pawn.orderedQueue378?.length??0)+(pawn.draft?.queue.length??0),forcedAnimal=!!(pawn.hunting?.forced378||pawn.animalHandling?.forced378);
      el('selected-orders').textContent=`${pawn.orders.active!==null||forcedAnimal?'Travail imposé · ':''}${queued} ordre(s) en file${pawn.priorityWork?` · Priorité case ${pawn.priorityWork.cell.x}, ${pawn.priorityWork.cell.z}`:''}`;
      el<HTMLButtonElement>('clear-orders').disabled=pawn.orders.active===null&&!queued&&!forcedAnimal&&!pawn.priorityWork&&!pawn.animalRescue&&!pawn.openCasket&&!pawn.shipCasketTask277;
    }
    if(pawn){
      updatePawnInspection(el('inspector'),world,pawn,c=>void attempt(()=>client.command(c)));
      updateEquipmentInspection(el('inspector'),world,pawn);updateSkillsInspection(el('inspector'),pawn,world);updateHealthInspection(el('inspector'),pawn,world);
      updateRecreationInspection(el('inspector'),pawn,world);
      roomInspection.update(el('inspector'), world, pawn);
      updateMoodInspection(el('inspector'),world,pawn);
      updateSocialInspection(el('inspector'),world,pawn);
      setTooltip(el('selected-action'),{title:'Activité',body:coupleActivity285(world,pawn)?.description??queryPawnStatus(world,pawn,food).reason});
    }
  } else if (selectedCell) {
    const { x, z } = selectedCell;
    if (x >= world.width || z >= world.height || !selectedObject || !mapObjectExists(world,selectedObject)) clearSelection();
    else {
      const geyser=selectedObject.kind==='geyser'?geyserInspection256(world,selectedObject.id):undefined;
      const resource = selectedObject.kind==='resource'?world.resources.find(item=>item.id===selectedObject!.id):undefined;
      const structure = selectedObject.kind==='structure'?world.structures.find(item=>item.id===selectedObject!.id):undefined;
      const job = selectedObject.kind==='job'?world.jobs.find(item=>item.id===selectedObject!.id):structure||selectedObject.kind==='packed'?world.jobs.find(item=>item.furniture?.structureId===selectedObject!.id):undefined;
      const storageCell = selectedObject.kind==='stockpile'?world.stockpiles.find(item=>item.id===selectedObject!.id):undefined;
      const storage = storageCell??(structure&&isShelfKind(structure.kind)?structure.shelf?.settings:undefined)??(selectedObject.kind==='job'?blueprintStorageSettings380(world,selectedObject.id):undefined);
      const pile = selectedObject.kind==='pile'?world.piles.find(item=>item.id===selectedObject!.id):undefined;
      const piles = pile?[pile]:[];
      const packed=selectedObject.kind==='packed'?world.packed.find(p=>p.building.id===selectedObject!.id&&p.owner.type==='ground'):undefined;
      if(structure||packed)updateFurnitureControls(el('inspector'),world,selectedCell,selectedObject.id);
      updateGatherSpotControls(el('inspector'),structure);
      updateFirefoamControls290(el('inspector'),world,structure);
      updateAnimalSpotControls(el('inspector'),world,structure,c=>void attempt(async()=>{await client.command(c);renderState();}));
      if(structure){updateDoorControls(el('inspector'),world,selectedCell);updatePenControls(el('inspector'),world,selectedCell);roomInspection.update(el('inspector'), world, selectedCell);}
      updateShelfInspection(el('inspector'),world,structure,id=>selectObjects([{kind:'pile',id}]));
      updateCryptosleepInspection271(el('inspector'),world,structure);
      updateShipCasketInspection277(el('inspector'),world,structure,c=>void attempt(()=>client.command(c)));
      updateShipReactorInspection275(el('inspector'),world,structure,c=>void attempt(()=>client.command(c)));
      updateShipAssemblyInspection276(el('inspector'),world,structure);
      const zone=selectedObject.kind==='growing'?world.growingZones.find(z=>z.id===selectedObject!.id):undefined;
      el('cell-title').textContent = geyser?geyser.title:packed ? `Meuble emballé · ${constructionThingLabel(buildingLabels[packed.building.kind],packed.building)}` : pile ? ITEM_DEFINITIONS[pile.item].label : structure ? constructionThingLabel(buildingLabels[structure.kind],structure) : resource ? (floraDefinition(resource)?.label??resourceLabels[resource.kind]) : job ? `${constructionThingLabel(jobLabels[job.kind],job)}${job.construction==='blueprint'?' (plan)':job.construction==='frame'?' (construction)':''}` : zone ? 'Zone de culture' : storage ? `Zone de stockage ${stockpileZoneId(storageCell!)}` : 'Massif rocheux';
      let cellDescription = geyser?geyser.description:resource ? (isPlant(resource)||resource.kind==='tree') ? plantInspection(world,resource) : `Quantité : ${resource.amount}` : pile ? `Quantité : ${pile.quantity}${pile.kind==='food'?` · ${foodFreshnessLabel(pile,world.tick)}`:pile.kind==='corpse'?` · ${{fresh:'Fraîche',rotting:'Pourrie (impropre à la boucherie)',desiccated:'Desséchée'}[corpseStage(pile,world.tick)]}`:''}` : structure ? `${structureFootprintLabel(structure)} cases` : job ? queryJobStatus(world,job).reason??'' : zone ? `Culture : ${growingPlantLabel291(zone.plant)} · ${zone.cells.length} cases${growingTemperatureInspection(world,selectedCell,zone.plant)}` : storage ? `Taille : ${stockpileZoneCells(world,storageCell!.id).length} cases` : '';
      if(pile&&isMinifiedTree(pile)){cellDescription=minifiedTreeDescription(pile,world.tick);if(pile.plantPack.pendingExpiry)el('cell-title').textContent='Arbre mort · restes en attente';}
      let cellHealth:CellHealth|undefined;
      const deterioration=pile?deteriorationInspection(world,pile):undefined;
      if(deterioration){cellDescription+=' · '+deterioration.summary;cellHealth=deterioration.health;}
      if(pile&&isMinifiedTree(pile))cellHealth={current:100-(pile.damage??0),maximum:100,label:'Emballage'};
      const inspectedBuilding=packed?.building??structure;
      if(inspectedBuilding&&inspectedBuilding.kind!=='sleeping-spot'&&inspectedBuilding.kind!=='double-sleeping-spot'){
        const maximum=structureMaxHp(inspectedBuilding),current=maximum-(inspectedBuilding.damage??0);
        if(maximum>0)cellHealth={current,maximum,label:'Résistance',valueText:`${current}/${maximum} PV`};
      }
      if(resource&&(isPlant(resource)||resource.kind==='tree')){
        const maximum=resourceMaxHp(resource);
        cellHealth={current:maximum-(resource.damage??0),maximum,label:'État'};
        cellDescription=cellDescription.replace(/ · État \d+\/\d+/, '');
      }
      if(inspectedBuilding?.kind==='firefoam-popper')cellDescription+=' · Diffuseur à usage unique · Détection accessible < 3 cases · Mousse à 9,9 cases · Reconstruction : 75 acier + 1 composant';
      if(inspectedBuilding?.kind==='ied-high-explosive'||inspectedBuilding?.kind==='ied-incendiary')cellDescription+=` · ${inspectedBuilding.kind==='ied-incendiary'?'Flammes':'Bombe'} sur 3,9 cases · Risque allié : 0,5 % par entrée · Explose aussi sous une balle${inspectedBuilding.iedWick357?' · Mèche allumée':''} · Reconstruction : 2 obus`;
      if(inspectedBuilding?.kind==='spike-trap')cellDescription+=` · Usage unique · Risque allié : 0,5 % par entrée · Aucun effet sur les visiteurs neutres · Reconstruction : ${constructionCostText(inspectedBuilding)}`;
      if(structure){const road=localRoadPropDescription256(structure);if(road)cellDescription+=' · '+road;}
      if(structure){const monument=ancientMonumentDescription256(structure);if(monument)cellDescription+=' · '+monument;}
      if(structure?.kind==='sandbags'||structure?.kind==='barricade')cellDescription+=' · Couvert 55 % (selon la direction du tir) · Traversée ralentie, sans arrêt sur cette case';
      if(structure&&isBarrier(structure)){
        const current=barrierHp(structure),maximum=barrierMaxHp(structure);
        cellHealth={current,maximum,label:'Résistance',valueText:`${current}/${maximum} PV`};
        cellDescription+=` · ${world.home?.includes(z*world.width+x)?'Zone de foyer':'Hors zone de foyer (réparation désactivée)'}`;
      }
      const building = packed?.building ?? structure;
      if (building && building.kind!=='ship-cryptosleep-casket' && !isShipPartKind276(building.kind) && building.kind !== 'sleeping-spot' && building.kind !== 'double-sleeping-spot' && building.kind !== 'animal-sleeping-spot' && building.kind !== 'grave' && building.kind !== 'butcher-spot' && building.kind !== 'crafting-spot' && building.kind !== 'campfire' && building.kind !== 'passive-cooler') el('cell-title').textContent += ` · ${ITEM_DEFINITIONS[building.material ?? 'wood'].label}${building.material === undefined ? ' (ancien)' : ''}`;
      const rock = selectedObject.kind==='rock'||resource?.kind==='rock'?rockInspection(world.tiles[z * world.width + x]!, resource, world.schemaVersion):null;
      if (rock) {
        el('cell-title').textContent = rock.title; cellDescription = rock.description;
        if(selectedObject.kind==='rock'){
          const tile=world.tiles[z*world.width+x]!,maximum=rockMaxHP(tile);
          cellHealth={current:maximum-(tile.miningDamage??0),maximum,label:'Résistance'};
          cellDescription=cellDescription.replace(/^(?:Roche : )?\d+ \/ \d+ PV\. ?/, '');
        }
      }
      const weapon=piles.find(p=>p.kind==='weapon'||p.kind==='apparel'),egg=pile&&eggSpeciesForItem256(pile.item)?pile:undefined,permission=el<HTMLButtonElement>('weapon-permission');permission.hidden=!weapon&&!egg;
      if(egg){const forbidden=!!egg.eggForbidden;permission.textContent=forbidden?'Permettre cet œuf':'Interdire cet œuf';permission.onclick=()=>void attempt(()=>client.command({type:'egg-forbid',pileId:egg.id,forbidden:!forbidden}));}
      else if(weapon){const forbidden=!!(weapon.weapon??weapon.apparel)?.forbidden;permission.textContent=forbidden?'Autoriser cet objet':'Interdire cet objet';permission.onclick=()=>void attempt(()=>client.command({type:weapon.kind==='apparel'?'apparel-permission':'weapon-permission',itemId:weapon.id,allowed:forbidden}));}
      const plantOrder=(kind:'chop'|'harvest'|'cut')=>{if(resource)void attempt(()=>client.command({type:'designate',kind,x:resource.x,z:resource.z}));};
      const chop=el<HTMLButtonElement>('cell-chop'),harvest=el<HTMLButtonElement>('cell-harvest'),cut=el<HTMLButtonElement>('cell-cut');
      chop.hidden=!resource||!choppable(world,resource);harvest.hidden=!resource||!harvestable(world,resource);cut.hidden=!resource||!isPlant(resource);
      cut.textContent=resource?.blight?'Couper ce plant malade':resource?.kind==='tree'?'Couper':'Couper les plantes';
      let cutBlight=el('inspector').querySelector<HTMLButtonElement>('#cell-cut-blighted');
      if(!cutBlight){cutBlight=document.createElement('button');cutBlight.id='cell-cut-blighted';cutBlight.className='secondary-action';cutBlight.textContent='Couper tous les plants malades';cut.after(cutBlight);}
      cutBlight.hidden=!resource?.blight;
      cutBlight.onclick=()=>void attempt(()=>client.command({type:'cut-blighted-crops'}));
      chop.onclick=()=>plantOrder('chop');harvest.onclick=()=>plantOrder('harvest');cut.onclick=()=>plantOrder('cut');
      el('cell-materials').textContent = '';
      updateUnfinishedInspection(el('inspector'),world,pile?.prostheticWork273||pile?.smithingWork||pile?.unfinished||pile?.gunWork||pile?.artWork||pile?.flakWork||pile?.componentWork?pile:undefined,c=>void attempt(()=>client.command(c)));
      el('cell-job').textContent = job ? `${queryJobStatus(world, job).reason ?? 'En cours'}${constructionDeliveryLabel(world,job) ? ` · Livré : ${constructionDeliveryLabel(world,job)}` : ''}` : '';
      if(structure&&isBedKind(structure.kind))cellDescription += ` · Efficacité du repos : ${Math.round(bedRestEffectiveness(structure)*100)} % · Immunité : ${Math.round(bedImmunityFactor(structure,world)*100)} % · Soins : +${Math.round(bedTendOffset(structure,world)*100)} % · Chirurgie : ×${bedSurgeryFactor(structure,world).toLocaleString('fr-FR')} · Guérison du lit : +${bedHealPerDay(structure)} PV/jour Core`;
      if(structure)cellDescription+=vitalsMonitorInspection(world,structure);
      if(structure){const facilities=toolCabinetInspection355(world,structure);if(facilities)cellDescription+=` · ${facilities}`;}
      if(structure?.kind==='hopper')cellDescription+=nutrientPasteInspection(world,structure);
      updateCoolerControls(el('inspector'),world,structure,c=>void attempt(()=>client.command(c)));
      if(structure?.power)cellDescription+=powerInspection(world,structure,true);
      if(structure?.kind==='brewery'||structure?.kind==='fermenting-barrel')cellDescription+=` · ${brewingInspection265(world,structure)}`;
      if(structure)updatePowerControls(el('inspector'), world, selectedCell, c=>void attempt(()=>client.command(c)));
      if(structure?.kind==='butcher-table')cellDescription+=' · Boucherie : rendement du poste 100 %, compétence Cuisine';
      if(structure?.kind==='butcher-spot')cellDescription+=' · Boucherie : rendement du poste 70 %, compétence Cuisine';
      if(building?.art){
        const art=building.art,author=art.inscription391?.author??(art.authorId===undefined?undefined:world.pawns.find(p=>p.id===art.authorId)?.name)??'inconnu';
        cellDescription+=` · Qualité : ${QUALITY_LABELS[building.quality??'normal']} · Beauté une fois posée : ${structureBeauty(building).toLocaleString('fr-FR')} · Auteur : ${author}`;
        if(art.createdAt!==undefined)cellDescription+=` · Sculpté au jour ${Math.floor(art.createdAt/6000)+1}.`;
      }
      if(structure?.kind==='sleeping-spot')cellDescription+=' · Gratuit · Traversable · Couchage au sol sans bonus de chevet ou de commode · Ne remplace pas un abri.';
      if(structure?.kind==='double-sleeping-spot')cellDescription+=' · Gratuit · Traversable · Deux places civiles au sol, confort 0,4 · Ne remplace pas un abri.';
      if(structure?.kind==='animal-sleeping-box')cellDescription+=' · Taille corporelle maximale 0,55 · Repos de base 93 % · Récupération et immunité améliorées.';
      if(structure?.kind==='animal-bed')cellDescription+=' · Toute taille animale · Repos de base 100 % · Récupération et immunité améliorées.';
      if(structure?.kind==='animal-sleeping-spot')cellDescription+=' · Gratuit · Traversable · Couchage animal sans bonus de lit rembourré.';
      if(structure?.kind==='crafting-spot')cellDescription+=' · Gratuit · 60 tissus → tenue tribale · vitesse de poste 50 % · Artisanat.';
      if(structure?.kind==='stonecutter')cellDescription += ' · 1 fragment → 20 blocs · Artisanat.';
      if(structure?.kind==='horseshoes')cellDescription += ` · Dextérité · ${world.pawns.filter(p=>p.recreation.task?.buildingId===structure.id).length}/3 joueurs · places à 5 cases, ligne de vue dégagée.`;
      if(structure&&(structure.kind==='tube-television'||structure.kind==='flatscreen-television'||structure.kind==='megascreen-television'))cellDescription+=televisionInspection(world,structure);
      let inspectionIcon:UiIcon=structure||packed?'home':rock||storage?'blocks':zone||resource?'leaf':'layers';
      if(pile){
        inspectionIcon=pile.item==='nutrient-paste-meal'||pile.item==='simple-meal'||pile.item==='fine-meal'||pile.item==='vegetarian-fine-meal'||pile.item==='carnivore-fine-meal'||pile.item==='lavish-meal'||pile.item==='vegetarian-lavish-meal'||pile.item==='carnivore-lavish-meal'||pile.item==='survival-meal'?'meal'
          :pile.kind==='food'?'food':pile.kind==='medicine'?'medicine'
          :pile.kind==='wood'?'wood':pile.kind==='steel'?'steel'
          :pile.kind==='component'||pile.kind==='advanced-component'?'component'
          :pile.kind==='silver'?'silver':pile.kind==='chunk'||pile.kind==='blocks'?'blocks':'layers';
      }
      const tile=world.tiles[z*world.width+x];
      const illustration=structure?.kind??packed?.building.kind??(pile&&!['corpse','mech-corpse'].includes(pile.kind)?`item-${pile.item}`:undefined)
        ??(resource?`resource-${resource.species??resource.kind}`:undefined)
        ??(selectedObject.kind==='rock'?`mountain-${tile?.ore??tile?.stone??'granite'}`:undefined)
        ??(zone?'growing':storage?'stockpile':job?.tree?job.kind:job&&Object.hasOwn(STRUCTURE_DEFINITIONS,job.kind)?job.kind:undefined);
      presentCellDescription(el('inspector'), cellDescription, inspectionIcon, cellHealth,illustration);
      if(structure?.fuel)updateFireControls(el('inspector'),structure);
      updateMiniTurretControls(el('inspector'),world,structure,c=>void attempt(async()=>{await client.command(c);renderState();}));
      if(structure&&stationRecipe(structure))updateBillControls(el('inspector'),structure,world);
      el('cell-deconstruct').hidden=!structure||!!job&&job.kind!=='repair'&&job.kind!=='fix-breakdown'&&job.kind!=='flick';
      el('cell-deconstruct').onclick=()=>{if(structure)void attempt(()=>client.command({type:'designate',kind:'deconstruct',targetId:structure.id,x:structure.x,z:structure.z}));};
      // The coordinate command must resolve to the intent shown in this inspector.
      const cancelTarget=job&&(world.jobs.find(item=>footprintCells(item).some(cell=>cell.x===x&&cell.z===z))??furnitureIntentAt(world,selectedCell));
      el('cell-cancel').hidden=!job||job.kind==='repair'||job.kind==='fix-breakdown'||cancelTarget?.id!==job.id||selectedObject.kind!=='job'&&job.furniture?.structureId!==selectedObject.id;
      const offered=mapObjectActions(world,selectedObject);
      for(const id of ['material-permission','mine','haul-chunks','chop','harvest','cut','extract','replant','deconstruct','cancel'] as const){
        const button=el<HTMLButtonElement>(`cell-${id}`),action=offered.find(a=>a.id===id);button.hidden=!action;
        if(action){
          if(id==='material-permission'||id==='extract'||id==='replant'){
            if(button.dataset.actionLabel!==action.label){const icon=document.createElement('span');icon.className='ui-icon';icon.setAttribute('aria-hidden','true');icon.style.backgroundImage=`url('${pictogramDataUrl(id==='material-permission'?(action.label==='Autoriser'?'allow':'forbid'):id)}')`;icon.style.backgroundSize='contain';icon.style.backgroundPosition='center';icon.style.backgroundRepeat='no-repeat';const label=document.createElement('span');label.textContent=action.label;button.replaceChildren(icon,label);button.dataset.actionLabel=action.label;}
          }else button.textContent=action.label;
          button.onclick=()=>void attempt(async()=>{
          if(!snapshot||!selectedObject)return;
          const current=mapObjectActions(snapshot,selectedObject).find(a=>a.id===id);if(current?.command)await client.command(current.command);else if(current?.placementPileId!==undefined)beginTreePlacement(current.placementPileId);
          renderState();
        });}
      }
      el('cell-storage').hidden = !storage;
      if(structure)updateBedControls(el('inspector'),world,structure);
      if(storage&&!selectedStoragePending)selectedStorageControls?.show(storage);
      selectedLinkedStorage?.update();
      if(selectedStorageControls)selectedStorageControls.element.inert=!!selectedLinkedStorage?.pending;
      const storagePaste=el('inspector').querySelector<HTMLButtonElement>('[data-zone-action="paste"]');
      if(storagePaste){storagePaste.disabled=!storageClipboard||!!selectedLinkedStorage?.pending;
        if(structure&&isShelfKind(structure.kind))setTooltip(storagePaste,{body:linkedStoragePasteScope286(world,structure.id)});}
    }
  }
  if(currentPanel===null){const target=selectedPawn===undefined?selectedObject?.kind==='pile'&&world.piles.some(p=>p.id===selectedObject!.id&&p.humanCorpse)||selectedObject?.kind==='structure'&&world.structures.some(s=>s.id===selectedObject!.id&&s.kind==='grave')?selectedCell:undefined:world.pawns.find(p=>p.id===selectedPawn);
    updateBurialControls(el('inspector'),world,target,c=>void attempt(()=>client.command(c)));
    updateHygieneControls(el('inspector'),world,selectedPawn===undefined?undefined:target,c=>void attempt(()=>client.command(c)));}
  if (colonistInspector && selectedPawn !== undefined && el('inspector').classList.contains('colonist-inspector-host')) {
    const pawn = world.pawns.find(p => p.id === selectedPawn);
    if (pawn) { colonistInspector = colonistInspectorState(colonistInspector, pawn.id, !!pawn.prisoner); updateColonistInspector(el('inspector'), colonistInspector, !!pawn.prisoner); }
  }
  const pending = world.jobs.filter(job => job.status === 'pending').length;
  el('job-count').textContent = world.jobs.length ? `${world.jobs.length} ordre(s) · ${pending} en attente` : 'Aucun ordre en cours';
  const entries = world.events.slice(-30).reverse();
  const historySignature=JSON.stringify(entries.map(entry=>[entry.tick,entry.type,entry.message]));
  if(historySignature!==lastColonyHistorySignature){
    lastColonyHistorySignature=historySignature;
    el('journal-items').replaceChildren(...entries.map(entry => {
      const item = document.createElement('p'), time = document.createElement('span'); time.className = 'event-time';
      const icon=document.createElement('canvas');icon.width=icon.height=40;icon.className='colony-journal-picto';icon.setAttribute('aria-hidden','true');const ink=icon.getContext('2d');if(ink)drawJournalPictogram(ink,journalPictogram(entry),20,20,16);
      time.textContent = `J${1 + Math.floor(entry.tick / TICKS_PER_DAY)} · `;
      item.append(icon,time, document.createTextNode(entry.message)); return item;
    }));
    if (!entries.length) el('journal-items').textContent = 'Trois survivants. Une nouvelle histoire.';
  }
  statusAlerts.update(world,food);
  if(introCinematicActive)startingArrivalUI.reset();
  else startingArrivalUI.update(world,currentSpeed);
  syncFirstDayGuide();
  economyUI.update(world);arrivalUI.update(world);questUI.update(world);raidUI.update(world);heatwaveUI.update(world);flashstormUI.update(world);solarFlareUI.update(world);weatherConditionUI.update(world);shortCircuitUI.update(world);tradeUI.update(world);orbitalUI.update(world);
}
function focusNotification(target:NotificationTarget):void {
  if(snapshot&&!knownNotificationTarget256(snapshot,target))return;
  if(!snapshot||replacingWorld||frontMenu.isOpen())return;
  shootingControls.cancel();applyTool('select');
  if(target.kind==='actor'){selectPawn(target.id);return;}
  if(target.kind==='object'){
    if(!mapObjectExists(snapshot,target.object))return;
    selectObjects([target.object]);
  }else {clearSelection();setPanel(null);}
  renderer?.focusCell(target.cell);
}

/* Schema 352: the Core letters (src/sim/letters-352.ts). */
/** One arrival sound per batch, the most urgent class (Core LetterArrive_*
 * SoundDefs play one at a time), each class its own cue (audio coverage of
 * 22 November). A death letter adds nothing to the colonist death cue. */
function playLetterArrival(letters:readonly Letter352[]):void {
  if(!soundEnabled||!letters.length)return;
  const cue=letterCue(letters.map(l=>l.cls));if(cue)audio.playInterface(cue);
}
function syncNativeLetters():void {
  if(!nativeLetters)return;
  const world=snapshot&&(!frontMenu.isOpen()||nativeGameOptions)?snapshot:undefined;
  const before=nativeLetters.revision,arrived=nativeLetters.update(world,`${session.generation}:${world?.seed??''}`);
  nativeHud?.setLetterReserve(nativeLetters.reservedPx);
  playLetterArrival(arrived);
  if(nativeLetters.revision!==before)nativeUi?.invalidate();
  const messages=messageFeed659.update(world,`${session.generation}:${world?.seed??''}`,world?letterActiveMap()??0:undefined);
  for(const message of messages.slice(-12))nativeUi?.showNotice(message.text,false,message.target?()=>{void attempt(()=>jumpToMessage659(message));}:undefined,MESSAGE_LIFE_MS_659);
  if(soundEnabled&&messages.length&&!arrived.length){const cue=letterCue(messageCueClasses659(messages));if(cue)audio.playInterface(cue);}
}
/** Verse.Messages: a click on the line goes to what it is about. */
const jumpToMessage659=(message:ShownMessage659):Promise<void>=>jumpToLetter({id:0,tick:0,cls:'neutral',title:'',text:message.text,targets:[message.target!],...message.mapId!==undefined&&letterActiveMap()!==undefined?{mapId:message.mapId}:{}});
function letterActorCell(id:number):{x:number;z:number}|undefined {
  const world=snapshot;if(!world)return;
  return world.pawns.find(p=>p.id===id)??world.wildlife?.animals.find(a=>a.id===id)??world.mechanoids?.find(m=>m.id===id);
}
const letterActiveMap=():number|undefined=>snapshot?.campaignMap?.revision===2?snapshot.campaignMap.activeMapId:undefined;
const letterOnOtherMap=(letter:Letter352):boolean=>letter.mapId!==undefined&&(!snapshot||letterActiveMap()!==undefined&&letter.mapId!==letterActiveMap());
/** Core LetterStack.LetterStackUpdate: the hovered letter highlights its look
 * targets (here the map outline around the first one, on the shown map). */
let letterOutlineShown=false;
function highlightLetterTargets(letter:Letter352|null):void {
  const target=letter?.targets[0],cell=!letter||!target||isWorldTarget659(target)||letterOnOtherMap(letter)?undefined:target.kind==='cell'?target:letterActorCell(target.id);
  if(!cell||!snapshot){if(letterOutlineShown){letterOutlineShown=false;tutorialOutlineKey='';syncTutorialLesson();}return;}
  const x=Math.max(0,cell.x-1),z=Math.max(0,cell.z-1);
  renderer?.setMapOutline({x,z,width:Math.min(3,snapshot.width-x),height:Math.min(3,snapshot.height-z)});letterOutlineShown=true;
}
/** CameraJumper.TryJump of a caravan or a tile: the planet, the caravan selected. */
async function jumpToWorldTarget659(target:Extract<LetterTarget352,{kind:'caravan'|'tile'}>):Promise<void> {
  if(target.kind==='caravan'){
    if(!campaignState()?.worldGroups?.groups.some(record=>record.state.id===target.id))throw Error('Cette caravane n’est plus en route.');
    await sendCampaignCommand({type:'group-select',groupId:target.id});worldTab='group';if(nativeUi)setNativeWorldTab('groups');
  }else worldTab='maps';
  setPanel('world');
}
/** Core ChoiceLetter.Option_JumpToLocation target: the first look target. */
async function jumpToLetter(letter:Letter352):Promise<void> {
  const target=letter.targets[0];if(!target)return;
  if(isWorldTarget659(target)){await jumpToWorldTarget659(target);return;}
  if(letterOnOtherMap(letter)){
    const reason=await viewUrgentThreat({mapId:letter.mapId!,...target.kind==='actor'?{actorId:target.id}:{}});
    if(reason)throw Error(reason);
    if(target.kind==='cell')renderer?.focusCell({x:target.x,z:target.z});
    return;
  }
  if(target.kind==='actor'){if(!letterActorCell(target.id))throw Error('La cible de cette lettre n’est plus sur la carte.');focusNotification({key:`actor:${target.id}`,kind:'actor',id:target.id});}
  else focusNotification({key:`cell:${target.x}:${target.z}`,kind:'cell',cell:{x:target.x,z:target.z}});
}
/** Core DiaNode choices bind to confirmed offer identities at dispatch time. */
function openDueChoice390(previousSpeed:number,closingLetter?:number):void {
  const world=campaignState(),choice=world&&currentSpeed===0?dueChoiceLetter390(world):undefined;
  if(!choice||choice.id===closingLetter||!nativeUi||frontMenu.isOpen()
    ||nativeDialogPause.active&&closingLetter===undefined
    ||nativeWindows.pages.some(page=>page.id===`native-letter-${choice.id}`))return;
  deadlineOpeningSpeed=previousSpeed;
  try{openNativeLetter(choice);}finally{deadlineOpeningSpeed=undefined;}
}
function openNativeLetter(letter:Letter352):void {
  const current=campaignState();
  if(!nativeUi||!current)return;
  const generation=session.generation,id=`native-letter-${letter.id}`;
  const close=()=>{openDueChoice390(0,letter.id);nativeWindows.remove(id);refreshNativeUi();};
  const currentLetter=()=>{const entry=campaignState()?.letters352?.archive.find(entry=>entry.id===letter.id);return session.generation===generation&&entry&&'cls'in entry?entry:undefined;};
  const dismiss=async()=>{
    if(currentLetter()&&campaignState()?.letters352?.stack.includes(letter.id))await nativeActions().command({type:'letter-dismiss',id:letter.id});
  };
  const answer=async(accept:boolean)=>{
    if(!currentLetter()||!nativeWindows.pages.some(page=>page.id===id))return;
    if(letterOnOtherMap(letter)){
      const reason=await viewUrgentThreat({mapId:letter.mapId!});
      if(reason)throw Error(reason);
    }
    const live=currentLetter();
    const command=live&&snapshot&&!letterOnOtherMap(live)?decisionLetterCommand(live,snapshot,accept):null;
    if(!command)throw Error('Cette offre n’est plus disponible.');
    const result=await nativeActions().command(command);
    if(result&&typeof result==='object'&&'ok'in result&&!result.ok)throw Error('reason'in result?String(result.reason):'La réponse a été refusée.');
    close();
  };
  const newWanderers=async()=>{
    if(!currentLetter()||!nativeWindows.pages.some(page=>page.id===id))return;
    if(letterOnOtherMap(letter)){
      const reason=await viewUrgentThreat({mapId:letter.mapId!});
      if(reason)throw Error(reason);
    }
    const result=await nativeActions().command({type:'game-ended-wanderers',letterId:letter.id});
    if(result&&typeof result==='object'&&'ok'in result&&!result.ok)throw Error('reason'in result?String(result.reason):'La demande a été refusée.');
    close();
  };
  const build=(world:CampaignUIState,entry:Letter352):NativePage=>{
    const offer=entry.offer,quest=offer?.kind==='asylum'?`quest-${offer.id}`:offer?.kind==='trade-request'?`trade-request-${offer.id}`:offer?.kind==='peace-talks'?`peace-${offer.id}`:offer?.kind==='bandit-camp'?`bandit-${offer.id}`:undefined;
    const page=buildNativeLetterDialog(entry,world.tick,!!world.letters352?.stack.includes(entry.id),letterOnOtherMap(entry),{
      close,dismiss,answer,
      // Schema 627: Core's GameEnded letter and its "create new wanderers" option.
      ...offer?.kind==='game-ended'?{keepStacked:true,...offer.choice&&world.letters352?.stack.includes(entry.id)?{newWanderers}:{}}:{},
      acceptBlocked:offer?.kind==='ransom'&&'ransomDemands604'in world&&!letterOnOtherMap(entry)?ransomAcceptBlock604(world as World,offer.id):undefined,
      jump:entry.targets.length?()=>jumpToLetter(entry):undefined,
      openQuest:quest&&!isDecisionOffer(offer)?async()=>{await switchPanel('quests');selectNativeQuest(quest);refreshNativeUi();}:undefined,
    },world.phaseCore297);
    page.refreshFromState=state=>{
      const fresh=currentLetter(),owner=state.world??state.campaign;return fresh&&owner?build(owner,fresh):null;
    };
    return page;
  };
  nativeWindows.show(build(current,letter));
  presentNativeWindows();
  if(!letter.read)void attempt(async()=>{await nativeActions().command({type:'letter-open',id:letter.id});});
}
/** Core BundleLetter.OpenLetter: the list of folded letters. */
function openNativeLetterBundle(letters:readonly Letter352[]):void {
  if(!nativeUi)return;
  const id='native-letter-bundle';
  const close=()=>{nativeWindows.remove(id);refreshNativeUi();};
  nativeWindows.show({id,title:`${letters.length} lettres de plus`,subtitle:'Les plus anciennes lettres de la pile.',layout:'dialog',width:560,
    rows:[...letters].reverse().map(letter=>({id:`bundle-letter-${letter.id}`,label:letter.title,value:LETTER_CLASSES_352[letter.cls].label,presentation:'plain',
      controls:[{id:`bundle-open-${letter.id}`,label:'Ouvrir',onActivate:()=>{nativeWindows.remove(id);openNativeLetter(letter);}}]})),
    actions:[{id:'letter-bundle-close',label:'Fermer',onActivate:close}],onClose:close});
  presentNativeWindows();
}
let campaignFocusBusy=false,campaignPresentationEpoch=0;
async function viewUrgentThreat(target:UrgentThreatTarget):Promise<string|undefined> {
 deferredResumeGuard.cancel();menuResumeSpeed=undefined;
 if(campaignFocusBusy||replacingWorld||frontMenu.isOpen())return 'La carte attend la fin de l’opération en cours.';
 const current=campaignState(),before=current?campaignUIFacts(current):undefined;
 const mapId='mapId' in target?target.mapId:target.site==='home'?0:before?.maps.find(map=>map.kind==='legacy-site')?.id;
 if(mapId===undefined||!before?.maps.some(map=>map.id===mapId))return 'Cette carte n’est plus disponible.';
 campaignFocusBusy=true;
 try{
  if(before.activeMapId!==mapId){
   const record=before.maps.find(map=>map.id===mapId)!,epoch=campaignPresentationEpoch;
   await sendCampaignCommand({type:'map-view',mapId});
   const state=campaignState(),map=state?campaignUIFacts(state):undefined;
   if(!map||map.activeMapId!==mapId||map.maps.find(map=>map.id===mapId)?.createdAt!==record.createdAt||campaignPresentationEpoch<=epoch)return 'La carte demandée n’a pas encore été adoptée.';
  }
  await ensureActiveMapView();
  const next=snapshot;if(!next)return 'La carte n’est pas disponible.';
  const id=target.actorId;if(id===undefined)return; // Map-only Camp warning has no invented actor target.
  const person=next.pawns.find(p=>p.id===id);
  if(!person&&!next.mechanoids?.some(m=>m.id===id)&&!next.wildlife?.animals.some(a=>a.id===id))return 'La dernière cible de cette arrivée n’est plus présente sur la carte.';
  focusNotification({key:`actor:${id}`,kind:'actor',id});
  if(person?.state==='downed')document.querySelector<HTMLButtonElement>('[data-colonist-tab="health"]')?.click();
  return undefined;
 }finally{campaignFocusBusy=false;}
}
const urgentThreatUI=createUrgentThreatFeedback(el('alerts'),{view:viewUrgentThreat,mapName:id=>{const state=campaignState(),map=state?campaignUIFacts(state)?.maps.find(map=>map.id===id):undefined;return map?mapDisplayName(map):`Carte ${id}`;}});
function receiveMainUrgentThreats(receipt:UrgentThreatReceipt):void {
 if(receipt.paused){deferredResumeGuard.confirm(true);menuResumeSpeed=undefined;}
 // Schema 352: letters replace the threat page; the stack plays their sound.
 receipt={...receipt,rows:receipt.rows.filter(row=>row.kind!=='letter')};
 if(!receipt.rows.length)return;
 if(nativeUi&&receipt.rows.length){
  const id=`native-threat-${receipt.generation}-${receipt.serial}`;
  const close=()=>{nativeWindows.remove(id);if(frontMenu.isOpen())frontMenu.showHome(session.hasWorld);else refreshNativeUi();};
  nativeWindows.current={id,title:receipt.rows.length>1?'Nouvelles menaces':'Nouvelle menace',subtitle:receipt.paused?'Jeu mis en pause. Fermez cet avertissement puis reprenez avec les commandes de temps.':'La simulation suit la vitesse choisie.',
    rows:receipt.rows.map((row,index)=>({id:`native-threat-row-${index}`,label:urgentThreatLabel(row,mapId=>{const state=campaignState(),map=state?campaignUIFacts(state)?.maps.find(map=>map.id===mapId):undefined;return map?mapDisplayName(map):`Carte ${mapId}`;}),controls:[{id:`native-threat-view-${index}`,label:'Voir la carte',onActivate:async()=>{const reason=await viewUrgentThreat({...typeof row.mapId==='number'?{mapId:row.mapId}:{site:row.site},...row.actorId===undefined?{}:{actorId:row.actorId}});if(reason)throw Error(reason);}}]})),
    actions:[{id:'native-threat-close',label:'Fermer',onActivate:close}],onClose:close};
  presentNativeWindows(nativeWindows.current);
 }else urgentThreatUI.show(receipt);
 if(soundEnabled)audio.playInterface('ui.threat');
}
const statusAlerts=createStatusAlerts(el('status-alerts'),{
  'inspect-threat':el<HTMLButtonElement>('inspect-threat'),'inspect-fire':el<HTMLButtonElement>('inspect-fire'),'inspect-blight':el<HTMLButtonElement>('inspect-blight'),
},{focus:focusNotification,campaign:target=>{void attempt(async()=>{const reason=await viewUrgentThreat(target);if(reason)throw Error(reason);});},context:context=>{
  if(context.tool){setTool(context.tool);return;}
  if(context.worldTab)worldTab=context.worldTab;
  void attempt(async()=>{await switchPanel(context.panel);if(context.category)setCategory(context.category);});
},tab:tab=>document.querySelector<HTMLButtonElement>(`[data-colonist-tab="${tab}"]`)?.click()});
const learningReadout=document.querySelector<HTMLDetailsElement>('.learning-readout')!;
const startingArrivalUI=createStartingArrivalUI(document.querySelector<HTMLElement>('.game-shell')!,{onResume:()=>void attempt(()=>changeSpeed(1))});
function performFirstDayGuideAction(action:import('./ui/first-day-guide').FirstDayGuideAction):void {
  learningReadout.open=false;firstDayGuide.setActive(false);
  if(action.target){
    focusNotification(action.target);
    if(action.tab&&action.target.kind==='actor')document.querySelector<HTMLButtonElement>(`[data-colonist-tab="${action.tab}"]`)?.click();
    return;
  }
  if(action.mapTools){el<HTMLButtonElement>(`${action.mapTools}-open`).click();return;}
  if(action.tool){setTool(action.tool);return;}
  if(action.worldTab)worldTab=action.worldTab;
  if(action.panel)void attempt(async()=>{await switchPanel(action.panel!);if(action.category)setCategory(action.category);});
}
const firstDayGuide=createFirstDayGuide(el('first-day-guide'),{onAction:performFirstDayGuideAction});
firstGesturesLearning=createFirstGesturesLearning({
  read:()=>localStorage.getItem(FIRST_GESTURES_STORAGE_KEY),
  write:value=>localStorage.setItem(FIRST_GESTURES_STORAGE_KEY,value),
  changed:()=>syncFirstDayGuide(),
});
learningRuntime=createLearningRuntime({
  read:key=>localStorage.getItem(key),write:(key,value)=>localStorage.setItem(key,value),
  world:()=>snapshot,epoch:()=>campaignPresentationEpoch,
  playing:()=>!!snapshot&&!frontMenu.isOpen()&&!replacingWorld&&!launchProgress&&!simulationStopped&&!startingArrivalPending(snapshot),
  arrivalPending:()=>startingArrivalPending(snapshot),menuOpen:()=>currentPanel==='menu',
  observe:()=>({hoveredId:nativeUi?.hoveredNativeId,pageId:nativeUi?.shownPageId,panel:currentPanel,tileInspector:altInspectorHeld}),
  now:()=>performance.now(),activated:()=>guidanceSession.attention(),changed:()=>syncNativeGuidance(true),showModal:showLearningModal,
});
// Schema 349: the tutorial's lessons, on the helper's cadence (a quarter of a second).
tutorialLessons=createTutorialEngine349({
  world:()=>campaignOnly?undefined:snapshot,epoch:()=>campaignPresentationEpoch,
  playing:()=>!!snapshot&&!frontMenu.isOpen()&&!replacingWorld&&!launchProgress&&!simulationStopped,
  send:command=>client.command(command),
  helper:{knowledge:id=>learningRuntime?.helper.knowledge(id)??0,isComplete:id=>learningRuntime?.helper.isComplete(id)??false,setKnowledge:(id,value)=>learningRuntime?.helper.setKnowledge(id,value)},
  selectedStructure:()=>selectedObjects.length===1&&selectedObjects[0]!.kind==='structure'?selectedObjects[0]!.id:undefined,
  now:()=>performance.now(),
  // Lesson_Instruction.resetBuildDesignatorStuffs: the material goes back to wood.
  resetMaterial:()=>{nativeConstructionChoices.reset();nativeConstructionChoiceKey='';nativeConstructionMaterial=selectedConstructionMaterial(currentTool)??'wood';renderer?.setConstructionMaterial(placementMaterial(currentTool,nativeConstructionMaterial));},
  changed:()=>syncTutorialLesson(),
  // LessonAutoActivator.Notify_TutorialEnding: the learning helper starts again from now.
  ended:()=>{learningRuntime?.helper.setSuspended(false);learningRuntime?.helper.tutorialEnded();syncNativeGuidance(true);},
  // Core: a new game runs at normal speed once the map is shown; Elsewhere's other
  // starts wait paused, but the first lesson (moving the view) needs the pods open.
  started:()=>{if(currentSpeed===0)void attempt(()=>changeSpeed(1));},
});
setInterval(()=>{
  const engine=tutorialLessons;
  if(engine){engine.tick();learningRuntime?.helper.setSuspended(engine.suspendsHelper);syncTutorialLesson();}
  learningRuntime?.tick();
},LEARNING_TICK_MS);
installLearningCameraInput(learningRuntime,el('viewport'),()=>!!snapshot&&!frontMenu.isOpen()&&!replacingWorld&&currentPanel===null&&!nativeUi?.shownPageId&&!nativeUi?.hoveredNativeId);
/** A one-time learning message (Core TriggeredModal); `then` continues. */
function showLearningModal(concept:{title:string;text:string},then?:()=>void):void {
  if(!nativeUi){notify(`${concept.title} · ${concept.text}`);then?.();return;}
  let done=false;
  const close=()=>{if(done)return;done=true;if(nativeWindows.current?.id==='native-learning-modal'){nativeWindows.current=undefined;refreshNativeUi();}then?.();};
  nativeWindows.current={id:'native-learning-modal',title:concept.title,modal:true,forcePause:true,onAccept:close,rows:[{id:'native-learning-modal-text',label:concept.text}],
    actions:[{id:'native-learning-modal-ok',label:'Compris',onActivate:close}],onClose:close};
  presentNativeWindows(nativeWindows.current);
}
function openLearningOrbitalTrade(open:()=>void):void {if(learningRuntime)learningRuntime.orbitalTrade(open);else open();}
const firstGesturesGuide=createFirstGesturesGuide(el('first-gestures-guide'),{learning:firstGesturesLearning,onAction:action=>{
  if(action.tool){learningReadout.open=false;firstDayGuide.setActive(false);firstGesturesGuide.setActive(false);setTool(action.tool);return;}
  performFirstDayGuideAction(action);
}});
function syncFirstDayGuide():void {
  if(nativeUi){syncNativeGuidance(true);return;}
  const pending=!!snapshot?.startingArrival&&snapshot.startingArrival.phase!=='opened';
  if(guideAfterStartingArrival&&!pending&&!frontMenu.isOpen()&&!replacingWorld){guideAfterStartingArrival=false;learningReadout.open=true;}
  firstDayGuide.setActive(learningReadout.open&&!pending&&!frontMenu.isOpen()&&!replacingWorld);
  firstGesturesGuide.setActive(learningReadout.open&&!pending&&!frontMenu.isOpen()&&!replacingWorld&&!!snapshot);
  const learning=firstGesturesLearning?.state,summary=learningReadout.querySelector('summary')!;
  const label=learning?.enabled?`Conseils · ${Object.keys(learning.learned).length}/4 gestes`:'Conseils';
  if(summary.textContent!==label)summary.textContent=label;
  if(snapshot)firstDayGuide.update(snapshot,confirmedFoodReadability());
}
learningReadout.addEventListener('toggle',syncFirstDayGuide);
const heatwaveUI=createHeatwaveUI(command=>client.command(command),focusNotification);
const flashstormUI=createFlashstormUI(focusNotification);
const solarFlareUI=createSolarFlareUI();
const weatherConditionUI=createWeatherConditionUI(focusNotification);
const shortCircuitUI=createShortCircuitUI(focusNotification);
const economyUI=createColonyEconomyUI(el('colony-economy'),command=>client.command(command));
const raidUI=createRaidUI(command=>client.command(command),focusNotification);
let orbitalResumeRevision=0,tradeResumeRevision=0;
const orbitalUI=createOrbitalTradeUI(command=>{orbitalResumeRevision=deferredResumeGuard.capture();return client.command(command);},()=>client.setSpeed(0),id=>{const console=snapshot?.structures.find(s=>s.id===id);if(console)renderer?.focusCell(console);},async()=>{if(currentSpeed===0&&deferredResumeGuard.allows(orbitalResumeRevision))await client.setSpeed(1);});
const tradeUI=createTradeUI(command=>{tradeResumeRevision=deferredResumeGuard.capture();return client.command(command);},()=>client.setSpeed(0),id=>selectPawn(id),async()=>{if(currentSpeed===0&&deferredResumeGuard.allows(tradeResumeRevision))await client.setSpeed(1);});
let nativeTradeResumeRevision=0;
const nativeLocalTrade:ReturnType<typeof createNativeLocalTrade>|undefined=nativeUi?createNativeLocalTrade({
  readState:readNativeState,command:command=>{nativeTradeResumeRevision=deferredResumeGuard.capture();return client.command(command);},
  resume:async()=>{if(currentSpeed===0&&!nativeDialogPause.active&&deferredResumeGuard.allows(nativeTradeResumeRevision))await client.setSpeed(1);},
  show:page=>{nativeWindows.show({...page,windowType:'local-trade'});presentNativeWindows();},
  close:()=>{for(const page of nativeWindows.pages.slice())if(nativeLocalTrade?.ownsPage(page.id))nativeWindows.remove(page.id);refreshNativeUi();},
  isCurrent:()=>nativeWindows.pages.some(page=>nativeLocalTrade?.ownsPage(page.id)),mayOpen:()=>!!renderer&&!replacingWorld&&!frontMenu.isOpen()&&!nativeWindows.pages.some(page=>page.modal),focusPawn:id=>renderer?.focusPawn(id),focusCell:cell=>renderer?.focusCell(cell),opened:()=>audio.playInterface('ui.trade-open'),
  showInfo:pile=>openStatCard(nativeActions(),itemCard(pile.item,undefined,pile)),
  showBuilding:building=>openStatCard(nativeActions(),buildingCard({...building},snapshot)),
}):undefined;
// Schema 657: Core's window that asks once for the faction's and settlement's names.
const colonyNaming657:ReturnType<typeof createColonyNaming657>|undefined=nativeUi?createColonyNaming657({
  readState:()=>({world:snapshot,epoch:session.generation,blocked:!renderer||replacingWorld||simulationStopped||!!tutorialLessons?.active||nativeWindows.pages.some(page=>page.modal)}),
  command:command=>client.command(command),show:page=>nativeWindows.show(page),remove:id=>nativeWindows.remove(id),repaint:()=>refreshNativeUi(),notify:message=>notify(message),
}):undefined;
let nativeFactionResumeRevision298=0;
const nativeFactionComms298:ReturnType<typeof createNativeFactionComms298>|undefined=nativeUi?createNativeFactionComms298({
  readState:readNativeState,command:command=>{nativeFactionResumeRevision298=deferredResumeGuard.capture();return client.command(command);},
  pause:()=>client.setSpeed(0),resume:async()=>{if(currentSpeed===0&&deferredResumeGuard.allows(nativeFactionResumeRevision298))await client.setSpeed(1);},
  show:page=>{nativeWindows.show({...page,windowType:'faction-comms'});presentNativeWindows();},
  close:()=>{for(const page of nativeWindows.pages.slice())if(nativeFactionComms298?.ownsPage(page.id))nativeWindows.remove(page.id);refreshNativeUi();},
  isCurrent:()=>nativeWindows.pages.some(page=>nativeFactionComms298?.ownsPage(page.id)),focusPawn:id=>renderer?.focusPawn(id),focusCell:cell=>renderer?.focusCell(cell),
}):undefined;
const arrivalUI=createArrivalUI(command=>client.command(command));
const questUI=createQuestUI(command=>client.command(command));
function syncStorageButtons() {
  nativeUi?.notifyCountdownFrameEligibility298();
  if(nativeUi){shell.inert=replacingWorld||frontMenu.isOpen()||!campaignState()||simulationStopped||graphicsFault||graphicsRecovering||waitingRequests.size>0;return;}
  syncFirstDayGuide();
  for(const button of document.querySelectorAll<HTMLButtonElement>('[data-panel]')){if(button.dataset.mapOriginalDisabled===undefined){button.dataset.mapOriginalDisabled=String(button.disabled);button.dataset.mapOriginalTitle=button.title;}const local=!['world','menu','quests'].includes(button.dataset.panel??'');button.disabled=button.dataset.mapOriginalDisabled==='true'||local&&!snapshot;button.title=local&&!snapshot?'Affichez une carte locale pour ouvrir ce panneau.':button.dataset.mapOriginalTitle??'';}
  groupUI.setHostBlocked(groupCommandsBlocked());mapRegistry.setBlocked(groupCommandsBlocked());mapJumpTo.setBlocked(groupCommandsBlocked());
  shell.inert = replacingWorld || frontMenu.isOpen() || !campaignState() || simulationStopped || graphicsFault || graphicsRecovering || waitingRequests.size > 0;
  for(const button of document.querySelectorAll<HTMLButtonElement>('[data-speed]'))button.disabled=replacingWorld||currentPanel==='menu';
  for (const [id, key] of [['load', SAVE_KEY], ['restore-previous', PREVIOUS_KEY]]) {
    try { el<HTMLButtonElement>(id).disabled = replacingWorld || session.busy || !saveRepository.peekItem(key!); } catch { el<HTMLButtonElement>(id).disabled = true; }
  }
  el<HTMLButtonElement>('save').disabled=replacingWorld||session.busy||!campaignState()||simulationStopped;
  saveManager?.setBlocked(replacingWorld||session.busy||!campaignState()||simulationStopped||waitingRequests.size>0);
  updateIncident();
}
async function save() {
  if (session.busy || replacingWorld) return;
  const saving = session.save(); syncStorageButtons();
  try { await saving; autosaveScheduler.noteSaved(session.generation,campaignState()?.tick??0);notify('Colonie sauvegardée dans ce navigateur.'); }
  finally { syncStorageButtons(); }
}
async function load(key = SAVE_KEY) {
  if (session.busy || replacingWorld) return;
  await replaceColony(() => session.load(key));
  notify(key === PREVIOUS_KEY ? 'Colonie précédente restaurée en pause.' : 'Sauvegarde rechargée en pause.');
}
async function exportCurrentColony():Promise<void> {
  if(replacingWorld)throw new Error('Attendez la fin du chargement avant d’exporter.');
  const saving=session.exportSave();syncStorageButtons();
  try {
    const raw=await saving;
    const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
    const anchor=document.createElement('a');anchor.href=url;
    anchor.download=`Elsewhere-${new Date().toISOString().replace(/[:.]/g,'-')}.json`;
    document.body.append(anchor);anchor.click();anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  } finally {syncStorageButtons();}
}
saveManager=createSaveManager(el('save-management'),{
  getSaves:()=>saveStorageReady?session.saves():[],
  onSaveNamed:async(label,key,revision)=>{
    const saving=session.saveNamed(label,key,revision);syncStorageButtons();
    try{await saving;autosaveScheduler.noteSaved(session.generation,campaignState()?.tick??0);}
    finally{syncStorageButtons();}
  },
  onDelete:async(key,revision)=>{
    const removing=session.deleteSave(key,revision);syncStorageButtons();
    try{await removing;}finally{syncStorageButtons();}
  },
  onExport:exportCurrentColony,
  getAutosaveMinutes:()=>autosaveIntervalMinutes,onAutosaveMinutesChange:setAutosaveMinutes,
  onChanged:syncStorageButtons,
});
// Explicit scenario URLs retain the historical diagnostic creation dialog.
async function createWorld() {
  if (session.busy || replacingWorld) return;
  const seed=Number(el<HTMLInputElement>('world-seed').value), size=Number(el<HTMLSelectElement>('world-size').value);
  const scenario=el<HTMLSelectElement>('world-scenario').value as ScenarioId;
  el('new-world-error').hidden=true;
  try {
    await replaceColony(() => session.create(seed,size,scenario));
    el<HTMLDialogElement>('new-world-dialog').close();
  } catch (error) {
    el('new-world-error').textContent=error instanceof Error ? error.message : String(error);
    el('new-world-error').hidden=false;
  }
}
async function changeSpeed(speed: number,token?:ThreatPauseToken) { if (nativeDialogPause.active||currentPanel==='menu'||graphicsFault||simulationStopped||waitingRequests.size>0) return; if (speed > 0) lastSpeed = speed; if(token&&speed!==currentSpeed){const clock=clockCue(speed);audio.playInterface(clock.kind,clock.pitch);} await client.setSpeed(speed,token?{explicit:true,token}:undefined); }
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-tool]')) button.onclick = () => setTool(button.dataset.tool as Tool);
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-category]')) button.onclick = () => { setCategory(button.dataset.category as ArchitectCategory); applyTool('select'); };
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-panel]:not(:disabled)')) button.onclick = () => { const panel = button.dataset.panel as Panel; void attempt(() => switchPanel(currentPanel === panel ? null : panel)); };
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-guide-panel]')) button.onclick = () => { const panel = button.dataset.guidePanel as Panel; document.querySelector('.learning-readout')?.removeAttribute('open'); void attempt(() => switchPanel(panel)); };
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-guide-map-tools]')) button.onclick = () => {
  document.querySelector('.learning-readout')?.removeAttribute('open');
  el<HTMLButtonElement>(`${button.dataset.guideMapTools}-open`).click();
};
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-close-panel]')) button.onclick = () => {
  const preserveTool = currentPanel === 'architect' && currentTool !== 'select';
  void attempt(() => switchPanel(null, preserveTool));
};
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-speed]')) button.onclick = () => { const token=client.getThreatPauseToken(),speed=Number(button.dataset.speed);learningRuntime?.speed(speed);void attempt(() => changeSpeed(speed,token)); };
el('save').onclick = () => { void attempt(save); }; el('load').onclick = () => { void attempt(() => load()); };
el('restore-previous').onclick = () => { void attempt(() => load(PREVIOUS_KEY)); };
el('browse-saves').onclick = () => { void attempt(() => openFront('load')); };
el('help-open').onclick = openHelp;
el('new-colony').onclick = () => { if (diagnosticStart) el<HTMLDialogElement>('new-world-dialog').showModal(); else void attempt(() => openFront('create')); };
el('return-home').onclick = () => { void attempt(async () => { await save(); await openFront('home'); }); };
function updateScenarioDescription():void {
  const id=el<HTMLSelectElement>('world-scenario').value as ScenarioId;
  el('scenario-description').textContent=SCENARIOS[id].description;
}
el('world-scenario').onchange=updateScenarioDescription;
el('new-world-close').onclick = () => el<HTMLDialogElement>('new-world-dialog').close();
el('new-world-form').onsubmit = event => { event.preventDefault(); void attempt(createWorld); };
el('show-diagnostics').onclick = () => { const hidden = !el('metrics').hidden; el('metrics').hidden = hidden; el('show-diagnostics').textContent = hidden ? 'Afficher les diagnostics' : 'Masquer les diagnostics'; };
textureToggle.onchange = () => { void setTexturesEnabled(textureToggle.checked).then(stored => { if (!stored) notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.', true); }, error => { textureToggle.checked = texturesEnabled; notify(error instanceof Error ? error.message : String(error), true); }); };
designationSlider.oninput=()=>{if(!setDesignationMinCellPixels(Number(designationSlider.value)))notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.',true);};
itemLabelSlider.oninput=()=>{if(!setItemLabelMinCellPixels(Number(itemLabelSlider.value)))notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.',true);};
fontSelect.onchange=()=>setUiFontPreference(fontSelect.value as UiFontId);
decorOcclusionToggle.onchange=()=>{if(!setDecorOcclusionPreference(decorOcclusionToggle.checked))notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.',true);};
groundGrassToggle.onchange = () => { if (!setGroundGrassEnabled(groundGrassToggle.checked)) notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.', true); };
dioramaToggle.onchange = () => { if (!setDioramaEnabled(dioramaToggle.checked)) notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.', true); };
roomToggle.onchange = () => { if (!setRoomEnabled(roomToggle.checked)) notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.', true); };
for (const { key, slider } of lightingSliders) slider.oninput = () => {
  if (!setLightingSettings({ ...lightingSettings, [key]: Number(slider.value) / 100 })) notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.', true);
};
ambientLightingToggle.onchange = () => {
  if (!setLightingSettings({ ...lightingSettings, ambientEnabled: ambientLightingToggle.checked })) notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.', true);
};
el<HTMLButtonElement>('lighting-reset').onclick = () => {
  if (!setLightingSettings({ ...DEFAULT_LIGHTING_SETTINGS })) notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.', true);
};
const settlementsSelect=el<HTMLSelectElement>('max-settlements');syncSettlementLimitControls();
settlementsSelect.onchange=()=>{const value=Number(settlementsSelect.value) as SettlementLimit;void attempt(async()=>{if(!await settlementPreference.set(value))notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.',true);});};
const threatPauseSelect=el<HTMLSelectElement>('threat-pause-mode');syncThreatPauseControls();
threatPauseSelect.onchange=()=>{const mode=threatPauseSelect.value as ThreatPauseMode;void attempt(async()=>{if(!await threatPausePreference.set(mode))notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.',true);});};
const soundToggle = el<HTMLInputElement>('sound-enabled');
const soundVolumeSlider = el<HTMLInputElement>('sound-volume');
soundToggle.checked = soundEnabled;
soundVolumeSlider.value = String(Math.round(soundVolume * 100));
soundToggle.onchange = () => { if (!setSoundEnabled(soundToggle.checked)) notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.', true); };
soundVolumeSlider.oninput = () => { if (!setSoundVolume(Number(soundVolumeSlider.value) / 100)) notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.', true); };
const musicToggle = el<HTMLInputElement>('music-enabled');
const musicVolumeSlider = el<HTMLInputElement>('music-volume');
musicToggle.checked = musicEnabled;
musicVolumeSlider.value = String(Math.round(musicVolume * 100));
musicToggle.onchange = () => { if (!setMusicEnabled(musicToggle.checked)) notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.', true); };
musicVolumeSlider.oninput = () => { if (!setMusicVolume(Number(musicVolumeSlider.value) / 100)) notify('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.', true); };
const testSoundButton = el<HTMLButtonElement>('test-sound');
const testSoundStatus = el<HTMLElement>('test-sound-status');
testSoundButton.onclick = () => {
  testSoundButton.disabled = true;
  testSoundStatus.textContent = 'Chargement du son d’essai…';
  void audio.playPreview().then(() => {
    testSoundStatus.textContent = 'Son d’essai lancé. Vérifiez le volume de votre appareil si vous ne l’entendez pas.';
  }).catch(error => {
    testSoundStatus.textContent = error instanceof Error ? error.message : 'Le son d’essai a échoué.';
  }).finally(() => { testSoundButton.disabled = false; });
};
// Resume directly from any later user gesture too: the browser/device can suspend an unlocked context.
const audioGestureRoot = document.querySelector<HTMLElement>('#app')!;
audioGestureRoot.addEventListener('pointerdown', event => { if (event.pointerType === 'mouse') { unlockAudioFromGesture(); music.unlock(); } }, { capture: true });
audioGestureRoot.addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') { unlockAudioFromGesture(); music.unlock(); } }, { capture: true });
document.addEventListener('keydown', event => { if (!event.repeat) { unlockAudioFromGesture(); music.unlock(); } }, { capture: true });
audioGestureRoot.addEventListener('click', event => {
  const button = event.target instanceof Element ? event.target.closest('button') : null;
  if (!button || button.disabled || button.id === 'test-sound' || button.id === 'front-test-sound') return;
  const panelButton = button.matches('[data-panel], [data-guide-panel], [data-close-panel], .front-back, .front-next');
  audio.playInterface(panelButton ? 'ui.panel' : 'ui.click', 1, !panelButton);
}, { capture: true });
document.addEventListener('visibilitychange', () => { music.setHidden(document.hidden); audio.setHidden(document.hidden);if(document.hidden)renderer?.cancelGraphicsMeasurement('hidden'); });
function setViewControlLabel(id:string,label:string):void {
  const button=el<HTMLButtonElement>(id);
  button.querySelector<HTMLElement>('.view-control-label')!.textContent=label;
  button.setAttribute('aria-label',label);
}
el('wall-cutaway').onclick = () => { wallCutaway = !wallCutaway; renderer?.setWallCutaway(wallCutaway); setViewControlLabel('wall-cutaway',wallCutaway ? 'Murs : coupés' : 'Murs : hauts'); el('wall-cutaway').setAttribute('aria-pressed', String(wallCutaway)); };
el('roof-toggle').onclick=()=>{const button=el('roof-toggle'),visible=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',String(visible));setViewControlLabel('roof-toggle',visible?'Toits : visibles':'Toits : masqués');renderer?.setRoofsVisible(visible);};
el('foliage-toggle').onclick = () => { foliageVisible = !foliageVisible; renderer?.setFoliageVisible(foliageVisible); setViewControlLabel('foliage-toggle',foliageVisible ? 'Feuillage' : 'Troncs'); el('foliage-toggle').setAttribute('aria-pressed', String(!foliageVisible)); };
el('zones-toggle').onclick=()=>{const button=el('zones-toggle'),visible=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',String(visible));setViewControlLabel('zones-toggle',visible?'Zones : visibles':'Zones : masquées');renderer?.setZonesVisible(visible);};
el('view-home').onclick = () => { const pawn = snapshot?.pawns[0]; if (pawn) renderer?.focusPawn(pawn.id); };
el('camera-mode').onclick = () => {
  const perspective = renderer?.toggleCameraMode() === 'perspective';
  setViewControlLabel('camera-mode',perspective ? 'Vue : perspective' : 'Vue : iso');
  el('camera-mode').setAttribute('aria-pressed', String(perspective));
  el('camera-mode').title = `Basculer en ${perspective ? 'vue isométrique' : 'perspective'} ; glisser avec le bouton droit pour tourner`;
};
el('rotate-building').onclick = () => rotatePlacement();
syncStorageButtons(); setCategory(currentCategory); applyTool('select');
/** Text is typed here: no key is a command, as with Core's focused text field. */
const typingIn=(target:EventTarget|null):boolean=>target instanceof HTMLElement&&(target.matches('input, select, textarea')||target.isContentEditable);
window.addEventListener('pointermove',event=>{
  mapPointerX=event.clientX;mapPointerY=event.clientY;
  if(altInspectorHeld)positionMapCellDetails();
},{passive:true});
window.addEventListener('keydown',event=>{
  if(!keyBound('ShowCellInspector',event)||typingIn(event.target)||frontMenu.isOpen()||!snapshot||replacingWorld||document.querySelector('dialog[open]'))return;
  if(event.target instanceof Element&&event.target.closest('#world-panel'))return;
  altInspectorHeld=true;event.preventDefault();updateMapCellDetails(true);
},true);
window.addEventListener('keyup',event=>{
  if(altInspectorHeld&&keyBound('ShowCellInspector',event)){altInspectorHeld=false;updateMapCellDetails(true);}
},true);
window.addEventListener('blur',()=>{altInspectorHeld=false;updateMapCellDetails(true);});
// Capture shortcuts also work with an open game page whose own input consumes keys.
window.addEventListener('keydown',event=>{
  if(!snapshot||frontMenu.isOpen()||!renderer||event.ctrlKey||event.metaKey||event.altKey)return;
  const capture=boundAmong(['TakeScreenshot','ToggleScreenshotMode'],event);
  if(!capture||typingIn(event.target)&&!/^F\d+$/.test(event.code))return;
  event.preventDefault();event.stopPropagation();
  if(event.repeat)return;
  if(capture==='ToggleScreenshotMode')toggleScreenshotMode();
  else void attempt(takeCanvasCapture);
},true);
document.addEventListener('keydown', event => {
  if(event.defaultPrevented || frontMenu.isOpen() || !campaignState() || replacingWorld || graphicsFault || simulationStopped || waitingRequests.size>0)return;
  // Core main-tab keys (F1–F9 by default): during a game these keys never reach the browser (F5 would reload the page).
  const tab=mainTabForKey(event),functionKey=/^F[1-9]$/.test(event.code);
  if(functionKey)event.preventDefault();
  if(document.getElementById('orbital-dialog') instanceof HTMLDialogElement&&(document.getElementById('orbital-dialog') as HTMLDialogElement).open&&(event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();void attempt(save);return;}
  if (document.querySelector('dialog[open]')) return;
  if(tab==='world'&&(functionKey||!typingIn(event.target)&&!event.ctrlKey&&!event.metaKey&&!event.altKey)){event.preventDefault();worldTab='maps';setPanel(currentPanel==='world'?null:'world');return;}
  const worldControl=event.target instanceof Element&&!!event.target.closest('#world-panel');
  if(worldControl&&(event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();void attempt(save);return;}
  if(worldControl&&event.key==='Escape'){event.preventDefault();void attempt(()=>switchPanel(null));return;}
  if(worldControl)return;
  if(introCinematicActive)return;
  if (typingIn(event.target)) return;
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); void attempt(save); return; }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  // Core KeyBindingDef: every command reads its two physical keys, which the
  // player can change (src/ui/key-bindings.ts).
  // Core designator keys of the open Orders or Zones palette come first (H is Harvest there).
  const paletteTool=snapshot?paletteToolForKey(nativeToolPalette,event):undefined;
  if(paletteTool){event.preventDefault();setTool(paletteTool);return;}
  const designator=boundAmong(['Designator_Cancel','Designator_Deconstruct'],event);
  if(snapshot&&currentPanel==='architect'&&designator){event.preventDefault();setTool(designator==='Designator_Cancel'?'cancel':'deconstruct',true);return;}
  const display=boundAmong(['ToggleRoomStatsDisplay','ToggleBeautyDisplay'],event);
  if(nativeUi&&snapshot&&!nativeUi.hasOpenGamePage(true)&&display){event.preventDefault();if(!event.repeat)applyNativeViewControl(display==='ToggleRoomStatsDisplay'?'room-stats':'beauty');return;}
  if(nativeUi&&snapshot&&keyBound('OpenMapSearch',event)){event.preventDefault();if(!event.repeat)openNativeMapSearch();return;}
  if (keyBound('TogglePause',event)) { event.preventDefault();const token=client.getThreatPauseToken(),speed=currentSpeed===0?lastSpeed:0;learningRuntime?.speed(speed,true);void attempt(() => changeSpeed(speed,token)); return; }
  if (event.key === 'Escape') { event.preventDefault(); if (orderMenu.close()) return; escapeOneLevel(null); return; }
  if(tab==='architect'&&nativeUi){event.preventDefault();if(!event.repeat)void attempt(()=>switchPanel(currentPanel==='architect'?null:'architect',true));return;}
  if (tab) { event.preventDefault(); setPanel(currentPanel === tab ? null : tab); return; }
  const speedKey=boundAmong(['TimeSpeed_Normal','TimeSpeed_Fast','TimeSpeed_Superfast'],event);
  if (speedKey) { event.preventDefault();const token=client.getThreatPauseToken(),speed={TimeSpeed_Normal:1,TimeSpeed_Fast:3,TimeSpeed_Superfast:6}[speedKey];learningRuntime?.speed(speed);void attempt(() => changeSpeed(speed,token)); return; }
  const speedStep=boundAmong(['TimeSpeed_Faster','TimeSpeed_Slower'],event);
  if(speedStep){event.preventDefault();if(!event.repeat){const speed=stepGameSpeed(currentSpeed,speedStep==='TimeSpeed_Faster'?1:-1);if(speed!==currentSpeed){learningRuntime?.speed(speed);const token=client.getThreatPauseToken();void attempt(()=>changeSpeed(speed,token));}}return;}
  // Core NextColonist (Period) / PreviousColonist (Comma):
  // ThingSelectionUtility.SelectNext/PreviousColonist, colonist bar order,
  // from the last (next) or first (previous) selected one, camera jump.
  // Core SelectNextInCell (KeypadMultiply): InspectPaneUtility selects the
  // next selectable object of the single selected thing's cell.
  if(keyBound('SelectNextInCell',event)&&snapshot&&selectedObject&&selectedObjects.length<=1&&selectedCell){
    event.preventDefault();const next=nextMapObject(snapshot,selectedCell,selectedObject);
    if(next)selectObjects([next]);return;
  }
  const cycle=boundAmong(['NextColonist','PreviousColonist'],event);
  if(cycle&&snapshot&&!event.repeat){
    const colonists=snapshot.pawns.filter(p=>isColonist(p)&&!p.prisoner&&p.state!=='dead'&&knownPosition256(snapshot!,p)).map(p=>p.id).sort((a,b)=>a-b);
    const target=cycledColonist(colonists,selection.ids,cycle==='NextColonist');
    if(target!==undefined){event.preventDefault();selectPawn(target);}
    return;
  }
  if(!nativeUi&&keyBound('Command_ColonistDraft',event)&&selection.ids.size){event.preventDefault();if(!event.repeat)toggleDraft(snapshot?.pawns.filter(p=>selection.ids.has(p.id)&&isColonist(p)&&!p.prisoner)??[],c=>void attempt(async()=>{await client.command(c);renderState();}));return;}
  if(!snapshot)return;
  const turn=boundAmong(['Designator_RotateLeft','Designator_RotateRight'],event);
  if(turn&&rotatableTools.has(currentTool)){event.preventDefault();rotatePlacement(turn==='Designator_RotateLeft'?-1:1);return;}
  const drawStyle=boundAmong(['Designator_PreviousDrawStyle','Designator_NextDrawStyle'],event);
  if(drawStyle&&toolDrawStyleCategory(currentTool)&&!rotatableTools.has(currentTool)){event.preventDefault();if(!event.repeat)advanceDrawStyle(drawStyle==='Designator_PreviousDrawStyle'?-1:1);return;}
  if(!event.code||currentPanel!==null||currentTool!=='select'||event.repeat)return;
  // A gizmo shortcut follows the same control as its click, including groups.
  if(nativeUi?nativeUi.activateGizmoHotKey(event.code):activateMapGizmoShortcut(physicalLetter(event)??''))event.preventDefault();
});
client.onError = message => notify(message, true);
client.onOperationProgress = progress => {
  if(progress.type==='load'&&progress.stage!=='planet'&&progress.stage!=='map')reportLaunch(progress.stage,progress.completed,progress.total);
  else if(progress.type==='world-draft-start')reportLaunch(progress.stage==='map'||progress.stage==='planet'?'map':progress.stage,progress.completed,progress.total,progress.phase);
};
client.onRequestStatus = status => {
  if (status.state === 'waiting') waitingRequests.set(status.id, status.message ?? 'La simulation tarde à répondre.');
  else waitingRequests.delete(status.id);
  if(status.state==='settled'&&['world-draft-generate','world-draft-start','world-draft-cancel'].includes(status.type))resumeNativeShipPreparation298();
  groupUI.setRequestStatus(status);
  updateIncident(); syncStorageButtons();
};
client.onFault = () => {
  groupUI.setSimulationStopped('La simulation est arrêtée. Les derniers états confirmés restent consultables.');
  session.markSimulationStopped(); simulationStopped = true; currentSpeed = 0; menuResumeSpeed = undefined;
  frontMenu.setHasGame(false);
  audio.reset();
  renderer?.stopPresentation();
  updateIncident(); syncStorageButtons();
};
function receiveMainSnapshot(world: World, cost: number, speed: number, replaced: boolean, motion?: PawnTrack[], coreInput297?:object): void {
  if (!replaced && soundEnabled && (world.quests || world.tradeRequests284))
    for (const cue of questOutcomeCues(world, snapshot)) audio.playInterface(cue);
  latestCoreFullInput297=coreInput297;latestCorePhaseInput297=undefined;
  nativePublicationRevision++;if(replaced)clearNativeEnvironmentStats(true);
  if(replaced)firstGesturesLearning?.cancelPending();
  campaignOnly=undefined;shell.classList.remove('campaign-only');
  if(replaced){hoveredCell=null;hoverReadoutLayout?.reset();}
  if(replaced){nativeHudHiddenInspectorKey=undefined;campaignPresentationEpoch++;}
  if (replaced) {audio.reset();foliageAmbience.reset();continuousStructureCensus.reset();lastAudioCamera=undefined;lastAudioSourceFocus={x:Infinity,z:Infinity};lastAudioSourceHeight=NaN;}
  const speedChanged=currentSpeed!==speed;
  if(speed>0)deferredResumeGuard.confirm(false);
  const role=(p:Pawn|undefined)=>p?p.prisoner?'prisoner':isColonist(p)?'colonist':'other':'absent';
  const roleChanged=selectedPawn!==undefined&&role(snapshot?.pawns.find(p=>p.id===selectedPawn))!==role(world.pawns.find(p=>p.id===selectedPawn));
  let zoneAnchorChanged=false;
  if(!replaced&&selectedObject?.kind==='stockpile'&&!world.stockpiles.some(cell=>cell.id===selectedObject!.id)){
    const old=snapshot?.stockpiles.find(cell=>cell.id===selectedObject!.id);
    const replacement=old?stockpileCellsByZoneId(world,stockpileZoneId(old))[0]:undefined;
    if(replacement){selectedObject={kind:'stockpile',id:replacement.id};selectedObjects=[selectedObject];selectedCell={x:replacement.x,z:replacement.z};renderer?.setSelectedObject(selectedObject);zoneAnchorChanged=true;}
  }
  if(!replaced&&selectedObject?.kind==='resource'&&!world.resources.some(r=>r.id===selectedObject!.id)){
    const tree=world.piles.find(p=>p.owner.type==='ground'&&isMinifiedTree(p)&&p.innerResource.id===selectedObject!.id);
    if(tree&&tree.owner.type==='ground'){selectedObject={kind:'pile',id:tree.id};selectedObjects=[selectedObject];selectedCell={x:tree.owner.x,z:tree.owner.z};renderer?.setSelectedObject(selectedObject);zoneAnchorChanged=true;}
  }
  if(currentTool==='replant-tree'&&replantPileId!==undefined&&!world.piles.some(p=>p.id===replantPileId&&p.owner.type==='ground'&&isMinifiedTree(p)&&!p.plantPack.pendingExpiry))applyTool('select');
  const previousSpeed=currentSpeed;
  latestFoodReadability=undefined;snapshot=world;bindScenarioStats655(world);stepMs=cost;currentSpeed=speed;latestMotion=motion;session.hasWorld=true;frontMenu.setHasGame(true);
  if(planetDestroyed655(world)&&!replacingWorld)showPlanetImpact655();
  syncArchitectAvailability(replaced);
  let objectGroupChanged=false;
  if(!replaced&&selectedObjects.length>1){
    const cells=mapObjectGroupCells(world,selectedObjects),remaining=selectedObjects.filter((_,i)=>cells[i]!.length>0);
    if(remaining.length!==selectedObjects.length){const first=remaining[0]?selectedObjects.indexOf(remaining[0]):-1;selectedObjects=remaining;selectedObject=remaining[0];selectedCell=first>=0?cells[first]?.[0]:undefined;renderer?.setSelectedObjects(remaining);objectGroupChanged=true;}
  }
  if(soundEnabled)foliageAmbience.adopt(world,true);
  syncMapMusic(world, replaced);
  const changed=replaced||[...selection.ids].some(id=>!world.pawns.some(p=>p.id===id)&&!world.wildlife?.animals.some(a=>a.id===id)&&!world.mechanoids?.some(m=>m.id===id))||!!selectedObject&&!mapObjectExists(world,selectedObject);
  if(changed){selection.clear();selectedPawn=undefined;selectedCell=undefined;selectedObject=undefined;selectedObjects=[];renderer?.setSelectedObject(undefined);orderMenu.close();rebuildInspector();}
  else if(roleChanged||zoneAnchorChanged||objectGroupChanged){orderMenu.close();rebuildInspector();}
  const deferCalmFull297=isCorePhysicalSchema297(Number(world.schemaVersion))&&!replaced&&!speedChanged&&speed>0&&!client.hasPendingPresentationRequests;
  const followEnded=renderer?.reconcileFollowPawn(world,replaced);
  renderer?.setWorld(world,replaced,speed,motion,true,coreInput297,deferCalmFull297);
  syncAudioSources(world);
  if(changed)renderer?.setSelectedPawns(selection.ids);
  updateMapHover();
  if(speed===0&&world.phaseCore297===9)openDueChoice390(replaced?0:previousSpeed);
  snapshotHud.request(changed||roleChanged||speedChanged||!!followEnded);
}
function renderCampaignOnly():void {
 if(nativeUi){refreshNativeUi();return;}
 const state=campaignOnly;if(!state)return;caravanEncounterDialog261.update(state);shell.classList.add('campaign-only');
 // A confirmed globe-only campaign does not create a terrain renderer. It
 // must still finish the initial loading presentation and accept real input.
 el('loading')?.remove();
 const minute=Math.floor(state.civilTick%TICKS_PER_DAY*1440/TICKS_PER_DAY);el('campaign-clock').textContent=`Temps de campagne · jour ${1+Math.floor(state.civilTick/TICKS_PER_DAY)} · ${String(Math.floor(minute/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`;el('fps-counter').textContent='— FPS';
 el('pause-banner').hidden=currentSpeed!==0;
 for(const button of document.querySelectorAll<HTMLButtonElement>('[data-speed]')){const active=Number(button.dataset.speed)===currentSpeed;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}
 statusAlerts.updateCampaign(state);mapJumpTo.update(readJumpToEntries(state));questUI.updateCampaign(state);
 if(currentPanel==='world')refreshWorldPanels(state);
}
function receiveMainCampaignOnly(summary:CampaignSummary,cost:number,speed:number,replaced:boolean):void {
 firstGesturesLearning?.cancelPending();
 clearNativeEnvironmentStats(true);nativePublicationRevision++;
 const hadMap=!!snapshot;if(replaced||hadMap){nativeHudHiddenInspectorKey=undefined;campaignPresentationEpoch++;}
 if(hadMap||replaced){renderer?.dispose();renderer=undefined;audio.reset();foliageAmbience.reset();continuousStructureCensus.reset();latestMotion=undefined;latestCoreFullInput297=latestCorePhaseInput297=undefined;hoveredCell=null;hoverReadoutLayout?.reset();selection.clear();selectedPawn=undefined;selectedCell=undefined;selectedObject=undefined;selectedObjects=[];orderMenu.close();startingArrivalUI.reset();}
 const previousSpeed=currentSpeed;
 snapshot=undefined;latestFoodReadability=undefined;campaignOnly=summary;stepMs=cost;currentSpeed=speed;if(speed>0)deferredResumeGuard.confirm(false);session.hasWorld=true;frontMenu.setHasGame(true);
 music.setMood('mapless');
 if(worldTab==='individual')worldTab='maps';if(currentPanel!=='menu'&&currentPanel!=='world'&&currentPanel!=='quests')setPanel('world');
 if(!frontMenu.isOpen())shell.hidden=false;renderCampaignOnly();syncStorageButtons();
 if(speed===0&&summary.phaseCore297===9)openDueChoice390(replaced?0:previousSpeed);
}
function receiveMainAudioCues(cues: readonly AudioCue[]): void {
  if (soundEnabled) audio.ingestCues(cues);
}
function updateIncident(): void {
  if(launchProgress&&!simulationStopped&&!graphicsFault){if(incidentPanel)incidentPanel.hidden=true;paintLaunch();return;}
  if(nativeUi){
    if(!simulationStopped&&!graphicsFault&&!waitingRequests.size){
      if(nativeWindows.pages.some(page=>page.id==='native-incident')){nativeWindows.remove('native-incident');refreshNativeUi();}
      return;
    }
    nativeUi.setWorldVisible(!!renderer&&!!snapshot);
    nativeWindows.current={id:'native-incident',windowLayer:'super',title:simulationStopped?'Simulation arrêtée':graphicsFault?'Affichage interrompu':'Opération en attente',modal:true,closable:false,
      rows:[{id:'native-incident-message',label:simulationStopped?'Le dernier tick peut être incomplet. Vos sauvegardes sont conservées.':graphicsFault?graphicsMessage:'La commande peut avoir été appliquée ; son résultat et sa récupération restent en attente.'}],
      actions:[{id:'native-incident-home',label:'Charger une colonie',disabled:graphicsRecovering||replacingWorld||session.busy,onActivate:()=>openFront('load')},
        ...(graphicsFault&&!simulationStopped?[{id:'native-incident-retry',label:'Rétablir l’affichage',onActivate:()=>prepareWorld()}]:[]),
        ...(waitingRequests.size?[{id:'native-incident-stop',label:'Arrêter la simulation',onActivate:()=>client.stop()}]:[])]};
    presentNativeWindows(nativeWindows.current);return;
  }
  const visible = simulationStopped || graphicsFault || waitingRequests.size > 0;
  if (!incidentPanel && !visible) return;
  if (!incidentPanel) {
    incidentPanel = document.createElement('section');
    incidentPanel.id = 'game-incident'; incidentPanel.setAttribute('role', 'alert');
    incidentPanel.style.cssText = 'position:fixed;z-index:10000;top:20px;left:50%;transform:translateX(-50%);max-width:560px;padding:20px;background:#fff8ec;color:#292b31;border:2px solid #cda598;border-radius:12px;box-shadow:0 8px 28px #0005';
    incidentPanel.innerHTML = '<strong></strong><p></p><button id="retry-display">Recréer l’affichage</button> <button id="incident-colonies">Charger ou créer une colonie</button> <button id="stop-unanswered">Arrêter la simulation</button>';
    document.querySelector('#app')!.append(incidentPanel);
    el('retry-display').onclick = () => { void attempt(async () => {
      if (graphicsRecovering || replacingWorld || session.busy || simulationStopped) return;
      graphicsRecovering = true; updateIncident(); syncStorageButtons();
      try { await prepareWorld(); }
      finally { graphicsRecovering = false; updateIncident(); syncStorageButtons(); }
    }); };
    el('incident-colonies').onclick = () => { frontMenu.showHome(session.hasWorld && !simulationStopped); incidentPanel!.hidden = true; syncStorageButtons(); };
    el('stop-unanswered').onclick = () => client.stop();
  }
  incidentPanel.hidden = !visible;
  incidentPanel.querySelector('strong')!.textContent = simulationStopped ? 'Simulation arrêtée' : graphicsFault ? 'Affichage interrompu' : 'Opération en attente';
  incidentPanel.querySelector('p')!.textContent = simulationStopped
    ? 'Le dernier tick peut être incomplet. Vos sauvegardes sont conservées. Chargez une copie validée ou créez une colonie pour reprendre.'
    : graphicsFault ? `${graphicsMessage} La colonie est conservée et mise en pause avant la reprise de l’affichage.`
    : 'La simulation tarde à répondre. La commande peut avoir été appliquée ; son résultat et la copie de récupération restent en attente. Vous pouvez attendre ou arrêter la simulation et recharger une copie validée.';
  el<HTMLButtonElement>('retry-display').hidden = !graphicsFault || simulationStopped;
  el<HTMLButtonElement>('retry-display').disabled = graphicsRecovering || replacingWorld || session.busy;
  el<HTMLButtonElement>('incident-colonies').hidden = !simulationStopped && !graphicsFault;
  el<HTMLButtonElement>('incident-colonies').disabled = graphicsRecovering || replacingWorld || session.busy;
  el<HTMLButtonElement>('stop-unanswered').hidden = waitingRequests.size === 0;
}

async function handleGraphicsFailure(message: string): Promise<void> {
  const alreadyFailed = graphicsFault;
  graphicsFault = true; graphicsMessage = message;
  const failed = renderer; renderer = undefined; failed?.dispose(); notifyMainAdmissionAvailability(); audio.reset();
  if (alreadyFailed) { updateIncident(); syncStorageButtons(); return; }
  graphicsRecovering = true;
  updateIncident(); syncStorageButtons();
  try { if (snapshot && !simulationStopped) await client.setSpeed(0); }
  catch (error) { notify(error instanceof Error ? error.message : String(error), true); }
  finally { graphicsRecovering = false; updateIncident(); syncStorageButtons(); }
}

function prepareWorld(): Promise<void> {
  if(!presentationPreparation){presentationPreparation=prepareWorldSafely().finally(()=>{presentationPreparation=undefined;nativeUi?.notifyCountdownFrameEligibility298();});nativeUi?.notifyCountdownFrameEligibility298();}
  return presentationPreparation;
}
async function prepareWorldSafely(): Promise<void> {
 for(;;){
  const epoch=campaignPresentationEpoch;
  try {
    await prepareWorldView();
    // Automatic entry can replace the map while its first renderer warms up.
    // The same preparation promise must finish the latest confirmed view.
    if(epoch!==campaignPresentationEpoch){
      if((client.hasActiveMap&&snapshot)||campaignOnly)continue;
      return;
    }
    // The fatal callback may have retired this renderer during warmup.
    if(client.hasActiveMap&&(!renderer||renderer.fatalError))throw new Error(renderer?.fatalError||graphicsMessage||'La préparation de l’affichage a été interrompue.');
    graphicsFault = false; graphicsMessage = ''; updateIncident();
  } catch (error) {
    if(epoch!==campaignPresentationEpoch){
      if((client.hasActiveMap&&snapshot)||campaignOnly)continue;
      return;
    }
    if(!client.hasActiveMap){if(campaignOnly)renderCampaignOnly();return;}
    await handleGraphicsFailure(error instanceof Error ? error.message : String(error));
    throw error;
  }
  return;
 }
}
async function prepareWorldView(): Promise<void> {
  if(campaignOnly&&!client.hasActiveMap){shell.hidden=false;worldTab='maps';setPanel('world');renderCampaignOnly();return;}
  if (!snapshot) throw new Error('Aucune colonie à afficher.');
  shell.hidden=false;
  const epoch=campaignPresentationEpoch;
  const hasAuthority=()=>epoch===campaignPresentationEpoch&&client.hasActiveMap&&!!snapshot;
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  if(!hasAuthority()){if(campaignOnly)renderCampaignOnly();return;}
  if (!renderer) {
    launchTimeline.push({stage:'renderer',at:performance.now()});
    if(launchProgress){reportLaunch('renderer');await yieldToPaint();if(!hasAuthority()){if(campaignOnly)renderCampaignOnly();return;}}
    const created=await takeRenderer();
    if(!hasAuthority()){created.dispose();if(campaignOnly)renderCampaignOnly();return;}
    renderer=created;
    renderer.setActionGaugePalette(NATIVE_INK.gaugeBack,NATIVE_INK.gaugeMood);
    renderer.setDioramaEnabled(dioramaEnabled);
    renderer.setRoomEnabled(roomEnabled);
    renderer.setDecorOcclusion(decorOcclusionPreference);
    renderer.setLightingSettings(lightingSettings);
    renderer.setShadowSettings(shadowSettings);
    renderer.setAnimationSettings(animationSettings);
    renderer.onFatalError = message => { if(renderer===created&&client.hasActiveMap&&snapshot)void handleGraphicsFailure(message); };
    renderer.onCompatibilityWarning = message => notify(message, true);
    renderer.setTexturesEnabled(texturesEnabled);
    if(nativeUi){renderer.setWallCutaway(wallCutaway);renderer.setFoliageVisible(foliageVisible);renderer.setRoofsVisible(nativeRoofsVisible);renderer.setZonesVisible(nativeZonesVisible);if(nativePerspective)renderer.toggleCameraMode();}
    renderer.setDesignationMinCellPixels(designationIconThreshold);
    renderer.setItemLabelMinCellPixels(itemLabelThreshold);
    renderer.setBedOwnerLabelsVisible(nativeBedOwnersVisible);
    renderer.setJournalBubblesEnabled(journalBubblesEnabled);
    renderer.onAudioFrame = view => {
      lastAudioCamera=view.camera;
      audio.updateCamera(view.camera);
      const pose=listenerPose(view.camera);
      if (soundEnabled && snapshot && !document.hidden &&
        (Math.hypot(pose.x-lastAudioSourceFocus.x,pose.z-lastAudioSourceFocus.z)>=4 ||
          !Number.isFinite(lastAudioSourceHeight) || Math.abs(pose.y-lastAudioSourceHeight)>=(view.camera.mode==='perspective'?2:Math.min(2,pose.y*.08))))
        syncAudioSources(snapshot,view.camera);
      audio.update({ presentedTick: view.tick, paused: view.paused || frontMenu.isOpen() || replacingWorld, hidden: document.hidden, speed: currentSpeed });
    };
    renderer.onSelection=gesture=>{if(utilityTarget416){pickUtilityTarget416(gesture.ids.length===1?gesture.ids[0]:undefined);return;}if(shootingControls.active){const targetId=gesture.ids.length===1?gesture.ids[0]:undefined;if(targetId!==undefined&&snapshot){const type=shootingControls.mode!,world=snapshot,pawnIds=selectedAttackPawns(world,type,targetId).map(p=>p.id);shootingControls.cancel();renderState();if(pawnIds.length)void attempt(async()=>{const direct:Command={type,pawnIds,targetId};for(const command of personalOrderCommands378(world,direct,gesture.additive))await client.command(command);renderState();});}return;}selectPawns(gesture);};
    renderer.onObjectSelection=selectObjects;
    renderer.onHover=cell=>{hoveredCell=cell;if(cell)hoverReadoutLayout?.resume();updateMapHover(true);};
    renderer.onCarpetEyedropper=cell=>{if(!snapshot||replacingWorld||frontMenu.isOpen())return;const floor=carpetEyedropper(snapshot,currentTool,cell);if(!floor){audio.playInterface('ui.reject');return;}if(floor!==currentTool)applyTool(floor);};
    renderer.onInteractionCancel=reason=>{if(reason!=='presentation')cancelNativeOrderPage();orderMenu.close();};
    renderer.onContext=(cell,x,y,queue,targetId)=>{
      if(utilityTarget416){utilityTarget416=undefined;renderState();return;}
      if(podTarget658){endPodTarget658();return;}
      if(mortarTarget404!==undefined){mortarTarget404=undefined;renderState();return;}
      if(shootingControls.active){shootingControls.cancel();renderState();return;}if(!snapshot||replacingWorld||frontMenu.isOpen())return;
      if(nativeUi){
        const epoch=session.generation,mapEpoch=campaignPresentationEpoch;let ownedPage:NativePage|undefined;
        void nativeOrderPage(snapshot,[...selection.ids],cell,x,y,queue,targetId,
          {orderOptions:client.orderOptions,command:client.command,currentWorld:()=>snapshot,currentSelectedPawnIds:()=>[...selection.ids],report:notify,
            isCurrent:()=>session.generation===epoch&&campaignPresentationEpoch===mapEpoch&&!replacingWorld&&!frontMenu.isOpen()&&
              (!ownedPage||(ownedPage.floatMenu?nativeUi!.isFloatMenuCurrent(ownedPage):nativeWindows.current===ownedPage)),
            close:()=>{
              const page=ownedPage;ownedPage=undefined;
              if(page?.floatMenu){nativeUi?.hideFloatMenu(page);return;}
              if(page&&nativeWindows.current===page){nativeWindows.current=undefined;refreshNativeUi();}
            }},
          page=>{
            const previous=ownedPage;
            if(page.floatMenu){
              if(!previous?.floatMenu)audio.playInterface('ui.float-menu-open');
              const close=page.onClose;
              page={...page,onClose:()=>{audio.playInterface('ui.float-menu-cancel');close?.();}};
            }
            ownedPage=page;
            if(page.floatMenu){
              if(previous&&!previous.floatMenu&&nativeWindows.current===previous){nativeWindows.current=undefined;refreshNativeUi();}
              nativeUi!.showFloatMenu(page);
            }else{
              // A confirmation owns the ordinary modal slot; retire only the
              // visual float layer without cancelling the order's session.
              if(previous?.floatMenu)nativeUi!.hideFloatMenu(previous);
              nativeWindows.current=page;presentNativeWindows(page);
            }
          }).catch(error=>notify(String(error),true));return;
      }
      const selected=snapshot.pawns.filter(p=>selection.ids.has(p.id)&&isColonist(p)&&!p.prisoner);if(selected.some(p=>p.draft))void orderMenu.openTactical(snapshot,new Set(selected.map(p=>p.id)),cell,x,y,queue,targetId);else void orderMenu.open(snapshot,selection.ids,cell,x,y,queue);
    };
    renderer.onArea = (action,from,to,cells)=>{
      if(action!=='uninstall'){designateArea(action,from,to,cells);return;}
      if(!snapshot||replacingWorld||frontMenu.isOpen())return;
      const commands=uninstallStrokeTargets(snapshot,{from,to}).commands,generation=session.generation,epoch=campaignPresentationEpoch;
      if(!commands.length){audio.playInterface('ui.reject');return;}
      void attempt(async()=>{
        for(const command of commands){
          if(session.generation!==generation||campaignPresentationEpoch!==epoch||replacingWorld)return;
          await client.command(command);
        }
      });
    };
    renderer.onAllowedAreaPaint=(enabled,from,to,cells)=>{if(allowedAreaEditId!==undefined)paintAllowedArea(allowedAreaEditId,enabled,from,to,cells);};
    // Core DesignatorManager: a right click only deselects the designator; the
    // Architect or palette and the selection stay.
    renderer.onExitOrder=()=>{if(devArmed){devArmed=undefined;devPanelHost.rebuild();return;}if(currentTool!=='select')audio.playInterface('ui.cancel-mode');applyTool('select');};
    // Core MainTabsRoot.HandleLowPriorityShortcuts: a right click on the map with
    // nothing selected toggles the Architect.
    renderer.onSecondaryClick=()=>{
      if(!snapshot||replacingWorld||frontMenu.isOpen()||shootingControls.active||currentTool!=='select'||selection.ids.size||selectedObjects.length||selectedCell!==undefined)return false;
      void attempt(()=>switchPanel(currentPanel==='architect'?null:'architect'));return true;
    };
    renderer.onMiddleClick=()=>{if(rotatableTools.has(currentTool))rotatePlacement(1);};
    renderer.multiGotoPawns=()=>{const world=snapshot;return world&&!shootingControls.active&&!devArmed?draftedPawns(world.pawns.filter(p=>selection.ids.has(p.id))).length:0;};
    // Core MultiPawnGotoController: each drafted colonist, in selection order, goes
    // near its point of the dragged line.
    renderer.onMultiGoto=(from,to)=>{
      const world=snapshot;if(!world||replacingWorld||frontMenu.isOpen())return;
      const order=[...selection.ids],pawns=draftedPawns(world.pawns.filter(p=>selection.ids.has(p.id)&&isColonist(p)&&!p.prisoner)).sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
      const roots=gotoLineRoots(from,to,pawns.length),generation=session.generation,epoch=campaignPresentationEpoch;
      audio.playInterface('ui.click');
      void attempt(async()=>{
        let refusal:unknown;
        for(const [index,pawn] of pawns.entries()){
          if(session.generation!==generation||campaignPresentationEpoch!==epoch||replacingWorld||simulationStopped||graphicsFault)return;
          try{await client.command({type:'draft-move',pawnIds:[pawn.id],target:roots[index]!,queue:false});}
          catch(error){refusal??=error;}
        }
        renderState();
        if(refusal)throw refusal;
      });
    };
    renderer.edgeScrollBlocked=(x,y)=>nativeUi?.pointerOverWindow(x,y)??!!document.elementFromPoint(x,y)?.closest('.management-panel,dialog,#inspector');
    renderer.setCameraControls(cameraControls);
    renderer.onPortraitsInBox=(left,top,right,bottom)=>nativeUi?.portraitsInBox(left,top,right,bottom)??[];
    renderer.onBuildLine = (kind, from, to, material, cells) => {
      if (!snapshot || replacingWorld || frontMenu.isOpen()) return;
      void attempt(async () => {
        const response = await client.command({ type:'build-line', kind, from, to, ...cells?{cells}:{}, ...(material ? { material } : {}) });
        const result = JSON.parse(response!) as { affected:number; skipped:number };
        notify(`${result.affected} plan(s) ${(kind==='power-conduit'||kind==='waterproof-conduit'||kind==='hidden-conduit')?'de câble':kind==='fence'?'de clôture':kind==='wall'?'de mur':'de défense'} créé(s)${result.skipped ? ` · ${result.skipped} case(s) ignorée(s)` : ''}.`,false,cellNotificationTarget('construction',from));
      });
    };
    renderer.onAreaPreview = () => {
      el('area-feedback').hidden = true;
    };
  }
  if(launchProgress){reportLaunch('world');await yieldToPaint();}
  const activeRenderer=renderer,activeWorld=snapshot;
  if(!activeRenderer||!activeWorld||!hasAuthority()){if(campaignOnly)renderCampaignOnly();return;}
  const admit=()=>{
    launchTimeline.push({stage:'world',at:performance.now()});
    activeRenderer.setWorld(activeWorld, true, currentSpeed, latestMotion,true,latestCoreFullInput297);
    launchTimeline.push({stage:'prepare',at:performance.now()});
    if(launchProgress){reportLaunch('surfaces');activeRenderer.preparationProgress.observer=step=>{if(step.stage!=='first-frame'&&step.stage!=='renderer'&&step.stage!=='world')reportLaunch(step.stage,step.completed,step.total);};}
    if(latestCorePhaseInput297)activeRenderer.setCorePhase297(latestCorePhaseInput297);
    if(activeRenderer.compatibilityWarning)notify(activeRenderer.compatibilityWarning,true);
    syncAudioSources(activeWorld);
  };
  try{
    if(launchProgress&&nativeUi)await activeRenderer.prepareLaunchWorld(admit);
    else {admit();await activeRenderer.preparePresentation();}
  }
  catch(error){if(hasAuthority())throw error;}
  if(renderer!==activeRenderer||!hasAuthority()){activeRenderer.dispose();if(renderer===activeRenderer)renderer=undefined;if(campaignOnly)renderCampaignOnly();return;}
  activeRenderer.preparationProgress.observer=undefined;
  // The World page's globe geometry takes about a second to build: do it
  // behind the loading screen rather than at the page's first opening.
  if(launchProgress&&nativeUi&&activeWorld.planet?.revision===3)try{const geography=planetGeography256(activeWorld.planet);prewarmNativeGlobe(geography.surface,geography.roads);}catch{/* The page prepares it when first shown. */}
  launchTimeline.push({stage:'prepared',at:performance.now()});
  el('loading')?.remove(); renderState();
  launchTimeline.push({stage:'rendered-state',at:performance.now()});
}
async function start() {
  shell.hidden=true; frontMenu.showHome(false);
  frontMenu.setBusy(true, 'Lecture des sauvegardes…');
  try { await session.initializeStorage();saveStorageReady=true;saveManager?.refresh(); }
  finally { frontMenu.setBusy(false); }
  if (import.meta.env.DEV && params.has('e2e')) Object.defineProperty(window, '__lisiere', { value: {
    get world() { return structuredClone(snapshot); }, get tick() { return campaignState()?.tick ?? 0; }, get campaign() { const state=campaignState();return state?structuredClone(campaignUIFacts(state)):undefined; },get hasActiveMap(){return client.hasActiveMap;}, get backend() { return renderer?.backend; },
    get nativeUi(){return nativeUi?.diagnostics();},
    get intro(){return renderer?.introState??null;},
    get arrivalClock(){return renderer?.arrivalClockForDiagnostics??null;},
    skipIntro:()=>{renderer?.stopIntroCinematic();},
    // Diagnostics only: 0 freezes the intro clock; seekIntro steps it forward deterministically.
    get introTimeScale(){return renderer?.introTimeScale??1;},
    set introTimeScale(value:number){if(renderer)renderer.introTimeScale=Math.max(0,Number(value)||0);},
    seekIntro:(seconds:number)=>{renderer?.seekIntroForDiagnostics(seconds);return renderer?.introState??null;},
    saveNow:()=>attempt(save),loadNow:()=>attempt(()=>load()),
    get renderStats(){return renderer?{...renderer.stats}:undefined;},get speed(){return currentSpeed;},
    get busy(){return session.busy||replacingWorld||graphicsRecovering;},
    get audio() { return { loadedCount: audio.loadedCount, availableSounds: audio.availableSounds, decodedMemory: audio.decodedMemory, music: music.diagnostics }; },
    saveRepository,
    get incident() { return { simulationStopped, graphicsFault, waiting: waitingRequests.size }; },
    failGraphics: (message = 'Incident graphique de contrôle') => renderer?.reportFailure(message),
    loseGraphicsDevice: () => renderer?.requestDeviceLossForDiagnostics() ?? false,
    stopSimulation: () => client.stop('Arrêt de contrôle de la simulation.'),
    projectCell: (x: number,z: number) => renderer!.projectCell(x,z),
    projectPawn: (id:number) => renderer?.screenPawns().find(pawn=>pawn.id===id),
    /** Outline of a rectangle of cells (future tutorial), presentation only. */
    setMapOutline: (rect:{x:number;z:number;width:number;height:number}|null) => { renderer?.setMapOutline(rect); return renderer?.mapOutlineRect ?? null; },
  } });
  syncStorageButtons();
  if (!diagnosticStart) return;
  frontMenu.setBusy(true, 'Préparation du scénario de diagnostic…');
  try {
    const seedText=params.get('seed'), seed=seedText===null?42:Number(seedText), size=Number(params.get('size'));
    if(seedText!==null&&(!/^\d{1,10}$/.test(seedText)||!Number.isInteger(seed)||seed<0||seed>4294967295))throw new Error('Graine invalide dans cette adresse.');
    const scenario=params.get('scenario')!;
    if(!Object.hasOwn(SCENARIOS,scenario))throw new Error('Scénario inconnu dans cette adresse.');
    el<HTMLSelectElement>('world-scenario').value=scenario; updateScenarioDescription();
    await replaceColony(() => session.create(seed,[32,...MAP_SIZE_PRESETS].includes(size)?size:DEFAULT_MAP_SIZE,scenario as ScenarioId), undefined, true);
    if(!introCinematicActive)await changeSpeed(1);
  } catch(error) { frontMenu.showError(error instanceof Error?error.message:String(error)); }
  finally { frontMenu.setBusy(false); syncStorageButtons(); }
}
const metricsInterval = setInterval(() => {
  void autosaveScheduler.poll(performance.now(),{
    generation:session.generation,tick:campaignState()?.tick??0,
    playing:!!campaignState()&&currentSpeed>0&&!document.hidden&&!frontMenu.isOpen()&&!graphicsFault&&!simulationStopped,
    available:session.hasWorld&&!session.busy&&!replacingWorld&&!waitingRequests.size&&!graphicsFault&&!simulationStopped,
  },async()=>{
    const saving=session.autosave();syncStorageButtons();
    try{await saving;}finally{syncStorageButtons();}
  },error=>notify(`Autosauvegarde échouée : ${error instanceof Error?error.message:String(error)}. Les autres copies sont conservées ; vous pouvez exporter la partie.`,true));
  if (!renderer) return;
  if(nativeHud&&snapshot)nativeHud.update(snapshot,currentSpeed,renderer.stats.fps);
  syncNativeLetters();
  el('fps-counter').textContent = renderer.stats.fps > 0 ? `${Math.round(renderer.stats.fps)} FPS` : '— FPS';
  if (!el('metrics').hidden) {
    const sound = audio.diagnostics;
    const soundState = !soundEnabled ? 'coupé' : soundVolume === 0 ? 'volume 0'
      : sound.state === 'running' ? 'actif' : sound.state === 'suspended' ? 'suspendu' : sound.state;
    const song = music.diagnostics;
    el('metrics').textContent = `${renderer.backend} · ${renderer.stats.frameMs.toFixed(1)} ms/image · p95 ${renderer.stats.frameP95.toFixed(1)} ms · simulation ${stepMs.toFixed(2)} ms/tick · son ${soundState}, ${sound.loaded} MP3, ${sound.playedOneShots} effets, dernier ${sound.lastKind ?? '—'} · musique ${song.state}${song.track ? ` (${song.track})` : ''}`;
  }
}, 1000);
window.addEventListener('pagehide', event => { learningRuntime?.flush(); if (event.persisted) return; clearInterval(metricsInterval);nativeLocalTrade?.dispose();nativeFactionComms298?.dispose();nativeSaveManager?.dispose();nativeHud?.dispose();nativeShipTerminal298?.dispose();nativeUi?.dispose(); client.dispose(); audio.dispose(); music.dispose(); renderer?.dispose(); saveRepository.close(); });
mainAdmissionCanFrame=()=>renderer instanceof MainColonyRenderer&&renderer.admissionFrameReady&&!presentationPreparation&&!replacingWorld&&!simulationStopped&&!graphicsFault&&!graphicsRecovering&&!frontMenu.isOpen()&&!document.hidden;
if(nativeMode){
  // Compatibility bookkeeping is detached after bootstrap. No legacy control
  // remains in the active page or supplies native input, layout or values.
  for(const node of document.querySelectorAll<HTMLElement>('#app [id],body > dialog[id]'))legacyElements.set(node.id,node);
  for(const child of [...shell.children])if(child.id!=='viewport')child.remove();
  for(const child of [...document.querySelector('#app')!.children])if(child!==shell)child.remove();
  for(const dialog of document.querySelectorAll('body > dialog'))dialog.remove();
}
void start().catch(error => { frontMenu.showError(error instanceof Error ? error.message : String(error)); });
