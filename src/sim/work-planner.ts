import {serviceWanted439,serviceProposal439,startService439,type ServiceProposal439} from './service-order-439.ts';
import {paintWanted438,paintProposal438,startPaint438,paintGiver438,type PaintProposal438} from './surface-paint-438.ts';
import {isIedTrapKind357} from './ied-traps-357.ts';
import {woodWallTouch301} from './wall-frame-kind-301.ts';
import {captureOrderedWorkClaims378,orderedJobClaimed378} from './ordered-work-claims-378.ts';
import {constructionJobAllowed379} from './construction-state-379.ts';
import {planConstructionBatch379} from './construction-batch-379.ts';
import {isSchema299OrLater} from './schema-compatibility-257.ts';
import {isSchema298OrLater} from './schema-compatibility-257.ts';
import {barrelFreeCapacity265,barrelExtractionProposal265,fermentationHaulCandidates265} from './fermentation-runtime-265.ts';
import {isBurialContainer256} from './ancient-monument-runtime-256.ts';
import {ancientRepairTarget256} from './ancient-monument-runtime-256.ts';
import {groupOnMapMember} from './group-state.ts';
import {explorationEnabled256} from './exploration-state-256.ts';
import {treeJobReason,treeWorkTarget} from './tree-transfer.ts';
import { storageCells,storageCellById,storageCellAccepts } from './shelf-storage.ts';
import { deepWorkWanted,deepWorkProposal,startDeepWork } from './deep-drilling.ts';
import { captureAllowedArea,allowedAreaAllows,allowedAreaWorkAllowed,type AllowedAreaPolicy } from './allowed-area-state.ts';
import type { AllowedAreaRouteResult } from './allowed-area-navigation.ts';
import { hopperAccepts,hopperCapacity,hopperFillWanted } from './nutrient-paste.ts';
import { workPriority, workType } from './work-types.ts';
export { workType } from './work-types.ts';
import { surgeryProposal,startSurgery } from './surgery.ts';
import { handlingWanted,handlingProposal,startHandling } from './animal-handling.ts';
import {wildHumanHandlingWanted470,wildHumanTameProposal470,startWildHumanTame470,type WildHumanTameProposal470} from './wild-man-taming-470.ts';
import { slaughterWanted,slaughterProposal } from './animal-slaughter.ts';
import { leadingWanted,leadingProposal,rebalanceProposal,rebalanceWanted,startLeading } from './animal-leading.ts';
import { roamingAnimalIds648,roaming648 } from './roaming-648.ts';
import { productWanted,productProposal,startProduct } from './animal-products.ts';
import { animalCareWanted,animalCareProposal,startAnimalCare } from './animal-care.ts';
import { animalRescueWanted,animalRescueProposal,startAnimalRescue } from './animal-rescue.ts';
import { animalFeedingWanted,animalFeedingProposal,startAnimalFeeding } from './animal-feeding.ts';
import { cleaningWanted,cleaningProposal,startCleaning } from './cleaning.ts';
import { assignBurial,burialReason } from './burial.ts';
import { FLOOR_DEFINITIONS } from './flooring.ts';
import { firefightingTargets,firefightingProposal,startFirefighting } from './firefighting.ts';
import { prisonFoodChecker } from './prison-food.ts';
import { huntingWanted,huntingProposal } from './hunting.ts';
import { wardenWanted,wardenProposal,startWarden } from './warden.ts';
import { executionProposal364,releaseWildProposal364,releaseWildWanted364 } from './execute-release-364.ts';
import {releaseReady,releaseProposal,startPrisonerRelease} from './prisoner-release.ts';
import { benchSpeedFactor, researchWanted,researchProposal } from './research.ts';
import { feedingProposal,startFeeding } from './feeding.ts';
import { FEED_HUNGER,needsAssistedFeeding,feedingWork } from './feeding-rules.ts';
import { lyingPatient,tendingProposal,startTending } from './tending.ts';
import { patientWork,patientProposal,startPatientRest } from './patient-rest.ts';
import { releaseWork } from './work-release.ts';
import { treatmentTarget,urgentTreatment } from './care-rules.ts';
import { rescueProposal,startRescue,wantsRescue } from './rescue.ts';
import { escortProposal633,escortWanted633,startEscort633 } from './escort-633.ts';
import { automaticallyHaulable } from './mining-rules.ts';
import { furnitureHaulValid } from './furniture-haul-rules.ts';
import { furnitureStorageCandidates, mayImproveFurnitureStorage } from './furniture-haul-planner.ts';
import { furnitureReady, furnitureWorkTarget, packedAt } from './furniture-rules.ts';
import { deconstructionAvailable } from './deconstruction-rules.ts';
import { startWallDoorWork296 } from './wall-door-state-296.ts';
import { validSowingClearance } from './sowing-clearance.ts';
import { growingWorkBurning581,sowingJobAllowed,startHarvestBatch429 } from './farming.ts';
import {divisibleStorageStack431} from './storage-haul-431.ts';
import {addHarvestJobQueueCells429} from './harvest-queue-429.ts';
import { constructionCandidates } from './construction-planner.ts';
import {terrainJournalReadOwner} from './terrain-read-scope.ts';
import { haulReservations } from './haul-reservations.ts';
import { asBuilder, ConstructionOccupancy, constructionHaulPriority, constructionObstructions, constructionSiteFree, isConstruction } from './construction-rules.ts';
import { productionPriority, planCooking, type CookingPlan } from './cooking-planner.ts';
import { candidateAccess } from './candidate-access.ts';
import {isGunTurret406,turretAmmoItem410} from './autocannon-406.ts';
import { turretReloadCapacity,wantsTurretReload,turretReloadPawnReason } from './mini-turret-reload.ts';
import { fuelCapacity, wantsFuel, fuelItem, refuelable,isFueledBuilding } from './fuel.ts';
import { mayImproveStorage } from './idle-logistics.ts';
import { mayMergeStorage656,mergeProposal656 } from './haul-merge-656.ts';
import { asideCapacity, findAsideDestination } from './haul-aside.ts';
import { storageCapacity,createGroundCapacityReader,type StorageGeometry } from './ground-placement.ts';
import {groundOccupancyAllowsIndexed,storageOccupancyAllowsIndexed} from './occupancy.ts';
import { legacyItem, type ItemId } from './items.ts';
import { storageConditionKey,storageConditional } from './storage-condition.ts';
import { constructionCapacity, constructionRecipe, deliveredMaterial } from './construction-materials.ts';
import { fixBreakdownWanted } from './breakdowns.ts';
import { footprintCells, JOB_WOOD_COST } from './definitions.ts';
import {carryStackLimit379} from './carry-quantity-379.ts';
import { deliveredStock, groundQuantity, reservedDestination, reservedSource, reservedSourcesByPile } from './materials.ts';
import {smoothFloorReason281,canTouchSmoothFloor281} from './smooth-floor-281.ts';
import {smoothWallReason367} from './smooth-wall-367.ts';
import { cellIndex, workNeighbours, inBounds, canStopAt, hasReachableCell, reachableCells, routeToJob, routeToCell, interactionGoals } from './pathfinding.ts';
import type { Reachability } from './pathfinding.ts';
import { structureById,type StructureNavigationGeometry,structuresOfKind,filteredStructures} from './structure-navigation.ts';
import type { Cell, HaulDestination, Job, JobKind, MaterialKind, MaterialPile, Pawn, World, WorkType } from './types.ts';
export const PLAN_INTERVAL=20;
export interface SearchStats { searches:{pawnId:number;mode:'all'|'nearest'|'full';visited:number;unreachedGroups:number;connectivityVisited?:number}[] }
export interface SearchBudget { remaining:number; pairs:number; stats?:SearchStats;structureGeometry?:()=>StructureNavigationGeometry;
  /** The regions of the decision's navigation grid, only for that exact grid. */
  regions?:(grid:Uint8Array)=>import('./regions.ts').RegionMap|undefined;
  /** The decision's work environment (rooms), for station speed factors. */
  environment?:()=>import('./work-environment.ts').WorkEnvironment }
export type NavigationGrid=()=>Uint8Array;
const sameCell=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;

export function search(world: World, pawn: Pawn, blocked: Uint8Array, occupied: ReadonlySet<number>, budget: SearchBudget, goals?: ReadonlySet<number>, allGroups?:readonly ReadonlySet<number>[]): Reachability | null {
  if (budget.remaining === 0) return null;
  budget.remaining--;
  const result=reachableCells(world,pawn,blocked,occupied,goals,allGroups,undefined,undefined,budget.structureGeometry?.());
  budget.stats?.searches.push({pawnId:pawn.id,mode:allGroups?'all':goals?'nearest':'full',visited:result.visited,unreachedGroups:result.unreachedGroups});
  return result;
}
export function searchAllowed(world:World,pawn:Pawn,blocked:Uint8Array,occupied:ReadonlySet<number>,budget:SearchBudget,policy:AllowedAreaPolicy):AllowedAreaRouteResult {
  if(!budget.remaining)return {kind:'deferred'};budget.remaining--;
  const result=reachableCells(world,pawn,blocked,occupied,undefined,undefined,index=>policy.has(index),policy,budget.structureGeometry?.());
  budget.stats?.searches.push({pawnId:pawn.id,mode:'nearest',visited:result.visited,unreachedGroups:0});
  if(result.goalIndex===undefined)return {kind:'unreachable'};
  const target={x:result.goalIndex%world.width,z:Math.floor(result.goalIndex/world.width)},path=routeToCell(world,target,result);
  return path?{kind:'found',target,path}:{kind:'unreachable'};
}
/** A decision-wide connectivity check replaces speculative paths to every
 * candidate. Precise routes share one resumable weighted search. */
export function searchCandidates(world:World,pawn:Pawn,blocked:Uint8Array,occupied:ReadonlySet<number>,budget:SearchBudget,deferNavigation=false,ownsDecisionScratch=false):Reachability|null {
  if(!budget.remaining)return null;budget.remaining--;
  const result=candidateAccess(world,pawn,blocked,occupied,deferNavigation,pawn,budget.structureGeometry?.(),budget.regions?.(blocked),true,ownsDecisionScratch);
  budget.stats?.searches.push({pawnId:pawn.id,mode:'all',get visited(){return result.visited;},unreachedGroups:0,get connectivityVisited(){return result.connectivityVisited;}});
  return result;
}
import {podFreightCapacity410} from './transport-freight-410.ts';

export function destinationCell(world: World, destination: HaulDestination): (Cell & { kind?: JobKind|import('./types.ts').StructureKind }) | null {
  if (destination.type === 'aside') return destination;
  if (destination.type === 'fuel'||destination.type==='turret'||destination.type==='hopper'||destination.type==='fermenting-barrel'||destination.type==='transport-pod410') return structureById(world,destination.structureId) ?? null;
  return destination.type === 'job' ? world.jobs.find(job => job.id === destination.jobId) ?? null : storageCellById(world,destination.stockpileId) ?? null;
}
export function destinationCapacity(world: World, destination: HaulDestination, kind: MaterialKind, exceptPawn?: number, subject: ItemId|MaterialPile = legacyItem(kind), storageGeometry?:StorageGeometry): number {
  const item=typeof subject==='string'?subject:subject.item;
  if(destination.type==='transport-pod410')return podFreightCapacity410(world,destination,item,exceptPawn);
  if(destination.type==='fermenting-barrel')return item==='wort'?barrelFreeCapacity265(world,destination.structureId,exceptPawn):0;
  if(destination.type==='hopper')return hopperCapacity(world,destination.structureId,item,exceptPawn);
  if(destination.type==='turret')return item===turretAmmoItem410(structureById(world,destination.structureId)?.kind)?turretReloadCapacity(world,destination.structureId,exceptPawn,destination.forced):0;
  if (destination.type === 'fuel') {const station=refuelable(world,destination.structureId);return station&&item===fuelItem(station.kind)?fuelCapacity(world,destination.structureId,exceptPawn,destination.forced):0;}
  if (destination.type === 'aside'&&!validSowingClearance(world,destination))return 0;
  if (destination.type === 'aside') return asideCapacity(world, destination, subject, exceptPawn);
  if (destination.type === 'job') {
    const job = world.jobs.find(item => item.id === destination.jobId);
    return job ? constructionCapacity(world,job,item,exceptPawn) : 0;
  }
  const zone = storageCellById(world,destination.stockpileId);
  return zone ? storageCapacity(world, zone, subject, exceptPawn, storageGeometry) : 0;
}
export function destinationValid(world: World, pawn: Pawn): boolean {
  const task = pawn.haul; if (!task) return false;
  if(!allowedAreaWorkAllowed(world,pawn))return false;
  if(task.whole)return furnitureHaulValid(world,task,pawn.id);
  const pile = world.piles.find(item => item.id === (task.phase === 'pickup' ? task.sourcePileId : task.carryPileId));
  const destination=task.destination;
  if(task.partialStorage431&&destination.type==='stockpile'){
    const zone=storageCellById(world,destination.stockpileId);
    return !!pile&&!!zone&&divisibleStorageStack431(pile)&&storageCellAccepts(world,zone,pile);
  }
  if(destination.type==='aside'&&destination.constructionId!==undefined&&!world.jobs.some(j=>j.id===destination.constructionId))return false;
  return !!pile && destinationCapacity(world, task.destination, pile.kind, pawn.id, pile) >= task.quantity;
}
interface Candidate { surgery?:NonNullable<ReturnType<typeof surgeryProposal>>; animalHandling?:NonNullable<ReturnType<typeof handlingProposal>>; animalCare?:NonNullable<ReturnType<typeof animalCareProposal>>; firefighting?:NonNullable<ReturnType<typeof firefightingProposal>>; ward?:NonNullable<ReturnType<typeof wardenProposal>>; hunting?:NonNullable<ReturnType<typeof huntingProposal>>; research?:NonNullable<ReturnType<typeof researchProposal>>; feed?:NonNullable<ReturnType<typeof feedingProposal>>; patientRest?:NonNullable<ReturnType<typeof patientProposal>>; tend?:NonNullable<ReturnType<typeof tendingProposal>>; rescue?:{patientId:number;bedId:number;path:Cell[];escort633?:true}; whole?:true; clearance?:{resourceId:number;progress:number}; cooking?: CookingPlan; priority: number; rank: number; distance: number; id: number; job?: Job; sourceId?: number; quantity?: number; destination?: HaulDestination; target: Cell }
interface Candidate {animalLeading?:NonNullable<ReturnType<typeof leadingProposal>>;animalProduct?:NonNullable<ReturnType<typeof productProposal>>}
interface Candidate {brewing?:NonNullable<ReturnType<typeof barrelExtractionProposal265>>}
interface Candidate {service439?:ServiceProposal439}
interface Candidate {wildHumanTame470?:WildHumanTameProposal470}
interface Candidate {paint438?:PaintProposal438}
interface Candidate {strip351?:import('./strip-351.ts').StripProposal351}
interface Candidate {eggBox374?:import('./egg-box-374.ts').EggBoxProposal374}
interface Candidate {unload658?:import('./unload-everything-658.ts').UnloadProposal658}
interface Candidate {deepWork?:NonNullable<ReturnType<typeof deepWorkProposal>>}
interface Candidate {animalFeed?:NonNullable<ReturnType<typeof animalFeedingProposal>>}
interface Candidate {animalRescue?:NonNullable<ReturnType<typeof animalRescueProposal>>}
interface Candidate {prisonerRelease?:NonNullable<ReturnType<typeof releaseProposal>>}
interface Candidate {cleaning?:import('./cleaning.ts').CleaningProposal}
/** A delivery's destination cell (the thing RimWorld's giver scans, or the storage). */
interface Candidate {via?:Cell}
/** WorkGiver_Merge: a stored stack topped up from another one. */
interface Candidate {merge656?:true}
/** The family of a candidate compared before its proposal is built. */
interface Candidate {family?:'tend'|'feed'|'surgery'|'rescue'}
function compareCandidate(a: Candidate, b: Candidate): number { return a.priority - b.priority || a.rank - b.rank || a.distance - b.distance || a.id - b.id; }
export function canReach(world: World, target: Cell & { kind?: JobKind|import('./types.ts').StructureKind }, reachable: Reachability, allowTarget: boolean,geometry?:StructureNavigationGeometry): boolean {
  const cells = target.kind ? footprintCells(target as Job) : [target];
  if ((allowTarget||target.kind==='smooth-floor') && canStopAt(world,target,reachable) && hasReachableCell(reachable,cellIndex(world, target.x, target.z))) return true;
  for (const cell of cells) for (const next of workNeighbours(cell,target.kind,woodWallTouch301(world,target))) {
    if (canStopAt(world,next,reachable) && !cells.some(own => sameCell(own, next)) && (target.kind!=='smooth-floor'&&target.kind!=='smooth-wall'||canTouchSmoothFloor281(world,next,target,geometry)) && hasReachableCell(reachable,cellIndex(world, next.x, next.z))) return true;
  }
  return false;
}
/** A value computed on its first read. */
const once=<T,>(compute:()=>T):(()=>T)=>{let done=false,value:T;return ()=>{if(!done){value=compute();done=true;}return value!;};};
/** Provider topology is fixed. A decision supplies its own live inputs and
 * runs one dispatcher instead of allocating a closure/descriptor per family. */
const WORK_FAMILIES:readonly {id:number;givers:readonly (readonly [RimWorkGiverId,WorkType?])[];minimumSchema?:number;rimOnly?:boolean}[]=[
 {id:0,givers:[['TakeBeerOutOfFermentingBarrel'],['FillFermentingBarrel']]},
 {id:1,givers:[['Strip']]},
 {id:2,givers:[['EmptyEggBox']]},
 {id:33,givers:[['UnloadCarriers']],minimumSchema:658},
 {id:3,givers:[['BasicReleasePrisoner'],['ReleasePrisoner']]},
 {id:4,givers:[['DeliverFoodToPrisoner'],['ChatWithPrisoner']]},
 {id:5,givers:[['DoExecution']],minimumSchema:364},
 {id:6,givers:[['FightFires']]},
 {id:7,givers:[['PatientGoToBedTreatment'],['PatientGoToBedRecuperate']]},
 {id:8,givers:[['DoctorTendToSelf']]},
 {id:9,givers:[['DoctorTendEmergency'],['DoctorTendToHumanlikes']]},
 {id:10,givers:[['DoctorFeedHumanlikes'],['FeedPrisoner']]},
 {id:11,givers:[['DoBillsMedicalHumanOperation']]},
 {id:12,givers:[['DoctorRescue'],['TakePrisonerToBed']]},
 {id:13,givers:[['BuildRoofs'],['ConstructFinishFrames'],['ConstructRemoveFloors'],['ConstructRemoveFoundations'],['ConstructSmoothFloors'],['ConstructSmoothWalls'],['Deconstruct'],['DeconstructForBlueprint'],['ExtractTree'],['FixBrokenDownBuilding'],['Flick'],['GrowerHarvest'],['GrowerSow'],['Mine'],['PlantsCut'],['RemoveRoofs'],['Repair'],['Replant'],['Uninstall']]},
 {id:14,givers:[['HaulGeneral'],['HaulGeneral','build']]},
 {id:15,givers:[['ConstructFinishFrames'],['ConstructDeliverResourcesToBlueprints'],['ConstructDeliverResourcesToFrames'],['DeliverResourcesToBlueprints'],['DeliverResourcesToFrames']]},
 {id:16,givers:[['DoBillsBrew'],['DoBillsButcherFlesh'],['DoBillsCook'],['DoBillsCookCampfire'],['DoBillsCremate'],['DoBillsFabricationBench'],['DoBillsMachiningTable'],['DoBillsMakeApparel'],['DoBillsMakeWeapons'],['DoBillsProduceDrugs'],['DoBillsRefinery'],['DoBillsSculpt'],['DoBillsSmelter'],['DoBillsStonecut'],['DoBillsUseCraftingSpot']]},
 {id:17,givers:[['RearmTurrets'],['Refuel'],['CookFillHopper'],['FillFermentingBarrel'],['HaulGeneral'],['HaulMerge'],['HunterHunt'],['ConstructDeliverResourcesToBlueprints'],['ConstructDeliverResourcesToFrames'],['DeliverResourcesToBlueprints'],['DeliverResourcesToFrames']]},
 {id:18,givers:[['DoctorRescue']]},
 {id:19,givers:[['DoctorTendToAnimals']]},
 {id:20,givers:[['DoctorFeedAnimals']]},
 {id:21,givers:[['TakeToPen']]},
 {id:32,givers:[['RebalanceAnimalsInPens']]},
 {id:22,givers:[['Milk'],['Shear']]},
 {id:23,givers:[['Slaughter']]},
 {id:24,givers:[['ReleaseToWild']],minimumSchema:364},
 {id:25,givers:[['Slaughter'],['Tame'],['Train'],['TakeToPen'],['Milk'],['Shear']]},
 {id:26,givers:[['HunterHunt']]},
 {id:27,givers:[['Research']]},
 {id:28,givers:[['Drill'],['GroundPenetratingScan']]},
 {id:31,givers:[['Open'],['EjectFuel'],['FillIn']],minimumSchema:439},
 {id:30,givers:[['PaintBuilding'],['PaintFloor'],['RemovePaintBuilding'],['RemovePaintFloor']],minimumSchema:438},
 {id:29,givers:[['CleanFilth'],['CleanClearSnow']],rimOnly:true},
];

type WorkFamily=(typeof WORK_FAMILIES)[number];
function orderWorkFamilies(families:readonly WorkFamily[],priorityOf:(type:WorkType)=>number){
  const entries=families.flatMap((family,index)=>{
    let bound:{giver:ReturnType<typeof rimWorkGiver>;priority:number}|undefined;
    for(const [id,work] of family.givers){
      const giver=rimWorkGiver(id),priority=priorityOf(work??giver.work);
      if(priority>0&&(!bound||compareRimWorkGivers(giver,priority,bound.giver,bound.priority)<0))bound={giver,priority};
    }
    return bound?[{family,index,bound}]:[];
  });
  return entries.sort((a,b)=>compareRimWorkGivers(a.bound.giver,a.bound.priority,b.bound.giver,b.bound.priority)||a.index-b.index);
}
// Built on first use: reading the work givers while this module is still
// loading (an import cycle) would meet their table uninitialised.
let familyWorkTypesCache:readonly WorkType[]|undefined;
const familyWorkTypes=():readonly WorkType[]=>familyWorkTypesCache??=[...new Set(WORK_FAMILIES.flatMap(family=>family.givers.map(([id,work])=>work??rimWorkGiver(id).work)))];
const familyOrderByPawn=new WeakMap<Pawn,{priorities:ReadonlyMap<WorkType,number>;order:ReturnType<typeof orderWorkFamilies>}>();
function residentWorkFamilyOrder(pawn:Pawn):ReturnType<typeof orderWorkFamilies>{
  const previous=familyOrderByPawn.get(pawn);
  // Read every effective priority, including the current simple-work mode
  // and background restrictions. Eligibility of a family stays a live check.
  if(previous&&familyWorkTypes().every(type=>workPriority(pawn,type)===previous.priorities.get(type)))return previous.order;
  const priorities=new Map(familyWorkTypes().map(type=>[type,workPriority(pawn,type)]));
  const order=orderWorkFamilies(WORK_FAMILIES,type=>priorities.get(type)!);
  familyOrderByPawn.set(pawn,{priorities,order});
  return order;
}

/** `review`: Toils_LayDown's CheckForJobOverride for a colonist lying awake
 * as a patient (patient-rest-review.ts). The same bed from the patient giver
 * is a continuation and nothing changes; another giver ranked ahead ends the
 * patient rest and starts. */
export function planWork(world: World, pawn: Pawn, getBlocked: NavigationGrid, occupied: ReadonlySet<number>, budget: SearchBudget, review?:{bedId:number}): void {
  const trip=world.commercialTrip;
  if(groupOnMapMember(world,pawn.id)&&!unloadedMember658(world,pawn)){pawn.planCooldown=20;return;}
  if(world.scout&&(world.scout.phase==='loading'||world.scout.phase==='leaving')&&world.scout.pawnId===pawn.id
    ||trip&&(trip.phase==='loading'||trip.phase==='leaving'||trip.phase==='unloading')&&trip.pawnId===pawn.id){pawn.planCooldown=20;return;}
  if(medicalWorkRefusal(pawn)){pawn.planCooldown=20;return;}
  // Never enumerate logistics after another colonist exhausted the shared search budget.
  if (budget.remaining === 0 || budget.pairs === 0) return;
  const policy=captureAllowedArea(world,pawn),allows=(cell:Cell)=>!policy||allowedAreaAllows(world,pawn,cell,policy);
  // Schema 301 family: RimWorld's JobGiver_Work order. Each candidate belongs
  // to the work giver RimWorld would use; givers are ordered by the pawn's
  // priority, the work type's natural priority, priorityInType and definition
  // order, and a giver's targets by straight-line distance. Older schemas keep
  // their historical ranks.
  const rim=rimWorkGiverOrder301(Number(world.schemaVersion));
  if(review&&!rim)return;
  const deliveryGiver=(destination:HaulDestination):RimWorkGiverId=>{
    switch(destination.type){
      case 'fuel':return 'Refuel';
      case 'turret':return 'RearmTurrets';
      case 'hopper':return 'CookFillHopper';
      case 'fermenting-barrel':return 'FillFermentingBarrel';
      case 'transport-pod410':return 'HaulGeneral';
      case 'stockpile':return destination.forHunting?'HunterHunt':'HaulGeneral';
      case 'job':{const job=world.jobs.find(j=>j.id===destination.jobId),frame=job?.construction==='frame';return destination.forConstruction?(frame?'ConstructDeliverResourcesToFrames':'ConstructDeliverResourcesToBlueprints'):(frame?'DeliverResourcesToFrames':'DeliverResourcesToBlueprints');}
      case 'aside':return destination.constructionId!==undefined?(destination.forConstruction?'ConstructDeliverResourcesToBlueprints':'DeliverResourcesToBlueprints'):destination.growingZoneId!==undefined||destination.sowCell?'GrowerSow':'HaulGeneral';
    }
  };
  const giverOf=(c:Candidate):RimWorkGiverId=>{
    if(c.merge656)return 'HaulMerge';
    if(c.firefighting)return 'FightFires';
    if(c.patientRest)return c.patientRest.work==='patient'?'PatientGoToBedTreatment':'PatientGoToBedRecuperate';
    if(c.tend||c.family==='tend')return c.target===pawn?'DoctorTendToSelf':c.rank<=-5?'DoctorTendEmergency':'DoctorTendToHumanlikes';
    if(c.feed||c.family==='feed')return world.pawns.find(p=>p.id===c.id)?.prisoner?'FeedPrisoner':'DoctorFeedHumanlikes';
    if(c.surgery||c.family==='surgery')return 'DoBillsMedicalHumanOperation';
    if(c.rescue||c.family==='rescue')return world.pawns.find(p=>p.id===c.id)?.prisoner?'TakePrisonerToBed':'DoctorRescue';
    if(c.prisonerRelease){const basic=workPriority(pawn,'basic'),warden=workPriority(pawn,'warden');return basic>0&&(warden===0||basic<=warden)?'BasicReleasePrisoner':'ReleasePrisoner';}
    if(c.ward)return c.ward.task.kind==='food'?'DeliverFoodToPrisoner':c.ward.task.kind==='execute'?'DoExecution':'ChatWithPrisoner';
    if(c.brewing)return 'TakeBeerOutOfFermentingBarrel';
    if(c.service439)return c.service439.giver;
    if(c.paint438)return c.paint438.giver;
    if(c.strip351)return 'Strip';
    if(c.eggBox374)return 'EmptyEggBox';
    if(c.unload658)return 'UnloadCarriers';
    if(c.animalRescue)return 'DoctorRescue';
    if(c.animalCare)return 'DoctorTendToAnimals';
    if(c.animalFeed)return 'DoctorFeedAnimals';
    if(c.animalLeading?.task.balanced657)return 'RebalanceAnimalsInPens';
    if(c.animalLeading){const led=world.wildlife?.animals.find(a=>a.id===c.animalLeading!.task.animalId);return led&&roaming648(led)?'TakeRoamingAnimalsToPen':'TakeToPen';}
    if(c.animalProduct)return c.animalProduct.task.kind==='milk'?'Milk':'Shear';
    if(c.animalHandling){const kind=c.animalHandling.task.kind;return kind==='slaughter'?'Slaughter':kind==='release'?'ReleaseToWild':kind==='tame'?'Tame':kind==='lead'||kind==='unrope643'?'TakeToPen':kind==='milk'?'Milk':kind==='shear'?'Shear':'Train';}
    if(c.hunting)return 'HunterHunt';
    if(c.research)return 'Research';
    if(c.deepWork)return world.structures.find(s=>s.id===c.id)?.kind==='deep-drill'?'Drill':'GroundPenetratingScan';
    if(c.cleaning)return c.cleaning.task.targets.length?'CleanFilth':'CleanClearSnow';
    if(c.cooking)return stationWorkGiver(c.cooking.station);
    if(c.destination)return deliveryGiver(c.destination);
    if(c.job){
      // A designated job's own blocking items or plants are cleared by its giver.
      if(c.clearance&&isConstruction(c.job))return asBuilder(pawn)?'ConstructDeliverResourcesToBlueprints':'DeliverResourcesToBlueprints';
      if(c.job.kind==='install')return asBuilder(pawn)?'ConstructDeliverResourcesToBlueprints':'DeliverResourcesToBlueprints';
      return jobWorkGiver(c.job);
    }
    return 'HaulGeneral';
  };
  // Distance to the thing the giver scans: the station for bills; for a
  // delivery the destination (blueprint, frame, refuelable, turret, hopper,
  // barrel), the resource then being the one closest to the pawn; for general
  // hauling the haulable thing, then its best storage (highest priority, then
  // closest to the thing). Otherwise the target.
  const scansDestination=(c:Candidate)=>!!c.via&&!!c.destination&&c.destination.type!=='stockpile'&&c.destination.type!=='aside';
  const workCell=(c:Candidate):Cell=>c.cooking?c.cooking.station:scansDestination(c)?c.via!:c.target;
  const deliveryTie=(a:Candidate,b:Candidate):number=>{
    if(!a.via||!b.via||!a.destination||!b.destination)return 0;
    if(a.destination.type==='stockpile'&&b.destination.type==='stockpile')return a.rank-b.rank||horizontalDistanceSquared(a.target,a.via)-horizontalDistanceSquared(b.target,b.via);
    if(scansDestination(a)&&scansDestination(b))return order(sourceKey(a),sourceKey(b))||horizontalDistanceSquared(pawn,a.target)-horizontalDistanceSquared(pawn,b.target);
    return 0;
  };
  // RimWorld's target search order (regions, then the whole map).
  const targetSearch=regionSearch(world,pawn,getBlocked,budget.regions);
  const searchKey=(cell:Cell,giver:RimWorkGiverId):number=>targetSearch.key(cell,giver);
  const giverMemo=new WeakMap<Candidate,RimWorkGiverId>(),keyMemo=new WeakMap<Candidate,number>(),sourceKeyMemo=new WeakMap<Candidate,number>();
  const giverFor=(c:Candidate)=>{let g=giverMemo.get(c);if(g===undefined){g=giverOf(c);giverMemo.set(c,g);}return g;};
  const regionKey=(c:Candidate)=>{let k=keyMemo.get(c);if(k===undefined){const g=giverFor(c);k=searchKey(RIM_WORK_GIVER_SEARCH[g].pathEnd==='interaction'&&!scansDestination(c)?c.target:workCell(c),g);keyMemo.set(c,k);}return k;};
  // A delivery's resource is searched the same way, from the pawn.
  const sourceKey=(c:Candidate)=>{let k=sourceKeyMemo.get(c);if(k===undefined){k=searchKey(c.target,'ConstructDeliverResourcesToBlueprints');sourceKeyMemo.set(c,k);}return k;};
  const order=compareSearchKeys;
  const cmp=(a:Candidate,b:Candidate):number=>rim
    ?compareRimWorkGivers(rimWorkGiver(giverFor(a)),a.priority,rimWorkGiver(giverFor(b)),b.priority)||order(regionKey(a),regionKey(b))||horizontalDistanceSquared(pawn,workCell(a))-horizontalDistanceSquared(pawn,workCell(b))||deliveryTie(a,b)||a.id-b.id
    :compareCandidate(a,b);
  const orderedClaims=captureOrderedWorkClaims378(world,pawn.id);
  // Each fact is computed only when a check or a family needs it: with the
  // giver order, most families are never reached.
  const animalRescuing=once(()=>animalRescueWanted(world,pawn));
  const releasingWild=once(()=>world.schemaVersion>=364&&releaseWildWanted364(world,pawn));
  const wildHandling=once(()=>wildHumanHandlingWanted470(world,pawn));
  const slaughtering=once(()=>slaughterWanted(world,pawn)),handling=once(()=>slaughtering()||releasingWild()||handlingWanted(world,pawn)||wildHandling()),leading=once(()=>leadingWanted(world,pawn)),rebalancing=once(()=>rebalanceWanted(world,pawn)),gathering=once(()=>productWanted(world,pawn)),vet=once(()=>animalCareWanted(world,pawn)),vetFeed=once(()=>animalFeedingWanted(world,pawn));
  const cleaning=once(()=>cleaningWanted(world,pawn)),burying=once(()=>workPriority(pawn,'haul')>0&&world.structures.some(s=>isBurialContainer256(s.kind,world.schemaVersion)&&s.grave?.corpseId===undefined)&&world.pawns.some(p=>p.state==='dead'&&!burialReason(world,pawn,p)));
  const fightingFire=once(()=>firefightingTargets(world,pawn).length>0);
  let looseWort:boolean|undefined;
  const brewing=once(()=>world.schemaVersion>=265&&workPriority(pawn,'haul')>0&&structuresOfKind(world,'fermenting-barrel').some(s=>s.fermentation&&(s.fermentation.wort>0&&s.fermentation.progress>=1||barrelFreeCapacity265(world,s.id,pawn.id)>0&&(looseWort??=world.piles.some(p=>p.item==='wort'&&p.owner.type==='ground')))));
  const deepWorking=once(()=>deepWorkWanted(world,pawn));
  // Schema 351: WorkGiver_Strip.ShouldSkip when no Strip designation exists.
  const servicing=serviceWanted439(world)&&(workPriority(pawn,'basic')>0||workPriority(pawn,'build')>0);
  const painting=paintWanted438(world)&&workPriority(pawn,'art')>0;
  const stripping=once(()=>stripWanted351(world)&&workPriority(pawn,'haul')>0);
  // Schema 374: WorkGiver_EmptyEggBox has a box whose eggs can be emptied.
  const emptyingEggBox=once(()=>eggBoxEmptyWanted374(world,pawn));
  // Schema 658: WorkGiver_UnloadCarriers, only while a group of this map unloads.
  const unloadingCarrier=once(()=>workPriority(pawn,'haul')>0&&unloadingCarriers658(world));
  const researching=once(()=>researchWanted(world,pawn)),hunting=once(()=>huntingWanted(world,pawn)),warding=once(()=>wardenWanted(world,pawn));
  const releasePatients=once(()=>world.pawns.filter(p=>releaseReady(world,pawn,p)));
  const releasePriority=Math.min(...[workPriority(pawn,'basic'),workPriority(pawn,'warden')].filter(p=>p>0),5);
  const productionRank=once(()=>productionPriority(world,pawn,orderedClaims)),cooking=once(()=>productionRank()<5);
  const selfCare=once(()=>patientWork(pawn,world.schemaVersion)),tendable=once(()=>workPriority(pawn,'doctor')>0?world.pawns.filter(p=>p!==pawn&&lyingPatient(p)&&treatmentTarget(p)):[]);
  const operations=once(()=>workPriority(pawn,'doctor')>0?world.pawns.filter(p=>p!==pawn&&p.surgeryRequest&&lyingPatient(p)):[]);
  const selfTreatment=once(()=>pawn.selfTend&&workPriority(pawn,'doctor')>0&&treatmentTarget(pawn));
  const feedable=once(()=>world.pawns.filter(p=>p!==pawn&&workPriority(pawn,feedingWork(p))>0&&(p.prisoner?p.hunger<FEED_HUNGER:p.hunger<=FEED_HUNGER)&&needsAssistedFeeding(p,world.schemaVersion)));
  const patients=once(()=>world.pawns.filter(p=>workPriority(pawn,p.prisoner?'warden':'doctor')>0&&(wantsRescue(p)||!!p.prisoner&&escortWanted633(world,pawn,p))));
  let canReload:boolean|undefined;
  const fires=once(()=>filteredStructures(world,'fuel-and-turrets',s=>isGunTurret406(s.kind)||isFueledBuilding(s.kind)).filter(s=>!orderedClaims.structures?.has(s.id)&&allows(s)&&(isGunTurret406(s.kind)?(canReload??=!turretReloadPawnReason(pawn))&&wantsTurretReload(world,s):wantsFuel(world,s))));
  const hoppers=once(()=>workPriority(pawn,'haul')>0?structuresOfKind(world,'hopper').filter(s=>!orderedClaims.structures?.has(s.id)&&allows(s)&&hopperFillWanted(world,s.id)):[]);
  if (!world.jobs.length && !brewing() && !stripping() && !painting && !servicing && !emptyingEggBox() && !unloadingCarrier() && !deepWorking() && !handling() && !leading() && !rebalancing() && !gathering() && !vet() && !vetFeed() && !animalRescuing() && !cleaning() && !burying() && !fightingFire() && !warding() && !releasePatients().length && !selfCare() && !selfTreatment() && !tendable().length && !operations().length && !feedable().length && !patients().length && !researching() && !hunting() && !cooking() && !fires().length && !hoppers().length && (!storageCells(world).length || !world.piles.length && !world.packed.length || workPriority(pawn,'haul') === 0)) { pawn.planCooldown = PLAN_INTERVAL; return; }
  if (!world.jobs.length && !brewing() && !stripping() && !painting && !servicing && !emptyingEggBox() && !unloadingCarrier() && !deepWorking() && !handling() && !leading() && !rebalancing() && !gathering() && !vet() && !vetFeed() && !animalRescuing() && !cleaning() && !burying() && !fightingFire() && !warding() && !releasePatients().length && !selfCare() && !selfTreatment() && !tendable().length && !operations().length && !feedable().length && !patients().length && !researching() && !hunting() && !cooking() && !fires().length && !hoppers().length && !mayImproveFurnitureStorage(world) && !mayImproveStorage(world) && !(rim&&workPriority(pawn,'haul')>0&&mayMergeStorage656(world))) {pawn.planCooldown=PLAN_INTERVAL;return;}
  const blocked = getBlocked();
  const clearingCells=new Set<number>();
  for(const job of world.jobs){
    if(job.harvestQueue429)addHarvestJobQueueCells429(world,job,clearingCells);
    if(!job.clearance){
      if(world.schemaVersion<235||job.flowerPotId!==undefined||!(['cut','chop','harvest'].includes(job.kind)||job.tree?.kind==='extract'))continue;
      if(job.status!=='active'||job.reservedBy===null||!world.pawns.some(p=>p.id===job.reservedBy&&p.jobId===job.id))continue;
    }
    // Single-cell jobs already carry the exact source coordinate. Only a
    // multi-cell clearance needs to resolve its persisted Resource ID.
    const source=world.schemaVersion>=235&&job.clearance&&footprintCells(job).length>1
      ?world.resources.find(r=>r.id===job.clearance!.resourceId)??job:job;
    clearingCells.add(cellIndex(world,source.x,source.z));
  }
  // Rankings do not depend on flood order. Try the top ready job directly;
  // a failed targeted search has explored the full component and is reusable.
  // Logistics with a higher priority still uses the ordinary complete planner.
  const ready = world.jobs.filter(job => constructionJobAllowed379(job)&&!orderedJobClaimed378(orderedClaims,job)&&(job.kind!=='mine'||!explorationEnabled256(world)||world.tiles[cellIndex(world,job.x,job.z)]?.terrain==='rock')&&(job.kind!=='smooth-floor'||!smoothFloorReason281(world,job,job.id,budget.structureGeometry?.()))&&(job.kind!=='smooth-wall'||!smoothWallReason367(world,job,job.id))&&allows(ancientRepairTarget256(world,job))&&(!job.tree||!treeJobReason(world,job,pawn))&&!isConstruction(job) && job.reservedBy === null && !clearingCells.has(cellIndex(world,job.x,job.z)) && workPriority(pawn,workType(job)) > 0
    &&(job.kind!=='fix-breakdown'||fixBreakdownWanted(world,job)&&deliveredMaterial(world,job,'component')===1)
    && sowingJobAllowed(world,pawn,job) && !growingWorkBurning581(world,job) && (job.kind!=='sow'||!packedAt(world,job)) && job.escrow.wood >= JOB_WOOD_COST[job.kind] && (isSchema299OrLater(Number(world.schemaVersion)) || pawn.hunger > 20 || job.kind === 'harvest') && (job.kind!=='deconstruct'||deconstructionAvailable(world,job,pawn.id)) && (!job.furniture||furnitureReady(world,job,pawn)&&allows(furnitureWorkTarget(world,job))))
    .map(job => ({ job, target: treeWorkTarget(world,job)??ancientRepairTarget256(world,job), id: job.id, priority: workPriority(pawn,workType(job)), rank: job.kind==='fix-breakdown'?-3:job.kind==='flick'?-2.5:job.kind==='uninstall' ? -2 : job.kind==='deconstruct' ? job.wallDoor296?.plan?2:3 : workType(job) === 'gather' ? 0 : 1, distance: Math.abs(job.x-pawn.x)+Math.abs(job.z-pawn.z) }))
    .sort(cmp);
  let reachable: Reachability | null = null;
  try{
  const first = ready[0];
  if (first && (!painting||first.priority<workPriority(pawn,'art')) && (!servicing||first.priority<Math.min(...[workPriority(pawn,'basic'),workPriority(pawn,'build')].filter(n=>n>0))) && (!brewing()||first.priority<workPriority(pawn,'haul')) && (!stripping()||first.priority<workPriority(pawn,'haul')) && (!emptyingEggBox()||first.priority<workPriority(pawn,'haul')) && (!unloadingCarrier()||first.priority<workPriority(pawn,'haul')) && !deepWorking() && (!handling()||first.priority<workPriority(pawn,'handle')) && (!leading() && !rebalancing()||first.priority<workPriority(pawn,'handle')) && (!gathering()||first.priority<workPriority(pawn,'handle')) && (!vet()||first.priority<workPriority(pawn,'doctor')) && (!vetFeed()||first.priority<workPriority(pawn,'doctor')) && (!animalRescuing()||first.priority<workPriority(pawn,'doctor')) && (!cleaning()||first.priority<workPriority(pawn,'clean')) && (!burying()||first.priority<workPriority(pawn,'haul')) && (!fightingFire()||first.priority<workPriority(pawn,'firefight')) && (!warding()||first.priority<workPriority(pawn,'warden')) && (!releasePatients().length||first.priority<releasePriority) && (!hunting()||first.priority<workPriority(pawn,'hunt')) && (!researching()||first.priority<=workPriority(pawn,'research')) && !selfCare() && !selfTreatment() && !tendable().length && !operations().length && !feedable().length && (!patients().length||patients().every(p=>workPriority(pawn,p.prisoner?'warden':'doctor')>first.priority)) && (!cooking() || productionRank()>first.priority) && (workPriority(pawn,'haul') === 0 || first.priority <= workPriority(pawn,'haul'))
    && (first.priority<constructionHaulPriority(pawn)||!world.jobs.some(isConstruction))) {
    const source = first.job.kind === 'sow' ? world.piles.find(p => p.owner.type === 'ground' && sameCell(p.owner, first.job)) : undefined;
    if (!source || reservedSource(world, source.id) === 0) {
      const goals=interactionGoals(world,[treeWorkTarget(world,first.job)??ancientRepairTarget256(world,first.job)],first.job.kind==='smooth-floor'||first.job.kind==='smooth-wall'?first.job.kind:undefined,budget.structureGeometry?.());
      if (!source&&first.job.kind!=='smooth-floor') for (const cell of [treeWorkTarget(world,first.job)??ancientRepairTarget256(world,first.job)]) goals.delete(cellIndex(world,cell.x,cell.z));
      reachable=search(world,pawn,blocked,occupied,budget,goals);
      if (!reachable) return;
      const path=routeToJob(world,treeWorkTarget(world,first.job)??ancientRepairTarget256(world,first.job),reachable,!!source,budget.structureGeometry?.());
      if (path) {
        const quantity=source?Math.min(carryStackLimit379(world,pawn,source.item),source.quantity):0;
        const destination=source?findAsideDestination(world,first.job,source,quantity,blocked,budget,pawn):null;
        if (!source || destination) {
          if (source && destination) pawn.haul={sourcePileId:source.id,quantity,phase:'pickup',destination,carryPileId:null};
          else {first.job.reservedBy=pawn.id;first.job.status='active';pawn.jobId=first.job.id;startWallDoorWork296(first.job);}
          const retargeted=!source&&startHarvestBatch429(world,pawn,first.job);
          pawn.path=retargeted?[]:path;pawn.state=retargeted||path.length?'moving':'working';pawn.planCooldown=PLAN_INTERVAL;return;
        }
        reachable=null; // Partial result cannot rank the remaining jobs.
      }
    }
  }
  // No terrain, door, pile or structure mutation occurs during this planner's
  // candidate scan before the reachability object is first consulted.
  reachable ??= searchCandidates(world, pawn, blocked, occupied, budget, true,true); if (!reachable) return;
  pawn.planCooldown = PLAN_INTERVAL;
  // Giver ordering often finds work before logistics. These facts belong to
  // this read-only candidate scan and are built only if a reached family uses
  // them; the next planner call always reads current piles and reservations.
  const pileAmounts=once(()=>{
    const delivered=new Map<string,number>(),ground=new Map<number,number>(),pileById=new Map<number,MaterialPile>();
    for(const pile of world.piles){
      pileById.set(pile.id,pile);
      if(pile.owner.type==='job'){const key=`${pile.owner.jobId}:${pile.item}`;delivered.set(key,(delivered.get(key)??0)+pile.quantity);}
      if(pile.owner.type==='ground'){const key=cellIndex(world,pile.owner.x,pile.owner.z);ground.set(key,(ground.get(key)??0)+pile.quantity);}
    }
    return {delivered,ground,pileById};
  });
  const sourceReservations=once(()=>reservedSourcesByPile(world));
  const haulingFacts=once(()=>{
    const storage=storageCells(world),placementFacts=world.structures.some(s=>s.shelf)?createGroundCapacityReader(world):undefined;
    const {pileById}=pileAmounts();
    const jobReserved=new Map<string,number>(),zoneReserved=new Map<number,number>(),outbound=new Map<number,number>();
    for (const task of haulReservations(world)) {
      if(task.constructionBatch379){
        for(const row of task.constructionBatch379.sources){const source=pileById.get(row.pileId);if(source?.owner.type==='ground'){const key=cellIndex(world,source.owner.x,source.owner.z);outbound.set(key,(outbound.get(key)??0)+row.quantity);}}
        for(const row of task.constructionBatch379.destinations){const key=`${row.jobId}:${task.constructionBatch379.item}`;jobReserved.set(key,(jobReserved.get(key)??0)+row.quantity);}
        continue;
      }
      if (task.phase === 'pickup') {
        const source = pileById.get(task.sourcePileId);
        if (source?.owner.type === 'ground') { const key = cellIndex(world, source.owner.x, source.owner.z); outbound.set(key, (outbound.get(key) ?? 0) + (task.haulOpportunity379?.quantity??task.quantity)); }
      }
      if (task.destination.type === 'aside' || task.destination.type === 'fuel'||task.destination.type==='turret'||task.destination.type==='hopper'||task.destination.type==='fermenting-barrel') continue;
      if(task.destination.type==='job') {
        const pile=pileById.get(task.phase==='pickup'?task.sourcePileId:task.carryPileId!);
        if(pile){const key=`${task.destination.jobId}:${pile.item}`;jobReserved.set(key,(jobReserved.get(key)??0)+task.quantity);}
      } else if(task.destination.type==='stockpile')zoneReserved.set(task.destination.stockpileId,(zoneReserved.get(task.destination.stockpileId)??0)+task.quantity);
    }
    return {storage,placementFacts,jobReserved,zoneReserved,outbound};
  });
  let best: Candidate | null = null;
  // RimWorld's first-giver rule: a family whose best possible giver (at the
  // pawn's priority for it) comes after the best candidate's giver is never
  // reached, so it is not evaluated at all. Equal givers still compare by
  // distance. Historical schemas evaluate every family.
  const reachableBy=(id:RimWorkGiverId,priority=workPriority(pawn,rimWorkGiver(id).work)):boolean=>!rim||priority>0&&(!best||compareRimWorkGivers(rimWorkGiver(id),priority,rimWorkGiver(giverFor(best)),best.priority)<=0);
  let constructionObstacles:ReturnType<typeof constructionObstructions>|undefined;
  const obstaclesOf=()=>constructionObstacles??=constructionObstructions(world);
  // Candidate families, each with the work givers its candidates can belong
  // to (and the work type of the priority, when it is not the giver's own).
  const candidateReach=reachable;
  const runFamily=(id:number):void=>{switch(id){
   case 31:{
    if(servicing)for(const giver of ['Open','EjectFuel','FillIn'] as const)if(reachableBy(giver)){const proposal=serviceProposal439(world,pawn,candidateReach!,allows,giver);if(proposal){const candidate:Candidate={service439:proposal,priority:workPriority(pawn,giver==='FillIn'?'build':'basic'),rank:0,distance:proposal.path.length,id:proposal.task.targetId,target:proposal.cell};if(!best||cmp(candidate,best)<0)best=candidate;}}
    return;
   }
   case 30:{
    if(painting)for(const giver of ['RemovePaintBuilding','RemovePaintFloor','PaintBuilding','PaintFloor'] as const)if(reachableBy(giver)){const proposal=paintProposal438(world,pawn,candidateReach!,allows,giver);if(proposal){const candidate:Candidate={paint438:proposal,priority:workPriority(pawn,'art'),rank:0,distance:proposal.path.length,id:proposal.task.targets[0]!.id,target:proposal.cell};if(!best||cmp(candidate,best)<0)best=candidate;}}
    return;
   }
   case 0:{
  if(brewing()&&reachableBy('TakeBeerOutOfFermentingBarrel')){
    for(const candidate of fermentationHaulCandidates265(world,pawn,candidateReach))if(!best||cmp(candidate,best)<0)best=candidate;
    const proposal=barrelExtractionProposal265(world,pawn,candidateReach);
    if(proposal){const candidate:Candidate={brewing:proposal,priority:workPriority(pawn,'haul'),rank:-2,distance:proposal.path.length,id:proposal.task.barrelId,target:proposal.task.spot};if(!best||cmp(candidate,best)<0)best=candidate;}
  }

    return;
   }
   case 1:{
  if(stripping()&&reachableBy('Strip')){const proposal=stripProposal351(world,pawn,candidateReach!,allows);if(proposal){const candidate:Candidate={strip351:proposal,priority:workPriority(pawn,'haul'),rank:-2.1,distance:proposal.path.length,id:proposal.targetId,target:proposal.cell};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   case 33:{
  if(unloadingCarrier()&&reachableBy('UnloadCarriers')){const proposal=unloadCarrierProposal658(world,pawn,candidateReach!,allows,cell=>canReach(world,cell,candidateReach!,true));if(proposal){const candidate:Candidate={unload658:proposal,priority:workPriority(pawn,'haul'),rank:-2.1,distance:proposal.path.length,id:proposal.holderId,target:proposal.cell};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   case 2:{
  if(emptyingEggBox()&&reachableBy('EmptyEggBox')){const proposal=eggBoxEmptyProposal374(world,pawn,candidateReach!,allows,cell=>canReach(world,cell,candidateReach!,true));if(proposal){const candidate:Candidate={eggBox374:proposal,priority:workPriority(pawn,'haul'),rank:-2.05,distance:proposal.path.length,id:proposal.boxId,target:proposal.cell};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   case 3:{
  if(releasePatients().length&&(reachableBy('BasicReleasePrisoner')||reachableBy('ReleasePrisoner')))for(const patient of releasePatients()){
    const proposal=releaseProposal(world,pawn,patient,candidateReach);if(!proposal)continue;
    const candidate:Candidate={prisonerRelease:proposal,priority:releasePriority,rank:-2,distance:Math.abs(pawn.x-patient.x)+Math.abs(pawn.z-patient.z),id:patient.id,target:patient};
    if(!best||cmp(candidate,best)<0)best=candidate;
  }

    return;
   }
   case 4:{
  if(warding()&&reachableBy('DeliverFoodToPrisoner')){const proposal=wardenProposal(world,pawn,candidateReach,rim?targetSearch:undefined);if(proposal){const candidate:Candidate={ward:proposal,priority:workPriority(pawn,'warden'),rank:-2,distance:Math.abs(pawn.x-proposal.task.spot.x)+Math.abs(pawn.z-proposal.task.spot.z),id:proposal.task.patientId,target:proposal.task.spot};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   // Schema 364: WorkGiver_Warden_DoExecution (Warden, priority 110).
   case 5:{
  if(warding()&&reachableBy('DoExecution')){const proposal=executionProposal364(world,pawn,candidateReach,rim?targetSearch:undefined);if(proposal){const candidate:Candidate={ward:proposal,priority:workPriority(pawn,'warden'),rank:-2.5,distance:Math.abs(pawn.x-proposal.task.spot.x)+Math.abs(pawn.z-proposal.task.spot.z),id:proposal.task.patientId,target:proposal.task.spot};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   case 6:{
  if(fightingFire()){const proposal=firefightingProposal(world,pawn,candidateReach);if(proposal){const candidate:Candidate={firefighting:proposal,priority:workPriority(pawn,'firefight'),rank:-7,distance:Math.abs(pawn.x-proposal.target.x)+Math.abs(pawn.z-proposal.target.z),id:proposal.fireId,target:proposal.target};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   case 7:{
  if(selfCare()){const proposal=patientProposal(world,pawn,candidateReach);if(proposal){const candidate:Candidate={patientRest:proposal,priority:workPriority(pawn,proposal.work),rank:proposal.work==='patient'?-6:-2,distance:0,id:pawn.id,target:pawn};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   case 8:{
  if(selfTreatment()){
    const candidate:Candidate={priority:workPriority(pawn,'doctor'),rank:-3.75,distance:0,id:pawn.id,target:pawn,family:'tend'};
    if(!best||cmp(candidate,best)<0){const proposal=tendingProposal(world,pawn,pawn,candidateReach);if(proposal)best={...candidate,tend:proposal};}
  }

    return;
   }
   case 9:{
  for(const patient of tendable()){
    const candidate:Candidate={priority:workPriority(pawn,'doctor'),rank:urgentTreatment(patient)?-5:-4,distance:Math.abs(patient.x-pawn.x)+Math.abs(patient.z-pawn.z),id:patient.id,target:patient,family:'tend'};
    if(best&&cmp(candidate,best)>=0)continue;
    const proposal=tendingProposal(world,pawn,patient,candidateReach);if(proposal)best={...candidate,tend:proposal};
  }

    return;
   }
   case 10:{
  for(const patient of feedable()){
    const candidate:Candidate={priority:workPriority(pawn,feedingWork(patient)),rank:-3.5,distance:Math.abs(patient.x-pawn.x)+Math.abs(patient.z-pawn.z),id:patient.id,target:patient,family:'feed'};
    if(best&&cmp(candidate,best)>=0)continue;
    const proposal=feedingProposal(world,pawn,patient,candidateReach);if(proposal)best={...candidate,feed:proposal};
  }

    return;
   }
   case 11:{
  for(const patient of operations()){
    const candidate:Candidate={priority:workPriority(pawn,'doctor'),rank:-3.25,distance:Math.abs(patient.x-pawn.x)+Math.abs(patient.z-pawn.z),id:patient.id,target:patient,family:'surgery'};
    if(best&&cmp(candidate,best)>=0)continue;
    const proposal=surgeryProposal(world,pawn,patient,candidateReach);if(proposal)best={...candidate,surgery:proposal};
  }

    return;
   }
   case 12:{
  for(const patient of patients()) {
    const candidate:Candidate={priority:workPriority(pawn,patient.prisoner?'warden':'doctor'),rank:patient.prisoner?-4:-3,distance:Math.abs(patient.x-pawn.x)+Math.abs(patient.z-pawn.z),id:patient.id,target:patient,family:'rescue'};
    if(best&&cmp(candidate,best)>=0)continue;
    const proposal=patient.prisoner&&patient.state!=='downed'?escortProposal633(world,pawn,patient,candidateReach):rescueProposal(world,pawn,patient,candidateReach);
    if(!proposal)continue;
    best={...candidate,rescue:proposal};
  }

    return;
   }
   case 13:{
  for (const job of world.jobs) {
    if(!constructionJobAllowed379(job)||orderedJobClaimed378(orderedClaims,job)||!allows(ancientRepairTarget256(world,job))||isConstruction(job)||job.tree&&treeJobReason(world,job,pawn))continue;
    if(job.kind==='mine'&&explorationEnabled256(world)&&world.tiles[cellIndex(world,job.x,job.z)]?.terrain!=='rock')continue;
    if(job.kind==='smooth-floor'&&smoothFloorReason281(world,job,job.id,budget.structureGeometry?.()))continue;
    if(job.kind==='smooth-wall'&&smoothWallReason367(world,job,job.id))continue;
    const work = workType(job);
    const {delivered,ground}=pileAmounts();
    if (job.reservedBy !== null || clearingCells.has(cellIndex(world,job.x,job.z)) || workPriority(pawn,work) === 0 || (delivered.get(`${job.id}:wood`) ?? 0) < JOB_WOOD_COST[job.kind] || (!isSchema299OrLater(Number(world.schemaVersion)) && pawn.hunger <= 20 && job.kind !== 'harvest')) continue;
    if(job.kind==='fix-breakdown'&&(!fixBreakdownWanted(world,job)||(delivered.get(`${job.id}:component`)??0)!==1))continue;
    if(job.kind==='sow'&&packedAt(world,job))continue;
    if(growingWorkBurning581(world,job))continue;
    if(job.furniture&&(!furnitureReady(world,job,pawn)||!allows(furnitureWorkTarget(world,job))))continue;
    if(job.kind==='deconstruct'&&!deconstructionAvailable(world,job,pawn.id))continue;
    const candidate: Candidate = { priority: workPriority(pawn,work), rank: job.kind==='fix-breakdown'?-3:job.kind==='flick'?-2.5:job.kind==='uninstall' ? -2 : job.kind==='deconstruct' ? job.wallDoor296?.plan?2:3 : work === 'gather' ? 0 : 1, distance: Math.abs(job.x - pawn.x) + Math.abs(job.z - pawn.z), id: job.id, job, target: treeWorkTarget(world,job)??ancientRepairTarget256(world,job) };
    if (job.kind === 'sow' && ground.has(cellIndex(world, job.x, job.z))) {
      if (best && cmp(candidate, best) >= 0) continue;
      const source = world.piles.find(p => p.owner.type === 'ground' && sameCell(p.owner, job));
      // Clear one stack at a time. Do not compete with another eater or hauler
      // for an obstruction already being removed.
      if (!source || sourceReservations().has(source.id) || !canReach(world, job, candidateReach, true)) continue;
      const quantity = Math.min(carryStackLimit379(world,pawn,source.item), source.quantity);
      const destination = findAsideDestination(world, job, source, quantity, blocked, budget,pawn);
      if (destination) best = { ...candidate, job: undefined, sourceId: source.id, quantity, destination };
      continue;
    }
    if (sowingJobAllowed(world,pawn,job) && (!best || cmp(candidate,best)<0) && canReach(world,ancientRepairTarget256(world,job),candidateReach,false,budget.structureGeometry?.())) best=candidate;
  }

    return;
   }
   case 14:{
  if(reachableBy('HaulGeneral')||reachableBy('HaulGeneral',workPriority(pawn,'build')))for(const candidate of furnitureStorageCandidates(world,pawn,blocked,candidateReach,budget,orderedClaims))if(!best||cmp(candidate,best)<0)best=candidate;

    return;
   }
   case 15:{
  const constructionReachable=reachableBy('ConstructFinishFrames')||reachableBy('DeliverResourcesToBlueprints',workPriority(pawn,'haul'));
  if(constructionReachable)for(const candidate of constructionCandidates(world,pawn,blocked,candidateReach,budget,obstaclesOf(),world.jobs,orderedClaims))if(!best||cmp(candidate,best)<0)best=candidate;

    return;
   }
   case 16:{
  if(cooking() && (!best || productionRank()<=best.priority)) {
    const proposal=planCooking(world,pawn,candidateReach,budget,undefined,rim?targetSearch:undefined,orderedClaims);
    if(proposal){const candidate:Candidate={cooking:proposal,priority:proposal.priority,rank:-1,distance:Math.abs(pawn.x-proposal.station.x)+Math.abs(pawn.z-proposal.station.z),id:proposal.station.id,target:proposal.target};
      if(rim?!best||cmp(candidate,best)<0:!best||proposal.priority<best.priority||proposal.priority===best.priority&&best.rank>=-1)best=candidate;}
  }

    return;
   }
   case 17:{
  if (Number.isFinite(constructionHaulPriority(pawn)) && (isSchema299OrLater(Number(world.schemaVersion)) || pawn.hunger > 20) && (!best || best.priority >= constructionHaulPriority(pawn))
    && (reachableBy('RearmTurrets')||asBuilder(pawn)&&reachableBy('ConstructDeliverResourcesToFrames'))) {
    const {delivered,ground}=pileAmounts(),sourceReserved=sourceReservations();
    const {storage,placementFacts,jobReserved,zoneReserved,outbound}=haulingFacts();
    const zonesByCell = new Map(storage.map(zone => [cellIndex(world, zone.x, zone.z), zone]));
    const hoppersByCell=new Map([...structuresOfKind(world,'hopper')].map(s=>[cellIndex(world,s.x,s.z),s]));
    const isPrisonFood=prisonFoodChecker(world);
    const sources = world.piles.filter(pile => automaticallyHaulable(pile) && !isPrisonFood(pile) && pile.owner.type === 'ground' && allows(pile.owner) && pile.quantity > (sourceReserved.get(pile.id) ?? 0));
    const destinations: { destination: HaulDestination; target: Cell & { kind?: JobKind|import('./types.ts').StructureKind }; priority: number; workPriority:number; wood: number; food: number; neurotrainer?:number; artifact?:number; 'ai-core'?:number; shell?:number; book?:number; beer?:number; wort?:number; plant?:number; chemfuel?:number; silver?:number; 'mech-corpse'?:number; corpse?:number; unfinished?:number; textile?:number; chunk?:number; steel?:number; gold?:number; uranium?:number; plasteel?:number; component?:number; 'advanced-component'?:number; weapon?:number; apparel?:number; neutroamine?:number; dye?:number; drug?:number; medicine?:number; blocks?:number; jade?:number; prosthesis?:number; items?:ReadonlyMap<ItemId,number>; candidateReach?: boolean }[] = [];
    // The World is unchanged during this scan: one occupancy index serves every job.
    let occupancy:ConstructionOccupancy|undefined;
    for (const job of world.jobs) {
      if(!constructionJobAllowed379(job)||orderedJobClaimed378(orderedClaims,job)||!allows(job))continue;
      const items=new Map<ItemId,number>();
      for(const cost of constructionRecipe(job).ingredients){const key=`${job.id}:${cost.item}`,capacity=cost.quantity-(delivered.get(key)??0)-(jobReserved.get(key)??0);if(capacity>0)items.set(cost.item,capacity);}
      if (items.size && (job.kind==='fix-breakdown'?fixBreakdownWanted(world,job):constructionSiteFree(world,job,pawn.id,obstaclesOf().get(job.id),occupancy??=new ConstructionOccupancy(world)))) destinations.push({ destination: { type: 'job', jobId: job.id, forConstruction:asBuilder(pawn) }, target: job, priority: 5, workPriority:constructionHaulPriority(pawn), wood: 0, food: 0,items });
    }
    if(workPriority(pawn,'haul')>0)for (const fire of fires()) destinations.push(isGunTurret406(fire.kind)?{destination:{type:'turret',structureId:fire.id},target:fire,priority:5,workPriority:workPriority(pawn,'haul'),wood:0,food:0,...fire.kind==='uranium-slug-turret'?{items:new Map([['uranium' as const,turretReloadCapacity(world,fire.id)]])}:{steel:turretReloadCapacity(world,fire.id)}}:{destination:{type:'fuel',structureId:fire.id},target:fire,priority:5,workPriority:workPriority(pawn,'haul'),wood:0,food:0,items:new Map([[fuelItem(fire.kind),fuelCapacity(world,fire.id)]])});
    for(const hopper of hoppers())destinations.push({destination:{type:'hopper',structureId:hopper.id},target:hopper,priority:3,workPriority:workPriority(pawn,'haul'),wood:0,food:75});
    if(workPriority(pawn,'haul')>0)for (const zone of storage) {
      if(!allows(zone))continue;
      const capacity = zone.shelfId!==undefined?zone.capacity*3:zone.capacity - (ground.get(cellIndex(world, zone.x, zone.z)) ?? 0) - (zoneReserved.get(zone.id) ?? 0);
      // Stockpile pairs read exact storageCapacity below. Per-kind capacities
      // serve delivery sources only, which exclude these storage destinations.
      if (capacity > 0 && (isSchema298OrLater(world.schemaVersion)&&zone.filters['ai-core']===true || zone.filters.book || zone.filters.shell || zone.filters.beer || zone.filters.wort || zone.filters.plant || zone.filters.chemfuel || zone.filters.neutroamine || zone.filters.drug || zone.filters.dye || zone.filters['mech-corpse'] || zone.filters.silver || zone.filters.corpse || zone.filters.unfinished || zone.filters.textile || zone.filters.apparel || zone.filters.weapon || zone.filters.medicine || zone.filters.wood || zone.filters.food || zone.filters.chunk || zone.filters.component || zone.filters['advanced-component'] || zone.filters.steel || zone.filters.gold || zone.filters.uranium || zone.filters.jade || zone.filters.plasteel || zone.filters.blocks || zone.filters.neurotrainer)) destinations.push({ destination: { type: 'stockpile', stockpileId: zone.id }, target: zone, priority: zone.priority, workPriority:workPriority(pawn,'haul'), wood:0, food:0 });
    }
    const total = sources.length * destinations.length;
    const count = Math.min(total, budget.pairs);
    const start = total ? world.logisticsCursor % total : 0;
    const sourceReachable = new Map<number, boolean>();
    // Planning does not mutate piles/reservations until a candidate is committed.
    // A destination/item capacity is therefore stable for this one invocation.
    const storageCapacities = new Map<string,number>();
    // The same storage cell can be considered for several kinds or conditions.
    // Its footprints and terrain stay fixed for this synchronous decision.
    let storageOccupancy:WeakMap<Cell,boolean>|undefined;
    const storageGeometry:StorageGeometry={
      groundAllows:cell=>groundOccupancyAllowsIndexed(world,cell),
      storageAllows(cell){
        const reads=storageOccupancy??=new WeakMap();
        const held=reads.get(cell);if(held!==undefined)return held;
        const allowed=storageOccupancyAllowsIndexed(world,cell);reads.set(cell,allowed);return allowed;
      },
    };
    // Every test below that can `continue` is a pure read of state that this
    // loop never mutates, so they are evaluated cheapest-first and the
    // pile-only facts are computed once per pile instead of once per pair.
    // The visited pairs, their order, the winner, the cursor and the budget
    // are exactly those of the original pair-by-pair evaluation.
    interface PileFacts {ground:boolean;sourceAdmits:boolean;excess:number;currentPriority:number;available:number;outboundExcess:number}
    const pileFacts:(PileFacts|undefined)[]=new Array(sources.length);
    const factsFor=(pileIndex:number):PileFacts=>{
      let facts=pileFacts[pileIndex];if(facts)return facts;
      const pile=sources[pileIndex]!;
      if(pile.owner.type!=='ground'){facts={ground:false,sourceAdmits:false,excess:0,currentPriority:0,available:0,outboundExcess:0};pileFacts[pileIndex]=facts;return facts;}
      const sourceCell=cellIndex(world, pile.owner.x, pile.owner.z);
      const sourceZone = zonesByCell.get(sourceCell);
      const excess = sourceZone?.shelfId===undefined&&sourceZone ? Math.max(0, (ground.get(sourceCell) ?? 0) - sourceZone.capacity) : 0;
      const sourceAdmits=!!sourceZone&&storageCellAccepts(world,sourceZone,pile);
      const currentPriority = Math.max(sourceAdmits&&!excess?sourceZone!.priority:0,hoppersByCell.has(sourceCell)&&hopperAccepts(pile.item)?3:0);
      facts={ground:true,sourceAdmits,excess,currentPriority,available:pile.quantity - (sourceReserved.get(pile.id) ?? 0),outboundExcess:Math.max(0, excess - (outbound.get(sourceCell) ?? 0))};
      pileFacts[pileIndex]=facts;return facts;
    };
    // One source x destination pair: undefined when it cannot be a candidate,
    // false when it cannot beat `against`, otherwise the candidate.
    const pair=(pileIndex:number,destinationIndex:number,against:Candidate|null):Candidate|undefined|false=>{
      const pile = sources[pileIndex]!;
      if (pile.owner.type !== 'ground') return;
      const facts = factsFor(pileIndex);
      const destination = destinations[destinationIndex]!;
      if (destination.priority <= facts.currentPriority) return;
      if(destination.destination.type==='hopper'&&!hopperAccepts(pile.item))return;
      // A trap leaves items in place. Its replacement still requires a real
      // pickup and delivery, including salvage lying on the blueprint cell.
      if (sameCell(pile.owner, destination.target) && !(world.schemaVersion>=226 && destination.destination.type==='job' && ((destination.target as Job).kind==='spike-trap'||isIedTrapKind357((destination.target as Job).kind)))) return;
      let available = facts.available;
      if (facts.sourceAdmits && facts.excess > 0 && destination.destination.type === 'stockpile') available = Math.min(available, facts.outboundExcess);
      if (available <= 0) return;
      // Ranking is independent of capacity/access. A candidate that cannot beat
      // the winner cannot affect this decision; retain pair order/cursor/budget.
      const candidate:Candidate={priority:destination.workPriority,rank:2+(5-destination.priority)/10,
        distance:Math.abs(pawn.x-pile.owner.x)+Math.abs(pawn.z-pile.owner.z)+Math.abs(destination.target.x-pile.owner.x)+Math.abs(destination.target.z-pile.owner.z),id:pile.id,
        sourceId:pile.id,quantity:0,destination:destination.destination,target:pile.owner,...rim?{via:{x:destination.target.x,z:destination.target.z}}:{}};
      if(against&&cmp(candidate,against)>=0)return false;
      if(destination.destination.type==='stockpile') {
        const zone=zonesByCell.get(cellIndex(world,destination.target.x,destination.target.z))!;
        if(!storageCellAccepts(world,zone,pile))return;
      }
      let capacity=destination.items?.get(pile.item)??destination[pile.kind]??0;
      // Same-priority storage pairs cannot win; avoid their pure capacity scan.
      if(destination.destination.type==='stockpile') {
        const zone=zonesByCell.get(cellIndex(world,destination.target.x,destination.target.z))!;
        const key=`${destination.destination.stockpileId}:${storageConditional(zone)?storageConditionKey(pile,world.tick,zone.allowFresh===false||zone.allowRotten===false,world.schemaVersion,world.pawns):pile.item}`;
        let cached=storageCapacities.get(key);
        if(cached===undefined){cached=storageCapacity(world,zone,pile,undefined,storageGeometry,placementFacts);storageCapacities.set(key,cached);}
        capacity=cached;
      }
      if(destination.destination.type==='hopper')capacity=hopperCapacity(world,destination.destination.structureId,pile.item,pawn.id);
      if (capacity <= 0) return;
      let sourceAccess = sourceReachable.get(pile.id);
      if (sourceAccess === undefined) { sourceAccess = canReach(world, pile.owner, candidateReach, true); sourceReachable.set(pile.id, sourceAccess); }
      if(!sourceAccess)return;
      destination.candidateReach??=canReach(world,destination.target,candidateReach,destination.destination.type!=='job');
      if(!destination.candidateReach)return;
      candidate.quantity=Math.min(carryStackLimit379(world,pawn,pile.item),available,capacity);return candidate;
    };
    if(!rim){
      for (let offset = 0; offset < count; offset++) {
        const index = (start + offset) % total;
        const candidate=pair(Math.floor(index / destinations.length),index % destinations.length,best);
        if(candidate)best=candidate;
      }
      budget.pairs -= count;
      if (total) world.logisticsCursor = (start + count) % total;
    }else if(total){
      // RimWorld's order, without the rotating pair window. General hauling
      // scans the haulable things from the closest; the first one with a
      // better storage wins, with its best storage: the highest priority, then
      // the cell closest to the thing. A delivery giver scans its destinations
      // from the closest; the first one with a resource wins, with the
      // resource closest to the pawn. Every pair looked at counts against the
      // shared pair budget, which bounds the work of one tick.
      const near=(cell:Cell)=>horizontalDistanceSquared(pawn,cell);
      // Sources are ground piles: their owner is their cell.
      const at=(i:number)=>sources[i]!.owner as Cell;
      const sourceOrder=sources.map((_,i)=>i).sort((a,b)=>near(at(a))-near(at(b))||a-b);
      const storageIndexes:number[]=[],scannedIndexes:number[]=[];
      destinations.forEach((d,i)=>(d.destination.type==='stockpile'?storageIndexes:scannedIndexes).push(i));
      let visited=0;const spend=()=>++visited<=budget.pairs;
      // General hauling. Which storage cells accept a pile only depends on
      // its storage key: listed once per key, by priority level. A cell's room
      // and access are found on demand, once per key, and a level whose cells
      // all lack room or access is skipped from then on.
      interface StorageLevel {priority:number;cells:number[];open:number}
      const storageRows=once(()=>storageIndexes.map(index=>{
        const d=destinations[index]!;
        return zonesByCell.get(cellIndex(world,d.target.x,d.target.z))!;
      }));
      const storageFor=new Map<string,{levels:StorageLevel[];usable:Map<number,boolean>}>();
      const storageOf=(pileIndex:number)=>{
        const pile=sources[pileIndex]!,key=storageConditionKey(pile,world.tick,true,world.schemaVersion,world.pawns);
        let entry=storageFor.get(key);if(entry)return entry;
        const byPriority=new Map<number,StorageLevel>();
        // The destination indexes are already ascending. Append directly to
        // their exact level and order only the levels, once per condition.
        const rows=storageRows();
        for(let slot=0;slot<rows.length;slot++){
          if(!storageCellAccepts(world,rows[slot]!,pile))continue;
          const index=storageIndexes[slot]!,priority=destinations[index]!.priority;
          let level=byPriority.get(priority);
          if(!level){level={priority,cells:[],open:0};byPriority.set(priority,level);}
          level.cells.push(index);level.open++;
        }
        const levels=[...byPriority.values()].sort((a,b)=>b.priority-a.priority);
        entry={levels,usable:new Map()};storageFor.set(key,entry);return entry;
      };
      const usable=(pileIndex:number,destinationIndex:number,known:Map<number,boolean>):boolean=>{
        let ok=known.get(destinationIndex);if(ok!==undefined)return ok;
        const pile=sources[pileIndex]!,d=destinations[destinationIndex]!,zone=zonesByCell.get(cellIndex(world,d.target.x,d.target.z))!;
        const capacityKey=`${(d.destination as {stockpileId:number}).stockpileId}:${storageConditional(zone)?storageConditionKey(pile,world.tick,zone.allowFresh===false||zone.allowRotten===false,world.schemaVersion,world.pawns):pile.item}`;
        let capacity=storageCapacities.get(capacityKey);
        if(capacity===undefined){capacity=storageCapacity(world,zone,pile,undefined,storageGeometry,placementFacts);storageCapacities.set(capacityKey,capacity);}
        ok=capacity>0&&(d.candidateReach??=canReach(world,d.target,candidateReach,true));
        known.set(destinationIndex,ok);return ok;
      };
      let hauled:Candidate|null=null;
      // A pile already in storage of the highest priority has no better one.
      let topPriority=-Infinity;for(const i of storageIndexes)topPriority=Math.max(topPriority,destinations[i]!.priority);
      scan:for(const pileIndex of sourceOrder){
        const source=at(pileIndex);
        if(hauled&&near(source)>near(hauled.target))break;
        const facts=factsFor(pileIndex);if(facts.available<=0||facts.currentPriority>=topPriority)continue;
        const {levels,usable:known}=storageOf(pileIndex);
        // The highest priority above the pile's current one that has a valid
        // cell, and in it the cell closest to the pile.
        for(const level of levels){
          if(level.priority<=facts.currentPriority)break;
          if(!level.open)continue;
          // Cells from the closest to the pile (ties by index); usually the
          // first one is taken, so it is found by a scan rather than a sort.
          let found=false;const tried=new Set<number>();
          for(;;){
            let destinationIndex=-1,closest=Infinity;
            for(const i of level.cells){
              if(known.get(i)===false||tried.has(i))continue;
              const d=horizontalDistanceSquared(source,destinations[i]!.target);
              if(d<closest||d===closest&&i<destinationIndex){closest=d;destinationIndex=i;}
            }
            if(destinationIndex<0)break;
            if(!spend())break scan;
            if(!usable(pileIndex,destinationIndex,known)){level.open--;continue;}
            tried.add(destinationIndex);
            const candidate=pair(pileIndex,destinationIndex,hauled??best);
            if(candidate===false){found=true;break;}
            if(candidate){hauled=candidate;found=true;break;}
          }
          if(found)break;
        }
      }
      if(hauled&&(!best||cmp(hauled,best)<0))best=hauled;
      // Deliveries, by giver then distance of the destination; for each, the
      // piles of the items and kinds it takes, closest to the pawn first.
      // A storage-only scan has no delivery source lists to construct.
      if(scannedIndexes.length){
      const byItem=new Map<string,number[]>(),byKind=new Map<string,number[]>();
      for(const i of sourceOrder){const p=sources[i]!;let a=byItem.get(p.item);if(!a)byItem.set(p.item,a=[]);a.push(i);let b=byKind.get(p.kind);if(!b)byKind.set(p.kind,b=[]);b.push(i);}
      const rank=new Map<number,number>();sourceOrder.forEach((i,k)=>rank.set(i,k));
      const pileKeys=new Map<number,number>();
      const pileKey=(i:number)=>{let k=pileKeys.get(i);if(k===undefined){k=searchKey(at(i),'ConstructDeliverResourcesToBlueprints');pileKeys.set(i,k);}return k;};
      // Destinations taking the same source lists share the same ordering:
      // the giver used for these pile keys and the distance rank are fixed.
      // Retain the ordered list only for this unchanged candidate scan.
      const deliverySourceOrders=new Map<string,number[]>();
      const sourcesFor=(d:typeof destinations[number]):number[]=>{
        const lists:number[][]=[],signature:string[]=[];
        if(d.items)for(const item of d.items.keys()){const a=byItem.get(item);if(a){lists.push(a);signature.push(`item:${item}`);}}
        for(const [kind,list] of byKind)if(((d as unknown as Record<string,number|undefined>)[kind]??0)>0){lists.push(list);signature.push(`kind:${kind}`);}
        const key=signature.join('|'),known=deliverySourceOrders.get(key);if(known)return known;
        const ordered=lists.length===1?[...lists[0]!]:[...new Set(lists.flat())];
        ordered.sort((a,b)=>order(pileKey(a),pileKey(b))||rank.get(a)!-rank.get(b)!);
        deliverySourceOrders.set(key,ordered);return ordered;
      };
      const scanned=scannedIndexes.map(i=>{const d=destinations[i]!;const probe:Candidate={priority:d.workPriority,rank:0,distance:0,id:0,destination:d.destination,target:d.target,via:d.target};return {i,giver:rimWorkGiver(giverFor(probe)),priority:d.workPriority,key:regionKey(probe),near:near(d.target)};})
        .filter(d=>d.priority>0).sort((a,b)=>compareRimWorkGivers(a.giver,a.priority,b.giver,b.priority)||order(a.key,b.key)||a.near-b.near||a.i-b.i);
      let delivered:Candidate|null=null;
      deliver:for(const d of scanned){
        if(delivered){const winner=rimWorkGiver(giverFor(delivered));if((compareRimWorkGivers(d.giver,d.priority,winner,delivered.priority)||order(d.key,regionKey(delivered))||d.near-near(delivered.via!))>0)break;}
        else if(best&&compareRimWorkGivers(d.giver,d.priority,rimWorkGiver(giverFor(best)),best.priority)>0)break;
        for(const pileIndex of sourcesFor(destinations[d.i]!)){
          if(!spend())break deliver;
          const candidate=pair(pileIndex,d.i,delivered??best);
          if(candidate===false)break;
          if(candidate){delivered=candidate;break;}
        }
      }
      if(delivered&&(!best||cmp(delivered,best)<0))best=delivered;
      }
      budget.pairs-=Math.min(visited,budget.pairs);
    }
    // The last hauling giver, met only when nothing else is left to carry.
    if(rim&&workPriority(pawn,'haul')>0&&reachableBy('HaulMerge')){
      const merge=mergeProposal656(world,pawn,{piles:sources,zones:zonesByCell,
        pileReserved:pile=>(sourceReserved.get(pile.id)??0)>0,cellReserved:zone=>(zoneReserved.get(zone.id)??0)>0,
        reach:cell=>canReach(world,cell,candidateReach,true),
        capacity:(zone,pile)=>allows(zone)?storageCapacity(world,zone,pile,undefined,storageGeometry,placementFacts):0});
      if(merge){
        const {source,cell}=merge,owner=source.owner as Cell,quantity=Math.min(merge.quantity,carryStackLimit379(world,pawn,source.item));
        const candidate:Candidate={merge656:true,priority:workPriority(pawn,'haul'),rank:3,distance:Math.abs(pawn.x-owner.x)+Math.abs(pawn.z-owner.z),id:source.id,sourceId:source.id,quantity,
          destination:{type:'stockpile',stockpileId:cell.id},target:owner,via:{x:cell.x,z:cell.z}};
        if(quantity>0&&(!best||cmp(candidate,best)<0))best=candidate;
      }
    }
  }

    return;
   }
   case 18:{
  if(animalRescuing()&&reachableBy('DoctorRescue')){const proposal=animalRescueProposal(world,pawn,candidateReach!);if(proposal){const candidate:Candidate={animalRescue:proposal,priority:workPriority(pawn,'doctor'),rank:-3.95,distance:Math.abs(pawn.x-proposal.target.x)+Math.abs(pawn.z-proposal.target.z),id:proposal.task.animalId,target:proposal.target};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   case 19:{
  if(vet()&&reachableBy('DoctorTendToAnimals')){const proposal=animalCareProposal(world,pawn,candidateReach!);if(proposal){const candidate:Candidate={animalCare:proposal,priority:workPriority(pawn,'doctor'),rank:-3.9,distance:Math.abs(pawn.x-proposal.target.x)+Math.abs(pawn.z-proposal.target.z),id:proposal.task.animalId,target:proposal.target};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   case 20:{
  if(vetFeed()&&reachableBy('DoctorFeedAnimals')){const proposal=animalFeedingProposal(world,pawn,candidateReach!);if(proposal){const candidate:Candidate={animalFeed:proposal,priority:workPriority(pawn,'doctor'),rank:-3.8,distance:Math.abs(pawn.x-proposal.target.x)+Math.abs(pawn.z-proposal.target.z),id:proposal.task.animalId,target:proposal.target};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   case 21:{
  if(leading()&&reachableBy(roamingAnimalIds648(world).length?'TakeRoamingAnimalsToPen':'TakeToPen')){const proposal=leadingProposal(world,pawn,candidateReach!);if(proposal){const candidate:Candidate={animalLeading:proposal,priority:workPriority(pawn,'handle'),rank:-3.5,distance:Math.abs(pawn.x-proposal.target.x)+Math.abs(pawn.z-proposal.target.z),id:proposal.task.animalId,target:proposal.target};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   case 32:{
  if(rebalancing()&&reachableBy('RebalanceAnimalsInPens')){const proposal=rebalanceProposal(world,pawn,candidateReach!);if(proposal){const candidate:Candidate={animalLeading:proposal,priority:workPriority(pawn,'handle'),rank:-3.4,distance:Math.abs(pawn.x-proposal.target.x)+Math.abs(pawn.z-proposal.target.z),id:proposal.task.animalId,target:proposal.target};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   case 22:{
  if(gathering()&&reachableBy('Milk')){const proposal=productProposal(world,pawn,candidateReach!);if(proposal){const candidate:Candidate={animalProduct:proposal,priority:workPriority(pawn,'handle'),rank:proposal.task.kind==='milk'?-.9:-.85,distance:Math.abs(pawn.x-proposal.target.x)+Math.abs(pawn.z-proposal.target.z),id:proposal.task.animalId,target:proposal.target};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   case 23:{
  if(slaughtering()&&reachableBy('Slaughter')){const proposal=slaughterProposal(world,pawn,candidateReach!);if(proposal){const candidate:Candidate={animalHandling:proposal,priority:workPriority(pawn,'handle'),rank:-4,distance:Math.abs(pawn.x-proposal.target.x)+Math.abs(pawn.z-proposal.target.z),id:proposal.task.animalId,target:proposal.target};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   // Schema 364: WorkGiver_ReleaseAnimalsToWild (Handling, priority 100).
   case 24:{
  if(releasingWild()&&reachableBy('ReleaseToWild')){const proposal=releaseWildProposal364(world,pawn,candidateReach!);if(proposal){const candidate:Candidate={animalHandling:proposal,priority:workPriority(pawn,'handle'),rank:-4,distance:Math.abs(pawn.x-proposal.target.x)+Math.abs(pawn.z-proposal.target.z),id:proposal.task.animalId,target:proposal.target};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   case 25:{
  if(wildHandling()&&reachableBy('Tame')){const proposal=wildHumanTameProposal470(world,pawn,candidateReach!);if(proposal){const candidate:Candidate={wildHumanTame470:proposal,priority:workPriority(pawn,'handle'),rank:-.25,distance:Math.abs(pawn.x-proposal.target.x)+Math.abs(pawn.z-proposal.target.z),id:proposal.task.targetId,target:proposal.target};if(!best||cmp(candidate,best)<0)best=candidate;}}
  if(handling()&&reachableBy('Slaughter')){const proposal=handlingProposal(world,pawn,candidateReach!);if(proposal){const candidate:Candidate={animalHandling:proposal,priority:workPriority(pawn,'handle'),rank:-.25,distance:Math.abs(pawn.x-proposal.target.x)+Math.abs(pawn.z-proposal.target.z),id:proposal.task.animalId,target:proposal.target};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   case 26:{
  if(hunting()&&reachableBy('HunterHunt')&&(!best||workPriority(pawn,'hunt')<best.priority||workPriority(pawn,'hunt')===best.priority&&(rim||best.rank>=0))){const proposal=huntingProposal(world,pawn,candidateReach!);if(proposal){const candidate:Candidate={hunting:proposal,priority:workPriority(pawn,'hunt'),rank:-.5,distance:0,id:proposal.task.animalId,target:proposal.target};if(!rim||!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   case 27:{
  if(researching()&&reachableBy('Research')&&(!best||workPriority(pawn,'research')<best.priority||rim&&workPriority(pawn,'research')===best.priority)){const proposal=researchProposal(world,pawn,candidateReach!,rim&&budget.environment?station=>benchSpeedFactor(world,station,budget.environment!()):undefined);if(proposal){const candidate:Candidate={research:proposal,priority:workPriority(pawn,'research'),rank:9,distance:0,id:proposal.task.stationId,target:proposal.task.spot};if(!rim||!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
   case 28:{
  if(deepWorking()&&(reachableBy('Drill')||reachableBy('GroundPenetratingScan')))for(const station of world.structures){
    if(station.kind!=='deep-drill'&&station.kind!=='ground-scanner'&&station.kind!=='long-range-scanner')continue;
    const priority=workPriority(pawn,station.kind==='deep-drill'?'mine':'research'),rank=station.kind==='deep-drill'?1.2:10;
    if(priority<=0||best&&(priority>best.priority||!rim&&priority===best.priority&&rank>best.rank))continue;
    const proposal=deepWorkProposal(world,pawn,station,candidateReach!);if(!proposal)continue;
    const candidate:Candidate={deepWork:proposal,priority,rank,distance:Math.abs(pawn.x-proposal.task.spot.x)+Math.abs(pawn.z-proposal.task.spot.z),id:station.id,target:proposal.task.spot};
    if(!best||cmp(candidate,best)<0)best=candidate;
  }

    return;
   }
   // In the schema 301 family the cleaning() family is ranked like the others.
   case 29:{
  if(cleaning()&&reachableBy('CleanClearSnow')&&(!best||workPriority(pawn,'clean')<best.priority||rim&&workPriority(pawn,'clean')===best.priority)){const proposal=cleaningProposal(world,pawn,candidateReach!,rim?targetSearch:undefined);if(proposal){
    if(!rim){startCleaning(pawn,proposal);return;}
    const candidate:Candidate={cleaning:proposal,priority:workPriority(pawn,'clean'),rank:0,distance:0,id:proposal.id,target:proposal.target};if(!best||cmp(candidate,best)<0)best=candidate;}}

    return;
   }
  }};
  const familyEligible=(family:WorkFamily)=>(family.minimumSchema===undefined||world.schemaVersion>=family.minimumSchema)&&(!family.rimOnly||rim)
    &&(family.id!==30||painting)&&(family.id!==31||servicing);

  const bestSoFar=():Candidate|null=>best;
  if(!rim){for(const family of WORK_FAMILIES)if(familyEligible(family))runFamily(family.id);}
  else{
    // RimWorld's JobGiver_Work: givers in the pawn's order; a family runs only
    // while its best possible giver can still beat the best candidate found,
    // so the scan stops at the first givers that find a target.
    const ordered=terrainJournalReadOwner()?residentWorkFamilyOrder(pawn):orderWorkFamilies(WORK_FAMILIES.filter(familyEligible),type=>workPriority(pawn,type));
    for(const {family,bound} of ordered){
      if(!familyEligible(family))continue;
      const current=bestSoFar();
      if(current&&compareRimWorkGivers(bound.giver,bound.priority,rimWorkGiver(giverFor(current)),current.priority)>0)break;
      runFamily(family.id);
    }
  }
  // Assigned inside the family dispatcher above.
  best=bestSoFar();
  if(!rim){
  if(cleaning()&&reachableBy('CleanClearSnow')&&(!best||workPriority(pawn,'clean')<best.priority||rim&&workPriority(pawn,'clean')===best.priority)){const proposal=cleaningProposal(world,pawn,reachable!,rim?targetSearch:undefined);if(proposal){
    if(!rim){startCleaning(pawn,proposal);return;}
    const candidate:Candidate={cleaning:proposal,priority:workPriority(pawn,'clean'),rank:0,distance:0,id:proposal.id,target:proposal.target};if(!best||cmp(candidate,best)<0)best=candidate;}}
  }
  if(review){
    // Burial (HaulCorpses) is assigned by its own giver below: it replaces the
    // rest only when ranked ahead of what was found.
    const burialAhead=burying()&&(!best||compareRimWorkGivers(rimWorkGiver('HaulCorpses'),workPriority(pawn,'haul'),rimWorkGiver(giverOf(best)),best.priority)<0);
    if(!burialAhead&&(!best||best.patientRest?.bedId===review.bedId))return;
    if(!releaseWork(world,pawn))return;
  }
  if(burying()&&(rim?!best||compareRimWorkGivers(rimWorkGiver('HaulCorpses'),workPriority(pawn,'haul'),rimWorkGiver(giverOf(best)),best.priority)<0:!best||workPriority(pawn,'haul')<best.priority||workPriority(pawn,'haul')===best.priority&&best.rank>1)&&assignBurial(world,pawn,()=>reachable))return;
  if(best?.cleaning){startCleaning(pawn,best.cleaning);return;}
  if(best?.service439){startService439(world,pawn,best.service439);return;}
  if(best?.paint438){startPaint438(world,pawn,best.paint438);return;}
  if(best?.strip351){startStrip351(world,pawn,best.strip351);return;}
  if(best?.unload658){startUnloadCarrier658(pawn,best.unload658);return;}
  if(best?.eggBox374){startEggBoxEmpty374(pawn,best.eggBox374);return;}
  if(best?.brewing){pawn.brewing=best.brewing.task;pawn.path=best.brewing.path;pawn.state=pawn.path.length?'moving':'working';return;}
  if(best?.deepWork){startDeepWork(pawn,best.deepWork,world);return;}
  if(best?.wildHumanTame470){startWildHumanTame470(pawn,best.wildHumanTame470);return;}
  if(best?.animalHandling){startHandling(pawn,best.animalHandling,world);return;}
  if(best?.animalLeading){startLeading(world,pawn,best.animalLeading);return;}
  if(best?.animalProduct){startProduct(pawn,best.animalProduct);return;}
  if(best?.animalFeed){startAnimalFeeding(pawn,best.animalFeed);return;}
  if(best?.animalRescue){startAnimalRescue(world,pawn,best.animalRescue);return;}
  if(best?.animalCare){startAnimalCare(pawn,best.animalCare);return;}
  if(best?.firefighting){startFirefighting(pawn,best.firefighting);return;}
  if(best?.hunting){pawn.hunting=best.hunting.task;pawn.path=best.hunting.path;pawn.state=pawn.path.length?'moving':'idle';pawn.planCooldown=0;return;}
  if(best?.research){pawn.research=best.research.task;pawn.path=best.research.path;pawn.state=pawn.path.length?'moving':'working';return;}
  if(best?.patientRest){startPatientRest(world,pawn,best.patientRest);return;}
  if(best?.prisonerRelease){startPrisonerRelease(pawn,best.prisonerRelease);return;}
  if(best?.ward){startWarden(pawn,best.ward);return;}
  if(best?.feed){startFeeding(pawn,best.feed);return;}
  if(best?.surgery){startSurgery(pawn,best.surgery);return;}
  if(best?.tend){startTending(pawn,best.tend);return;}
  if(best?.rescue){if(best.rescue.escort633)startEscort633(world,pawn,{...best.rescue,escort633:true});else startRescue(world,pawn,best.rescue);return;}
  if (best?.cooking) {
    const proposal=best.cooking;
    pawn.cooking=proposal.task??null;pawn.haul=proposal.refuel??null;pawn.path=proposal.path;pawn.state=proposal.path.length?'moving':'working';pawn.planCooldown=0;return;
  }
  if (best) {
    const path = routeToJob(world, best.target, reachable, !best.job,budget.structureGeometry?.())!;
    if (best.destination) pawn.haul = planConstructionBatch379(world,pawn,{ ...(best.whole?{whole:true as const}:{}), sourcePileId: best.sourceId!, quantity: best.quantity!, phase: 'pickup', destination: best.destination, carryPileId: null },reachable!);
    else { if(best.job!.kind==='install')best.job!.installationWork=asBuilder(pawn)?'build':'haul';if(best.clearance)best.job!.clearance=best.clearance;best.job!.reservedBy = pawn.id; best.job!.status = 'active'; pawn.jobId = best.job!.id;startWallDoorWork296(best.job!); }
    const retargeted=best.job?startHarvestBatch429(world,pawn,best.job):false;
    pawn.path = retargeted?[]:path; pawn.state = retargeted||path.length ? 'moving' : 'working'; return;
  }
  }finally{if(reachable&&'kind' in reachable)reachable.dispose?.();}
}
import { medicalWorkRefusal } from './health-rules.ts';
import { startStrip351,stripProposal351,stripWanted351 } from './strip-351.ts';
import { startUnloadCarrier658,unloadCarrierProposal658,unloadedMember658,unloadingCarriers658 } from './unload-everything-658.ts';
import { eggBoxEmptyProposal374,eggBoxEmptyWanted374,startEggBoxEmpty374 } from './egg-box-374.ts';
import { compareRimWorkGivers,horizontalDistanceSquared,jobWorkGiver,RIM_WORK_GIVER_SEARCH,rimWorkGiver,rimWorkGiverOrder301,stationWorkGiver,type RimWorkGiverId } from './work-givers-rimworld.ts';
import { compareSearchKeys,regionSearch } from './region-search.ts';
