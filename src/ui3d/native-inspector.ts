import { guiltInspectLine613 } from '../sim/guilt-613.ts';
import { heldPatient633 } from '../sim/carry-state-633';
import { awaitingExecution616,guiltyExecutionRefusal616 } from '../sim/guilty-execution-616.ts';
import {effectiveCore297} from '../sim/core-phase-297';
import {shieldGauge660} from '../ui/shield-gauge-660.ts';
import {wildHumanInspection470} from '../ui/wild-human-inspection-470.ts';
import {isWildHuman470} from '../sim/wild-man-state-470.ts';
import {defoliatorAge462,defoliatorRadius462} from '../sim/crashed-ship-state-462';
import {animalSurgeryOptions466,animalSurgeryWork466} from '../sim/animal-surgery-466';
import {excisableCarcinomas460} from '../sim/excise-carcinoma-460.ts';
import {generalRemovalOptions459,generalRemovalRequestReason459} from '../sim/general-removal-459';
import {COMMON_SURGERIES_458,commonSurgeryLabel458} from '../sim/common-surgery-458';
import {serviceInspectionActions439} from '../ui/service-order-ui-439';
import {groupChoices660,groupGizmos660,groupStructures660} from '../ui/group-gizmos-660';
import {smeltOrDestroyDescription433} from '../sim/smelt-or-destroy-content-433';
import {advancedLightsUnlocked430} from '../sim/advanced-lights-430';
import {colorLampPlayerUse434,lampColor434,lampHueSaturation434,lampColorFromHue434,lampDisplayColor434,lampTemperature434,LAMP_PRESETS_434} from '../sim/advanced-lights-434';
import {isOrbitalTargeter421,isUtilityApparel416,isPackApparel416,UTILITY_APPAREL_416} from '../sim/utility-apparel-content-416.ts';
import {masteredReleaseAnimals415} from '../sim/animal-defense-415.ts';
import {ROCKET_SWARM_414} from '../sim/rocket-swarm-content-414.ts';
import {moistureRadius413} from '../sim/moisture-pump-content-413.ts';
import {artDescription408} from '../sim/art-tales-408.ts';
import {adjustedCount} from './native-quantity';
import {MEDICAL_PARTS_405,isNonReplacingImplant405,isOrgan405,type OrganSite405} from '../sim/medical-parts-405';
import {foreignMortar644,mortarOperator404} from '../sim/mortar-404';
import {allowedShells649,mannedBy649} from '../sim/mortar-man-649';
import {MORTAR_SHELLS_404,isMortarShell404,type MortarShell404} from '../sim/mortar-shells-404';
import {isShelfKind} from '../sim/shelf-storage';
import {growingPlantLabel291} from '../sim/forestry-content-291';
import {isPowerConnector} from '../sim/power-grid';
import {withCoreGizmoHotKeys} from './native-gizmo-hotkeys';
import {mainKeyLabel} from '../ui/key-bindings';
import {canFollowPawn} from '../render/pawn-camera-follow';
import {heldPawnLog653,INTERACTION_ICONS_653,INTERACTION_LABELS_653,resetPawnLogs653} from './native-pawn-log-653';
import {periodLabel} from '../ui/stats/record-view';
import {composeThingPane, objectPaneParts, lineOfRow, type PaneGauge, type PaneSpec, type PaneTab} from './native-thing-pane';
import { stripInspectorAction351 } from '../sim/strip-351';
import { PLAN_COLORS_369, PLAN_COLOR_DEFS_369, isPlanColor369, planById369, planLabel369, totalPlanArea369 } from '../sim/plans-369';
import {isCorePhysicalSchema297} from '../sim/physical-schema-297.ts';
import {readingRefusal295} from '../sim/reading-runtime-295';
import type { NativeControl, NativeGesture, NativePage, NativeRow, NativeUiActions, NativeUiState } from './native-contract';
import {personalOrderCommands378} from '../ui/order-queue-378';
import {buildNativeInfoCard,infoFactsFromRows,type NativeInfoFact,type NativeInfoSource,type NativeInfoView,type InfoSection} from './native-info-card';
import {factsWithStats} from '../ui/stats/info-facts';
import {personStats} from '../ui/stats/person-stats';
import {itemStats} from '../ui/stats/item-stats';
import {infoControl,itemCard,itemFacts,itemInfoIcon,recipeProduct} from './native-stat-card';
import {structureStats} from '../ui/stats/structure-stats';
import {animalStats,mechanoidStats} from '../ui/stats/creature-stats';
import {plantStats,terrainStats} from '../ui/stats/nature-stats';
import {recordView} from '../ui/stats/record-view';
import type { Command, MaterialPile, Pawn, StorageSettings, Structure, World } from '../sim/types';
import type { MedicalRecord } from '../sim/injury-types';
import type { CookingBill, BillSettings } from '../sim/cooking-types';
import type { BillWorkerOptions283 } from '../sim/bill-worker-state-283';
import { mapObjectActions, mapObjectGroupActions, requestedPowerToggle } from '../ui/map-object-actions';
import {SCAN_ORES_412,scanOreLabel412} from '../sim/long-range-scanner-412';
import { mapObjectsAt, mapObjectExists, type MapObjectSelection } from '../ui/map-object-selection';
import { selectedMapJob296 } from '../ui/wall-door-selection-296';
import {constructionMaterialLines,constructionMaterialLabel,constructionThingLabel} from '../ui/construction-material-presentation';
import { mapCellDetails } from '../ui/map-cell-details';
import { rockThingLabel } from '../ui/geology-inspection';
import { floraDefinition } from '../sim/biome-flora';
import { rockMaxHP } from '../sim/mining-rules';
import { buildingLabels } from '../ui/building-labels';
import { animalDescription, animalTitle, buildingDescription, buildingTitle, itemDescription, itemTitle, traitLabel, traitTooltip, wildPlantTitle } from '../lore/lore-text';
import { plantInspection } from '../ui/plant-inspection';
import { STORAGE_FILTER_TREE, storageTreeSelection, storageTreePermissions, storageNodeLeaves, STORAGE_LEAVES, type StorageLeafId } from '../ui/storage-filter-tree';
import {nativeStorageTreeRows} from './native-storage-editor';
import {billSpecialFilters660,SPECIAL_FILTERS_SCHEMA_660,SPECIAL_FILTER_LABELS_660,withSpecialFilters660,type SpecialFilter660,type SpecialRefusals660} from '../sim/special-filters-660';
import { readShelfInspection,storageFurnitureControlOptions } from '../ui/shelf-inspection';
import {isBookcaseKind383} from '../sim/bookcase-383';
import { ITEM_DEFINITIONS } from '../sim/items';
import {willIngestCarried657} from '../sim/personal-stock-657';
import { STRUCTURE_DEFINITIONS } from '../sim/definitions';
import { stationRecipes, PRODUCTION_RECIPES } from '../sim/production-recipes';
import { supportsBillReservePause289 } from '../sim/bill-pause-rules-289';
import { productionRecipeSkill283, readBillWorkerPolicy283 } from '../sim/bill-worker-rules-283';
import { BILL_STACK_MAX_COUNT, billClipboard, billPasteRefusal, copyBillToClipboard, pasteBillFromClipboard } from '../ui/bill-clipboard';
import { isApparelCountRecipe278, isBillTaintedSchema374, newApparelCountFilter278 } from '../sim/apparel-count-278';
import { isSchema278OrLater } from '../sim/schema-compatibility-257';
import { groundMaxStacks } from '../sim/shelf-storage';
import { stockpileZoneId } from '../sim/stockpile-zones';
import { billStoreAccepts656, billStoreGroups656, supportsCountStore656, type BillStoreRef656 } from '../sim/bill-stores-656';
import { buildCopy346,buildCopyJob346 } from './native-build-copy-346';
import { draftedPawns,selectionDraftCommand, selectionFireAtWillCommand, selectionStopCommand } from '../ui/drafting-controls';
import { meleeTools } from '../sim/melee-statistics';
import { isColonist, isCarePatient } from '../sim/affiliation';
import { biologicalYears, chronologicalYears } from '../sim/human-age';
import { appearanceOf } from '../sim/pawn-appearance';
import { BACKGROUND_SKILL_IDS, backgroundSkillRefusal } from '../sim/colonist-backgrounds';
import { TRAITS, breakThresholds, globalLearningFactor, moveSpeedFactor361, workSpeedGlobal361 } from '../sim/traits';
/** Schema 361: the general work and walking speeds of the traits, when they differ. */
const traitProfile361 = (pawn: Pawn): string => `${workSpeedGlobal361(pawn) !== 1 ? ` Vitesse de travail générale ${Math.round(workSpeedGlobal361(pawn) * 100)} %.` : ''}${moveSpeedFactor361(pawn) !== 1 ? ` Marche de base ${(4.6 * moveSpeedFactor361(pawn)).toFixed(1).replace('.', ',')} cases par seconde.` : ''}`;
import { MENTAL_CRISIS_CATALOG } from '../sim/mental-catalog';
import { mentalCrisisView } from '../sim/mental-presentation';
import { NEED_THRESHOLDS } from '../ui/need-gauge';
import { moodThoughts, moodTarget } from '../sim/mood';
import { captureHumanOwners } from '../sim/human-owners';
import { relationshipIndex } from '../sim/relationship-runtime';
import { IMPLIED_RELATION_LABELS_580 } from '../sim/relationship-labels-580';
import { DERIVED_RELATION_LABELS_617, relationLabel617, relationSexLookup617 } from '../sim/relationship-labels-617';
import { opinionOf, opinionCauses } from '../sim/social-state';
import { pawnBody } from '../sim/health-rules';
import { BODY_PARTS } from '../sim/body-definition';
import { BLOOD_UNIT, HP_UNIT, PAIN_UNIT, INJURY_RULES } from '../sim/injury-rules';
import { medicalBleed, medicalPain } from '../sim/injury-state';
import { MEDICAL_CARE, medicalCare } from '../sim/medicine-rules';
import {nativeMedicalCare} from './native-medical-care';
import { ARTIFICIAL_PARTS, artificialPartAvailable273, artificialPartPreparation555 } from '../sim/artificial-parts-rules';
import type { ArtificialPartKind } from '../sim/artificial-parts-types';
import { SURGICAL_LIMBS } from '../sim/surgery-anatomy';
import { surgeryRequestReason, surgeryInstallRequestReason, surgeryRemoveRequestReason273 } from '../sim/surgery-rules';
import { MALNUTRITION_UNIT } from '../sim/malnutrition';
import { summaryHealthPercent } from '../sim/threat-points';
import { assignmentAt, type ScheduleAssignment } from '../sim/schedule';
import type { NativeBioCard } from './native-bio-card';
import {createPawnIdentityDialog378} from './native-pawn-identity-378';
import {createRenameDialog657} from './native-names-657';
import {masterCandidates657,masterLabel657,masterRefusal657} from '../sim/animal-master-657';
import {LABEL_LIMIT_657,NAMES_SCHEMA_657,billLabel657,zoneLabel657} from '../sim/names-657';
import {pawnBanishRefusal378} from '../sim/pawn-identity-378';
import {isForcedPersonalAnimalOrder378} from '../sim/personal-animal-order-state-378';
import {queuedOrderLabels378} from '../ui/ordered-summary-378';
import { NATIVE_INK } from './native-ui-scale';
import { resetCardScroll } from './native-tab-card';
import {nativePageContext} from './native-page-refresh';
import { needsSpec, healthEntries, capacitySpecs, painLabel } from './native-inspector-tabs';
import type { HealthSettingSpec, HealthOperationsSpec, HealthSpec } from './native-tab-health';
import type { GearRowSpec, GearSpec } from './native-tab-gear';
import { LOG_SIZE, SOCIAL_SIZE, type SocialRowSpec, type InteractionSpec, type LogLineSpec } from './native-tab-social';
import type { PawnLogLine653 } from '../sim/pawn-log-653';
import type { PrisonerLineSpec } from './native-tab-prisoner';
import { commercialMass } from '../sim/commercial-mass';
import { physicalTravelUnitMass } from '../sim/tree-transfer-mass';
import { BODY_COVERAGE } from '../sim/body-definition';
import { HEAT_UNIT, comfortableTemperature, apparelInsulation } from '../sim/heat-rules';
import { INFECTION_UNIT } from '../sim/infection-rules';
import { wornApparel, apparelLabel, apparelHitPointsMaximum525, armorPiece } from '../sim/apparel-rules';
import { QUALITY_LABELS, WEAPON_QUALITIES, equippedWeapon,isRangedWeaponItem, weaponLabel, type WeaponQuality } from '../sim/equipment-rules';
import { minifiable } from '../sim/furniture-rules';
import { targetBuildingPlayerUse263 } from '../sim/world-target-building-263';
import { healthCapacityTooltip, healthPartTooltip, healthSurgeryView } from '../ui/health-inspection';
import { backgroundInspectionRows, backgroundRestrictionRows } from '../ui/background-inspection';
import type { TooltipContent } from '../ui/tooltip';
import { formingPawnControls658, type FormingUi658 } from './native-forming-658';
import { confirmForming658, confirmPrisonBeds660, nativeSpecialRows, nativeClinicalConditionRows } from './native-special-inspection';
import { itemInformation } from '../ui/item-information';
import {knownPosition256} from '../ui/exploration-readers-256';
import { learningFactor, XP_SCALE, xpRequired, constructionSpeed } from '../sim/skills';
import { plantSkill, plantWorkSpeed, plantHarvestYield } from '../sim/plant-skills';
import { miningSkill, miningWorkSpeed, miningYield } from '../sim/mining-skills';
import { cookingSpeed, butcherySpeed, butcheryEfficiency } from '../sim/cooking-statistics';
import { medicalTendSpeed, medicalTendQuality } from '../sim/care-rules';
import { socialImpact } from '../sim/social-state';
import { HUMAN_BODY, BODY_INDEX, type BodyPartId } from '../sim/body-definition';
import { bodyEfficiencies } from '../sim/body-capacities';
import { remainingPartHealth, partMissing, injuryBleed, freshMissing } from '../sim/injury-state';
import { artificialPartCovering, artificialPartEfficiencies } from '../sim/artificial-parts-rules';
import { humanLimbVisualMask } from '../render/human-anatomy-presentation';
import { humanConsumedPartAbsent382 } from '../sim/corpse-anatomy';
import { apparelAppearance } from '../render/character-apparel';
import { portraitDataUrl, portraitExpressionOf } from '../ui/pawn-portrait';
import { nativeTextEntitiesFor } from './native-text-entities';
import { registeredMapId } from '../sim/world-map-context';
import { fuelLimit } from '../sim/fuel';
import { batteryWattDays, BATTERY_CAPACITY, BATTERY_ENERGY_SCALE } from '../sim/power-battery';
import { gestationTicks } from '../sim/animal-life';
import { colonyExpectation } from '../sim/colony-economy';
import { RECREATION_KINDS, recreationMood } from '../sim/recreation-rules';
import { corpseStage } from '../sim/corpses';
import { powerInspection } from '../ui/power-inspection';
import { brewingInspection265 } from '../ui/brewing-inspection-265';
import { eggBoxInspection374Text } from '../ui/egg-box-inspection-374';
import { toolCabinetInspection355 } from '../ui/tool-cabinet-inspection-355';
import { productKind, productFullness } from '../sim/animal-products';
import { queryPawnStatus, queryJobStatus } from '../sim/diagnostics';
import { specificWorkActivity } from '../ui/work-activity';
import { coupleActivity285 } from '../ui/couple-activity-285';
import { animalActivity } from '../ui/animal-activity';
import { structureMaxHp, pileMaxHp, pileDamage, resourceMaxHp } from '../sim/thing-damage-rules';
import { mechanoidView } from '../sim/mechanoid-presentation';
import { animalSpecies } from '../sim/animal-species';
import { animalLifeStage, animalBodySize, animalFoodPerDay, animalNutritionMax } from '../sim/animal-life';
import { animalBody } from '../sim/wildlife-health';
import { animalBodyModel,medicalModel } from '../sim/body-model';
import { actualAnimalName256 } from '../sim/starting-pet-state-256';
import { tameRefusal, handlingSkill } from '../sim/animal-handling';
import { slaughterRefusal } from '../sim/animal-slaughter';
import { isExecuteRelease364 } from '../sim/execute-release-364';
import type { PrisonerMode } from '../sim/prisoner-state';
import { readAnimalTraining282, trainingRefusal282, ANIMAL_TRAINING_LABELS_282 } from '../sim/animal-training-282';
import {animalTrainability593} from '../sim/legacy-pets-593';
import {animalWildness315} from '../sim/animal-domestic-v256';
import {groupPackedMassGrams258} from '../sim/group-freight-mass-258';
import {gearMassLabel} from './native-tab-gear';
import { supportsAnimalAreas287, currentAnimalAreaChoice287 } from '../sim/animal-area-policy-287';
import { animalRescueReason } from '../sim/animal-rescue';
import { eggSpeciesForItem256 } from '../sim/animal-egg-content-v256';
import { eggAllowedForPlayer256 } from '../sim/animal-egg-permission-v256';
import { LightEnvironmentCache } from '../sim/light-environment';
import {strokeOfCells} from '../sim/designation-stroke';
import {miniTurretRadiusCells} from '../sim/mini-turret-presentation';
import {orbitalBeaconCells} from '../sim/orbital-rules';
import {SUN_LAMP_DISPLAY_RADIUS} from '../sim/sun-lamp';
import {storagePreset} from '../ui/storage-presets';
import { isMoodBasics345, roomSizeAdmitted345, roomSizeLevel345 } from '../sim/room-size-need-345';
import { chemicalDesireApplies392, chemicalDesireDegree392, chemicalDesireLevel392 } from '../sim/chemical-desire-392';
import { isOutdoors359, outdoorsLevel359, outdoorsNeedApplies359 } from '../sim/outdoors-need-359';import { indoorsLevel362, indoorsNeedApplies362 } from '../sim/indoors-need-362';import { isTraitLinks362, painShockThreshold362 } from '../sim/trait-links-362';import { inspirationInspectLine360 } from '../sim/inspirations-360';

type Tab = 'journal' | 'gear' | 'social' | 'bio' | 'needs' | 'health' | 'prisoner';
// Core's human tabs (Races_Humanlike `inspectorTabs`), drawn from the pane's
// right edge leftwards: Health, Needs, Character, Social, Prisoner, Gear, Log.
// Declared here left to right.
const tabs: readonly [Tab, string][] = [['journal', 'Journal'], ['gear', 'Matériel'], ['prisoner', 'Prisonnier'], ['social', 'Social'], ['bio', 'Bio'], ['needs', 'Besoins'], ['health', 'Santé']];
/** `ITab.size` of each window; the Bio card is 480 × 455 inside 17 points. */
const tabSizes: Record<Tab, { width: number; height: number; margin: number }> = { bio: { width: 514, height: 489, margin: 17 }, needs: { width: 580, height: 520, margin: 0 }, health: { width: 630, height: 430, margin: 0 }, gear: { width: 460, height: 450, margin: 0 }, social: { width: 540, height: 510, margin: 0 }, journal: { width: 630, height: 510, margin: 0 }, prisoner: { width: 280, height: 450, margin: 0 } };
/** The tabs of things that are not people (`ITab_Bills`, `ITab_Storage`,
 * `ITab_Pawn_Training`) and their `ITab.size`; the animals share the human ids
 * of the health, needs, social and log tabs (the same classes in Core). */
const THING_TAB_IDS: readonly string[] = ['bills', 'storage', 'training'];
let paneSpec: PaneSpec | undefined;
function currentPaneSpec(): PaneSpec | undefined { return paneSpec; }
/** Planning's labels and colours (native-panels.ts), for the pane's gauge. */
const scheduleLabels: Record<ScheduleAssignment, string> = { anything: 'Temps libre', work: 'Travail', sleep: 'Dormir', recreation: 'Loisir' };
const scheduleColors: Record<ScheduleAssignment, string> = { anything: '#e9d2a9', work: '#dfb7a4', sleep: '#c2d5e0', recreation: '#c9dfc1' };
const skillLabels: Record<string, string> = { shooting: 'Tir', melee: 'Mêlée', construction: 'Construction', mining: 'Minage', cooking: 'Cuisine', plants: 'Plantes', animals: 'Animaux', crafting: 'Artisanat', artistic: 'Artistique', medicine: 'Médecine', social: 'Social', intellectual: 'Intellectuel' };
const capacityLabels: Record<string, string> = { consciousness: 'Conscience', moving: 'Mouvement', manipulation: 'Manipulation', talking: 'Parole', eating: 'Alimentation', sight: 'Vue', hearing: 'Ouïe', breathing: 'Respiration', bloodFiltration: 'Filtrage du sang', bloodPumping: 'Pompage du sang', digestion: 'Métabolisme' };
const capacityHelp: Record<string, string> = {
  consciousness: 'Le cerveau, la douleur, le pompage du sang, la respiration et le filtrage déterminent la conscience. Les affections peuvent imposer une pénalité ou un plafond.',
  moving: 'Les jambes, pieds, orteils, bassin et colonne déterminent la marche ; la conscience participe à sa capacité actuelle.',
  manipulation: 'Bras, épaules, mains et doigts contribuent à la manipulation, après effets de la conscience et des affections.',
  talking: 'La mâchoire, le cou, la langue et la conscience participent à la parole.',
  eating: 'La mâchoire, le cou, la langue et la conscience déterminent l’alimentation. La manipulation intervient aussi dans la vitesse d’ingestion.',
  sight: 'Le meilleur œil compte pour 75 % de la vue et l’autre pour 25 %.', hearing: 'La meilleure oreille compte pour 75 % de l’ouïe et l’autre pour 25 %.',
  breathing: 'La moyenne des poumons est multipliée par l’efficacité du cou et par la moyenne de la cage thoracique et du sternum.',
  bloodFiltration: 'La moyenne des reins est multipliée par l’efficacité du foie.', bloodPumping: 'Le pompage dépend de l’efficacité du cœur.', digestion: 'Le métabolisme dépend de la moyenne de l’estomac et du foie.',
};
export const NATIVE_RELATION_LABELS: Readonly<Record<string, string>> = { parent: 'Parent', child: 'Enfant', sibling: 'Fratrie', lover: 'Partenaire', fiance: 'Fiancé·e', spouse: 'Conjoint', 'ex-lover': 'Ancien partenaire', 'ex-spouse': 'Ancien conjoint', ...IMPLIED_RELATION_LABELS_580, ...DERIVED_RELATION_LABELS_617 };
const pct = (value: number) => `${Math.round(value * 100)} %`;
const signed = (value: number) => `${value > 0 ? '+' : ''}${Number(value.toFixed(1))}`;
/** Core `MainTabWindow_Inspect.OpenTabType`: no tab open at first; a tab stays
 * open across selections while the new selection has it. */
let activeTab: string | null = null, feedback = '', latest: NativeUiState, owner: NativeUiActions;
let identityDialog378:((state:NativeUiState)=>NativePage)|undefined;
let healthPane: 'overview' | 'operations' = 'overview';
/** Core `ITab_Pawn_Log`: showAll off, showSocial and showCombat on at first,
 * then as the player left them, whoever is selected. */
const logFilter = { all: false, social: true, combat: true };
let portraitClothed = true;
let inspectorInteractionRevision=0;

/** Schema 653, `LogEntry.GetTipString`: the interaction's label, how long ago. */
const logAge = (world: World, at: number): number => Math.max(0, world.tick * 10 + (world.phaseCore297 ?? 0) - at);
const logHint = (world: World, line: PawnLogLine653 & { k: 'entry' }): string => `${line.def ? `${INTERACTION_LABELS_653[line.def]}\n` : ''}Il y a ${periodLabel(logAge(world, line.at))}.`;
/** `CameraJumper.TryJumpAndSelect` of the other one, when still on this map. */
function logSelect(world: World, line: PawnLogLine653 & { k: 'entry' }): NativeControl | undefined {
  const other = line.other; if (!other) return undefined;
  const id = Number(other.slice(other.indexOf(':') + 1)), on = world.pawns.some(person => person.id === id) || world.wildlife?.animals.some(animal => animal.id === id) || world.mechanoids?.some(machine => machine.id === id);
  return on ? control(`log-entry-${line.id}`, 'Voir', () => owner.selectPawn(id), false, false, logHint(world, line)) : undefined;
}
const heldLog = (world: World, key: string, all: boolean, combat: boolean, social: boolean, max: number) => heldPawnLog653({ read: owner.readPawnLog, scope: `${latest.epoch ?? ''}:${world.seed}:${registeredMapId(world) ?? ''}`, tick: world.tick, repaint: () => owner.refresh() }, { key, all, combat, social, max });
/** `InteractionCardUtility.DrawInteractionsLog`: the last twelve, half faded
 * after 7 500 Core ticks. */
function interactionSpecs(world: World, key: string): InteractionSpec[] {
  return (heldLog(world, key, true, false, true, SOCIAL_SIZE.maxEntries) ?? []).flatMap(line => line.k !== 'entry' ? [] : [{ id: line.id, text: line.text, faded: logAge(world, line.at) > 7500, hint: logHint(world, line), icon: line.def && INTERACTION_ICONS_653[line.def], select: logSelect(world, line) }]);
}
/** `ITab_Pawn_Log`, for a person, an animal or a machine. */
function logCard(world: World, key: string): NonNullable<NativeRow['card']> {
  const held = heldLog(world, key, logFilter.all, logFilter.combat, logFilter.social, LOG_SIZE.maxLines);
  const lines = (held ?? []).map((line): LogLineSpec => line.k === 'gap' ? { kind: 'gap', height: line.height } : line.k === 'battle' ? { kind: 'header', text: line.text }
    : { kind: 'entry', id: line.id, text: line.text, icon: line.icon ?? (line.def && INTERACTION_ICONS_653[line.def]), hint: logHint(world, line), select: logSelect(world, line) });
  const toggle = (id: 'all' | 'social' | 'combat', label: string, x: number, width: number, hint: string) => ({ id, label, x, width, on: logFilter[id], control: control(`log-toggle-${id}`, label, () => { logFilter[id] = !logFilter[id]; resetCardScroll(); }, false, logFilter[id], hint) });
  return { type: 'log', lines, emptyText: held ? '(Aucune entrée récente)' : '',
    toggles: [toggle('all', 'Tout afficher', 60, 140, 'Afficher aussi les tirs, les balles perdues, les esquives et les coups manqués que le journal abrège.'), toggle('social', 'Interactions', 330, 110, 'Afficher les interactions sociales.'), toggle('combat', 'Combats', 445, 115, 'Afficher les combats.')],
    copy: control('log-copy', 'Copier', () => { void navigator.clipboard?.writeText(lines.flatMap(line => line.kind === 'header' ? [`--    ${line.text}`] : line.kind === 'gap' ? [''] : [line.text]).join('\n')); }, !lines.length, false, 'Copier le journal affiché dans le presse-papiers.') };
}

/** ITab_Art: title, author and description of a building's or weapon's art. */
function pushArtTab(tabs:PaneTab[],world:World,art:import('../sim/art-provenance-391.ts').ArtProvenance|undefined):void {
  const inscription=art?.inscription391;
  if(!inscription||!(inscription.title||inscription.author||world.schemaVersion>=408&&inscription.taleRef))return;
  tabs.push({id:'art-inscription',label:'Art',hint:'Titre et signature de l’œuvre.',width:300,height:340,margin:10,
    rows:()=>{
      const description=world.schemaVersion>=408?artDescription408(world.history407,inscription):undefined;
      return [
        ...inscription.title?[row('art-title','Titre',inscription.title)]:[],
        ...inscription.author?[row('art-author','Auteur',inscription.author)]:[],
        ...description?[row('art-description',description)]:[],
      ];
    }});
}

export function setNativeInspectorTab(value:string):void {
  if(value!=='none'&&!tabs.some(([tab])=>tab===value)&&!THING_TAB_IDS.includes(value)
    &&!currentPaneSpec()?.tabs?.some(tab=>tab.id===value))return;
  resetInspectorDetails();activeTab=value==='none'?null:value;
}
let selectionKey = '', subpage: { kind: 'light-color' | 'bills' | 'storage' | 'item' | 'anatomy' | 'info'; structureIds?:number[];hue?:number;saturation?:number;kelvin?:number;structureId?: number; billId?:number; stockpileId?: number; itemId?: number; pawnId?: number } | undefined;
let lampClipboard434:{hue:number;saturation:number}|undefined;
let infoSession:{anchor:string;target:NonNullable<typeof subpage>;view:NativeInfoView;page?:NativePage}|undefined;
const billEdits = new Map<string, Promise<void>>();
const storageEdits = new Map<string, Promise<unknown>>();
const billWorkers = new Map<string, BillWorkerOptions283>();
let storageClipboard: StorageSettings | undefined;
let mortarShellClipboard660: MortarShell404[] | undefined;
let storageNavigation: {target:string;search:string;expanded:Set<string>} | undefined;
const lightCache = new LightEnvironmentCache();

/** Fresh dossier contents on reopening; switching directly between selected
 * people still retains the applicable primary tab, as Core's inspect pane. */
function resetInspectorDetails():void{
  inspectorInteractionRevision++;identityDialog378=undefined;healthPane='overview';
  portraitClothed=true;
  subpage=undefined;infoSession=undefined;billWorkers.clear();resetPawnLogs653();storageNavigation=undefined;feedback='';resetCardScroll();
}
export function resetNativeInspectorSession():void{resetInspectorDetails();activeTab=null;selectionKey='';}

function row(id: string, label: string, value?: string, hint?: string): NativeRow { return { id, label, value, hint }; }
function tooltipText(tip: TooltipContent): string { return [tip.body, ...(tip.rows ?? []).map(fact => `${fact.label} : ${fact.value}`)].filter(Boolean).join(' · '); }
function heading(id: string, label: string): NativeRow { return { id: `heading-${id}`, label, emphasis: 'heading' }; }
function meterRow(id: string, label: string, value: number, max = 1, hint?: string, display = pct(value / max), color = '#4e8277'): NativeRow { return { id, label, value: display, hint, meter: { value, max, label: display, color } }; }
const tabHints: Record<Tab, string> = {
  bio: 'Âge, traits et compétences. Survoler une compétence pour consulter son expérience et ses effets.',
  needs: 'Nourriture, sommeil, confort, loisirs et pensées qui influencent l’humeur.',
  health: 'Capacités, blessures, maladies et politiques de soins. Les opérations se demandent dans leur sous-onglet.',
  gear: 'Arme, vêtements et objets réellement possédés ou transportés.',
  social: 'Opinions réciproques et interactions consignées avec les autres personnes.',
  journal: 'Combats et interactions, racontés un à un.',
  prisoner: 'Mode de détention, résistance, régime et recrutement.',
};
const needHelp = {
  hunger: 'La réserve diminue au fil du temps et remonte au repas réellement consommé. Sous 24 % : faim ; sous 12 % : très faim. À zéro, la malnutrition progresse.',
  rest: 'Le repos remonte pendant le sommeil, plus efficacement dans un lit. Sous 28 % : somnolence ; sous 14 % : grande fatigue ; sous 1 % : épuisement. Une fatigue extrême peut provoquer un effondrement.',
  comfort: 'Le confort vient du lit ou du siège utilisé et redescend hors des meubles confortables. Sous 10 % : inconfort ; à partir de 60, 70, 80 et 90 % : pensées de confort croissantes.',
  beauty: 'L’exposition récente aux objets, au terrain et à la saleté influence ce besoin. Jusqu’à 1 % : environnement affreux ; sous 15 % : très laid ; sous 35 % : laid. À partir de 65, 85 et 99 % : pensées de beauté croissantes.',
};
function repaint(): void { const page = buildNativeInspector(owner.readState?.() ?? latest, owner); if (page) owner.showPage(page); owner.refresh(); }
function control(id: string, label: string, action: (gesture?:NativeGesture) => unknown, disabled = false, active = false, hint?: string): NativeControl {
  const epoch = latest.epoch, mapId = latest.world && registeredMapId(latest.world), seed = latest.world?.seed;
  const anchor=nativeInspectorSelectionKey(latest),revision=inspectorInteractionRevision;
  return { id, label, disabled: disabled || latest.busy, active, hint: hint ?? label, onActivate: async gesture => {
    const current = owner.readState?.() ?? latest;
    if (disabled || current.busy) return;
    if (current.epoch !== epoch || current.world?.seed !== seed || (current.world && registeredMapId(current.world)) !== mapId) { feedback = 'La carte a changé. Sélectionnez à nouveau cet objet.'; repaint(); return; }
    if(revision!==inspectorInteractionRevision||nativeInspectorSelectionKey(current)!==anchor)return;
    latest = current;
    feedback = '';let completedRevision=revision;
    try { const result=action(gesture);completedRevision=inspectorInteractionRevision;await result; }
    catch (cause) { if(completedRevision===inspectorInteractionRevision)feedback = cause instanceof Error ? cause.message : String(cause); }
    if(completedRevision===inspectorInteractionRevision&&nativeInspectorSelectionKey(owner.readState?.()??latest)===anchor)repaint();
  } };
}
async function send(command: Command): Promise<unknown> {
  const result = await owner.command(command);
  if (result && typeof result === 'object' && 'ok' in result && result.ok === false) throw Error('reason' in result ? String(result.reason) : 'La commande a été refusée.');
  owner.refresh(); return result;
}
function command(id: string, label: string, value: Command, disabled = false, active = false, hint?: string): NativeControl { return control(id, label, async gesture => {for(const next of latest.world?personalOrderCommands378(latest.world,value,!!gesture?.shift):[value])await send(next);}, disabled, active, hint); }
function mapGizmoHint(id:string):string|undefined {const key=id==='material-permission'?mainKeyLabel('Command_ItemForbid'):id==='power-toggle'?mainKeyLabel('Command_TogglePower'):id==='cancel'?mainKeyLabel('Designator_Cancel'):id==='deconstruct'?mainKeyLabel('Designator_Deconstruct'):undefined;return key?`Raccourci ${key} · agit sur la sélection.`:undefined;}
function choices<T extends string | number>(id: string, label: string, value: T, values: readonly T[], change: (value: T) => unknown, labelOf: (value: T) => string = String, disabled = false): NativeRow {
  const options = values.map((next, index) => control(`${id}-${index}`, labelOf(next), () => change(next), disabled, value === next));
  const select = control(id, labelOf(value), () => undefined, disabled);
  select.select = { value: String(value), options: values.map(next => ({ value: String(next), label: labelOf(next) })), onChange: async text => {
    const index = values.findIndex(next => String(next) === text); if (index < 0) return;
    await options[index]!.onActivate();
  } };
  return { id, label, value: labelOf(value), compact:true, controls: [select] };
}
function numberRow(id: string, label: string, value: number, min: number, max: number, change: (value: number) => unknown, disabled = false): NativeRow {
  const epoch = latest.epoch, mapId = latest.world && registeredMapId(latest.world),anchor=nativeInspectorSelectionKey(latest),revision=inspectorInteractionRevision;
  const apply = async (text: string) => {
    const current = owner.readState?.() ?? latest;
    if (current.busy || disabled) return false;
    if(revision!==inspectorInteractionRevision||nativeInspectorSelectionKey(current)!==anchor)return false;
    if (current.epoch !== epoch || (current.world && registeredMapId(current.world)) !== mapId) { feedback = 'La carte a changé. Sélectionnez à nouveau cet objet.'; repaint(); return false; }
    latest = current;
    const next = Number(text); if (!text.trim() || !Number.isSafeInteger(next) || next < min || next > max) { feedback = `Saisissez un entier de ${min} à ${max}.`; repaint(); return false; }
    feedback = ''; try { await change(next); } catch (cause) { if(revision===inspectorInteractionRevision){feedback = cause instanceof Error ? cause.message : String(cause);repaint();}return false; }
    if(revision===inspectorInteractionRevision&&nativeInspectorSelectionKey(owner.readState?.()??latest)===anchor)repaint();
  };
  return { id, label, value: String(value), input: { value: String(value), kind: 'number', onCommit: apply }, controls: [
    control(`${id}-less`, '−', gesture => change(adjustedCount(value, -1, min, max, gesture)), disabled || value <= min), control(`${id}-more`, '+', gesture => change(adjustedCount(value, 1, min, max, gesture)), disabled || value >= max),
  ] };
}
/** Sliders commit through the same selection/map/busy guards as commands. */
function sliderRow(id:string,label:string,value:number,min:number,max:number,change:(value:number)=>unknown,format:(value:number)=>string=String):NativeRow {
  let draft=value;
  const action=control(id,label,()=>{
    if(!Number.isSafeInteger(draft)||draft<min||draft>max)throw Error(`Choisissez un entier de ${min} à ${max}.`);
    return change(draft);
  });
  return {id,label,compact:true,controls:[{...action,kind:'slider',slider:{min,max,step:1,value,format,update:next=>{draft=next;return action.onActivate();}}}]};
}
function rangeRow(id:string,label:string,value:readonly [number,number],min:number,max:number,change:(low:number,high:number)=>unknown,format:(value:number)=>string=String):NativeRow {
  let low=value[0],high=value[1];
  const action=control(id,label,()=>{
    if(!Number.isSafeInteger(low)||!Number.isSafeInteger(high)||low<min||high>max||low>high)throw Error(`Choisissez une plage de ${min} à ${max}.`);
    return change(low,high);
  });
  return {id,label,compact:true,controls:[{...action,kind:'range',slider:{min,max,step:1,value,format,update:(next,upper)=>{low=next;high=upper??NaN;return action.onActivate();}}}]};
}
function qualityRangeRow(id:string,label:string,min:WeaponQuality,max:WeaponQuality,change:(min:WeaponQuality,max:WeaponQuality)=>unknown):NativeRow {
  return rangeRow(id,label,[WEAPON_QUALITIES.indexOf(min),WEAPON_QUALITIES.indexOf(max)],0,WEAPON_QUALITIES.length-1,(low,high)=>change(WEAPON_QUALITIES[low]!,WEAPON_QUALITIES[high]!),value=>QUALITY_LABELS[WEAPON_QUALITIES[value]!]);
}
function booleanRow(id: string, label: string, value: boolean, change: (value: boolean) => unknown, disabled = false): NativeRow {
  return { id, label, value: value ? 'Oui' : 'Non', compact:true, controls: [control(id, value ? 'Désactiver' : 'Activer', () => change(!value), disabled, value)] };
}
function bodyRows(record: MedicalRecord | undefined, labels: (part: keyof typeof BODY_PARTS) => string = part => BODY_PARTS[part].label): NativeRow[] {
  if (!record) return [meterRow('pain', 'Douleur', 0, 1, 'La douleur provient des lésions, des parties fraîchement perdues et de certaines affections.', 'Aucune'), row('health-clear', 'Aucune lésion enregistrée')];
  const rows: NativeRow[] = [];
  if(record.resurrection417?.sicknessUntil!==undefined)rows.push(row('resurrection-sickness','Mal de résurrection'));
  if(record.resurrection417?.blind)rows.push(row('resurrection-blindness','Cécité'));
  if(record.resurrection417?.psychosisAt!==undefined&&record.tick-record.resurrection417.psychosisAt>=59400)rows.push(row('resurrection-psychosis','Psychose de résurrection'));
  if (record.death) rows.push(row('death', 'Décès', ({ execution: 'Exécution', 'blood-loss': 'Perte de sang', 'vital-failure': 'Défaillance vitale', trauma: 'Traumatisme', heatstroke: 'Coup de chaleur', hypothermia: 'Hypothermie', downed: 'État clinique fatal', infection: 'Infection', malnutrition: 'Malnutrition', flu: 'Grippe', malaria: 'Paludisme', plague: 'Peste', 'sleeping-sickness': 'Maladie du sommeil', 'lung-rot': 'Pourriture des poumons', 'animal-flu': 'Grippe animale', 'animal-plague': 'Peste animale', 'heart-artery-blockage': 'Obstruction artérielle', 'heart-attack': 'Crise cardiaque', 'drug-overdose':'Surdose', 'toxic-buildup': 'Charge toxique', scaria: 'Scaria', 'surgery-failure':'Échec opératoire', 'resurrection-psychosis':'Psychose de résurrection', unrecorded: 'Cause inconnue' })[record.death.cause]));
  rows.push(meterRow('pain', 'Douleur', medicalPain(record), 1, `La douleur provient des lésions, des parties fraîchement perdues et de certaines affections. L’anesthésie atténue la douleur ; une douleur totale d’au moins ${Math.round(painShockThreshold362(record) * 100)} % provoque une incapacité${record.wimp362 ? ' (douillet)' : ''}.`, pct(medicalPain(record)), '#c08a77'), meterRow('blood', 'Sang perdu', record.bloodLoss, BLOOD_UNIT, 'Le saignement fait progresser la perte de sang. Le traitement des plaies arrête leur saignement ; la récupération du sang reste progressive.', pct(record.bloodLoss / BLOOD_UNIT), '#b26c5b'), meterRow('bleed', 'Saignement par jour', medicalBleed(record), 1, 'Le traitement des plaies arrête leur saignement ; la récupération du sang reste progressive.', pct(medicalBleed(record)), '#b26c5b'));
  for (const injury of record.injuries) rows.push(row(`injury-${injury.id}`, labels(injury.part), `${injury.scar?.pain !== undefined ? 'Cicatrice' : INJURY_RULES[injury.kind].label} · −${(injury.severity / HP_UNIT).toFixed(2)} PV`, `${injury.scar?.pain !== undefined ? 'Cette ancienne lésion laisse une cicatrice permanente. ' : ''}${artificialPartCovering(record, injury.part) ? 'Lésion de prothèse, sans douleur ni saignement.' : `Douleur avant anesthésie +${pct(injury.severity * (injury.scar?.pain !== undefined ? 5 * injury.scar.pain : INJURY_RULES[injury.kind].painUnits) / PAIN_UNIT)} · Saignement ${pct(injuryBleed(record, injury))}/jour.`} ${injury.tended === undefined ? 'Non soignée' : `Soignée · qualité ${Math.round(injury.tended / 10)} %`}`));
  for (const missing of record.missing) if (!artificialPartCovering(record, missing.part)) rows.push(row(`missing-${missing.part}`, labels(missing.part), 'Partie perdue', missing.tended ? 'Plaie soignée' : undefined));
  for (const part of record.artificialParts ?? []) rows.push(row(`artificial-${part.part}:${part.kind}`, labels(part.part), ARTIFICIAL_PARTS[part.kind].label,
    isNonReplacingImplant405(part.kind)?'Implant ajouté à la partie.':`Efficacité ${pct(ARTIFICIAL_PARTS[part.kind].efficiency)}`));
  for (const [key, label, unit] of [['malnutrition', 'Malnutrition', MALNUTRITION_UNIT], ['heatstroke', 'Coup de chaleur', HEAT_UNIT], ['hypothermia', 'Hypothermie', HEAT_UNIT]] as const) if (record[key]) rows.push(meterRow(key, label, record[key]!, unit));
  if (record.infections) { rows.push(meterRow('immunity', 'Immunité contre les infections', record.infections.immunity, INFECTION_UNIT)); record.infections.cases.forEach((infection, i) => rows.push(meterRow(`infection-${i}`, `Infection · ${infection.part===null?'Corps entier':labels(infection.part)}`, infection.severity, INFECTION_UNIT, 'La gravité et l’immunité progressent séparément. Soins, qualité des médicaments et repos influencent leur évolution.'))); }
  for (const condition of record.ageAilments ?? []) rows.push(row(`age-${condition}`, condition === 'bad-back' ? 'Lumbago' : 'Frêle'));
  rows.push(...nativeClinicalConditionRows(record));
  return rows;
}

function anatomyPage(world: World, pawn: Pawn): NativePage {
  const health = pawn.health, efficiencies = bodyEfficiencies({ damage: health?.injuries.map(injury => ({ part: injury.part, loss: injury.severity / HP_UNIT })) ?? [], missing: health?.missing.map(part => part.part) ?? [], pain: 0, ...(health?.artificialParts ? { artificialParts: artificialPartEfficiencies(health) } : {}) });
  const rows: NativeRow[] = [];
  for (const definition of HUMAN_BODY) {
    const part = definition.id, postmortem=humanConsumedPartAbsent382(pawn,part), added = health && artificialPartCovering(health, part), missing = postmortem||!!health && partMissing(health, part), efficiency = postmortem?0:efficiencies[BODY_INDEX[part]]!;
    rows.push(row(`anatomy-${part}`, definition.label, postmortem?'Absente après le décès':added ? `${ARTIFICIAL_PARTS[added.kind].label}${added.part !== part ? ' · Partie naturelle remplacée par celle du parent' : ''}` : missing ? 'Absente' : `${health ? (remainingPartHealth(health, part) / HP_UNIT).toFixed(2) : definition.hp} / ${definition.hp} PV`, `${definition.depth === 'inside' ? 'Interne' : 'Externe'} · Efficacité anatomique ${pct(efficiency)}${definition.parent ? ` · Sous ${BODY_PARTS[definition.parent].label.toLocaleLowerCase('fr-FR')}` : ''}`));
    rows.at(-1)!.meter = { value: missing ? 0 : health ? remainingPartHealth(health, part) / HP_UNIT : definition.hp, max: definition.hp, label: rows.at(-1)!.value, color: '#89a48b' };
    for (const injury of health?.injuries.filter(injury => injury.part === part) ?? []) rows.push(row(`anatomy-injury-${injury.id}`, injury.scar?.pain !== undefined ? 'Cicatrice permanente' : INJURY_RULES[injury.kind].label, `−${(injury.severity / HP_UNIT).toFixed(2)} PV · Saignement ${pct(injuryBleed(health!, injury))}/jour`, injury.tended === undefined ? 'Non soignée' : `Soignée · qualité ${pct(injury.tended / 1000)}`));
    const lost = health?.missing.find(missing => missing.part === part); if (lost && !added) rows.push(row(`anatomy-missing-${part}`, 'Plaie de membre perdu', lost.tended ? 'Soignée' : freshMissing(health!, lost) ? 'Fraîche · Non soignée' : 'Fermée'));
  }
  return { id: `inspect-anatomy-${pawn.id}`, title: `${pawn.name} · Anatomie`, rows, layout: 'inspector', actions: [control('anatomy-back', 'Retour', () => { subpage = undefined; })] };
}

/** The selected colonists, in selection order, when this dossier belongs to
 * the selection; otherwise this pawn alone. */
function selectionGroup(world: World, pawn: Pawn): Pawn[] {
  if (!latest.selectedPawnIds.includes(pawn.id)) return [pawn];
  return latest.selectedPawnIds.flatMap(id => { const person = world.pawns.find(candidate => candidate.id === id); return person && isColonist(person) && !person.prisoner ? [person] : []; });
}
/** Core `HealthUtility.GetGeneralConditionLabel` (short): the pane's health gauge. */
function healthCondition(pawn: Pawn): string {
  if (pawn.state === 'dead') return 'Mort';
  if (pawn.state === 'downed') return 'À terre';
  if (pawn.health?.injuries.some(injury => injury.scar === undefined)) return 'Blessé';
  return 'En bonne santé';
}
/** Core `Need_Mood.MoodString`, with the person's own break thresholds. */
function moodString(pawn: Pawn, thresholds: readonly [number, number, number]): string {
  if (pawn.mental?.crisis) return 'Crise mentale';
  const extreme = thresholds[2], minor = thresholds[0], mood = pawn.mood;
  return mood < extreme ? 'Au bord de la crise' : mood < extreme + 5 ? 'Sur les nerfs' : mood < minor ? 'Stressé' : mood < 65 ? 'Neutre' : mood < 90 ? 'Content' : 'Heureux';
}
/** The Bio card of Core `CharacterCardUtility`: name, « genre, âge » and the
 * faction chip, stories in chips at x 90, traits and incapacities in chips, the
 * twelve skills. Every detail that is not drawn is in a tooltip (Core 2.5). */
function bioCard(world: World, pawn: Pawn, sex: 'male' | 'female', colonist: boolean): NativeBioCard {
  const bio = pawn.age ? biologicalYears(pawn.age) : undefined, chrono = pawn.age ? chronologicalYears(pawn.age) : undefined;
  const description = { label: `${sex === 'female' ? 'Femme' : 'Homme'}${bio !== undefined ? `, ${bio} ans${chrono !== bio ? ` (${chrono})` : ''}` : ''}`, hint: bio !== undefined ? `Âge biologique : ${bio} ans. Âge chronologique : ${chrono} ans.` : 'Âge non renseigné.' };
  const registry = world.worldFactions, own = colonist ? registry?.factions.find(faction => faction.id === registry.playerFactionId) : undefined;
  // Core `pawn.Faction != null && !Faction.Hidden`: the colony's own faction is a chip too; a world saved before the faction registry shows it as « Colonie ».
  const colonyName = own?.name ?? (colonist ? 'Colonie' : undefined);
  const faction = colonyName ? { id: 'bio-faction', label: colonyName, hint: `Faction\n\n${pawn.name} appartient à ${colonyName}, votre colonie.\n\nCliquer pour ouvrir les factions.`, onActivate: () => owner.openFactions?.() } : undefined;
  const stories = backgroundInspectionRows(pawn, sex).map((story, index) => ({ phase: story.phase, chip: { id: index ? 'adulthood' : 'childhood', label: story.label, hint: tooltipText(story.tooltip) } }));
  const traits = (pawn.traits ?? []).map(trait => ({ id: `trait-${trait}`, label: traitLabel(trait, sex), hint: traitTooltip(trait, { name: pawn.name, sex }) }));
  const incapable = backgroundRestrictionRows(pawn).map((restriction, index) => ({ id: `refusal-${index}`, label: restriction.label, hint: restriction.reason }));
  const traitsHint = `Effets du profil : apprentissage général ${pct(globalLearningFactor(pawn))}. Risque de crise sous ${breakThresholds(pawn).map(value => Number(value.toFixed(2))).join(' / ')} % d’humeur (mineur / majeur / extrême).${traitProfile361(pawn)}`;
  const skills = BACKGROUND_SKILL_IDS.map(skill => {
    const record = skill === 'mining' ? miningSkill(pawn) : skill === 'plants' ? plantSkill(pawn) : pawn.skills[skill] ?? { level: 0, xp: 0, dailyXp: 0, passion: 0 as const }, reason = backgroundSkillRefusal(pawn, skill);
    const effects = skill === 'construction' ? `Vitesse ${pct(constructionSpeed(pawn))} avant lumière.` : skill === 'mining' ? `Vitesse ${pct(miningWorkSpeed(pawn))} avant lumière · Rendement minéral ${pct(miningYield(pawn))}, pondéré par les dégâts de chaque coup.` : skill === 'plants' ? `Travail ${pct(plantWorkSpeed(pawn))} avant lumière · Réussite ${pct(Math.min(1, plantHarvestYield(pawn)))} · Bonus de rendement ${pct(Math.max(0, plantHarvestYield(pawn) - 1))}. Les arbres ne subissent pas d’échec de récolte.` : skill === 'cooking' ? `Cuisine ${pct(cookingSpeed(pawn))} · Boucherie ${pct(butcherySpeed(pawn))} · Rendement de boucherie ${pct(butcheryEfficiency(pawn))}.` : skill === 'medicine' ? `Vitesse de soins ${pct(medicalTendSpeed(pawn))} avant lumière · Qualité de base ${pct(medicalTendQuality(pawn))}, puis médicament, lit et aléa.` : skill === 'social' ? `Impact social ${pct(socialImpact(pawn))}.` : skill === 'crafting' ? 'Influe sur la qualité de confection, sans accélérer la taille de pierre.' : skill === 'artistic' ? 'Détermine la qualité des sculptures, sans accélérer leur travail.' : skill === 'intellectual' ? 'Recherche et synthèse des médicaments.' : skill === 'animals' ? 'Apprivoisement, dressage et entretien ; les exigences dépendent de l’espèce et du travail.' : skill === 'shooting' ? 'Précision avec les armes à distance, après capacités et conditions du tir.' : 'Combat au contact, après capacités et conditions du combat.';
    const passion = record.passion === 2 ? 'Passion brûlante' : record.passion === 1 ? 'Passion' : 'Sans passion';
    const xp = `${(record.xp / XP_SCALE).toFixed(1)} / ${xpRequired(record.level) / XP_SCALE} XP`;
    const hint = `${skillLabels[skill]} ${record.level}/20 · ${passion}. ${reason ? `${reason} Le niveau enregistré est conservé ; cette compétence n’apprend pas et n’oublie pas.` : effects} Expérience du niveau : ${xp} · ${pct(Math.max(0, record.xp / xpRequired(record.level)))} du niveau. Aujourd’hui ${(record.dailyXp / XP_SCALE).toFixed(1)} / 4 000 XP avant saturation. Apprentissage : ${reason ? 'Indisponible' : pct(learningFactor(record, pawn))}${record.dailyXp > 4000 * XP_SCALE ? ' (saturation quotidienne)' : ''}.`;
    return { id: `skill-${skill}`, label: skillLabels[skill]!, level: record.level, passion: record.passion, disabled: !!reason, hint };
  });
  const buttons:NativeControl[]=[];
  if(Number(world.schemaVersion)>=378&&pawn.state!=='dead'&&!pawn.health?.death){
    const open=(kind:'rename'|'banish')=>{const session=createPawnIdentityDialog378(latest,pawn,kind,owner,()=>{identityDialog378=undefined;repaint();},repaint,()=>identityDialog378===session);identityDialog378=session;};
    if(colonist&&!pawn.visitor)buttons.push(control('pawn-banish','Bannir',()=>open('banish'),!!pawnBanishRefusal378(world,pawn),false,pawnBanishRefusal378(world,pawn)??'Bannir ce colon de la colonie…'));
    if(isColonist(pawn))buttons.push(control('pawn-rename','Renommer',()=>open('rename'),false,false,'Modifier le surnom et le titre de ce colon.'));
    // Schema 616: CharacterCardUtility's ExecuteColonist toggle for a guilty free colonist.
    if(colonist&&!pawn.visitor&&!guiltyExecutionRefusal616(world,pawn)){const marked=awaitingExecution616(pawn);buttons.push(control('pawn-execute-guilty616',marked?'Ne plus exécuter':'Exécuter',()=>send({type:'pawn-execute-guilty616',pawnId:pawn.id,enabled:!marked}),false,marked,marked?`${pawn.name} est désigné pour être exécuté par un geôlier capable de violence. Cliquer pour annuler l’ordre.`:`Ordonner l’exécution de ${pawn.name}, coupable. Un geôlier capable de violence s’en chargera ; ses compagnons auront le souvenir d’une exécution justifiée (−2).`));}
  }
  if(pawn.identity378?.title&&stories.length){const at=stories.length-1;stories[at]={...stories[at]!,chip:{...stories[at]!.chip,label:pawn.identity378.title,hint:`${pawn.identity378.title}\n\n${stories[at]!.chip.hint}`}};}
  return { name: pawn.name,buttons, description, faction, stories, traits, traitsHint, incapable, skills };
}
/** Core `ITab_Pawn_Gear.TryDrawOverallArmor`: the worn pieces' ratings (halved
 * and capped at 1) weighted by each part's coverage, doubled, at most 200 %. */
function overallArmor(pieces: readonly MaterialPile[]): Record<'sharp' | 'blunt' | 'heat', number> {
  const result = { sharp: 0, blunt: 0, heat: 0 }, armored = pieces.map(piece => armorPiece(piece));
  for (const kind of ['sharp', 'blunt', 'heat'] as const) {
    let sum = 0;
    HUMAN_BODY.forEach((part, index) => { let through = 1; for (const piece of armored) if (piece.coverage.parts.includes(part.id)) through *= 1 - Math.min(1, Math.max(0, piece.ratings[kind] / 2)); sum += BODY_COVERAGE[index]! * (1 - through); });
    result[kind] = Math.min(2, Math.max(0, sum * 2));
  }
  return result;
}
function pawnPage(world: World, pawn: Pawn): NativePage {
  const colonist = isColonist(pawn) && !pawn.prisoner, alive = pawn.state !== 'dead';
  if (activeTab&&!tabs.some(([tab])=>tab===activeTab&& (tab!=='prisoner'||!!pawn.prisoner))) activeTab=null;
  // Core `OpenTabType` is a class: a tab this person does not have stays remembered but shows nothing.
  const pawnTab: Tab | null = tabs.some(([tab]) => tab === activeTab) ? activeTab as Tab : null;
  const sex = appearanceOf(pawn, world.seed).sex, status = pawn.prisoner ? 'Prisonnier' : colonist ? 'Colon' : isWildHuman470(pawn) ? 'Personne sauvage' : pawn.visitor ? 'Visiteur' : pawn.podRescue ? 'Naufragé' : 'Hors-la-loi';
  // Core InterfaceToggleTab: clicking the open tab closes it.
  const rows: NativeRow[] = [{ id: 'pawn-tabs', label: '', region:'navigation', compact: true, controls: tabs.filter(([tab]) => tab !== 'prisoner' || pawn.prisoner).map(([tab, label]) => control(`pawn-tab-${tab}`, label, () => { setNativeInspectorTab(activeTab === tab ? 'none' : tab); }, false, activeTab === tab, tabHints[tab])) }];
  // The inspect pane (Core InspectPaneFiller): health, mood, timetable and
  // allowed-area gauges, then the inspect lines.
  const thresholds = breakThresholds(pawn), crises = Object.values(MENTAL_CRISIS_CATALOG).map(crisis => crisis.label.toLocaleLowerCase('fr-FR')).join(', ');
  const moodTip = `Humeur ${Math.round(pawn.mood)} %. ${thresholds.map((value, index) => `${['Risque mineur', 'Risque majeur', 'Risque extrême'][index]} : ${value.toFixed(1)} %`).join(' · ')}. Le risque ne déclenche pas une crise immédiatement. Crises disponibles : ${crises}.`;
  const gauges: NonNullable<NativeRow['gauges']>[number][] = [{ id: 'health', label: healthCondition(pawn), fill: pawn.health ? summaryHealthPercent(pawn.health) : 1, color: '#bdb39c', hint: `Santé générale ${pct(pawn.health ? summaryHealthPercent(pawn.health) : 1)} · ${healthCondition(pawn)}. Le détail est dans l’onglet Santé.` }];
  if (alive) gauges.push({ id: 'mood', label: moodString(pawn, thresholds), fill: pawn.mood / 100, color: '#9fc4bc', hint: moodTip });
  if (colonist && alive) {
    const assignment = assignmentAt(world, pawn);
    gauges.push({ id: 'schedule', label: scheduleLabels[assignment], fill: 1, color: scheduleColors[assignment], hint: `Planning de l’heure actuelle : ${scheduleLabels[assignment]}. Le Planning règle les 24 heures.` });
    const area = world.allowedAreas?.find(entry => entry.id === pawn.allowedAreaId), areaChoice = choices('pawn-area', 'Zone autorisée', area?.id ?? -1, [-1, ...(world.allowedAreas ?? []).map(entry => entry.id)], areaId => send({ type: 'assign-allowed-area', pawnId: pawn.id, areaId: areaId < 0 ? null : areaId }), areaId => areaId < 0 ? 'Sans restriction' : world.allowedAreas?.find(entry => entry.id === areaId)?.label ?? 'Zone', !alive);
    gauges.push({ id: 'area', label: areaChoice.value!, fill: 1, color: area ? `#${area.color.toString(16).padStart(6, '0')}` : '#b9ad96', hint: 'Zone autorisée : cliquer pour la changer. Les zones se gèrent dans Assignations.', select: areaChoice.controls![0]!.select });
  }
  // Schema 660: Gizmo_EnergyShieldStatus, the charge of the shield belt a
  // colonist wears, while that colonist alone is selected.
  const shield660 = colonist && alive ? shieldGauge660(world, pawn) : undefined; if (shield660) gauges.push(shield660);
  rows.push({ id: 'pawn-gauges', label: '', inspectPane: true, gauges });
  if (!colonist) rows.push({ ...row('pawn-status', '', status), inspectPane: true });
  const activity=owner.pawnActivity?.(pawn.id) || coupleActivity285(world, pawn)?.label || specificWorkActivity(world, pawn) || queryPawnStatus(world, pawn).reason;
  const activityInk:NativeRow['inspectInk']=pawn.state==='dead'||pawn.state==='downed'||pawn.mental?.crisis?'negative':pawn.state==='hungry'||pawn.draft?'painSevere':activity==='Inoccupé'||pawn.state==='idle'?'subtle':pawn.state==='sleeping'||pawn.state==='resting'||pawn.state==='recreating'?'royal':pawn.state==='eating'?'positive':'activity';
  rows.push({ ...row('pawn-action', '', activity),emphasis:activityInk==='subtle'?'muted':'normal',inspectPane:true,inspectInk:activityInk });
  // Schema 360: Core's Pawn.GetInspectString shows the inspiration and its time left.
  const inspiration360 = inspirationInspectLine360(world, pawn); if (inspiration360) rows.push({ ...row('pawn-inspiration', inspiration360.label, inspiration360.value, inspiration360.hint), inspectPane: true });
  // Schema 613: Core MainTabWindow_Inspect and ITab_Pawn_Visitor show the guilt and its time left.
  const guilt613 = guiltInspectLine613(world, pawn); if (guilt613) rows.push({ ...row('pawn-guilt', guilt613.label, guilt613.value, guilt613.hint), inspectPane: true });
  if (colonist && alive) {const queue=queuedOrderLabels378(world,pawn);rows.push({ ...row('pawn-orders', 'Ordres', `${pawn.orders.active !== null||isForcedPersonalAnimalOrder378(pawn) ? 'Travail imposé · ' : ''}${queue.length} en file`),...queue.length?{detail:queue.join(' → ')}:{}, inspectPane: true });}
  if (pawnTab === 'bio') {
    rows.push({ id: 'bio-card', label: '', bio: bioCard(world, pawn, sex, colonist) });
  } else if (pawnTab === 'needs') {
    const tab: NativeRow[] = [];
    tab.push(heading('needs', 'Besoins'));
    for (const [key, label] of [['hunger', 'Nourriture'], ['rest', 'Sommeil'], ['beauty', 'Beauté'], ['comfort', 'Confort']] as const) tab.push(alive ? meterRow(`need-${key}`, label, pawn[key], 100, `${needHelp[key]} Repères de la jauge : ${NEED_THRESHOLDS[key].map(value => `${value} %`).join(' · ')}.`, `${Math.round(pawn[key])} %`) : row(`need-${key}`, label, '—', 'Décédé · Dossier arrêté au décès.'));
    // Schema 359: Core's outdoors need (colonists and prisoners), stepped at each need interval.
    if (isOutdoors359(world.schemaVersion) && outdoorsNeedApplies359(pawn)) {
      const air = outdoorsLevel359(pawn) * 100;
      tab.push(alive ? meterRow('need-outdoors', 'Plein air', air, 100, `Le besoin de voir le ciel. À l’intérieur, il baisse de 32 points par jour sous un toit construit ou de roche mince, sans descendre sous 20 %, et de 45 points par jour sous la roche épaisse d’une montagne, jusqu’à 0. Dehors à ciel ouvert, il se remplit en trois heures ; dehors sous un toit, en une journée (sous la roche épaisse, il baisse de 40 points par jour jusqu’à 20 %) ; sur une case sans toit d’une pièce fermée, en moins de cinq heures. Une pièce qui touche le bord de la carte, ou dont au moins un quart du sol est sans toit, compte comme l’extérieur. Au lit, éveillé, la baisse est cinq fois plus lente ; pendant le sommeil, le besoin reste figé. En caravane, il se remplit comme à ciel ouvert. À 80 % ou moins : envie de prendre l’air (−1) ; à 60 % ou moins : enfermé à l’intérieur (−3) ; à 40 % ou moins : syndrome de la cabane (−5) ; sous 20 % : prisonnier sous terre (−7) ; à 5 % ou moins : enseveli sous terre (−9). Les prisonniers ont ce besoin, sans ces pensées. Repères de la jauge : 5 · 20 · 40 · 60 · 80 %.`, `${Math.round(air)} %`) : row('need-outdoors', 'Plein air', '—', 'Décédé · Dossier arrêté au décès.'));
    }
    // Schema 362: Core's indoors need of an undergrounder (colonists and prisoners).
    if (isTraitLinks362(world.schemaVersion) && indoorsNeedApplies362(pawn)) {
      const inside = indoorsLevel362(pawn) * 100;
      tab.push(alive ? meterRow('need-indoors', 'Intérieur', inside, 100, `Le besoin d’un souterrain de se sentir à l’abri des murs et d’un toit. À l’intérieur, il se remplit en une demi-journée sous la roche épaisse et en une journée sous un toit construit ou de roche mince ; il ne bouge pas dans une pièce sans toit ni dehors sous la roche épaisse. Dehors, sans toit ou sous un toit mince, il baisse de 25 points par jour, comme en caravane. Pendant le sommeil, il reste figé. À 80 % ou moins : un peu trop dehors (−1) ; 60 % : trop longtemps dehors (−3) ; 40 % : dehors bien trop longtemps (−5) ; 20 % : perdu dans les grands espaces (−7) ; 5 % ou moins : écrasé par le ciel (−8). Les prisonniers ont ce besoin, sans ces pensées. Repères de la jauge : 5 · 20 · 40 · 60 · 80 %.`, `${Math.round(inside)} %`) : row('need-indoors', 'Intérieur', '—', 'Décédé · Dossier arrêté au décès.'));
    }
    if (world.schemaVersion >= 392 && chemicalDesireApplies392(pawn) && chemicalDesireDegree392(pawn)) {
      const desire = chemicalDesireLevel392(pawn) * 100;
      tab.push(alive ? meterRow('need-chemical-desire', 'Besoin chimique', desire, 100, 'L’envie générale de consommer des drogues agit sur l’humeur. La bière et l’ambroisie la satisfont. Ce besoin s’arrête de baisser pendant le sommeil.', `${Math.round(desire)} %`) : row('need-chemical-desire', 'Besoin chimique', '—'));
    }
    // Schema 345: Core's room size need (colonists and prisoners), sampled at each need interval.
    if (isMoodBasics345(world.schemaVersion) && roomSizeAdmitted345(pawn)) {
      const space = roomSizeLevel345(pawn) * 100;
      tab.push(alive ? meterRow('need-room-size', 'Espace', space, 100, `Surface de la pièce perçue autour de ce colon, dans un rayon d’environ huit cases ; dehors, le besoin remonte vers 100 %. Le niveau rejoint la valeur de la pièce actuelle à raison de 90 points par heure et reste figé pendant le sommeil. Dans une pièce intérieure, éveillé : sous 1 % intérieur confiné (−10), sous 30 % intérieur exigu (−5), à partir de 70 % intérieur spacieux (+5). Repères de la jauge : 1 · 30 · 70 %.`, `${Math.round(space)} %`) : row('need-room-size', 'Espace', '—', 'Décédé · Dossier arrêté au décès.'));
    }
    tab.push(alive ? meterRow('recreation-level', 'Loisirs', pawn.recreation.level, 100, 'Sous 30 % : manque de loisirs ; sous 15 % : manque important ; sous 1 % : privation. À partir de 70 et 85 % : loisirs satisfaisants. Varier les activités évite la lassitude. Une famille lassante redevient intéressante sous 30 %. Repères de la jauge : 15 · 30 · 70 · 85 %.', `${pawn.recreation.level.toFixed(1)} %`) : row('recreation-level', 'Loisirs', '—'));
    const recreationLabels = { reading:'Lecture', solitary: 'Détente solitaire', dexterity: 'Dextérité', cerebral: 'Jeux cérébraux', social: 'Loisirs sociaux', television: 'Télévision', chemical: 'Consommation de boissons' };
    const pleasure = tab.find(entry => entry.id === 'recreation-level')!;
    pleasure.hint = (pleasure.hint ?? 'Décédé · Dossier arrêté au décès.') + ` La lassitude diminue de ${Math.round((colonyExpectation(world, pawn)?.joyToleranceDropPerDay ?? .18) * 100)} points par jour éveillé. Effet sur l’humeur : ${alive ? signed(recreationMood(pawn.recreation.level)) : '—'}. ` + [...RECREATION_KINDS, 'chemical' as const,...(Number(world.schemaVersion)===295||(Number(world.schemaVersion)===296||isCorePhysicalSchema297(Number(world.schemaVersion))))?['reading' as const]:[]].filter(kind => kind==='reading'||pawn.recreation.tolerance[kind] !== undefined).map(kind => `${recreationLabels[kind]} : ${(pawn.recreation.tolerance[kind]??0).toFixed(1)} %${pawn.recreation.bored[kind] ? ' · lassé' : ''}`).join(' · ');
    tab.push(heading('thoughts', 'Humeur et pensées'));
    const thoughts = moodThoughts(world, pawn), thresholds = breakThresholds(pawn);
    tab.push(alive ? meterRow('need-mood', 'Humeur', pawn.mood, 100, `L’humeur évolue progressivement vers la somme des pensées. Les repères indiquent les seuils de risque de crise mentale. Actuelle : ${pawn.mood.toFixed(1)} %. Cible : ${moodTarget(thoughts).toFixed(1)} %. ${thresholds.map((value, index) => `${['Risque mineur', 'Risque majeur', 'Risque extrême'][index]} : ${value.toFixed(1)} %`).join(' · ')}.`, `${Math.round(pawn.mood)} %`) : row('need-mood', 'Humeur', '—'));

    if (inspiration360) tab.push(row('mood-inspiration', inspiration360.label, inspiration360.value, inspiration360.hint));
    const crisis = alive && mentalCrisisView(world, pawn, structure => buildingLabels[structure.kind]);
    if (crisis) tab.push(row('mood-crisis', crisis.label, crisis.activity, `${crisis.description}${crisis.target ? ` Cible : ${crisis.target.label} (${crisis.target.cell.x}, ${crisis.target.cell.z}).` : ''} Les événements confirmés sont conservés dans le journal.`));
    thoughts.filter(thought => thought.offset !== 0).sort((a, b) => b.offset - a.offset).forEach(thought => tab.push(row(`thought-${thought.id}`, thought.label, signed(thought.offset), `${thought.description}${thought.expiresAt !== undefined ? ` · encore ${Math.ceil((thought.expiresAt - world.tick) / 250)} h` : ''} · Effet sur l’humeur : ${signed(thought.offset)}`)));
    if (pawn.recreation.task) tab.push(row('recreation-task', 'Loisir engagé', ({ skygaze: 'Observer le ciel', 'use-telescope': 'Observer au télescope', horseshoes: 'Fer à cheval', chess: 'Échecs', 'social-relax': 'Détente sociale', 'visit-sick': 'Visite à un malade', 'watch-television': 'Télévision', party: 'Fête collective', read:'Lecture', hoopstone:'Lancer de pierres', billiards:'Billard', 'game-of-ur':'Jeu royal d’Ur', poker:'Poker', 'view-art':'Contemplation d’une œuvre d’art', 'go-for-walk':'Promenade', 'visit-grave':'Recueillement sur une tombe', 'build-snowman':'Construction d’un bonhomme de neige' })[pawn.recreation.task.activity], pawn.recreation.task.activity==='read'?queryPawnStatus(world,pawn).reason:pawn.recreation.task.phase === 'travel' ? 'Rejoint le lieu' : 'Sur place'));
    const party = world.party292?.active, participation = party?.members.find(member => member.pawnId === pawn.id);
    if (party && (participation || party.organizerId === pawn.id)) tab.push(row('party-participation', party.organizerId === pawn.id ? 'Organise la fête collective' : 'Participe à la fête collective', `${((participation?.presentCore ?? 0) / 2500).toFixed(2)} h de présence réelle`, `Lieu ${party.site.x}, ${party.site.z}`));
    rows.push({ id: 'tab-card', label: '', card: needsSpec(world, pawn, alive, tab, thoughts, thresholds) });
  } else if (pawnTab === 'health') {
    const health = pawn.health, careful = isCarePatient(pawn) && alive;
    const operationsAvailable = careful && (colonist || !!pawn.prisoner && world.schemaVersion >= 280);
    if (!operationsAvailable) healthPane = 'overview';
    const overviewTab = control('health-overview', 'Vue d’ensemble', () => { healthPane = 'overview'; resetCardScroll(); }, false, healthPane === 'overview', 'Capacités, lésions et politique de soins.');
    const operationsTab = operationsAvailable ? control('health-operations', `Opérations${pawn.surgeryRequest ? ' (1)' : ''}`, () => { healthPane = 'operations'; resetCardScroll(); }, false, healthPane === 'operations', 'Demandes, pose et retrait de prothèses ; risques et conditions opératoires.') : undefined;
    const records = bodyRows(health);
    if(pawn.body?.consumedParts382)for(const m of pawn.body.consumedParts382)records.push(row(`missing-${m.part}`,BODY_PARTS[m.part].label,'Partie consommée après le décès','Absence physique observée ; le dossier clinique reste arrêté au moment du décès.'));
    for (const injury of health?.injuries ?? []) { const entry = records.find(entry => entry.id === `injury-${injury.id}`); if (entry) entry.hint = `${entry.hint ?? ''} · ${tooltipText(healthPartTooltip(pawn, injury.part))} · Saignement ${pct(injuryBleed(health!, injury))}/jour.`; }
    const clinical = pawn.state === 'dead' ? 'Décédé · Dossier conservé' : pawn.state === 'downed' ? 'À terre' : health?.flu?.severity || health?.immuneDiseases?.malaria?.severity || health?.immuneDiseases?.plague?.severity || health?.immuneDiseases?.['sleeping-sickness']?.severity || health?.immuneDiseases?.['animal-flu']?.severity || health?.immuneDiseases?.['animal-plague']?.severity || health?.immuneDiseases?.['scaria-infection']?.severity || health?.scaria261 || health?.parasites306 || health?.mechanites307 || health?.lungRot632 || (health?.cryptosleepSickness?.remainingCore ?? 0) > 0 ? 'Malade' : 'Mobile';
    const settings: HealthSettingSpec[] = [];
    if (careful) {
      const food = choices('medical-food', 'Régime alimentaire', pawn.foodPolicyId, world.foodPolicies.map(policy => policy.id), policyId => send({ type: 'food-policy-assign', pawnId: pawn.id, policyId }), id => world.foodPolicies.find(policy => policy.id === id)?.name ?? String(id)).controls![0]!;
      const care = nativeMedicalCare('medical-care',medicalCare(pawn),care=>send({type:'medical-care',pawnId:pawn.id,care}));
      settings.push({ id: 'food', label: 'Aliments :', kind: 'select', value: food.label, control: food, hint: 'Choisir les aliments autorisés. Modifier un régime dans Assignations modifie tous ses utilisateurs. Le régime ne change pas les ingrédients de cuisine.' },
        { id: 'care', label: 'Médicaments :', kind: 'select', value: care.label, control: care, hint: 'Détermine les soins autorisés et la meilleure catégorie de médicament que les médecins peuvent utiliser. Les doses sont consommées pendant les soins.' });
      if (colonist) { const tend = booleanRow('self-tend', 'Se soigner soi-même', !!pawn.selfTend, enabled => send({ type: 'self-tend-policy', pawnId: pawn.id, enabled })).controls![0]!; settings.push({ id: 'self-tend', label: 'Auto-soins :', kind: 'check', on: !!pawn.selfTend, control: tend, hint: 'Un colon peut se soigner lui-même, moins bien qu’un médecin. Cocher pour l’autoriser.' }); }
    }
    const pain = painLabel(health ? medicalPain(health) : 0);
    const painRow = records.find(entry => entry.id === 'pain');
    const painHint = [`Niveau de douleur : ${pct(health ? medicalPain(health) : 0)}`, painRow?.hint ?? '', `État clinique : ${clinical}. Les capacités actuelles ci-contre comprennent les lésions, les parties perdues, la douleur et les affections réellement présentes.`,
      health?.infections?.cases.length ? 'Infection : la gravité et l’immunité progressent séparément. Soins, qualité des médicaments et repos influencent leur évolution. Une amputation retire définitivement un membre directement infecté ; son résultat opératoire reste soumis aux règles cliniques.' : '',
      pawn.surgeryRequest ? 'Risques opératoires : un lit, un médecin, l’accès au chevet et les médicaments autorisés restent nécessaires. Une opération peut échouer et blesser. Annuler ne restitue ni une dose déjà administrée ni l’état avant anesthésie.' : ''].filter(Boolean).join('\n\n');
    const capacities = alive ? capacitySpecs(Object.entries(pawnBody(pawn).capacities), key => capacityLabels[key] ?? key, key => tooltipText(healthCapacityTooltip(pawn, key as Parameters<typeof healthCapacityTooltip>[1]))) : [];
    const anatomy = (key: string) => control(`anatomy-${key}`, 'Anatomie', () => { subpage = { kind: 'anatomy', pawnId: pawn.id }; }, false, false, 'Parties et lésions détaillées');
    const entries = healthEntries(records, {
      injury: id => { const injury = health?.injuries.find(entry => entry.id === id); return injury ? { part: injury.part, bleeding: injuryBleed(health!, injury) > 0, tended: injury.tended !== undefined } : undefined; },
      missing: part => health?.missing.find(entry => entry.part === part),
      infectionPart: index => health?.infections?.cases[index]?.part??undefined,
      part: part => {
        const id = part as BodyPartId, missing = humanConsumedPartAbsent382(pawn,id)||!!health && partMissing(health, id), fraction = health && !missing ? remainingPartHealth(health, id) / HP_UNIT / BODY_PARTS[id].hp : 1;
        return { label: BODY_PARTS[id].label, hint: tooltipText(healthPartTooltip(pawn, id)), ink: missing ? NATIVE_INK.red : fraction < .5 ? NATIVE_INK.painSevere : fraction < 1 - 1e-6 ? NATIVE_INK.painMedium : NATIVE_INK.text, info: anatomy(part) };
      },
      whole: () => anatomy('whole'),
    });
    const bleedTotal = health ? health.injuries.reduce((sum, injury) => sum + injuryBleed(health, injury), 0) : 0;
    let operations: HealthOperationsSpec | undefined;
    if (healthPane === 'operations' && operationsAvailable) {
      const requests: { id: string; label: string; hint: string; control: NativeControl; reason: string | undefined }[] = [];
      if (!pawn.surgeryRequest) {
        if(world.schemaVersion>=458)for(const operation of COMMON_SURGERIES_458){
          const reason=surgeryRequestReason(pawn,'torso',{version:world.schemaVersion,common458:operation});
          requests.push({id:`common-${operation}`,label:commonSurgeryLabel458(operation),reason,hint:reason??(operation==='anesthetize'?'Une dose autorisée administrée au chevet. L’anesthésie se dissipe ensuite naturellement.':'Une dose autorisée et une intervention au chevet, sous anesthésie. Le décès du patient peut affecter la colonie et sa faction.'),control:command(`common-${operation}`,'Demander cette opération',{type:'surgery-common',pawnId:pawn.id,part:'torso',operation},!!reason)});
        }
        if(world.schemaVersion>=460&&pawn.health)for(const condition of excisableCarcinomas460(pawn.health)){
          const reason=surgeryRequestReason(pawn,condition.part,{version:world.schemaVersion,exciseCarcinoma460:{conditionId:condition.id}});
          requests.push({id:`excise-carcinoma-${condition.part}`,label:`Retirer le carcinome · ${BODY_PARTS[condition.part].label}`,reason,hint:reason??'Médecine 10, quatre médicaments industriels ou meilleurs et intervention sous anesthésie. Le carcinome est retiré en conservant l’organe. Un quart des échecs entraînent le décès.',control:command(`excise-carcinoma-${condition.part}`,'Demander l’exérèse',{type:'surgery-excise-carcinoma',pawnId:pawn.id,part:condition.part,conditionId:condition.id},!!reason)});
        }
        if(world.schemaVersion>=425&&pawn.health?.scaria261){const reason=surgeryRequestReason(pawn,'torso',{version:world.schemaVersion,cureScaria425:true});requests.push({id:'cure-scaria',label:'Gu\u00e9rir la scaria',reason,hint:reason??'M\u00e9decine 8, 3 m\u00e9dicaments industriels ou meilleurs et patient \u00e0 terre install\u00e9 au lit. Risque d\u2019\u00e9chec op\u00e9ratoire.',control:command('cure-scaria','Demander',{type:'surgery-cure-scaria',pawnId:pawn.id,part:'torso'},!!reason)});}
        if(world.schemaVersion>=459)for(const option of generalRemovalOptions459(pawn.health,world.schemaVersion)){
          const reason=generalRemovalRequestReason459(pawn,option.part,world.schemaVersion),label=`${option.label} (${BODY_PARTS[option.part].label})`;
          requests.push({id:`remove-part-${option.part}`,label,reason,hint:reason??'Retrait irréversible sous anesthésie : une dose autorisée, un lit et un médecin. Risques : échec opératoire, lésions ou décès. Les parties récupérables sont déposées près du médecin.',control:command(`remove-part-${option.part}`,'Demander le retrait',{type:'surgery-remove-part',pawnId:pawn.id,part:option.part},!!reason)});
        }
        if(world.schemaVersion<459)for (const part of SURGICAL_LIMBS) { const reason = surgeryRequestReason(pawn, part, { version: world.schemaVersion }); requests.push({ id: `amputate-${part}`, label: `Amputer (${BODY_PARTS[part].label})`, reason, hint: `${reason ?? 'Retire définitivement ce membre directement infecté et ses parties dépendantes. Continuer les soins et attendre l’immunité reste possible.'} Préparation : lit, médecin et une dose autorisée. Risques : échec opératoire et lésions. Après annulation : anesthésie et dose déjà administrée conservées.`, control: command(`request-amputation-${part}`, 'Demander', { type: 'surgery-request', pawnId: pawn.id, part }, !!reason) }); }
        for (const [kind, rule] of Object.entries(ARTIFICIAL_PARTS) as [ArtificialPartKind, typeof ARTIFICIAL_PARTS[ArtificialPartKind]][]) if (artificialPartAvailable273(kind, world.schemaVersion)) for (const part of rule.sites) { const reason = surgeryInstallRequestReason(pawn, part, kind, { version: world.schemaVersion }); requests.push({ id: `implant-${kind}-${part}`, label: `${isOrgan405(kind)?'Transplanter ':''}${rule.label} (${BODY_PARTS[part].label})`, reason, hint: `${reason ?? (isNonReplacingImplant405(kind)?'Ajoute un implant à cette partie.':'Pose cette prothèse à la place du membre ou de sa prothèse actuelle. La fonction reste partielle et l’opération peut échouer.')} Efficacité ${pct(rule.efficiency)} · Médecine ${rule.medicineSkill}. Préparation : ${artificialPartPreparation555(kind, item => ITEM_DEFINITIONS[item].label)}. Patient installé au lit, chevet accessible et anesthésie. Risques : échec opératoire et lésions ; aucun résultat garanti.`, control: command(`request-${kind}-${part}`, 'Demander la pose', { type: 'surgery-install', pawnId: pawn.id, part, implant: kind }, !!reason) }); }
        if(world.schemaVersion>=405&&world.schemaVersion<459)for(const organ of ['heart','lung','kidney','liver'] as const)for(const part of MEDICAL_PARTS_405[organ].sites as readonly OrganSite405[]){
          const reason=surgeryRequestReason(pawn,part,{version:world.schemaVersion,harvest405:true});
          requests.push({id:`harvest-${part}`,label:`Prélever (${BODY_PARTS[part].label})`,reason,hint:reason??'Une dose de médicament. Le prélèvement d’un organe vital peut être mortel.',control:command(`harvest-${part}`,'Demander le prélèvement',{type:'surgery-harvest',pawnId:pawn.id,part},!!reason)});
        }
        for (const part of pawn.health?.artificialParts ?? []) { if((world.schemaVersion>=459||isNonReplacingImplant405(part.kind))&&part.kind!=='painstopper')continue; const reason = surgeryRemoveRequestReason273(pawn, part.part, part.kind, { version: world.schemaVersion }); requests.push({ id: `remove-prosthetic-${part.part}`, label: `Retirer ${ARTIFICIAL_PARTS[part.kind].label.toLocaleLowerCase('fr-FR')} (${BODY_PARTS[part.part].label})`, reason, hint: reason ?? 'Une dose autorisée, un lit et un médecin. En cas de réussite, la même sorte de prothèse est récupérée au sol ; le membre redevient absent. Risque d’échec opératoire.', control: command(`remove-${part.part}`, 'Demander le retrait', { type: 'surgery-remove-prosthetic', pawnId: pawn.id, part: part.part, ...(part.kind==='painstopper'?{implant:part.kind}:{}) }, !!reason) }); }
      }
      const add: NativeControl | undefined = requests.length ? { ...control('surgery-add', 'Ajouter une opération…', () => undefined, false, false, 'Demander une opération : le médecin la fait au lit médical, avec les médicaments autorisés.'), select: { value: '', options: requests.map(request => ({ value: request.id, label: request.reason ? `${request.label} (${request.reason})` : request.label, hint: request.hint, disabled: !!request.control.disabled })), onChange: async value => { await requests.find(request => request.id === value)?.control.onActivate(); } } } : undefined;
      operations = { note: 'Lit, médecin et médicaments autorisés requis.', empty: requests.length ? 'Aucune opération demandée.' : 'Aucune opération disponible pour ce patient.', add,
        request: pawn.surgeryRequest ? { label: `Opération demandée : ${healthSurgeryView(pawn, world).status}`, hint: pawn.surgeryRequest.common458==='anesthetize'?'Une dose autorisée est administrée au chevet. L’anesthésie se dissipe ensuite naturellement.':pawn.surgeryRequest.common458==='euthanize'?'Une dose autorisée et une intervention au chevet, sous anesthésie. Le décès du patient peut affecter la colonie et sa faction.':'Un lit, un médecin, l’accès au chevet et les médicaments autorisés restent nécessaires. Une opération peut échouer et blesser.', cancel: command('surgery-cancel', 'Annuler', { type: 'surgery-cancel', pawnId: pawn.id }, false, false, 'Annule la demande en cours. Les ingrédients déjà consommés restent consommés et l’anesthésie continue à se dissiper.') } : undefined };
    }
    rows.push({ id: 'tab-card', label: '', card: { type: 'health', tab: healthPane, tabs: { overview: overviewTab, operations: operationsTab, operationsLabel: operationsTab?.label ?? 'Opérations' }, settings, pain: alive ? { ...pain, hint: painHint } : undefined, capacities, entries,
      bleed: bleedTotal > .01 ? { text: `Saignement : ${pct(bleedTotal)}/jour`, hint: 'Somme des plaies qui saignent encore. Le traitement des plaies arrête leur saignement ; la récupération du sang reste progressive.' } : undefined, operations, emptyText: '(Aucun problème de santé)' } });
  } else if (pawnTab === 'gear') {
    const primary = equippedWeapon(world, pawn), comfortable = comfortableTemperature(world, pawn), canOrder = colonist && alive;
    const massOf = (pile: MaterialPile) => { const unit = physicalTravelUnitMass(pile, world.schemaVersion); return unit === undefined ? undefined : unit * pile.quantity; };
    const info = (id: number) => control(`item-information-${id}`, 'Informations', () => { subpage = { kind: 'item', itemId: id }; }, false, false, 'Informations sur cet objet');
    const equipment: GearRowSpec[] = primary ? [{ id: `weapon-${primary.id}`, icon:`item-${primary.item}`, label: weaponLabel(primary), grams: massOf(primary), hint: `Arme principale : ${weaponLabel(primary)}`, info: info(primary.id), drop: canOrder ? command('drop-primary', 'Déposer', { type: 'order-equipment', pawnId: pawn.id, itemId: primary.id, action: 'drop', queue: false }, false, false, 'Déposer cette arme') : undefined }] : [];
    const pieces = wornApparel(world, pawn);
    const apparel: GearRowSpec[] = pieces.map(piece => {
      const rating = armorPiece(piece).ratings, insulation = apparelInsulation(piece), label = apparelLabel(piece);
      return { id: `apparel-${piece.id}`, icon:`item-${piece.item}`, label: `${label}${piece.apparel!.forced ? ', imposé' : ''}`, grams: massOf(piece), info: info(piece.id),
        hint: `${label}\n\n${piece.apparel!.hitPoints}/${apparelHitPointsMaximum525(piece)} PV${piece.apparel!.forced ? ' · Port imposé' : ''}\nTranchant ${pct(rating.sharp)} · Contondant ${pct(rating.blunt)} · Chaleur ${pct(rating.heat)}\nIsolation froid ${insulation.cold.toFixed(1)} °C / chaleur ${insulation.heat.toFixed(1)} °C`,
        drop: canOrder ? command(`remove-apparel-${piece.id}`, 'Retirer', { type: 'order-equipment', pawnId: pawn.id, itemId: piece.id, action: 'remove', queue: false }, false, false, 'Retirer ce vêtement') : undefined };
    });
    // Core ITab_Pawn_Gear: a drop button on every inventory row of a colonist or
    // prisoner, an ingest button when the colonist would eat or take the thing.
    const carriedOrders657 = (pile: MaterialPile): Pick<GearRowSpec, 'drop' | 'ingest'> => {
      if (Number(world.schemaVersion) < 657 || pile.owner.type !== 'inventory' || !alive || pawn.state === 'downed' || !(colonist || pawn.prisoner)) return {};
      const name = ITEM_DEFINITIONS[pile.item].label;
      return { drop: command(`drop-carried-${pile.id}`, 'Déposer', { type: 'carried-drop657', pawnId: pawn.id, pileId: pile.id }, false, false, `Déposer : ${name}`),
        ...canOrder && !pawn.prisoner && willIngestCarried657(world, pawn, pile) ? { ingest: command(`ingest-carried-${pile.id}`, 'Consommer', { type: 'order-ingest-carried657', pawnId: pawn.id, pileId: pile.id }, false, false, `Consommer : ${name}`) } : {} };
    };
    const inventory: GearRowSpec[] = world.piles.filter(pile => ['pawn', 'inventory'].includes(pile.owner.type) && 'pawnId' in pile.owner && pile.owner.pawnId === pawn.id).map(pile => ({ id: `inventory-${pile.id}`, icon:`item-${pile.item}`, label: `${pile.book?.title ?? ITEM_DEFINITIONS[pile.item].label}${pile.quantity > 1 ? ` ×${pile.quantity}` : ''}`, grams: massOf(pile), hint: `${pile.book?.title ?? ITEM_DEFINITIONS[pile.item].label} × ${pile.quantity}`, info: info(pile.id), ...carriedOrders657(pile) }));
    for (const packed of world.packed) if (packed.owner.type === 'pawn' && packed.owner.pawnId === pawn.id) inventory.push({ id: `packed-${packed.building.id}`, icon:packed.building.kind, label: `${buildingLabels[packed.building.kind]} (transporté)`, hint: 'Meuble emballé transporté' });
    const carried = (id: string, label: string, value: string | undefined) => inventory.push({ id, icon:'people', label: value ? `${label} : ${value}` : label, hint: label });
    if (pawn.cryptosleepTask?.action === 'carry' && ['carry', 'closing'].includes(pawn.cryptosleepTask.phase)) carried('carried-cryptosleep-patient', 'Patient porté vers un caisson', world.pawns.find(patient => patient.id === pawn.cryptosleepTask?.patientId)?.name ?? 'Patient confirmé');
    if (pawn.shipCasketTask277?.action === 'carry' && ['carry', 'closing'].includes(pawn.shipCasketTask277.phase)) carried('carried-spatial-patient', 'Occupant porté vers un caisson spatial', pawn.shipCasketTask277.patient ? `${pawn.shipCasketTask277.patient.kind === 'human' ? 'Personne' : pawn.shipCasketTask277.patient.kind === 'animal' ? 'Animal' : 'Mécanoïde'} ${pawn.shipCasketTask277.patient.id}` : undefined);
    if (pawn.rescue?.phase === 'carry') carried('carried-rescue', pawn.rescue.hold633 ? 'Personne dans les bras' : pawn.rescue.escort633 ? 'Prisonnier emmené' : pawn.rescue.capture ? 'Personne capturée transportée' : 'Personne secourue transportée', world.pawns.find(patient => patient.id === pawn.rescue?.patientId)?.name);
    if (pawn.animalRescue?.phase === 'carry') carried('carried-animal', pawn.animalRescue.transportPod421 ? 'Animal à embarquer' : 'Animal secouru transporté', String(pawn.animalRescue.animalId));
    const extras: GearSpec['extras'][number][] = [];
    if(canOrder)for(const piece of pieces){
      if(!isUtilityApparel416(piece.item))continue;
      const def=UTILITY_APPAREL_416[piece.item],remaining=piece.apparel?.charges416??0,busy=pawn.utilityApparelJob416;
      const pack=isPackApparel416(piece.item),usable=!!remaining&&(piece.item==='firefoam-pack'||!!pawn.draft);
      const title=piece.item==='firefoam-pack'?'Projeter':piece.item==='smokepop-belt'?'Déployer':'Viser';
      const use=pack?command(`utility-use-${piece.id}`,title,{type:'utility-use',pawnId:pawn.id,itemId:piece.id},!usable)
        :control(`utility-use-${piece.id}`,title,()=>owner.targetUtility416?.(pawn.id,piece.id,isOrbitalTargeter421(piece.item)?'cell':undefined),!usable);
      const action=busy?.itemId===piece.id?command('utility-cancel','Annuler',{type:'utility-cancel',pawnId:pawn.id}):use;
      extras.push({id:`utility-${piece.id}`,label:`${def.label} · ${remaining}/${def.charges}`,control:action,hint:'Charges disponibles. Les lances exigent un colon mobilisé.'});
      if(pack&&!busy&&remaining<def.charges)extras.push({id:`reload-${piece.id}`,label:`Chimiocarburant ×${'chemfuel'in def?def.chemfuel:0}`,
        control:command(`utility-reload-${piece.id}`,'Recharger',{type:'utility-reload',pawnId:pawn.id,itemId:piece.id}),hint:'Le colon rejoint le combustible et remplit le réservoir.'});
    }
    if (pawn.droppedWeaponId !== undefined) { if (colonist) extras.push({ id: 'lost-weapon', label: `Arme perdue (${pawn.droppedWeaponId})`, control: command('forget-weapon', 'Oublier', { type: 'forget-weapon', pawnId: pawn.id }), hint: 'Oublier cette arme perdue : le colon ne la cherchera plus.' }); else carried('lost-weapon', 'Arme perdue', String(pawn.droppedWeaponId)); }
    if (colonist && alive) extras.push({ id: 'clear-forced', label: 'Tenue imposée', control: command('clear-forced-apparel', 'Effacer', { type: 'apparel-clear-forced', pawnId: pawn.id }), hint: 'Effacer les obligations de tenue : le colon choisit à nouveau ses vêtements.' });
    const carriedMass = commercialMass(world, pawn), armor = overallArmor(pieces);
    const kilograms = (grams: number) => String(Number((grams / 1000).toFixed(2)));
    rows.push({ id: 'tab-card', label: '', card: { type: 'gear',
      mass: carriedMass && alive ? { text: `Masse portée : ${kilograms(carriedMass.grams)} / ${kilograms(carriedMass.capacityGrams)} kg`, hint: 'Masse de l’équipement, des vêtements et de l’inventaire, contre la capacité de charge.' } : undefined,
      comfort: alive ? { text: `Plage de température confortable : ${comfortable.min.toFixed(0)} ~ ${comfortable.max.toFixed(0)} °C`, hint: 'La plage combine les limites de la personne et l’isolation réelle de ses vêtements.' } : undefined,
      armor: alive ? [{ id: 'sharp', label: 'Tranchant', value: pct(armor.sharp) }, { id: 'blunt', label: 'Contondant', value: pct(armor.blunt) }, { id: 'heat', label: 'Chaleur', value: pct(armor.heat) }] : undefined,
      sections: [{ id: 'equipment', label: 'Équipement', rows: equipment }, { id: 'apparel', label: 'Vêtements', rows: apparel }, { id: 'inventory', label: 'Inventaire', rows: inventory }], extras,
      portrait: { control: control('portrait-clothing', portraitClothed ? 'Vêtements visibles' : 'Vêtements masqués', () => { portraitClothed = !portraitClothed; }, false, portraitClothed, portraitClothed ? 'Masquer les vêtements dans le portrait' : 'Montrer les vêtements dans le portrait'), visible: portraitClothed }, maxHeight: 4000 } });
  } else if (pawnTab === 'social') {
    const owners = captureHumanOwners(world), people = owners.people, sexOf = relationSexLookup617(world, owners), index = relationshipIndex(world), remembered = new Set([...pawn.social?.memories ?? [], ...pawn.romanceMemories ?? [], ...pawn.familyBereavement ?? []].map(memory => memory.otherId));
    const statusLabels = { present: 'Présent', away: 'En voyage', departed: 'Absent', dead: 'Décédé' } as const;
    const listed: (SocialRowSpec & { linked: boolean })[] = [];
    for (const person of people.values()) {
      if (person.id === pawn.id) continue;
      const other = world.pawns.find(candidate => candidate.id === person.id), kinds = index.kinds(pawn.id, person.id);
      if (!kinds.length && !remembered.has(person.id) && (!other || !isColonist(other))) continue;
      const current = person.status === 'present' && other?.state !== 'dead';
      const causes = alive ? opinionCauses(pawn, person.id, world.tick, world).map(cause => `${cause.label}${cause.count > 1 ? ` ×${cause.count}` : ''} : ${signed(cause.value)}`).join(' · ') : 'Avis arrêté au décès.';
      const reciprocalCauses = current && other ? opinionCauses(other, pawn.id, world.tick, world).map(cause => `${cause.label}${cause.count > 1 ? ` ×${cause.count}` : ''} : ${signed(cause.value)}`).join(' · ') : 'Avis actuel indisponible : propriétaire absent ou décédé.';
      const links = kinds.map(kind => relationLabel617(NATIVE_RELATION_LABELS, kind, sexOf(person.id))).join(', ');
      listed.push({ id: String(person.id), linked: kinds.length > 0, relations: links, name: person.name, mine: alive ? opinionOf(pawn, person.id, world.tick, world) : undefined, his: current && other ? opinionOf(other, pawn.id, world.tick, world) : undefined, situation: statusLabels[person.status],
        hint: `${person.name} · ${statusLabels[person.status]}${links ? `\nLien : ${links}. Ces liens proviennent du dossier enregistré ; l’absence ne signifie pas un décès.` : ''}\n\nAvis de ${pawn.name} : ${causes || 'aucun motif'}\n\nAvis de ${person.name} : ${reciprocalCauses || 'aucun motif'}${other ? '\n\nCliquer pour sélectionner cette personne.' : ''}`,
        select: other ? control(`select-person-${person.id}`, 'Inspecter', () => owner.selectPawn(person.id), false, false, `Sélectionner ${person.name}`) : undefined });
    }
    listed.sort((a, b) => Number(b.linked) - Number(a.linked) || (b.mine ?? 0) - (a.mine ?? 0) || Number(a.id) - Number(b.id));
    const interactions = interactionSpecs(world, `pawn:${pawn.id}`);
    rows.push({ id: 'tab-card', label: '', card: { type: 'social', rows: listed.map(({ linked: _linked, ...entry }) => entry), interactions } });
  } else if (pawnTab === 'journal') {
    rows.push({ id: 'tab-card', label: '', card: logCard(world, `pawn:${pawn.id}`) });
  } else if (pawnTab === 'prisoner' && pawn.prisoner) {
    const prisoner = pawn.prisoner, lines: PrisonerLineSpec[] = [];
    if (prisoner.breakout?.active) lines.push({ id: 'break', label: 'Évasion en cours', value: `initiateur ${world.pawns.find(person => person.id === prisoner.breakout?.active?.initiatorId)?.name ?? 'personne absente'}`, hint: `Commencée il y a ${((world.tick - prisoner.breakout.active.startedAt) / 250).toFixed(1)} h` });
    else if (prisoner.breakout?.lastAt !== undefined) lines.push({ id: 'break', label: 'Dernière évasion consignée', value: `il y a ${((world.tick - prisoner.breakout.lastAt) / 6000).toFixed(1)} jours`, hint: 'Une évasion se prépare lorsque la colère ou l’humeur du prisonnier sont trop basses.' });
    lines.push({ id: 'resistance', label: 'Résistance au recrutement', value: prisoner.resistance.toFixed(1), hint: prisoner.rwsCapture547?'La sauvegarde source conserve la résistance actuelle.':`La résistance actuelle (${prisoner.resistance.toFixed(1)} sur ${prisoner.initialResistance} au départ) reste distincte du mode de détention choisi et de la décision de recrutement.` },
      { id: 'captured', label: 'Capture', value: prisoner.rwsCapture547?'Date inconnue':`pas ${prisoner.capturedAt}`, hint: 'Pas de la simulation où cette personne a été capturée.' });
    const care = isCarePatient(pawn) && alive ? nativeMedicalCare('medical-care',medicalCare(pawn),care=>send({type:'medical-care',pawnId:pawn.id,care})) : undefined;
    const modes: PrisonerMode[] = isExecuteRelease364(world.schemaVersion) && !isColonist(pawn) ? ['maintain', 'reduce', 'recruit', 'release', 'execute'] : ['maintain', 'reduce', 'recruit', 'release'];
    const modeLabels = { maintain: 'Maintenir', reduce: 'Réduire la résistance', recruit: 'Recruter', release: 'Libérer', execute: 'Exécuter' } as const;
    const modeHints = { maintain: 'Garder le prisonnier sans interaction particulière.', reduce: 'Les colons parlent au prisonnier pour réduire sa résistance au recrutement.', recruit: 'Tenter de recruter le prisonnier dans la colonie, une fois sa résistance tombée.', release: 'Le prisonnier sera escorté hors de la colonie puis libéré.', execute: 'Le prisonnier sera mis à mort.' } as const;
    rows.push({ id: 'tab-card', label: '', card: { type: 'prisoner', lines,
      medical: care ? { label: 'Médicaments autorisés :', value: care.label, control: care, hint: 'Détermine les soins autorisés et la meilleure catégorie de médicament que les médecins peuvent utiliser.' } : undefined,
      modes: modes.map(mode => ({ id: mode, label: modeLabels[mode], selected: prisoner.mode === mode, hint: modeHints[mode], control: control(`prisoner-mode-${mode}`, modeLabels[mode], () => send({ type: 'prisoner-mode', patientId: pawn.id, mode }), !alive, prisoner.mode === mode, modeHints[mode]) })) } });
  }
  const actions: NativeControl[] = [];
  const wildHuman=wildHumanInspection470(world,pawn);
  if(wildHuman)actions.push({...command('tame-wild-human',wildHuman.label,wildHuman.command,wildHuman.disabled),active:wildHuman.selected,hint:wildHuman.hint});
  // Core gizmos to the right of the pane (Command_Toggle merged over the
  // selection, see selectionDraftCommand: the shown state is the merged one).
  const group = selectionGroup(world, pawn), draft = selectionDraftCommand(group), stop = selectionStopCommand(group), fire = selectionFireAtWillCommand(group);
  if (colonist && alive) actions.push({ ...command('draft-pawn', draft && draft.type === 'draft' && !draft.enabled ? 'Démobiliser' : 'Mobiliser', draft ?? { type: 'draft', pawnIds: [pawn.id], enabled: !pawn.draft }, !draft), icon: 'mobilize' },
    { ...command('clear-orders', 'Effacer les ordres', { type: 'clear-orders', pawnId: pawn.id }), icon: 'clear-orders' }, { ...control('manage-work', 'Travail', () => owner.panel('work')), icon: 'manage-work' });
  // Schema 658: CaravanFormingUtility.GetGizmos.
  if (alive) actions.push(...formingPawnControls658(world, pawn.id, formingUi658()));
  // Schema 633: Core's "drop carried pawn" gizmo of a drafted carrier.
  const held633 = colonist && alive ? heldPatient633(world, pawn) : undefined;
  if (held633) actions.push({ ...command('drop-carried', `Poser ${held633.name}`, { type: 'order-drop-carried633', pawnId: pawn.id }), icon: 'clear-orders' });
  // Schema 351: Designator_Strip is a reverse designator of the selected pawn or corpse.
  const strip351 = stripInspectorAction351(world, pawn.id); if (strip351) actions.push(command('strip-designate', strip351.label, strip351.command));
  const releasedAnimals=masteredReleaseAnimals415(world,pawn);
  if(colonist&&alive&&(releasedAnimals.length||pawn.draft&&pawn.animalsReleased415)){
    const count=releasedAnimals.filter(a=>a.training?.followDrafted407).length;
    actions.push({...command('release-trained-animals',pawn.animalsReleased415?'Rappeler les animaux':'Lâcher les animaux ('+count+')',
      {type:'release-trained-animals',pawnId:pawn.id,enabled:!pawn.animalsReleased415},!pawn.animalsReleased415&&count===0),icon:'target-melee'});
  }
  if (colonist && alive && stop && fire) actions.push({ ...command('draft-stop', 'Stop', stop), icon: 'clear-orders' }, { ...command('fire-at-will', fire.type === 'fire-at-will' && fire.enabled ? 'Feu à volonté' : 'Cesser le feu', fire), icon: 'fire-at-will' });
  if(colonist&&alive&&stop&&owner.targetAttack){
    const fighters=draftedPawns(group),ranged=fighters.some(p=>isRangedWeaponItem(equippedWeapon(world,p)?.item));
    // The direct targeter may select a peaceful human (ForAttackAny). It
    // never changes normal selection or the right-click hostility rule.
    if(ranged)actions.push({...control('target-shot',latest.attackTargetMode==='shoot'?'Annuler le tir':'Tirer sur une cible',()=>owner.targetAttack?.('shoot'),false,latest.attackTargetMode==='shoot','Choisissez explicitement une cible, y compris un visiteur ou un allié. Échap ou clic droit : annuler.'),icon:'target-shot'});
    if(fighters.length)actions.push({...control('target-melee',latest.attackTargetMode==='melee'?'Annuler la mêlée':'Attaque de mêlée',()=>owner.targetAttack?.('melee'),!fighters.some(p=>meleeTools(world,p).length),latest.attackTargetMode==='melee','Choisissez explicitement une cible, y compris un visiteur ou un allié. Échap ou clic droit : annuler.'),icon:'target-melee'});
  }
  // Core's hostility response gizmo (also a column of Assignations).
  if (colonist && alive) { const hostility = choices('pawn-hostility', 'Réaction hostile', pawn.hostilityResponse ?? 'flee', ['flee', 'ignore', 'attack'] as const, response => send({ type: 'hostility-response', pawnId: pawn.id, response }), response => ({ flee: 'Fuir', ignore: 'Ignorer', attack: 'Attaquer' })[response]).controls![0]!; actions.push({ ...hostility, icon: 'target-melee', hint: `Réaction hostile : ${hostility.label}` }); }
  if (owner.toggleFollowPawn && latest.selectedPawnIds.length===1 && canFollowPawn(world,pawn)) {
    const active=latest.followedPawnId===pawn.id,toggle=owner.toggleFollowPawn;
    actions.push({...control('follow-pawn',active?'Arrêter le suivi':'Suivre (caméra)',()=>toggle(pawn.id),false,active,
      active?'Toits masqués. Molette ou Page préc./suiv. : zoom. Glissé droit : orienter. Glissé milieu : monter ou descendre. Échap : revenir à la carte.':'Vue à la troisième personne. Molette : zoom. Glissé droit : orienter. Glissé milieu : monter ou descendre.'),icon:'camera'});
  }
  actions.push(control('inspect-info','i',()=>{subpage={kind:'info'};},false,false,'Informations : toutes les caractéristiques de ce personnage'));
  if (pawnTab) actions.push({ ...control('inspect-tab-close', 'Fermer l’onglet', () => { setNativeInspectorTab('none'); }), hint: 'Fermer l’onglet' });
  const result: NativePage & { portrait?: { url: string; label: string } } = { id: `inspect-pawn-${pawn.id}-${pawnTab ?? 'pane'}`, title: pawn.name, rows, actions, layout: 'inspector' };
  if (pawnTab) result.inspectTab = { id: pawnTab, ...tabSizes[pawnTab] };
  result.portrait = { url: portraitDataUrl(appearanceOf(pawn, world.seed), apparelAppearance(portraitClothed ? wornApparel(world, pawn) : []), equippedWeapon(world, pawn)?.item, portraitExpressionOf(pawn), humanLimbVisualMask(pawn)), label: `Portrait de ${pawn.name}` };
  return result;
}

function settingsOf(bill: CookingBill): BillSettings {
  const { id: _id, recipe: _recipe, worker: _worker, reservePause: _pause, ...settings } = bill;
  return structuredClone(settings);
}
/** Bill clipboard (Core BillUtility.Clipboard), kept in the interface only. */
function billCopyControl(structureId: number, billId: number): NativeControl {
  return control(`bill-copy-${billId}`, 'Copier', () => {
    const bill = latest.world?.structures.find(s => s.id === structureId)?.bills?.find(b => b.id === billId);
    if (!bill) throw Error('Cette facture n’existe plus.');
    copyBillToClipboard(bill, latest.epoch); feedback = `Facture copiée : ${PRODUCTION_RECIPES[bill.recipe].label}. Collez-la depuis les factures de tout poste qui fait cette recette.`;
  }, false, false, 'Copier cette facture avec ses réglages appliqués (pas les modifications en cours).');
}
function billPasteRows(world: World, structure: Structure): NativeRow[] {
  const copy = billClipboard(latest.epoch); if (!copy) return [];
  const label = PRODUCTION_RECIPES[copy.recipe].label, refusal = billPasteRefusal(world, structure, copy);
  return [{ id: 'bill-paste', label: 'Facture copiée', value: label, controls: [control('bill-paste', 'Coller', async () => { feedback = await pasteBillFromClipboard({ send, readWorld: () => (owner.readState?.() ?? latest).world }, structure.id, latest.epoch); }, !!refusal, false, refusal ?? `Ajouter à ce poste une facture « ${label} » avec tous les réglages copiés.`)] }];
}
type BillEdit = (mutate: (settings: BillSettings) => void) => Promise<void>;
const storeKey = (ref: BillStoreRef656 | undefined): string => ref ? `${ref.kind}-${ref.id}` : '';
/** Every storage of the map a bill may name, with the label shown for it.
 * A zone shows its name, or its number in creation order (schema 657). */
function billStoreChoices(world: World, bill: CookingBill): { ref: BillStoreRef656; label: string; accepts: boolean }[] {
  return billStoreGroups656(world).map(({ ref, cells }) => {
    const shelf = ref.kind === 'shelf' ? world.structures.find(s => s.id === ref.id) : undefined;
    const label = ref.kind === 'zone' ? `${zoneLabel657(world, 'stockpile', ref.id)} (${cells.length} cases)`
      : ref.kind === 'linked' ? world.linkedStorage286?.groups.find(g => g.id === ref.id)?.name ?? `Groupe de stockage ${ref.id}`
      : `${shelf ? buildingLabels[shelf.kind] : 'Étagère'} (${cells[0]!.x}, ${cells[0]!.z})`;
    return { ref, label, accepts: billStoreAccepts656(cells, bill.recipe) };
  });
}
/** Dialog_BillConfig: best stockpile, drop on the floor, or one storage. */
function billDestinationRow(world: World, bill: CookingBill, edit: BillEdit): NativeRow {
  const id = `bill-destination-${bill.id}`, current = bill.store656 ? `${id}-${storeKey(bill.store656)}` : `${id}-${bill.destination}`;
  const entry = (key: string, label: string, change: (settings: BillSettings) => void, disabled = false) => control(`${id}-${key}`, label, () => edit(change), disabled, current === `${id}-${key}`);
  const entries = [entry('stockpile', 'Meilleur stockage', settings => { settings.destination = 'stockpile'; delete settings.store656; }),
    entry('drop', 'Déposer au sol', settings => { settings.destination = 'drop'; delete settings.store656; })];
  if (world.schemaVersion >= 656) for (const { ref, label, accepts } of billStoreChoices(world, bill))
    entries.push(entry(storeKey(ref), `Vers : ${label}${accepts ? '' : ' (incompatible)'}`, settings => { settings.destination = 'stockpile'; settings.store656 = { ...ref }; }, !accepts));
  const value = entries.find(item => item.id === current)?.label ?? 'Réserve disparue';
  return { id, label: 'Livraison du produit', value, compact: true, controls: [selectOf(id, value, current, entries)] };
}
/** The included group of a target count: the whole colony, or one storage. */
function billCountRow(world: World, bill: CookingBill, edit: BillEdit): NativeRow {
  const id = `bill-count-store-${bill.id}`, current = `${id}-${storeKey(bill.count656) || 'all'}`;
  const entries = [control(`${id}-all`, 'Toute la colonie', () => edit(settings => { delete settings.count656; }), false, !bill.count656)];
  for (const { ref, label, accepts } of billStoreChoices(world, bill))
    entries.push(control(`${id}-${storeKey(ref)}`, `${label}${accepts ? '' : ' (incompatible)'}`, () => edit(settings => { settings.count656 = { ...ref }; }), !accepts, current === `${id}-${storeKey(ref)}`));
  const value = entries.find(item => item.id === current)?.label ?? 'Réserve disparue';
  return { id, label: 'Compter dans', value, compact: true, controls: [selectOf(id, value, current, entries)] };
}
/** Core ThingFilter.SetAllow(category): its special filters follow. Nothing is sent when nothing changes. */
function specialPatch(refused:SpecialRefusals660|undefined,filters:readonly SpecialFilter660[],allow:boolean):Pick<StorageSettings,'refused660'> {
  const next=withSpecialFilters660(refused,filters,allow);
  return next||refused?{refused660:next}:{};
}
function billRows(world: World, structure: Structure, billId?:number): NativeRow[] {
  const rows: NativeRow[] = [];
  // ITab_Bills: one « add a bill » button that opens the list of recipes.
  if(billId===undefined){
    rows.push(...billPasteRows(world, structure));
    const full=(structure.bills?.length??0)>=BILL_STACK_MAX_COUNT;
    const recipeEntries = stationRecipes(structure).map(recipe => { const rule = PRODUCTION_RECIPES[recipe]; return command(`add-bill-${recipe}`, rule.label, { type: 'bill-add', structureId: structure.id, recipe }, full, false, full ? `${BILL_STACK_MAX_COUNT} factures au plus par poste.` : `${rule.label} · Travail de recette ${rule.workTicks} pas locaux nominaux · Ingrédients autorisés : ${rule.inputs.map(item => ITEM_DEFINITIONS[item].label).join(', ')}`); });
    rows.push({ id: 'add-bill', label: '', controls: [selectOf('add-bill', 'Ajouter une facture', '', recipeEntries, full)] });
  }
  const bills = structure.bills ?? [];
  for (const [index, bill] of bills.entries()) {
    if(billId!==undefined&&bill.id!==billId)continue;
    const key = `${structure.id}:${bill.id}`;
    const edit = (mutate: (settings: BillSettings) => void): Promise<void> => {
      const epoch = latest.epoch, mapId = registeredMapId(world), read = owner.readState;
      const scope = JSON.stringify([epoch, mapId, world.seed, structure.id, bill.id]);
      const commit = async () => {
        const state = read?.() ?? latest, current = state.world;
        if (!current || state.epoch !== epoch || current.seed !== world.seed || registeredMapId(current) !== mapId) {
          throw Error('La carte a changé.');
        }
        const confirmed = current.structures.find(s => s.id === structure.id)?.bills?.find(b => b.id === bill.id);
        if (!confirmed) throw Error('Cette facture n’existe plus.');
        // Bill-update replaces the entire settings object. Rebase each edit on
        // the worker's publication before preparing the next one.
        const settings = settingsOf(confirmed);
        mutate(settings);
        await send({ type: 'bill-update', structureId: structure.id, billId: bill.id, settings });
      };
      const previous = billEdits.get(scope);
      const pending = previous ? previous.then(commit, commit) : commit();
      billEdits.set(scope, pending);
      return pending.finally(() => { if (billEdits.get(scope) === pending) billEdits.delete(scope); });
    };
    const status=row(`bill-${bill.id}`,billLabel657(world,bill.id,PRODUCTION_RECIPES[bill.recipe].label),`${bill.suspended?'Suspendue':'Active'}${bill.reservePause?.paused?' · Pause de réserve acquise':''}`);
    if(billId===undefined){
      rows.push({...status,
      controls: [
        control(`bill-config-${bill.id}`,'Modifier…',()=>{subpage={kind:'bills',structureId:structure.id,billId:bill.id};}),
        command(`bill-up-${bill.id}`, '↑', { type: 'bill-move', structureId: structure.id, billId: bill.id, direction: -1 }, index === 0, false, 'Remonter cette facture'),
        command(`bill-down-${bill.id}`, '↓', { type: 'bill-move', structureId: structure.id, billId: bill.id, direction: 1 }, index === bills.length - 1, false, 'Descendre cette facture'),
        command(`bill-remove-${bill.id}`, '×', { type: 'bill-remove', structureId: structure.id, billId: bill.id }, false, false, 'Supprimer cette facture'),
        billCopyControl(structure.id, bill.id),
        control(`bill-suspended-${bill.id}`, bill.suspended ? 'Reprendre' : 'Suspendre', () => edit(settings => { settings.suspended = !settings.suspended; }), false, bill.suspended),
      ]});
      continue;
    }
    if(bill.recipe==='smelt-or-destroy')rows.push(row(`bill-description-${bill.id}`,'Fonte et destruction',smeltOrDestroyDescription433));
    const product=recipeProduct(bill.recipe);
    if(product)status.controls=[...status.controls??[],infoControl(`bill-product-${bill.id}`,ITEM_DEFINITIONS[product].label,owner,()=>itemCard(product,latest.world??undefined))];
    rows.push(status,choices(`bill-mode-${bill.id}`, 'Répéter', bill.mode, ['smelt-or-destroy','smelt-weapon', 'smelt-apparel', 'cremate-corpse', 'burn-apparel'].includes(bill.recipe) ? ['times', 'forever'] as const : ['times', 'until', 'forever'] as const, mode => edit(settings => { settings.mode = mode; }), mode => ({ times: 'Faire X fois', until: 'Jusqu’à en avoir X', forever: 'Sans limite' })[mode]),
      numberRow(`bill-target-${bill.id}`, 'Quantité', bill.target, 0, 9999, target => edit(settings => { settings.target = target; })),
      sliderRow(`bill-radius-${bill.id}`, 'Rayon des ingrédients depuis le poste', bill.radius, 0, 999, radius => edit(settings => { settings.radius = radius; })));
    for (const item of PRODUCTION_RECIPES[bill.recipe].inputs) rows.push(booleanRow(`bill-filter-${bill.id}-${item}`, ITEM_DEFINITIONS[item].label, bill.filters[item] === true, allowed => edit(settings => {
      settings.filters[item] = allowed;
      // This row stands for Core's whole category, which carries its two filters.
      if(item==='human-corpse'&&bill.recipe==='butcher-creature'&&world.schemaVersion>=SPECIAL_FILTERS_SCHEMA_660){
        const next=withSpecialFilters660(settings.refused660,['corpse-colonist','corpse-stranger'],allowed);if(next)settings.refused660=next;else delete settings.refused660;
      }
    })));
    if (!['cremate-corpse', 'burn-apparel'].includes(bill.recipe)) rows.push(billDestinationRow(world, bill, edit));
    if (bill.mode === 'until' && world.schemaVersion >= 656 && supportsCountStore656(bill.recipe)) rows.push(billCountRow(world, bill, edit));
    if (bill.smeltFilter) {
      const filter = bill.smeltFilter;
      rows.push(rangeRow(`smelt-hp-${bill.id}`, 'État des objets', [filter.hpMin,filter.hpMax], 0, 100, (low,high) => edit(settings => { settings.smeltFilter!.hpMin=low;settings.smeltFilter!.hpMax=high; }),value=>`${value} %`),
        qualityRangeRow(`smelt-quality-${bill.id}`, 'Qualité des objets', filter.qualityMin, filter.qualityMax, (min,max) => edit(settings => { settings.smeltFilter!.qualityMin=min;settings.smeltFilter!.qualityMax=max; })));

    }
    if (bill.cremationFilter) for (const [field, label] of [['colonists', 'Colons'], ['strangers', 'Étrangers'], ['fresh', 'Corps frais'], ['rotting', 'Corps pourris'], ['desiccated', 'Corps desséchés']] as const) rows.push(booleanRow(`cremate-${bill.id}-${field}`, label, bill.cremationFilter[field], value => edit(settings => { settings.cremationFilter![field] = value; })));
    if(world.schemaVersion>=SPECIAL_FILTERS_SCHEMA_660)for(const filter of billSpecialFilters660(bill.recipe)){
      const {label,hint}=SPECIAL_FILTER_LABELS_660[filter];
      rows.push({...booleanRow(`bill-special-${bill.id}-${filter}`,label,bill.refused660?.[filter]!==true,allow=>edit(settings=>{
        const next=withSpecialFilters660(settings.refused660,[filter],allow);if(next)settings.refused660=next;else delete settings.refused660;
      })),hint});
    }
    if(world.schemaVersion>=BILL_WEAPON_BIOCODE_SCHEMA_497&&supportsBillWeaponBiocode497(bill.recipe)){
      const allowsCoded=(filter:BillSettings['biocodeFilter497'])=>filter!=='uncoded-only'&&filter!=='neither';
      const allowsUncoded=(filter:BillSettings['biocodeFilter497'])=>filter!=='coded-only'&&filter!=='neither';
      const editFilter=(coded?:boolean,uncoded?:boolean)=>edit(settings=>{
        const current=settings.biocodeFilter497;
        const next=billWeaponBiocode497(coded??allowsCoded(current),uncoded??allowsUncoded(current));
        if(next===undefined)delete settings.biocodeFilter497;else settings.biocodeFilter497=next;
      });
      rows.push(booleanRow(`bill-biocoded-${bill.id}`, 'Armes à verrou biométrique', allowsCoded(bill.biocodeFilter497), value=>editFilter(value)),
        booleanRow(`bill-uncoded-${bill.id}`, 'Armes sans verrou biométrique', allowsUncoded(bill.biocodeFilter497), value=>editFilter(undefined,value)));
    }
    if (isSchema278OrLater(world.schemaVersion) && isApparelCountRecipe278(bill.recipe)) {
      const filter = bill.apparelCount;
      const changeFilter = (mutate: (filter: NonNullable<BillSettings['apparelCount']>) => void) => edit(settings => {
        if (!settings.apparelCount) throw Error('Le filtre de vêtements a changé.');
        mutate(settings.apparelCount);
      });
      rows.push(booleanRow(`apparel-reserve-${bill.id}`, 'Filtrer la réserve de vêtements', !!filter, enabled => edit(settings => {
        if (enabled) settings.apparelCount ??= newApparelCountFilter278(world.schemaVersion);
        else delete settings.apparelCount;
      })));
      if (filter) rows.push(rangeRow(`reserve-hp-${bill.id}`, 'Réserve · état', [filter.hpMin,filter.hpMax], 0, 100, (low,high) => changeFilter(filter => { filter.hpMin=low;filter.hpMax=high; }),value=>`${value} %`),
        qualityRangeRow(`reserve-quality-${bill.id}`, 'Réserve · qualité', filter.qualityMin, filter.qualityMax, (min,max) => changeFilter(filter => { filter.qualityMin=min;filter.qualityMax=max; })), booleanRow(`reserve-equipped-${bill.id}`, 'Inclure les vêtements portés et en inventaire personnel', filter.includeEquipped, value => changeFilter(filter => { filter.includeEquipped = value; })));

      if (filter && isBillTaintedSchema374(world.schemaVersion)) rows.push(booleanRow(`reserve-tainted-${bill.id}`, 'Compter les vêtements de mort', filter.includeTainted374 !== false, value => changeFilter(filter => { filter.includeTainted374 = value; })));
    }
    const worker = readBillWorkerPolicy283(bill), skill = productionRecipeSkill283(bill.recipe);
    rows.push(row(`worker-skill-${bill.id}`, 'Compétence de production', skill ? skillLabels[skill]! : 'Aucune compétence de recette'), rangeRow(`worker-skill-range-${bill.id}`, 'Travailleur · compétence', [worker.skillMin,worker.skillMax], 0, 20, (skillMin,skillMax) => send({type:'bill-worker-policy',structureId:structure.id,billId:bill.id,policy:{...worker,skillMin,skillMax}})));

    if (owner.readBillWorkers) rows.push({ id: `workers-load-${bill.id}`, label: 'Travailleur préféré', value: worker.pawnId === null ? 'Tout travailleur admissible' : `Personne ${worker.pawnId}`, controls: [control(`workers-load-${bill.id}`, 'Choisir', async () => { const options = await owner.readBillWorkers!(structure.id, bill.id); if (options.structureId !== structure.id || options.billId !== bill.id) throw Error('Les choix de travailleur reçus ne correspondent pas à cette facture.'); billWorkers.set(key, options); })] });
    const candidates = billWorkers.get(key);
    if (candidates) {
      rows.push({ id: `worker-any-${bill.id}`, label: 'Tout travailleur admissible', controls: [command(`worker-any-${bill.id}`, 'Choisir', { type: 'bill-worker-policy', structureId: structure.id, billId: bill.id, policy: { ...worker, pawnId: null } }, false, worker.pawnId === null)] });
      for (const candidate of candidates.candidates) rows.push({ id: `worker-${bill.id}-${candidate.pawnId}`, label: candidate.name, value: candidate.level === null ? 'Sans compétence de recette' : `Niveau ${candidate.level}`, detail: candidate.description, controls: [command(`worker-choose-${bill.id}-${candidate.pawnId}`, 'Choisir', { type: 'bill-worker-policy', structureId: structure.id, billId: bill.id, policy: { ...worker, pawnId: candidate.pawnId } }, !candidate.enabled, worker.pawnId === candidate.pawnId)] });
    }
    if (supportsBillReservePause289(bill.recipe) && world.schemaVersion >= 289) {
      const pause = bill.reservePause ?? { enabled: false, resumeAt: 0, paused: false };
      rows.push(booleanRow(`pause-enabled-${bill.id}`, 'Pause automatique à la réserve cible', pause.enabled, enabled => send({ type: 'bill-pause-policy', structureId: structure.id, billId: bill.id, policy: { enabled, resumeAt: enabled ? Math.min(pause.resumeAt, bill.target - 1) : pause.resumeAt } })), numberRow(`pause-resume-at-${bill.id}`, 'Reprendre sous ce seuil', pause.resumeAt, -1, pause.enabled ? Math.max(-1, bill.target - 1) : 9999, resumeAt => send({ type: 'bill-pause-policy', structureId: structure.id, billId: bill.id, policy: { enabled: pause.enabled, resumeAt } })));
      if (pause.paused) rows.push({ id: `resume-${bill.id}`, label: 'Pause de réserve', controls: [command(`resume-bill-${bill.id}`, 'Reprendre maintenant', { type: 'bill-pause-resume', structureId: structure.id, billId: bill.id })] });
    }
    const task = world.pawns.find(pawn => pawn.cooking?.stationId === structure.id && pawn.cooking.billId === bill.id);
    if (task?.cooking) rows.push(row(`bill-task-${bill.id}`, 'Travail engagé', `${task.name} · ${{ gather: 'Rassemble les ingrédients', work: 'Produit au poste', output: 'Livre le produit', interrupted: 'Ouvrage interrompu' }[task.cooking.phase]}`));
  }
  return rows;
}

function storagePage(world: World, structureId?: number, stockpileId?: number): NativePage | null {
  const structure = world.structures.find(s => s.id === structureId), stockpile = world.stockpiles.find(s => s.id === stockpileId), current = structure?.shelf?.settings ?? stockpile;
  if (!current) return null;
  const target = structureId === undefined ? `stockpile:${stockpileId}` : `shelf:${structureId}`;
  if (storageNavigation?.target !== target) storageNavigation = { target, search: '', expanded: new Set<string>() };
  const navigation = storageNavigation;
  const selected = storageTreeSelection(current.filters, current.items);
  const admittedSelection=selectionKey;
  const admittedEpoch=latest.epoch,admittedMap=registeredMapId(world),admittedRevision=inspectorInteractionRevision;
  const scope=JSON.stringify([admittedEpoch,admittedMap,world.seed,target]);
  const edit = (mutate:(policy:ReturnType<typeof currentPolicy>)=>StorageSettings) => {
    const commit=()=>{
      const settings=mutate(currentPolicy());
      return send(structureId !== undefined ? {type:'shelf-policy',structureId,settings} : {type:'stockpile-policy',stockpileId:stockpileId!,settings});
    };
    const previous=storageEdits.get(scope),pending=previous?previous.then(commit,commit):commit();
    storageEdits.set(scope,pending);
    return pending.finally(()=>{if(storageEdits.get(scope)===pending)storageEdits.delete(scope);});
  };
  const update = (settings: StorageSettings) => edit(()=>settings);
  const currentPolicy = () => {
    const state=owner.readState?.()??latest;
    if(state.epoch!==admittedEpoch||state.world?.seed!==world.seed||state.world&&registeredMapId(state.world)!==admittedMap)throw Error('La carte a changé.');
    if(inspectorInteractionRevision!==admittedRevision)throw Error('Les réglages ont été fermés.');
    if(nativeInspectorSelectionKey(state)!==admittedSelection)throw Error('La sélection a changé. Ouvrez à nouveau les réglages de cette réserve.');
    const fresh = state.world, shelf = fresh?.structures.find(structure => structure.id === structureId), policy = shelf?.shelf?.settings ?? fresh?.stockpiles.find(stockpile => stockpile.id === stockpileId);
    if (!fresh || !policy || shelf && !targetBuildingPlayerUse263(fresh, shelf)) throw Error('Ce stockage n’est plus disponible pour la colonie.');
    return policy;
  };
  const capacity = structure?.shelf
    ? row('storage-capacity', 'Capacité par case', `${groundMaxStacks(world, structure)} piles`, 'Chaque pile respecte la limite propre à son objet.')
    : { ...numberRow('storage-capacity', 'Pile max.', current.capacity, 1, ITEM_DEFINITIONS.silver.stackLimit, capacity => update({ capacity })), detail: 'La limite propre à chaque objet reste applicable si elle est inférieure à ce plafond.' };
  const rows: NativeRow[] = [choices('storage-priority','Priorité',current.priority,world.schemaVersion>=219?[1,2,3,4,5]:[1,2,3,4],priority=>update({priority}),value=>['','Basse','Normale','Préférée','Importante','Critique'][value]??String(value)), capacity,
    booleanRow('fresh', 'Accepter les produits frais', current.allowFresh !== false, allowFresh => update({ allowFresh })), booleanRow('rotten', 'Accepter les produits pourris', current.allowRotten !== false, allowRotten => update({ allowRotten }))];
  rows.push({ id: 'storage-copy-settings', label: 'Réglages', detail: 'Filtres, priorité, qualité, état et fraîcheur. Les capacités physiques de chaque stockage sont conservées.', controls: [
    control('storage-copy', 'Copier', () => { const policy = currentPolicy(); storageClipboard = structuredClone({ filters: policy.filters, items: policy.items, priority: policy.priority, quality: policy.quality, hitPoints: policy.hitPoints, allowFresh: policy.allowFresh, allowRotten: policy.allowRotten, refused660: policy.refused660 }); feedback = 'Réglages copiés.'; }),
    control('storage-paste', 'Coller', () => { currentPolicy(); if (!storageClipboard) throw Error('Copiez d’abord les réglages d’un stockage.'); return update(structuredClone(storageClipboard)); }, !storageClipboard),
  ] });
  const quality = current.quality ?? { min: WEAPON_QUALITIES[0], max: WEAPON_QUALITIES.at(-1)! }, hp = current.hitPoints ?? { min: 0, max: 100 };
  rows.push(qualityRangeRow('storage-quality','Qualité',quality.min!,quality.max,(min,max)=>update({quality:{min,max}})),
    rangeRow('storage-hp','Points de vie',[hp.min,hp.max],0,100,(min,max)=>update({hitPoints:{min,max}}),value=>`${value} %`));
  const freshRow=rows.find(entry=>entry.id==='fresh'),rottenRow=rows.find(entry=>entry.id==='rotten');
  if(freshRow&&rottenRow){
    const fresh=freshRow.controls![0]!,rotten=rottenRow.controls![0]!;
    rows.splice(rows.indexOf(freshRow),2,{id:'storage-freshness',label:'Conservation',controls:[{...fresh,label:'Frais',hint:'Autoriser ou interdire les produits frais'},{...rotten,label:'Pourris',hint:'Autoriser ou interdire les produits pourris'}]});
  }
  for (const entry of rows) { entry.region = 'details'; entry.compact = true; entry.presentation = 'plain'; }
  const fixedAllows = structureId === undefined ? undefined : storageFurnitureControlOptions(structure?.kind).fixedAllows;
  const setAllowed = (allowed:readonly StorageLeafId[],allow:boolean,specials:readonly SpecialFilter660[]) => edit(policy=>{
    const next=storageTreeSelection(policy.filters,policy.items);
    for(const leaf of allowed)if(!fixedAllows||fixedAllows(leaf)){if(allow)next.add(leaf);else next.delete(leaf);}
    return {...storageTreePermissions(next),...specialPatch(policy.refused660,specials,allow)};
  });
  const setAll = (allow:boolean) => edit(policy=>{
    const next = storageTreeSelection(policy.filters, policy.items);
    for (const node of STORAGE_FILTER_TREE) for (const leaf of storageNodeLeaves(node)) if (!fixedAllows || fixedAllows(leaf)) { if (allow) next.add(leaf); else next.delete(leaf); }
    return {...storageTreePermissions(next),...policy.refused660?{refused660:undefined}:{}};
  });
  rows.push({ id: 'storage-search', label: 'Rechercher', region: 'navigation', compact: true, presentation: 'plain', input: {
    value: navigation.search, placeholder: 'Objet ou catégorie…', maxLength: 160,
    onCommit: async value => { await control('storage-search-commit', 'Rechercher un objet', () => { navigation.search = value; }).onActivate(); },
  } }, { id: 'storage-all', label: `${selected.size} / ${STORAGE_LEAVES.length}`, hint:'Nombre d’objets autorisés dans le filtre', region: 'navigation', compact: true, presentation: 'plain', controls: [
    control('storage-clear', 'Tout effacer', () => setAll(false)), control('storage-allow', 'Tout autoriser', () => setAll(true)),
  ] });
  const treeRows = nativeStorageTreeRows({ id: 'storage', selected, expanded: navigation.expanded, search: navigation.search, disabled: latest.busy, fixedAllows,
    onExpand: id => { if (navigation.expanded.has(id)) navigation.expanded.delete(id); else navigation.expanded.add(id); },
    refused:current.refused660,...world.schemaVersion>=SPECIAL_FILTERS_SCHEMA_660?{onSpecial:(filters:readonly SpecialFilter660[],allow:boolean)=>edit(policy=>({refused660:withSpecialFilters660(policy.refused660,filters,allow)}))}:{},
    onSetAllowed:(allowed,allow,specials)=>setAllowed(allowed,allow,specials),
    onToggle: (_node, _state, allowed, specials) => edit(policy=>{
      const next = storageTreeSelection(policy.filters, policy.items);
      const all = allowed.every(leaf => next.has(leaf))&&!specials.some(filter=>policy.refused660?.[filter]);
      for (const leaf of allowed) { if (all) next.delete(leaf); else next.add(leaf); }
      return {...storageTreePermissions(next),...specialPatch(policy.refused660,specials,!all)};
    }),
  });
  // Reuse the inspector's existing fresh-state/map/busy guards and repaint path.
  for (const entry of treeRows) entry.controls = entry.controls?.map(action => {
    const guarded=control(action.id,action.label,action.onActivate,action.disabled,action.active,action.hint);
    const paint=action.paint&&'apply' in action.paint?action.paint:undefined;
    let desired: string|number|boolean=paint?.value??false;
    const paintAction=paint?control(`${action.id}-paint`,action.label,()=>paint.apply(desired),action.disabled):undefined;
    return {...guarded,glyph:action.glyph,...paint&&paintAction?{paint:{...paint,apply:(value:string|number|boolean)=>{desired=value;return paintAction.onActivate();}}}:{}};
  });
  rows.push(...treeRows);
  return { id: `inspect-storage-${structureId ?? stockpileId}`, title: structure ? `${buildingLabels[structure.kind]} · Stockage` : 'Zone de stockage', contentKey:navigation.search, rows, actions: [control('storage-back', 'Retour', () => { subpage = undefined; })], layout: 'storage', width: 480, height: 760 };
}
/** Core Dialog_Rename from an inspected thing: the slot of the pawn dialogs. */
function openRename657(id:string,title:string,value:string,maxLength:number,order:(name:string)=>Command,hint?:string):void {
  const session=createRenameDialog657(latest,{id,title,value,maxLength,order,hint},owner,()=>{identityDialog378=undefined;repaint();},repaint,()=>identityDialog378===session);
  identityDialog378=session;
}
function renameZoneControls657(world:World,kind:'stockpile'|'growing',id:()=>number):NativeControl[] {
  if(Number(world.schemaVersion)<NAMES_SCHEMA_657)return [];
  return [control(`${kind}-rename`,'Renommer',()=>{const zoneId=id();openRename657(`${kind}-rename-dialog`,'Renommer la zone',zoneLabel657(latest.world??world,kind,zoneId),LABEL_LIMIT_657,name=>({type:'rename-657',target:kind,id:zoneId,name}));},false,false,'Donner un nom à cette zone.')];
}
function objectLabel(world: World, selected: MapObjectSelection): string {
  if(selected.kind==='job'){const job=selectedMapJob296(world,selected.id);if(job&&job.kind in buildingLabels)return `${constructionThingLabel(buildingTitle(job.kind,buildingLabels[job.kind as Structure['kind']]),job)} (${job.construction==='frame'?'construction':'plan'})`;}
  if (selected.kind === 'structure' || selected.kind === 'packed') { const structure = world.structures.find(s => s.id === selected.id) ?? world.packed.find(p => p.building.id === selected.id)?.building; return structure?.ancientBed409?'Lit ancien':structure ? constructionThingLabel(buildingTitle(structure.kind, buildingLabels[structure.kind]),structure) : 'Bâtiment absent'; }
  if (selected.kind === 'pile') { const pile = world.piles.find(p => p.id === selected.id); return pile ? `${itemTitle(pile.item, ITEM_DEFINITIONS[pile.item].label)} × ${pile.quantity}` : 'Pile absente'; }
  if (selected.kind === 'resource') { const resource = world.resources.find(r => r.id === selected.id); return resource ? resource.species ? wildPlantTitle(resource.species, floraDefinition(resource)?.label ?? resource.species) : resource.kind : 'Ressource absente'; }
  if (selected.kind === 'plan') { const plan = planById369(world, selected.id); return plan ? planLabel369(plan) : 'Plan absent'; }
  if (selected.kind === 'growing') { const zone = world.growingZones.find(z => z.id === selected.id); return zone && zone.basinId === undefined ? zoneLabel657(world, 'growing', zone.id) : 'Zone de culture'; }
  if (selected.kind === 'stockpile') { const cell = world.stockpiles.find(c => c.id === selected.id); return cell ? zoneLabel657(world, 'stockpile', stockpileZoneId(cell)) : 'Zone de stockage'; }
  if(selected.kind==='infestation-tunnel')return 'Tunnel d’insectes';
  if(selected.kind==='meteorite-incoming')return 'Météorite en chute';
  // Core InspectPaneUtility.AdjustedLabelFor: the rock Thing's LabelCap.
  if (selected.kind === 'rock') { const tile = world.tiles[selected.id]; return tile?.terrain === 'rock' ? rockThingLabel(tile) : 'Massif rocheux'; }
  return ({ rock: 'Massif rocheux', geyser: 'Geyser', job: 'Ordre de travail' } as Record<string, string>)[selected.kind] ?? selected.kind;
}
/** The installed RimWorld's description of the thing, when loaded (Elsewhere has none of its own). */
function objectDescription(world: World, selected: MapObjectSelection): string | undefined {
  if (selected.kind === 'structure') { const structure = world.structures.find(s => s.id === selected.id); return structure ? buildingDescription(structure.kind) : undefined; }
  if (selected.kind === 'pile') { const pile = world.piles.find(p => p.id === selected.id); return pile ? itemDescription(pile.item) : undefined; }
  return undefined;
}
function lampActions434(world:World,objects:readonly MapObjectSelection[]):NativeControl[] {
  if(world.schemaVersion<434)return [];
  const lamps=objects.flatMap(object=>{if(object.kind!=='structure')return [];const s=world.structures.find(s=>s.id===object.id);return s&&colorLampPlayerUse434(world,s)?[s]:[];});
  if(!lamps.length)return [];
  const unlocked=advancedLightsUnlocked430(world),first=lamps[0]!,ids=lamps.map(s=>s.id),hex='#'+lampDisplayColor434(lampColor434(first)).toString(16).padStart(6,'0');
  const actions:NativeControl[]=[{...control('light-color-change','Couleur de lumière',()=>{subpage={kind:'light-color',structureIds:ids,...lampHueSaturation434(lampColor434(first))};},!unlocked,false,'Choisir la teinte et la saturation des lampes sélectionnées. Leur intensité reste identique.'),icon:'light-color',color:hex,disabledReason:unlocked?undefined:'La recherche Éclairage avancé est nécessaire.'}];
  if(unlocked)actions.push({...control('light-color-copy','Copier la couleur',()=>{lampClipboard434=lampHueSaturation434(lampColor434(first));},false,false,'Copier la teinte et la saturation de cette lumière.'),icon:'light-color-copy',color:hex,hotKey:'Misc4'},
    {...control('light-color-paste','Coller la couleur',()=>lampClipboard434&&send({type:'light-color',structureIds:ids,...lampClipboard434}),!lampClipboard434,false,'Appliquer la teinte et la saturation copiées à chaque lampe sélectionnée.'),icon:'light-color-paste',hotKey:'Misc5'});
  return actions;
}
function lampColorPage434(world:World,target:NonNullable<typeof subpage>):NativePage|null {
  const ids=target.structureIds??[],lamps=ids.map(id=>world.structures.find(s=>s.id===id));
  if(!ids.length||!advancedLightsUnlocked430(world)||lamps.some(s=>!s||!colorLampPlayerUse434(world,s)))return null;
  const valid=()=>subpage===target&&nativeInspectorSelectionKey(owner.readState?.()??latest)===selectionKey;
  const close=()=>{if(valid()){subpage=undefined;repaint();}};
  const choose=(hue:number,saturation:number)=>{if(valid()){target.hue=hue;target.saturation=saturation;repaint();}};
  const hue=target.hue??0,saturation=target.saturation??0,preview=lampColorFromHue434(hue,saturation);
  const rows:NativeRow[]=[{id:'light-color-preview',label:'Lumière choisie',controls:[{...control('light-color-preview','Aperçu',()=>undefined),color:'#'+lampDisplayColor434(preview).toString(16).padStart(6,'0')}]}];
  for(let row=0;row<7;row++)rows.push({id:`light-color-presets-${row}`,label:'',compact:true,controls:LAMP_PRESETS_434.slice(row*8,row*8+8).map((preset,index)=>({
    ...control(`light-color-preset-${row*8+index}`,preset.saturation===0?'Blanc':`${Math.round(preset.hue*360)}° · ${Math.round(preset.saturation*100)} %`,()=>choose(preset.hue,preset.saturation),false,hue===preset.hue&&saturation===preset.saturation),
    color:'#'+lampDisplayColor434(lampColorFromHue434(preset.hue,preset.saturation)).toString(16).padStart(6,'0'),maxWidth:58}))});
  for(const component of ['hue','saturation'] as const){const value=component==='hue'?hue:saturation,label=component==='hue'?'Teinte':'Saturation';rows.push({id:`light-color-${component}`,label,controls:[{...control(`light-color-${component}`,label,()=>undefined),kind:'slider',slider:{min:0,max:1,step:.001,value,format:x=>component==='hue'?`${Math.round(x*360)}°`:`${Math.round(x*100)} %`,update:x=>choose(component==='hue'?x:hue,component==='saturation'?x:saturation)}}]});}
  rows.push({id:'light-color-temperature',label:'Température de lumière',controls:[{...control('light-color-temperature','Du chaud au froid',()=>undefined),kind:'slider',slider:{min:1000,max:40000,step:100,value:target.kelvin??6600,format:x=>`${Math.round(x)} K`,update:x=>{if(valid()){const c=lampTemperature434(x);target.kelvin=x;choose(c.hue,c.saturation);}}}}]});
  const apply=async()=>{if(!valid())return;await send({type:'light-color',structureIds:ids,hue:target.hue??0,saturation:target.saturation??0});close();};
  return {id:'light-color-picker',title:ids.length>1?`Couleur des ${ids.length} lampes`:'Couleur de lumière',layout:'dialog',modal:true,forcePause:true,width:680,rows,
    actions:[control('light-color-default','Couleur d’origine',()=>{const c=lampHueSaturation434({red:214,green:148,blue:94});choose(c.hue,c.saturation);}),control('light-color-cancel','Annuler',close),control('light-color-apply','Appliquer',apply)],onClose:close,onAccept:apply};
}
/** CompPower.lastManualReconnector and recentlyConnectedNets: the networks
 * already tried by hand while the same device is clicked, shared by all. */
let reconnected660:{epoch:number|undefined;structureId:number;parents:number[]}|undefined;
async function reconnectPowerDevice660(structureId:number):Promise<void> {
  const parentOf=()=>((owner.readState?.()??latest).world?.structures.find(s=>s.id===structureId)?.power?.parentId)??null;
  if(!reconnected660||reconnected660.structureId!==structureId||reconnected660.epoch!==latest.epoch)reconnected660={epoch:latest.epoch,structureId,parents:[]};
  const tried=reconnected660,before=parentOf();
  if(before!==null&&!tried.parents.includes(before))tried.parents=[...tried.parents,before].slice(-64);
  await send({type:'power-reconnect-660',structureId,recent:tried.parents});
  // No untried network was left: the round starts again.
  const after=parentOf();if(after!==null&&tried.parents.includes(after))tried.parents=[];
}
/** Schema 660: one click is one command, whatever the number of things. */
function sendTogether660(commands:readonly Command[]):Promise<unknown> {
  return send(commands.length===1?commands[0]!:{type:'gizmo-group-660',commands});
}
/** The buttons several selected things share (Core GizmoGridDrawer), beside
 * the reverse designators of `mapObjectGroupActions`. */
function groupControls660(world:World,objects:readonly MapObjectSelection[]):{actions:NativeControl[];rows:NativeRow[]} {
  const structures=groupStructures660(world,objects),rows:NativeRow[]=[];
  const actions=groupGizmos660(world,objects).map(g=>control(g.id,`${g.label} (${g.commands.length})`,()=>{
    const beds=g.id==='special-prison-bed'?g.commands.flatMap(c=>c.type==='prison-bed'?[c]:[]):[];
    return beds.length?confirmPrisonBeds660(latest,owner,beds.map(c=>c.bedId),beds[0]!.enabled,()=>sendTogether660(g.commands)):sendTogether660(g.commands);
  },!g.commands.length,g.active===true,g.hint));
  const mortars=structures.filter(s=>s.mortar404&&Number(world.schemaVersion)>=649&&!foreignMortar644(world,s)),launchers=[...mortars,...structures.filter(s=>s.rocketSwarm414&&s.fuel?.ticks===ROCKET_SWARM_414.capacity)];
  if(launchers.length&&owner.targetMortar)actions.push({...control('mortar-target','Fixer la cible',()=>owner.targetMortar!(launchers[0]!.id,launchers.slice(1).map(s=>s.id)),false,false,'Choisir la case que toute la sélection vise.'),hotKey:'Misc4'});
  // StorageSettingsClipboard: the first of the group is copied, all receive.
  const stores=structures.filter(s=>s.shelf&&isShelfKind(s.kind));
  if(stores.length){
    const first=stores[0]!.shelf!.settings;
    actions.push({...control('storage-copy','Copier les réglages',()=>{storageClipboard=structuredClone({filters:first.filters,items:first.items,priority:first.priority,quality:first.quality,hitPoints:first.hitPoints,allowFresh:first.allowFresh,allowRotten:first.allowRotten,refused660:first.refused660});feedback='Réglages copiés.';},false,false,'Copier les réglages de stockage du premier meuble choisi.'),hotKey:'Misc4'},
      {...control('storage-paste',`Coller les réglages (${stores.length})`,()=>storageClipboard&&sendTogether660(stores.map(s=>({type:'shelf-policy',structureId:s.id,settings:structuredClone(storageClipboard!)}))),!storageClipboard,false,'Appliquer les réglages copiés à tous ces meubles.'),hotKey:'Misc5'});
    if(stores.length>1&&world.schemaVersion>=286){
      // StorageGroupUtility.StorageGroupMemberGizmos.
      const groups=new Set(stores.map(s=>s.shelf!.linked286?.groupId)),linked=stores.filter(s=>s.shelf!.linked286);
      actions.push(control('storage-link','Lier les réglages',()=>send({type:'shelf-link',structureIds:stores.map(s=>s.id)}),groups.size===1&&linked.length>0,false,'Partager les réglages du premier meuble choisi avec tous les autres.'));
      if(linked.length)actions.push(control('storage-unlink',`Délier les réglages (${linked.length})`,()=>sendTogether660(linked.map(s=>({type:'shelf-unlink',structureId:s.id}))),false,false,'Chaque meuble garde ses réglages et redevient indépendant.'));
    }
  }
  if(mortars.length){
    const shells=allowedShells649(mortars[0]!);
    actions.push(control('mortar-shells-copy','Copier les obus autorisés',()=>{mortarShellClipboard660=[...shells];feedback='Obus autorisés copiés.';}),
      control('mortar-shells-paste',`Coller les obus autorisés (${mortars.length})`,()=>mortarShellClipboard660&&sendTogether660(mortars.map(s=>({type:'mortar-shells',structureId:s.id,shells:[...mortarShellClipboard660!]}))),!mortarShellClipboard660));
  }
  const graves=structures.filter(s=>s.grave&&s.grave.corpseId===undefined);
  if(graves.length){
    const colonists=graves.every(s=>s.grave!.colonists),strangers=graves.every(s=>s.grave!.strangers);
    actions.push(control('grave-colonists',`Accepter les colons (${graves.length})`,()=>sendTogether660(graves.map(s=>({type:'grave-policy',graveId:s.id,colonists:!colonists,strangers:s.grave!.strangers}))),false,colonists),
      control('grave-strangers',`Accepter les étrangers (${graves.length})`,()=>sendTogether660(graves.map(s=>({type:'grave-policy',graveId:s.id,colonists:s.grave!.colonists,strangers:!strangers}))),false,strangers));
  }
  // BillUtility.Clipboard: the copied bill on every bench that makes it.
  const copy=billClipboard(latest.epoch),benches=copy?structures.filter(s=>s.bills&&!billPasteRefusal(world,s,copy)):[];
  if(copy&&benches.length)actions.push(control('bill-paste',`Coller la facture (${benches.length})`,()=>sendTogether660(benches.map(s=>({type:'bill-paste-660',structureId:s.id,recipe:copy.recipe,settings:structuredClone(copy.settings),...copy.worker?{worker:copy.worker}:{},...copy.pause?{pause:copy.pause}:{}}))),false,false,`Ajouter « ${PRODUCTION_RECIPES[copy.recipe].label} » avec ses réglages à chaque poste qui peut la faire.`));
  // BuildCopyCommand: the same construction for the whole selection.
  const copies=structures.length===objects.length?structures.map(s=>buildCopy346(world,s)):[];
  if(copies.length&&copies.every(c=>c&&c.tool===copies[0]!.tool&&c.material===copies[0]!.material))actions.push(control('object-action-copy','Copier',()=>{owner.tool(copies[0]!.tool);if(copies[0]!.material)owner.material(copies[0]!.material);},false,false,'Choisir la même construction et le même matériau dans l’Architecte.'));
  for(const choice of groupChoices660(world,objects,growingPlantLabel291)){
    if(choice.level){rows.push(numberRow(choice.id,choice.label,choice.level.value,0,choice.level.max,value=>sendTogether660(choice.commands(String(value)))));continue;}
    const select=control(choice.id,choice.label,()=>undefined,false,false,choice.hint);
    select.select={value:choice.value??'',options:[...choice.value?[]:[{value:'',label:'Plusieurs',disabled:true}],...choice.options??[]],onChange:async value=>{const commands=choice.commands(value);if(commands.length)await sendTogether660(commands);}};
    rows.push({id:choice.id,label:choice.label,hint:choice.hint,controls:[select]});
  }
  return {actions,rows};
}
function objectPage(world: World, objects: readonly MapObjectSelection[]): NativePage {
  const selected = objects[0]!, rows: NativeRow[] = [];
  if (objects.length > 1) {
    const counts = new Map<string, number>(); for (const object of objects) { const label = objectLabel(world, object); counts.set(label, (counts.get(label) ?? 0) + 1); }
    for (const [label, count] of counts) rows.push(row(`group-${rows.length}`, label, String(count)));
    const actions = mapObjectGroupActions(world, objects).map(action => control(`group-action-${action.id}`, `${action.label} (${action.commands.length})`, () => sendTogether660(action.commands),!action.commands.length,false,mapGizmoHint(action.id)));
    actions.push(...lampActions434(world,objects));
    const together=groupControls660(world,objects);actions.push(...together.actions);rows.push(...together.rows);
    // Core InspectPaneUtility.AdjustedLabelFor: one definition label (items
    // without their count) or « Divers », then « x » and the summed stack count.
    let base: string | undefined, same = true, total = 0;
    for (const object of objects) {
      const pile = object.kind === 'pile' ? world.piles.find(p => p.id === object.id) : undefined;
      const label = pile ? itemTitle(pile.item, ITEM_DEFINITIONS[pile.item].label) : objectLabel(world, object);
      total += pile?.quantity ?? 1; if (base === undefined) base = label; else if (base !== label) same = false;
    }
    return { id: 'inspect-object-group', title: `${same && base ? base : 'Divers'} ×${total}`, rows, actions };
  }
  const structure = selected.kind === 'structure' ? world.structures.find(s => s.id === selected.id) : undefined;
  const paneTabs: PaneTab[] = []; paneSpec = { tabs: paneTabs };
  const actions = mapObjectActions(world, selected).map(action => action.command ? command(`object-action-${action.id}`, action.label, action.command,false,false,mapGizmoHint(action.id)) : control(`object-action-${action.id}`, action.label, () => action.placementPileId === undefined ? undefined : owner.replant?.(action.placementPileId), !owner.replant));
  actions.push(...lampActions434(world,objects));
  if(structure)for(const action of serviceInspectionActions439(world,structure))actions.push(command(action.id,action.label,action.command));
  // Core BuildCopyCommandUtility: "Copier" selects the same construction and material.
  const selectedJob=selected.kind==='job'?selectedMapJob296(world,selected.id):undefined;
  const copy = structure ? buildCopy346(world, structure) : selectedJob ? buildCopyJob346(world,selectedJob) : undefined;
  if (copy) actions.push(control('object-action-copy', 'Copier', () => { owner.tool(copy.tool); if (copy.material) owner.material(copy.material); }, false, false, 'Choisir la même construction et le même matériau dans l’Architecte.'));
  rows.push(row('object-id', 'Identité', String(selected.id)));
  const wallProject=world.jobs.find(job=>job.wallDoor296?.plan&&(selected.kind==='structure'&&job.deconstruction?.structureId===selected.id||selected.kind==='job'&&(job.id===selected.id||job.wallDoor296.plan.id===selected.id)));
  if(wallProject?.wallDoor296?.plan&&owner.selectObject){
    const planId=wallProject.wallDoor296.plan.id,wallId=wallProject.deconstruction!.structureId;
    const target:MapObjectSelection=selected.kind==='job'&&selected.id===planId?{kind:'structure',id:wallId}:{kind:'job',id:planId};
    rows.push({id:'wall-door-inspection',label:'À cet emplacement',controls:[control(`wall-door-inspect-${target.kind}-${target.id}`,target.kind==='job'?'Inspecter le plan de porte':'Inspecter le mur',()=>{
      const current=owner.readState?.().world??latest.world;if(current&&mapObjectExists(current,target))owner.selectObject!(target);
    },false,false,'Changer d’élément inspecté sans annuler le plan ni la déconstruction.')]});
  }
  if (structure) {
    const max = structureMaxHp(structure), use = targetBuildingPlayerUse263(world, structure);
    if(max>0)rows.push(meterRow('structure-condition', 'Points de vie', Math.max(0, max - (structure.damage ?? 0)), max, undefined, `${Math.max(0, max - (structure.damage ?? 0))} / ${max}`));
    const wreck=structure.crashedShip462;
    if(wreck?.kind==='defoliator'){
      const radius=defoliatorRadius462(defoliatorAge462(wreck,effectiveCore297(world)));
      rows.push(row('ship-defoliation','Rayon de défoliation',`${radius.toLocaleString('fr-FR',{maximumFractionDigits:1})} cases`));
    }
    if(wreck?.kind==='psychic'){
      rows.push(row('ship-drone-gender','Genre visé',wreck.gender==='male'?'Masculin':'Féminin'),row('ship-drone-level','Intensité de l’onde',['Faible','Moyenne','Forte','Extrême'][wreck.level-2]));
    }
    rows.push(row('structure-orientation', 'Orientation', String(structure.orientation)));
    if (structure.material) rows.push(row('structure-material', 'Matériau', constructionMaterialLabel(structure.material)));
    if (structure.quality) rows.push(row('structure-quality', 'Qualité', structure.quality));
    pushArtTab(paneTabs,world,structure.art);
    const definition = STRUCTURE_DEFINITIONS[structure.kind]; rows.push(row('structure-size', 'Encombrement', `${definition.width} × ${definition.depth} cases`), row('structure-movement', 'Passage', definition.blocksMovement ? 'Bloque le déplacement' : 'Ne bloque pas le déplacement'));
    if (use && stationRecipes(structure).length) paneTabs.push({ id: 'bills', label: 'Factures', hint: 'Les factures de ce poste de travail (ITab_Bills).', width: 420, height: 480, margin: 10, rows: () => billRows(world,structure) });
    if (use && structure.shelf) paneTabs.push({ id: 'storage', label: 'Stockage', hint: 'Les réglages de stockage de ce meuble (ITab_Storage).', width: 480, height: 760, margin: 18, rows: () => storagePage(world, structure.id)?.rows ?? [] });
    if(isBookcaseKind383(structure.kind)){
      const content=readShelfInspection(world,structure);
      if(content){
        rows.push(row('bookcase-contents','Livres',`${content.piles.length} / ${content.capacity}`,'Bonus de lecture et de recherche dans la même pièce, jusqu’à +20 % ; livres protégés de la détérioration.'));
        paneTabs.push({id:'bookcase-books',label:'Livres',hint:'Les livres réellement contenus (ITab_ContentsBooks).',width:300,height:480,margin:10,rows:()=>content.piles.length?content.piles.map(p=>({id:`book-${p.id}`,label:p.book?.title??ITEM_DEFINITIONS[p.item].label,value:p.book?QUALITY_LABELS[p.book.quality]:undefined,controls:owner.selectObject?[control(`book-inspect-${p.id}`,'Inspecter',()=>owner.selectObject!({kind:'pile',id:p.id}))]:[]})):[row('bookcase-empty','Bibliothèque vide')]});
      }
    }
    if (use && !structure.ancientBed409 && minifiable(structure.kind)) actions.push(command('uninstall', 'Désinstaller', { type: 'designate', kind: 'uninstall', x: structure.x, z: structure.z, targetId: structure.id }));
    if (use && !structure.ancientBed409 && minifiable(structure.kind) && owner.placeFurniture) actions.push(control('reinstall', 'Réinstaller', () => owner.placeFurniture!(structure.id)));
    if (use && structure.door) rows.push(booleanRow('door-hold', 'Maintenir ouverte', !!structure.door.holdOpen, value => send({ type: 'door-policy', structureId: structure.id, setting: 'holdOpen', value })), booleanRow('door-forbidden', 'Interdire le passage', !!structure.door.forbidden, value => send({ type: 'door-policy', structureId: structure.id, setting: 'forbidden', value })));
    const toggle=requestedPowerToggle(world,structure);
    if(toggle){const power=booleanRow('power',structure.kind==='vent'?'Ouverture demandée':'Interrupteur demandé',toggle.active,on=>send(toggle.command(on)));power.controls![0]!.hint=`${mainKeyLabel('Command_TogglePower')?`Raccourci ${mainKeyLabel('Command_TogglePower')} · un`:'Un'} colon effectuera le changement demandé.`;rows.push(power);}
    if(use&&isPowerConnector(structure.kind)&&structure.power&&structure.power.parentId!==null)actions.push(control('power-reconnect','Reconnecter',()=>reconnectPowerDevice660(structure.id),false,false,'Relier l’appareil à un autre réseau électrique proche. Un nouvel appui essaie le suivant.'));
    // Building_OrbitalTradeBeacon and Building_SunLamp: a zone on the cells the building serves.
    if(use&&structure.kind==='orbital-beacon')actions.push(control('beacon-stockpile','Créer une réserve ici',()=>send({type:'area',action:'stockpile',...strokeOfCells(world,[...orbitalBeaconCells(world,structure)]),...storagePreset('stockpile')}),false,false,'Crée une réserve sur toutes les cases que la balise peut vendre, sauf celles déjà prises.'));
    if(use&&structure.kind==='sun-lamp')actions.push(control('sun-lamp-growing','Créer une zone de culture',()=>send({type:'area',action:'growing',...strokeOfCells(world,miniTurretRadiusCells(world,structure,SUN_LAMP_DISPLAY_RADIUS))}),false,false,'Crée une zone de culture sur toutes les cases assez éclairées par la lampe, sauf celles déjà prises.'));
    if (use && structure.fuel) rows.push(booleanRow('refuel', 'Autoriser le remplissage', structure.fuel.autoRefuel, enabled => send({ type: 'refuel-policy', structureId: structure.id, enabled })));
    if (use && ['table', 'table-square', 'table-long', 'table-large', 'campfire'].includes(structure.kind)) rows.push(booleanRow('gather-spot', 'Point de rencontre', structure.gatherSpot !== false, enabled => {
      const fresh = latest.world, current = fresh?.structures.find(current => current.id === structure.id);
      if (!fresh || !current || !['table', 'table-square', 'table-long', 'table-large', 'campfire'].includes(current.kind) || !targetBuildingPlayerUse263(fresh, current)) throw Error('Ce point de rencontre n’est plus disponible.');
      return send({ type: 'gather-spot', structureId: current.id, enabled });
    }));
    if (use && (structure.kind === 'heater' || structure.kind === 'cooler')) rows.push({ id: 'climate-target', label: 'Température de consigne', value: String(structure.heater?.target ?? structure.cooler?.target), controls: ([-10, -1, 1, 10, null] as const).map(offset => command(`climate-${offset}`, offset === null ? 'Réinitialiser' : signed(offset), structure.kind === 'heater' ? { type: 'heater-adjust', structureId: structure.id, offset } : { type: 'cooler-adjust', structureId: structure.id, offset })) });
    const power = powerInspection(world, structure); if (power) rows.push(row('power-details', 'Énergie et fonctionnement', undefined, power));
    if(structure.kind==='moisture-pump'&&structure.moistureProgress413!==undefined){
      const days=(structure.moistureProgress413/60000).toFixed(1),radius=moistureRadius413(structure.moistureProgress413).toFixed(1);
      rows.push(row('moisture-radius','Rayon asséché',`${radius} cases`,`${days} jours alimentés`));
    }
    if(use&&structure.kind==='long-range-scanner'){
      const current=structure.deepScanner?.target412??'gold';
      const choices=SCAN_ORES_412.map(ore=>command('scan-ore-'+ore,scanOreLabel412(ore),{type:'scanner-target412',structureId:structure.id,ore}));
      rows.push({id:'scanner-target',label:'Minerai recherché',controls:[selectOf('scanner-target','Choisir un minerai',scanOreLabel412(current),choices,false)]});
    }
    const brewing = brewingInspection265(world, structure); if (brewing) rows.push(row('brewing-details', 'Brassage et fermentation', undefined, brewing));
    const eggBox = eggBoxInspection374Text(world, structure); if (eggBox) rows.push(row('egg-box-content', 'Boîte à œufs', undefined, eggBox));
    const facilities = toolCabinetInspection355(world, structure); if (facilities) rows.push(row('tool-cabinet-links', structure.kind === 'tool-cabinet' ? 'Établis liés' : 'Installations liées', undefined, facilities));
    if (structure.battery) rows.push(meterRow('battery-energy', 'Énergie stockée', batteryWattDays(structure.battery), BATTERY_CAPACITY / BATTERY_ENERGY_SCALE, undefined, `${batteryWattDays(structure.battery).toFixed(2)} W·j`));
    if (structure.fuel) rows.push(meterRow('fuel-reserve', 'Combustible', structure.fuel.ticks, fuelLimit(structure.kind), 'Réserve réelle ; le remplissage exige les objets, l’accès et le travail disponibles.'));
    if (structure.breakdown) rows.push(row('breakdown', 'En panne', `Depuis ${((world.tick - structure.breakdown.brokenAt) / 250).toFixed(1)} h`, 'Remplacement réel d’un composant et travail de construction requis.'));
    if (structure.wind && use) rows.push(row('wind-output', 'Production éolienne actuelle', `${structure.wind.cachedWatts} W`), booleanRow('wind-auto-cut', 'Couper les plantes qui gênent le vent', structure.wind.autoCut, enabled => send({ type: 'wind-auto-cut', structureId: structure.id, enabled })));
    if(structure.rocketSwarm414){
      const {order,cooldownUntilCore}=structure.rocketSwarm414;
      const cooling=Math.max(0,(cooldownUntilCore??0)-world.tick*10);
      rows.push(row('rocket-swarm-stock','Roquettes',((structure.fuel?.ticks??0)/ROCKET_SWARM_414.fuelPerShot).toFixed(1)+' / 12'));
      if(order?.operatorId!==undefined){
        const operator=world.pawns.find(p=>p.id===order.operatorId);
        rows.push(row('rocket-swarm-status',order.approach415?'En approche':'Amorçage',operator?.name??'Colon'),
          {id:'rocket-swarm-fire',label:'Ordre',controls:[command('rocket-swarm-cancel','Annuler',{type:'rocket-swarm-cancel',structureId:structure.id})]});
      }
      else if(order)rows.push(row('rocket-swarm-fire','Salve',order.fired+' / 12'));
      else if(cooling)rows.push(row('rocket-swarm-cooling','Refroidissement',Math.ceil(cooling/60)+' s'));
      else if(use&&structure.fuel?.ticks===ROCKET_SWARM_414.capacity)
        rows.push({id:'rocket-swarm-fire',label:'Cible',controls:[control('rocket-swarm-target','Fixer la cible',()=>owner.targetMortar?.(structure.id))]});
    }
    if(structure.mortar404&&Number(world.schemaVersion)>=649&&!foreignMortar644(world,structure)){
      // Schema 649: the mortar is manned (JobDriver_ManTurret) and keeps a forced target.
      const m=structure.mortar404,job=m.man649,p=job?world.pawns.find(q=>q.id===job.pawnId):undefined,manned=mannedBy649(world,structure);
      const side=['sud','ouest','nord','est'][structure.orientation??0];
      const phase=!job?'':manned?' · en service':job.phase==='fetch'?' · va chercher de quoi charger':job.phase==='carry'?' · apporte de quoi charger':job.phase==='refuel'?' · remplace le canon':' · se rend au mortier';
      const shells=allowedShells649(structure).map(id=>MORTAR_SHELLS_404[id].label).join(', ')||'Aucun';
      rows.push(row('mortar-operator','Service',p?`${p.name}${phase}`:'Personne : clic droit d’un colon, « Servir le mortier »',`Case de service côté ${side}.`),
        row('mortar-barrel','Canon renforcé',`${m.barrelShots} / 20 tirs`),
        row('mortar-shell','Chambre',m.shell?MORTAR_SHELLS_404[m.shell].label:'Vide'),
        row('mortar-cooldown','Recharge',m.cooldownUntilCore>effectiveCore297(world)?`${((m.cooldownUntilCore-effectiveCore297(world))/60).toFixed(1)} s${manned?'':' (à l’arrêt sans servant)'}`:'Prêt'),
        row('mortar-forced','Cible imposée',m.forced649?`${m.forced649.x}, ${m.forced649.z}`:'Aucune : cibles choisies par le servant'),
        row('mortar-shells','Obus autorisés',shells));
      if(use){
        rows.push({id:'mortar-fire',label:'Cible',controls:[control('mortar-target','Fixer la cible',()=>owner.targetMortar?.(structure.id)),...(m.forced649||m.order?[command('mortar-cancel','Annuler la cible',{type:'mortar-cancel',structureId:structure.id})]:[])]});
        if(m.shell)actions.push(command('mortar-extract','Retirer l’obus',{type:'mortar-extract-660',structureId:structure.id},false,false,'Sortir l’obus chargé et le poser à côté du mortier.'));
        rows.push(booleanRow('mortar-hold-fire','Cesser le feu',!!m.holdFire649,enabled=>send({type:'mortar-hold-fire',structureId:structure.id,enabled})));
        const allowed=allowedShells649(structure);
        for(const id of Object.keys(MORTAR_SHELLS_404) as (keyof typeof MORTAR_SHELLS_404)[])
          rows.push(booleanRow(`mortar-shell-${id}`,`Autoriser : ${MORTAR_SHELLS_404[id].label}`,allowed.includes(id),enabled=>send({type:'mortar-shells',structureId:structure.id,shells:enabled?[...allowed,id]:allowed.filter(x=>x!==id)})));
      }
    }else     if(structure.mortar404){
      const m=structure.mortar404,p=mortarOperator404(world,structure);
      const side=['sud','ouest','nord','est'][structure.orientation??0];
      rows.push(row('mortar-operator','Service',p?.name??'Colon mobilisé requis',`Case de service côté ${side}.`),
        row('mortar-barrel','Canon renforcé',`${m.barrelShots} / 20 tirs`),
        row('mortar-shell','Chambre',m.shell?MORTAR_SHELLS_404[m.shell].label:'Vide'));
      if(use&&p){
        const available=new Set(world.piles.flatMap(q=>q.owner.type==='ground'&&Math.abs(q.owner.x-p.x)+Math.abs(q.owner.z-p.z)<=1&&(isMortarShell404(q.item)||q.item==='reinforced-barrel')?[q.item]:[]));
        const choices=[...available].filter(item=>item==='reinforced-barrel'?m.barrelShots===0:m.shell===null)
          .map(item=>command(`load-${item}`,ITEM_DEFINITIONS[item].label,{type:'mortar-load',structureId:structure.id,item}));
        if(choices.length&&!m.order)rows.push({id:'mortar-load',label:'Charger',controls:[selectOf('mortar-load','Choisir un objet','',choices,false)]});
        if(m.order)rows.push({id:'mortar-fire',label:'Préparation du tir',controls:[command('mortar-cancel','Annuler',{type:'mortar-cancel',structureId:structure.id})]});
        else if(m.shell&&m.barrelShots)rows.push({id:'mortar-fire',label:'Cible',controls:[control('mortar-target','Fixer la cible',()=>owner.targetMortar?.(structure.id))]});
      }
    }
    if (structure.turret) {
      rows.push(row('turret-ammo', 'Réserve de tir', `${(structure.turret.ammoQ / 4).toFixed(2)} tirs`), row('turret-target', 'Cible actuelle', structure.turret.targetKey ?? 'Aucune'), row('turret-phase', 'Canon', structure.turret.warmup ? `Préparation · ${(structure.turret.warmup.remainingCore / 60).toFixed(2)} s` : structure.turret.burst ? 'Rafale engagée' : structure.turret.cooldownCore > 0 ? `Récupération · ${(structure.turret.cooldownCore / 60).toFixed(2)} s` : 'Disponible'));
      if (use) rows.push(booleanRow('turret-hold-fire', 'Cesser le feu', structure.turret.holdFire, enabled => send({ type: 'turret-hold-fire', structureId: structure.id, enabled })), booleanRow('turret-auto-reload', 'Rechargement automatique', structure.turret.autoReload, enabled => send({ type: 'turret-auto-reload', structureId: structure.id, enabled })));
    }
  } else if(selected.kind==='infestation-tunnel'){
    rows.push(row('infestation-state','Activité','La roche se soulève. Des insectes approchent.'));
  } else if(selected.kind==='meteorite-incoming'){
    const fall=world.meteorites465?.incoming.find(t=>t.id===selected.id);
    if(fall)rows.push(row('meteorite-impact','Impact dans',`${(Math.max(0,fall.impactCore-effectiveCore297(world))/60).toLocaleString('fr-FR',{maximumFractionDigits:1})} s`));
  } else if (selected.kind === 'pile') {
    const pile = world.piles.find(pile => pile.id === selected.id); if (pile) {
      const max = pileMaxHp(pile, world.schemaVersion), info = itemInformation(pile, world);
      pushArtTab(paneTabs,world,pile.weapon?.art561);
      rows.push(row('pile-quantity', 'Quantité', String(pile.quantity)), meterRow('pile-condition', 'Points de vie', Math.max(0, max - pileDamage(pile)), max, undefined, `${Math.max(0, max - pileDamage(pile))} / ${max}`), ...info.rows.map((fact, index) => ({...row(`pile-information-${index}`, `${fact.category} · ${fact.label}`, fact.value, fact.description),infoCategory:fact.category})));
      if(world.schemaVersion>=417&&pile.item==='resurrector-mech-serum'&&pile.owner.type==='ground'&&owner.targetUtility416){
        const users=world.pawns.filter(p=>isColonist(p)&&!p.prisoner&&!p.medicalSleep&&!p.mental?.crisis&&p.state!=='dead'&&p.state!=='downed');
        const use=control('resurrection-user','Choisir qui administre le sérum',()=>undefined,!users.length);
        use.select={value:'',options:[{value:'',label:'Choisir un colon',disabled:true},...users.map(p=>({value:String(p.id),label:p.name}))],
          onChange:value=>{const user=users.find(p=>String(p.id)===value);if(user)owner.targetUtility416?.(user.id,pile.id,'corpse');}};
        rows.push({id:'resurrection',label:'Ressusciter',hint:'Choisissez qui administrera le sérum sur la dépouille.',controls:[use]});
      }
      if(pile.book&&(Number(world.schemaVersion)===295||(Number(world.schemaVersion)===296||isCorePhysicalSchema297(Number(world.schemaVersion))))){
        const readLabel=pile.item==='novel'?'Lire ce roman':'Lire cet ouvrage';
        const readers=world.pawns.filter(p=>isColonist(p)&&!p.prisoner&&!p.visitor&&p.state!=='dead');
        const readerChoices=new Map(readers.map(p=>[p.id,command(`book-read-${p.id}`,'Lire', {type:'read-book-295',pawnId:p.id,bookId:pile.id})]));
        const readerSelect=control('book-read-select','Choisir un lecteur',()=>undefined,!readers.length);
        readerSelect.select={value:'',options:[{value:'',label:'Choisir un lecteur',disabled:true},...readers.map(p=>{
          const reason=readingRefusal295(world,p,pile,true);return {value:String(p.id),label:p.name,hint:reason??readLabel,disabled:!!reason};
        })],onChange:async value=>{const id=Number(value);if(!Number.isSafeInteger(id))return;await readerChoices.get(id)?.onActivate();}};
        rows.push({id:'book-read',label:readLabel,hint:'Ordre direct : la politique règle seulement la sélection automatique. Le lecteur doit atteindre et porter le même exemplaire.',controls:[readerSelect]});
      }
      if (pile.weapon || pile.apparel) {
        const allowed = !(pile.apparel ?? pile.weapon)!.forbidden, apparel = !!pile.apparel;
        rows.push(row('equipment-permission-state', 'Usage et transport de cet objet', allowed ? 'Autorisé' : 'Interdit'));
        actions.push(control('equipment-permission', allowed ? 'Interdire cet objet' : 'Autoriser cet objet', () => {
          const current = latest.world?.piles.find(current => current.id === pile.id);
          if (!current || current.owner.type !== 'ground' || (apparel ? !current.apparel : !current.weapon)) throw Error('Cet objet n’est plus disponible au sol.');
          return send(apparel ? { type: 'apparel-permission', itemId: current.id, allowed: !allowed } : { type: 'weapon-permission', itemId: current.id, allowed: !allowed });
        }));
      }
      if (world.schemaVersion >= 256 && eggSpeciesForItem256(pile.item)) {
        const allowed = eggAllowedForPlayer256(pile), genericPermission = actions.findIndex(action => action.id === 'object-action-material-permission');
        if (genericPermission >= 0) actions.splice(genericPermission, 1);
        rows.push(row('egg-permission-state', 'Usage et transport de cet œuf', allowed ? 'Autorisé' : 'Interdit'));
        actions.push(control('egg-permission', allowed ? 'Interdire cet œuf' : 'Permettre cet œuf', () => {
          const current = latest.world?.piles.find(current => current.id === pile.id);
          if (!current || !eggSpeciesForItem256(current.item)) throw Error('Cet œuf n’est plus disponible.');
          return send({ type: 'egg-forbid', pileId: current.id, forbidden: allowed });
        }));
      }
      if (pile.corpse || pile.humanCorpse) rows.push(row('corpse-stage', 'État de la dépouille', ({ fresh: 'Fraîche', rotting: 'En décomposition', desiccated: 'Desséchée' })[corpseStage(pile, world.tick)]));
      if(pile.corpse?.consumedParts){const model=medicalModel(pile.corpse.health);for(const missing of pile.corpse.consumedParts)rows.push(row(`corpse-missing-${missing.part}`,model.byId[missing.part].label,'Partie consommée après le décès'));}
      if (pile.prostheticWork273 || pile.smithingWork || pile.artWork || pile.gunWork || pile.flakWork || pile.componentWork || pile.unfinished) actions.push(command('cancel-unfinished', 'Annuler cet ouvrage', { type: 'cancel-unfinished', itemId: pile.id }));
    }
  } else if (selected.kind === 'resource') {
    const resource = world.resources.find(resource => resource.id === selected.id); if (resource) { const max = resourceMaxHp(resource); rows.push(meterRow('resource-hp', 'Points de vie', max - (resource.damage ?? 0), max, undefined, `${max - (resource.damage ?? 0)} / ${max}`), row('resource-amount', 'Quantité enregistrée', String(resource.amount))); if (resource.kind !== 'rock') rows.push(row('resource-growth', 'Croissance et récolte', undefined, plantInspection(world, resource))); }
    if (resource?.blight) actions.push(control('cut-blighted-crops', 'Couper tous les plants malades', () => {
      if (!latest.world?.resources.some(current => current.id === resource.id && current.blight)) throw Error('Ce plant n’est plus atteint.');
      return send({ type: 'cut-blighted-crops' });
    }));
  } else if (selected.kind === 'rock') {
    // Core InspectPaneFiller.DrawHealth: the HitPoints bar of the Mineable
    // (Granite 900, compacted steel 1500…); Mineable adds no inspect string.
    const tile = world.tiles[selected.id];
    if (tile?.terrain === 'rock') { const max = rockMaxHP(tile), current = Math.max(0, max - (tile.miningDamage ?? 0)); rows.push(meterRow('rock-hp', 'Points de vie', current, max, undefined, `${current} / ${max}`)); }
  } else if (selected.kind === 'stockpile') {
    const currentZoneId = () => {
      const cell = latest.world?.stockpiles.find(cell => cell.id === selected.id);
      if (!cell) throw Error('Cette réserve n’est plus disponible.');
      return stockpileZoneId(cell);
    };
    paneTabs.push({ id: 'storage', label: 'Stockage', hint: 'Les réglages de cette zone de stockage (ITab_Storage).', width: 480, height: 760, margin: 18, rows: () => storagePage(world, undefined, selected.id)?.rows ?? [] });
    if (owner.resizeZone) actions.push(control('stockpile-expand', 'Agrandir la zone', () => owner.resizeZone!('stockpile', currentZoneId(), false)), control('stockpile-shrink', 'Réduire la zone', () => owner.resizeZone!('stockpile', currentZoneId(), true)));
    actions.push(...renameZoneControls657(world, 'stockpile', currentZoneId));
    actions.push(control('delete-stockpile', 'Supprimer la zone', () => send({ type: 'delete-zone', kind: 'stockpile', zoneId: currentZoneId() })));
  }
  else if (selected.kind === 'growing') {
    const zone = world.growingZones.find(zone => zone.id === selected.id); if (zone) rows.push(row('growing-size', 'Surface de culture', `${zone.cells.length} cases`), booleanRow('allow-sow', 'Autoriser les semis', zone.allowSow, allowSow => send({ type: 'growing-policy', zoneId: zone.id, allowSow, allowCut: zone.allowCut })), booleanRow('allow-cut', 'Couper les plantes indésirables', zone.allowCut, allowCut => send({ type: 'growing-policy', zoneId: zone.id, allowSow: zone.allowSow, allowCut })));
    if (owner.resizeZone) actions.push(control('growing-expand', 'Agrandir la zone', () => owner.resizeZone!('growing', selected.id, false)), control('growing-shrink', 'Réduire la zone', () => owner.resizeZone!('growing', selected.id, true)));
    actions.push(...renameZoneControls657(world, 'growing', () => selected.id));
    actions.push(command('delete-growing', 'Supprimer la zone', { type: 'delete-zone', kind: 'growing', zoneId: selected.id }));
  } else if (selected.kind === 'plan') {
    // Schema 369: Plan.GetInspectString and the plan gizmos (hide, expand,
    // shrink, change colour, delete). Copy and rename are not offered.
    const plan = planById369(world, selected.id);
    if (plan) {
      rows.push(row('plan-size', 'Taille', `${plan.cells.length} case${plan.cells.length > 1 ? 's' : ''}`));
      if ((world.plans369?.plans.length ?? 0) > 1) rows.push(row('plan-total', 'Surface planifiée totale', `${totalPlanArea369(world)} cases`));
      const color = control('plan-color-select', 'Changer de couleur', () => undefined);
      const colorChoices=new Map(PLAN_COLORS_369.map(value=>[value,command(`plan-color-${value}`,'Changer de couleur',{ type: 'plan-369', action: 'color', planId: plan.id, color: value })]));
      color.select = { value: plan.color, options: PLAN_COLORS_369.map(value => ({ value, label: PLAN_COLOR_DEFS_369[value].label })),
        onChange: async value => { if (isPlanColor369(value) && value !== plan.color) await colorChoices.get(value)?.onActivate(); } };
      rows.push({ id: 'plan-color', label: 'Couleur', value: PLAN_COLOR_DEFS_369[plan.color].label, controls: [color] });
      actions.push(command('plan-hide', plan.hidden ? 'Afficher le plan' : 'Masquer le plan', { type: 'plan-369', action: 'hide', planId: plan.id, hidden: !plan.hidden }));
      if (owner.editPlan369) actions.push(control('plan-expand', 'Agrandir le plan', () => owner.editPlan369!(plan.id, false)), control('plan-shrink', 'Réduire le plan', () => owner.editPlan369!(plan.id, true)));
      actions.push(command('plan-delete', 'Supprimer le plan', { type: 'plan-369', action: 'delete', planId: plan.id }));
    }
  } else if (selected.kind === 'packed') { const packed = world.packed.find(p => p.building.id === selected.id); if (packed) { const building = packed.building, max = structureMaxHp(building); rows.push(row('packed-label', 'Meuble emballé', constructionThingLabel(buildingLabels[building.kind],building)), meterRow('packed-health', 'Points de vie conservés', max - (building.damage ?? 0), max, undefined, `${max - (building.damage ?? 0)} / ${max}`), row('packed-material', 'Matériau', building.material?constructionMaterialLabel(building.material):'Matériau non renseigné'), row('packed-quality', 'Qualité', building.quality ?? 'Sans qualité')); if (owner.placeFurniture) actions.push(control('install-packed', 'Installer', () => owner.placeFurniture!(selected.id))); } }
  else if (selected.kind === 'job') {
    const parent=world.jobs.find(job=>job.wallDoor296?.plan?.id===selected.id),job=selectedMapJob296(world,selected.id);
    if(job&&parent){
      rows.push(row('job-kind','Projet',constructionThingLabel(buildingLabels[job.kind as Structure['kind']],job)),
        row('job-state','Étape','Retrait du mur','Le mur reste en place jusqu’à sa déconstruction réelle. La porte sera ensuite approvisionnée et construite.'),
        row('job-worker','Démontage',world.pawns.find(pawn=>pawn.id===parent.reservedBy)?.name??'En attente d’un constructeur'),
        ...constructionMaterialLines(job).map(line=>row(`job-material-${line.item}`,line.label,`0 / ${line.required}`,'Aucune ressource de la future porte n’est encore livrée.')));
    }else if(job){const diagnostic=queryJobStatus(world,job);rows.push(row('job-kind','Travail',job.kind in buildingLabels?constructionThingLabel(buildingLabels[job.kind as Structure['kind']],job):job.kind),row('job-state','État',job.status==='active'?'En cours':'En attente',diagnostic.reason),row('job-worker','Réservation',world.pawns.find(pawn=>pawn.id===job.reservedBy)?.name??'Aucune'),...constructionMaterialLines(job,world,job).map(line=>({...row(`job-material-${line.item}`,line.label,`${line.delivered} / ${line.required}`),inspectPane:true as const})));}
  }
  return { id: `inspect-${selected.kind}-${selected.id}`, title: objectLabel(world, selected), subtitle: objectDescription(world, selected), rows, actions, layout: 'inspector' };
}

const formingUi658 = (): FormingUi658 => ({ send, confirm: (_id, title, lines, apply) => confirmForming658(latest, owner, title, lines, apply) });
function animalPage(world: World, animalId: number): NativePage | null {
  const animal = world.wildlife?.animals.find(animal => animal.id === animalId); if (!animal) return null;
  const species = animalSpecies(animal.species), body = animalBody(animal), model = animalBodyModel(animal.species, animal.ageTicks, animal.growthTracker?.value), dead = animal.state === 'dead';
  const rows: NativeRow[] = [row('animal-identity', `${animal.sex === 'female' ? 'Femelle' : 'Mâle'} · ${{ baby: 'Petit', juvenile: 'Jeune', adult: 'Adulte' }[animalLifeStage(animal)]} · ${animal.domestic ? 'Domestique' : 'Sauvage'}`, `${animal.x}, ${animal.z}`), row('animal-activity', 'Activité', animalActivity(world, animal)), row('animal-age', 'Âge', `${(animal.ageTicks / 6000).toFixed(1)} jours`), row('animal-size', 'Taille corporelle', animalBodySize(animal).toFixed(3)), row('animal-daily-food', 'Nutrition quotidienne', animalFoodPerDay(animal).toFixed(3)), meterRow('animal-food', 'Nourriture', animal.food, animalNutritionMax(animal)), meterRow('animal-rest', 'Repos', animal.rest)];
  rows.push({...row('animal-wildness','Caractère sauvage',pct(animalWildness315(animal.species)),'Le caractère sauvage propre à cette espèce influe sur l’apprivoisement et l’entretien du dressage.'),infoCategory:'Dressage et vie animale'});
  {const trainability=animalTrainability593(animal.species);rows.push({...row('animal-trainability','Trainabilité',trainability==='Advanced'?'Élevée':trainability==='Intermediate'?'Intermédiaire':'Aucune','Le profil de l’espèce détermine les aptitudes de dressage accessibles.'),infoCategory:'Dressage et vie animale'});}
  if (!dead) for (const [key, value] of Object.entries(body.capacities)) rows.push(meterRow(`animal-capacity-${key}`, capacityLabels[key] ?? key, value, 1, capacityHelp[key]));
  rows.push(...bodyRows(animal.health, part => model.byId[part]?.label ?? part));
  if (animal.pregnancy) rows.push(meterRow('pregnancy', 'Gestation', animal.pregnancy.progress, gestationTicks(animal.species), `Père : ${animal.pregnancy.fatherId}`));
  if (animal.parents) rows.push(row('parents', 'Parents', `Mère ${animal.parents.motherId} · Père ${animal.parents.fatherId}`));
  if (animal.domestic) {
    if(world.schemaVersion>=425&&animal.health?.scaria261)rows.push({...row('animal-cure-scaria','Gu\u00e9rir la scaria',animal.health.scaria261.cureRequested425?'Op\u00e9ration demand\u00e9e':undefined,'M\u00e9decine 8, 3 m\u00e9dicaments industriels ou meilleurs et animal \u00e0 terre dans un couchage.'),controls:[command('animal-cure-scaria',animal.health.scaria261.cureRequested425?'Annuler':'Demander',{type:'animal-cure-scaria',animalId,enabled:!animal.health.scaria261.cureRequested425},dead||!animal.health.scaria261.cureRequested425&&animal.state!=='downed')]});
    rows.push(meterRow('animal-tameness', 'Familiarité', animal.domestic.tameness, 5, undefined, `${animal.domestic.tameness} / 5`), {...row('animal-care','Soins vétérinaires'),controls:[nativeMedicalCare('animal-care',animal.domestic.care,care=>send({type:'animal-care-policy',animalId,care}),dead)]});
    for (const skill of world.schemaVersion>=414?['obedience','release','rescue','haul'] as const:['obedience','haul'] as const) { const training = readAnimalTraining282(animal, skill), reason = trainingRefusal282(world, animal, skill); rows.push({ id: `training-${skill}`, label: ANIMAL_TRAINING_LABELS_282[skill], value: `${training.steps} / ${training.maxSteps}${training.learned ? ' · Acquis' : ''}`, detail: reason, controls: [command(`train-${skill}`, training.wanted ? 'Ne plus demander' : 'Demander', { type: 'animal-training', animalId, skill, wanted: !training.wanted }, dead || !!reason)] }); }
    if (supportsAnimalAreas287(animal.species) && world.schemaVersion >= 287) { const choice = currentAnimalAreaChoice287(world, animal); rows.push({ id: 'animal-area', label: 'Zone autorisée', value: choice === null ? 'Sans restriction' : choice.kind === 'home' ? 'Foyer' : world.allowedAreas?.find(area => area.id === choice.areaId)?.label ?? 'Zone absente', controls: [command('animal-unrestricted', 'Sans restriction', { type: 'animal-area-assign', animalId, choice: null }, dead), command('animal-home', 'Foyer', { type: 'animal-area-assign', animalId, choice: { kind: 'home' } }, dead), ...(world.allowedAreas ?? []).map(area => command(`animal-area-${area.id}`, area.label, { type: 'animal-area-assign', animalId, choice: { kind: 'allowed', areaId: area.id } }, dead))] }); }
    const masterId = animal.training?.masterId ?? animal.startingPet?.masterId;
    const obedient = world.schemaVersion >= 407 && readAnimalTraining282(animal, 'obedience').learned;
    if (obedient && !dead) {
      // TrainableUtility.MasterSelectButton, as in the Animals table.
      const people = masterCandidates657(world), currentMaster = masterId === undefined ? 'animal-master-none' : `animal-master-${masterId}`;
      const entries = [command('animal-master-none', '(aucun)', { type: 'animal-master', animalId, masterId: null }),
        ...masterId === undefined || people.some(p => p.id === masterId) ? [] : [control(`animal-master-${masterId}`, world.campaignPeople?.find(person => person.id === masterId)?.name ?? 'Personne hors carte', () => undefined, true)],
        ...people.map(p => { const refusal = masterRefusal657(world, animal, p); return command(`animal-master-${p.id}`, masterLabel657(p, animal) + (refusal ? ` (${refusal})` : ''), { type: 'animal-master', animalId, masterId: p.id }, !!refusal, p.id === masterId, refusal); })];
      rows.push({ id: 'animal-master', label: 'Maître', controls: [selectOf('animal-master-select', entries.find(entry => entry.id === currentMaster)?.label ?? '(aucun)', currentMaster, entries)] });
    } else if (masterId !== undefined) rows.push(row('animal-master', 'Maître', world.pawns.find(pawn => pawn.id === masterId)?.name ?? world.campaignPeople?.find(person => person.id === masterId)?.name ?? 'Personne hors carte'));
    const bondId = animal.startingPet?.bondedPawnId;
    if (bondId !== undefined) rows.push(row('animal-bond', 'Lien', world.pawns.find(pawn => pawn.id === bondId)?.name ?? world.campaignPeople?.find(person => person.id === bondId)?.name ?? 'Personne hors carte'));
    if(obedient)for(const [setting,label,key] of [
      ['drafted','Suivre en mobilisation','followDrafted407'],['fieldwork','Suivre sur le terrain','followFieldwork407'],
    ] as const)rows.push(booleanRow('animal-follow-'+setting,label,!!animal.training?.[key],
      enabled=>send({type:'animal-master-follow',animalId:animal.id,setting,enabled})));
    if (animal.domestic.bedId !== undefined) rows.push(row('animal-bed', 'Couchage attribué', String(animal.domestic.bedId)));
    if (animal.domestic.penMarkerId !== undefined) rows.push(row('animal-pen', 'Marqueur d’enclos', String(animal.domestic.penMarkerId)));
    const product = productKind(animal); if (product) rows.push(meterRow('animal-product', product === 'milk' ? 'Maturité du lait' : 'Maturité de la laine', productFullness(animal), 1, productFullness(animal) >= 1 ? 'Prêt à récolter par un éleveur' : undefined));
  }
  if (world.schemaVersion >= 221 && animal.domestic && animal.state === 'downed' && !animal.health?.death) {
    const workers = world.pawns.filter(isColonist);
    rows.push({ id: 'animal-rescue', label: 'Secourir cet animal', detail: workers.length ? 'Un médecin disponible rejoint cet animal puis le porte vers un couchage libre et accessible.' : 'Aucun colon présent.',
      controls: [selectOf('animal-rescue-select', 'Secourir cet animal', '', workers.map(worker => {
        const reason = animalRescueReason(world, worker, animal);
        return control(`animal-rescue-${worker.id}`, `Secourir · ${worker.name}`, async gesture => {
          const fresh = latest.world, person = fresh?.pawns.find(person => person.id === worker.id), patient = fresh?.wildlife?.animals.find(patient => patient.id === animalId);
          if (!fresh || !person || !patient) throw Error('Le colon ou l’animal n’est plus présent.');
          for(const order of personalOrderCommands378(fresh,{type:'order-animal-rescue',pawnId:person.id,animalId:patient.id},!!gesture?.shift))await send(order);
        }, !!reason, false, reason ?? 'Rejoindre l’animal puis le porter jusqu’à un couchage accessible.');
      }), !workers.length)] });
  }
  const tame = tameRefusal(world, animal), slaughter = slaughterRefusal(world, animal), hunted = world.hunting?.targets.includes(animalId) ?? false;
  const actions: NativeControl[] = animal.domestic ? [command('animal-slaughter', animal.domestic.slaughter ? 'Annuler l’abattage' : 'Abattre', { type: 'slaughter', animalId, enabled: !animal.domestic.slaughter }, dead || !!slaughter, !!animal.domestic.slaughter, slaughter),
    ...(isExecuteRelease364(world.schemaVersion) ? [command('animal-release-wild', animal.domestic.release364 ? 'Annuler la remise en liberté' : 'Relâcher dans la nature', { type: 'release-wild', animalId, enabled: !animal.domestic.release364 }, dead, !!animal.domestic.release364, 'Un soigneur emmène l’animal dehors puis le relâche : il redevient sauvage et quitte la colonie.')] : []),
    ...(Number(world.schemaVersion) >= NAMES_SCHEMA_657 && !dead ? [control('animal-rename', 'Renommer', () => openRename657('animal-rename-dialog', 'Renommer l’animal', animal.startingPet?.numerical ? '' : actualAnimalName256(animal) ?? '', 16, name => ({ type: 'rename-657', target: 'animal', id: animalId, name }), '1 à 16 lettres ou chiffres, espaces, apostrophes, points ou tirets.'), false, false, 'Donner un nom à cet animal.')] : [])] : [command('animal-hunt', hunted ? 'Annuler la chasse' : 'Chasser', { type: 'hunt', animalId, enabled: !hunted }, dead, hunted), command('animal-tame', animal.taming?.designated ? 'Annuler l’apprivoisement' : 'Apprivoiser', { type: 'tame', animalId, enabled: !animal.taming?.designated }, dead || !animal.taming?.designated && !!tame, !!animal.taming?.designated, tame ?? `Animaux ${handlingSkill(animal.species)} minimum`)];
  if (animal.domestic && !dead) actions.push(...formingPawnControls658(world, animalId, formingUi658()));
  paneSpec = animalPane(world, animal, rows, dead);
  return { id: `inspect-animal-${animalId}`, title: actualAnimalName256(animal) ?? `${animalTitle(animal.species, species.label)} ${animalId}`, subtitle: animalDescription(animal.species), rows, actions, layout: 'inspector' };
}
/** One chooser for several commands (a `FloatMenu` of a gizmo). */
function selectOf(id: string, label: string, current: string, entries: readonly NativeControl[], disabled = false): NativeControl {
  const chooser = control(id, label, () => undefined, disabled);
  chooser.select = { value: current, options: entries.map(entry => ({ value: entry.id, label: entry.label, hint: entry.hint, disabled: entry.disabled })), onChange: async (value,gesture) => { await entries.find(entry => entry.id === value)?.onActivate(gesture); } };
  return chooser;
}
type WildAnimalView = NonNullable<World['wildlife']>['animals'][number];
/** Material ownership is the same authority for local hauling and caravan
 * loading. A job reservation or future load manifest is not possession. */
function animalGear(world:World,animal:WildAnimalView):GearRowSpec[]{
  const gear:GearRowSpec[]=world.piles.filter(pile=>pile.owner.type==='inventory'&&pile.owner.pawnId===animal.id).map(pile=>{
    const unit=physicalTravelUnitMass(pile,world.schemaVersion),label=pile.book?.title??itemTitle(pile.item,ITEM_DEFINITIONS[pile.item].label);
    return{id:`inventory-${pile.id}`,icon:`item-${pile.item}`,label:`${label}${pile.quantity>1?` ×${pile.quantity}`:''}`,grams:unit===undefined?undefined:unit*pile.quantity,hint:`${label} · Quantité ${pile.quantity} · Réellement porté par cet animal.`,info:control(`item-information-${pile.id}`,'Informations',()=>{subpage={kind:'item',itemId:pile.id};},false,false,'Consulter cet objet transporté')};
  });
  for(const pack of world.packed)if(pack.owner.type==='inventory'&&pack.owner.pawnId===animal.id)gear.push({id:`packed-${pack.building.id}`,icon:pack.building.kind,label:`${buildingTitle(pack.building.kind,buildingLabels[pack.building.kind])} (emballé)`,grams:groupPackedMassGrams258(pack,world.schemaVersion),hint:'Meuble original emballé, déjà chargé sur cet animal.'});
  return gear;
}
/** Core `InspectPaneFiller` and the `ITab`s of an animal (`Races_Animal_Base`
 * inspectorTabs: health, needs, training, social, log; its needs tab is hidden
 * for a wild animal, its training tab for one that is not the colony's). */
function animalPane(world: World, animal: WildAnimalView, rows: NativeRow[], dead: boolean): PaneSpec {
  const species = animalSpecies(animal.species), body = animalBody(animal), model = animalBodyModel(animal.species, animal.ageTicks, animal.growthTracker?.value), find = (id: string) => rows.find(entry => entry.id === id);
  const health = animal.health, fill = health ? summaryHealthPercent(health) : 1;
  const condition = dead ? 'Mort' : animal.state === 'downed' ? 'À terre' : health?.injuries.some(injury => injury.scar === undefined) ? 'Blessé' : 'En bonne santé';
  const gauges: PaneGauge[] = [{ id: 'health', label: condition, fill, color: '#bdb39c', hint: `Santé générale ${pct(fill)} · ${condition}. Le détail est dans l’onglet Santé.` }];
  const area = find('animal-area');
  if (area?.controls?.length && !dead) gauges.push({ id: 'area', label: area.value ?? 'Zone', fill: 1, color: '#b9ad96', hint: 'Zone autorisée : cliquer pour la changer. Les zones se gèrent dans Assignations.', select: selectOf('animal-area-select', 'Zone autorisée', area.controls.find(entry => entry.label === area.value)?.id ?? '', area.controls).select });
  const stage = { baby: 'petit', juvenile: 'jeune', adult: 'adulte' }[animalLifeStage(animal)];
  const lines: { id: string; text: string; hint?: string }[] = [{ id: 'identity', text: `${animal.sex === 'female' ? 'Femelle' : 'Mâle'}, ${stage}${animal.domestic ? '' : ' sauvage'}, ${(animal.ageTicks / 6000).toFixed(1)} jours`, hint: species.label }];
  const activity = find('animal-activity'); if (activity?.value) lines.push({ id: 'activity', text: activity.value });
  for (const id of ['animal-master', 'animal-product']) { const entry = find(id); const text = entry && lineOfRow(entry); if (entry && text) lines.push({ id, text: entry.meter ? `${entry.label} : ${entry.value}` : text, hint: entry.hint }); }
  const tabs: PaneTab[] = [], cardRows = (card: NativeRow['card']): (() => NativeRow[]) => () => [{ id: 'tab-card', label: '', card }];
  tabs.push({ id: 'journal', label: 'Journal', hint: tabHints.journal, width: 630, height: 510, margin: 0, rows: () => cardRows(logCard(world, `animal:${animal.id}`))() });
  const inventory=animalGear(world,animal);
  if(inventory.length){
    const total=inventory.every(entry=>entry.grams!==undefined)?inventory.reduce((sum,entry)=>sum+entry.grams!,0):undefined;
    if(total!==undefined)rows.push({...row('animal-inventory-mass','Masse portée',gearMassLabel(total),'Somme des masses des objets effectivement transportés, mobilier emballé compris.'),infoCategory:'Équipement et possessions'});
    for(const entry of inventory)rows.push({...row(`animal-${entry.id}`,entry.label,entry.grams===undefined?'Masse non renseignée':gearMassLabel(entry.grams),entry.hint),infoCategory:'Équipement et possessions'});
    tabs.push({id:'gear',label:'Matériel',hint:tabHints.gear,width:460,height:450,margin:0,rows:cardRows({type:'gear',mass:total===undefined?undefined:{text:`Masse portée : ${gearMassLabel(total)}`,hint:'Masse des possessions actuelles ; pas une estimation de chargement futur.'},sections:[{id:'inventory',label:'Inventaire',rows:inventory}],extras:[],maxHeight:4000})});
  }
  // Social (ITab_Pawn_Social): kinship, bond, master and the interactions.
  const masterId = animal.training?.masterId ?? animal.startingPet?.masterId, master = masterId === undefined ? undefined : world.pawns.find(pawn => pawn.id === masterId);
  tabs.push({id:'social',label:'Social',hint:tabHints.social,width:540,height:510,margin:0,rows:()=>{
    const social:SocialRowSpec[]=[],known=new Map((world.wildlife?.animals??[]).filter(other=>knownPosition256(world,other)).map(other=>[other.id,other]));
    const relation=(id:number,label:string,kind:string):SocialRowSpec=>{const other=known.get(id),name=other?actualAnimalName256(other)??`${animalTitle(other.species,animalSpecies(other.species).label)} ${id}`:`Animal ${id}`;return{id:`${kind}-${id}`,relations:label,name,situation:other?.state==='dead'?'Décédé':other?'Présent':'Non localisé',hint:`${label} de cet animal, d’après sa filiation enregistrée.`,select:other?control(`select-animal-${id}`,'Inspecter',()=>owner.selectPawn(id),false,false,`Sélectionner ${name}`):undefined};};
    const mother=animal.parents?.motherId,father=animal.parents?.fatherId;
    if(mother!==undefined)social.push(relation(mother,'Mère','mother'));
    if(father!==undefined)social.push(relation(father,'Père','father'));
    for(const other of known.values()){
      if(other.id===animal.id||!other.parents)continue;
      if(other.parents.motherId===animal.id||other.parents.fatherId===animal.id)social.push(relation(other.id,'Descendant','child'));
      else if(mother!==undefined&&other.parents.motherId===mother||father!==undefined&&other.parents.fatherId===father)social.push(relation(other.id,'Fratrie','sibling'));
    }
    const bondId=animal.startingPet?.bondedPawnId,bonded=bondId===undefined?undefined:world.pawns.find(pawn=>pawn.id===bondId);
    if(bondId!==undefined)social.push({id:`bond-${bondId}`,relations:'Lien',name:bonded?.name??world.campaignPeople?.find(person=>person.id===bondId)?.name??'Personne hors carte',situation:bonded?.state==='dead'?'Décédé':bonded?'Présent':'Absent',hint:'Personne à laquelle cet animal est lié : il lui obéit mieux et sa mort l’affecte.',select:bonded?control(`select-bond-${bonded.id}`,'Inspecter',()=>owner.selectPawn(bonded.id),false,false,`Sélectionner ${bonded.name}`):undefined});
    if(masterId!==undefined)social.push({id:`master-${masterId}`,relations:'Maître',name:master?.name??world.campaignPeople?.find(person=>person.id===masterId)?.name??'Personne hors carte',situation:master?.state==='dead'?'Décédé':master?'Présent':'Absent',hint:'Maître enregistré dans le dossier de dressage de cet animal.',select:master?control(`select-person-${master.id}`,'Inspecter',()=>owner.selectPawn(master.id),false,false,`Sélectionner ${master.name}`):undefined});
    return cardRows({type:'social',rows:social,interactions:interactionSpecs(world,`animal:${animal.id}`)})();
  }});
  if (animal.domestic) {
    const trainability=animalTrainability593(animal.species);
    const trainingRows=(world.schemaVersion>=414?['obedience','release','rescue','haul'] as const:['obedience','haul'] as const).flatMap(skill=>{const entry=find(`training-${skill}`),state=readAnimalTraining282(animal,skill),supported=trainability==='Advanced'||(skill==='obedience'||skill==='release')&&trainability==='Intermediate';return entry&&(supported||state.steps>0||state.learned||state.wanted)?[{entry,state}]:[];});
    const trainingLines: { id: string; label: string; value?: string; hint: string }[] = [];
    const tameness = find('animal-tameness'); if (tameness) trainingLines.push({ id: 'tameness', label: 'Familiarité', value: tameness.value, hint: 'Familiarité de cet animal avec la colonie, de 0 à 5.' });
    trainingLines.push({id:'wildness',label:'Caractère sauvage',value:pct(animalWildness315(animal.species)),hint:'Caractère sauvage de l’espèce ; influe sur l’apprivoisement et l’entretien du dressage.'});
    if (masterId !== undefined) trainingLines.push({ id: 'master', label: 'Maître', value: master?.name ?? world.campaignPeople?.find(person=>person.id===masterId)?.name ?? 'Personne hors carte', hint: 'Maître enregistré dans le dossier de dressage.' });
    const trainingHeight=112+28*trainingRows.length;
    tabs.push({ id: 'training', label: 'Dressage', hint: 'Le dressage de l’animal (ITab_Pawn_Training).', width: 300, height: trainingHeight, margin: 0, rows: cardRows({ type: 'training', lines: trainingLines,minimumHeight:trainingHeight,
      rows: trainingRows.map(({entry,state})=>({id:entry.id,label:entry.label,steps:`${state.steps} / ${state.maxSteps}`,learned:state.learned,wanted:state.wanted,disabled:!!entry.controls?.[0]?.disabled,hint:[entry.label,entry.detail,entry.hint,state.learned?'Aptitude acquise.':undefined,state.wanted?'Entretien demandé.':'Entretien non demandé.'].filter(Boolean).join('\n\n'),control:entry.controls![0]!})) }) });
    const level = animal.food / animalNutritionMax(animal), rest = animal.rest, sleeping = animal.state === 'sleeping';
    tabs.push({ id: 'needs', label: 'Besoins', hint: tabHints.needs, width: 225, height: 140, margin: 0, rows: cardRows({ type: 'needs', thoughts: [], needs: [
      { id: 'need-hunger', label: 'Nourriture', major: true, level: Math.max(0, Math.min(1, level)), thresholds: [.12, .24], arrow: dead ? 0 : -1, unavailable: dead, hint: `Nourriture : ${dead ? '—' : pct(level)}\n${needHelp.hunger} Nutrition quotidienne : ${animalFoodPerDay(animal).toFixed(3)}.` },
      { id: 'need-rest', label: 'Repos', major: true, level: Math.max(0, Math.min(1, rest)), thresholds: [.14, .28], arrow: dead ? 0 : sleeping ? 1 : -1, unavailable: dead, hint: `Repos : ${dead ? '—' : pct(rest)}\n${needHelp.rest}` }] }) });
  }
  // Santé (ITab_Pawn_Health): capacities on the left, one entry per body part on the right.
  const records = [...bodyRows(health, part => model.byId[part]?.label ?? part), ...rows.filter(entry => entry.id === 'pregnancy')];
  const partLabel = (part: string) => (model.byId as Record<string, { label: string } | undefined>)[part]?.label ?? part;
  const info = (key: string) => control(`anatomy-${key}`, 'Informations', () => { subpage = { kind: 'info' }; }, false, false, 'Toutes les caractéristiques de cet animal');
  const entries = healthEntries(records, {
    injury: id => { const injury = health?.injuries.find(entry => entry.id === id); return injury ? { part: injury.part, bleeding: injuryBleed(health!, injury) > 0, tended: injury.tended !== undefined } : undefined; },
    missing: part => health?.missing.find(entry => entry.part === part), infectionPart: index => health?.infections?.cases[index]?.part??undefined,
    part: part => ({ label: partLabel(part), hint: partLabel(part), ink: NATIVE_INK.text, info: info(part) }), whole: () => info('whole'),
  });
  const careControl = find('animal-care')?.controls?.[0], settings: HealthSettingSpec[] = careControl ? [{ id: 'care', label: 'Médicaments :', kind: 'select', value: careControl.label, control: careControl, hint: 'Détermine les soins que les soigneurs donnent à cet animal et la meilleure catégorie de médicament utilisée.' }] : [];
  const pain = painLabel(health ? medicalPain(health) : 0), bleed = health ? health.injuries.reduce((sum, injury) => sum + injuryBleed(health, injury), 0) : 0;
  const canOperate=world.schemaVersion>=466&&!dead&&!!animal.domestic;
  if(!canOperate)healthPane='overview';
  const overview=control('health-overview','Vue d’ensemble',()=>{healthPane='overview';resetCardScroll();},false,healthPane==='overview','Capacités, lésions et politique de soins.');
  const surgeryTab=canOperate?control('health-operations',`Opérations${animal.surgery466?' (1)':''}`,()=>{healthPane='operations';resetCardScroll();},false,healthPane==='operations','Demandes opératoires de cet animal.'):undefined;
  let operations:HealthOperationsSpec|undefined;
  if(canOperate&&healthPane==='operations'){
    const request=animal.surgery466,choices=animalSurgeryOptions466(world,animal);
    const current=request&&choices.find(({operation})=>operation.part===request.part&&operation.common458===request.common458&&operation.removePart459===request.removePart459&&operation.exciseCarcinoma460?.conditionId===request.exciseCarcinoma460?.conditionId);
    const task=request&&world.pawns.find(p=>p.animalCare?.animalId===animal.id&&p.animalCare.operation466)?.animalCare;
    const add=!request&&choices.length?{...control('vet-add','Ajouter une opération…',()=>undefined),select:{value:'',options:choices.map((choice,i)=>({value:String(i),label:choice.label,hint:choice.reason,disabled:!!choice.reason})),onChange:(value:string)=>{
      const choice=value===''?undefined:choices[Number(value)];if(choice&&!choice.reason)return command('vet-order',choice.label,{type:'animal-surgery466',animalId:animal.id,operation:choice.operation}).onActivate();
    }}}:undefined;
    const progress=task?.phase==='treat'&&task.operation466?` · ${Math.floor(100*task.progress/Math.max(1,animalSurgeryWork466(task.operation466)))} %`:'';
    operations={note:'Couchage, vétérinaire et médicaments autorisés requis.',empty:'Aucune opération demandée.',add,request:request?{
      label:`${current?.label??'Opération demandée'}${progress}`,hint:'La dose administrée conserve son effet après une annulation.',
      cancel:command('vet-cancel','Annuler',{type:'animal-surgery466',animalId:animal.id}),
    }:undefined};
  }
  tabs.push({ id: 'health', label: 'Santé', hint: tabHints.health, width: 630, height: 430, margin: 0, rows: cardRows({ type: 'health', tab: healthPane, tabs: { overview,operations:surgeryTab,operationsLabel:'Opérations' }, settings,operations,
    pain: dead ? undefined : { ...pain, hint: `Niveau de douleur : ${pct(health ? medicalPain(health) : 0)}` }, capacities: dead ? [] : capacitySpecs(Object.entries(body.capacities), key => capacityLabels[key] ?? key, key => capacityHelp[key] ?? ''), entries,
    bleed: bleed > .01 ? { text: `Saignement : ${pct(bleed)}/jour`, hint: 'Somme des plaies qui saignent encore.' } : undefined, emptyText: '(Aucun problème de santé)' }) });
  const order = ['journal', 'gear', 'social', 'training', 'needs', 'health'];
  tabs.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  return { gauges, lines, tabs, consumed: ['animal-area', 'animal-care', 'training-obedience', 'training-haul'] };
}
function mechPage(world: World, actorId: number): NativePage | null {
  const actor = world.mechanoids?.find(actor => actor.id === actorId); if (!actor) return null;
  const view = mechanoidView(world, actor), rows: NativeRow[] = [row('mech-action', 'Activité', view.action), row('mech-authority', 'Machine hostile', undefined, 'Aucune commande coloniale : mobilisation, soins, recrutement, nourriture, chasse et dressage indisponibles.'), row('mech-mass', 'Masse naturelle restante', `${view.mass.toFixed(3)} kg`), row('mech-target', 'Cible', view.target?.label ?? 'Aucune'), row('mech-group', 'Groupe', view.group ?? 'Aucun')];
  for (const [key, value] of Object.entries(view.capacities)) rows.push(meterRow(`mech-capacity-${key}`, capacityLabels[key] ?? key, value, 1, capacityHelp[key]));
  for (const [key, value] of Object.entries(view.armor)) rows.push(meterRow(`mech-armor-${key}`, `Armure · ${key}`, value));
  for (const part of view.parts) rows.push(meterRow(`mech-part-${part.id}`, part.label, part.absent ? 0 : part.health, part.maximum, part.injuries.map(injury => `${injury.label} · −${injury.severity.toFixed(2)} PV`).join(' · '), part.absent ? 'Absente' : `${part.health.toFixed(2)} / ${part.maximum} PV`));
  if (view.ranged) rows.push(row('mech-ranged-range', 'Portée du canon intrinsèque', `${view.ranged.range.toFixed(1)} cases`, 'La ligne de tir et les capacités réelles restent nécessaires. Ce canon ne devient pas un objet transportable.'), row('mech-ranged-phase', 'Phase du canon', view.ranged.phase === 'warmup' ? 'Préparation du tir' : view.ranged.phase === 'cooldown' ? 'Récupération après un essai' : 'Disponible', view.ranged.phase ? `${((view.ranged.remainingCore ?? 0) / 60).toFixed(2)} s restantes${view.ranged.suspended ? ' · Suspendue' : ''}` : undefined), row('mech-ranged-target', view.ranged.phase === 'cooldown' ? 'Cible du dernier essai' : 'Visée', view.ranged.target?.label ?? 'Aucune'));
  if (actor.emp) { const core = world.tick * 10; rows.push(row('mech-emp', 'EMP', actor.emp.stunUntilCore > core ? `Neutralisé encore ${((actor.emp.stunUntilCore - core) / 60).toFixed(1)} s` : 'Mobilité et attaques rétablies', actor.emp.adaptedUntilCore > core ? `Adapté encore ${((actor.emp.adaptedUntilCore - core) / 60).toFixed(1)} s · Un nouvel impact ne prolonge pas cet arrêt` : undefined)); }
  rows.push(...nativeClinicalConditionRows(actor.health));
  // Core pane of a mechanoid: its health bar, its activity lines and the health and log tabs (not flesh: no social or needs tab).
  const total = view.parts.reduce((sum, part) => sum + part.maximum, 0), left = view.parts.reduce((sum, part) => sum + (part.absent ? 0 : part.health), 0), fraction = total > 0 ? left / total : 1;
  const mechLines = ['mech-action', 'mech-target', 'mech-ranged-phase', 'mech-emp'].flatMap(id => { const entry = rows.find(candidate => candidate.id === id); const text = entry && lineOfRow(entry); return entry && text ? [{ id, text, hint: entry.hint }] : []; });
  const mechEntries = view.parts.filter(part => part.absent || part.injuries.length).map(part => ({ id: part.id, part: { label: part.label, ink: part.absent ? NATIVE_INK.red : NATIVE_INK.text, hint: `${part.label} : ${part.absent ? 'absente' : `${part.health.toFixed(2)} / ${part.maximum} PV`}` }, items: part.absent ? [{ id: `${part.id}-absent`, label: 'Absente', count: 1, ink: NATIVE_INK.red, bleeding: false, tended: false, hint: 'Partie détruite' }] : part.injuries.map((injury, index) => ({ id: `${part.id}-${index}`, label: `${injury.label} · −${injury.severity.toFixed(2)} PV`, count: 1, bleeding: false, tended: false, hint: `${injury.label} · −${injury.severity.toFixed(2)} PV` })) }));
  paneSpec = { gauges: [{ id: 'health', label: `${Math.round(fraction * 100)} %`, fill: fraction, color: '#bdb39c', hint: `Intégrité : ${pct(fraction)}. Le détail est dans l’onglet Santé.` }],
    lines: mechLines, consumed: [], tabs: [
      { id: 'journal', label: 'Journal', hint: tabHints.journal, width: 630, height: 510, margin: 0, rows: () => [{ id: 'tab-card', label: '', card: logCard(world, `mech:${actorId}`) }] },
      { id: 'health', label: 'Santé', hint: tabHints.health, width: 630, height: 430, margin: 0, rows: () => [{ id: 'tab-card', label: '', card: { type: 'health', tab: 'overview', tabs: { overview: control('health-overview', 'Vue d’ensemble', () => undefined, false, true, 'Capacités et parties.'), operationsLabel: 'Opérations' }, settings: [], capacities: capacitySpecs(Object.entries(view.capacities), key => capacityLabels[key] ?? key, key => capacityHelp[key] ?? ''), entries: mechEntries, emptyText: '(Aucun problème de santé)' } }] }] };
  return { id: `inspect-mech-${actorId}`, title: view.label, rows, layout: 'inspector' };
}

/** All projections use the accepted World passed by Main. Data and commands
 * never come from DOM layout, hidden legacy controls or simulated clicks. */
function nativeInspectorSelectionKey(state:NativeUiState):string {
  const world=state.world,selected=world?(state.selectedObjects??[]).filter(object=>mapObjectExists(world,object)):[];
  return `${state.epoch??''}:${world?.seed??''}:${world?registeredMapId(world)??'':''}|${state.selectedPawnIds.join(',')}|${state.selectedAnimalId??''}|${state.selectedMechanoidId??''}|${selected.map(object=>`${object.kind}:${object.id}`).join(',')}|${state.selectedCell?.x},${state.selectedCell?.z}`;
}

const healthOverviewInfo:NativeControl={id:'info-health-overview',label:'Vue d’ensemble',active:true,disabled:true,hint:'Les soignants et les opérations restent accessibles dans l’onglet Santé de l’inspecteur.',onActivate:()=>undefined};
function readOnlyHealth(card:HealthSpec):HealthSpec {
  return{...card,tab:'overview',tabs:{overview:healthOverviewInfo,operationsLabel:'Opérations'},settings:[],operations:undefined,entries:card.entries.map(entry=>({...entry,info:undefined}))};
}
/** Dialog_InfoCard of a person: its statistics, then the needs and the load
 * that no other tab of the card shows; skills, traits, backgrounds, wounds and
 * capacities stay in « Personnage » and « Santé », as in Core. */
function humanInfoSource(world:World,pawn:Pawn):NativeInfoSource {
  const sex=appearanceOf(pawn,world.seed).sex,colonist=isColonist(pawn)&&!pawn.prisoner,alive=pawn.state!=='dead',bio=bioCard(world,pawn,sex,colonist),health=pawn.health;
  const facts:NativeRow[]=[],add=(category:string,id:string,label:string,value?:string,hint?:string)=>facts.push({...row(id,label,value,hint),infoCategory:category});
  add('Général','pawn-identity','Sexe',sex==='female'?'Femme':'Homme');
  add('Général','pawn-affiliation','Statut',pawn.prisoner?'Prisonnier':colonist?'Colon':pawn.visitor?'Visiteur':pawn.podRescue?'Naufragé':'Hors-la-loi');
  if(bio.faction)add('Général','pawn-faction','Faction',bio.faction.label,bio.faction.hint.split('\n\nCliquer')[0]);
  if(pawn.age){add('Général','pawn-biological-age','Âge biologique',`${biologicalYears(pawn.age)} ans`);add('Général','pawn-chronological-age','Âge chronologique',`${chronologicalYears(pawn.age)} ans`);}
  const capacities=alive?capacitySpecs(Object.entries(pawnBody(pawn).capacities),key=>capacityLabels[key]??key,key=>tooltipText(healthCapacityTooltip(pawn,key as Parameters<typeof healthCapacityTooltip>[1]))):[];
  const identity=infoFactsFromRows(facts);facts.length=0;
  add('Santé','pawn-condition','État général',healthCondition(pawn));
  add('Santé','pawn-health','Santé générale',pct(health?summaryHealthPercent(health):1),'Indicateur utilisé par la jauge de santé de l’inspecteur.');
  if(alive){
    if(isCarePatient(pawn))add('Santé','pawn-medical-policy','Politique médicale',MEDICAL_CARE[medicalCare(pawn)],'Médicaments autorisés pour les soins.');
    add('Besoins','need-mood','Humeur',`${Math.round(pawn.mood)} %`,`Seuils de crise : ${breakThresholds(pawn).map(value=>`${Math.round(value)} %`).join(' / ')}.`);
    for(const [key,label]of [['hunger','Nourriture'],['rest','Sommeil'],['beauty','Beauté'],['comfort','Confort']] as const)add('Besoins',`need-${key}`,label,`${Math.round(pawn[key])} %`,needHelp[key]);
    const carried=commercialMass(world,pawn);
    if(carried)add('Équipement et possessions','pawn-mass','Masse portée',`${gearMassLabel(carried.grams)} / ${gearMassLabel(carried.capacityGrams)}`,'Masse physique portée et capacité de charge utilisée pour les déplacements.');
  }
  const records=bodyRows(health);
  if(pawn.body?.consumedParts382)for(const m of pawn.body.consumedParts382)records.push(row(`missing-${m.part}`,BODY_PARTS[m.part].label,'Partie consommée après le décès','Absence physique observée ; le dossier clinique reste arrêté au moment du décès.'));
  const entries=healthEntries(records,{
    injury:id=>{const injury=health?.injuries.find(entry=>entry.id===id);return injury?{part:injury.part,bleeding:injuryBleed(health!,injury)>0,tended:injury.tended!==undefined}:undefined;},
    missing:part=>health?.missing.find(entry=>entry.part===part),infectionPart:index=>health?.infections?.cases[index]?.part??undefined,
    part:part=>{const id=part as BodyPartId,missing=humanConsumedPartAbsent382(pawn,id)||!!health&&partMissing(health,id);return{label:BODY_PARTS[id].label,hint:tooltipText(healthPartTooltip(pawn,id)),ink:missing?NATIVE_INK.red:NATIVE_INK.text};},whole:()=>undefined,
  });
  const pain=painLabel(health?medicalPain(health):0),bleed=health?health.injuries.reduce((sum,injury)=>sum+injuryBleed(health,injury),0):0;
  const card:HealthSpec={type:'health',tab:'overview',tabs:{overview:healthOverviewInfo,operationsLabel:'Opérations'},settings:[],pain:alive?{...pain,hint:`Niveau de douleur : ${pct(health?medicalPain(health):0)}`}:undefined,capacities,entries,bleed:bleed>.01?{text:`Saignement : ${pct(bleed)}/jour`,hint:'Somme des plaies qui saignent encore.'}:undefined,emptyText:'(Aucun problème de santé)'};
  return{id:`inspect-pawn-${pawn.id}-info`,title:`${pawn.name} · Informations`,icon:'factions',facts:[...identity,...factsWithStats(alive?personStats(world,pawn):[],infoFactsFromRows(facts))],sections:[{id:'bio',label:'Personnage',rows:[{id:'info-bio-card',label:'',bio:{...bio,faction:bio.faction?{...bio.faction,onActivate:undefined}:undefined}}]},{id:'health',label:'Santé',rows:[{id:'info-health-card',label:'',card}]},{id:'records',label:'Bilans',rows:recordRows(world,pawn.id)}]};
}
/** RecordsCardUtility: durations on the left, counts on the right. */
function recordRows(world:World,actorId:number):NativeRow[] {
  const view=recordView(world,actorId);
  return ([['time','Temps',0],['misc','Divers',1]] as const).flatMap(([key,title,column])=>[{...heading(`records-${key}`,title),column},...view[key].map(line=>({...row(`record-${line.def}`,line.label,line.value,line.description),column}))]);
}
/** The statistics of a pile, then what its older dossier says besides. */
function itemInfoSource(world:World,state:NativeUiState,id:number):NativeInfoSource|undefined {
  const holder=state.selectedAnimalId??state.selectedPawnIds[0],pile=world.piles.find(entry=>entry.id===id);
  if(!pile||holder===undefined||!('pawnId'in pile.owner)||pile.owner.pawnId!==holder||state.selectedAnimalId!==undefined&&pile.owner.type!=='inventory')return;
  // Gear is an ownership view. An item moved to another owner no longer belongs
  // to the open dossier, even if a retained hit plane still has its old ID.
  const info=itemInformation(pile,world);
  return{id:`inspect-item-information-${id}`,title:info.title,description:info.description,icon:itemInfoIcon(pile),backId:'item-information-back',facts:itemFacts(world,pile)};
}
/** Statistics of whatever else is selected, before the facts of its dossier. */
function selectionFacts(world:World,state:NativeUiState,dossier:readonly NativeInfoFact[]):NativeInfoFact[] {
  const animal=state.selectedAnimalId===undefined?undefined:world.wildlife?.animals.find(entry=>entry.id===state.selectedAnimalId);
  if(animal)return factsWithStats(animalStats(world,animal),dossier,/^animal-(capacity-|wildness$|trainability$)/);
  const mech=state.selectedMechanoidId===undefined?undefined:world.mechanoids?.find(entry=>entry.id===state.selectedMechanoidId);
  if(mech)return factsWithStats(mechanoidStats(world,mech),dossier,/^mech-(capacity-|armor-|part-|mass$|ranged-range$)/);
  const selected=state.selectedObjects?.length===1?state.selectedObjects[0]:undefined;
  if(selected?.kind==='structure'){const s=world.structures.find(entry=>entry.id===selected.id);if(s)return factsWithStats(structureStats(world,s),dossier);}
  if(selected?.kind==='pile'){const pile=world.piles.find(entry=>entry.id===selected.id);if(pile)return factsWithStats(itemStats(pile,world.schemaVersion),dossier);}
  if(selected?.kind==='resource'){const plant=world.resources.find(entry=>entry.id===selected.id);if(plant)return factsWithStats(plantStats(world,plant),dossier);}
  if(!state.selectedObjects?.length&&state.selectedCell)return factsWithStats(terrainStats(world,state.selectedCell),dossier);
  return [...dossier];
}
function inspectorInfoSource(world:World,state:NativeUiState,actions:NativeUiActions,target:NonNullable<typeof subpage>):NativeInfoSource|undefined {
  if(target.kind==='item')return itemInfoSource(world,state,target.itemId!);
  if(target.kind==='anatomy'){
    const pawn=world.pawns.find(person=>person.id===target.pawnId&&state.selectedPawnIds.includes(person.id));if(!pawn)return;
    const page=anatomyPage(world,pawn);return{id:page.id,title:page.title,icon:'limb',backId:'anatomy-back',facts:infoFactsFromRows(page.rows)};
  }
  const human=state.selectedAnimalId===undefined&&state.selectedMechanoidId===undefined?world.pawns.find(person=>person.id===state.selectedPawnIds[0]):undefined;
  if(human)return humanInfoSource(world,human);
  // Build only the parent dossier, without constructing its already open tab.
  subpage=undefined;let parent:NativePage|null;
  try{parent=buildPane(state,actions,true);}finally{if(nativeInspectorSelectionKey(state)===selectionKey)subpage=target;}
  if(!parent?.inspectInfo)return;
  const card=currentPaneSpec()?.tabs?.find(tab=>tab.id==='health')?.rows().find(entry=>entry.card?.type==='health')?.card;
  const selected=state.selectedObjects?.length===1?state.selectedObjects[0]:undefined;
  const icon=state.selectedAnimalId!==undefined?'animaux':state.selectedMechanoidId!==undefined?'chip':selected?.kind==='structure'?world.structures.find(entry=>entry.id===selected.id)?.kind:selected?.kind==='resource'||selected?.kind==='growing'?'growing':selected?.kind==='rock'?'mine':selected?.kind==='packed'?'haul':'information';
  return{id:`${parent.id}-info`,title:`${parent.title} · Informations`,description:parent.subtitle,icon,facts:selectionFacts(world,state,infoFactsFromRows(parent.inspectInfo)),sections:card?.type==='health'?[{id:'health',label:'Santé',rows:[{id:'info-health-card',label:'',card:readOnlyHealth(card)}]}]:undefined};
}
/** The modal info card is attached to the actual map selection and, for
 * inventory, the actual owner. Presentation callbacks never send a command. */
export function buildNativeInspector(state: NativeUiState, actions: NativeUiActions): NativePage | null {
  const page=buildNativeInspectorPage(state,actions);if(!page)return null;
  const anchor=nativeInspectorSelectionKey(state),context=nativePageContext(state),identity=identityDialog378;
  page.refreshFromState=(next,callbacks)=>{
    if(nativePageContext(next)!==context||nativeInspectorSelectionKey(next)!==anchor){
      if(identityDialog378===identity)identityDialog378=undefined;
      return null;
    }
    return buildNativeInspector(next,callbacks);
  };
  return page;
}
function buildNativeInspectorPage(state: NativeUiState, actions: NativeUiActions): NativePage | null {
  if(identityDialog378&&nativeInspectorSelectionKey(state)!==selectionKey)resetInspectorDetails();
  if(identityDialog378){latest=state;owner=actions;return identityDialog378(state);}
  const target=subpage,world=state.world;
  if(world&&target?.kind==='light-color'&&nativeInspectorSelectionKey(state)===selectionKey){latest=state;owner=actions;const page=lampColorPage434(world,target);if(page)return page;subpage=undefined;}
  if(world&&target?.kind==='bills'&&nativeInspectorSelectionKey(state)===selectionKey){
    latest=state;owner=actions;
    const structure=world.structures.find(s=>s.id===target.structureId),bill=structure?.bills?.find(b=>b.id===target.billId);
    if(structure&&bill){
      const close=()=>{if(subpage!==target)return;subpage=undefined;repaint();};
      return {id:`bill-config-${bill.id}`,title:billLabel657(world,bill.id,PRODUCTION_RECIPES[bill.recipe].label),layout:'dialog',modal:true,forcePause:true,
        width:630,rows:billRows(world,structure,bill.id),actions:[...Number(world.schemaVersion)>=NAMES_SCHEMA_657?[control(`bill-rename-${bill.id}`,'Renommer',()=>openRename657(`bill-rename-${bill.id}-dialog`,'Renommer la facture',billLabel657(world,bill.id,PRODUCTION_RECIPES[bill.recipe].label),LABEL_LIMIT_657,name=>({type:'rename-657',target:'bill',id:bill.id,name})),false,false,'Donner un nom à cette facture.')]:[],control('bills-back','Fermer',close)],onClose:close,onAccept:close};
    }
    subpage=undefined;
  }
  if(!world||!target||!['info','item','anatomy'].includes(target.kind))return buildPane(state,actions);
  const key=nativeInspectorSelectionKey(state);if(key!==selectionKey)return buildPane(state,actions);
  latest=state;owner=actions;
  const source=inspectorInfoSource(world,state,actions,target);
  if(!source){subpage=undefined;infoSession=undefined;resetCardScroll();return buildPane(state,actions);}
  if(!infoSession||infoSession.target!==target||infoSession.anchor!==key){infoSession={anchor:key,target,view:{section:'stats',query:''}};resetCardScroll();}
  const session=infoSession;
  const valid=()=>infoSession===session&&subpage===session.target&&nativeInspectorSelectionKey(owner.readState?.()??latest)===session.anchor&&(!owner.isCurrentPage||!session.page||owner.isCurrentPage(session.page));
  const change=(apply:()=>void)=>{if(!valid())return false;apply();repaint();return true;};
  const section=(next:InfoSection)=>{if(next==='stats'||source.sections?.some(entry=>entry.id===next))change(()=>{session.view.section=next;resetCardScroll();});};
  const back=()=>{if(!valid())return;subpage=undefined;infoSession=undefined;resetCardScroll();if(owner.closePage&&owner.isCurrentPage)owner.closePage();else repaint();};
  const search=(value:string)=>{const query=value.slice(0,160);return valid()&&(query===session.view.query||change(()=>{session.view.query=query;session.view.selected=undefined;}));};
  const page=buildNativeInfoCard(source,session.view,{search,select:id=>{change(()=>{session.view.selected=id;});},section,back});
  page.textEntities=nativeTextEntitiesFor(world,state.campaign);session.page=page;return page;
}
function buildPane(state: NativeUiState, actions: NativeUiActions, informationOnly=false): NativePage | null {
  latest = state; owner = actions; paneSpec = undefined; const world = state.world; if (!world) {if(selectionKey||activeTab||subpage)resetNativeInspectorSession();return null;}
  const selected = (state.selectedObjects ?? []).filter(object => mapObjectExists(world, object));
  const key = nativeInspectorSelectionKey(state);
  if (key !== selectionKey) { resetInspectorDetails();selectionKey = key; }
  let page: NativePage | null = null;
  if (state.selectedAnimalId !== undefined) page = animalPage(world, state.selectedAnimalId);
  else if (state.selectedMechanoidId !== undefined) page = mechPage(world, state.selectedMechanoidId);
  else if (state.selectedPawnIds.length) {
    const pawn = world.pawns.find(pawn => pawn.id === state.selectedPawnIds[0]); if (pawn) page = pawnPage(world, pawn);
    if (page && state.selectedPawnIds.length > 1) page.rows.unshift({ id: 'selected-pawns', label: `${state.selectedPawnIds.length} personnes sélectionnées`, controls: state.selectedPawnIds.flatMap(id => { const person = world.pawns.find(pawn => pawn.id === id); return person ? [control(`inspect-selected-${id}`, person.name, () => owner.selectPawn(id))] : []; }) });
  } else if (selected.length) page = objectPage(world, selected);
  else if (state.selectedCell) {
    const objects = mapObjectsAt(world, state.selectedCell);
    const light = state.lightLevel ?? lightCache.read(world).lightAt(state.selectedCell);
    const details = mapCellDetails(world, state.selectedCell, light);
    if (details) page = { id: 'inspect-cell', title: details.heading, subtitle: `${state.selectedCell.x}, ${state.selectedCell.z}`, rows: [...details.rows.map((detail, index) => row(`cell-fact-${index}`, detail.label, detail.value)), ...details.things.map((thing, index) => row(`cell-thing-${index}`, thing)), ...objects.map(object => ({ id: `cell-object-${object.kind}-${object.id}`, label: objectLabel(world, object), controls: owner.selectObject ? [control(`inspect-${object.kind}-${object.id}`, 'Inspecter', () => owner.selectObject!(object))] : undefined }))], layout: 'inspector' };
  }
  if (!page) {activeTab=null;return null;}
  if (page.layout !== 'storage') page.layout = 'inspector';
  page.width ??= page.id.startsWith('inspect-bills-') || page.id.startsWith('inspect-storage-') ? 630 : 500; page.height ??= 430;
  // The room-and-hygiene dossier of a person has no place in Core's Health or Needs
  // tab (they are cards): it is a command tile beside the pane, like a gizmo.
  if (!subpage && selected.length <= 1 && page.rows.some(entry => entry.id === 'tab-card') && (activeTab === 'health' || activeTab === 'needs')) {
    for (const entry of nativeSpecialRows(state, actions)) for (const action of entry.controls ?? []) (page.actions ??= []).push({ ...action, hint: [action.hint, entry.hint].filter(Boolean).join(' · ') || undefined });
  } else if (!subpage && selected.length <= 1 && (!state.selectedPawnIds.length || activeTab === 'health' || activeTab === 'needs')) page.rows.push(...nativeSpecialRows(state, actions).map(entry => page!.columnRatio === undefined ? entry : activeTab==='health'?{...entry,label:entry.id==='special-environment'?'':entry.label,compact:true,column:1 as const}:{...entry,column:0 as const}));
  for (const entry of page.rows) { if (entry.detail) { entry.hint = [entry.hint, entry.detail].filter(Boolean).join(' · '); delete entry.detail; } if (entry.hint) for (const action of entry.controls ?? []) action.hint = [action.hint, entry.hint].filter(Boolean).join(' · '); }
  if (feedback) page.rows.unshift({...row('inspector-feedback', feedback), ...(page.layout === 'storage' ? {region:'details' as const, compact:true, presentation:'plain' as const} : {})});
  // Anything but a person: Core's inspect pane, tabs and gizmos around the same dossier rows.
  if (!page.rows.some(entry => entry.id === 'pawn-tabs')) {
    const parts = objectPaneParts(page.rows), current = currentPaneSpec();
    // An unavailable tab is really closed, not a hidden preference that may
    // unexpectedly revive when the player later returns to a former target.
    if(!informationOnly&&activeTab&&!current?.tabs?.some(tab=>tab.id===activeTab))activeTab=null;
    page = composeThingPane({ page, spec: { gauges: current?.gauges ?? parts.gauges, lines: current?.lines ?? parts.lines, tabs: current?.tabs ?? [], consumed: current?.consumed }, activeTab:informationOnly?null:activeTab, control,
      toggleTab: id => { setNativeInspectorTab(activeTab === id ? 'none' : id); }, openInfo: () => { subpage = { kind: 'info' }; } });
  }
  if (owner.clearSelection) {
    // Inspection repaint uses the host's custom page slot. Release that slot
    // as well as selection, without changing unrelated host close callbacks.
    const clear=owner.clearSelection,closePage=owner.closePage,close=()=>{resetNativeInspectorSession();clear();closePage?.();};
    page.actions ??= []; page.actions.push(control('inspect-close', 'Fermer', close)); page.onClose = close;
  }
  if(state.attackTargetMode&&owner.targetAttack)page.onCancel=()=>owner.targetAttack?.(state.attackTargetMode!);
  // Core Command.hotKey of each gizmo (Misc1…Misc12 and the command keys).
  if(page.layout==='inspector'&&page.actions)page.actions=withCoreGizmoHotKeys(page.actions);
  page.textEntities=nativeTextEntitiesFor(world,state.campaign);
  return page;
}
import {BILL_WEAPON_BIOCODE_SCHEMA_497,billWeaponBiocode497,supportsBillWeaponBiocode497} from '../sim/bill-weapon-biocode-497';
