import {cameraDollyDirection} from '../ui/physical-keys';
import {EDGE_SCROLL} from './camera-edge-scroll';
import {canFollowPawn} from './pawn-camera-follow';
import {registeredMapId} from '../sim/world-map-context';
import {MapLabelBatch} from './MapLabelBatch';
import {dragMeasures,dragShowsSideLengths} from './drag-measurements';
import {isCorePhysicalSchema297} from '../sim/physical-schema-297.ts';
import {readNativeCorePhaseInput297} from '../bridge/native-clone-resident';
import {readResidentCollectionChanges379,readResidentCollectionDirectory379} from '../bridge/resident-collection-changes-379';
import {coreResidentRevision297} from '../bridge/core-phase-projection-297';
import type {CorePhaseTypedProjection297,CorePhaseAnchor297,CoreActorScene297,CoreHumanPose297,CoreDoorPatch297,CorePilePatch297} from '../bridge/core-phase-projection-297';
import {canRetainOpaqueWorld435,OwnedOpaqueRevisions435} from './OwnedOpaqueRevisions435';
import {DrawPreparationShortcut} from './DrawPreparationShortcut';
import {createOwnedMaterialResources435} from './OwnedMaterialResources435';
import {ownActorPlaybackWorld435,isActorPlaybackWorld435} from './ActorPlayback435';
import {ConfirmedStrikeRosters} from './actor-motion-accents';
import {StaticSceneCompiler435} from './StaticSceneCompiler435';
import type {SceneApplicationContext} from './SceneApplicationContext';
import {PhaseJobRows297} from './PhaseJobRows297';
import{createSurfaceMaterial}from'./SurfaceMaterials';
import {GraphicsStyleContext,currentGraphicsStyle} from './graphics-style';
import {normalizeGraphicsStylePreferences,graphicsStylePipelineKey,type GraphicsStylePreferences} from '../ui3d/native-preferences';
import {createGraphicsStyleComparison,type GraphicsStyleComparisonContext,type GraphicsStyleComparisonResult,type GraphicsComparisonMetadata} from './graphics-style-comparison';
import {knownPosition256} from '../ui/exploration-readers-256';
import {PawnJournalBubbles} from './PawnJournalBubbles';
import {knownCell256,UNDISCOVERED_CELL_LABEL_256} from '../sim/exploration-visibility-256';
import {opaqueGroundExplorationMaterial256} from './ExplorationMask256';
import {replantTreeReason,isMinifiedTree} from '../sim/tree-transfer';
import { AllowedAreaLayer } from './AllowedAreaLayer';
import { DioramaLayer } from './DioramaLayer';
import { DioramaAtmosphere } from './diorama-atmosphere';
import { RoomLayer } from './RoomLayer';
import { parseLightingSettings, type LightingSettings } from './lighting-settings';
import { DecorOcclusion } from './decor-occlusion';
import { DeepResourceLayer } from './DeepResourceLayer';
import {HiddenConduitOverlay382} from './HiddenConduitOverlay382';
import {isElectrical} from '../sim/power-rules';
import { AreaPreviewLayer,AREA_PREVIEW_OFFSET } from './AreaPreviewLayer';
import {OrderTargetIndex} from './order-target-index';
import {OrderTargetPreviewLayer} from './OrderTargetPreviewLayer';
import { ConstructionPreviewLayer } from './ConstructionPreviewLayer';
import { ConstructionGhosts } from './construction-ghosts';
import { modelPickTarget, pickMapModel } from './map-model-pick';
import { bodyScreenProxy, humanScreenProxy } from './actor-screen-proxy';
import {EMPTY_GROUND_OVERLAYS,GROUND_OVERLAY_RENDER_ORDER,groundOverlayPlacements,groundOverlayRect,setGroundOverlayRenderOrder,type GroundOverlayRect} from './ground-overlay-surfaces';
import type { ConstructionPreviewSpec } from './construction-preview-parts';
import { HygieneLayer } from './HygieneLayer';

import { pawnBodyLocation } from '../sim/human-corpses';
import type { BuildableFloorKind } from '../sim/flooring';
import type { ConstructionMaterial } from '../sim/construction-materials';
import { WindLayer } from './WindLayer';
import { pileParts,type PileBundle } from './pile-parts';
import {activeApparelColorHex383} from '../sim/apparel-active-color-383';
import {materialAllowedForPlayer256} from '../sim/material-permission-256';
import { corpseStage } from '../sim/corpses';
import { corpseVisualMask } from './corpse-presentation';
import { WildlifeLayer } from './WildlifeLayer';
import {TreeBakeOwner,type OwnedTreeCatalog} from './origami/TreeBakeOwner';
import { AnimalCargoLayer282 } from './AnimalCargoLayer282';
import { MechanoidLayer } from './MechanoidLayer';
import { RopeLayer } from './RopeLayer';
import { NaturalResourcePresentation } from './NaturalResourcePresentation';
import {PreparedNaturalPresentation} from './PreparedNaturalPresentation';
import {retainFixedLocalMatrix,withPreparedSceneMatrices} from './scene-matrix-pass';
import {WorldCoordinateGroup} from './WorldCoordinateGroup';
import {readPreparedNaturalFrame} from '../bridge/prepared-natural-frame';
import { SceneResourceIndex, readSceneResourceFrame, type SceneResourceFrame } from './scene-resource-index';
import { ProjectileLayer } from './ProjectileLayer';
import { EnvironmentLighting } from './EnvironmentLighting';
import { RangeOutlineLayer } from './RangeOutlineLayer';
import { FacilityLinkLayer } from './FacilityLinkLayer';
import { isToolCabinetBench355,toolCabinetLinkSegments355 } from '../sim/tool-cabinet-355';
import { MapOutlineLayer,type MapOutlineRect } from './MapOutlineLayer';
import { PresentationQueue } from './PresentationQueue';
import { MOTION_HISTORY_TICKS } from '../bridge/motion-tracks';
import { RoofLayer } from './RoofLayer';
import { terrainSurfaceChanges,terrainTileChanges } from './terrain-state';
import { doorOrientations } from '../sim/door-rules';
import { DoorLayer } from './DoorLayer';
import type { SceneStructurePreparation } from './SceneStructurePreparation';
import { WallLayer } from './WallLayer';
import { prepareShadowPipelines } from './shadow-preparation';
import { ReentrantRenderer } from './ReentrantRenderer';
import { PausedShadowCache } from './PausedShadowCache';
import { installCommand } from '../sim/furniture-commands';
import type { Resource, Structure } from '../sim/types';
import { buildJobMarkers, ConfirmedJobMarkers,PhysicalJobSignature } from './JobLayer';
import type { ClosedMainMapIntentReader } from './closed-main-map-intents';
import {confirmedZoneSelectionCells,isIntentZoneSelection,type ConfirmedIntentFields} from './confirmed-intent-fields';
import { travelHeight } from './furniture-motion';
import { pileSurfaces,pileIdentitySurfaces,withPileSurfaceReads } from './pile-surfaces';
import { CropLayer } from './CropLayer';
import type { ScreenPawn, SelectionGesture } from './PawnSelectionInput';
import { FireLayer } from './FireLayer';
import { GrowingZoneLayer } from './GrowingZoneLayer';
import { PLAN_TINT_OPACITY_369,planOverlayPlacements369,planOverlaySignature369 } from './plan-overlay-369';
import { buildTerrain, copyTerrainPaintRect, createTerrainPaintTexture, patchTerrainPaintTexture, singleTerrainPaintPatchRect, syncTerrainPaintUvs, terrainPresentationType, TERRAIN_PAINT_PIXELS_PER_CELL, type TerrainPaintPatchRect } from './TerrainLayer';
import { PaintedWater } from './PaintedWater';
import { WeatherCloudLayer } from './WeatherCloudLayer';
import { OrbitalDeliveryLayer } from './OrbitalDeliveryLayer';
import { PodRescueLayer } from './PodRescueLayer';
import { StartingArrivalLayer } from './StartingArrivalLayer';
import {
  IntroCinematicDirector,
  type IntroArrivalImpactEffect,
  type IntroCinematicSnapshot,
  type IntroPodTarget,
} from './intro/IntroCinematicDirector';
import { CORE_STARTING_ARRIVAL_PROFILE_256 } from '../sim/starting-pod-state-256';
import { RaidPodLayer } from './RaidPodLayer';
import { WeatherPrecipitationLayer } from './WeatherPrecipitationLayer';
import { weatherRainRate, weatherSnowRate } from '../sim/weather';
import { visualWindDirection } from './visual-weather';
import { RockLayer } from './RockLayer';
import { MotionTimeline } from './MotionTimeline';
import type { PawnTrack } from '../bridge/motion-tracks';
import { OverviewLayer } from './OverviewLayer';
import * as THREE from 'three/webgpu';
import {sceneProgramKeys,hasNewProgramKey} from './scene-program-keys';
import { FurniturePresentation } from './FurnitureLayer';
import {infestationMarkerParts461,sameInfestationMarkers461} from './infestation-parts-461';
import {incomingShipParts462,sameIncomingShipParts462} from './crashed-ship-parts-462';
import {meteoriteParts465,sameMeteoriteParts465} from './meteorite-parts-465';
import { PawnLayer } from './PawnLayer';
import { FrameMetrics } from './FrameMetrics';
import { BoxBatches } from './BoxBatches';
import {GeyserLayer256} from './GeyserLayer256';
import {SnowSurfaceLayer} from './SnowSurfaceLayer';
import { ResourceLayer } from './ResourceLayer';
import { clearGroup, material } from './primitives';
import type { Placement } from './primitives';
import { currentAssetSet } from './asset-set';
import { WALL_TRIMS_KEY, newWallTrimParts } from './new-assets/wall-trims';

import type { World, Orientation, AreaAction, Cell, JobKind } from '../sim/types';
import { TICKS_PER_SECOND } from '../sim/types';
import { windIntensity } from '../sim/wind-rules';
import { calendarTick } from '../sim/calendar';
import { footprintCells,STRUCTURE_DEFINITIONS } from '../sim/definitions';
import { buildConstructionCellIndex, canDesignate, type ConstructionCellIndex } from '../sim/engine';
import { buildAreaIndex, isAreaAction, queryArea } from '../sim/designation';
import { isLineBuildKind, type StrokeBuildKind } from '../sim/construction-line';
import {strokeBounds,type DesignationStroke} from '../sim/designation-stroke';
import {DRAW_STYLE_CATEGORIES,drawStyleCategory,drawStyleCells,drawStyleEnd,type DrawStyle} from '../ui/designator-draw-styles';
import {uninstallStrokeTargets} from '../ui/designator-uninstall';
import type { AreaIndex } from '../sim/designation';
import { WORLD_SCALE } from '../world/scale';
import type { CameraMode } from './CameraRig';
import { cameraClipNear } from './camera-clip';
import { wallLampWallCell363 } from '../sim/furniture-c-363';
import { DayNightLayer } from './DayNightLayer';
import { RecreationHints } from './RecreationHints';
import { PlantClusterLayer } from './PlantClusterLayer';
import { isClusterPlantSpecies,isResidentCrop } from './flora-presentation';
import { DesignationIconLayer, type DesignationTreeLookup } from './DesignationIconLayer';
import { HoverHintStructures, NO_HINT_STRUCTURES } from './hover-hint-structures';
import { LandscapeBatch } from './LandscapeBatch';
import { ActionFeedbackLayer } from './ActionFeedbackLayer';
import { ActionParticleLayer } from './ActionParticleLayer';
import { StructureVfxLayer } from './StructureVfxLayer';
import { MiniTurretLayer,NEW_TURRET_HEADS } from './MiniTurretLayer';
import { miniTurretRadiusCells, MINI_TURRET_DISPLAY_RANGE, MINI_TURRET_DISPLAY_BOMB_RADIUS } from '../sim/mini-turret-presentation';

import { createStylizedSurfaceTexture } from './stylized-surfaces';
import { GpuGroundGrassLayer } from './GpuGroundGrassLayer';
import { storageZonePlacements } from './storage-zone-presentation';
import {GroundSurfaceTint} from './GroundSurfaceTint';
import {ZONE_FILL_OPACITY,ZONE_TOOLS,areaPreviewColor,zoneBoundaryVertices} from './zone-surface-presentation';
import {stockpileZoneCells} from '../sim/stockpile-zones';
import {overlaySurfaceHeightAtCell as surfaceHeightAtCell,SNOW_OVERLAY_LIFT,isWaterTerrain} from './surface-height';
import { HomePresentationSignature, RoofDesignationSignature, StoragePresentationSignature, StructurePresentationSignature } from './presentation-signatures';
import { mapObjectCells,mapObjectsAt,sameMapObject,type MapObjectSelection } from '../ui/map-object-selection';
import {mapObjectGroupCells} from '../ui/map-object-group-selection';
import {carpetEyedropper} from '../ui/map-interaction-shortcuts';
import {isCarpetFloor355} from '../sim/carpet-355';

import type {SceneRenderHostPort,SceneCameraPort,RendererLifetime} from './scene-render-ports';
import { AnimationDetail } from './AnimationDetail';
import { parseAnimationSettings, type AnimationSettings } from './animation-settings';
import { castsFamily, DEFAULT_SHADOW_SETTINGS, parseShadowSettings, type ShadowSettings } from './shadow-settings';
import { shadowCasterMask } from './shadow-casters';
import { ShadowRefreshScheduler } from './ShadowRefreshScheduler';
type VisualChunk = { signature: string; group: THREE.Group };
interface PreparedCoreTreeTextures {commit():void;rollback():void;dispose():void;readonly representation?:'atlas'|'direct';covers?(demand:import('./origami/TreeBakeOwner').TreeBakeDemand):boolean;retarget?(demand:import('./models/FixedTreeCohort').FixedTreeCohortPlan):void}
/** Superseding/closing a held preparation is not a renderer failure. */
class SharedSurfacePreparationCancelled extends SurfacePreparationSuperseded {}
/** Consecutive superseded attempts retried at once inside one world admission;
 * beyond it the demand stays dirty and the next frame prepares again. */
const SURFACE_SUPERSESSION_RETRIES=8;
import type {FixedTreeCohortPlan} from './models/FixedTreeCohort';
import type {TreeBakeDemand} from './origami/TreeBakeOwner';
import {fixedTreePaintKey} from './surfaces/FixedTreeTextureSurface';
import {SurfacePreparationSuperseded,type SharedSurfacePreparationBatch,type SharedSurfacePreparationSnapshot} from './surfaces/SharedSurfacePreparation';
import {hasActorAtlasDensityGate,updateActorAtlasDensity,actorSurfaceBudget} from './origami/baked/actors/ActorAtlasOwner';
import {rigidSurfaceBudget} from './origami/baked/surfaces/PreparedSurfaceOwner';
import {measureSurfaceBudget,type SurfaceBudgetInventory} from './surfaces/SurfaceBudgetInventory';
import type {RockFinalBudgetDeclarations} from './origami/baked/rocks/RockFinalTypes';
import {rockFinalGpuQuarantineStatus} from './origami/baked/rocks/RockFinalGpu';
import type {RockFinalInput} from './surfaces/RockFinalRuntimeTypes';
import {TreeAtlasAdmissionRefusal} from './origami/baked/trees/admission';
import {PresentationPreparationReporter} from './presentation-preparation-progress';

export interface AudioFrameView {
  tick: number;
  paused: boolean;
  camera: { x: number; y: number; z: number; targetX: number; targetZ: number; span: number; mode: CameraMode };
}


function isNaturalSceneWorld(value:World|{changed:boolean}):value is World {
  return Object.hasOwn(value,'resources');
}

/** Read-only presentation view for a frontier pose patch: the presented Full
 * World at the phase's Core time, its humans replaced by the current actor
 * records and the patched humans' jobs inserted or replaced (same order). */
function posedWorld297(world:World,actors:CoreActorScene297,poses:ReadonlyMap<number,CoreHumanPose297>,core:number,piles:World['piles']=world.piles,preparedJobs?:World['jobs']):World {
  let merged=preparedJobs;
  if(!merged){
    const jobs=new Map<number,World['jobs'][number]>();for(const row of poses.values())if(row.job)jobs.set(row.job.id,row.job as World['jobs'][number]);
    merged=jobs.size?[...world.jobs.map(job=>{const next=jobs.get(job.id);if(next)jobs.delete(job.id);return next??job;}),...jobs.values()]:world.jobs;
  }
  return {...world,tick:Math.floor(core/10),phaseCore297:core%10,pawns:actors.humans as World['pawns'],jobs:merged,piles};
}
/** The presented Full's piles with the frontier pile patches applied: patched
 * records replace theirs in place, removed ones leave, new ones follow in id
 * order. Untouched piles keep the Full's references. */
function patchedPiles297(world:World,patches:ReadonlyMap<number,CorePilePatch297['pile']>,previous?:World['piles'],changes?:ReadonlyMap<number,CorePilePatch297['pile']>,source?:(id:number)=>number|undefined):World['piles'] {
  if(previous&&changes&&source){const writes:{source:number;pile:World['piles'][number]}[]=[];let stable=true;
    for(const [id,pile]of changes){const at=source(id);if(!pile||at===undefined||previous[at]?.id!==id){stable=false;break;}writes.push({source:at,pile:pile as World['piles'][number]});}
    if(stable){const next=previous.slice();for(const write of writes)next[write.source]=write.pile;return next;}
  }
  const added=new Map(patches),piles:World['piles']=[];
  for(const pile of world.piles){if(!added.has(pile.id)){piles.push(pile);continue;}const next=added.get(pile.id);added.delete(pile.id);if(next)piles.push(next as World['piles'][number]);}
  for(const [,next] of [...added].sort((a,b)=>a[0]-b[0]))if(next)piles.push(next as World['piles'][number]);
  return piles;
}
export class SceneRenderCore {
  private rendererDisposal:Promise<void>|undefined;
  private bakedTreeOwner?:TreeBakeOwner;
  /** A failed publication/retirement may still have Source or435 users. These
   * textures stay owned until both producers detach; never allocated normally. */
  private quarantinedTreeCatalogs?:Set<OwnedTreeCatalog>;
  private sharedSurfacePreparation?:Promise<void>;
  private sharedSurfaceEpoch=0;
  private treeTextureTimer?:ReturnType<typeof setTimeout>;
  private holdSurfaceWorld=false;
  private fixedTreeWorldPreparation:Promise<void>|undefined;
  private admittingStartupWorld=false;
  /** Loading-screen observation of preparePresentation; never awaited. */
  readonly preparationProgress=new PresentationPreparationReporter();
  private pendingSurfaceWorld?:{world:World;reset:boolean;alreadyApplied?:boolean};
  private closingPresentation=false;
  private disposeAfterPreparation?:Promise<void>;
  private rockTextureClose?:Promise<void>;
  private sharedSurfaceBudgetTextures:readonly THREE.Texture[]=[];
  private graphicsMeasurement:{collector:ReturnType<typeof createGraphicsStyleComparison>;context:()=>GraphicsStyleComparisonContext;isCurrent:()=>boolean;resolve:(result:GraphicsStyleComparisonResult)=>void;timer?:ReturnType<typeof setTimeout>}|undefined;
  async disposeAsync():Promise<void>{
    const errors:unknown[]=[];
    try{this.dispose();}catch(error){errors.push(error);}
    try{let closing:Promise<void>|undefined;do{closing=this.disposeAfterPreparation;await closing;}while(closing!==this.disposeAfterPreparation);}catch(error){errors.push(error);}
    try{await this.rendererDisposal;}catch(error){errors.push(error);}
    if(errors.length===1)throw errors[0];if(errors.length)throw new AggregateError(errors,'Scene disposal failed');
  }
  protected diorama: DioramaLayer | null = null;
  private readonly dioramaAtmosphere = new DioramaAtmosphere();
  protected dioramaEnabled = true;
  protected room: RoomLayer | null = null;
  protected roomEnabled = true;
  private armedRoom: RoomLayer | null = null;
  /** Transient intro cinematic director & impact dust; strictly null outside the intro (early-out). */
  private introCinematic: IntroCinematicDirector | null = null;
  private introImpactEffect: IntroArrivalImpactEffect | null = null;
  private introSessionEpoch = 0;
  protected readonly decorOcclusion = new DecorOcclusion();
  private lightingSettings = parseLightingSettings(null);
  private shadowSettings = { ...DEFAULT_SHADOW_SETTINGS };
  protected readonly shadowRefresh = new ShadowRefreshScheduler();
  protected readonly animationDetail = new AnimationDetail();
  private readonly skyAnimation=this.animationDetail.createHandle();
  private readonly shadowView = new THREE.Matrix4();
  private readonly shadowProjection = new THREE.Matrix4();
  private shadowViewReady = false;
  private shadowCamera: THREE.Camera | undefined;
  private shadowCameraLayers = -1;
  private shadowCameraCoordinates = -1;
  private shadowCameraReversedDepth = false;
  readonly graphicsStyle=currentGraphicsStyle()??new GraphicsStyleContext();
  private readonly releaseActorDensityConsumer=this.graphicsStyle.surfacePreparation.registerDensityConsumer({key:'qualified-actor-density-adapter',maxCellPixels:128,returnCellPixels:112,isEligible:()=>hasActorAtlasDensityGate(this.graphicsStyle),onCrossing:(mode,pixels)=>updateActorAtlasDensity(this.graphicsStyle,mode,pixels)});
  readonly stats = { fps: 0, frameMs: 0, frameP95: 0, drawCalls: 0, triangles: 0 };
  async setGraphicsStyleParameters(settings:GraphicsStylePreferences):Promise<void> {
    if(this.disposed||this.closingPresentation||this.fatalError)throw Error('Cet affichage est fermé ou indisponible.');
    if(this.sharedSurfacePreparation||this.preparing)throw Error('La préparation des textures est déjà en cours.');
    const next=normalizeGraphicsStylePreferences(settings),previous={...this.graphicsStyle.preferences},epoch=++this.sharedSurfaceEpoch;
    const treeFill=(p:GraphicsStylePreferences)=>p.treeFillImperfection?p.contourImperfection:0,treePaintChanged=(['impasto','wear','edges','blackEdges','edgeWidth','strokeImperfection'] as const).some(key=>next[key]!==previous[key])||treeFill(next)!==treeFill(previous);
    const compileOnly=graphicsStylePipelineKey(next)===graphicsStylePipelineKey(previous);
    if(this.treeTextureTimer){clearTimeout(this.treeTextureTimer);this.treeTextureTimer=undefined;}
    this.cancelGraphicsMeasurement('texture-change');this.holdSurfaceWorld=true;this.preparing=true;
    const assertCurrent=()=>{if(this.disposed||this.closingPresentation||epoch!==this.sharedSurfaceEpoch)throw Error('La préparation des textures a été interrompue.');};
    const job=(async()=>{
      let trees:PreparedCoreTreeTextures|undefined,plants:PreparedCoreTreeTextures|undefined,shared:SharedSurfacePreparationBatch|undefined;
      try{
        this.graphicsStyle.update(next);this.uploadSharedSurfaceAssets();if(next.personalizedTextures!==previous.personalizedTextures){this.ownedOpaqueRevisions435?.invalidateResources();this.applyDrawingLayers();}assertCurrent();
        if(this.canBakeTrees){const source=this.graphicsStyle.prepareAtlasPaint();trees=await this.stageBakedTreeResources(source,assertCurrent,treePaintChanged);plants=await this.plants.prepareAtlasResources(this.renderer,source,assertCurrent);}
        // An actual paint change ends the old generation even for an empty
        // cohort. Encoding alone preserves it, including while on Pastel.
        if(!trees&&treePaintChanged&&this.bakedTreeOwner){const owner=this.bakedTreeOwner,publication=this.resources.setTreeDirectFallback('paint-generation-direct-fallback');let settled=false,rolledBack=false;const rollback=()=>{if(settled)throw Error('Committed tree images cannot be rolled back');if(rolledBack)return;publication.rollback();rolledBack=true;};trees={commit:()=>{publication.commit();settled=true;owner.invalidate();},rollback,dispose:()=>{if(!settled&&!rolledBack)rollback();}};}
        // Encoding alone keeps the prepared Gouache bank resident: the shared
        // surface's Pastel branch does not sample it. No bake on a return to
        // Gouache unless an actual paint value or model cohort changed.
        assertCurrent();if(this.graphicsStyle.surfacePreparation){shared=await this.stageCoordinatedSurfaces('settings',assertCurrent);shared?.publish();}await this.preparePresentationResources(compileOnly,false);assertCurrent();trees?.commit();plants?.commit();shared?.commit();
      }catch(error){
        // Keep the old images alive until every candidate program is ready.
        // A failed candidate cannot retire a texture still bound by Source435.
        if(this.closingPresentation||this.disposed)throw error;
        try{shared?.rollback();shared?.dispose();shared=undefined;plants?.rollback();trees?.rollback();this.graphicsStyle.update(previous);if(next.personalizedTextures!==previous.personalizedTextures)this.applyDrawingLayers();this.uploadSharedSurfaceAssets();const restore=await this.stageCoordinatedSurfaces('settings',assertCurrent);try{restore?.publish();await this.preparePresentationResources(compileOnly,false);assertCurrent();restore?.commit();}finally{restore?.dispose();}}
        catch(rollbackError){const failure=new AggregateError([error,rollbackError],'Le retour aux textures précédentes a échoué.');this.reportFailure(failure.message);throw failure;}
        throw error;
      }finally{
        try{try{shared?.dispose();}finally{try{plants?.dispose();}finally{trees?.dispose();}}}catch(error){if(!this.closingPresentation)this.reportFailure('Libération des textures interrompue : '+(error instanceof Error?error.message:String(error)));throw error;}finally{await this.finishSurfacePreparation();}
      }
    })();
    this.sharedSurfacePreparation=job;
    try{await job;}finally{if(this.sharedSurfacePreparation===job)this.sharedSurfacePreparation=undefined;this.queuePausedTreeTextures();}
  }
  private sharedSurfaceSnapshot(reason:SharedSurfacePreparationSnapshot['reason'],reset=false):SharedSurfacePreparationSnapshot{
    return Object.freeze({preferences:Object.freeze({...this.graphicsStyle.preferences}),world:this.world??undefined,reset,reason,epoch:this.sharedSurfaceEpoch,renderer:this.renderer,paintRevision:this.graphicsStyle.preparedPaintRevision,density:this.canBakeTrees?Object.freeze({mode:this.cameraMode,physicalCellPixels:this.rig.pixelsPerCell(this.viewportHeight)*this.renderer.getPixelRatio()}):undefined});
  }
  private async stageCoordinatedSurfaces(reason:SharedSurfacePreparationSnapshot['reason'],assertCurrent:()=>void,reset=false):Promise<SharedSurfacePreparationBatch|undefined>{
    const registry=this.graphicsStyle.surfacePreparation;if(!registry)return;
    const proposed=this.sharedSurfaceSnapshot(reason,reset);if(!registry.needsPreparation(proposed))return;
    if(!this.preparing||!this.holdSurfaceWorld)throw Error('Shared surface preparation requires the exclusive presentation hold');
    // This existing synchronous API cancels the60ms fill timer and finishes the
    // real P/K repaint BEFORE any GPU await or lease capture. All owners share
    // that exact Source generation; no mixed old/new coverage pages can publish.
    this.uploadSharedSurfaceAssets();
    const paintSource=this.canBakeTrees?this.graphicsStyle.prepareAtlasPaint():undefined;
    const snapshot=Object.freeze({...this.sharedSurfaceSnapshot(reason,reset),paintSource});
    // Staged surfaces depend on the density (projection mode, physical pixels
    // per cell), checked below; panning the camera does not obsolete them.
    return registry.stage(snapshot,()=>{assertCurrent();paintSource?.assertCurrent();if(snapshot.density&&(snapshot.density.mode!==this.cameraMode||snapshot.density.physicalCellPixels!==this.rig.pixelsPerCell(this.viewportHeight)*this.renderer.getPixelRatio()))throw new SharedSurfacePreparationCancelled('Shared actor density changed before publication');if(snapshot.epoch!==this.sharedSurfaceEpoch||snapshot.world!==(this.world??undefined)||snapshot.paintRevision!==this.graphicsStyle.preparedPaintRevision||JSON.stringify(snapshot.preferences)!==JSON.stringify(this.graphicsStyle.preferences))throw new SharedSurfacePreparationCancelled('Shared World/settings/paint changed before publication');});
  }
  /** O(1) dirty latch, including registrations made by real LOD/adoption writers.
   * Start the hold in THIS callback, before any renderer or shadow submission. */
  private deferDirtySharedSurfaces(reset=false):boolean{
    if(!this.graphicsStyle.surfacePreparation?.dirty)return false;
    if(!this.world)return false;
    this.deferFixedTreeWorld(this.world,reset,true);return true;
  }
  private publishSharedSurfaceStorage435():void{this.ownedOpaqueRevisions435?.publishSharedSurfaceStorage(this.graphicsStyle.preparedStrokes.ownedStorage435());}
  private uploadSharedSurfaceAssets():void{const textures=this.graphicsStyle.prepareSharedSurfaceAssets();for(const texture of textures)this.renderer.initTexture(texture);this.sharedSurfaceBudgetTextures=textures;this.ownedOpaqueRevisions435?.publishSharedSurfaceTextures(textures);this.publishSharedSurfaceStorage435();}
  /** Operation-only nominal ledger; no Scene census occurs in stable frames. */
  private rockFinalBudgetDeclarations(input:RockFinalInput,oldGpu:number,oldCpu:number):RockFinalBudgetDeclarations{
    const canonical=this.rocks.rockFinalCanonicalTable(),all=this.graphicsStyle.preparedStrokes.surfaceBudget(),rest=this.graphicsStyle.preparedStrokes.surfaceBudget(canonical),owned=this.rocks.rockFinalSourceInventory(),affineGpu=all.gpuBufferBytes-rest.gpuBufferBytes-owned.gpuBufferBytes,affineCpu=all.cpuBytes-rest.cpuBytes-owned.gpuBufferBytes;
    const source=measureSurfaceBudget(this.rocks.group,[{...owned,gpuBufferBytes:owned.gpuBufferBytes+Math.max(0,affineGpu),cpuBytes:owned.cpuBytes+Math.max(0,affineCpu),complete:owned.complete&&all.complete&&rest.complete&&affineGpu>=0&&affineCpu>=0}]);
    const transportPaint=[this.startingArrival.surfaceTexture,this.podRescue.surfaceTexture,this.orbitalDelivery.surfaceTexture,this.raidPods.surfaceTexture,...this.mechanoids.surfaceTextures()];
    const paint:SurfaceBudgetInventory={textures:[...this.sharedSurfaceBudgetTextures,...transportPaint],gpuBufferBytes:0,cpuBytes:this.graphicsStyle.personalizedPaintCpuBytes,complete:true,scope:'Actual shared Source paint maps initialized before stageALL and mechanical panels'},other=measureSurfaceBudget(this.scene,[rest,actorSurfaceBudget(this.graphicsStyle),rigidSurfaceBudget(this.graphicsStyle),this.plants.surfaceBudget(),paint,...(this.bakedTreeOwner?[this.bakedTreeOwner.surfaceBudget()]:[])],new Set([this.rocks.group]));
    const lookup=this.rocks.rockFinalLookupStageUpperBytes(input.faceSpan),debt=rockFinalGpuQuarantineStatus(this.renderer);
    return{sourceScope:source.scope+'; other: '+other.scope+'; quarantined scratch: '+debt.scope+(source.refusal?'; Source refusal: '+source.refusal:'')+(other.refusal?'; other refusal: '+other.refusal:''),sourceCpuBytes:source.cpuBytes===null?null:source.cpuBytes+debt.cpuBytes,sourceGpuBytes:source.gpuBytes,otherLiveGpuBytes:other.gpuBytes===null?null:other.gpuBytes+debt.gpuBytes,oldAtlasCpuBytes:oldCpu,oldAtlasGpuBytes:oldGpu,newLookupCpuBytes:lookup.newCpuBytes,newLookupGpuBytes:lookup.retainedGpuBytes,maxFamilyRetainedGpuBytes:512*1024*1024,maxGlobalPeakGpuBytes:1024*1024*1024,maxPreparationCpuBytes:256*1024*1024};
  }
  /** Only the newest fully admitted World is held. Native admissions and the
   * motion timeline continue; no simulation, input owner or camera is replaced. */
  private deferFixedTreeWorld(world:World,reset:boolean,alreadyApplied=false):void{
    this.pendingSurfaceWorld={world,reset:reset||(this.pendingSurfaceWorld?.reset??false),alreadyApplied};this.holdSurfaceWorld=true;this.preparing=true;
    if(this.sharedSurfacePreparation)return;
    if(this.treeTextureTimer){clearTimeout(this.treeTextureTimer);this.treeTextureTimer=undefined;}
    this.cancelGraphicsMeasurement('fixed-tree-cohort-admission');this.sharedSurfaceEpoch++;
    // Leave the current Source callback before issuing any GPU preparation.
    // frame() observes preparing immediately after applyWorld and exits.
    // Once the preparation has settled AND released its exclusive slot, the frame
    // it interrupted is presented (same frame only): the image may itself start
    // the next preparation, which needs the slot.
    let job:Promise<void>,settled=false;job=Promise.resolve().then(async()=>{try{await this.finishSurfacePreparation();settled=true;}catch(error){if(!this.closingPresentation&&!this.fatalError)this.reportFailure('Admission des arbres interrompue : '+(error instanceof Error?error.message:String(error)));throw error;}}).finally(()=>{if(this.sharedSurfacePreparation===job)this.sharedSurfacePreparation=undefined;if(this.fixedTreeWorldPreparation===job)this.fixedTreeWorldPreparation=undefined;this.queuePausedTreeTextures();if(settled)try{this.resumeHeldFrame();}catch(error){this.reportFailure(error instanceof Error?error.message:String(error));}});
    this.fixedTreeWorldPreparation=this.sharedSurfacePreparation=job;void job.catch(()=>{});
  }
  /** Program keys of the visible scene at its last compilation check (see
   * sceneProgramKeys); undefined until the scene was compiled once. */
  private compiledScenePrograms:Set<string>|undefined;
  private takePendingSurfaceWorld(){const entry=this.pendingSurfaceWorld;this.pendingSurfaceWorld=undefined;return entry;}
  private async finishSurfacePreparation():Promise<void>{
    try{
      if(this.disposed||this.closingPresentation||this.fatalError||this.hostPort.hidden()||this.presentationSuspendedUntilFrame325){this.pendingSurfaceWorld=undefined;return;}
      let entry=this.takePendingSurfaceWorld(),superseded=0;
      while(entry){
        let target=entry,reset=entry.reset,trees:PreparedCoreTreeTextures|undefined,batch:SharedSurfacePreparationBatch|undefined,applied=!!entry.alreadyApplied;
        const assertCurrent=()=>{if(this.disposed||this.closingPresentation||this.fatalError)throw new SharedSurfacePreparationCancelled('World admission closed');};
        try{
          let plan=this.canBakeTrees?this.resources.inspectFixedTreeCohort(target.world,reset,this.immutableWorlds.has(target.world)):undefined;
          if(plan&&this.resources.fixedTreeNeedsAdmission(plan))trees=await this.stageBakedTreeResources(this.graphicsStyle.prepareAtlasPaint(),assertCurrent,false,plan);
          // Existing fixed-tree admission is kept BEFORE the real new model
          // writers. New arrivals remain held and can supersede this target.
          const latestBeforeApply=this.takePendingSurfaceWorld();
          if(latestBeforeApply){
            reset=reset||latestBeforeApply.reset;
            const retarget=trees?.retarget;
            const latestPlan=retarget&&!latestBeforeApply.alreadyApplied&&this.canBakeTrees
              ?this.resources.inspectFixedTreeCohort(latestBeforeApply.world,reset,this.immutableWorlds.has(latestBeforeApply.world)):undefined;
            if(!retarget||!latestPlan||!trees?.covers?.(latestPlan)){entry={...latestBeforeApply,reset};continue;}
            // The bank covers the new models. Rebind its pending projection to
            // the actual World before either its models or its textures commit.
            retarget(latestPlan);
            plan=latestPlan;target=latestBeforeApply;applied=false;
          }
          assertCurrent();const full=this.coreFullInputs297.get(target.world);
          this.presentation.discardThrough(full?full.core/10:target.world.tick);
          if(!target.alreadyApplied){this.applyAdmittedWorld(target.world,reset,plan);applied=true;}
          batch=await this.stageCoordinatedSurfaces('world',assertCurrent,reset);
          const latestBeforePublish=this.takePendingSurfaceWorld();
          if(latestBeforePublish){reset=reset||latestBeforePublish.reset;entry={...latestBeforePublish,reset};continue;}
          assertCurrent();batch?.publish();this.uploadSharedSurfaceAssets();
          if(batch?.ownerKeys.length&&!this.admittingStartupWorld){
            // Compiling the whole scene blocks the main thread for 120 to 330 ms
            // even when the batch needs no program (measured while mining: no
            // new program, shader or pipeline in 17 of 18 batches). It is only
            // needed when a visible object brings a material state, geometry
            // layout or object kind that was not there at the previous check;
            // anything this misses is compiled by its first ordinary draw.
            const programs=sceneProgramKeys(this.scene);
            if(hasNewProgramKey(programs,this.compiledScenePrograms)){await this.renderer.compileAsync(this.scene,this.rig.orthographic);assertCurrent();await this.renderer.compileAsync(this.scene,this.rig.perspective);assertCurrent();}
            this.compiledScenePrograms=programs;
          }
          const latestBeforeCommit=this.takePendingSurfaceWorld();
          if(latestBeforeCommit){reset=reset||latestBeforeCommit.reset;entry={...latestBeforeCommit,reset};continue;}
          trees?.commit();batch?.commit();this.resources.assertFixedTreeDrawReady();
          entry=this.takePendingSurfaceWorld();
        }catch(error){const failures:unknown[]=[error];try{batch?.rollback();}catch(cleanup){failures.push(cleanup);}try{trees?.rollback();}catch(cleanup){failures.push(cleanup);}
          if(failures.length>1)throw new AggregateError(failures,'Coordinated World surface rollback failed');
          if(!(error instanceof SurfacePreparationSuperseded)||this.disposed||this.closingPresentation||this.fatalError)throw error;
          // Obsolete, not failed: prepare again from the current state. A newer
          // held World supersedes this one; otherwise this World is kept.
          const newer=this.takePendingSurfaceWorld();
          entry=newer?{...newer,reset:reset||newer.reset}:{world:target.world,reset,alreadyApplied:applied};
          if(++superseded>SURFACE_SUPERSESSION_RETRIES){this.pendingSurfaceWorld=entry;this.graphicsStyle.surfacePreparation?.invalidate();break;}
          continue;
        }
        finally{try{batch?.dispose();}finally{try{trees?.dispose();}finally{this.publishSharedSurfaceStorage435();}}}
      }
    }catch(error){if(!this.closingPresentation&&!this.fatalError)this.reportFailure('Préparation du dernier affichage interrompue : '+(error instanceof Error?error.message:String(error)));throw error;}finally{this.holdSurfaceWorld=false;this.preparing=false;this.lastFrame=0;this.invalidatePausedShadow();}
    if(this.disposed||this.closingPresentation||this.fatalError||this.hostPort.hidden()||this.presentationSuspendedUntilFrame325)return;
    this.presentCorePhases297();this.updateSelectedObject();this.updateHover();
  }

  bakedGraphicsStatus(){return{animals:this.wildlife.bakedStatus(),plants:this.plants.atlasStatus(),cache:null,
    trees:this.resources.bakedTreeStatus(),treeCache:this.bakedTreeOwner?.snapshot()??null};}
  private get canBakeTrees():boolean{return this.backend==='WebGPU'&&this.graphicsStyle.origami&&!this.graphicsStyle.reliefEnabled&&!this.graphicsStyle.wearEnabled&&this.texturesEnabled;}
  private get hasPendingBakedResources():boolean {
    const demand=this.resources.treeBakeDemand();
    return this.plants.hasPendingAtlasResources()||(this.bakedTreeOwner?this.bakedTreeOwner.needsPreparation(demand,fixedTreePaintKey(this.graphicsStyle)):demand.models.length>0);
  }
  private async prepareBakedTreeResources(source:ReturnType<GraphicsStyleContext['prepareAtlasPaint']>,assertCurrent:()=>void):Promise<void>{
    const prepared=await this.stageBakedTreeResources(source,assertCurrent);
    try{prepared?.commit();}finally{prepared?.dispose();}
  }
  private async stageBakedTreeResources(source:ReturnType<GraphicsStyleContext['prepareAtlasPaint']>,assertCurrent:()=>void,force=false,prospectiveDemand?:FixedTreeCohortPlan):Promise<PreparedCoreTreeTextures|undefined>{
    let demand:TreeBakeDemand=prospectiveDemand??this.resources.treeBakeDemand();if(!demand.models.length)return;
    const MiB=1024*1024,owner=this.bakedTreeOwner??=new TreeBakeOwner({cpuBytes:128*MiB,gpuBytes:512*MiB}),paintKey=fixedTreePaintKey(this.graphicsStyle);
    let candidate:OwnedTreeCatalog|undefined,borrowed=false,staging:ReturnType<ResourceLayer['prepareTreeAssetCatalog']>|undefined,publication:ReturnType<ResourceLayer['setTreeAssetCatalog']>|undefined,settled=false,rolledBack=false,closed=false,directReason:string|undefined;
    const covers=(next:TreeBakeDemand)=>paintKey===fixedTreePaintKey(this.graphicsStyle)
      &&(directReason?next.key===demand.key:!!candidate&&candidate.paintKey===paintKey&&next.models.every(model=>candidate!.modelKeys.includes(model.key)));
    const publish=()=>{if(directReason)publication=this.resources.setTreeDirectFallback(directReason,demand);else{staging=this.resources.prepareTreeAssetCatalog(candidate,this.environmentLighting.configure,demand);publication=staging.publish();}};
    try{
      assertCurrent();const active=owner.activeCatalog;
      if(!force&&!owner.needsPreparation(demand,paintKey)){
        if(active?.paintKey===paintKey&&demand.models.every(model=>active.modelKeys.includes(model.key))){candidate=active;borrowed=true;}
        else directReason=owner.snapshot().refusal??'bounded-preparation-refused';
      }else{
        try{candidate=await owner.prepare(this.renderer,this.graphicsStyle,demand,source,assertCurrent,force);}
        catch(error){if(!(error instanceof TreeAtlasAdmissionRefusal))throw error;assertCurrent();owner.refuse(demand,error,paintKey);directReason=error.message;}
      }
      assertCurrent();if(!candidate&&!directReason)throw Error('Actual named tree preparation returned no complete bank');
      if(candidate){staging=this.resources.prepareTreeAssetCatalog(candidate,this.environmentLighting.configure,demand);const warmup=new THREE.Group();warmup.add(...staging.warmup);await this.renderer.compileAsync(warmup,this.rig.orthographic,this.scene);assertCurrent();await this.renderer.compileAsync(warmup,this.rig.perspective,this.scene);assertCurrent();publication=staging.publish();}
      else publish();
      const rollback=()=>{if(settled)throw Error('Committed named tree admission cannot roll back');if(rolledBack)return;publication?.rollback();rolledBack=true;};
      return{representation:directReason?'direct':'atlas',covers,retarget:(next)=>{if(settled||rolledBack||closed||!covers(next))throw Error('Cannot retarget named tree admission');assertCurrent();publication!.rollback();staging?.dispose();staging=undefined;publication=undefined;demand=next;publish();},commit:()=>{
        if(settled||rolledBack)return;assertCurrent();publication!.commit();settled=true;
        if(candidate&&!borrowed){let retired:OwnedTreeCatalog|undefined;try{retired=owner.adopt(candidate);}catch(error){(this.quarantinedTreeCatalogs??=new Set()).add(candidate);throw new AggregateError([error],'Named tree owner transfer quarantined');}if(retired)try{retired.dispose();}catch(error){(this.quarantinedTreeCatalogs??=new Set()).add(retired);throw new AggregateError([error],'Old named tree bank retirement quarantined');}}
        this.invalidatePausedShadow();
      },rollback,dispose:()=>{if(closed)return;closed=true;const errors:unknown[]=[];try{if(!settled&&!rolledBack)rollback();}catch(error){errors.push(error);}try{staging?.dispose();}catch(error){errors.push(error);}if(candidate&&!borrowed&&!settled){if(errors.length)(this.quarantinedTreeCatalogs??=new Set()).add(candidate);else try{candidate.dispose();}catch(error){(this.quarantinedTreeCatalogs??=new Set()).add(candidate);errors.push(error);}}if(errors.length)throw new AggregateError(errors,'Named tree staged owner cleanup failed');}};
    }catch(error){const failures:unknown[]=[error];try{publication?.rollback();}catch(cleanup){failures.push(cleanup);}try{staging?.dispose();}catch(cleanup){failures.push(cleanup);}if(candidate&&!borrowed){if(failures.length>1)(this.quarantinedTreeCatalogs??=new Set()).add(candidate);else try{candidate.dispose();}catch(cleanup){(this.quarantinedTreeCatalogs??=new Set()).add(candidate);failures.push(cleanup);}}throw failures.length===1?error:new AggregateError(failures,'Named tree preparation/cleanup failed');}
  }

  /** The renderer is exclusively held across every GPU await. Existing actors
   * remain on their source materials until the complete texture is published. */
  private async prepareSharedTreeTextures(pausedOnly=false):Promise<void>{
    if(!this.canBakeTrees||!this.hasPendingBakedResources||this.closingPresentation)return;
    if(!this.preparing)throw Error('Tree texture preparation requires an exclusive renderer');
    const epoch=this.sharedSurfaceEpoch,source=this.graphicsStyle.prepareAtlasPaint();
    const assertCurrent=()=>{if(this.disposed||this.closingPresentation||!this.preparing||!this.canBakeTrees||epoch!==this.sharedSurfaceEpoch||pausedOnly&&this.received?.speed!==0)throw new SharedSurfacePreparationCancelled('Tree texture preparation superseded');source.assertCurrent();};
    await this.prepareBakedTreeResources(source,assertCurrent);
    const plants=await this.plants.prepareAtlasResources(this.renderer,source,assertCurrent);
    try{if(plants){await this.renderer.compileAsync(this.plants.group,this.rig.orthographic,this.scene);assertCurrent();await this.renderer.compileAsync(this.plants.group,this.rig.perspective,this.scene);assertCurrent();plants.commit();}}
    catch(error){plants?.rollback();throw error;}finally{plants?.dispose();}
  }
  /** Optional image caching only; every arriving model already has its shared
   * opaque paint surface. No animal atlas queue or renderer replacement exists. */
  private queuePausedTreeTextures():void{
    if(this.treeTextureTimer)clearTimeout(this.treeTextureTimer);
    this.treeTextureTimer=undefined;
    if(this.disposed||this.closingPresentation||this.fatalError||this.preparing||this.sharedSurfacePreparation||this.received?.speed!==0||!this.canBakeTrees||!this.hasPendingBakedResources)return;
    this.treeTextureTimer=setTimeout(()=>{
      this.treeTextureTimer=undefined;
      if(this.disposed||this.closingPresentation||this.fatalError||this.preparing||this.received?.speed!==0)return;
      this.preparing=true;this.holdSurfaceWorld=true;
      let job:Promise<void>;job=this.prepareSharedTreeTextures(true).catch(error=>{
        if(this.closingPresentation||error instanceof SharedSurfacePreparationCancelled)return;
        this.reportFailure('Préparation des textures interrompue : '+(error instanceof Error?error.message:String(error)));
      }).finally(()=>this.finishSurfacePreparation()).finally(()=>{
        if(this.sharedSurfacePreparation===job)this.sharedSurfacePreparation=undefined;
        this.queuePausedTreeTextures();
      });this.sharedSurfacePreparation=job;
      void job.catch(error=>{if(!this.closingPresentation&&!this.fatalError)this.reportFailure('Reprise des textures interrompue : '+(error instanceof Error?error.message:String(error)));});
    },100);
  }
  captureGraphicsView(){return{mode:this.cameraMode,position:this.camera.position.toArray(),target:this.controls.target.toArray(),zoom:this.camera.zoom};}
  captureGraphicsInteraction(){return{tool:this.tool,drawStyle:this.drawStyle,floor:this.selectedFloor,material:this.constructionMaterial,rotation:this.placementRotation,zone:this.zoneTarget,allowedArea:this.allowedAreaTarget,tree:this.treePlacementId,furniture:this.furniturePlacement,roofAreas:this.roofAreasVisible};}
  restoreGraphicsInteraction(state:ReturnType<SceneRenderCore['captureGraphicsInteraction']>):void{
    this.setFloorSelection(state.floor);this.setConstructionMaterial(state.material);this.setPlacementRotation(state.rotation);this.setTool(state.tool,state.drawStyle);this.setZoneTarget(state.zone);this.setAllowedAreaTarget(state.allowedArea);this.setTreePlacement(state.tree);this.setFurniturePlacement(state.furniture);this.setRoofAreasVisible(state.roofAreas);
  }
  restoreGraphicsView(view:ReturnType<SceneRenderCore['captureGraphicsView']>):void{
    this.stopFollowingPawn();
    this.rig.setMode(view.mode);this.controls.target.fromArray(view.target);this.camera.position.fromArray(view.position);this.camera.zoom=view.zoom;this.camera.updateProjectionMatrix();this.controls.update();this.invalidatePausedShadow();
  }
  /** Manual fixed window over actual scene submissions. CPU renderScene time
   * and submission intervals remain distinct; no GPU time is inferred. */
  async measureGraphicsStyle(sceneFingerprint:string,settings:Record<string,GraphicsComparisonMetadata>,isCurrent:()=>boolean):Promise<GraphicsStyleComparisonResult>{
    if(this.graphicsMeasurement)throw Error('Une mesure graphique est déjà en cours.');
    if(this.disposed||this.fatalError||this.preparing||this.presentationStopped||!this.world||this.received?.speed!==0)throw Error('Mettez une colonie affichée en pause avant de mesurer.');
    const context=():GraphicsStyleComparisonContext=>({preferences:{...this.graphicsStyle.preferences},sceneFingerprint,
      camera:{...this.captureGraphicsView(),up:this.camera.up.toArray(),quaternion:this.camera.quaternion.toArray(),projection:Array.from(this.camera.projectionMatrix.toArray()),near:this.camera.near,far:this.camera.far,layers:this.camera.layers.mask,coordinateSystem:this.camera.coordinateSystem,reversedDepth:this.camera.reversedDepth,span:this.rig.span},
      viewport:{width:this.viewportWidth,height:this.viewportHeight,pixelRatio:this.renderer.getPixelRatio()},backend:this.backend,
      settings:{requested:settings,origamiBaked:{animals:this.wildlife.graphicsComparisonMetadata(),trees:this.resources.graphicsComparisonMetadata(),plants:this.plants.graphicsComparisonMetadata()},renderer:{textures:this.texturesEnabled,grassVisible:this.grassVisible,groundGrass:!!this.grass,room:this.roomEnabled,diorama:this.dioramaEnabled,lighting:{...this.lightingSettings},shadows:{...this.shadowSettings},animations:{...this.animationDetail.settings},requestedPixelRatio:this.hostPort.pixelRatio(),requestedViewport:{...this.hostPort.viewport()},backend:this.hostPort.backend()}}});
    const started=this.hostPort.now(),collector=createGraphicsStyleComparison(context(),started);
    return new Promise(resolve=>{
      const active={collector,context,isCurrent,resolve,timer:undefined as ReturnType<typeof setTimeout>|undefined};
      this.graphicsMeasurement=active;
      if(!this.graphicsMeasurementIsCurrent()){this.cancelGraphicsMeasurement('context-changed');return;}
      if(this.hostPort.hidden()){this.cancelGraphicsMeasurement('hidden');return;}
      // A fixed deadline also resolves when hidden/suspended RAF produces no
      // further frames. The main visibility owner can cancel immediately.
      active.timer=setTimeout(()=>{
        if(this.graphicsMeasurement!==active)return;
        if(!this.graphicsMeasurementIsCurrent()){this.cancelGraphicsMeasurement('context-changed');return;}
        try{this.completeGraphicsMeasurement(collector.finish(this.hostPort.now(),context(),!this.hostPort.hidden()));}
        catch{this.cancelGraphicsMeasurement('invalid-context');}
      },Math.max(0,Math.ceil(collector.deadlineMs-this.hostPort.now())));
    });
  }
  cancelGraphicsMeasurement(reason='cancelled'):void{
    const active=this.graphicsMeasurement;if(active)this.completeGraphicsMeasurement(active.collector.cancel(reason,this.hostPort.now()));
  }
  private graphicsMeasurementIsCurrent():boolean{
    const active=this.graphicsMeasurement;if(!active||this.disposed||this.fatalError||this.preparing||this.presentationStopped||this.received?.speed!==0)return false;
    try{return active.isCurrent();}catch{return false;}
  }
  private completeGraphicsMeasurement(result:GraphicsStyleComparisonResult):void{
    const active=this.graphicsMeasurement;if(!active)return;
    this.graphicsMeasurement=undefined;if(active.timer!==undefined)clearTimeout(active.timer);active.resolve(result);
  }
  private recordGraphicsMeasurement(cpuSubmitMs:number,submittedAtMs:number):void{
    const active=this.graphicsMeasurement;if(!active)return;
    if(!this.graphicsMeasurementIsCurrent()){this.cancelGraphicsMeasurement('context-changed');return;}
    try{
      const result=active.collector.sample({nowMs:submittedAtMs,context:active.context(),visible:!this.hostPort.hidden(),drawCalls:this.renderer.info.render.drawCalls,triangles:this.renderer.info.render.triangles,cpuSubmitMs});
      if(result)this.completeGraphicsMeasurement(result);
    }catch{this.cancelGraphicsMeasurement('invalid-context');}
  }
  protected readonly frames = new FrameMetrics();
  protected viewportWidth=1;
  protected viewportHeight=1;
  protected createApplicationContext():SceneApplicationContext|undefined{return undefined;}
  protected readonly applicationContext=this.createApplicationContext();
  protected readonly ownedOpaqueRevisions435=this.applicationContext?new OwnedOpaqueRevisions435():undefined;
  protected createEnvironmentLighting():EnvironmentLighting { return new EnvironmentLighting(); }
  protected readonly environmentLighting = this.createEnvironmentLighting();
  protected readonly overview = new OverviewLayer(this.environmentLighting.configure);
  protected readonly timeline = new MotionTimeline();
  protected readonly confirmedIntentReader=this.createIntentReader();
  protected createIntentReader():ClosedMainMapIntentReader|undefined {return undefined;}
  private confirmedIntents:ConfirmedIntentFields|undefined;
  private confirmedIntentsDirty=false;
  private presentedIntentFields:ConfirmedIntentFields|undefined;
  private confirmedJobsSource:ConfirmedIntentFields['jobs']|undefined;
  private confirmedSurfaceDirty=false;
  private confirmedPathDirty=false;
  private confirmedDesignationsDirty=false;
  private readonly confirmedJobMarkers=new ConfirmedJobMarkers();
  protected readonly presentation = this.createPresentationQueue();
  protected createPresentationQueue():PresentationQueue { return new PresentationQueue(); }
  protected received:{world:World;speed:number;tracks?:PawnTrack[];immutableSnapshot:boolean;coreInput297?:object}|undefined;
  private readonly coreFullInputs297=new WeakMap<World,CorePhaseTypedProjection297>();
  private readonly pendingCore297:CorePhaseTypedProjection297[]=[];
  private presentationFrame297=0;
  private calmFullFrame297:{frame:number;anchor:CorePhaseAnchor297;revision:number}|undefined;
  private hasCalmFrameGates297=false;
  /** Called by the actual Main RAF entry before its Native FIFO drain. */
  protected beginPresentationFrame297():void {
    if(this.disposed||this.fatalError)return;
    if(!Number.isSafeInteger(this.presentationFrame297+1))throw Error('Presentation frame marker exhausted');
    this.presentationFrame297++;
  }
  private releaseCalmFullFrame297():void {
    this.calmFullFrame297=undefined;
    if(this.hasCalmFrameGates297){this.presentation.releaseFrameGates();this.hasCalmFrameGates297=false;}
  }
  private latestCoreInput297:object|undefined;
  private appliedCoreAnchor297:CorePhaseAnchor297|undefined;
  private appliedCore297=-Infinity;
  /** The authentic Full and confirmed physical records have distinct data frontiers. */
  private actorScene297:CoreActorScene297|undefined;
  private animalMealsPatched297=false;
  private readonly strikeRosters = new ConfirmedStrikeRosters();
  /** Only the private native-lane receipt can enter this confirmed channel. */
  setCorePhase297(nativeInput:object):void {
    if(this.disposed||this.fatalError)return;
    const input=readNativeCorePhaseInput297(nativeInput),full=this.received?.world,base=full&&this.coreFullInputs297.get(full);
    if(!input||input.kind!=='phase'||!base||input.anchor!==base.anchor||input.world!==full||input.speed!==this.received!.speed)throw Error('Unowned or displaced actor phase');
    const previous=this.pendingCore297.at(-1);if(previous&&input.core<previous.core||input.core<this.appliedCore297)throw Error('Actor phase would rewind presentation');
    this.latestCoreInput297=nativeInput;
    this.projectiles.adoptPhase297(input);
    if(this.presentationSuspendedUntilFrame325||this.hostPort.hidden())return;
    this.timeline.adopt(input.core/10,input.speed,input.tracks,this.hostPort.now(),false,!!this.applicationContext,true);this.hasTracks=true;
    this.pendingCore297.push(input);if(this.pendingCore297.length>64)throw Error('Actor phase presentation history overflow');
    if(input.speed===0)this.presentCorePhases297();
  }
  private presentCorePhases297():void {
    if(this.holdSurfaceWorld||!this.pendingCore297.length)return;
    const anchor=this.appliedCoreAnchor297;if(!anchor)return;
    const world=this.world,played=world&&this.coreFullInputs297.get(world),revision=played?coreResidentRevision297(played):anchor.revision;
    const received=this.received&&this.coreFullInputs297.get(this.received.world),applicable:CorePhaseTypedProjection297[]=[],retained:CorePhaseTypedProjection297[]=[];
    for(const input of this.pendingCore297){
      if(input.anchor===anchor&&input.world===world){
        if(input.core<this.appliedCore297)continue; // This exact anchor already presented it.
        (input.core/10<=this.timeline.tick+1e-10?applicable:retained).push(input);continue;
      }
      const sameOwner=input.anchor.epoch===anchor.epoch&&input.anchor.mapId===anchor.mapId;
      const ownerRevision=coreResidentRevision297(input);
      if(sameOwner&&ownerRevision>revision){retained.push(input);continue;}
      // Snapshot epoch/revision are already committed Native order, not a Core-time guess.
      if(input.anchor.epoch<anchor.epoch||input.anchor.epoch===anchor.epoch&&ownerRevision<revision)continue;
      if(input.anchor===received?.anchor&&input.world===received?.world){retained.push(input);continue;}
      throw Error('Unordered actor phase presentation anchor');
    }
    this.pendingCore297.splice(0,this.pendingCore297.length,...retained);
    if(!applicable.length)return;
    const last=applicable.at(-1)!,human=new Set<number>(),animal=new Set<number>(),mechanical=new Set<number>(),changedIds=new Set<number>();
    let mealChanged=false;
    for(const p of applicable){
      for(const row of p.actors){changedIds.add(row.id);(row.kind==='human'?human:row.kind==='animal'?animal:mechanical).add(row.index);}
      for(const row of p.meals297??[]){changedIds.add(row.id);animal.add(row.index);mealChanged=true;}
    }
    if(mealChanged)this.animalMealsPatched297=true;
    if(!world||last.world!==world)throw Error('Actor frontier lost its presented authentic World');
    const actors=last.actorScene;let posed=false,doored=false,piled=false;
    const poseChanges=new Map<number,CoreHumanPose297>(),doorChanges=new Map<number,CoreDoorPatch297['door']>(),pileChanges=new Map<number,CorePilePatch297['pile']>();
    // Patches accumulate until the next Full: a later packet about other doors
    // or humans must not revert the ones already presented.
    for(const p of applicable){for(const row of p.poses297??[]){this.resources.adoptChopPose(row.actor,row.job);this.posePatches297.set(row.id,row);poseChanges.set(row.id,row);human.add(row.index);posed=true;}for(const row of p.doors297??[]){this.doorPatches297.set(row.id,row.door);doorChanges.set(row.id,row.door);doored=true;}for(const row of p.piles297??[]){this.pilePatches297.set(row.id,row.pile);pileChanges.set(row.id,row.pile);piled=true;}}
    const poses=this.posePatches297;
    // Frontier door patch: animate the doors that opened or closed, as a Full
    // would, with the presented Full's door list and axes.
    if(doored)this.adoptDoors297(world,doorChanges,this.doorPatches297);
    if(piled){const directory=this.pileView297?this.applicationContext?.piles.viewDirectory297(this.pileView297):readResidentCollectionDirectory379(world,'piles');this.patchedPiles297=patchedPiles297(world,this.pilePatches297,this.patchedPiles297??world.piles,pileChanges,directory?.source);}
    // Like a Full adoption, pile support reads (cargo hand-off endpoints) use
    // the prepared supports of the Full and of the registered views.
    if(posed||piled)withPileSurfaceReads(()=>{
      // Frontier pose patch: the same human/effect derivation as a Full, over
      // the presented Full World with the current humans and their jobs, and
      // the patched piles (a carried pile changed in the same packet).
      const jobs=this.applicationContext&&this.immutableWorlds.has(world)?this.phaseJobs297.read(world,poses,poseChanges):undefined;
      const view=posedWorld297(world,actors,poses,last.core,this.patchedPiles297??world.piles,jobs?.rows);
      // The view presents the same admitted Full: it inherits its playback ownership.
      ownActorPlaybackWorld435(view,isActorPlaybackWorld435(world));
      // The same Full supports are needed even on a pure pose frontier.
      // Reusing the admitted pile array also covers phases after a pile patch.
      if(this.applicationContext?.preparePileView297(view,world,this.pilePatches297,this.pileView297))this.pileViews297.add(view);
      if(this.patchedPiles297){
        // Same cargo hand-off and pile chunks as a Full adoption, from the
        // previously presented piles to the patched ones.
        if(piled){
          const tick=this.hasTracks?this.timeline.tick:view.tick;
          this.pawns.adoptCargo(this.pileView297??world,view,tick,this.hasTracks&&(this.received?.speed??0)>0);
          this.updatePiles(view,false);
        }
        this.pileView297=view;
      }
      const directory=this.applicationContext?.piles.viewDirectory297(view)??readResidentCollectionDirectory379(world,'piles');
      this.pawns.updatePhase297(world,view,poses,human,poseChanges,pileChanges,directory?.source,jobs?.byId);
      this.actionParticles.update(view,this.pawns.feedbackSource,this.wildlife,{jobs:jobs?.byId,pileSource:directory?.source,base:world,humans:human,piles:pileChanges,
        pawnSource:jobs?id=>{const found=actors.byId[id];return found?.kind==='human'?found.actor:undefined;}:undefined,
        animals:this.animalMealsPatched297?actors.animals:undefined});
      this.actionFeedback.updatePhase297(world,view,this.selectedPawns,this.pawns.feedbackSource!,!!this.confirmedIntents,human,pileChanges,jobs?.byId,this.applicationContext?.piles.viewDirectory297(view));
    },this.applicationContext?.readSupports);
    else {
      this.pawns.adoptPhase297(world,[...human],actors,changedIds);
      if(mealChanged)this.actionParticles.adoptAnimalMeals(actors.animals,this.wildlife);
    }
    this.wildlife.adoptPhase297(world,[...animal],actors,changedIds);this.mechanoids.adoptPhase297(world,[...mechanical],actors);
    this.actorScene297=actors;this.appliedCore297=last.core;this.confirmedPathDirty=true;
  }
  private readonly doorPatches297=new Map<number,CoreDoorPatch297['door']>();
  private readonly posePatches297=new Map<number,CoreHumanPose297>();
  private readonly phaseJobs297=new PhaseJobRows297();
  private readonly pilePatches297=new Map<number,CorePilePatch297['pile']>();
  /** Presented Full's piles with the accumulated pile patches, and the latest
   * view World presenting them (cargo hand-offs and pile chunks read it). */
  private patchedPiles297:World['piles']|undefined;
  private pileView297:World|undefined;
  /** Pile-patch views whose pile supports are registered for incremental reads. */
  private readonly pileViews297=new WeakSet<World>();
  private adoptDoors297(world:World,changes:ReadonlyMap<number,CoreDoorPatch297['door']>,doors=changes):void {
    if(this.doors.adoptPhase297(world,changes))return;
    const patch=<S extends World['structures'][number]>(s:S):S=>{const door=doors.get(s.id);return door&&s.door?{...s,door:door as NonNullable<S['door']>}:s;};
    const prepared=this.preparedStructures;
    if(prepared)this.doors.updateNative(world,this.wallCutaway,false,prepared.doors.map(patch),prepared.axes,prepared.gateAxes);
    else this.doors.update({...world,structures:world.structures.map(patch)},this.wallCutaway,false);
  }
  protected immutableSnapshot=false;
  protected readonly immutableWorlds=new WeakSet<World>();
  protected hasTracks = false;
  protected readonly deepResources = new DeepResourceLayer();
  private hiddenConduits382:HiddenConduitOverlay382|undefined;
  protected readonly hygiene = new HygieneLayer(this.environmentLighting.configure);
  protected selectedFloor:BuildableFloorKind|undefined;
  protected constructionMaterial:ConstructionMaterial|undefined;
  protected readonly fires = new FireLayer(this.animationDetail);
  protected readonly wind = new WindLayer(this.environmentLighting.configure,this.animationDetail);
  protected readonly projectiles = new ProjectileLayer(this.animationDetail);
  protected readonly wildlife:WildlifeLayer;
  protected readonly animalCargo = new AnimalCargoLayer282(this.environmentLighting.configure);
  protected readonly mechanoids = new MechanoidLayer(this.environmentLighting.configure,this.animationDetail,!!this.applicationContext);
  protected readonly ropes = new RopeLayer();
  protected readonly pawns = new PawnLayer(this.environmentLighting.configure,this.animationDetail,!!this.applicationContext);
  protected readonly actionFeedback = new ActionFeedbackLayer(this.pawns);
  /** Core DesignationDragger.DraggerOnGUI numbers, rebuilt only when the drag's cells change. */
  private readonly dragMeasureLabels=new MapLabelBatch({aboveWorld:true});
  private dragMeasureKey='';
  private dragMeasureView={camera:0,height:0,verticalScale:0};
  private showDragMeasures(action:string,style:DrawStyle,building:boolean,from:Cell,to:Cell,count:number):void{
    const entries=dragMeasures(from,to,style==='line',dragShowsSideLengths(action,building),count).map(measure=>({x:measure.x,y:.35,z:measure.z,label:measure.label}));
    const key=entries.map(entry=>`${entry.x},${entry.z},${entry.label}`).join('|');if(key===this.dragMeasureKey)return;
    this.dragMeasureKey=key;this.dragMeasureLabels.update(entries);
  }
  /** Core MultiPawnGotoController.Draw: the destinations along a dragged goto line. */
  protected showGotoLine(cells:readonly Cell[]|null):void{
    const world=this.world;if(!world||!cells?.length){this.areaPreview.hide();return;}
    this.areaPreview.update(world.width,world.width*world.height,cells.filter(cell=>cell.x>=0&&cell.z>=0&&cell.x<world.width&&cell.z<world.height).map(cell=>cell.z*world.width+cell.x),0x99cf87,world);
  }
  private clearDragMeasures():void{if(!this.dragMeasureKey)return;this.dragMeasureKey='';this.dragMeasureLabels.update([]);}
  private readonly journalBubbles=new PawnJournalBubbles(id=>this.journalBubbleAnchor(id),()=>this.hostPort.now());
  setJournalBubblesEnabled(enabled:boolean):void{this.journalBubbles.setEnabled(enabled);}
  journalBubblesStatus(){return this.journalBubbles.snapshot();}
  private journalBubbleAnchor(id:number):{x:number;y:number;z:number}|null {
    const world=this.world,visual=this.pawns.visuals.get(id);if(!world||!visual||visual.to.y< -100)return null;
    const held=this.pawns.presentedPose(id),blend=this.pawns.blend.value;
    const x=held?.x??THREE.MathUtils.lerp(visual.from.x,visual.to.x,blend),y=held?.y??THREE.MathUtils.lerp(visual.from.y,visual.to.y,blend),z=held?.z??THREE.MathUtils.lerp(visual.from.z,visual.to.z,blend);
    if(!knownPosition256(world,{x:Math.floor(x+.5),z:Math.floor(z+.5)}))return null;
    return{x,y:y+WORLD_SCALE.humanHeight+.12,z};
  }
  protected readonly actionParticles = new ActionParticleLayer(this.pawns);
  protected readonly structureVfx = new StructureVfxLayer(this.animationDetail);
  protected readonly turretTops=new MiniTurretLayer(this.animationDetail);
  /** Heads of the new asset set's turrets, aimed by the same rules. */
  protected readonly newTurretTops=new MiniTurretLayer(this.animationDetail,NEW_TURRET_HEADS);
  protected turretPreviewSignature='';
  protected turretPreviewVisible=false;
  protected readonly orbitalDelivery = new OrbitalDeliveryLayer(this.environmentLighting.configure,this.animationDetail);
  protected readonly podRescue = new PodRescueLayer(this.environmentLighting.configure,this.animationDetail);
  protected readonly startingArrival = new StartingArrivalLayer(this.environmentLighting.configure,this.animationDetail);
  protected readonly raidPods = new RaidPodLayer(this.environmentLighting.configure);

  readonly backend: string;
  protected readonly renderer: THREE.WebGPURenderer;
  protected readonly scene = new THREE.Scene();
  protected readonly staticSceneCompiler435=this.applicationContext?new StaticSceneCompiler435(this.scene,8,this.ownedOpaqueRevisions435?.producer('static-page')):undefined;
  staticSceneCompilerMetrics435(){return this.staticSceneCompiler435?.snapshot();}
  ownedOpaqueRevisionMetrics435(){return this.ownedOpaqueRevisions435?.metrics();}
  /** Draws that stay on Three's object path skip the native checks whose answer is unchanged. */
  protected drawPreparationShortcut:DrawPreparationShortcut|null=null;
  drawPreparationMetrics(){return this.drawPreparationShortcut?.metrics();}
  /** Bounded vegetation chunk rebuilds while the application runs; paused
   * views and non-application hosts (tests) keep complete synchronous updates. */
  private chunkRebuildBudget():number{return this.applicationContext&&this.received?.speed!==0?6:Infinity;}
  private flushDeferredResourceChunks():void{
    if(!this.resources.hasDeferredChunks)return;
    this.resources.setChunkRebuildBudget(this.chunkRebuildBudget());
    if(this.resources.flushDeferredChunks()){this.invalidatePausedShadow(false);this.reconcileStaticCompiler435();}
  }
  private reconcileStaticCompiler435():void {
    const owner=this.staticSceneCompiler435;if(!owner)return;
    if(!this.world||!this.immutableWorlds.has(this.world)){owner.clear();return;}
    // Rock local views share their global attribute owner; exclude distant
    // aggregate and let the compiler deduplicate only referenced vertices.
    owner.reconcile([this.terrainGroup,this.resourceGroup,...this.rocks.group.children.filter(child=>child instanceof THREE.Group)],[this.terrainPlainMaterial,this.terrainPaintMaterial,...this.resources.compiledMaterials435(),...this.rocks.compiledMaterials435()],shadowCasterMask(this.shadowSettings));
  }
  protected readonly actorPlayback435={snapshot:()=>{
    const pawns=this.pawns.actorPlaybackMetrics435(),wildlife=this.wildlife.actorPlaybackMetrics435(),mechanoids=this.mechanoids.actorPlaybackMetrics435(),rows=[pawns,...wildlife,...mechanoids];
    return{enabled:!!this.applicationContext&&isActorPlaybackWorld435(this.world??undefined),actors:rows.reduce((n,row)=>n+row.actors,0),visits:rows.reduce((n,row)=>n+row.visits,0),skips:rows.reduce((n,row)=>n+row.skips,0),dependentVisits:rows.reduce((n,row)=>n+row.dependentVisits,0),cursor:this.timeline.playbackDiagnostics435(),producers:{pawns,wildlife,mechanoids}};
  }};
  protected readonly landscape = new LandscapeBatch();
  protected grass: GpuGroundGrassLayer | null = null;
  protected readonly rig: SceneCameraPort;
  protected get camera(): THREE.OrthographicCamera | THREE.PerspectiveCamera { return this.introCinematic ? this.introCinematic.camera : this.rig.camera; }
  protected get controls(): SceneCameraPort['controls'] { return this.rig.controls; }
  get introActive(): boolean { return this.introCinematic !== null; }
  /** Development diagnostics (e2e hooks only): scales the intro clock; 0 freezes it. */
  introTimeScale = 1;
  /** Development diagnostics: advance the running intro to `seconds` in fixed steps. */
  seekIntroForDiagnostics(seconds: number): void { this.introCinematic?.seek(seconds); }
  get introState(): IntroCinematicSnapshot | null { return this.introCinematic?.state ?? null; }
  /** Development diagnostics: the arrival capsules' shader clock and its two sources this frame. */
  get arrivalClockForDiagnostics(): { shader: number; presentation: number; received: number | null } {
    return { shader: this.startingArrival.tick.value, presentation: this.lastPresentationTick, received: this.received?.world.tick ?? this.world?.tick ?? null };
  }
  private lastPresentationTick = 0;
  /** Offset of the arrival capsules' clock from the presentation clock, left by the intro. */
  private arrivalLead = 0;
  private arrivalShown = 0;
  /** One continuous clock for the starting-arrival capsules and their landing dust. The intro
   * owns it from the throw handoff; afterwards its lead over (or lag behind) the presentation
   * clock fades as game time advances, never running backwards nor moving while paused. */
  private arrivalClock(presentation: number): number {
    const intro = this.introCinematic?.arrivalTick ?? null;
    const previous = this.lastArrivalPresentation;
    this.lastArrivalPresentation = presentation;
    if (intro !== null) { this.arrivalLead = intro - presentation; return this.arrivalShown = intro; }
    if (this.arrivalLead === 0) return this.arrivalShown = presentation;
    const advance = presentation - previous;
    if (Math.abs(advance) > 30) { this.arrivalLead = 0; return this.arrivalShown = presentation; }
    if (advance > 0) this.arrivalLead *= Math.exp(-advance / TICKS_PER_SECOND);
    if (Math.abs(this.arrivalLead) < 1e-3) this.arrivalLead = 0;
    return this.arrivalShown = Math.max(this.arrivalShown, presentation + this.arrivalLead);
  }
  private lastArrivalPresentation = 0;
  protected readonly terrainGroup = this.applicationContext?new WorldCoordinateGroup():new THREE.Group();
  protected readonly resourceGroup = this.applicationContext?new WorldCoordinateGroup():new THREE.Group();
  protected readonly roofs=new RoofLayer(this.environmentLighting.configure,world=>this.applicationContext?.read(world)?.roofs);
  protected readonly doors=new DoorLayer(this.environmentLighting.configure,this.animationDetail);
  protected readonly walls=new WallLayer(this.environmentLighting.configure);
  protected readonly structureGroup = this.applicationContext?new WorldCoordinateGroup():new THREE.Group();
  protected readonly jobGroup = this.applicationContext?new WorldCoordinateGroup():new THREE.Group();
  protected readonly pileGroup = this.applicationContext?new WorldCoordinateGroup():new THREE.Group();
  protected readonly storageGroup = this.applicationContext?new WorldCoordinateGroup():new THREE.Group();
  protected zonesVisible=true;
  protected roofAreasVisible=false;
  protected zoneTarget:number|undefined;
  protected readonly surfaceTint=new GroundSurfaceTint();
  private objectTintSurfaces:readonly GroundOverlayRect[]=EMPTY_GROUND_OVERLAYS;
  private turretTintSurfaces:readonly GroundOverlayRect[]=EMPTY_GROUND_OVERLAYS;
  private groundOverlayInputs:readonly unknown[]=[];
  protected storageTintPlacements:readonly Placement[]=[];
  protected homeTintPlacements:readonly Placement[]=[];
  /** Schema 369 plans (plan-overlay-369.ts) and their exact signature. */
  protected planTintPlacements369:readonly Placement[]=[];
  private planKey369='';
  protected zonesTintDirty=true;
  protected roofTintKey='';
  protected readonly hover: THREE.Mesh;
  protected readonly objectSelection: THREE.Mesh;
  protected selectedObject:MapObjectSelection|undefined;
  protected selectedObjects:readonly MapObjectSelection[]=[];
  protected objectSelectionSignature='';

  protected selectedPawns:ReadonlySet<number>=new Set();
  onSelection: (gesture:SelectionGesture)=>void=()=>{};
  onObjectSelection:(objects:MapObjectSelection[],additive:boolean)=>void=()=>{};
  onHover: (cell:Cell|null)=>void=()=>{};
  onContext: (cell:Cell,x:number,y:number,queue:boolean,targetId?:number)=>void=()=>{};
  onInteractionCancel: (reason: 'interaction' | 'presentation')=>void=()=>{};
  onAudioFrame?: (view: AudioFrameView) => void;
  onFatalError: (message: string) => void = () => {};
  onCompatibilityWarning: (message: string) => void = () => {};
  fatalError?: string;
  compatibilityWarning?: string;
  protected textureDimensionLimit = Infinity;
  protected readonly areaPreview=new AreaPreviewLayer();
  protected readonly turretRange=new RangeOutlineLayer();
  protected readonly facilityLinks=new FacilityLinkLayer();
  protected readonly mapOutline=new MapOutlineLayer();
  protected readonly constructionPreview=new ConstructionPreviewLayer(false,!!this.applicationContext);
  /** Ghosts of the placed constructions (blueprints and frames). */
  protected readonly constructionGhosts=new ConstructionGhosts(!!this.applicationContext);
  protected areaIndex: AreaIndex | undefined;
  private areaIndexWorld:World|undefined;
  private zoneQueryFrontier:World|undefined;
  protected orderTargetIndex: OrderTargetIndex | undefined;
  protected readonly orderRockPreview=new OrderTargetPreviewLayer();
  protected constructionIndex: ConstructionCellIndex | undefined;
  protected areaSignature = '';
  private drawStyle:DrawStyle='rectangle';
  private strokeGeometry?:{from:Cell;end:Cell;style:DrawStyle;stroke:DesignationStroke;count:number};
  protected designationControlHeld=false;
  protected areaDrag: ({ pointerId: number; action: AreaAction|'uninstall'; from: Cell }
    | { pointerId:number; allowed:boolean; from:Cell }
    | { pointerId: number; kind: StrokeBuildKind; from: Cell; material?: ConstructionMaterial }) | null = null;
  onArea: (action: AreaAction|'uninstall', from: Cell, to: Cell, cells?:readonly number[]) => void = () => {};
  onCarpetEyedropper:(cell:Cell)=>void=()=>{};
  onAllowedAreaPaint:(enabled:boolean,from:Cell,to:Cell,cells?:readonly number[])=>void=()=>{};
  protected allowedAreaTarget:number|undefined;
  onExitOrder: () => void = () => {};
  onBuildLine: (kind: StrokeBuildKind, from: Cell, to: Cell, material?: ConstructionMaterial, cells?:readonly number[]) => void = () => {};
  onAreaPreview: (info: { width: number; height: number; eligible: number; skipped: number; line?: boolean } | null) => void = () => {};
  protected readonly raycaster = new THREE.Raycaster();
  protected readonly ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  protected readonly pointer = new THREE.Vector2();
  protected readonly hit = new THREE.Vector3();

  protected readonly keys = new Set<string>();
  protected readonly pileChunks = new Map<string, VisualChunk>();
  protected readonly staticMaterial = createSurfaceMaterial('diffuse',0xffffff, { vertexColors: true });
  protected readonly terrainPlainMaterial = opaqueGroundExplorationMaterial256(createSurfaceMaterial('diffuse',0xffffff,{vertexColors:true}));
  // Keep texture identity stable: terrain and water can share one GPU image and
  // one shader graph even when a new map or the texture option replaces pixels.
  protected readonly terrainPaintTexture=new THREE.DataTexture(new Uint8Array([255,255,255,0]),1,1);
  protected readonly terrainPaintStaging=new THREE.DataTexture(
    new Uint8Array((3*TERRAIN_PAINT_PIXELS_PER_CELL)**2*4),3*TERRAIN_PAINT_PIXELS_PER_CELL,3*TERRAIN_PAINT_PIXELS_PER_CELL);
  protected readonly terrainPaintPatchSource=new THREE.Box2(new THREE.Vector2(),new THREE.Vector2());
  protected readonly terrainPaintPatchDestination=new THREE.Vector2();
  protected terrainPaintResident=false;
  protected readonly terrainPaintMaterial = opaqueGroundExplorationMaterial256(createSurfaceMaterial('diffuse',0xffffff,{vertexColors:false,map:this.terrainPaintTexture}));
  private readonly terrainCommandMaterialOwners435=this.applicationContext?[
    createOwnedMaterialResources435(this.terrainPlainMaterial,{textures:[],arrayTextures:[],sharedGroups:[]}),
    createOwnedMaterialResources435(this.terrainPaintMaterial,{textures:[this.terrainPaintTexture],arrayTextures:[],sharedGroups:[]}),
  ]:[];
  protected readonly staticPaint=createStylizedSurfaceTexture('vegetation');
  protected readonly texturedStaticMaterial=createSurfaceMaterial('diffuse',0xffffff,{vertexColors:true,map:this.staticPaint});
  protected readonly waterMaterial = material(0xffffff, { vertexColors: true, roughness: 0.45, metalness: 0.08 });
  protected readonly paintedWater=new PaintedWater(this.terrainPaintTexture,this.environmentLighting.configure,this.animationDetail);
  protected readonly clouds=new WeatherCloudLayer(this.animationDetail,this.decorOcclusion);
  protected readonly precipitation=new WeatherPrecipitationLayer(this.animationDetail);
  protected readonly boxes = new BoxBatches(this.environmentLighting.configure,this.ownedOpaqueRevisions435?.producer('box'));
  protected readonly geysers=new GeyserLayer256(this.boxes);
  protected readonly snowSurface=new SnowSurfaceLayer(this.environmentLighting.configure,!!this.applicationContext);
  protected readonly recreationHints = new RecreationHints(this.boxes);
  protected readonly resources = new ResourceLayer(this.resourceGroup, this.staticMaterial,this.texturedStaticMaterial,this.animationDetail,{pastelTexture:this.staticPaint,configure:this.environmentLighting.configure});
  protected readonly naturalPresentation = new NaturalResourcePresentation();
  protected readonly preparedNaturalPresentation = new PreparedNaturalPresentation();
  protected readonly sceneResources = new SceneResourceIndex();
  protected readonly crops = new CropLayer(this.staticMaterial,this.texturedStaticMaterial,this.staticPaint);
  protected readonly growing = new GrowingZoneLayer(this.boxes);
  protected readonly allowedAreaLayer=new AllowedAreaLayer(this.boxes);
  protected readonly rocks = new RockLayer(this.environmentLighting.configure);
  protected readonly plants = new PlantClusterLayer(this.staticMaterial,this.texturedStaticMaterial,this.animationDetail,this.staticPaint);
  protected readonly designations:DesignationIconLayer;
  protected readonly daylight: DayNightLayer;
  protected readonly pausedShadow = new PausedShadowCache();
  protected world: World | null = null;
  protected structureKey = '';
  protected jobKey = '';
  private readonly jobSignature=new PhysicalJobSignature();
  private readonly roofDesignationSignature=new RoofDesignationSignature();
  protected designationKey = '';
  protected storageKey = '';
  protected readonly furniturePresentation = new FurniturePresentation();
  // The public Core remains RAW. Only the non-exported MAIN subclass creates
  // a preparation owner for its fixed readers; immutableSnapshot is not authority.
  protected createStructurePreparation():SceneStructurePreparation|undefined { return undefined; }
  protected readonly structurePreparation=this.createStructurePreparation();
  protected preparedStructures:ReturnType<SceneStructurePreparation['read']>|undefined;
  protected readonly structureSignature = this.structurePreparation?.signature ?? new StructurePresentationSignature();
  protected readonly storageSignature = new StoragePresentationSignature();
  protected readonly homeSignature = new HomePresentationSignature();
  protected tool = 'select';
  protected treePlacementId:number|undefined;
  setTreePlacement(pileId:number|undefined):void {this.treePlacementId=pileId;this.updateHover();}
  protected furniturePlacement:Structure|undefined;
  setFurniturePlacement(object:Structure|undefined):void {this.furniturePlacement=object;this.updateDeepResources();this.updateHover();}
  protected placementRotation: Orientation = 0;
  protected hoverCell: { x: number; z: number } | null = null;
  protected wallCutaway = false;
  protected grassVisible = true;
  protected texturesEnabled=true;
  protected terrainPaintDirty=true;
  protected terrainGeometryDirty=false;
  protected lastFrame = 0;
  protected snapshotAt = 0;
  protected timeFrom = 0;
  protected timeTo = 0;
  protected snapshotDuration = 120;
  protected disposed = false;
  protected preparing = false;
  protected presentationStopped = false;
  private presentationSuspendedUntilFrame325 = false;
  protected pointerDown: { x: number; y: number; button: number; pointerId: number } | null = null;

  constructor(renderer: THREE.WebGPURenderer, groundGrassEnabled: boolean, protected readonly rendererLifetime: RendererLifetime, protected readonly hostPort:SceneRenderHostPort) {
    this.renderer = renderer; if(this.applicationContext)this.drawPreparationShortcut=DrawPreparationShortcut.install(renderer); this.ownedOpaqueRevisions435?.attach(renderer,this.scene,this.environmentLighting.exploration.ownedObjectUniforms435(),[this.environmentLighting.map,this.environmentLighting.exploration.map,this.staticPaint]); this.designations=new DesignationIconLayer(hostPort.loadTexture);
    this.wildlife=new WildlifeLayer(this.environmentLighting.configure,hostPort.loadTexture,this.animationDetail,!!this.applicationContext);
    try {
    const lost = renderer.onDeviceLost.bind(renderer);
    renderer.onDeviceLost = info => { lost(info); this.reportFailure(`Périphérique graphique perdu : ${info.message}`); };
    renderer.onError = (info: unknown) => {
      const detail = typeof info === 'object' && info !== null && 'message' in info ? String(info.message) : String(info);
      this.reportFailure(`Erreur du périphérique graphique : ${detail}`);
    };
    this.scene.matrixAutoUpdate = false;
    // Closed producers keep these local transforms for their whole lifetime.
    // Doors, arrivals and overlays still update their moving descendants.
    // Floor, filth and roof surfaces write world placement in their buffers.
    if(this.applicationContext)for(const object of [
      this.terrainGroup,this.resourceGroup,this.structureGroup,this.jobGroup,this.pileGroup,this.storageGroup,
      this.hygiene.group,this.hygiene.filth.mesh,this.roofs.surface,...this.roofs.surface.children,this.roofs.areas,
      this.doors.group,this.walls.group,this.crops.group,this.growing.group,this.allowedAreaLayer.group,
      this.constructionPreview.group,this.constructionGhosts.group,this.recreationHints.group,this.actionFeedback.group,
      this.structureVfx.group,this.podRescue.group,this.orbitalDelivery.group,this.startingArrival.group,this.raidPods.group,
      this.animalCargo.group,this.wind.group,this.snowSurface.group,this.geysers.group,
    ])retainFixedLocalMatrix(object);
    // WebGPU has selected its HDR/MSAA target before this public callback, but
    // has not begun the scene pass. Composing here avoids an intermediate screen
    // output transform while preserving room -> bundles -> objects draw order.
    this.scene.onBeforeRender = (_renderer, scene, camera) => this.composeRoomBeforeRender(scene, camera);
    this.resources.compiledAttributeChanged435=(attribute,start,count)=>this.staticSceneCompiler435?.patchAttribute(attribute,start,count);
    this.resources.compiledMaterialsChanged435=()=>{this.ownedOpaqueRevisions435?.invalidateResources();this.reconcileStaticCompiler435();};
    this.environmentLighting.configure(this.staticMaterial);
    this.environmentLighting.configure(this.terrainPlainMaterial);
    this.environmentLighting.configure(this.terrainPaintMaterial);
    this.environmentLighting.configure(this.texturedStaticMaterial);
    this.environmentLighting.configure(this.waterMaterial);
    this.terrainPaintTexture.colorSpace=THREE.SRGBColorSpace;
    this.terrainPaintTexture.magFilter=THREE.LinearFilter;
    this.terrainPaintTexture.minFilter=THREE.LinearMipmapLinearFilter;
    this.terrainPaintTexture.generateMipmaps=true;
    this.terrainPaintTexture.wrapS=this.terrainPaintTexture.wrapT=THREE.ClampToEdgeWrapping;
    this.terrainPaintTexture.onUpdate=()=>{this.terrainPaintResident=true;};
    this.terrainPaintTexture.needsUpdate=true;
    this.terrainPaintStaging.colorSpace=THREE.SRGBColorSpace;
    this.terrainPaintStaging.magFilter=THREE.LinearFilter;
    this.terrainPaintStaging.minFilter=THREE.LinearFilter;
    this.terrainPaintStaging.generateMipmaps=false;
    this.terrainPaintStaging.wrapS=this.terrainPaintStaging.wrapT=THREE.ClampToEdgeWrapping;
    // Renderer-owned shared material survives deletion of an individual chunk.
    // Reusing its node graph also avoids compiling a pipeline per tree batch.
    this.staticMaterial.userData.rendererOwned = true;
    this.terrainPlainMaterial.userData.rendererOwned = true;
    this.terrainPaintMaterial.userData.rendererOwned = true;
    this.texturedStaticMaterial.userData.rendererOwned = true;
    this.waterMaterial.userData.rendererOwned = true;
    this.backend = hostPort.backend();
    this.resources.setFixedTreeAtlasAvailable(this.backend==='WebGPU');
    if(this.backend==='WebGPU')this.rocks.configureRockFinalRuntime({declarations:(input,oldGpu,oldCpu)=>this.rockFinalBudgetDeclarations(input,oldGpu,oldCpu),size:1024,density:48,maxCellPixels:24,returnCellPixels:20});
    this.rocks.compiledMaterialsChanged435=()=>{this.ownedOpaqueRevisions435?.invalidateResources();this.reconcileStaticCompiler435();};
    const context = renderer.getContext() as GPUCanvasContext | WebGL2RenderingContext;
    if ('getConfiguration' in context) {
      const device = context.getConfiguration()?.device;
      // Three deliberately ignores reason=destroyed. Watch our configured
      // device too, so an explicit diagnostic destroy follows the real loss
      // notification path; normal disposal is already guarded by disposed.
      void device?.lost.then(info => this.reportFailure(`Périphérique graphique perdu : ${info.message || info.reason}`));
    }
    this.textureDimensionLimit = 'getConfiguration' in context
      ? context.getConfiguration()?.device.limits.maxTextureDimension2D ?? 1
      : Number(context.getParameter(context.MAX_TEXTURE_SIZE));
    if (!Number.isSafeInteger(this.textureDimensionLimit) || this.textureDimensionLimit < 1) this.textureDimensionLimit = 1;
    renderer.setPixelRatio(Math.min(hostPort.pixelRatio(), 1.8));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    renderer.info.autoReset = false;
    hostPort.attachSurface(this.backend);
    this.daylight = new DayNightLayer(this.scene);
    this.invalidatePausedShadow();
    this.landscape.add(this.plants.group,this.overview.group,this.terrainGroup,this.resourceGroup,this.rocks.group);
    this.scene.add(this.mechanoids.group);
    this.scene.add(this.geysers.group);
    this.scene.add(this.deepResources.mesh,this.areaPreview.mesh,this.turretRange.mesh,this.facilityLinks.mesh,this.mapOutline.mesh,this.orderRockPreview.mesh,this.landscape,this.pileGroup,this.hygiene.group,this.wind.group,this.wildlife.mesh,this.wildlife.flames,this.animalCargo.group,this.ropes.mesh,this.fires.mesh,this.projectiles.mesh,this.roofs.surface,this.roofs.areas,this.doors.group,this.walls.group,this.crops.group, this.growing.group, this.allowedAreaLayer.group, this.structureGroup, this.jobGroup, this.designations.mesh, this.storageGroup, this.pawns.group,this.clouds.mesh,this.precipitation.mesh);
    if (groundGrassEnabled) {
      this.grass = this.createGrass();
      this.grass.setTerrainPaint(this.terrainPaintTexture);
      this.scene.add(this.grass.mesh);
    }
    this.rig = hostPort.createCamera();
    const hoverMat = new THREE.MeshBasicNodeMaterial({ color: 0xf9ebae, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, forceSinglePass:true });
    // A zero-thickness cursor has no front/back transparency ordering.
    this.hover = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96), hoverMat);
    this.hover.rotation.x = -Math.PI / 2;
    this.hover.position.y = 0.08;
    this.hover.visible = false;
    this.hover.renderOrder = GROUND_OVERLAY_RENDER_ORDER.hover;
    const selectionGeometry=new THREE.BufferGeometry();
    // A degenerate resident triangle warms the same position-only selection
    // pipeline under loading, before the first object inspection.
    selectionGeometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(9),3));
    this.objectSelection = new THREE.Mesh(selectionGeometry,new THREE.MeshBasicNodeMaterial({color:0xfff5d6,side:THREE.DoubleSide,depthTest:false,depthWrite:false,transparent:true,opacity:1,forceSinglePass:true}));
    this.objectSelection.visible=false;this.objectSelection.frustumCulled=false;this.objectSelection.renderOrder=GROUND_OVERLAY_RENDER_ORDER.selection;
    this.dragMeasureLabels.mesh.name='drag-measure-glyphs';this.dragMeasureLabels.mesh.renderOrder=9;
    this.scene.add(this.hover,this.constructionPreview.group,this.constructionGhosts.group,this.objectSelection,this.recreationHints.group,this.actionFeedback.group,this.journalBubbles.mesh,this.dragMeasureLabels.mesh,this.actionParticles.group,this.structureVfx.group,this.podRescue.group,this.orbitalDelivery.group,this.startingArrival.group,this.raidPods.group);
    } catch (error) {
      try { this.dispose(); } catch { /* Static create also closes the device. */ }
      throw error;
    }
  }

  /** Idempotent failure entry point, also used by controlled native diagnostics.
   * The main lifecycle pauses the authoritative worker and offers reconstruction. */
  reportFailure(message: string): void {
    if (this.disposed || this.fatalError) return;
    this.fatalError = message;
    this.cancelGraphicsMeasurement('renderer-failed');
    this.renderer.setAnimationLoop(null);
    this.keys.clear();
    if (this.hostPort.selectionReady() && this.rig && this.hover) this.cancelDesignation();
    this.onFatalError(message);
  }

  /** Only callable in development diagnostics. Targets this canvas's actual
   * device/context; never requests or destroys a separate/shared adapter. */
  requestDeviceLossForDiagnostics(): boolean {
    if (!import.meta.env.DEV || this.disposed || this.fatalError) return false;
    const context = this.renderer.getContext() as GPUCanvasContext | WebGL2RenderingContext;
    if ('getConfiguration' in context) {
      const device = context.getConfiguration()?.device;
      if (!device) return false;
      device.destroy(); return true;
    }
    const extension = context.getExtension('WEBGL_lose_context');
    if (!extension) return false;
    extension.loseContext(); return true;
  }

  protected createGrass(): GpuGroundGrassLayer {
    return new GpuGroundGrassLayer(this.environmentLighting.configure, this.textureDimensionLimit, message => {
      this.compatibilityWarning = message;
      this.onCompatibilityWarning(message);
    },this.surfaceTint,this.environmentLighting.configureGrounded,this.animationDetail,this.hygiene.filth.groundTint);
  }

  /** Admissions continue under their original guards while RAF is absent. */
  suspendUntilNextFrame(): void {
    if(this.disposed||this.fatalError||this.presentationStopped)return;
    this.presentationSuspendedUntilFrame325=true;
  }

  /** Only an actual MAIN frame resumes poses from the latest confirmed input. */
  resumeAfterFrameStarvation(): void {
    if(!this.presentationSuspendedUntilFrame325)return;
    this.presentationSuspendedUntilFrame325=false;
    this.visibilityChanged();
  }

  /** Freeze the last prepared scene after a source fault. No World or Native owner is re-admitted. */
  stopPresentation(): void {
    this.cancelGraphicsMeasurement('presentation-stopped');
    this.presentationStopped = true; this.lastFrame = 0; this.keys.clear();
  }

  setWorld(world: World, resetPresentation = false, speed = 1, tracks?: PawnTrack[], immutableSnapshot = false, coreInput297?:object, deferCalmFull297 = false): void {
    if(this.disposed || this.fatalError)return;
    try {
    const coreInput=readNativeCorePhaseInput297(coreInput297);
    if(coreInput297&&(!coreInput||coreInput.kind!=='full'||coreInput.world!==world))throw Error('Invalid Native Full phase owner');
    if(isCorePhysicalSchema297(Number(world.schemaVersion))&&!coreInput)throw Error('Current297 renderer requires its Native Full owner');
    if(this.presentationStopped){if(!resetPresentation)return;this.presentationStopped=false;}
    if(coreInput)this.coreFullInputs297.set(world,coreInput);
    const at=coreInput?coreInput.core/10:world.tick;
    const previous=this.received?.world;
    const reset=resetPresentation||!previous||world.tick<previous.tick||world.seed!==previous.seed||world.width!==previous.width||world.height!==previous.height;
    // Another map: an outline drawn for the previous one no longer applies.
    if(previous&&(world.seed!==previous.seed||world.width!==previous.width||world.height!==previous.height))this.mapOutline?.hide();
    const previousCore=previous&&this.coreFullInputs297.get(previous),ownerChanged=!!coreInput&&!!previousCore&&(coreInput.anchor.epoch!==previousCore.anchor.epoch||coreInput.anchor.mapId!==previousCore.anchor.mapId);
    const calm=deferCalmFull297===true&&!!coreInput&&!reset&&!ownerChanged&&speed>0&&!!tracks;
    if(!calm)this.releaseCalmFullFrame297();
    this.invalidatePausedShadow(reset);
    if(reset){
      this.pendingCore297.length=0;this.latestCoreInput297=undefined;this.appliedCoreAnchor297=undefined;this.appliedCore297=-Infinity;this.actorScene297=undefined;
      this.presentation.clear();this.confirmedJobMarkers.clear();this.constructionGhosts.clear();this.confirmedJobsSource=undefined;
      this.presentedIntentFields=undefined;this.confirmedSurfaceDirty=true;this.confirmedPathDirty=true;
    }
    if(this.confirmedIntentReader?.admit){
      const intents=this.confirmedIntentReader.admit(world);
      if(this.actionFeedback.adoptOrderRoutes(world,this.selectedPawns))this.confirmedPathDirty=true;
      if(intents!==this.confirmedIntents||reset){
        const prior=this.confirmedIntents;
        if(reset||!prior||prior.stockpiles!==intents.stockpiles||prior.growingZones!==intents.growingZones||prior.home!==intents.home||prior.snowClearArea!==intents.snowClearArea||prior.allowedAreas!==intents.allowedAreas||prior.plans369!==intents.plans369||prior.roofBuild!==intents.roofBuild||prior.roofRemove!==intents.roofRemove)this.zoneQueryFrontier=world;
        this.confirmedIntents=intents;this.confirmedIntentsDirty=true;
      }
    }
    this.received={world,speed,tracks,immutableSnapshot,coreInput297};
    this.ownedOpaqueRevisions435?.setDirectCommandReuse(speed===1);
    if(this.holdSurfaceWorld){
      this.pendingSurfaceWorld={world,reset:reset||(this.pendingSurfaceWorld?.reset??false)};
      // A newly admitted authentic Full contains the complete actor frontier
      // for its anchor. Older-anchor phases cannot be presented after it.
      if(coreInput){const retained=this.pendingCore297.filter(input=>input.anchor===coreInput.anchor&&input.world===world);this.pendingCore297.splice(0,this.pendingCore297.length,...retained);}
    }
    this.immutableSnapshot=immutableSnapshot;
    if(immutableSnapshot)this.immutableWorlds.add(world);else this.immutableWorlds.delete(world);
    if(coreInput)this.projectiles.adoptPhase297(coreInput,reset);else this.projectiles.adopt(world,reset);
    if(this.presentationSuspendedUntilFrame325||this.hostPort.hidden())return;
    if(tracks){this.timeline.adopt(at,speed,tracks,this.hostPort.now(),reset||!this.hasTracks,!!this.applicationContext&&immutableSnapshot,!!coreInput);this.hasTracks=true;}
    if(this.holdSurfaceWorld){
      if(speed===0&&!tracks&&this.hasTracks)this.timeline.adopt(at,0,[],this.hostPort.now(),reset,!!this.applicationContext&&immutableSnapshot,!!coreInput);
      this.presentation.discardThrough(at);this.applyWorld(world,reset);return;
    }
    if(speed===0){
      // This World has already been received/admitted. Pause presents this
      // confirmed state now, bypassing only the scene's old playout/5Hz queue.
      if(!tracks&&this.hasTracks)this.timeline.adopt(at,0,[],this.hostPort.now(),reset,!!this.applicationContext&&immutableSnapshot,!!coreInput);
      this.presentation.clear();this.applyWorld(world,reset);this.presentCorePhases297();return;
    }
    if(reset||!tracks){if(!reset)this.presentation.clear();this.applyWorld(world,reset);return;}
    if(calm){
      if(!this.calmFullFrame297)this.calmFullFrame297={frame:this.presentationFrame297+1,anchor:coreInput!.anchor,revision:coreResidentRevision297(coreInput!)};
      this.hasCalmFrameGates297=true;
    }
    this.presentation.push(world,at,calm?this.calmFullFrame297!.frame:undefined);
    // A background/stalled page must not retain an unlimited snapshot history.
    // Recovery replaces the whole presentation, never only one actor's path.
    if(this.presentation.size>64||at-this.timeline.tick>MOTION_HISTORY_TICKS){this.releaseCalmFullFrame297();this.presentation.clear();this.timeline.adopt(at,speed,tracks,this.hostPort.now(),true,!!this.applicationContext&&immutableSnapshot,!!coreInput);this.applyWorld(world,true);return;}
    if(calm)return;
    const due=this.presentation.take(this.timeline.tick,coreInput?undefined:this.hostPort.now());if(due)this.applyWorld(due);
    } catch (error) {
      this.reportFailure(`Adoption de l’affichage interrompue : ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }

  protected applyWorld(world: World, resetPresentation = false): void {
    if(this.holdSurfaceWorld){this.pendingSurfaceWorld={world,reset:resetPresentation||(this.pendingSurfaceWorld?.reset??false)};return;}
    const plan=this.canBakeTrees?this.resources.inspectFixedTreeCohort(world,resetPresentation,this.immutableWorlds.has(world)):undefined;
    if(plan&&this.resources.fixedTreeNeedsAdmission(plan)){this.deferFixedTreeWorld(world,resetPresentation);return;}
    this.applyAdmittedWorld(world,resetPresentation,plan);this.deferDirtySharedSurfaces(resetPresentation);
  }
  private applyAdmittedWorld(world:World,resetPresentation=false,treePlan?:FixedTreeCohortPlan):void{
    const phase=this.coreFullInputs297.get(world),retainOpaque=canRetainOpaqueWorld435(this.world,world,this.appliedCoreAnchor297,phase?.anchor,!!this.applicationContext&&!!this.world&&this.immutableWorlds.has(this.world)&&this.immutableWorlds.has(world),resetPresentation);
    const section=retainOpaque&&phase?.residentRevision!==undefined&&phase.anchor===this.appliedCoreAnchor297;
    this.appliedCoreAnchor297=phase?.anchor;this.appliedCore297=phase?.core??-Infinity;this.actorScene297=phase?.actorScene;this.animalMealsPatched297=false;
    const calm=this.calmFullFrame297;if(calm&&phase?.anchor.epoch===calm.anchor.epoch&&phase.anchor.mapId===calm.anchor.mapId&&coreResidentRevision297(phase)>=calm.revision)this.calmFullFrame297=undefined;
    this.ownedOpaqueRevisions435?.setEnabled(!!this.applicationContext&&this.immutableWorlds.has(world));this.ownedOpaqueRevisions435?.adoptWorldContinuity435(retainOpaque);
    if(!this.immutableWorlds.has(world))this.applicationContext?.clear();
    ownActorPlaybackWorld435(world,!!this.applicationContext&&this.immutableWorlds.has(world));
    try{this.resources.beginFixedWorldApplication(world,treePlan,resetPresentation,this.immutableWorlds.has(world));withPileSurfaceReads(()=>this.applyWorldWithinSurfaceReads(world,resetPresentation,section),this.applicationContext?.readSupports);if(this.applicationContext?.read(world))this.applicationContext.commit(world);this.resources.completeFixedWorld(world,treePlan,this.immutableWorlds.has(world));}
    catch(error){this.ownedOpaqueRevisions435?.invalidateResources();this.resources.abortFixedWorldApplication();this.applicationContext?.abort();throw error;}
  }

  private applyWorldWithinSurfaceReads(world: World, resetPresentation = false, section = false): void {
    if (this.disposed) return;
    if(this.zoneQueryFrontier&&this.zoneFrontierReached(world,this.zoneQueryFrontier))this.zoneQueryFrontier=undefined;
    this.invalidatePausedShadow(resetPresentation);
    // A same-map redraw discards uncommitted pointer gestures, not a
    // pending context-menu query against the current selection.
    if (resetPresentation) this.cancelDesignation('presentation');
    this.areaIndex = undefined; this.areaIndexWorld=undefined; this.constructionIndex = undefined; this.areaSignature = '';
    this.orderTargetIndex=undefined;
    const now = this.hostPort.now();
    const previousWorld = this.world;
    const resourceGraphicsRevision=section?this.resources.worldGeometryRevision:undefined;
    const changedStructureKinds=section&&previousWorld?this.changedStructureKinds(previousWorld,world):undefined;
    // Worker deltas keep immutable terrain/resources references stable. A changed
    // collection is inspected once; ordinary pawn snapshots do not scan the map.
    const newMap = !previousWorld||previousWorld.seed!==world.seed||previousWorld.width!==world.width||previousWorld.height!==world.height||previousWorld.scenario?.id!==world.scenario?.id||previousWorld.scenario?.revision!==world.scenario?.revision||
      previousWorld.site?.hilliness!==world.site?.hilliness||previousWorld.site?.revision!==world.site?.revision||previousWorld.site?.biome!==world.site?.biome;
    const changedTiles=terrainTileChanges(previousWorld,world,!!previousWorld&&this.immutableWorlds.has(previousWorld)&&this.immutableWorlds.has(world));
    if(newMap)this.mechanoids.reset();
    const terrainChanges=terrainSurfaceChanges(previousWorld,world,changedTiles);
    // External setWorld callers may mutate tile collections in place. Only
    // decoder snapshots promise identity-stable unchanged tiles.
    const immutableTileChanges=this.immutableSnapshot?changedTiles??undefined:undefined;
    const groundChanged=terrainChanges===null||terrainChanges.length>0;
    if(this.confirmedIntents&&(groundChanged||newMap||!!previousWorld?.snow!==!!world.snow||changedTiles===null||changedTiles.length>0))this.confirmedSurfaceDirty=true;
    if (newMap) {this.stopFollowingPawn();this.cancelDesignation();this.shadowRefresh.invalidate();}
    // The worker epoch distinguishes a checkpoint from an ordinary delta even
    // if terrain content and simulation tick match a previous session.
    const rewound = !!previousWorld && world.tick < previousWorld.tick;
    const resetPoses = resetPresentation || newMap || rewound;
    if(resetPoses)this.animationDetail.reset();
    // Speed changes can reset animation sampling at the same site. Preserve
    // the travelled distance so stopping the wind never snaps the wall paint.
    if(newMap || rewound)this.dioramaAtmosphere.reset();
    // Advance memberships only for the World actually applied to the scene.
    // The journal/full capture establishes the context; a public flag alone
    // cannot certify a sparse traversal or cross a missing publication.
    const resourceFrame = this.immutableWorlds.has(world) ? this.sceneResources.adopt(world,resetPoses) : undefined;
    if(!resourceFrame)this.sceneResources.clear();
    const application=this.immutableWorlds.has(world)?this.applicationContext?.prepare(world,resetPoses,changedTiles,resourceFrame):undefined;
    this.world = world;
    this.appliedResourceFrame=resourceFrame;this.designations.adoptTrees(world,this.designationTreeAt(world));
    this.paintedWater.adoptRiverWater(world);
    if(this.environmentLighting.exploration.adopt(world,newMap||resetPoses,previousWorld&&this.immutableWorlds.has(previousWorld)&&this.immutableWorlds.has(world)?changedTiles:null))this.invalidatePausedShadow();
    if (newMap) { this.configureDiorama(); this.configureRoom(); }
    this.updateDeepResources();
    if(newMap||previousWorld?.fires!==world.fires||!changedStructureKinds||changedStructureKinds.has('campfire')||changedStructureKinds.has('torch-lamp'))this.fires.adopt(world,newMap);
    if(newMap||!changedStructureKinds||changedStructureKinds.has('wind-turbine'))this.wind.adopt(world,newMap);
    this.environmentLighting.update(world);
    this.snowSurface.update(world,newMap,immutableTileChanges);
    if(!this.snowSurface.group.parent)this.scene.add(this.snowSurface.group);
    if(groundChanged) {
      if(terrainChanges===null||this.terrainPaintDirty)this.terrainPaintDirty=true;
      else if(this.texturesEnabled){
        const rect=this.terrainPaintResident?singleTerrainPaintPatchRect(world,terrainChanges):null;
        patchTerrainPaintTexture(this.terrainPaintTexture,world,terrainChanges,rect!==null);
        if(rect)this.uploadTerrainPaintPatch(rect);
        else this.terrainPaintResident=false;
      }
      else this.terrainPaintDirty=true;
      if(this.texturesEnabled)this.refreshTerrainPaint(world);
      const waterTopologyChanged=terrainChanges===null||terrainChanges.some(i=>isWaterTerrain(terrainPresentationType(previousWorld!,i))!==isWaterTerrain(terrainPresentationType(world,i)));
      if(this.texturesEnabled&&!waterTopologyChanged){
        // Painted terrain reads its colour from the map. A soil/grass/stone
        // change does not alter its quad or bank geometry. Keep the plain
        // vertex colours marked dirty for a later texture-off switch.
        this.terrainGeometryDirty=true;
      }else{
        buildTerrain(world,this.terrainGroup,this.texturesEnabled?this.terrainPaintMaterial:this.terrainPlainMaterial,this.texturesEnabled?this.paintedWater.material:this.waterMaterial,this.texturesEnabled);
        this.overview.rebuildTerrain(this.terrainGroup);
        this.terrainGeometryDirty=false;
      }
    }
    this.rocks.update(world,newMap,immutableTileChanges);
    if(!this.rocks.group.parent)this.scene.add(this.rocks.group);
    if (newMap) {
      this.boxes.clear();
      this.clouds.configureMap(world.width, world.height);
      this.precipitation.configureMap(world.width, world.height);
      this.paintedWater.reset();
      this.rig.configureMap(world.width, world.height, world.scenario?.landing);
      this.daylight.configureShadow(world.width, world.height);
      this.resize();
    }
    const previousTunnels=previousWorld?.infestation461?.tunnels,tunnels=world.infestation461?.tunnels;
    if((previousTunnels?.length||tunnels?.length)&&(newMap||resetPresentation||!sameInfestationMarkers461(previousTunnels,tunnels))){
      this.boxes.set(this.structureGroup,'infestation-tunnels',infestationMarkerParts461(tunnels));
    }
    const oldArrivals=previousWorld?.crashedShipIncoming462,arrivals=world.crashedShipIncoming462;
    if((oldArrivals?.length||arrivals?.length)&&(newMap||resetPresentation||!sameIncomingShipParts462(oldArrivals,arrivals))){
      this.boxes.set(this.structureGroup,'crashed-ship-arrivals',incomingShipParts462(arrivals));
    }
    const oldMeteorites=previousWorld?.meteorites465?.incoming,meteorites=world.meteorites465?.incoming;
    if((oldMeteorites?.length||meteorites?.length)&&(newMap||resetPresentation||!sameMeteoriteParts465(oldMeteorites,meteorites))){
      this.boxes.set(this.structureGroup,'meteorite-arrivals',meteoriteParts465(meteorites));
    }
    if(application)this.hygiene.updateWorld(world,this.boxes,newMap);
    else this.hygiene.update(world,this.boxes,newMap);
    // Grass's existing coverage texel carries the newly adopted filth-cell
    // candidate flag, including the first image after a stain appears/moves.
    this.grass?.update(world,newMap,immutableTileChanges,resourceFrame);
    if (previousWorld?.resources !== world.resources || newMap || this.preparedNaturalPresentation.hasFrameChange(world) || this.preparedNaturalPresentation.active&&!this.immutableWorlds.has(world) || Math.floor(previousWorld.tick / 25) !== Math.floor(world.tick / 25)) this.updateResources(world, newMap,resourceFrame);
    const packageKey=(world.packed??[]).filter(p=>p.owner.type==='ground').map(p=>`${p.building.id}:${p.building.material}:${p.owner.type==='ground'?`${p.owner.x}:${p.owner.z}`:''}`).join('|');
    if(this.confirmedIntents)this.roofs.updatePhysical(world,this.wallCutaway,newMap);
    else this.roofs.update(world,this.boxes,this.wallCutaway,newMap);
    if(this.roofAreasVisible&&!this.confirmedIntents){const key=`${(world.roofing?.build??[]).join(',')};${(world.roofing?.remove??[]).join(',')}`;
      if(key!==this.roofTintKey||newMap){this.roofTintKey=key;this.zonesTintDirty=true;}}
    // A Full supersedes every frontier door/pose/pile patch received since the
    // last one. Cargo hand-offs continue from the piles last presented.
    const cargoPrevious=this.pileView297??previousWorld;
    this.doorPatches297.clear();this.posePatches297.clear();this.phaseJobs297.clear();this.pilePatches297.clear();this.patchedPiles297=undefined;this.pileView297=undefined;
    const prepared=this.preparedStructures=application?.structures??this.structurePreparation?.read(world,resetPoses);
    if(prepared)this.doors.updateNative(world,this.wallCutaway,resetPoses,prepared.doors,prepared.axes,prepared.gateAxes);
    else this.doors.update(world,this.wallCutaway,resetPoses);
    const residentStructureKey=prepared?this.structurePreparation!.signature.readResident(world,prepared.axesKey,packageKey,resetPoses):undefined;
    const structureKey = residentStructureKey??(prepared
      ? this.structurePreparation!.signature.readConfirmed(world.structures,prepared.axesKey,packageKey,prepared.indices,resetPoses)
      : this.structureSignature.read(world.structures,[...doorOrientations(world)].join(':'),packageKey,resetPoses));
    if (structureKey !== this.structureKey || newMap) { this.structureKey = structureKey; this.buildStructures(world); }
    if(this.geysers.adopt(world,newMap))this.invalidatePausedShadow();
    this.turretTops.update(world,this.structureGroup,this.boxes,resetPoses);this.newTurretTops.update(world,this.structureGroup,this.boxes,resetPoses);
    // The displayed count, not a generic 5% work bucket, owns frame tiles.
    // Non-frame work doesn't change this batch at all.
    const jobKey = this.jobSignature.read(world,this.immutableWorlds.has(world));
    const jobsChanged=jobKey!==this.jobKey||newMap||resetPoses;
    if (jobsChanged) { this.jobKey = jobKey; this.buildJobs(world); }
    // Chunk permissions and unscheduled roof intentions have no Job. Check
    // their small primitive signature at adoption, never in the RAF loop.
    const designationKey=`fog:${this.environmentLighting.exploration.field.revision};`+world.piles.filter(p=>p.kind==='chunk'&&p.haulRequested&&p.owner.type==='ground')
      .map(p=>p.owner.type==='ground'?`${p.id}:${p.owner.x}:${p.owner.z}`:'').join('|')
      +';'+this.roofDesignationSignature.read(world,this.immutableWorlds.has(world),application?.roofs.roofKey);
    if(jobsChanged||designationKey!==this.designationKey){this.designationKey=designationKey;if(this.confirmedIntents)this.confirmedDesignationsDirty=true;else this.designations.update(world,undefined,this.designationTreeAt(world));}
    if(resetPoses)this.homeSignature.clear();
    // Closed MAIN owns every designation fill through presentConfirmedIntents.
    // An older played World must not restore stale plans, or consume a zone
    // producer's change before the common tint/contour transaction sees it.
    if(!this.confirmedIntents){
      const residentStorage = this.immutableWorlds.has(world);
      const homeKey = residentStorage ? this.homeSignature.readResident(world) : this.homeSignature.read(world.home);
      const stockpileKey = residentStorage ? this.storageSignature.readResident(world,resetPoses) : this.storageSignature.read(world.stockpiles,resetPoses);
      const storageKey = `${homeKey};${stockpileKey};snow:${world.snowClearArea?.join(',')??''};surface:${world.snow?this.snowSurface.surfaceRevision:0}`;
      if (storageKey !== this.storageKey || newMap || groundChanged) { this.storageKey = storageKey; this.buildStorage(world); }
      const planKey369=planOverlaySignature369(world);
      if(planKey369!==this.planKey369||newMap){this.planKey369=planKey369;this.planTintPlacements369=planOverlayPlacements369(world);this.zonesTintDirty=true;}
    }
    if (newMap || previousWorld?.resources !== world.resources || this.crops.hasPreparedFrameChange(world) || Math.floor((previousWorld?.tick ?? -1) / 25) !== Math.floor(world.tick / 25)) this.crops.update(world, newMap, this.immutableWorlds.has(world),resourceFrame);
    const zoneChanged=!this.confirmedIntents&&this.updateGrowingZones(newMap);
    if(!this.confirmedIntents&&this.allowedAreaLayer.updateIntents(world,world.allowedAreas,this.allowedAreaTarget,newMap))this.zonesTintDirty=true;
    if(zoneChanged||newMap)this.zonesTintDirty=true;
    this.pawns.adoptCargo(cargoPrevious??undefined,world,this.hasTracks?this.timeline.tick:world.tick,
      !resetPoses&&this.hasTracks&&(this.received?.speed??0)>0);
    this.updatePiles(world, newMap);
    const paused=this.received?.world===world&&this.received.speed===0;
    const oldBlend = this.pawns.blend.value;
    this.snapshotDuration = !paused && previousWorld && world.tick >= previousWorld.tick ? Math.min(200, Math.max(70, now - this.snapshotAt)) : 0;
    this.snapshotAt = now;
    this.timeFrom = resetPoses||paused ? world.tick / TICKS_PER_SECOND : this.pawns.time.value;
    this.timeTo = world.tick / TICKS_PER_SECOND;
    this.pawns.blend.value = resetPoses||paused ? 1 : 0;
    this.pawns.update(world, resetPoses||paused ? 1 : oldBlend, resetPoses);
    if(resetPoses)this.actionParticles.reset();
    this.actionParticles.update(world,this.pawns.feedbackSource,this.wildlife);
    if(prepared)this.structureVfx.adoptNative(world,newMap,prepared.axes,prepared.effects);
    else this.structureVfx.adopt(world,newMap);
    this.podRescue.adopt(world);this.orbitalDelivery.adopt(world);
    if(this.startingArrival.adopt(world,resetPoses))this.invalidatePausedShadow();
    if(this.raidPods.adopt(world))this.invalidatePausedShadow();
    this.resources.adoptChopWork(previousWorld??undefined,world,resetPoses,resourceFrame,this.hasTracks?this.timeline.tick/TICKS_PER_SECOND:paused?this.timeTo:this.timeFrom);
    this.actionFeedback.update(world,this.selectedPawns,this.pawns.feedbackSource!,!!this.confirmedIntents);
    this.journalBubbles.adopt(world,newMap||resetPoses,this.immutableWorlds.has(world));
    this.wildlife.update(world,this.hasTracks?this.timeline:undefined,resetPoses,this.pawns);
    this.animalCargo.update(world,this.hasTracks?this.timeline:undefined,resetPoses);
    this.mechanoids.update(world,this.hasTracks?this.timeline:undefined,resetPoses,this.pawns);
    this.graphicsStyle.flushPaint();
    this.queuePausedTreeTextures();
    this.ropes.adopt(world,resetPoses);
    this.landscape.refresh(this.backend==='WebGPU'&&this.overview.group.visible);
    const onlyIntentZones=!!this.confirmedIntents&&!!this.selectedObjects.length&&this.selectedObjects.every(isIntentZoneSelection);
    if(!onlyIntentZones&&(this.selectedObject?.kind!=='growing'||zoneChanged))this.updateSelectedObject();
    this.confirmedPathDirty=!!this.confirmedIntents;
    this.presentConfirmedIntents();
    this.refreshZonesTint();
    this.environmentLighting.exploration.bind(this.scene);
    this.updateHover();
    if(!section||groundChanged||changedTiles?.length||this.resources.worldGeometryRevision!==resourceGraphicsRevision)this.reconcileStaticCompiler435();
  }

  private changedStructureKinds(previous:World,world:World):ReadonlySet<Structure['kind']>|undefined {
    const kinds=new Set<Structure['kind']>();
    if(previous.structures===world.structures)return kinds;
    const journal=readResidentCollectionChanges379(previous,world,'structures');
    if(!journal)return;
    const touched=new Set<number>();
    for(const edge of journal.edges){
      for(const row of edge.added)touched.add(row.id);
      for(const row of edge.removed)touched.add(row.id);
      for(const row of edge.updated)touched.add(row.id);
    }
    for(const id of touched){
      const before=journal.before.source(id),after=journal.after.source(id);
      if(before===undefined&&journal.before.capturedSource(id)!==undefined||after===undefined&&journal.after.capturedSource(id)!==undefined)return;
      if(before!==undefined)kinds.add(previous.structures[before]!.kind);
      if(after!==undefined)kinds.add(world.structures[after]!.kind);
    }
    return kinds;
  }

  setFloorSelection(floor:BuildableFloorKind|undefined):void {
    if(floor!==this.selectedFloor)this.cancelDesignation();this.selectedFloor=floor;this.updateHover();
  }
  setConstructionMaterial(value:ConstructionMaterial|undefined):void {
    if (this.constructionMaterial!==value && this.areaDrag) this.cancelDesignation();
    this.constructionMaterial=value;this.updateHover();
  }

  setTool(tool: string,style?:DrawStyle): void {
    if (tool !== this.tool) this.cancelDesignation();
    const areaOverlay=(value:string)=>value==='home'||value==='remove-home'?'home':value==='snow-clear'||value==='remove-snow-clear'?'snow':undefined;
    const areaBefore=areaOverlay(this.tool),zonesBefore=this.ordinaryZonesVisible();
    this.tool = tool;
    const category=drawStyleCategory(tool);
    this.drawStyle=style??(category?DRAW_STYLE_CATEGORIES[category][0]:'rectangle');
    if(tool!=='replant-tree')this.treePlacementId=undefined;
    this.updateDeepResources();
    if(this.updateGrowingZones(false))this.zonesTintDirty=true;
    if(this.world&&areaBefore!==areaOverlay(tool))this.buildStorage(this.world,false,true);
    if(zonesBefore!==this.ordinaryZonesVisible()){this.zonesTintDirty=true;this.updateSelectedObject();}
    this.syncZoneVisibility();
    const color = tool === 'cancel' ? 0xe6876a : tool === 'select' ? 0xf9ebae : 0x9dd9ca;
    (this.hover.material as THREE.MeshBasicNodeMaterial).color.setHex(color);
    this.hostPort.cursor(tool === 'select' ? 'default' : 'crosshair');
    this.refreshZonesTint();
    this.environmentLighting.exploration.bind(this.scene);
    this.updateHover();
  }

  setPlacementRotation(orientation: Orientation): void {
    this.placementRotation = orientation;
    this.updateHover();
  }

  setDrawStyle(style:DrawStyle):void {
    if(this.drawStyle===style)return;
    this.drawStyle=style;
    if(this.areaDrag)this.updateAreaPreview();
  }

  /** A gesture is an uncommitted intention. Losing focus, changing tools/maps or
   * pressing Escape must never submit it later through a stray pointerup.
   */
  cancelDesignation(reason: 'interaction' | 'presentation' = 'interaction'): boolean {
    const selecting=this.hostPort.cancelSelection();this.onInteractionCancel(reason);
    const drag = this.areaDrag;
    this.areaDrag = null; this.strokeGeometry=undefined;this.pointerDown = null; this.areaSignature = ''; this.hoverCell = null;
    this.constructionIndex = undefined;this.clearDragMeasures();
    this.onHover(null);
    this.controls.enabled = true;
    if (drag) this.hostPort.releasePointer(drag.pointerId);
    this.areaPreview.hide();
    this.surfaceTint.clearPreview();
    this.designations.clearPreview();
    this.clearOrderTargets();
    this.constructionPreview.hide();
    this.recreationHints.hide();
    this.turretRange.hide();this.turretPreviewVisible=false;this.turretPreviewSignature='';this.turretTintSurfaces=EMPTY_GROUND_OVERLAYS;
    this.hover.visible = false;
    (this.hover.material as THREE.MeshBasicNodeMaterial).opacity = 0.55;
    this.onAreaPreview(null);
    this.refreshGroundOverlays();
    return drag !== null || selecting;
  }

  protected invalidatePausedShadow(urgent=true):void {
    this.pausedShadow.invalidate();
    if(urgent)this.shadowRefresh.invalidate();
    const shadow=(this.room?.lighting.shadowLight ?? this.daylight.light).shadow;
    shadow.autoUpdate=true;
    shadow.needsUpdate=true;
  }

  /** Presentation only: hidden wall volume remains blocked in the simulation. */
  private roofsVisible=false;
  setRoofsVisible(visible:boolean):void {
    this.roofsVisible=visible;
    this.applyRoofVisibility();
  }
  private applyRoofVisibility():void {
    const visible=this.roofsVisible&&this.followedPawnId===undefined;
    if(this.roofs.surface.visible!==visible)this.invalidatePausedShadow();
    this.roofs.surface.visible=visible;
  }
  /** The two paint layers of the models, independently switchable: the base
   * paint (texturesEnabled) and the custom drawings (style preference). The
   * families that carry drawings keep their textured graph while the base
   * paint is off and the drawings on; their personalized textures then hold
   * the drawings over a flat colour (see texture-personalization). Every
   * other surface takes its plain graph. Settings boundary only. */
  private applyDrawingLayers():void {
    const base=this.texturesEnabled,drawn=base||this.graphicsStyle.personalizedTextures;
    this.boxes.setTexturesEnabled(base,drawn);
    this.doors.setTexturesEnabled(drawn);
    this.resources.setTexturesEnabled(drawn);
    this.crops.setTexturesEnabled(drawn);
    this.pawns.setTexturesEnabled(drawn,base);
    this.wildlife.setTexturesEnabled(drawn,base);
    this.mechanoids.setTexturesEnabled(drawn);
    this.podRescue.setTexturesEnabled(drawn);this.orbitalDelivery.setTexturesEnabled(drawn);
    this.startingArrival.setTexturesEnabled(drawn);this.raidPods.setTexturesEnabled(drawn);
  }
  /** Switch resident material graphs. The plain variants contain no texture
   * sampling node; no image or per-frame CPU work is involved while disabled. */
  setTexturesEnabled(enabled:boolean):void {
    this.ownedOpaqueRevisions435?.invalidateResources();
    if(this.texturesEnabled===enabled)return;
    this.invalidatePausedShadow();
    this.texturesEnabled=enabled;
    if (this.dioramaEnabled || this.roomEnabled) this.diorama?.setTexturesEnabled(enabled);
    this.room?.setTexturesEnabled(enabled);
    if(enabled&&this.world)this.refreshTerrainPaint(this.world);
    if(!enabled)this.releaseTerrainPaint();
    if(!enabled&&this.world&&this.terrainGeometryDirty){
      buildTerrain(this.world,this.terrainGroup,this.terrainPlainMaterial,this.waterMaterial);
      this.overview.rebuildTerrain(this.terrainGroup);
      this.terrainGeometryDirty=false;
    }
    const oldTerrain=enabled?this.terrainPlainMaterial:this.terrainPaintMaterial;
    const nextTerrain=enabled?this.terrainPaintMaterial:this.terrainPlainMaterial;
    const oldWater=enabled?this.waterMaterial:this.paintedWater.material;
    const nextWater=enabled?this.paintedWater.material:this.waterMaterial;
    for(const child of this.terrainGroup.children)if(child instanceof THREE.Mesh&&child.material===oldTerrain)child.material=nextTerrain;
    for(const child of this.terrainGroup.children)if(child instanceof THREE.Mesh&&child.material===oldWater)child.material=nextWater;
    if(this.world){
      syncTerrainPaintUvs(this.world,this.terrainGroup,nextTerrain,enabled,nextWater);
      this.overview.setTerrainMaterial(oldTerrain,nextTerrain,this.world,enabled);
      this.overview.setTerrainMaterial(oldWater,nextWater,this.world,enabled);
    }
    this.walls.setTexturesEnabled(enabled);
    this.hygiene.setTexturesEnabled(enabled);
    this.roofs.setTexturesEnabled(enabled);
    this.plants.setTexturesEnabled(enabled);
    this.rocks.setTexturesEnabled(enabled);
    this.overview.setTexturesEnabled(enabled);
    this.graphicsStyle.setBasePaint(enabled);
    this.applyDrawingLayers();
    this.queuePausedTreeTextures();
    this.fires.setTexturesEnabled(enabled);
    this.clouds.setTexturesEnabled(enabled);
    this.grass?.setTexturesEnabled(enabled);
    this.environmentLighting.exploration.bind(this.scene);
    this.landscape.needsUpdate=true;
    this.reconcileStaticCompiler435();
    if(enabled&&this.canBakeTrees&&this.world){
      if(this.holdSurfaceWorld)this.pendingSurfaceWorld??={world:this.world,reset:false};
      else {const plan=this.resources.inspectFixedTreeCohort(this.world,false,this.immutableWorlds.has(this.world));if(this.resources.fixedTreeNeedsAdmission(plan))this.deferFixedTreeWorld(this.world,false);}
    }
  }
  protected refreshTerrainPaint(world:World):void {
    if(!this.terrainPaintDirty)return;
    const baked=createTerrainPaintTexture(world);
    if(this.terrainPaintTexture.image.width!==baked.image.width||this.terrainPaintTexture.image.height!==baked.image.height)this.terrainPaintTexture.dispose();
    this.terrainPaintTexture.image=baked.image;
    this.terrainPaintTexture.userData.terrainPalette=baked.userData.terrainPalette;
    this.terrainPaintResident=false;
    this.terrainPaintTexture.needsUpdate=true;
    this.terrainPaintDirty=false;
    this.grass?.setTerrainPaint(this.terrainPaintTexture);
  }
  protected uploadTerrainPaintPatch(rect:TerrainPaintPatchRect):void {
    const atlas=this.terrainPaintTexture.image;
    const staging=this.terrainPaintStaging.image;
    copyTerrainPaintRect(atlas.data as Uint8Array,atlas.width,rect,staging.width,staging.data as Uint8Array);
    this.terrainPaintStaging.needsUpdate=true;
    this.terrainPaintPatchSource.min.set(0,0);
    this.terrainPaintPatchSource.max.set(rect.width,rect.height);
    this.terrainPaintPatchDestination.set(rect.x,rect.y);
    // Three 0.186 ignores DataTexture updateRanges in WebGPU and its WebGL
    // fallback. The public copy API transfers only this staging image and
    // regenerates the atlas mipmaps; the resident atlas version stays intact.
    this.renderer.copyTextureToTexture(this.terrainPaintStaging,this.terrainPaintTexture,this.terrainPaintPatchSource,this.terrainPaintPatchDestination);
  }
  protected releaseTerrainPaint():void {
    this.grass?.setTerrainPaint(null);
    this.terrainPaintResident=false;
    this.terrainPaintTexture.dispose();
    this.terrainPaintTexture.image={data:new Uint8Array([255,255,255,0]),width:1,height:1};
    delete this.terrainPaintTexture.userData.terrainPalette;
    this.terrainPaintTexture.needsUpdate=true;
    this.terrainPaintDirty=true;
  }
  /** A disabled decorative grass layer owns no mesh, texture, shader or map
   * update path. Re-enable lazily from the current immutable world snapshot. */
  setGroundGrassEnabled(enabled: boolean): void {
    if (this.disposed || enabled === Boolean(this.grass)) return;
    this.invalidatePausedShadow();
    if (!enabled) {
      this.grass!.mesh.removeFromParent();
      this.grass!.dispose();
      this.grass = null;
      return;
    }
    this.grass = this.createGrass();
    this.grass.setTexturesEnabled(this.texturesEnabled);
    this.grass.setTerrainPaint(this.texturesEnabled?this.terrainPaintTexture:null);
    this.scene.add(this.grass.mesh);
    if (this.world) this.grass.update(this.world, true);
  }
  setRoofAreasVisible(visible:boolean):void {
    this.roofAreasVisible=visible;if(!this.preparing)this.roofs.areas.visible=visible;
    // Same Core switch for the roof pictograms (Designator SelectedUpdate).
    this.designations.setRoofAreasShown(visible);
    this.zonesTintDirty=true;this.refreshZonesTint();
  }
  setDecorOcclusion(enabled:boolean):void {
    this.decorOcclusionSetting=enabled;
    this.applyDecorOcclusion();
  }
  /** Player option, suspended while the intro films the bedroom (see IntroCinematicDirector.roomShot).
   * Throughout the intro, rig rails, posts and clouds the camera brushes dissolve instead
   * of filling the lens with a dark bar (0.8 room unit, the dither starting at 55 % of it). */
  private decorOcclusionSetting=true;
  private applyDecorOcclusion():void {
    const intro=this.introCinematic;
    const enabledChanged=this.decorOcclusion.setEnabled(this.decorOcclusionSetting&&!(intro?.roomShot??false));
    const nearChanged=this.decorOcclusion.setNearDissolve(intro?intro.choreography.layout.unit*.8:0);
    if(enabledChanged||nearChanged)this.room?.invalidateDecorOcclusion();
  }

  setDioramaEnabled(enabled: boolean): void {
    if (this.disposed || this.dioramaEnabled === enabled) return;
    this.dioramaEnabled = enabled;
    this.animationDetail.invalidate(this.skyAnimation);
    if (!enabled && !this.roomEnabled) { this.diorama?.group.removeFromParent(); return; }
    this.configureDiorama();
  }

  /** The disabled branch owns no room scene, lights, render target or update work. */
  setRoomEnabled(enabled: boolean): void {
    if (this.disposed || this.roomEnabled === enabled) return;
    this.roomEnabled = enabled;
    this.animationDetail.invalidate(this.skyAnimation);
    // Retained WebGPU commands own their compiled light/shadow nodes. Rebuild
    // them when the emitter set changes, before replay can reach a freed atlas.
    this.landscape.needsUpdate = true;
    if (!enabled) {
      this.armedRoom = null;
      this.room?.dispose(); this.room = null;
      this.daylight.setExternalLighting(false);
      if (!this.dioramaEnabled) { this.diorama?.dispose(); this.diorama = null; }
    } else { this.configureDiorama(); this.configureRoom(); }
    this.rig.setRoomEnabled?.(enabled);
    this.applyFollowBackdrop();
    this.invalidatePausedShadow();
  }

  setLightingSettings(settings: LightingSettings): void {
    this.ownedOpaqueRevisions435?.invalidateResources();
    this.lightingSettings = parseLightingSettings(settings);
    this.daylight.setSettings(this.lightingSettings);
    this.room?.setSettings(this.lightingSettings);
    this.animationDetail.invalidate(this.skyAnimation);
    this.invalidatePausedShadow();
  }

  setShadowSettings(settings: ShadowSettings): void {
    this.ownedOpaqueRevisions435?.invalidateResources();
    const next=parseShadowSettings(settings);
    // The native backend owns the allocation and resizing of the one atlas.
    const supported=[4096,2048,1024,512].find(size=>size<=this.textureDimensionLimit)??512;
    next.resolution=Math.min(next.resolution,supported) as ShadowSettings['resolution'];
    const regroup = (['trees','crops','plants','rock'] as const).some(family=>castsFamily(next,family)!==castsFamily(this.shadowSettings,family));
    this.shadowSettings=next;this.shadowRefresh.setSettings(next);
    this.daylight.setShadowSettings(next);this.room?.setShadowSettings(next);
    if (regroup) this.reconcileStaticCompiler435();
    this.landscape.needsUpdate = true;
    this.invalidatePausedShadow();
  }

  setAnimationSettings(settings: AnimationSettings): void {
    this.animationDetail.setSettings(parseAnimationSettings(settings));
    this.invalidatePausedShadow();
  }

  private configureRoom(): void {
    if (!this.roomEnabled || !this.world) return;
    this.room ??= new RoomLayer(this.scene,this.decorOcclusion,this.dioramaAtmosphere);
    this.room.configure(this.world.width, this.world.height, this.world.seed);
    this.room.setSettings(this.lightingSettings);
    this.room.setShadowSettings(this.shadowSettings);

    this.room.setTexturesEnabled(this.texturesEnabled);
    this.daylight.setExternalLighting(true);
    this.rig.setRoomEnabled?.(true);
  }

  private configureDiorama(): void {
    if ((!this.dioramaEnabled && !this.roomEnabled) || !this.world) return;
    this.diorama ??= new DioramaLayer(this.hostPort.loadTexture,this.dioramaAtmosphere,!!this.applicationContext);
    this.diorama.configure(this.world.width, this.world.height, this.texturesEnabled,
      this.world.seed, this.world.site?.biome ?? 'temperate-forest');
    this.scene.add(this.diorama.group);
    this.diorama.setBoxVisible(this.dioramaEnabled);
    if (this.dioramaEnabled) this.diorama.presentSky(this.daylight.sample.y);
    this.diorama.present(this.camera, this.controls.target, this.rig.span);
  }
  /** Core Designator_Zone.SelectedUpdate forces ordinary zone drawing even
   * when the global visibility toggle is off. Area designators mark their
   * own overlay independently (home, snow, permitted area, roofing). */
  private ordinaryZonesVisible():boolean {
    return this.zonesVisible||this.tool==='stockpile'||this.tool==='remove-stockpile'||this.tool==='growing'||this.tool==='remove-growing';
  }
  private syncZoneVisibility(force=false):void {
    if(this.preparing&&!force)return;
    const ordinary=this.ordinaryZonesVisible(),area=this.tool==='home'||this.tool==='remove-home'||this.tool==='snow-clear'||this.tool==='remove-snow-clear';
    this.storageGroup.visible=ordinary||area;
    for(const child of this.storageGroup.children)child.visible=child.name==='storage-home'?area:ordinary;
    this.growing.group.visible=ordinary;this.allowedAreaLayer.group.visible=this.allowedAreaTarget!==undefined;
    this.roofs.areas.visible=this.roofAreasVisible;
  }
  setZonesVisible(visible:boolean):void {
    if(this.zonesVisible===visible)return;this.zonesVisible=visible;
    this.syncZoneVisibility();
    this.zonesTintDirty=true;this.refreshZonesTint();this.updateSelectedObject();
  }
  setAllowedAreaTarget(id:number|undefined):void {
    this.allowedAreaTarget=id;this.areaSignature='';
    this.syncZoneVisibility();
    if(this.world&&this.allowedAreaLayer.updateIntents(this.world,this.confirmedIntents?this.confirmedIntents.allowedAreas:this.world.allowedAreas,id,false,this.confirmedIntents?i=>knownCell256(this.world!,i):undefined)){this.zonesTintDirty=true;this.refreshZonesTint();}this.updateHover();
  }
  setZoneTarget(id:number|undefined):void {
    if(this.zoneTarget===id)return;this.zoneTarget=id;this.areaSignature='';this.updateHover();
  }
  private zoneTargetCommand(action:string):{targetZoneId?:number} {
    return this.zoneTarget!==undefined&&['stockpile','growing','remove-stockpile','remove-growing'].includes(action)?{targetZoneId:this.zoneTarget}:{};
  }
  private refreshZonesTint():void {
    const world=this.world;if(!world||!this.zonesTintDirty)return;this.zonesTintDirty=false;
    this.surfaceTint.setZones(world.width,world.height,[{placements:this.storageTintPlacements,opacity:ZONE_FILL_OPACITY},
      {placements:this.growing.surfaces,opacity:ZONE_FILL_OPACITY},{placements:this.allowedAreaLayer.surfaces,opacity:ZONE_FILL_OPACITY,always:true},{placements:this.homeTintPlacements,opacity:.28,always:true},
      {placements:this.planTintPlacements369,opacity:PLAN_TINT_OPACITY_369,always:true}],this.ordinaryZonesVisible());
    this.refreshGroundOverlays();
  }
  /** The models of the current asset set changed (display preference):
   * the furniture batches are laid out again from the same World. */
  refreshAssetSet(): void {
    this.invalidatePausedShadow();
    this.furniturePresentation.clear();
    if (this.world) { this.buildStructures(this.world); this.structureVfx.adopt(this.world, true); this.turretTops.update(this.world,this.structureGroup,this.boxes,true); this.newTurretTops.update(this.world,this.structureGroup,this.boxes,true);
      // Item piles are rebuilt like on a new map; carried items keep the set
      // of the game's start until the next load (their model is prepared once).
      this.updatePiles(this.world,true); }
  }
  setWallCutaway(enabled: boolean): void {
    if (this.wallCutaway === enabled) return;
    this.invalidatePausedShadow();
    this.wallCutaway = enabled;
    if (this.world) { this.confirmedIntents?this.roofs.updatePhysical(this.world,this.wallCutaway):this.roofs.update(this.world,this.boxes,this.wallCutaway);this.confirmedIntentsDirty=!!this.confirmedIntents;this.buildStructures(this.world); this.buildJobs(this.world); }
    this.areaSignature='';this.updateHover();
  }

  /** Outline of a rectangle of map cells for the interface (the future
   * tutorial's target areas): presentation only, the World is never written;
   * null removes it. Clamped to the shown map. */
  setMapOutline(rect:MapOutlineRect|null):void {
    const world=this.world;
    if(!rect||!world){this.mapOutline.hide();return;}
    this.mapOutline.show(rect,world.width,world.height,world.snow?SNOW_OVERLAY_LIFT:0);
  }
  get mapOutlineRect():MapOutlineRect|undefined {return this.mapOutline.rectangle;}
  /** Hide canopies for inspection while retaining trunks and all game rules. */
  setFoliageVisible(visible: boolean): void {
    if(this.grassVisible!==visible)this.invalidatePausedShadow();
    this.grassVisible=visible;
    if(!visible&&this.grass){this.grass.mesh.visible=false;this.grass.mesh.geometry.instanceCount=0;}
    this.resources.setFoliageVisible(visible);
    this.overview.setFoliageVisible(visible);
    this.landscape.needsUpdate = true;
    this.reconcileStaticCompiler435();
  }

  get cameraMode(): CameraMode { return this.followedPawnId===undefined?this.rig.mode:'perspective'; }
  get audioFocus(): { x: number; z: number } { return { x: this.controls.target.x, z: this.controls.target.z }; }

  /** The first closed admission has no drawable predecessor. Its surface
   * transaction commits normally, then the full startup pass owns compilation
   * of the entire prepared scene before the loading overlay is dismissed. */
  async prepareLaunchWorld(admit:()=>void):Promise<void>{
    this.admittingStartupWorld=!this.world&&this.backend==='WebGPU'&&this.renderer instanceof ReentrantRenderer;
    try {
      admit();
      if(this.fixedTreeWorldPreparation)await this.fixedTreeWorldPreparation;
    } finally {this.admittingStartupWorld=false;}
    await this.preparePresentation();
  }

  /** Warm both projections and resident LOD variants under the loading screen.
   * Do not defer the first overview pipeline to the player's first wheel zoom. */
  async preparePresentation(): Promise<void> {
    if(this.fixedTreeWorldPreparation)await this.fixedTreeWorldPreparation;
    if (this.fatalError) throw new Error(this.fatalError);
    if(this.sharedSurfacePreparation||this.preparing)throw Error('La préparation de l’affichage est déjà en cours.');
    this.holdSurfaceWorld=true;this.preparing=true;
    const job=(async()=>{let shared:SharedSurfacePreparationBatch|undefined;const epoch=this.sharedSurfaceEpoch,assertCurrent=()=>{if(this.disposed||this.closingPresentation||this.fatalError||epoch!==this.sharedSurfaceEpoch)throw new SharedSurfacePreparationCancelled('Initial surface preparation closed');};try{this.preparationProgress.report('surfaces',0,2);this.uploadSharedSurfaceAssets();shared=await this.stageCoordinatedSurfaces('initial',assertCurrent);this.preparationProgress.report('surfaces',1,2);shared?.publish();await this.preparePresentationResources();assertCurrent();shared?.commit();}catch(error){try{shared?.rollback();}catch(cleanup){throw new AggregateError([error,cleanup],'Initial shared surface rollback failed');}throw error;}finally{try{shared?.dispose();}finally{await this.finishSurfacePreparation();}}})();this.sharedSurfacePreparation=job;
    try { await job; }
    catch (error) {
      // Restoration inside the preparation completes before teardown.
      try { this.dispose(); } catch { /* Preserve the original preparation error. */ }
      throw error;
    }finally{if(this.sharedSurfacePreparation===job)this.sharedSurfacePreparation=undefined;this.queuePausedTreeTextures();}
  }

  protected async preparePresentationResources(compileOnly=false,initial=true): Promise<void> {
    if(compileOnly){
      // Data changes keep the existing model/material programs and all LOD/
      // shadow variants. Unlike render-based warmups, compileAsync never
      // submits Room/shadow frames or invokes producers' geometry helpers.
      this.uploadSharedSurfaceAssets();
      await this.renderer.compileAsync(this.scene,this.rig.orthographic);
      await this.renderer.compileAsync(this.scene,this.rig.perspective);
      this.compiledScenePrograms=sceneProgramKeys(this.scene);
      if(this.fatalError)throw Error(this.fatalError);
      return;
    }
    this.preparing = true;this.ownedOpaqueRevisions435?.setEnabled(false);this.ownedOpaqueRevisions435?.invalidateResources();
    this.uploadSharedSurfaceAssets();
    if(initial)await this.prepareSharedTreeTextures();
    if(initial&&this.world)this.pawns.prepareHatExtension(this.world);
    const restoreDiorama = this.dioramaEnabled || this.roomEnabled ? await this.diorama?.prepare() : undefined;
    this.invalidatePausedShadow();
    const culling = new Map<THREE.Object3D, boolean>();
    const distant = this.overview.group.visible;
    const restorePawnFires=this.pawns.prepareFiresForCompile();
    const restoreWildlife=this.wildlife.prepare();
    const restoreAnimalCargo=this.animalCargo.prepareForCompile();
    const restoreMechanoids=this.mechanoids.prepare();
    const restoreRopes=this.ropes.prepareForCompile();
    const restoreFeedback=this.actionFeedback.prepareForCompile();
    const restoreJournalBubbles=this.journalBubbles.prepareForCompile(),restoreDragMeasures=this.dragMeasureLabels.prepareForCompile();
    const restoreActionParticles=this.actionParticles.prepareForCompile();
    const restoreStructureVfx=this.structureVfx.prepareForCompile();
    const restoreGroundFires=this.fires.prepareForCompile();
    const restoreWind=this.wind.prepareForCompile();
    const restoreRoofs=this.roofs.prepare();
    const restoreDoors=this.doors.prepareForCompile();
    const restoreWalls=this.walls.prepare();
    const restoreCrops = this.crops.prepareForCompile();
    const restoreOverview = this.overview.prepareForCompile();
    const restorePlants = this.plants.prepareForCompile();
    const restoreGrass = this.grass?.prepareForCompile() ?? (() => {});
    const restoreDesignations=this.designations.prepareForCompile();
    const restoreLabels=this.hostPort.prepareLabelsForCompile?.();
    const restoreFilth=this.hygiene.filth.prepareForCompile();
    const restoreFloors=this.hygiene.prepareForCompile();
    const restoreClouds=this.clouds.prepareForCompile();
    const restorePodRescue=this.podRescue.prepareForCompile();
    const restoreStartingArrival=this.startingArrival.prepareForCompile(),restoreRaidPods=this.raidPods.prepareForCompile();
    const restoreOrbitalDelivery=this.orbitalDelivery.prepareForCompile();
    const restorePrecipitation=this.precipitation.prepareForCompile();
    const restoreBoxes=this.boxes.prepareEmptyShadows();
    const restoreSnow=this.snowSurface.prepareForCompile();
    const restoreArea=this.areaPreview.prepareForCompile();
    const restoreTurretRange=this.turretRange.prepareForCompile(),restoreFacilityLinks=this.facilityLinks.prepareForCompile();
    const restoreMapOutline=this.mapOutline?.prepareForCompile()??(()=>{});
    const restoreHints=this.recreationHints.prepareForCompile();
    const restoreOrderRock=this.orderRockPreview.prepareForCompile();
    const restoreConstruction=this.constructionPreview.prepareForCompile(),restoreGhosts=this.constructionGhosts.prepareForCompile();
    const restoreDeep=this.deepResources.prepareForCompile();
    const warmShadow=(this.room?.lighting.shadowLight??this.daylight.light).shadow;
    let restorePawnCargo=()=>{};
    try {
      warmShadow.camera.layers.mask=shadowCasterMask(this.shadowSettings,true);
      // The double-sided cursor otherwise compiles both face variants on the
      // first map interaction. Include it behind the loading overlay.
      this.hover.visible = true;
      this.objectSelection.visible = true;
      this.storageGroup.visible=this.growing.group.visible=this.allowedAreaLayer.group.visible=true;
      for(const child of this.storageGroup.children)child.visible=true;
      this.overview.group.visible = this.terrainGroup.visible = this.resourceGroup.visible = this.plants.group.visible = true;
      this.rocks.setDistant(false); this.rocks.mesh.visible = true;
      this.staticSceneCompiler435?.syncVisibility();
      this.scene.traverse(object => { culling.set(object, object.frustumCulled); object.frustumCulled = false; });
      this.daylight.update(this.world ? calendarTick(this.world) : 0, this.controls.target,this.world??undefined);
      if (this.dioramaEnabled) this.diorama?.presentSky(this.daylight.sample.y);
      if (this.room) this.room.present(this.daylight.sample, this.camera);
      else this.daylight.fitShadow(this.camera);
      if (this.room) {
        await this.room.prepare(this.renderer, this.rig.orthographic);
        await this.room.prepare(this.renderer, this.rig.perspective);
      }
      this.environmentLighting.exploration.bind(this.scene);
      // The confirmed World is held for this whole pass. Both camera builds
      // and the shadow draws can borrow the same prepared cargo attributes.
      restorePawnCargo=this.pawns.prepareCargoForCompile();
      const prepareColorAndActorShadows=()=>this.pawns.withBodyPipelineVariants(async()=>{
        this.preparationProgress.report('scene',0,1);
        await this.renderer.compileAsync(this.scene,this.rig.orthographic,null,event=>{if(event.lengthComputable&&event.total>0)this.preparationProgress.report('scene',event.loaded,event.total);});
        await this.renderer.compileAsync(this.scene,this.rig.perspective);
        this.preparationProgress.report('actors',0,1);
        const needsUpdate=warmShadow.needsUpdate;
        try {warmShadow.needsUpdate=true;await prepareShadowPipelines(this.renderer,this.scene,this.rig.orthographic,this.boxes,true);}
        finally {warmShadow.needsUpdate=needsUpdate;}
      });
      if(initial&&this.backend==='WebGPU'&&this.renderer instanceof ReentrantRenderer)await this.renderer.gatherInitialPipelines(prepareColorAndActorShadows);
      else await prepareColorAndActorShadows();
      restoreWildlife();
      this.compiledScenePrograms=sceneProgramKeys(this.scene);
      this.landscape.needsUpdate=true;
      this.preparationProgress.report('shadows',0,1);
      const needsUpdate=warmShadow.needsUpdate;
      try {warmShadow.needsUpdate=true;await prepareShadowPipelines(this.renderer,this.scene,this.rig.orthographic,this.boxes);}
      finally {warmShadow.needsUpdate=needsUpdate;}
      if (this.fatalError) throw new Error(this.fatalError);
    } finally {
      warmShadow.camera.layers.mask=shadowCasterMask(this.shadowSettings);
      // Restore the broad compile override first. Layers prepared above had
      // already disabled culling when that override was captured; their own
      // restorers must therefore run last to recover their real runtime flag.
      for (const [object, value] of culling) object.frustumCulled = value;
      restoreMechanoids();
      restoreWind();restorePawnFires();restoreGroundFires();restorePawnCargo();restoreWildlife();restoreAnimalCargo();restoreRopes();restoreFeedback();restoreJournalBubbles();restoreDragMeasures();restoreActionParticles();restoreStructureVfx();restoreRoofs();restoreDoors();restoreWalls();restoreCrops();restorePlants();restoreGrass();restoreDesignations();restoreFilth();restoreFloors();restoreClouds();restorePrecipitation();
      restoreSnow();restoreBoxes();restoreArea();restoreTurretRange();restoreFacilityLinks();restoreMapOutline();restoreHints();restoreOrderRock();restoreConstruction();restoreGhosts();restoreDeep();
      restoreOverview();
      restoreLabels?.();
      restorePodRescue();restoreOrbitalDelivery();
      restoreStartingArrival();restoreRaidPods();
      restoreDiorama?.();
      this.overview.group.visible = distant; this.terrainGroup.visible = this.resourceGroup.visible = this.plants.group.visible = !distant;
      this.rocks.setDistant(distant); this.landscape.refresh(this.backend==='WebGPU'&&distant); this.preparing = this.holdSurfaceWorld;
      this.staticSceneCompiler435?.syncVisibility();
      this.syncZoneVisibility(true);
      this.invalidatePausedShadow();
      this.updateSelectedObject();
      this.updateHover();
      this.frames.reset(); this.lastFrame = 0;
      this.ownedOpaqueRevisions435?.invalidateResources();this.ownedOpaqueRevisions435?.setEnabled(!!this.world&&this.immutableWorlds.has(this.world));
      this.queuePausedTreeTextures();
    }
  }

  toggleCameraMode(): CameraMode {
    this.stopFollowingPawn();
    this.cancelDesignation();
    this.invalidatePausedShadow();
    this.rig.setMode(this.rig.mode === 'orthographic' ? 'perspective' : 'orthographic');
    return this.rig.mode;
  }

  setActionGaugePalette(track:string,fill:string):void {
    this.actionFeedback.setBarPalette(track,fill);
  }

  focusCell(cell:Cell):void {
    this.stopFollowingPawn();
    this.invalidatePausedShadow();
    const offset=this.camera.position.clone().sub(this.controls.target);this.controls.target.set(cell.x,0,cell.z);this.camera.position.copy(this.controls.target).add(offset);this.controls.update();
  }
  focusPawn(id: number): void {
    if(this.followedPawnId===id)return;
    this.stopFollowingPawn();
    const pawn = this.actorScene297?.byId[id]?.actor??this.world?.pawns.find((item) => item.id === id)??this.world?.wildlife?.animals.find(a=>a.id===id)??this.world?.mechanoids?.find(m=>m.id===id);
    if (!pawn) return;
    this.invalidatePausedShadow();
    const offset = this.camera.position.clone().sub(this.controls.target);
    const rendered=this.pawns.presentedPose(id)??this.wildlife.presentedPose(id)??(()=>{let pose:{x:number;y:number;z:number}|undefined;this.mechanoids.forEachPose((actorId,x,y,z)=>{if(actorId===id)pose={x,y,z};});return pose;})();
    const physical=rendered??('body' in pawn&&this.world?pawnBodyLocation(this.world,pawn):pawn);if(!physical)return;
    this.controls.target.set(physical.x, 0, physical.z);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  }

  get followedPawnId():number|undefined {return this.rig.followedPawnId;}
  private readonly followPose={x:0,y:0,z:0,yaw:0};
  toggleFollowPawn(id:number):boolean {
    if(this.followedPawnId===id)return this.stopFollowingPawn();
    const world=this.world;
    if(!world||this.selectedPawns.size!==1||!this.selectedPawns.has(id)
      ||!canFollowPawn(world,world.pawns.find(pawn=>pawn.id===id))||!this.pawns.sampleFollowPose(id,this.followPose))return false;
    this.keys.clear();
    this.rig.startFollow(id,this.followPose);
    this.applyRoofVisibility();this.applyFollowBackdrop();this.invalidatePausedShadow();
    return true;
  }
  stopFollowingPawn():boolean {
    if(!this.rig.stopFollow())return false;
    this.keys.clear();this.applyRoofVisibility();this.applyFollowBackdrop();this.invalidatePausedShadow();
    return true;
  }
  private applyFollowBackdrop():void {
    // A low map camera can see beyond its local draw distance. Reuse the
    // daylight horizon as the clear colour and leave the room lighting active.
    this.scene.background=this.room&&this.followedPawnId!==undefined?this.daylight.refreshHorizonColor():null;
  }
  reconcileFollowPawn(world:World,replaced:boolean):boolean {
    const id=this.followedPawnId;
    return id!==undefined&&(replaced||!this.world||registeredMapId(this.world)!==registeredMapId(world)
      ||!canFollowPawn(world,world.pawns.find(pawn=>pawn.id===id)))&&this.stopFollowingPawn();
  }

  setSelectedPawns(ids:ReadonlySet<number>):void {
    const followed=this.followedPawnId;
    if(followed!==undefined&&(ids.size!==1||!ids.has(followed)))this.stopFollowingPawn();
    this.selectedPawns=new Set(ids);this.pawns.setSelected(ids);this.wildlife.setSelected(ids);this.mechanoids.setSelected(ids);if(this.world&&this.pawns.feedbackSource)this.actionFeedback.update(this.world,this.selectedPawns,this.pawns.feedbackSource,!!this.confirmedIntents);this.confirmedPathDirty=!!this.confirmedIntents;
    if(this.confirmedIntents&&this.received)this.actionFeedback.adoptOrderRoutes(this.received.world,ids);
  }
  setSelectedObject(selected:MapObjectSelection|undefined):void {this.setSelectedObjects(selected?[selected]:[]);}
  setSelectedObjects(selected:readonly MapObjectSelection[]):void {this.selectedObjects=selected.map(s=>({...s}));this.selectedObject=this.selectedObjects[0];this.updateSelectedObject();if(this.updateGrowingZones(false)){this.zonesTintDirty=true;this.refreshZonesTint();}this.updateTurretPreview();this.updateFacilityLinks();this.updateDeepResources();}
  protected updateDeepResources():void {
    const world=this.world;
    if(world){
      const id=this.tool==='select'&&this.selectedObject?.kind==='structure'?this.selectedObject.id:undefined,selected=id===undefined?undefined:world.structures.find(s=>s.id===id),placement=this.tool==='install'?this.furniturePlacement?.kind:this.tool;
      if(this.deepResources.update(world,{selectedId:id,selectedStructure:selected,placement}))this.invalidatePausedShadow();
      const power=world.schemaVersion>=382&&(this.tool==='select'?!!selected&&isElectrical(selected.kind):placement==='deconstruct'||isElectrical(placement));
      if(power){
        if(!this.hiddenConduits382){this.hiddenConduits382=new HiddenConduitOverlay382();this.scene.add(this.hiddenConduits382.mesh);}
        this.hiddenConduits382.update(world);
      }else this.hiddenConduits382?.hide();
    }
    this.refreshGroundOverlays();
  }
  /** One bridge for all producers. Their records come from the same authored
   * placements/colours as their ground meshes, not from scene-graph inspection. */
  private refreshGroundOverlays():void {
    const world=this.world;if(!world||this.preparing)return;
    const hints=this.recreationHints.group.visible?this.recreationHints.surfaces:EMPTY_GROUND_OVERLAYS;
    const roof=this.roofAreasVisible?this.roofs.areaSurfaces:EMPTY_GROUND_OVERLAYS;
    const turret=this.turretPreviewVisible?this.turretTintSurfaces:EMPTY_GROUND_OVERLAYS;
    const deep=this.deepResources.mesh.visible?this.deepResources.surfaces:EMPTY_GROUND_OVERLAYS;
    const selection=this.objectSelection.visible?this.objectTintSurfaces:EMPTY_GROUND_OVERLAYS;
    // Placed floor ghosts (blueprints, frames) tint the grass like the cursor's.
    const placed=this.constructionGhosts.layer.surfaces;
    const inputs=[world.width,world.height,roof,hints,turret,deep,placed,this.constructionPreview.surfaces,selection];
    if(inputs.every((value,index)=>value===this.groundOverlayInputs[index]))return;this.groundOverlayInputs=inputs;
    this.surfaceTint.setOverlays(world.width,world.height,
      [...roof,...hints],[...turret,...deep,...placed,...this.constructionPreview.surfaces,...selection]);
  }
  /** Schema 355: Core draws the facility links of a selected cabinet or bench. */
  protected updateFacilityLinks():void {
    const world=this.world,selected=this.selectedObject;
    const structure=this.tool==='select'&&selected?.kind==='structure'&&world?world.structures.find(s=>s.id===selected.id&&(s.kind==='tool-cabinet'||isToolCabinetBench355(s.kind))):undefined;
    if(this.areaDrag||!world||!structure){this.facilityLinks.hide();return;}
    this.facilityLinks.update(toolCabinetLinkSegments355(world,structure));
  }
  protected updateTurretPreview():void {
    const world=this.world,selected=this.selectedObject;
    const structure=this.tool==='select'&&selected?.kind==='structure'?world?.structures.find(s=>s.id===selected.id&&(s.kind==='mini-turret'||s.kind==='uranium-slug-turret')):undefined;
    if(this.areaDrag||!world||!structure){this.turretRange.hide();this.turretPreviewVisible=false;this.turretPreviewSignature='';this.turretTintSurfaces=EMPTY_GROUND_OVERLAYS;this.refreshGroundOverlays();return;}
    const danger=!!structure.turret?.wick,slug=structure.kind==='uranium-slug-turret';
    const radius=slug?(danger?5.9:45.9):(danger?MINI_TURRET_DISPLAY_BOMB_RADIUS:MINI_TURRET_DISPLAY_RANGE);
    const signature=`${structure.id}:${structure.x}:${structure.z}:${world.width}:${world.height}:${danger}`;
    if(signature===this.turretPreviewSignature)return;
    this.turretPreviewSignature=signature;this.turretPreviewVisible=true;
    const cells=miniTurretRadiusCells(world,structure,radius),color=danger?0xe79c7c:0x9bbeb0;
    this.turretRange.update(world.width,cells,color);
    this.turretTintSurfaces=this.turretRange.surfaces;
    this.refreshGroundOverlays();
  }
  protected updateGrowingZones(reset:boolean):boolean {
    return this.world?this.growing.updateIntents(this.world,this.confirmedIntents?.growingZones??this.world.growingZones,reset,this.tool==='growing'||this.tool==='remove-growing',this.selectedObject?.kind==='growing'?this.selectedObject.id:undefined,this.confirmedIntents?i=>knownCell256(this.world!,i):undefined):false;
  }
  protected updateSelectedObject():void {
    if(this.preparing)return;
    try {
    if(this.world&&this.selectedObjects.length>1){
      this.surfaceTint.setSelection(this.world.width,this.world.height,[],false);
      const groups=mapObjectGroupCells(this.world,this.selectedObjects,selected=>confirmedZoneSelectionCells(this.world!,this.confirmedIntents,selected)),vertices:number[]=[],keys:string[]=[],surfaces:GroundOverlayRect[]=[];
      const selectedColor=(this.objectSelection.material as THREE.MeshBasicNodeMaterial).color;
      const y=.14,stroke=(ax:number,az:number,bx:number,bz:number)=>{
        const dx=bx-ax,dz=bz-az,scale=.024/Math.hypot(dx,dz),nx=-dz*scale,nz=dx*scale;
        vertices.push(ax+nx,y,az+nz,bx+nx,y,bz+nz,bx-nx,y,bz-nz,ax+nx,y,az+nz,bx-nx,y,bz-nz,ax-nx,y,az-nz);
        surfaces.push(groundOverlayRect(Math.min(ax+nx,bx+nx,bx-nx,ax-nx),Math.min(az+nz,bz+nz,bz-nz,az-nz),
          Math.max(ax+nx,bx+nx,bx-nx,ax-nx),Math.max(az+nz,bz+nz,bz-nz,az-nz),selectedColor,1));
      };
      for(let i=0;i<groups.length;i++){
        const cells=groups[i]!;if(!cells.length)continue;
        let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
        for(const c of cells){minX=Math.min(minX,c.x);maxX=Math.max(maxX,c.x);minZ=Math.min(minZ,c.z);maxZ=Math.max(maxZ,c.z);}
        minX-=.44;maxX+=.44;minZ-=.44;maxZ+=.44;
        const selected=this.selectedObjects[i]!;keys.push(`${selected.kind}:${selected.id}:${minX}:${maxX}:${minZ}:${maxZ}`);
        const length=Math.min(.23,(maxX-minX)/3,(maxZ-minZ)/3);
        for(const x of [minX,maxX])for(const z of [minZ,maxZ]){
          stroke(x,z,x+(x===minX?1:-1)*length,z);stroke(x,z,x,z+(z===minZ?1:-1)*length);
        }
      }
      const signature=keys.join('|');this.objectSelection.visible=!!vertices.length;
      if(signature===this.objectSelectionSignature)return;
      this.objectTintSurfaces=surfaces.length?surfaces:EMPTY_GROUND_OVERLAYS;
      this.objectSelectionSignature=signature;const old=this.objectSelection.geometry;
      this.objectSelection.geometry=new THREE.BufferGeometry();
      this.objectSelection.geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));old.dispose();return;
    }
    // Schema 369: a selected plan shows its edges like a zone, whatever the zone toggle.
    const plan369=this.selectedObject?.kind==='plan',isZone=this.selectedObject?.kind==='growing'||this.selectedObject?.kind==='stockpile'||plan369;
    if(isZone)this.objectTintSurfaces=EMPTY_GROUND_OVERLAYS;
    const cells=this.world&&this.selectedObject?(confirmedZoneSelectionCells(this.world,this.confirmedIntents,this.selectedObject)??(this.selectedObject.kind==='stockpile'?stockpileZoneCells(this.world,this.selectedObject.id):mapObjectCells(this.world,this.selectedObject))):[];
    const zoneCells=isZone?cells.map(c=>c.z*this.world!.width+c.x):[];
    if(this.world)this.surfaceTint.setSelection(this.world.width,this.world.height,zoneCells,isZone&&(this.ordinaryZonesVisible()||plan369));
    if(isZone&&!this.ordinaryZonesVisible()&&!plan369){this.objectSelection.visible=false;this.objectSelectionSignature='';return;}
    if(!cells.length){this.objectTintSurfaces=EMPTY_GROUND_OVERLAYS;this.objectSelection.visible=false;this.objectSelectionSignature='';return;}
    if(isZone){
      const signature=`${this.selectedObject!.kind}:${this.selectedObject!.id}:${zoneCells.join(',')}`;
      this.objectSelection.visible=true;if(signature===this.objectSelectionSignature)return;
      this.objectSelectionSignature=signature;
      const vertices=zoneBoundaryVertices(this.world!.width,zoneCells),old=this.objectSelection.geometry;
      this.objectSelection.geometry=new THREE.BufferGeometry();
      this.objectSelection.geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));old.dispose();return;
    }
    let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,shape=2166136261;
    for(const cell of cells){minX=Math.min(minX,cell.x);maxX=Math.max(maxX,cell.x);minZ=Math.min(minZ,cell.z);maxZ=Math.max(maxZ,cell.z);shape=Math.imul(shape^((cell.z*this.world!.width+cell.x)>>>0),16777619);}
    minX-=.44;maxX+=.44;minZ-=.44;maxZ+=.44;
    const signature=`${this.selectedObject!.kind}:${this.selectedObject!.id}:${cells.length}:${shape}:${minX}:${maxX}:${minZ}:${maxZ}`;
    this.objectSelection.visible=true;
    if(signature===this.objectSelectionSignature)return;
    this.objectSelectionSignature=signature;
    const length=Math.min(.23,(maxX-minX)/3,(maxZ-minZ)/3),y=.14;
    const vertices:number[]=[],surfaces:GroundOverlayRect[]=[];
    const selectedColor=(this.objectSelection.material as THREE.MeshBasicNodeMaterial).color;
    // GPU line width is fixed to one pixel on common WebGPU backends. Flat
    // strokes give object corners a stable thickness comparable to pawn rings.
    const stroke=(ax:number,az:number,bx:number,bz:number)=>{
      const dx=bx-ax,dz=bz-az,scale=.024/Math.hypot(dx,dz),nx=-dz*scale,nz=dx*scale;
      vertices.push(ax+nx,y,az+nz,bx+nx,y,bz+nz,bx-nx,y,bz-nz,
        ax+nx,y,az+nz,bx-nx,y,bz-nz,ax-nx,y,az-nz);
      surfaces.push(groundOverlayRect(Math.min(ax+nx,bx+nx,bx-nx,ax-nx),Math.min(az+nz,bz+nz,bz-nz,az-nz),
        Math.max(ax+nx,bx+nx,bx-nx,ax-nx),Math.max(az+nz,bz+nz,bz-nz,az-nz),selectedColor,1));
    };
    for(const x of [minX,maxX])for(const z of [minZ,maxZ]){
      const dx=x===minX?1:-1,dz=z===minZ?1:-1;
      stroke(x,z,x+dx*length,z);stroke(x,z,x,z+dz*length);
    }
    const old=this.objectSelection.geometry;
    this.objectSelection.geometry=new THREE.BufferGeometry();
    this.objectSelection.geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));old.dispose();
    this.objectTintSurfaces=surfaces;
    } finally {this.refreshGroundOverlays();}
  }

  /** Wall attachments are drawn high on the wall face, far from the floor cell
   * the ground ray meets under them. Evaluated on a click only: a click on the
   * drawn lamp resolves to the wall cell it hangs on, where the selection list
   * offers the lamp first, then the wall (Core altitude order). */
  wallAttachmentCellAt(clientX:number,clientY:number):Cell|null {
    const world=this.world;if(!world)return null;
    const rect=this.hostPort.surfaceRect(),center=new THREE.Vector3(),edge=new THREE.Vector3(),side=new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld,0);
    let best:Cell|null=null,bestDepth=Infinity;
    for(const s of world.structures){
      if(s.kind!=='wall-lamp'&&s.kind!=='wall-torch'||!knownPosition256(world,s))continue;
      const wall=wallLampWallCell363(s),dx=wall.x-s.x,dz=wall.z-s.z,y=WORLD_SCALE.lampHeight+.35;
      center.set(s.x+dx*.33,y,s.z+dz*.33).project(this.camera);
      if(center.z<cameraClipNear(this.camera)||center.z>1||Math.abs(center.x)>1||Math.abs(center.y)>1)continue;
      edge.set(s.x+dx*.33,y,s.z+dz*.33).addScaledVector(side,.3).project(this.camera);
      const px=rect.left+(center.x+1)*rect.width/2,py=rect.top+(1-center.y)*rect.height/2,radius=Math.max(6,Math.abs(edge.x-center.x)*rect.width/2);
      if(Math.hypot(clientX-px,clientY-py)<=radius&&center.z<bestDepth){best=wall;bestDepth=center.z;}
    }
    return best;
  }

  /** The cell and thing a selection click at this point aims at: a model
   * drawn over another cell (tree crown, wall face, side of a pile or of a
   * ghost) is met first along the camera ray; otherwise the ground cell, whose
   * things keep Core's order. Evaluated on clicks only. */
  objectPickAt(clientX:number,clientY:number):{cell:Cell;preferred?:MapObjectSelection}|null {
    const world=this.world;if(!world)return null;
    const ground=this.pickAt(clientX,clientY),ray=this.raycaster.ray;
    return modelPickTarget(ground,pickMapModel(world,{ox:ray.origin.x,oy:ray.origin.y,oz:ray.origin.z,dx:ray.direction.x,dy:ray.direction.y,dz:ray.direction.z},
      {cutaway:this.wallCutaway,jobs:this.confirmedIntents?.jobs??world.jobs,maxDistance:this.followedPawnId===undefined?undefined:this.raycaster.far}));
  }

  /** Project lightweight actor proxies only for pointer gestures, using the
   * same confirmed edge as the GPU. Canopies don't prevent selecting a colon. */
  screenPawns():ScreenPawn[] {
    const rect=this.hostPort.surfaceRect(),result:ScreenPawn[]=[];
    // The carried body uses the carrier's GPU pose and edge times. Its own
    // final walking segment is historical and must not drive its hit proxy.
    const bodyCarriers=new Map((this.world?.piles??[]).flatMap(p=>p.humanCorpse&&p.owner.type==='pawn'?[[p.humanCorpse.pawnId,p.owner.pawnId] as const]:[]));
    const actors=new Map((this.actorScene297?.humans??this.world?.pawns)?.map(p=>[p.id,p]));
    for(const [id,visual] of this.pawns.visuals) {
      if(visual.to.y< -100||!this.world||!knownPosition256(this.world,{x:Math.floor(visual.to.x+.5),z:Math.floor(visual.to.z+.5)}))continue;
      const segment=this.hasTracks?this.timeline.segment(bodyCarriers.get(id)??id):undefined;
      const alpha=segment?THREE.MathUtils.clamp((this.timeline.tick-segment.start)/(segment.end-segment.start),0,1):this.pawns.blend.value;
      const position=new THREE.Vector3().lerpVectors(visual.from,visual.to,alpha);
      const distance=segment?THREE.MathUtils.lerp(segment.fromFraction??0,segment.toFraction??1,alpha):alpha;
      position.y=travelHeight(visual.from.y,visual.to.y,distance);
      const held=this.pawns.presentedPose(id);
      if(held)position.set(held.x,held.y,held.z);
      const proxy=humanScreenProxy(this.camera,rect,position.x,position.y,position.z);if(!proxy)continue;
      result.push({id,...proxy,group:actors.get(id)?.state==='dead'?'corpse:human':`human:${actors.get(id)?.faction??'colony'}:${!!actors.get(id)?.prisoner}`,category:actors.get(id)?.state==='dead'?3:(actors.get(id)?.faction??'colony')==='colony'&&!actors.get(id)?.prisoner?0:1});
    }
    const animals=new Map((this.actorScene297?.animals??this.world?.wildlife?.animals)?.map(a=>[a.id,a]));
    this.wildlife.forEachPose((id,species,x,y,z,height,radius)=>{
      if(!this.world||!knownPosition256(this.world,{x:Math.floor(x+.5),z:Math.floor(z+.5)}))return;
      const proxy=bodyScreenProxy(this.camera,rect,x,y,z,height,radius);if(!proxy)return;
      const animal=animals.get(id);
      result.push({id,...proxy,group:`${animal?.state==='dead'?'corpse':'animal'}:${species}:${animal?.domestic?'colony':'wild'}`,category:animal?.state==='dead'?3:2});
    });
    this.mechanoids.forEachPose((id,x,y,z,height,radius,dead,kind)=>{
      if(!this.world||!knownPosition256(this.world,{x:Math.floor(x+.5),z:Math.floor(z+.5)}))return;
      const proxy=bodyScreenProxy(this.camera,rect,x,y,z,height,radius);if(!proxy)return;
      // Core Selector IsHumanlike excludes mechanoids: they come with the
      // animals in the IsPawn pass of a selection box.
      result.push({id,...proxy,group:dead?`corpse:mech:${kind}`:`mech:${kind}`,category:dead?3:2});
    });
    return result;
  }

  /** Start the bedroom-to-diorama intro cinematic for a fresh colony arrival.
   * Returns true if the cinematic started, false if not applicable or interrupted. */
  async startIntroCinematic(options: {
    overlayHost: HTMLElement | null;
    isSoundEnabled: () => boolean;
    getSoundVolume: () => number;
    onHudOpacity: (opacity: number) => void;
    onPreUnpause?: () => void;
    onHandoffToSimulation: () => void;
    onComplete: (skipped: boolean) => void;
  }): Promise<boolean> {
    if (this.disposed || !this.world) return false;
    const world = this.world;
    const arrival = world.startingArrival;
    if (!arrival || arrival.phase !== 'incoming' || !arrival.pods.length) return false;

    this.stopIntroCinematic();
    const epoch = ++this.introSessionEpoch;

    const isCore = arrival.profile === CORE_STARTING_ARRIVAL_PROFILE_256;
    const pods: IntroPodTarget[] = arrival.pods.map(pod => ({
      cell: { x: pod.cell.x, z: pod.cell.z },
      fallDurationTicks: isCore && 'fallCore' in pod
        ? Math.max(1, pod.fallCore / 10)
        : Math.max(1, arrival.landAt - arrival.start),
    }));
    const landing = {
      x: pods.reduce((sum, p) => sum + p.cell.x, 0) / pods.length,
      z: pods.reduce((sum, p) => sum + p.cell.z, 0) / pods.length,
    };

    // Park the gameplay camera rig squarely on the landing centroid before starting so handoff has zero jump.
    this.rig.configureMap(world.width, world.height, landing);
    const aspect = this.viewportWidth / Math.max(1, this.viewportHeight);
    // The globe that lights the night bedroom (the clock is held at tick 0 until the handoff).
    let lightGlobe: THREE.Vector3 | null = null;
    if (this.room) {
      this.room.present(this.daylight.sample, this.rig.camera, false);
      const globe = new THREE.Vector3();
      if (this.room.brightGlobe(globe)) lightGlobe = globe;
    }

    let director: IntroCinematicDirector;
    try {
      director = await IntroCinematicDirector.create({
        mapWidth: world.width,
        mapHeight: world.height,
        landing,
        pods,
        gameplayMode: this.rig.mode,
        aspect,
        lightGlobe,
        overlayHost: options.overlayHost,
        isSoundEnabled: options.isSoundEnabled,
        getSoundVolume: options.getSoundVolume,
        onHudOpacity: options.onHudOpacity,
        onPreUnpause: options.onPreUnpause,
        onHandoffToSimulation: () => {
          if (this.disposed || this.introCinematic !== director) return;
          this.startingArrival.setIntroSuppressed(false);
          this.invalidatePausedShadow();
          options.onHandoffToSimulation();
        },
        onComplete: (skipped) => {
          if (this.introCinematic === director) this.introCinematic = null;
          this.startingArrival.setIntroSuppressed(false);
          this.room?.setIntroNight(0);
          this.applyDecorOcclusion();
          if (this.room) this.room.backdrop.resolutionScale = .5;
          if (!this.disposed) {
            this.controls.enabled = true;
            this.rig.configureMap(world.width, world.height, landing);
            this.room?.backdrop.invalidate();
            this.invalidatePausedShadow();
          }
          options.onComplete(skipped);
        },
      });
    } catch {
      options.onHudOpacity(1);
      return false;
    }

    if (this.disposed || this.introSessionEpoch !== epoch || this.world !== world) {
      director.dispose();
      options.onHudOpacity(1);
      return false;
    }

    this.startingArrival.setThrowDirection(director.choreography.throwDirX, director.choreography.throwDirZ);
    this.startingArrival.setIntroSuppressed(true);
    this.scene.add(director.group);
    // The landing dust and its foley exist from the start (idle until the simulated impacts),
    // so nothing is built or compiled during the handoff itself.
    this.introImpactEffect?.dispose();
    const impact = director.createImpactEffect();
    impact.onImpact = strength => director.kick(strength);
    this.introImpactEffect = impact;
    director.prepareAudio();
    this.scene.add(impact.dust.group);
    // Warm the skinned character, capsule and dust pipelines before frame 0, through the real
    // main pass (same render context, lights and environment keys as the frames that will draw
    // them, draws skipped): a separate compile of the intro group alone left the man, the
    // capsules and the dust to compile synchronously at the handoff and the first impact.
    // The hidden objects are exposed only for the synchronous part of the warm render, so the
    // ordinary frames rendered while the pipelines finish never draw them.
    // The exploration mask patches every scene material at the first snapshot after the
    // unpause: give the intro materials their final mask now, so that the warm render below
    // builds the variants that will actually be drawn.
    this.environmentLighting.exploration.bind(director.group);
    this.environmentLighting.exploration.bind(impact.dust.group);
    const restoreDirector = director.prepareForCompile(), restoreDust = impact.dust.prepareForCompile();
    const culled: [THREE.Object3D, boolean][] = [];
    for (const root of [director.group, impact.dust.group]) root.traverse(object => { culled.push([object, object.frustumCulled]); object.frustumCulled = false; });
    let pending: Promise<void> | null = null;
    try {
      const warming = this.renderer instanceof ReentrantRenderer ? this.renderer : null;
      director.camera.updateMatrixWorld();
      if (warming) pending = warming.renderWarmingPipelines(this.scene, director.camera);
      else if (typeof this.renderer.compileAsync === 'function') {
        pending = this.renderer.compileAsync(director.group, director.camera, this.scene).then(() => this.renderer.compileAsync(impact.dust.group, director.camera, this.scene));
      }
    } catch { /* Non-fatal: renderer compiles lazily on first frame if mock/unsupported. */ }
    finally {
      if (pending === null || this.renderer instanceof ReentrantRenderer) {
        for (const [object, value] of culled) object.frustumCulled = value;
        restoreDirector(); restoreDust();
      }
    }
    if (pending) {
      try { await pending; } catch { /* Lazily compiled on first use instead. */ }
      finally {
        if (!(this.renderer instanceof ReentrantRenderer)) {
          for (const [object, value] of culled) object.frustumCulled = value;
          restoreDirector(); restoreDust();
        }
      }
    }
    if (this.disposed || this.introSessionEpoch !== epoch || this.world !== world) {
      this.startingArrival.setIntroSuppressed(false);
      director.dispose();
      if (this.introImpactEffect === impact) { impact.dispose(); this.introImpactEffect = null; }
      options.onHudOpacity(1);
      return false;
    }

    this.controls.enabled = false;
    this.introCinematic = director;
    this.room?.setIntroNight(director.night);
    this.applyDecorOcclusion();
    // Close shots of the bedroom: full-resolution backdrop until the cinematic ends.
    if (this.room) this.room.backdrop.resolutionScale = 1;
    this.room?.backdrop.invalidate();
    this.invalidatePausedShadow();
    return true;
  }

  /** Immediately cancel & dispose any running intro cinematic (zero residual state). */
  stopIntroCinematic(): void {
    this.introSessionEpoch++;
    const active = this.introCinematic;
    if (active) {
      this.introCinematic = null;
      active.dispose();
      this.startingArrival.setIntroSuppressed(false);
      this.room?.setIntroNight(0);
      this.applyDecorOcclusion();
      if (this.room) this.room.backdrop.resolutionScale = .5;
      if (!this.disposed && this.rig) this.controls.enabled = true;
    }
    if (this.introImpactEffect) {
      this.introImpactEffect.dispose();
      this.introImpactEffect = null;
    }
  }

  resize(): void {
    if (this.disposed) return;
    this.invalidatePausedShadow();
    const viewport=this.hostPort.viewport(); const width = Math.max(1, viewport.width), height = Math.max(1, viewport.height);
    this.viewportWidth=width;this.viewportHeight=height;
    this.rig.resize(width, height);
    this.introCinematic?.resize(width / height);
    this.renderer.setSize(width, height, false);
  }

  projectCell(x: number, z: number): { x: number; y: number } {
    this.camera.updateMatrixWorld();
    const projected = new THREE.Vector3(x, 0, z).project(this.camera);
    return { x: (projected.x + 1) * this.viewportWidth / 2, y: (1 - projected.y) * this.viewportHeight / 2 };
  }

  protected updateResources(world: World, newMap: boolean,frame?:SceneResourceFrame): void {
    this.resources.setChunkRebuildBudget(this.chunkRebuildBudget());
    const immutable=this.immutableWorlds.has(world);
    if(immutable&&readPreparedNaturalFrame(world)){
      const prepared=this.preparedNaturalPresentation;
      const resetNatural=newMap||!prepared.active;
      const result=prepared.readScene(world,resetNatural,frame)!;
      if(!result.changed)return;
      this.plants.update(world,resetNatural,prepared.changes);
      this.resources.update(world,resetNatural,prepared.changes,frame,prepared.appearance,result.predecessor);
      this.overview.update(world,resetNatural,prepared.changes,prepared.appearance);return;
    }
    const resetNatural=newMap||this.preparedNaturalPresentation.active;
    this.preparedNaturalPresentation.clear();
    const scene=immutable&&readSceneResourceFrame(frame,world)
      ?this.naturalPresentation.readScene(world,resetNatural,true)
      :this.naturalPresentation.read(world,resetNatural,immutable);
    if(!scene)return;
    const compact=!isNaturalSceneWorld(scene);
    if(compact&&!scene.changed)return;
    const view=compact?world:scene;
    this.plants.update(view,resetNatural,this.naturalPresentation.changes);
    if(readSceneResourceFrame(frame,world)){
      this.resources.update(world,resetNatural,this.naturalPresentation.changes,frame,this.naturalPresentation.appearance);
      // Overview owns the same crop/cluster exclusion already; it can receive
      // the complete current World without a second global filtered array.
      this.overview.update(world,resetNatural,this.naturalPresentation.changes,this.naturalPresentation.appearance);return;
    }
    const visible=compact
      ?{...world,resources:world.resources.filter(resource=>!isResidentCrop(resource)&&!isClusterPlantSpecies(resource.species))}
      :{...view,resources:view.resources.filter(resource=>!isClusterPlantSpecies(resource.species))};
    this.resources.update(visible,resetNatural,this.naturalPresentation.changes,undefined,this.naturalPresentation.appearance); this.overview.update(visible,resetNatural,this.naturalPresentation.changes,this.naturalPresentation.appearance);
  }

  protected buildStructures(world: World): void {
    // A change limited to kinds drawn outside the furniture batch (sandbags)
    // rebuilds only their batch; doors, linked walls and furniture are unchanged.
    const kinds=this.structureSignature.changedKinds();
    if(kinds&&this.immutableWorlds.has(world)&&this.furniturePresentation.updateIndependent(world,this.structureGroup,this.wallCutaway,this.boxes,kinds)){this.structureSignature.ackFurnitureBuild();return;}
    const prepared=this.preparedStructures;
    if(prepared?.world===world)this.doors.updateNative(world,this.wallCutaway,false,prepared.doors,prepared.axes,prepared.gateAxes);
    else this.doors.update(world,this.wallCutaway);this.walls.update(world,this.wallCutaway);this.furniturePresentation.update(world,this.structureGroup,this.wallCutaway,this.boxes,this.structureSignature.flowerChanges(),this.immutableWorlds.has(world),kinds);this.structureSignature.ackFurnitureBuild();
    this.updateWallTrims(world); }

  private wallTrims:Placement[]|undefined;
  /** Relief of the new asset set's walls over the linked wall network; the
   * batch is written again only when the walls or the cut change. */
  private updateWallTrims(world:World):void {
    const parts=currentAssetSet()==='new'?newWallTrimParts(world,this.wallCutaway):undefined;
    if(parts===this.wallTrims)return;
    if(parts||this.boxes.hasBatch(WALL_TRIMS_KEY))this.boxes.set(this.structureGroup,WALL_TRIMS_KEY,parts??[]);
    this.wallTrims=parts;
  }

  protected buildJobs(world: World): void {
    if(!this.confirmedIntents){buildJobMarkers(world,this.jobGroup,this.wallCutaway,this.boxes,this.constructionGhosts);this.refreshGroundOverlays();return;}
    this.confirmedJobMarkers.updatePhysical(world,this.wallCutaway);
    this.confirmedJobMarkers.updateIntentions(this.confirmedIntents.jobs,this.wallCutaway,world);
    this.confirmedJobsSource=this.confirmedIntents.jobs;
    this.confirmedJobMarkers.present(this.jobGroup,this.boxes,this.constructionGhosts);
    this.refreshGroundOverlays();
  }

  private appliedResourceFrame:SceneResourceFrame|undefined;
  /** The tree of a cell through the resource index of the World being
   * applied: no listing of every resource. Defined only during that
   * application (the index frame closes with it); the designation layer keeps
   * its answers for later calls on the same World. */
  private designationTreeAt(world:World):DesignationTreeLookup|undefined {
    const indexed=readSceneResourceFrame(this.appliedResourceFrame,world);if(!indexed)return;
    let listed:Map<number,Resource>|undefined;
    return cell=>{
      if(!listed){
        const id=indexed.treeAt(cell);if(id===undefined)return;
        const source=indexed.resourceSource(id),tree=source===undefined?undefined:world.resources[source];
        if(tree&&tree.id===id&&tree.kind==='tree'&&tree.z*world.width+tree.x===cell)return tree;
      }
      // The index and the World disagree: answer as a plain listing would.
      return (listed??=new Map(world.resources.filter(r=>r.kind==='tree').map(r=>[r.z*world.width+r.x,r]))).get(cell);
    };
  }
  /** Runs in the existing RAF, never gated by the actor playhead or 200 ms.
   * Producers share the original resident batches; only intentions are newer. */
  private presentConfirmedIntents():void {
    const intents=this.confirmedIntents,world=this.world,previous=this.presentedIntentFields;
    if(!intents||!world||!(this.confirmedIntentsDirty||this.confirmedSurfaceDirty||this.confirmedPathDirty||this.confirmedDesignationsDirty))return;
    const first=!previous,surface=this.confirmedSurfaceDirty,known=(cell:number)=>knownCell256(world,cell);
    if(this.confirmedJobsSource!==intents.jobs||surface){
      this.confirmedJobMarkers.updateIntentions(intents.jobs,this.wallCutaway,world);
      this.confirmedJobMarkers.present(this.jobGroup,this.boxes,this.constructionGhosts);this.confirmedJobsSource=intents.jobs;
      this.refreshGroundOverlays();
    }
    let zonesChanged=false;
    const stockpileChanged=first||surface||previous.stockpiles!==intents.stockpiles,growingChanged=first||surface||previous.growingZones!==intents.growingZones,plansChanged=first||previous.plans369!==intents.plans369;
    const areaChanged=first||surface||(this.tool==='home'||this.tool==='remove-home')&&previous?.home!==intents.home||(this.tool==='snow-clear'||this.tool==='remove-snow-clear')&&previous?.snowClearArea!==intents.snowClearArea;
    if(stockpileChanged||areaChanged){
      this.buildStorage(world,stockpileChanged,areaChanged);zonesChanged=true;
    }
    if(growingChanged)zonesChanged=this.updateGrowingZones(first)||zonesChanged;
    if(first||surface||previous.allowedAreas!==intents.allowedAreas)
      zonesChanged=this.allowedAreaLayer.updateIntents(world,intents.allowedAreas,this.allowedAreaTarget,first,known)||zonesChanged;
    if(first||surface||previous.roofBuild!==intents.roofBuild||previous.roofRemove!==intents.roofRemove)
      zonesChanged=this.roofs.updateAreas(world,intents.roofBuild,intents.roofRemove,this.boxes,first,known)||zonesChanged;
    if(plansChanged){this.planTintPlacements369=planOverlayPlacements369({width:world.width,height:world.height,plans369:intents.plans369});zonesChanged=true;}
    if(this.selectedObjects?.some(selected=>selected.kind==='stockpile'?stockpileChanged:selected.kind==='growing'?growingChanged:selected.kind==='plan'&&(plansChanged||surface)))this.updateSelectedObject();
    if(first||surface||this.confirmedDesignationsDirty||previous.jobs!==intents.jobs||previous.paint438!==intents.paint438||previous.roofBuild!==intents.roofBuild||previous.roofRemove!==intents.roofRemove)
      this.designations.update(world,intents,this.designationTreeAt(world));
    if(this.pawns.feedbackSource&&(first||this.confirmedPathDirty||previous.routes!==intents.routes))
      this.actionFeedback.updateConfirmedPath(intents.routes,world,this.selectedPawns,this.pawns.feedbackSource,this.actorScene297?.humans);
    this.presentedIntentFields=intents;
    this.confirmedIntentsDirty=this.confirmedSurfaceDirty=this.confirmedPathDirty=this.confirmedDesignationsDirty=false;
    if(zonesChanged){this.zonesTintDirty=true;this.refreshZonesTint();}
    // A new confirmation can arrive before the actor playhead advances. The
    // open tool must immediately re-evaluate its hover/unfinished rectangle
    // on the same authoritative membership as the just-repainted fill.
    if((zonesChanged||first||previous.roofBuild!==intents.roofBuild||previous.roofRemove!==intents.roofRemove)&&this.isZoneEditAction(this.tool)&&(this.hoverCell||this.areaDrag)){
      this.areaSignature='';this.areaIndex=undefined;this.areaIndexWorld=undefined;this.updateHover();
    }
  }

  protected buildStorage(world: World,updateStockpiles=true,updateArea=true): void {
    const intents=this.confirmedIntents;
    if(updateStockpiles){
      const { cells } = storageZonePlacements(world.width, intents?intents.stockpiles.filter(cell=>knownCell256(world,cell.z*world.width+cell.x)):world.stockpiles,world);
      this.storageTintPlacements=cells;this.zonesTintDirty=true;
      this.boxes.set(this.storageGroup, 'storage-cells', cells, 'storage', false);
      this.boxes.set(this.storageGroup, 'storage-borders', [], 'border', false);
      setGroundOverlayRenderOrder(this.storageGroup,'storage-cells',GROUND_OVERLAY_RENDER_ORDER.storage);
    }
    if(updateArea){
      const home: Placement[] = [];
      if(this.tool==='home'||this.tool==='remove-home')for(const i of (intents?intents.home:world.home)??[])if(!intents||knownCell256(world,i))home.push({x:i%world.width,z:Math.floor(i/world.width),y:(surfaceHeightAtCell(world,i%world.width,Math.floor(i/world.width))??0)+.024,sx:1,sy:.014,sz:1,color:0x779ee6});
      if(this.tool==='snow-clear'||this.tool==='remove-snow-clear')for(const i of (intents?intents.snowClearArea:world.snowClearArea)??[])if(!intents||knownCell256(world,i))home.push({x:i%world.width,z:Math.floor(i/world.width),y:(surfaceHeightAtCell(world,i%world.width,Math.floor(i/world.width))??0)+.024,sx:1,sy:.014,sz:1,color:0x86b8d7});
      this.homeTintPlacements=home;this.zonesTintDirty=true;
      this.boxes.set(this.storageGroup, 'storage-home', home, 'storage-home', false);
      setGroundOverlayRenderOrder(this.storageGroup,'storage-home',GROUND_OVERLAY_RENDER_ORDER.home);
    }
    this.syncZoneVisibility();
  }

  protected updatePiles(world: World, newMap: boolean): void {
    if (newMap) {
      clearGroup(this.pileGroup);
      this.pileChunks.clear();
      // Reserve one empty batch per spatial chunk while the map is loading.
      // First material drops then reuse compiled objects and resident buffers.
      for(let z=0;z<world.height;z+=WORLD_SCALE.chunkSize)for(let x=0;x<world.width;x+=WORLD_SCALE.chunkSize) {
        const key=`${x/WORLD_SCALE.chunkSize}:${z/WORLD_SCALE.chunkSize}`,group=this.createPileChunkGroup();
        group.name=`Material piles ${key}`;this.pileGroup.add(group);
        this.boxes.set(group,`pile:${key}`,[]);this.pileChunks.set(key,{signature:'',group});
      }
    }
    const hidden=this.pawns.hiddenPileQuantities();
    const prepared=this.immutableWorlds.has(world)||this.pileViews297.has(world)?this.applicationContext?.piles.read(world,hidden,newMap):undefined;
    if(prepared){
      this.designations.updatePileIcons(world,prepared.changedChunks,prepared.activeKeys,newMap);
      for(const [key,chunk]of this.pileChunks)if(!prepared.activeKeys.has(key)&&chunk.signature!==''){this.boxes.set(chunk.group,`pile:${key}`,[]);chunk.signature='';}
      for(const change of prepared.changedChunks){const {key,signature}=change,previous=this.pileChunks.get(key);if(previous?.signature===signature)continue;
        const group=previous?.group??this.createPileChunkGroup();if(!previous)this.pileGroup.add(group);group.name=`Material piles ${key}`;
        this.boxes.setPileChunk(group,this.applicationContext!.piles,prepared,change);this.pileChunks.set(key,{signature,group});
      }
      this.applicationContext!.acknowledgePiles(prepared);return;
    }
    const surfaces=pileSurfaces(world),identitySurfaces=pileIdentitySurfaces(world);
    const jobById = new Map(world.jobs.map(job => [job.id, job]));
    const cells = new Map<string, PileBundle>();
    for (const pile of world.piles) {
      const forbidden=pile.owner.type==='ground'&&!materialAllowedForPlayer256(pile),markerOnly=!!(pile.humanCorpse||pile.mechCorpse);
      if(markerOnly&&!forbidden||pile.owner.type==='grave')continue;
      if (pile.owner.type !== 'ground'&&pile.owner.type!=='job') continue;
      const quantity=pile.quantity-(hidden.get(pile.id)??0);
      if(quantity<=0)continue;
      const job = pile.owner.type === 'job' ? jobById.get(pile.owner.jobId) : undefined;
      if (pile.owner.type === 'job' && !job) continue;
      const position = pile.owner.type === 'ground' ? pile.owner : job!;
      const identitySurface=job?undefined:identitySurfaces.get(pile.id);
      const color=pile.apparel?.activeColor383?activeApparelColorHex383(pile.apparel.activeColor383):undefined;
      const key = `${position.x}:${position.z}:${pile.item}:${job ? 'job' : 'ground'}${pile.corpse||pile.innerResource||identitySurface||markerOnly?`:${pile.id}`:''}${forbidden?':forbidden':''}${color===undefined?'':`:color:${color}`}`;
      const bundle = cells.get(key);
      if (bundle) bundle.quantity += quantity;
      else cells.set(key, { x: position.x, z: position.z, kind: pile.kind, item: pile.item, quantity, supplied: !!job,...(forbidden?{forbidden:true as const}:{}),...(markerOnly?{markerOnly:true as const}:{}),...(identitySurface||pile.innerResource||markerOnly?{pileId:pile.id}:{}),...(pile.innerResource?{innerResource:pile.innerResource}:{}),
        ...(pile.kind==='chunk'&&pile.owner.type==='ground'?{targetId:position.z*world.width+position.x}:{}),
        surface:job?undefined:identitySurface??surfaces.get(position.z*world.width+position.x),...(color===undefined?{}:{activeColor383:color}),...(!markerOnly&&pile.kind==='corpse'?{corpseStage:corpseStage(pile,world.tick),facing:pile.corpse?.facing??0,corpse:pile.corpse}:{}) });
    }
    const chunks = new Map<string, PileBundle[]>();
    for (const bundle of cells.values()) {
      const key = `${Math.floor(bundle.x / WORLD_SCALE.chunkSize)}:${Math.floor(bundle.z / WORLD_SCALE.chunkSize)}`;
      const chunk = chunks.get(key);
      if (chunk) chunk.push(bundle); else chunks.set(key, [bundle]);
    }
    this.designations.updatePileIcons(world,[...chunks].map(([key,bundles])=>({key,bundles})),new Set(chunks.keys()),true);
    for (const [key, chunk] of this.pileChunks) if (!chunks.has(key)&&chunk.signature!=='') {
      this.boxes.set(chunk.group, `pile:${key}`, []); chunk.signature = '';
    }
    for (const [key, bundles] of chunks) {
      const signature = bundles.map(bundle => `${bundle.x}:${bundle.z}:${bundle.item}:${bundle.quantity}:${bundle.supplied}:${bundle.pileId??''}:${bundle.corpseStage??''}:${bundle.facing??0}:${bundle.innerResource?`${bundle.innerResource.species??'legacy'}:${bundle.innerResource.growth??1}:${bundle.innerResource.blight??false}`:''}:${bundle.corpse?corpseVisualMask(bundle.corpse):0}:${bundle.surface?Object.values(bundle.surface).join(','):'ground'}${bundle.forbidden?':forbidden':''}${bundle.markerOnly?':marker-only':''}${bundle.activeColor383===undefined?'':`:color:${bundle.activeColor383}`}`).join('|');
      const previous = this.pileChunks.get(key);
      if (previous?.signature === signature) continue;
      const group = previous?.group ?? this.createPileChunkGroup();
      if (!previous) this.pileGroup.add(group);
      group.name = `Material piles ${key}`;
      this.boxes.set(group, `pile:${key}`, pileParts(bundles));
      this.pileChunks.set(key, { signature, group });
    }
  }

  private createPileChunkGroup():THREE.Group {
    const group=this.applicationContext?new WorldCoordinateGroup():new THREE.Group();
    return this.applicationContext?retainFixedLocalMatrix(group):group;
  }

  worldCoordinateMatrixMetrics(){return[this.terrainGroup,this.resourceGroup,this.structureGroup,this.jobGroup,this.pileGroup,this.storageGroup,this.pawns.group,this.mechanoids.group,this.wildlife.mesh,this.wildlife.flames].filter((group):group is WorldCoordinateGroup=>group instanceof WorldCoordinateGroup).map(group=>group.matrixMetrics());}

  visibilityChanged():void {
    if(this.hostPort.hidden())this.cancelGraphicsMeasurement('hidden');
    if(this.presentationStopped)return;
    this.frames.reset();this.lastFrame=0;this.animationDetail.reset();
    if(!this.hostPort.hidden()&&this.received){const r=this.received,latest=this.latestCoreInput297;this.setWorld(r.world,true,r.speed,r.tracks,r.immutableSnapshot,r.coreInput297);if(latest){const phase=readNativeCorePhaseInput297(latest),full=this.coreFullInputs297.get(r.world);
      // A newer Full supersedes an older phase even in the same Native epoch.
      // Replay only the still-live phase belonging to this exact authentic Full.
      if(phase?.kind==='phase'&&full?.kind==='full'&&phase.anchor===full.anchor&&phase.world===r.world&&phase.speed===r.speed&&phase.core>=full.core)this.setCorePhase297(latest);
    }}
  }

  /** The frame whose image waits for a shared-surface preparation started in
   * that very frame. A preparation that needs no GPU work settles in the
   * microtasks of the same task (measured on Yes: all of them); its image is
   * then drawn at once instead of being skipped (see resumeHeldFrame). */
  private frameSerial=0;
  private heldFrame:{serial:number;now:number;lastFrame:number;draw:boolean;cellPixels:number;refreshShadow:boolean;cacheEligible:boolean;skyTick:number;distant:boolean}|undefined;
  /** True between the return of a frame held for surfaces and the next frame. */
  protected get frameHeldForSurfaces():boolean{return this.heldFrame?.serial===this.frameSerial;}
  private holdFrame(now:number):void{this.holdDraw(now,0,false,false,0,false).draw=false;}
  /** The frame is already presented; only its draw waits for the surfaces. */
  private holdDraw(now:number,cellPixels:number,refreshShadow:boolean,cacheEligible:boolean,skyTick:number,distant:boolean){
    const held=this.heldFrame??={serial:-1,now:0,lastFrame:0,draw:false,cellPixels:0,refreshShadow:false,cacheEligible:false,skyTick:0,distant:false};
    held.serial=this.frameSerial;held.now=now;held.lastFrame=this.lastFrame;held.draw=true;
    held.cellPixels=cellPixels;held.refreshShadow=refreshShadow;held.cacheEligible=cacheEligible;held.skyTick=skyTick;held.distant=distant;
    return held;
  }
  /** Called when a preparation has settled and released its slot. Same frame
   * only: once another frame has started, the ordinary loop presents the next image. */
  private resumeHeldFrame():void{
    const held=this.heldFrame;if(!held||held.serial!==this.frameSerial)return;
    held.serial=-1;
    if(this.disposed||this.fatalError||this.preparing||this.holdSurfaceWorld||this.admittingStartupWorld||this.presentationStopped||this.graphicsStyle.surfacePreparation?.dirty)return;
    // The preparation cleared the frame clock for long holds; this image
    // continues the frame it interrupted.
    this.lastFrame=held.lastFrame;
    if(held.draw)this.drawFrame(held.now,held.cellPixels,held.refreshShadow,held.cacheEligible,held.skyTick,held.distant);
    else this.presentFrame(held.now);
  }
  protected frame(now: number): void {
    this.frameSerial++;
    if (this.disposed || this.fatalError || this.preparing || this.admittingStartupWorld) return;
    if(this.presentationStopped){if(this.deferDirtySharedSurfaces())return;this.renderer.info.reset();this.renderScene();return;}
    if(this.hasTracks){this.timeline.advance(now);const due=this.presentation.take(this.timeline.tick,this.received?.coreInput297?undefined:now,this.presentationFrame297);if(due)this.applyWorld(due);this.presentCorePhases297();}
    if(this.preparing||this.holdSurfaceWorld||this.deferDirtySharedSurfaces()){this.holdFrame(now);return;}
    this.presentFrame(now);
  }
  /** Everything a frame does once its World is applied and its surfaces are ready. */
  private presentFrame(now:number):void{
    this.flushDeferredResourceChunks();
    this.presentConfirmedIntents();
    const dtTweener297=this.lastFrame?Math.max(0,(now-this.lastFrame)/1000):0;
    const dt = Math.min(dtTweener297,.05);
    this.lastFrame = now;
    this.pawns.blend.value = this.snapshotDuration > 0 ? Math.min(1, Math.max(0, (this.hostPort.now() - this.snapshotAt) / this.snapshotDuration)) : 1;
    this.pawns.time.value = THREE.MathUtils.lerp(this.timeFrom, this.timeTo, this.pawns.blend.value);
    if(this.hasTracks && this.world) {this.pawns.time.value=(this.timeline.tick/TICKS_PER_SECOND)%(2*Math.PI);this.pawns.updateTravel(this.world,this.timeline,dtTweener297,this.received?.speed??0,this.actorScene297,this.strikeRosters);}
    const confirmedPresentationTick = this.hasTracks ? this.timeline.tick : THREE.MathUtils.lerp(this.timeFrom, this.timeTo, this.pawns.blend.value) * TICKS_PER_SECOND;
    const followed=this.followedPawnId;
    const cameraMode=this.introCinematic?'perspective':followed===undefined?this.rig.mode:'perspective';
    if(this.introCinematic!==null){
      this.introCinematic.update(dt * this.introTimeScale);
      this.room?.setIntroNight(this.introCinematic?.night??0);
      this.applyDecorOcclusion();
    }else if(followed!==undefined){
      if(!this.hostPort.selectionActive()&&!this.areaDrag&&this.world){
        this.moveCamera(dt,true);
        if(this.pawns.sampleFollowPose(followed,this.followPose))
          this.rig.updateFollow(this.followPose,dt,this.world,this.walls.collisionGrid);
      }
    }else{
      if (!this.hostPort.selectionActive()) {
        if (!this.areaDrag) this.moveCamera(dt);
        this.controls.update();
      }
      if (this.world) {
        const x = THREE.MathUtils.clamp(this.controls.target.x, 0, this.world.width - 1);
        const z = THREE.MathUtils.clamp(this.controls.target.z, 0, this.world.height - 1);
        this.camera.position.x += x - this.controls.target.x;
        this.camera.position.z += z - this.controls.target.z;
        this.controls.target.x = x; this.controls.target.z = z;
      }
      this.rig.constrainRoom?.();
    }
    // Cosmetic clocks may follow confirmed Core; environment DATA remains the authentic Full.
    // This parameter never rewrites World.tick or grants a new simulation/UI state.
    const skyTick=confirmedPresentationTick;this.lastPresentationTick=skyTick;
    this.animationDetail.beginFrame(now,this.camera,this.viewportHeight,skyTick);
    if(this.turretTops.present(dt,this.received?.speed===0))this.invalidatePausedShadow(false);
    if(this.newTurretTops.present(dt,this.received?.speed===0))this.invalidatePausedShadow(false);
    const cargoWorld=this.pileView297??this.world;
    if(cargoWorld&&this.pawns.presentCargo(skyTick,cargoWorld)){
      this.invalidatePausedShadow(false);this.updatePiles(cargoWorld,false);
    }
    if(this.pawns.feedbackSource)this.actionFeedback.syncTravel(this.pawns.feedbackSource);
    if(this.world)this.wildlife.update(this.world,this.hasTracks?this.timeline:undefined,false,this.pawns,this.actorScene297,dtTweener297,this.received?.speed??0,this.strikeRosters);
    if(this.world)this.mechanoids.update(this.world,this.hasTracks?this.timeline:undefined,false,this.pawns,this.actorScene297);
    this.pawns.presentAnimations();this.wildlife.presentAnimations(this.pawns);this.mechanoids.presentAnimations(this.pawns);
    if(this.animalCargo.present(this.wildlife))this.invalidatePausedShadow(false);
    this.ropes.present(this.hasTracks?this.timeline:undefined,this.pawns,this.wildlife);
    // Continuous view motion invalidates the pause cache without cancelling the
    // running shadow deadline. Projection/layer/camera changes remain urgent.
    const urgentShadowViewChange=!this.shadowViewReady||this.shadowCamera!==this.camera||this.shadowCameraLayers!==this.camera.layers.mask||this.shadowCameraCoordinates!==this.camera.coordinateSystem||this.shadowCameraReversedDepth!==this.camera.reversedDepth||!this.shadowProjection.equals(this.camera.projectionMatrix);
    if(urgentShadowViewChange||!this.shadowView.equals(this.camera.matrixWorld)) {
      this.shadowView.copy(this.camera.matrixWorld);this.shadowProjection.copy(this.camera.projectionMatrix);
      this.shadowCamera=this.camera;this.shadowViewReady=true;
      this.shadowCameraLayers=this.camera.layers.mask;this.shadowCameraCoordinates=this.camera.coordinateSystem;this.shadowCameraReversedDepth=this.camera.reversedDepth;
      this.invalidatePausedShadow(urgentShadowViewChange);
    }
    this.refreshAreaPointer();
    // Share the confirmed presentation clock with pawn motion. Loading a save
    // restores the sky; pausing cannot continue an independent wall-clock sun.
    if (this.onAudioFrame) this.onAudioFrame({
      tick: skyTick,
      paused: this.received?.speed === 0,
      camera: { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z,
        targetX: this.controls.target.x, targetZ: this.controls.target.z, span: this.rig.span, mode: cameraMode },
    });
    const visualWind=this.world?visualWindDirection(this.world.wind?.seed??this.world.seed,skyTick):{x:1,z:0};
    const visualWindStrength=this.world?windIntensity(this.world):0;
    if(this.world){
      this.resources.setWind(visualWindStrength,visualWind.x,visualWind.z);
      this.plants.setWind(visualWindStrength,visualWind.x,visualWind.z);
      this.grass?.setWind(visualWindStrength,visualWind.x,visualWind.z);
      this.structureVfx.setWind(visualWindStrength,visualWind.x,visualWind.z);
      this.paintedWater.setWind(visualWindStrength,visualWind.x,visualWind.z);
      this.resources.presentWind(skyTick);
      this.plants.presentWind(skyTick);
      this.grass?.presentWind(skyTick);
    }
    this.resources.presentChop(skyTick/TICKS_PER_SECOND);
    this.doors.present(skyTick);this.projectiles.present(skyTick);this.fires.present(skyTick);this.wind.present(skyTick);
    this.actionParticles.setView(this.camera,this.controls.target);this.structureVfx.setView(this.camera,this.controls.target);
    this.actionParticles.present(skyTick);this.structureVfx.present(skyTick);this.podRescue.present(skyTick);this.orbitalDelivery.present(skyTick);
    const confirmedTick=this.received?.world.tick??this.world?.tick??skyTick,arrivalTick=this.arrivalClock(skyTick);
    // Pods follow the fractional presentation clock (bounded one tick past the confirmed frontier):
    // clamping them to confirmed ticks stepped their flight at the tick cadence (6 Hz at speed 1).
    if(this.startingArrival.present(arrivalTick,this.introCinematic||this.arrivalLead!==0?Number.POSITIVE_INFINITY:confirmedTick+1))this.invalidatePausedShadow();
    if(this.introImpactEffect!==null&&!this.introImpactEffect.update(arrivalTick,dt)){
      this.introImpactEffect.dispose();this.introImpactEffect=null;
    }
    if(this.raidPods.present(skyTick,confirmedTick+1))this.invalidatePausedShadow();
    if(this.texturesEnabled)this.paintedWater.present(skyTick/TICKS_PER_SECOND);
    if(this.animationDetail.shouldSample(this.skyAnimation,(this.world?.width??1)/2,0,(this.world?.height??1)/2)){
      this.daylight.update(this.world?calendarTick(this.world,skyTick):skyTick, this.controls.target,this.world??undefined);
      if (this.dioramaEnabled) this.diorama?.presentSky(this.daylight.sample.y);
    }
    // The room remains legible at zooms where the ordinary sky LOD holds its
    // orbital lighting. Its clouds can still use the existing middle clock.
    if(this.world&&(this.dioramaEnabled||this.room)){
      const tick=this.animationDetail.middleTick;
      const sky=this.skyAnimation.level===2?this.dioramaAtmosphere.distantDaylight(this.world,tick):this.daylight.sample;
      this.dioramaAtmosphere.sample(tick,this.world.weather,sky,visualWindStrength,visualWind.x,visualWind.z);
    }
    if (this.roomEnabled) this.clouds.mesh.visible = false;
    else if(this.world)this.clouds.present({seed:this.world.seed,tick:skyTick,weather:this.world.weather,camera:this.camera,
      target:this.controls.target,strength:visualWindStrength,directionX:visualWind.x,directionZ:visualWind.z,
      daylight:this.daylight.sample.daylight});
    if(this.world)this.precipitation.present({seed:this.world.seed,tick:skyTick,rainRate:weatherRainRate(this.world),
      snowRate:weatherSnowRate(this.world),camera:this.camera,target:this.controls.target,
      strength:visualWindStrength,directionX:visualWind.x,directionZ:visualWind.z,daylight:this.daylight.sample.daylight});
    const cellPixels=this.rig.pixelsPerCell(this.viewportHeight);
    if(this.graphicsStyle.reliefLod?.update(cameraMode,cellPixels*this.renderer.getPixelRatio()))this.invalidatePausedShadow();
    // Operation snapshots seed the real camera density before initial atlas
    // admission. Only later admitted transitions use this O1 frame gate.
    if(this.canBakeTrees&&this.graphicsStyle.surfacePreparation.hasDensityConsumers&&this.graphicsStyle.surfacePreparation.observeDensity(cameraMode,cellPixels*this.renderer.getPixelRatio()))this.invalidatePausedShadow();
    this.actionFeedback.setBarsDetailVisible(cellPixels>=18);
    this.actionParticles.setPresentation(this.graphicsStyle.origami,this.daylight.sample.daylight,cellPixels);
    this.ropes.setDetailVisible(true);
    this.designations.present(this.camera,this.viewportHeight,cellPixels);
    this.wildlife.presentDesignations(this.camera,this.viewportHeight,cellPixels);
    const distant=this.overview.group.visible ? cellPixels<9 : cellPixels<7;
    if(distant!==this.overview.group.visible){this.landscape.needsUpdate=true;this.invalidatePausedShadow();}
    this.overview.group.visible=distant;this.terrainGroup.visible=!distant;this.resourceGroup.visible=!distant;this.plants.group.visible=!distant;
    this.structureVfx.setDistant(distant);
    if(!distant)this.structureVfx.setView(this.camera,this.controls.target);
    this.rocks.setDistant(distant);
    if(this.grass){
      if(this.grassVisible&&!distant)this.grass.present(this.camera,this.controls.target,this.rig.span,cellPixels,followed!==undefined);
      else{this.grass.mesh.visible=false;this.grass.mesh.geometry.instanceCount=0;}
    }
    this.landscape.setRetained(this.backend==='WebGPU'&&distant);
    if (this.dioramaEnabled || this.roomEnabled) this.diorama?.present(this.camera, this.controls.target, this.rig.span);
    const shadowLight=this.room?.lighting.shadowLight ?? this.daylight.light;
    const shadow=shadowLight.shadow,received=this.received;
    const cacheEligible=this.backend==='WebGPU'&&!!this.world;
    const paused=received?.speed===0&&(!this.hasTracks||this.timeline.tick>=received.world.tick)&&!this.hostPort.hidden();
    const reuseShadow=cacheEligible&&this.pausedShadow.canReuse(paused,this.camera,shadowLight,skyTick,this.pawns.blend.value,distant,this.viewportWidth,this.viewportHeight);
    const refreshShadow=!reuseShadow&&(paused||this.shadowRefresh.shouldRefresh(now,false));
    if(this.room)this.room.present(this.daylight.sample,this.camera,refreshShadow);
    else if(refreshShadow)this.daylight.fitShadow(this.camera);
    // Suppress pending continuous caster changes on skipped frames as well as
    // autoUpdate. The projection is kept with the atlas, not the live sun.
    shadow.autoUpdate=false;shadow.needsUpdate=refreshShadow;
    if(this.deferDirtySharedSurfaces()){this.holdDraw(now,cellPixels,refreshShadow,cacheEligible,skyTick,distant);return;}
    this.drawFrame(now,cellPixels,refreshShadow,cacheEligible,skyTick,distant);
  }
  private drawFrame(now:number,cellPixels:number,refreshShadow:boolean,cacheEligible:boolean,skyTick:number,distant:boolean):void{
    const shadowLight=this.room?.lighting.shadowLight ?? this.daylight.light,shadow=shadowLight.shadow;
    this.ownedOpaqueRevisions435?.preflight(this.camera,shadow);
    this.renderer.info.reset();
    this.hostPort.drawLabels(this.world, this.camera, cellPixels, this.viewportWidth, this.viewportHeight,this.environmentLighting.exploration.field.revision);
    this.journalBubbles.present(this.camera,this.viewportHeight,cellPixels);
    if(this.dragMeasureKey){
      const view=this.dragMeasureView,verticalScale=this.camera.projectionMatrix.elements[5]!;
      if(view.camera!==this.camera.id||view.height!==this.viewportHeight||view.verticalScale!==verticalScale){
        view.camera=this.camera.id;view.height=this.viewportHeight;view.verticalScale=verticalScale;
        this.dragMeasureLabels.present(this.camera,this.viewportHeight,cellPixels,0);
      }
    }
    if(this.graphicsMeasurement){
      const started=this.hostPort.now();
      try{this.renderScene();}catch(cause){this.cancelGraphicsMeasurement('render-failed');throw cause;}
      const submitted=this.hostPort.now();
      this.recordGraphicsMeasurement(submitted-started,submitted);
    }else this.renderScene();
    if(refreshShadow){
      const completed=!shadow.needsUpdate;this.shadowRefresh.capture(now,completed);
      if(cacheEligible)this.pausedShadow.capture(completed,this.camera,shadowLight,skyTick,this.pawns.blend.value,distant,this.viewportWidth,this.viewportHeight);
    }
    this.stats.drawCalls = this.renderer.info.render.drawCalls;
    this.stats.triangles = this.renderer.info.render.triangles;
    this.frames.record(now, this.hostPort.hidden());
    this.stats.fps = this.frames.fps;
    this.stats.frameMs = this.frames.meanMs;
    this.stats.frameP95 = this.frames.p95Ms;
  }

  private composeRoomBeforeRender(scene: THREE.Scene, camera: THREE.Camera): void {
    const room = this.armedRoom;
    // compileAsync also invokes scene callbacks; shadow renders reuse the scene.
    // Only the explicitly armed main draw may consume the prepared background.
    if (!room || room !== this.room || scene !== this.scene || camera !== this.camera) return;
    this.armedRoom = null;
    room.composeBackground(this.renderer);
  }

  protected renderScene(): void {
    if(this.world)this.graphicsStyle.surfacePreparation?.assertReadyForDraw();
    this.resources.assertFixedTreeDrawReady();
    this.staticSceneCompiler435?.syncVisibility();
    withPreparedSceneMatrices(this.scene,()=>{
    const room = this.room;
    if (!room||this.followedPawnId!==undefined) { this.renderer.render(this.scene, this.camera); return; }
    const focus = this.introCinematic ? this.introCinematic.focusPoint : this.controls.target;
    room.renderBackground(this.renderer, this.camera, focus, false);
    const autoClear = this.renderer.autoClear, target = this.renderer.getRenderTarget();
    this.armedRoom = room;
    this.renderer.autoClear = false;
    try { this.renderer.render(this.scene, this.camera); }
    finally {
      this.armedRoom = null;
      this.renderer.autoClear = autoClear;
      this.renderer.setRenderTarget(target);
    }
    });
  }

  /** Core CameraDriver: left Shift multiplies the keyboard and edge dolly by 2.4. */
  protected cameraBoost=false;
  /** Screen-edge dolly direction (x right, y up), or null; the DOM owner reads the pointer. */
  protected edgeDolly():{x:number;y:number}|null{return null;}
  protected moveCamera(dt: number,follow=false): void {
    // The hidden management tables can contain hundreds of people. Avoid a
    // host-wide modal query every frame when there is no keyboard motion.
    const edge=follow?null:this.edgeDolly();
    if (!this.keys.size&&!edge) return;
    if (!this.hostPort.canMoveCamera()) { this.keys.clear(); return; }
    // Core MapDolly_* keys W A S D and the arrows, read by physical position
    // (event.code): ZQSD on an AZERTY keyboard are the same four keys.
    let left=false,right=false,up=false,down=false;
    for(const code of this.keys){const direction=cameraDollyDirection(code);if(direction==='left')left=true;else if(direction==='right')right=true;else if(direction==='up')up=true;else if(direction==='down')down=true;}
    const keyX=(right?1:0)-(left?1:0),keyY=(up?1:0)-(down?1:0);
    // The edge dolly is Core's 35 against 50 for the keys; both add before the boost.
    const horizontal=keyX+(edge?.x??0)*EDGE_SCROLL.rateRatio,vertical=-(keyY+(edge?.y??0)*EDGE_SCROLL.rateRatio);
    if (!horizontal && !vertical) return;
    if(follow){
      const step=1.9*dt*(this.cameraBoost?EDGE_SCROLL.shiftFactor:1);
      this.rig.rotateFollow(horizontal*step,vertical*step);
      return;
    }
    const speed=Math.max(Math.abs(horizontal),Math.abs(vertical))*(this.cameraBoost?EDGE_SCROLL.shiftFactor:1);
    const forward = this.controls.target.clone().sub(this.camera.position).setY(0).normalize();
    const side = new THREE.Vector3(-forward.z, 0, forward.x);
    const offset = side.multiplyScalar(horizontal).addScaledVector(forward, -vertical).normalize().multiplyScalar(speed * dt * 12 * this.rig.span / (WORLD_SCALE.cameraSpan * 1.06));
    this.camera.position.add(offset); this.controls.target.add(offset);
  }

  protected pickAt(clientX:number,clientY:number, clampToMap = false): Cell | null {
    if (!this.world) return null;
    const rect = this.hostPort.surfaceRect();
    this.pointer.set((clientX - rect.left) / rect.width * 2 - 1, -(clientY - rect.top) / rect.height * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const follow=this.followedPawnId!==undefined;
    if(follow){
      const direction=this.raycaster.ray.direction,view=this.camera.matrixWorldInverse.elements;
      this.raycaster.far=-this.camera.far/(view[2]!*direction.x+view[6]!*direction.y+view[10]!*direction.z);
    }
    if (!this.raycaster.ray.intersectPlane(this.ground, this.hit)) return null;
    if(follow&&this.raycaster.ray.origin.distanceToSquared(this.hit)>this.raycaster.far**2)return null;
    let x = Math.floor(this.hit.x + 0.5), z = Math.floor(this.hit.z + 0.5);
    if (clampToMap) { x = THREE.MathUtils.clamp(x, 0, this.world.width - 1); z = THREE.MathUtils.clamp(z, 0, this.world.height - 1); }
    if (x < 0 || z < 0 || x >= this.world.width || z >= this.world.height) return null;
    return { x, z };
  }
  protected refreshAreaPointer():void {}
  private clearOrderTargets():void {
    this.resources.clearTargetPreview();this.crops.clearTargetPreview();this.plants.clearTargetPreview();
    this.boxes.clearTargetPreview();this.constructionGhosts.clearTargetPreview();this.doors.clearTargetPreview();this.walls.clearTargetPreview();
    this.wind.clearTargetPreview();this.orderRockPreview.hide();
  }
  private updateOrderTargets(world:World,action:AreaAction,cells:readonly number[]):void {
    if(!['mine','chop','cut','harvest','deconstruct','haul-chunks','cancel'].includes(action)){this.clearOrderTargets();return;}
    this.orderTargetIndex??=new OrderTargetIndex(world);
    const targets=this.orderTargetIndex.select(action,cells.filter(i=>knownCell256(world,i)));
    this.resources.setTargetPreview(targets.resources);this.crops.setTargetPreview(targets.resources);this.plants.setTargetPreview(targets.resources);
    this.boxes.setTargetPreview(this.structureGroup,targets.structures);
    this.boxes.setTargetPreview(this.jobGroup,targets.jobs);this.constructionGhosts.setTargetPreview(targets.jobs);
    for(const {group}of this.pileChunks.values())this.boxes.setTargetPreview(group,targets.chunks);
    this.doors.setTargetPreview(targets.structures);this.walls.setTargetPreview(targets.structures);this.wind.setTargetPreview(targets.structures);
    this.orderRockPreview.updateRock(world,[...targets.rocks]);
  }
  setDesignationMinCellPixels(value:number):void { this.designations.setMinCellPixels(value);this.wildlife.setDesignationMinCellPixels(value); }
  protected areaStroke(drag:NonNullable<SceneRenderCore['areaDrag']>,cell:Cell,held=this.designationControlHeld) {
    const world=this.world!,style=this.drawStyle,from=drag.from,end=drawStyleEnd(style,from,cell,held);
    const previous=this.strokeGeometry;
    if(previous?.from===from&&previous.style===style&&previous.end.x===end.x&&previous.end.z===end.z)return previous;
    const width=Math.abs(end.x-from.x)+1,height=Math.abs(end.z-from.z)+1;
    const straight=style==='line',to={x:Math.max(0,Math.min(world.width-1,end.x)),z:Math.max(0,Math.min(world.height-1,end.z))};
    if(straight){if(width>=height)to.z=from.z;else to.x=from.x;}
    const needsMask=style!=='rectangle'&&(!straight||'kind'in drag&&!isLineBuildKind(drag.kind));
    const raster=needsMask?drawStyleCells(style,from,end,world.width,world.height):undefined;
    return this.strokeGeometry={from,end,style,stroke:{from,to,...raster?{cells:raster.cells}:{}},count:raster?.count??(straight?Math.max(width,height):width*height)};
  }
  protected setDesignationControl(held:boolean):void {
    if(held===this.designationControlHeld)return;this.designationControlHeld=held;
    if(this.areaDrag||this.tool==='lay-floor'&&isCarpetFloor355(this.selectedFloor)){this.areaSignature='';this.updateHover();}
  }
  private isZoneEditAction(action:string):boolean {
    return ZONE_TOOLS.has(action)||action==='allowed-expand'||action==='allowed-shrink'||action==='plan'||action==='remove-plan';
  }
  /** Prefer the latest admitted immutable World for editing. It has the
   * worker's real target IDs and membership, which can be newer than the
   * delayed physical presentation. The frontier only moves on a zone change,
   * never on ordinary movement publications. No predictive copy or scan. */
  private areaQueryWorld(action:string):World|undefined {
    const world=this.world,confirmed=this.zoneQueryFrontier;
    const tile=(w:World)=>w.site?.revision===3?w.site.tileId:undefined;
    return world&&confirmed&&this.isZoneEditAction(action)&&world.seed===confirmed.seed&&world.width===confirmed.width&&world.height===confirmed.height&&tile(world)===tile(confirmed)&&!this.zoneFrontierReached(world,confirmed)?confirmed:world??undefined;
  }
  private zoneFrontierReached(world:World,frontier:World):boolean {
    if(world===frontier)return true;
    // Several authoritative designations can share the same simulation tick.
    // Only the actual native Full revision distinguishes their admission order.
    const played=this.coreFullInputs297?.get(world),confirmed=this.coreFullInputs297?.get(frontier);
    if(played&&confirmed)return played.anchor.epoch===confirmed.anchor.epoch&&played.anchor.mapId===confirmed.anchor.mapId&&coreResidentRevision297(played)>=coreResidentRevision297(confirmed);
    return world.tick>frontier.tick;
  }
  private readAreaIndex(world:World):AreaIndex {
    if(!this.areaIndex||this.areaIndexWorld!==world){this.areaIndex=buildAreaIndex(world);this.areaIndexWorld=world;}
    return this.areaIndex;
  }
  protected updateAreaPreview(): void {
    const drag = this.areaDrag, world = this.world, rawCell = this.hoverCell;
    if (!drag || !world) return;
    const geometry=rawCell?this.areaStroke(drag,rawCell):undefined;
    const signature=geometry?`${geometry.style}:${geometry.end.x}:${geometry.end.z}`:'outside';
    if(signature===this.areaSignature)return;
    this.areaSignature=signature;
    this.recreationHints.hide();this.turretRange.hide();this.turretPreviewVisible=false;this.turretPreviewSignature='';this.turretTintSurfaces=EMPTY_GROUND_OVERLAYS;
    try {
    if (!geometry||geometry.stroke.cells?.length===0) {
      this.hover.visible = false; this.areaPreview.hide();this.constructionPreview.hide();
      this.surfaceTint.clearPreview();
      this.designations.clearPreview();
      this.clearOrderTargets();
      this.clearDragMeasures(); this.onAreaPreview(null); return;
    }
    const {stroke,end,style,count}=geometry;
    const action = 'allowed' in drag?drag.allowed?'allowed-expand':'allowed-shrink':'action' in drag ? drag.action : drag.kind;
    const bounds=strokeBounds(stroke),width=bounds.maxX-bounds.minX+1,height=bounds.maxZ-bounds.minZ+1;
    this.showDragMeasures('allowed' in drag?'allowed':action,style,'kind' in drag,drag.from,end,count);
    let cells:readonly number[]=[],skipped=0;
    if('allowed' in drag){
      cells=stroke.cells??Array.from({length:width*height},(_,i)=>(bounds.minZ+Math.floor(i/width))*world.width+bounds.minX+i%width);
    }else if ('action' in drag) {
      if(drag.action==='uninstall')cells=uninstallStrokeTargets(world,stroke).cells;
      else {
        const queryWorld=this.areaQueryWorld(drag.action)??world,index=drag.action==='allow'||drag.action==='forbid'?undefined:this.readAreaIndex(queryWorld);
        const result=queryArea(queryWorld,{type:'area',action:drag.action,...stroke,...this.zoneTargetCommand(drag.action),...(drag.action==='lay-floor'?{floor:this.selectedFloor}:{})},index);
        if(!result.ok){this.hover.visible=false;this.areaPreview.hide();this.constructionPreview.hide();this.surfaceTint.clearPreview();this.designations.clearPreview();this.clearOrderTargets();this.onAreaPreview(null);return;}
        ({cells,skipped}=result);
      }
    } else {
      if (this.constructionIndex?.kind !== drag.kind) this.constructionIndex=buildConstructionCellIndex(world,drag.kind);
    }
    if ('kind' in drag || action === 'lay-floor' || action === 'build-roof' || action === 'build-bridge' || action === 'remove-bridge') {
      this.surfaceTint.clearPreview();
      this.designations.clearPreview();
      this.clearOrderTargets();
      const validCells = 'kind' in drag?undefined:new Set(cells), valid: ConstructionPreviewSpec[] = [], invalid: ConstructionPreviewSpec[] = [];
      const flags={orientation:0 as const,...('kind' in drag&&drag.material?{material:drag.material}:{}),...(action==='lay-floor'?{floor:this.selectedFloor??'wood-planks' as const}:{})};
      const mask=stroke.cells,length=mask?.length??width*height;
      for(let i=0;i<length;i++){
        const x=mask?mask[i]!%world.width:bounds.minX+i%width,z=mask?Math.floor(mask[i]!/world.width):bounds.minZ+Math.floor(i/width);
        const spec:ConstructionPreviewSpec = {x,z,kind:action as ConstructionPreviewSpec['kind'],...flags};
        const ok='kind' in drag?canDesignate(world,{...spec,type:'designate',kind:drag.kind},false,this.constructionIndex).ok:validCells!.has(z*world.width+x);
        (ok?valid:invalid).push(spec);
      }
      this.hover.visible=false;this.areaPreview.hide();
      this.constructionPreview.update(world,valid,invalid,this.wallCutaway);
      this.onAreaPreview({width,height,eligible:valid.length,skipped:invalid.length,line:style==='line'});return;
    }
    this.constructionPreview.hide();
    const color = 'allowed' in drag?(drag.allowed?world.allowedAreas?.find(a=>a.id===this.allowedAreaTarget)?.color??0x8bcef0:0xe6876a):areaPreviewColor(action as AreaAction,cells.length,skipped);
    this.hover.visible = !stroke.cells; this.hover.scale.set(width, height, 1);
    this.hover.position.set((bounds.minX + bounds.maxX) / 2, 0.075, (bounds.minZ + bounds.maxZ) / 2);
    const hoverMat = this.hover.material as THREE.MeshBasicNodeMaterial;
    hoverMat.opacity = 0.12; hoverMat.color.setHex(color);
    if(this.hover.visible)this.surfaceTint.setHover(this.hover.position.x,this.hover.position.z,width,height,color,.12);
    else this.surfaceTint.clearPreview();
    this.surfaceTint.setArea(world.width,bounds,cells,color);
    this.areaPreview.update(world.width,world.width*world.height,cells,color,world);
    if('allowed' in drag||action==='uninstall'){this.designations.clearPreview();this.clearOrderTargets();}
    else {this.designations.updatePreview(world,action as AreaAction,cells);this.updateOrderTargets(world,action as AreaAction,cells);}
    this.onAreaPreview({ width, height, eligible: cells.length, skipped, line:style==='line' });
    } finally {this.refreshGroundOverlays();}
  }
  private readonly hoverHints=new HoverHintStructures();
  protected updateHover(): void {
    if(this.preparing)return;
    try {
    this.hostPort.title('');
    if (this.areaDrag) { this.updateAreaPreview(); return; }
    this.surfaceTint.clearPreview();
    if(this.tool==='lay-floor'&&isCarpetFloor355(this.selectedFloor)&&this.designationControlHeld){
      this.recreationHints.hide();this.turretRange.hide();this.clearOrderTargets();this.constructionPreview.hide();
      const cell=this.hoverCell,world=this.world,copy=cell&&world&&carpetEyedropper(world,this.selectedFloor,cell);
      this.hover.visible=!!copy;if(copy&&cell&&world){const mat=this.hover.material as THREE.MeshBasicNodeMaterial;this.hover.scale.set(1,1,1);this.hover.position.set(cell.x,(surfaceHeightAtCell(world,cell.x,cell.z)??0)+.055,cell.z);mat.color.setHex(0x9dd9ca);mat.opacity=.55;}
      this.hostPort.title(copy?'Pipette : prélever la couleur de ce tapis':'Pipette : choisir un tapis découvert');return;
    }
    if(this.world&&this.hoverCell&&!knownPosition256(this.world,this.hoverCell)){
      this.recreationHints.hide();this.turretRange.hide();this.clearOrderTargets();this.constructionPreview.hide();this.hover.visible=false;
      this.hostPort.title(this.tool==='mine'?'Miner cette zone':UNDISCOVERED_CELL_LABEL_256);return;
    }
    this.updateTurretPreview();this.updateFacilityLinks();
    const cell = this.hoverCell;
    // The select tool shows a hint for six kinds only: read them from their
    // short list (World order kept), not from six passes over every structure.
    const hinted=this.tool==='select'&&this.world&&cell?this.hoverHints.read(this.world.structures):NO_HINT_STRUCTURES;
    this.recreationHints.update(this.world, cell && (this.tool==='horseshoes'||this.tool==='install'&&this.furniturePlacement?.kind==='horseshoes'||this.tool==='select'&&hinted.some(s=>s.kind==='horseshoes'&&s.x===cell.x&&s.z===cell.z)) ? cell : undefined,this.tool==='select');
    const television=this.tool==='select'?hinted.find(s=>s.kind==='tube-television'&&cell&&footprintCells(s).some(c=>c.x===cell.x&&c.z===cell.z)):undefined;
    if(this.world&&cell&&(this.tool==='tube-television'||television||this.tool==='install'&&this.furniturePlacement?.kind==='tube-television'))this.recreationHints.television(this.world,{...(television??cell),orientation:television?.orientation??this.placementRotation},this.tool==='select');
    const turbine=(this.tool==='wind-turbine'||this.tool==='install'&&this.furniturePlacement?.kind==='wind-turbine')&&cell?{...cell,orientation:this.placementRotation}:this.tool==='select'?hinted.find(s=>s.kind==='wind-turbine'&&cell&&footprintCells(s).some(c=>c.x===cell.x&&c.z===cell.z)):undefined;
    if(this.world&&turbine)this.recreationHints.wind(this.world,turbine,this.tool==='select');
    const vent=this.tool==='select'&&cell?hinted.find(s=>s.kind==='vent'&&s.x===cell?.x&&s.z===cell?.z):undefined;
    if(cell&&(this.tool==='vent'||vent))this.recreationHints.vent(cell,vent?.orientation??this.placementRotation,this.tool==='select'?this.world??undefined:undefined);
    const cooler=this.tool==='select'?hinted.find(s=>s.kind==='cooler'&&s.x===cell?.x&&s.z===cell?.z):undefined;
    if(cell&&(this.tool==='cooler'||cooler||this.tool==='install'&&this.furniturePlacement?.kind==='cooler'))this.recreationHints.cooler(cell,cooler?.orientation??this.placementRotation,this.tool==='select'?this.world??undefined:undefined);
    const sunLamp=this.tool==='select'?hinted.find(s=>s.kind==='sun-lamp'&&s.x===cell?.x&&s.z===cell?.z):undefined;
    if(this.world&&cell&&(this.tool==='sun-lamp'||sunLamp||this.tool==='install'&&this.furniturePlacement?.kind==='sun-lamp'))this.recreationHints.sunLamp(this.world,cell,this.tool==='select');
    this.hover.visible = !!cell&&this.tool!=='select';
    if(this.tool==='select'){this.constructionPreview.hide();this.hostPort.title('');return;}
    if (!cell || !this.world) {this.constructionPreview.hide();return;}
    if(this.tool==='replant-tree'){
      const pile=this.world.piles.find(p=>p.id===this.treePlacementId),reason=replantTreeReason(this.world,pile,cell);
      const valid=reason===undefined,color=valid?0x9dd9ca:0xe46f58,material=this.hover.material as THREE.MeshBasicNodeMaterial;
      this.hover.scale.set(1,1,1);this.hover.position.set(cell.x,(surfaceHeightAtCell(this.world,cell.x,cell.z)??0)+.055,cell.z);material.color.setHex(color);material.opacity=.55;
      this.surfaceTint.setHover(cell.x,cell.z,1,1,color,material.opacity);this.hostPort.title(reason??'Replanter cet arbre ici');
      if(pile&&isMinifiedTree(pile))this.constructionPreview.updateTree(this.world,pile.innerResource,cell,valid);else this.constructionPreview.hide();
      return;
    }
    const kind=this.tool==='install'&&this.furniturePlacement?this.furniturePlacement.kind:this.tool in STRUCTURE_DEFINITIONS?this.tool as JobKind:'wall';
    const cells = footprintCells({ ...cell, kind, orientation: this.placementRotation });
    const minX=Math.min(...cells.map(c=>c.x)),maxX=Math.max(...cells.map(c=>c.x)),minZ=Math.min(...cells.map(c=>c.z)),maxZ=Math.max(...cells.map(c=>c.z));
    const surfaceY=surfaceHeightAtCell(this.world,cell.x,cell.z)??0;
    this.hover.scale.set(maxX-minX+1, maxZ-minZ+1, 1);
    this.hover.position.set((minX+maxX)/2, surfaceY+.055, (minZ+maxZ)/2);
    if(this.tool==='allowed-expand'||this.tool==='allowed-shrink'){
      this.hover.position.y=surfaceY+AREA_PREVIEW_OFFSET;
      const color=this.tool==='allowed-shrink'?0xe6876a:this.world.allowedAreas?.find(a=>a.id===this.allowedAreaTarget)?.color??0x8bcef0;
      const material=this.hover.material as THREE.MeshBasicNodeMaterial;material.color.setHex(color);material.opacity=.55;
      this.surfaceTint.setHover(cell.x,cell.z,1,1,color,material.opacity);this.constructionPreview.hide();return;
    }
    if (isAreaAction(this.tool) && this.tool!=='lay-floor' && this.tool!=='build-roof' && this.tool!=='build-bridge' && this.tool!=='remove-bridge') {
      this.hover.position.y=surfaceY+AREA_PREVIEW_OFFSET;
      let color=0x8bcef0;
      if(ZONE_TOOLS.has(this.tool)||this.tool==='allow'||this.tool==='forbid'){
        const queryWorld=this.areaQueryWorld(this.tool)??this.world,index=this.tool==='allow'||this.tool==='forbid'?undefined:this.readAreaIndex(queryWorld);
        const result=queryArea(queryWorld,{type:'area',action:this.tool,from:cell,to:cell,...this.zoneTargetCommand(this.tool)},index);
        color=areaPreviewColor(this.tool,result.ok?result.cells.length:0,result.ok?result.skipped:1);
      }
      const material=this.hover.material as THREE.MeshBasicNodeMaterial;material.color.setHex(color);material.opacity=.55;
      this.surfaceTint.setHover(this.hover.position.x,this.hover.position.z,this.hover.scale.x,this.hover.scale.y,color,material.opacity);
      this.constructionPreview.hide(); return;
    }
    const placeable=this.tool in STRUCTURE_DEFINITIONS||['mine','uninstall','deconstruct','chop','harvest','cut'].includes(this.tool);
    const validity = this.tool==='build-roof'?queryArea(this.world,{type:'area',action:'build-roof',from:cell,to:cell}):this.tool==='lay-floor'||this.tool==='remove-floor'||this.tool==='build-bridge'||this.tool==='remove-bridge'?canDesignate(this.world,{type:'designate',kind:this.tool,...cell,...this.tool==='lay-floor'?{floor:this.selectedFloor}:{}}):this.tool==='install'&&this.furniturePlacement?installCommand(this.world,{type:'install',structureId:this.furniturePlacement.id,...cell,orientation:['torch-lamp','sun-lamp','flood-light','standing-lamp','small-sculpture','large-sculpture','grand-sculpture'].includes(this.furniturePlacement.kind)?0:this.placementRotation},true):placeable
      ? canDesignate(this.world, { type:'designate',kind:this.tool as JobKind,...cell,...(this.constructionMaterial?{material:this.constructionMaterial}:{}),orientation:this.tool==='mini-turret'||this.tool==='sandbags'||this.tool==='barricade'||this.tool==='solar-generator'||this.tool==='geothermal-generator'||this.tool==='power-conduit'||this.tool==='waterproof-conduit'||this.tool==='hidden-conduit'||this.tool==='power-switch'||this.tool==='wood-generator'||this.tool==='chemfuel-generator'||this.tool==='torch-lamp'||this.tool==='sun-lamp'||this.tool==='flood-light'||this.tool==='standing-lamp'||this.tool==='table-large'||this.tool==='door'||this.tool==='autodoor'||this.tool==='passive-cooler'?0:this.placementRotation }) : undefined;
    const invalidPlacement=validity?.ok===false||this.tool==='build-roof'&&validity!==undefined&&'cells' in validity&&validity.cells.length===0;
    const color = invalidPlacement ? 0xe46f58 : this.tool === 'cancel' || this.tool === 'remove-stockpile' ? 0xe6876a : this.tool === 'select' ? 0xf9ebae : 0x9dd9ca;
    (this.hover.material as THREE.MeshBasicNodeMaterial).color.setHex(color);
    if (this.tool in STRUCTURE_DEFINITIONS || this.tool==='lay-floor'||this.tool==='build-roof'||this.tool==='build-bridge'||this.tool==='remove-bridge'||this.tool==='install'&&this.furniturePlacement) {
      const orientation:Orientation = this.tool==='install'
        ? ['torch-lamp','sun-lamp','flood-light','standing-lamp','table-large','small-sculpture','large-sculpture','grand-sculpture'].includes(kind)?0:this.placementRotation
        : ['torch-lamp','mini-turret','sandbags','barricade','solar-generator','geothermal-generator','power-conduit','hidden-conduit','waterproof-conduit','power-switch','wood-generator','chemfuel-generator','sun-lamp','flood-light','standing-lamp','table-large','door','autodoor','passive-cooler'].includes(this.tool)?0:this.placementRotation;
      const spec:ConstructionPreviewSpec={...cell,kind:(this.tool==='install'?kind:this.tool) as ConstructionPreviewSpec['kind'],orientation,
        ...(this.constructionMaterial?{material:this.constructionMaterial}:{}),
        ...(this.tool==='lay-floor'?{floor:this.selectedFloor??'wood-planks'}:{}),
        ...(this.tool==='install'?{furniture:this.furniturePlacement}:{})};
      this.hover.visible=false;
      this.constructionPreview.update(this.world,invalidPlacement?[]:[spec],invalidPlacement?[spec]:[],this.wallCutaway);
    } else {this.constructionPreview.hide();
      const material=this.hover.material as THREE.MeshBasicNodeMaterial;material.opacity=.55;
      this.surfaceTint.setHover(this.hover.position.x,this.hover.position.z,this.hover.scale.x,this.hover.scale.y,color,material.opacity);
    }
    } finally {this.refreshGroundOverlays();}
  }
  dispose(): void {
    if (this.disposed) return;
    if(this.treeTextureTimer){clearTimeout(this.treeTextureTimer);this.treeTextureTimer=undefined;}
    if(this.sharedSurfacePreparation){
      if(!this.disposeAfterPreparation){
        this.closingPresentation=true;this.sharedSurfaceEpoch++;this.renderer.setAnimationLoop(null);
        const preparation=this.sharedSurfacePreparation;
        this.disposeAfterPreparation=preparation.catch(()=>{}).then(()=>{if(this.sharedSurfacePreparation===preparation)this.sharedSurfacePreparation=undefined;this.dispose();});
      }
      return;
    }
    if(this.rocks.rockFinalRequiresAsyncClose()){
      if(!this.rockTextureClose){this.closingPresentation=true;this.sharedSurfaceEpoch++;this.renderer.setAnimationLoop(null);const closing=this.rocks.closeRockFinalTextures().then(()=>{this.rockTextureClose=undefined;this.dispose();},error=>{this.rockTextureClose=undefined;throw error;});this.rockTextureClose=closing;this.disposeAfterPreparation=closing;void closing.catch(()=>{});}return;
    }
    this.closingPresentation=true;
    this.renderer.setAnimationLoop(null);
    // Settle every borrowed publication BEFORE producer/model disposal. If
    // cleanup fails, retain those owners and leave device-close unclaimed.
    this.graphicsStyle.surfacePreparation?.dispose();
    this.cancelGraphicsMeasurement('renderer-disposed');
    this.releaseCalmFullFrame297();this.presentation.clear();this.pendingCore297.length=0;this.latestCoreInput297=undefined;
    this.confirmedIntentReader?.clear();this.confirmedIntents=this.presentedIntentFields=undefined;this.zoneQueryFrontier=this.areaIndexWorld=undefined;
    this.confirmedJobMarkers.clear();this.confirmedJobsSource=undefined;
    this.armedRoom = null;
    this.stopIntroCinematic();
    this.diorama?.dispose(); this.diorama = null;
    this.room?.dispose(); this.room = null;
    this.hostPort.disposeSelection();
    if (this.hostPort.selectionReady() && this.rig && this.hover) this.cancelDesignation();
    this.areaPreview.dispose();
    this.turretRange.dispose();
    this.facilityLinks.dispose();
    this.mapOutline?.dispose();
    this.recreationHints.dispose();
    this.orderRockPreview.dispose();
    this.constructionPreview.dispose();this.constructionGhosts.dispose();
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    this.hostPort.disconnectResize();
    this.rig?.dispose();
    this.hostPort.removeInputListeners();
    this.resources.attachPreparedResourceGpuRetirement(this.staticSceneCompiler435?.meshes().map(mesh=>mesh.geometry)??[]);
    this.ownedOpaqueRevisions435?.dispose();this.drawPreparationShortcut?.dispose();this.staticSceneCompiler435?.dispose();
    this.geysers.dispose();this.boxes.dispose();this.snowSurface.dispose();
    this.roofs.dispose();
    this.walls.dispose();
    this.hygiene.dispose();
    this.actionFeedback.dispose();
    this.journalBubbles.dispose();this.dragMeasureLabels.dispose();
    this.actionParticles.dispose();
    this.structureVfx.dispose();
    this.podRescue.dispose();this.orbitalDelivery.dispose();
    this.startingArrival.dispose();this.raidPods.dispose();
    this.hostPort.disposeLabels();
    this.overview.dispose();
    this.deepResources.dispose();
    this.hiddenConduits382?.dispose();
    this.rocks.dispose();
    this.crops.dispose();
    this.plants.dispose();
    if(this.grass){this.grass.mesh.removeFromParent();this.grass.dispose();this.grass=null;}
    this.surfaceTint.dispose();
    this.resources.dispose();
    const treeCleanupErrors:unknown[]=[],currentTreeCatalog=this.bakedTreeOwner?.activeCatalog;
    for(const owner of [...(this.bakedTreeOwner?[this.bakedTreeOwner]:[]),...(this.quarantinedTreeCatalogs??[])])try{owner.dispose();}catch(error){if(owner===this.bakedTreeOwner&&currentTreeCatalog)(this.quarantinedTreeCatalogs??=new Set()).add(currentTreeCatalog);treeCleanupErrors.push(error);}
    if(!treeCleanupErrors.length){this.bakedTreeOwner=undefined;this.quarantinedTreeCatalogs=undefined;}
    this.preparedNaturalPresentation.clear();
    this.sceneResources.clear();
    this.structurePreparation?.clear();this.preparedStructures=undefined;
    this.furniturePresentation.clear();this.structureSignature.clear();this.storageSignature.clear();this.homeSignature.clear();
    this.pawns.dispose();
    this.doors.dispose();this.projectiles.dispose();this.fires.dispose();this.wind.dispose();this.animalCargo.dispose();this.wildlife.dispose();this.mechanoids.dispose();this.ropes.dispose();this.designations.dispose();

    for (const group of [this.terrainGroup, this.resourceGroup, this.structureGroup, this.jobGroup, this.storageGroup, this.pileGroup]) clearGroup(group);
    this.pileChunks.clear();this.applicationContext?.clear();
    this.staticMaterial.dispose();
    for(const owner of this.terrainCommandMaterialOwners435)owner.dispose();
    this.terrainPlainMaterial.dispose();
    this.terrainPaintMaterial.dispose();this.terrainPaintTexture.dispose();this.terrainPaintStaging.dispose();
    this.texturedStaticMaterial.dispose();this.staticPaint.dispose();
    this.waterMaterial.dispose();
    this.paintedWater.dispose();
    this.clouds.dispose();
    this.precipitation.dispose();
    this.hover?.geometry.dispose(); (this.hover?.material as THREE.Material | undefined)?.dispose();
    this.objectSelection?.geometry.dispose();(this.objectSelection?.material as THREE.Material | undefined)?.dispose();
    this.daylight?.dispose();
    this.environmentLighting.dispose();
    this.releaseActorDensityConsumer?.();this.graphicsStyle.dispose();
    this.renderer.onDeviceLost = () => {};
    this.renderer.onError = () => {};
    if (!this.rendererLifetime.closed) { this.rendererLifetime.closed = true; this.rendererDisposal=Promise.resolve(this.renderer.dispose()); }
    this.hostPort.removeSurface();
    if(treeCleanupErrors.length)throw new AggregateError(treeCleanupErrors,'Detached tree owner cleanup failed');
  }
}
