import {administerOptions640} from './administer-drug-640.ts';
import {offerHelpOption447} from './offer-help-447.ts';
import {downedGuiltyCapture616} from './guilty-execution-616.ts';
import {queryGestureOptions633} from './gesture-options-633.ts';
import {isUltratechArtifact411} from './ultratech-artifacts-411.ts';
import {isCoreDrug395} from './core-drugs-395.ts';
import {pileById} from './pile-identity-directory.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {factionCommsTask298} from './faction-comms-state-298.ts';
import {isSchema265OrLater} from './schema-compatibility-257.ts';
import {stripGoodwillWarning351,stripOrderIntent351,stripTargetsAt351} from './strip-351.ts';
import { startWallDoorWork296, wallDoorHasIntent296 } from './wall-door-state-296.ts';
import {ancientCasketOpenIntent256} from './ancient-casket-open-intent-256.ts';
import {isAncientOpenTarget630} from './ancient-open-target-630.ts';
import {isAncientCrate630,planAncientCrateRelease630} from './ancient-crate-630.ts';
import {planAncientCasketRelease256} from './ancient-casket-release-256.ts';
import {treeJobReason} from './tree-transfer.ts';
import { isFueledBuilding } from './fuel.ts';
import {plantExecutionReserved} from './construction-plants.ts';
import { allowedAreaReason } from './allowed-area-state.ts';
import { workPriority, workType, haulingWork } from './work-types.ts';
import { backgroundWorkRefusal,violentWorkRefusal } from './colonist-backgrounds.ts';
import { mentalCrisisLabel,mentalCrisisRefusal } from './mental-presentation.ts';
import {smoothFloorReason281} from './smooth-floor-281.ts';
import {smoothWallReason367} from './smooth-wall-367.ts';
import { FLOOR_DEFINITIONS } from './flooring.ts';
import { isColonist } from './affiliation.ts';
import { captureReason,captureProposal,canCapturePatient } from './capture.ts';
import { arrestReason,arrestProposal,arrestTarget384 } from './arrest.ts';
import {visitorHostile384} from './visitor-hostility-384.ts';
import { arrestAcceptedAutomatically,arrestSuccessChance } from './arrest-rules.ts';
import { feedingReason } from './feeding-rules.ts';
import { feedingProposal } from './feeding.ts';
import { tendingReason,tendingProposal,lyingPatient } from './tending.ts';
import { carrierOf } from './rescue-state.ts';
import { rescueReason,rescueProposal,wantsRescue } from './rescue.ts';
import { stationRecipe, taskWork } from './production-recipes.ts';
import { furnitureReady, furnitureWorkTarget, packedAt } from './furniture-rules.ts';
import { deconstructionAvailable } from './deconstruction-rules.ts';
import { rememberPriorityWork, expirePriorityWork } from './priority-work-state.ts';
import { cancelShooting } from './shooting-state.ts';
import { cancelMelee } from './melee-state.ts';
import { isCookingOrder,orderRecoveryReason,orderedTarget378,orderedTargetClaimed378,queuedOrderCount378,type OrderedCommand378 } from './order-types.ts';
import { advanceCookingOrder, planCookingOrder, queuedCookingReason, startCookingOrder } from './player-cooking.ts';
import { footprintCells } from './definitions.ts';
import { constructionSkillRequired,constructionSupplied } from './construction-materials.ts';
import { isRoofJob } from './roof-rules.ts';
import { asBuilder, constructionHaulPriority, constructionObstruction, constructionSiteFree, isConstruction } from './construction-rules.ts';
import { growingJobValid, sowingJobAllowed } from './farming.ts';
import { groundPile,groundPilesAt } from './ground-placement.ts';
import { harvestable } from './plants.ts';
import { blockedCells, cellIndex, interactionGoals, reachableCells, routeToJob } from './pathfinding.ts';
import { search, type NavigationGrid, type SearchBudget } from './work-planner.ts';
import { planCommandDrops, releaseWork } from './work-release.ts';
import { haulOrderCell, planHaulOrder, queuedHaulReason, startHaulOrder, type HaulOrderTarget } from './player-hauling.ts';
import { canReach, destinationCell } from './work-planner.ts';
import type { Cell, CommandResult, HaulTask, Job, Pawn, World } from './types.ts';

import { interruptDraftWork } from './drafting.ts';
import { consumeReason,consumeProposal,consumeWarnings,isForcedConsuming } from './consuming.ts';
import { ITEM_DEFINITIONS } from './items.ts';
import { equipmentOrderReason } from './equipment.ts';
import {animalRescueReason,animalRescueOrderReason378} from './animal-rescue.ts';
import {isForcedPersonalAnimalOrder378} from './personal-animal-order-state-378.ts';
import {queryPersonalAnimalOrderOptions378} from './personal-animal-orders-378.ts';
import {queryWorkOrders660,type WorkOrderOption660} from './work-orders-660.ts';
import {isGunTurret406} from './autocannon-406.ts';
import {constructionJobAllowed379} from './construction-state-379.ts';
import {constructionMissingLabel379} from './construction-supply-379.ts';
import { apparelLabel } from './apparel-rules.ts';
import { equippedWeapon,weaponLabel,type EquipmentAction } from './equipment-rules.ts';

export interface PlayerOrders { active: number | 'bury' | 'equipment' | 'haul' | 'cook' | 'feed' | 'tend' | 'rescue' | 'consume' | null; queue: import('./order-types.ts').QueuedOrder[] }
export type OrderCommand = { type:'order-cook';pawnId:number;structureId:number;queue:boolean } | { type: 'order-job'; pawnId: number; jobId: number; queue: boolean } | { type:'order-haul';pawnId:number;target:HaulOrderTarget;queue:boolean } | { type: 'clear-orders'; pawnId: number };
export interface OrderOption { /** Schema 660: a work giver's row (work-orders-660) and the command it sends. */ work660?:WorkOrderOption660['command'];low660?:true; /** Schema 657: "pick up some" asks for a count from 1 to this. */ pickUpTo657?:number; /** Schema 633: a direct gesture on another person, with its own command. */ gesture633?:import('./carry-633.ts').CarryCommand633|import('./carried-casket-643.ts').CarriedCasketCommand643|import('./carried-pod-643.ts').CarriedPodCommand643|import('./dress-633.ts').DressCommand633|import('./administer-drug-640.ts').AdministerCommand640|Extract<import('./personal-stock-657.ts').PersonalStockCommand657,{type:'order-pick-up657'}>|Extract<import('./mortar-man-649.ts').MortarManCommand649,{type:'mortar-man'}>|Extract<import('./trade-state.ts').TradeCommand,{type:'order-trade'}>; jobId: number; offerHelpPatientId447?:number; animalId?:number;animalAction?:'hunt'|'tame'|'slaughter';animalRescueId?:number; openCasketId?:number; stripTargetId?:number; consumePileId?:number; warnings?:string[]; arrestPatientId?:number; capturePatientId?:number; equipmentItemId?:number; equipmentAction?:EquipmentAction; cookStationId?:number; rescuePatientId?:number; tendPatientId?:number; feedPatientId?:number; haulTarget?:HaulOrderTarget; label: string; enabled: boolean; reason?: string }
export const MAX_QUEUED_ORDERS = 32;
const labels: Record<Job['kind'], string> = {'animal-sleeping-box':'Construire la caisse de couchage pour animal','animal-bed':'Construire le lit pour animal','flood-light':'Construire le projecteur','rocket-swarm-turret':'Tourelle lance-roquettes','ornate-door':'Porte ouvragée','watermill-generator':'Moulin à eau','megascreen-television':'Télévision géante','psychic-emanator':'Émetteur psychique','vanometric-power-cell':'Cellule d’énergie vanométrique','infinite-chemreactor':'Chimioréacteur infini','flatscreen-television':'Télévision à écran plat','moisture-pump':'Pompe à humidité','wall-torch':'Torche murale','long-range-scanner':'Scanner minéral à longue portée','marriage-spot':'Lieu de mariage','party-spot':'Lieu de fête','caravan-packing-spot':'Point d’attache de caravane','pod-launcher':'Construire le lanceur','transport-pod':'Construire la capsule',telescope:'Télescope','egg-box':'Construire la boîte à œufs','tool-cabinet':'Construire l’armoire à outils','ship-computer':'Construire l’ordinateur de vaisseau','ship-sensors':'Construire les capteurs de vaisseau','firefoam-popper':'Construire le diffuseur de mousse','smooth-wall':'Lisser le mur','smooth-floor':'Lisser le sol','ship-cryptosleep-casket':'Construire le caisson spatial','ship-beam':'Construire la poutre structurelle de vaisseau','ship-engine':'Construire le moteur Johnson–Tanaka','ship-reactor':'Construire le réacteur stellaire','cryptosleep-casket':'Construire le caisson de cryptosommeil','fueled-smithy':'Construire la forge à combustible','electric-smithy':'Construire la forge électrique',brewery:'Construire la brasserie','fermenting-barrel':'Construire le tonneau de fermentation',column:'Construire la colonne',urn:'Construire l’urne','stele-large':'Construire la grande stèle','stele-grand':'Construire la stèle monumentale',sarcophagus:'Construire le sarcophage','torch-lamp':'Construire la lampe-torche','build-bridge':'Construire le pont','remove-bridge':'Retirer le pont',vent:'Construire la bouche d’aération','extract-tree':'Déraciner cet arbre','replant-tree':'Replanter cet arbre',shelf:'Construire l’étagère','small-shelf':'Construire la petite étagère',bookcase:'Construire la bibliothèque','small-bookcase':'Construire la petite bibliothèque','spike-trap':'Construire le piège à pointes','ied-high-explosive':'Construire le piège EEI explosif','ied-incendiary':'Construire le piège EEI incendiaire','ied-emp':'Piège EEI à IEM','ied-smoke':'Piège EEI fumigène','ied-firefoam':'Piège EEI à mousse','ied-antigrain':'Piège EEI à ogive antigrain','double-bed':'Construire le lit double','royal-bed':'Construire le lit royal','electric-crematorium':'Construction du crématorium électrique','electric-smelter':'Construire la fonderie électrique','sleeping-spot':'Placer le couchage au sol','animal-sleeping-spot':'Placer le couchage animal','biofuel-refinery':'Construire la raffinerie de biocarburant','geothermal-generator':'Construire la centrale géothermique','chemfuel-generator':'Construire le générateur à biocarburant','nutrient-paste-dispenser':'Construire le distributeur de pâte nutritive',hopper:'Construire la trémie','orbital-beacon':'Construire une balise orbitale','comms-console':'Construire la console de communication','deep-drill':'Construire une foreuse profonde','ground-scanner':'Construire le scanner souterrain', 'vitals-monitor':'Construire le moniteur vital', 'drug-lab':'Construire le laboratoire de chimie', 'hydroponics-basin':'Construire le bac hydroponique', 'mini-turret':'Construire la mini-tourelle',mortar:'Construire le mortier','foam-turret':'Construire la tourelle à mousse','autocannon-turret':'Construire la tourelle autocanon','uranium-slug-turret':'Construire la tourelle à uranium','animal-flap':'Construire la chatière', 'tube-television':'Construire la télévision cathodique', sandbags:'Construire les sacs de sable',barricade:'Construire la barricade', autodoor:'Construire la porte automatique', fence:'Construire la clôture','fence-gate':'Construire le portillon','pen-marker':'Construire le marqueur d’enclos', 'art-bench':'Construire l’atelier de sculpture','small-sculpture':'Petite sculpture','large-sculpture':'Grande sculpture','grand-sculpture':'Sculpture monumentale',grave:'Creuser une tombe','lay-floor':'Poser un sol','remove-floor':'Retirer un sol',heater:'Radiateur','wind-turbine':'Éolienne',flick:'Actionner l’interrupteur','waterproof-conduit':'Construire le câble étanche','power-conduit':'Construire le conduit','hidden-conduit':'Construire le conduit dissimulé','power-switch':'Construire l’interrupteur',battery:'Construire la batterie','solar-generator':'Construire le panneau solaire', 'fueled-stove':'Construire la cuisinière à bois', 'electric-stove':'Construire la cuisinière électrique', 'butcher-table':'Construire la table de boucherie', 'butcher-spot':'boucherie', cooler:'Construire le climatiseur', 'research-bench':'Bureau de recherche','tailor-bench':'Établi de tailleur','electric-tailor-bench':'Établi de tailleur électrique','machining-table':'Construire l’atelier d’usinage','fabrication-bench':'Construire l’établi de fabrication','hi-tech-research-bench':'Construire le bureau de recherche haute technologie','multi-analyzer':'Construire le multi-analyseur', 'crafting-spot':'Placer l’artisanat', repair:'réparer', 'fix-breakdown':'Remplacer le composant en panne', 'wood-generator':'construire le générateur à bois', 'sun-lamp':'construire la lampe horticole', 'standing-lamp':'construire la lampe', 'passive-cooler':'Construire le refroidisseur passif', 'build-roof':'Poser le toit', 'remove-roof':'Retirer le toit', door:'Construire la porte', stonecutter:'Construire la table de taille', mine:'Miner', uninstall:'Désinstaller',install:'Réinstaller', deconstruct:'Déconstruire', chop:'Abattre',harvest:'Récolter',cut:'Couper',sow:'Semer',wall:'Construire le mur',bedroll:'Construire le sac de couchage',bed:'Construire le lit','hospital-bed':'Construire le lit d’hôpital',table:'Construire la table','table-square':'Construire la table carrée','table-long':'Construire la table longue','table-large':'Construire la grande table','couch':'Construire le canapé','double-bedroll':'Construire le sac de couchage double','double-sleeping-spot':'Placer le couchage au sol double','wall-lamp':'Construire l’applique murale',stool:'Construire le tabouret','dining-chair':'Construire la chaise',armchair:'Construire le fauteuil','end-table':'Construire la table de chevet',dresser:'Construire la commode','flower-pot':'Construire le pot de fleurs',campfire:'Construire le feu',horseshoes:'Construire le piquet','chess-table':'Construire la table d’échecs','hoopstone-ring':'Construire l’anneau de lancer de pierres','billiards-table':'Construire la table de billard','game-of-ur-board':'Construire le plateau du jeu royal d’Ur','poker-table':'Construire la table de poker' };
const fail = (reason: string): CommandResult => ({ok:false,code:'invalid-command',reason});
const busy = (pawn: Pawn) => pawn.jobId !== null || !!(pawn.shipCasketTask277 || pawn.cryptosleepTask || pawn.openCasket || pawn.strip351 || pawn.firefoamTask290 || pawn.hunting || pawn.heatRefuge || pawn.research || pawn.equipmentTask || pawn.ward || pawn.feed || pawn.tend || pawn.surgery || pawn.rescue || pawn.haul || pawn.cooking || pawn.need || pawn.recreation.task);
const clearingPlant=(world:World,job:Job)=>!isConstruction(job)?undefined:job.clearance?world.resources.find(r=>r.id===job.clearance!.resourceId):constructionObstruction(world,job).plant;
const orderLabel=(world:World,job:Job)=>clearingPlant(world,job)?'Couper la plante qui gêne le chantier':labels[job.kind];

/** This provider orders one executable job, never an entire construction chain.
 * Quantity-based delivery is handled separately by player-hauling. */
export function orderReadiness(world: World, pawn: Pawn, job: Job, accepted=false, queued=false): string | undefined {
  if(world.schemaVersion>=379&&!constructionJobAllowed379(job))return 'Construction interdite.';
  if(!wallDoorHasIntent296(job)&&(!accepted||queued))return 'Le plan et la désignation de ce retrait ont été annulés.';
  const areaReason=allowedAreaReason(world,pawn,job);if(areaReason)return areaReason;
  if(!isColonist(pawn)||pawn.prisoner)return 'Seul un colon libre peut recevoir un ordre de travail.';
  const work=job.kind==='install'&&!job.installationWork?(asBuilder(pawn)?'build':'haul'):workType(job);
  const refusal=backgroundWorkRefusal(pawn,work);if(refusal)return refusal;
  if(job.kind==='lay-floor'&&job.floor&&pawn.skills.construction.level<FLOOR_DEFINITIONS[job.floor].skill)return `Construction ${FLOOR_DEFINITIONS[job.floor].skill} nécessaire pour finir ce sol.`;
  if (!accepted&&(job.kind==='install'?!Number.isFinite(constructionHaulPriority(pawn)):!workPriority(pawn,workType(job)))) return 'Ce travail est désactivé dans le tableau Travail.';
  if (job.reservedBy !== null && job.reservedBy !== pawn.id) return 'Travail réservé par un autre colon.';
  if(world.schemaVersion>=235&&!queued&&job.flowerPotId===undefined){
    const sourceId=job.clearance?.resourceId??(job.tree?.kind==='extract'?job.tree.resourceId:undefined)??job.plantTarget?.resourceId
      ??(['cut','chop','harvest'].includes(job.kind)?world.resources.find(r=>r.x===job.x&&r.z===job.z)?.id:clearingPlant(world,job)?.id);
    if(sourceId!==undefined&&plantExecutionReserved(world,sourceId,pawn.id))return 'Cette plante est déjà travaillée par un autre colon.';
  }
  if (job.growingZoneId !== undefined && !growingJobValid(world,job)) return 'La culture ne permet plus ce travail.';
  if(!accepted&&!sowingJobAllowed(world,pawn,job))return 'Plantes 8 nécessaire pour semer cette racine médicinale.';
  if(job.kind==='smooth-floor'){const reason=smoothFloorReason281(world,job,job.id);if(reason)return reason;}
  if(job.kind==='smooth-wall'){const reason=smoothWallReason367(world,job,job.id);if(reason)return reason;}
  if(job.kind==='mine'&&world.tiles[job.z*world.width+job.x]?.terrain!=='rock')return 'Le massif a disparu.';
  if(job.tree){const reason=treeJobReason(world,job,pawn);if(reason)return reason;}
  if (job.kind === 'harvest') {
    const plant = world.resources.find(r=>r.x===job.x&&r.z===job.z);
    if (!plant || !harvestable(world,plant)) return 'La plante ne peut pas être récoltée.';
  }
  if (isConstruction(job)) {
    const plant=clearingPlant(world,job);
    if((!accepted||job.clearance)&&plant&&plant.kind!=='rock')return;
    if(job.clearance)return 'La plante à dégager a disparu.';
    const skill=constructionSkillRequired(job.kind,world.schemaVersion);if(pawn.skills.construction.level<skill)return `Construction ${skill} nécessaire pour finir cet ouvrage.`;
    if (!constructionSupplied(world,job)) return world.schemaVersion>=379?`Approvisionnement nécessaire : ${constructionMissingLabel379(world,job)} ; choisissez Livrer les matériaux.`:'Approvisionnement nécessaire ; choisissez Livrer les matériaux.';
    if (!constructionSiteFree(world,job,pawn.id)) return 'Chantier gêné ; dégagez les piles ou attendez le passage des colons.';
  }
  if(job.furniture&&!furnitureReady(world,job,pawn))return 'Meuble utilisé ou emplacement encombré.';
  if (job.kind === 'deconstruct' && !deconstructionAvailable(world,job,pawn.id)) return 'Bâtiment utilisé ou réservé par un autre colon.';
  if (job.kind === 'sow' && (groundPile(world,job)||packedAt(world,job))) return 'Le sol doit être dégagé ; choisissez Dégager avant de semer.';
}
function goals(world: World, job: Job) {
  const plant=clearingPlant(world,job),cells=plant?[plant]:footprintCells(furnitureWorkTarget(world,job) as Job), result=interactionGoals(world,cells,job.kind,undefined,job);
  if(job.kind!=='smooth-floor')for(const cell of cells)result.delete(cellIndex(world,cell.x,cell.z));
  return result;
}
function route(world:World,pawn:Pawn,job:Job):Cell[]|null {
  return routeToJob(world,clearingPlant(world,job)??furnitureWorkTarget(world,job),reachableCells(world,pawn,blockedCells(world),new Set(),goals(world,job)),false);
}
function preflight(world:World,pawn:Pawn,job:Job,queue=false):string|undefined {
  const medical=medicalWorkRefusal(pawn);if(medical)return medical;
  if(pawn.interruptedCargo)return 'Ce colon doit d’abord déposer sa cargaison interrompue. Libérez une case de sol à proximité.';
  if(pawn.collapsePending || world.restRules==='legacy'&&pawn.rest===0) return 'Ce colon doit récupérer de son épuisement.';
  if(pawn.jobId===job.id || queue&&pawn.orders.queue.includes(job.id)) return 'Ce travail est déjà attribué à ce colon.';
  return orderReadiness(world,pawn,job,false,queue&&(busy(pawn)||pawn.orders.queue.length>0));
}
/** Called only for a menu query in the worker, not on render frames/snapshots. */
export function queryOrderOptions(world:World,pawnId:number,cell:Cell,queue=false,futureAdmission378=false):OrderOption[] {
  if(world.pawns.some(p=>p.id===pawnId&&(!isColonist(p)||p.prisoner)))return [];
  const pawn=world.pawns.find(p=>p.id===pawnId);if(!pawn)return [];
  if(pawn.mental?.crisis)return [{jobId:0,label:mentalCrisisLabel(pawn.mental.crisis.kind),enabled:false,reason:mentalCrisisRefusal(pawn)}];
  const jobs=world.jobs.filter(j=>footprintCells(j).some(c=>c.x===cell.x&&c.z===cell.z));
  const job=jobs.find(j=>!isRoofJob(j))??jobs[0],piles=groundPilesAt(world,cell),pile=piles[0],options:OrderOption[]=[];
  if(world.schemaVersion>=447)for(const patient of world.pawns)if(patient.x===cell.x&&patient.z===cell.z){const option=offerHelpOption447(world,pawnId,patient.id);if(option)options.push({jobId:0,offerHelpPatientId447:patient.id,...option});}
  for(const casket of world.structures.filter(isAncientOpenTarget630))if(footprintCells(casket).some(c=>c.x===cell.x&&c.z===cell.z)){
    const crate=isAncientCrate630(casket);
    let reason=queue&&world.schemaVersion<378?'Ouvrir une capsule est un ordre direct, sans mise en file.':exhausted(world,pawn);
    if(!reason){const intent=ancientCasketOpenIntent256(world,{type:'order-open-casket',pawnId,casketId:casket.id});if(!intent.ok)reason=intent.reason;}
    if(!reason&&!planCommandDrops(world,{type:'clear-orders',pawnId}))reason='La cargaison doit pouvoir être déposée avant l’ouverture.';
    // Read-only real release preflight, on this explicit worker query only.
    // Its clinical draft/RNG remain private. Do not expose hidden occupants or
    // offer an opening that the current original-holder boundary will refuse.
    // Schema 630: the hermetic crate drops what it can near itself and keeps the rest, so it needs one free cell to open at all.
    if(!reason&&crate){const plan=planAncientCrateRelease630(world,casket);if(!plan.ok||plan.moved===0)reason='Aucune case libre à côté de la caisse pour déposer son contenu.';}
    else if(!reason&&!planAncientCasketRelease256(world,casket as never).ok)reason='Le contenu de cette capsule ne peut pas encore être libéré.';
    options.push({jobId:0,openCasketId:casket.id,label:crate?'Ouvrir la caisse hermétique':'Ouvrir la capsule ancienne',enabled:!reason,...reason?{reason}:{}});
  }
  for(const food of piles)if(food.kind==='food'||isSchema265OrLater(world.schemaVersion)&&food.kind==='beer'&&food.item==='beer'||world.schemaVersion>=383&&food.kind==='drug'&&(food.item==='ambrosia'||world.schemaVersion>=395&&isCoreDrug395(food.item))){
    const reason=queue&&world.schemaVersion<378?'La consommation directe ne peut pas être mise en file.':consumeReason(world,pawn,food)??(!consumeProposal(world,pawn,food)?'Aucun accès libre au contact de cette nourriture.':undefined);
    options.push({jobId:0,consumePileId:food.id,label:(food.kind==='beer'?'Boire ':'Consommer ')+ITEM_DEFINITIONS[food.item].label,enabled:!reason,warnings:consumeWarnings(world,pawn,food),...reason?{reason}:{}});
  }
  for(const target of jobs) {
    const reason=preflight(world,pawn,target,queue) ?? (route(world,pawn,target)===null?'Aucun accès praticable à ce travail.':undefined);
    options.push({jobId:target.id,label:orderLabel(world,target),enabled:!reason,...(reason?{reason}:{})});
  }
  const primary=equippedWeapon(world,pawn);
  const weapons=piles.filter(p=>p.kind==='weapon');
  if(!weapons.length&&pawn.x===cell.x&&pawn.z===cell.z&&primary)weapons.push(primary);
  for(const weapon of weapons){
    const action=weapon===primary?'drop':'equip';
    const reason=queue&&world.schemaVersion<378?'La file d’équipement n’est pas encore disponible.':equipmentOrderReason(world,pawn,weapon,action)
      ??(action==='equip'&&routeToJob(world,cell,reachableCells(world,pawn,blockedCells(world),new Set()),true)===null?'Aucun accès praticable à cette arme.':undefined);
    options.push({jobId:0,equipmentItemId:weapon.id,equipmentAction:action,label:`${action==='equip'?'Équiper':'Déposer'} ${weaponLabel(weapon)}`,enabled:!reason,...reason?{reason}:{}});
  }
  for(const apparel of piles.filter(p=>p.kind==='apparel')){
    const reason=queue&&world.schemaVersion<378?'La file d’équipement n’est pas encore disponible.':equipmentOrderReason(world,pawn,apparel,'wear')
      ??(routeToJob(world,cell,reachableCells(world,pawn,blockedCells(world),new Set()),true)===null?'Aucun accès praticable à ce vêtement.':undefined);
    options.push({jobId:0,equipmentItemId:apparel.id,equipmentAction:'wear',label:`Porter ${apparelLabel(apparel)}`,enabled:!reason,...reason?{reason}:{}});
  }
  if(world.schemaVersion>=400)for(const target of piles)if(target.kind==='neurotrainer'||world.schemaVersion>=405&&target.kind==='artifact'){
    const action=target.kind==='artifact'?(isUltratechArtifact411(target.item)?'use-artifact411':'use-pulser'):'use-neurotrainer';
    const reason=equipmentOrderReason(world,pawn,target,action)
      ??(routeToJob(world,cell,reachableCells(world,pawn,blockedCells(world),new Set()),true)===null?'Aucun accès praticable à cet objet.':undefined);
    options.push({jobId:0,equipmentItemId:target.id,equipmentAction:action,label:`Utiliser ${ITEM_DEFINITIONS[target.item].label}`,enabled:!reason,...reason?{reason}:{}});
  }
  const targets:HaulOrderTarget[]=[];
  if(job&&isConstruction(job)) {
    const obstacle=constructionObstruction(world,job);
    if((obstacle.pile||obstacle.pack)&&!obstacle.plant)targets.push({type:'clear',jobId:job.id});
    if(!constructionSupplied(world,job))targets.push({type:'job',jobId:job.id});
  }
  if(job?.kind==='sow'&&(pile||packedAt(world,cell)))targets.push({type:'clear-sow',jobId:job.id});
  const pack=packedAt(world,cell);if(pack)targets.push({type:'furniture',structureId:pack.building.id});
  for(const source of piles)targets.push({type:'pile',pileId:source.id});
  const fire=world.structures.find(s=>(stationRecipe(s)!==null||isFueledBuilding(s.kind)||isGunTurret406(s.kind))&&footprintCells(s).some(c=>c.x===cell.x&&c.z===cell.z));
  if(fire&&isFueledBuilding(fire.kind))targets.push({type:'fuel',structureId:fire.id});
  if(fire&&isGunTurret406(fire.kind))targets.push({type:'turret',structureId:fire.id});
  for(const target of targets) {
    const view=orderView(world,pawn,queue),proposal=planHaulOrder(view,view.pawns.find(p=>p.id===pawn.id)!,target);
    const reason=exhausted(world,pawn)??proposal.reason;
    options.push({jobId:job?.id??0,haulTarget:target,label:proposal.label,enabled:!reason,...(reason?{reason}:{})});
  }
  if(fire&&stationRecipe(fire)) {
    const view=orderView(world,pawn,queue),proposal=planCookingOrder(view,view.pawns.find(p=>p.id===pawn.id)!,fire.id),reason=exhausted(world,pawn)??proposal.reason;
    options.push({jobId:0,cookStationId:fire.id,label:proposal.label,enabled:!reason,...(reason?{reason}:{})});
  }
  if(world.schemaVersion>=213)for(const patient of world.pawns)if(patient!==pawn&&patient.x===cell.x&&patient.z===cell.z&&(world.schemaVersion>=384?arrestTarget384(world,pawn,patient):isColonist(patient)&&!patient.prisoner&&patient.mental?.crisis&&patient.state!=='dead')){
    const admission=exhausted(world,pawn)??arrestReason(world,pawn,patient);
    const reason=queue&&world.schemaVersion<378?'L’arrestation est un ordre direct, sans mise en file.':admission
      ??(!arrestProposal(world,pawn,patient,reachableCells(world,pawn,blockedCells(world),new Set()))?'Aucun lit de prison accessible et disponible.':undefined);
    // Schema 616: a downed guilty colonist is captured (Capture replaces Arrest).
    const capture616=downedGuiltyCapture616(world,patient);
    const chance=admission||capture616?undefined:arrestAcceptedAutomatically(patient,world)?1:arrestSuccessChance(pawn);
    options.push({jobId:0,arrestPatientId:patient.id,label:`${capture616?'Capturer':world.schemaVersion>=384?'Tenter d’arrêter':'Arrêter'} ${patient.name}${chance!==undefined?` · acceptation ${Number((chance*100).toFixed(1)).toLocaleString('fr-FR')} %`:''}`,enabled:!reason,...world.schemaVersion>=384&&patient.visitor?{warnings:['Cette tentative rendra sa faction hostile.']}: {},...reason?{reason}:{}});
  }
  for(const patient of world.pawns)if(patient!==pawn&&patient.x===cell.x&&patient.z===cell.z&&(world.schemaVersion>=384?canCapturePatient(patient,world.schemaVersion):!isColonist(patient)&&!patient.prisoner&&patient.state!=='dead')){
    const reason=queue&&world.schemaVersion<378?'La capture ne peut pas encore être ajoutée à une file.':exhausted(world,pawn)??captureReason(world,pawn,patient)
      ??(!captureProposal(world,pawn,patient,reachableCells(world,pawn,blockedCells(world),new Set()))?'Aucun lit de prison accessible et disponible.':undefined);
    options.push({jobId:0,capturePatientId:patient.id,label:`Capturer ${patient.name}`,enabled:!reason,...world.schemaVersion>=384&&patient.visitor&&!visitorHostile384(world,patient)?{warnings:['La capture rendra sa faction hostile.']}: {},...reason?{reason}:{}});
  }
  for(const patient of world.pawns)if(patient.id!==pawn.id&&patient.x===cell.x&&patient.z===cell.z&&wantsRescue(patient,true)){
    const reason=queue&&world.schemaVersion<378?'Le secours direct ne peut pas encore être ajouté à une file.':exhausted(world,pawn)??rescueReason(world,pawn,patient,true)
      ??(!rescueProposal(world,pawn,patient,reachableCells(world,pawn,blockedCells(world),new Set()),true)?'Aucun couchage accessible et disponible.':undefined);
    options.push({jobId:0,rescuePatientId:patient.id,label:`Secourir ${patient.name}`,enabled:!reason,...reason?{reason}:{}});
  }
  for(const patient of world.pawns)if(patient!==pawn&&patient.x===cell.x&&patient.z===cell.z&&lyingPatient(patient)){
    const reason=queue&&world.schemaVersion<378?'La file de soins n’est pas encore disponible.':tendingReason(world,pawn,patient)??(!tendingProposal(world,pawn,patient,reachableCells(world,pawn,blockedCells(world),new Set()))?'Aucune place accessible au chevet.':undefined);
    options.push({jobId:0,tendPatientId:patient.id,label:`Soigner ${patient.name}`,enabled:!reason,...reason?{reason}:{}});
    const feedReason=queue&&world.schemaVersion<378?'La file d’alimentation assistée n’est pas encore disponible.':feedingReason(world,pawn,patient)??(!feedingProposal(world,pawn,patient,reachableCells(world,pawn,blockedCells(world),new Set()))?'Aucun aliment autorisé ou accès au chevet.':undefined);
    options.push({jobId:0,feedPatientId:patient.id,label:`Nourrir ${patient.name}`,enabled:!feedReason,...feedReason?{reason:feedReason}:{}});
  }
  // Schema 351: FloatMenuOptionProvider_Strip, one option per strippable thing of the cell.
  for(const target of stripTargetsAt351(world,cell))if(target.pawn!==pawn){
    const intent=queue&&world.schemaVersion<378?undefined:stripOrderIntent351(world,pawn.id,target.pawn.id),reason=queue&&world.schemaVersion<378?'Dépouiller est un ordre direct, sans mise en file.':intent!.ok?undefined:intent!.reason;
    const warning=stripGoodwillWarning351(world,target);
    options.push({jobId:0,stripTargetId:target.pawn.id,label:`Dépouiller ${target.dead?`le corps de ${target.pawn.name}`:target.pawn.name}`,enabled:!reason,...warning?{warnings:[warning]}:{},...reason?{reason}:{}});
  }
  if(pawn.x===cell.x&&pawn.z===cell.z){
    const reason=queue&&world.schemaVersion<378?'La file de soins n’est pas encore disponible.':tendingReason(world,pawn,pawn)??(!tendingProposal(world,pawn,pawn,reachableCells(world,pawn,blockedCells(world),new Set()))?'Aucune place pour se soigner.':undefined);
    options.push({jobId:0,tendPatientId:pawn.id,label:'Se soigner',enabled:!reason,...reason?{reason}:{}});
  }
  if(world.schemaVersion>=378)for(const a of world.wildlife?.animals??[])if(a.x===cell.x&&a.z===cell.z&&a.domestic&&a.state==='downed'){
    const reason=queue?animalRescueOrderReason378(world,pawn,a.id):animalRescueReason(world,pawn,a);
    options.push({jobId:0,animalRescueId:a.id,label:'Secourir cet animal',enabled:!reason,...reason?{reason}:{}});
  }
  if(world.schemaVersion>=378)options.push(...queryPersonalAnimalOrderOptions378(world,pawnId,cell,queue));
  for(const row of queryWorkOrders660(world,pawnId,cell))options.push({jobId:0,work660:row.command,label:row.label,enabled:row.enabled,...row.reason?{reason:row.reason}:{},...row.low?{low660:true as const}:{}});
  if(world.schemaVersion>=378)for(const option of options)if(!option.gesture633){
    const c=orderOptionCommand378(pawn.id,option),target=orderedTarget378(c);
    const reason=queue&&queuedOrderCount378(pawn)>=MAX_QUEUED_ORDERS?`File limitée à ${MAX_QUEUED_ORDERS} travaux.`
      :target&&orderedTargetClaimed378(world,target.kind,target.id,pawn.id)?'Cette cible est réservée par un ordre en file.':undefined;
    if(reason){option.enabled=false;option.reason=reason;}
  }
  options.push(...queryGestureOptions633(world,pawn,cell,queue));
  // Schema 640: the Administer_<drug> bills of a person lying in a bed.
  for(const row of administerOptions640(world,pawn,cell,queue))options.push({jobId:0,gesture633:row.command,label:row.label,enabled:!row.reason,...row.reason?{reason:row.reason}:{},...row.warning?{warnings:[row.warning]}:{}});
  // Recovery is a physical consequence of a completed attack, not an order
  // that a direct civilian order may erase. The ancient-casket provider is
  // dispatched earlier and has its own admission. For future intents keep the
  // direct provider's reservation view but let the FIFO wait for recovery.
  const recovery=Number(world.schemaVersion)>=378&&(queue||futureAdmission378)?undefined:orderRecoveryReason(pawn);
  if(recovery)for(const option of options)if(option.enabled&&option.openCasketId===undefined){option.enabled=false;option.reason=recovery;}
  return options;
}
export function orderOptionCommand378(pawnId:number,o:OrderOption):OrderedCommand378 {
 if(o.work660)return o.work660.type==='order-bury'?{...o.work660,queue:false}:o.work660;
 if(o.animalId!==undefined&&o.animalAction)return {type:'order-animal-378',pawnId,animalId:o.animalId,action:o.animalAction,queue:false};
 if(o.animalRescueId!==undefined)return {type:'order-animal-rescue',pawnId,animalId:o.animalRescueId};
 if(o.openCasketId!==undefined)return {type:'order-open-casket',pawnId,casketId:o.openCasketId};
 if(o.stripTargetId!==undefined)return {type:'order-strip',pawnId,targetId:o.stripTargetId};
 if(o.consumePileId!==undefined)return {type:'order-consume',pawnId,pileId:o.consumePileId,queue:false};
 if(o.equipmentItemId!==undefined)return {type:'order-equipment',pawnId,itemId:o.equipmentItemId,action:o.equipmentAction!,queue:false};
 for(const [field,type] of [['arrestPatientId','order-arrest'],['capturePatientId','order-capture'],['feedPatientId','order-feed'],['tendPatientId','order-tend'],['rescuePatientId','order-rescue']] as const)if(o[field]!==undefined)return {type,pawnId,patientId:o[field]!,queue:false};
 if(o.cookStationId!==undefined)return {type:'order-cook',pawnId,structureId:o.cookStationId,queue:false};
 if(o.haulTarget)return {type:'order-haul',pawnId,target:o.haulTarget,queue:false};
 return {type:'order-job',pawnId,jobId:o.jobId,queue:false};
}
/** Same actual float-menu predicates for a future command, without mutation. */
export function playerOrderCommandReason378(w:World,c:OrderedCommand378):string|undefined {
 const actorId='pawnId' in c?c.pawnId:c.pawnIds[0]!;
 let cell:Cell|undefined;
 if(c.type==='order-job')cell=w.jobs.find(j=>j.id===c.jobId);
 else if(c.type==='order-haul'){const t=c.target;cell=t.type==='pile'?pileById(w,t.pileId)?.owner.type==='ground'?pileById(w,t.pileId)!.owner as Cell:undefined:t.type==='job'||t.type==='clear'||t.type==='clear-sow'?w.jobs.find(j=>j.id===t.jobId):w.structures.find(s=>s.id===t.structureId);if(!cell&&t.type==='furniture'){const pack=w.packed.find(p=>p.building.id===t.structureId);if(pack?.owner.type==='ground')cell=pack.owner;}}
 else if(c.type==='order-cook')cell=w.structures.find(s=>s.id===c.structureId);
 else if(c.type==='order-equipment'||c.type==='order-consume'){const id=c.type==='order-equipment'?c.itemId:c.pileId,p=pileById(w,id);cell=p?.owner.type==='ground'?p.owner:c.type==='order-equipment'?w.pawns.find(p=>p.id===actorId):undefined;}
 else if('patientId' in c)cell=w.pawns.find(p=>p.id===c.patientId);
 else if(c.type==='order-strip'){const intent=stripOrderIntent351(w,actorId,c.targetId);return intent.ok?undefined:intent.reason;}
 else if(c.type==='order-open-casket')cell=w.structures.find(s=>s.id===c.casketId);
 if(!cell)return 'La cible de cet ordre a disparu.';
 const same=(a:unknown,b:unknown):boolean=>a===b||!!a&&!!b&&typeof a==='object'&&typeof b==='object'&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>same((a as Record<string,unknown>)[k],(b as Record<string,unknown>)[k]));
 const option=queryOrderOptions(w,actorId,cell,false,true).find(o=>same(orderOptionCommand378(actorId,o),c));
 return !option?'Cet ordre ne peut pas être donné sur cette cible.':option.enabled?undefined:option.reason??'Ordre indisponible.';
}
const exhausted=(world:World,pawn:Pawn)=>(carrierOf(world,pawn.id)?'Ce colon est transporté.':undefined)??medicalWorkRefusal(pawn)??(pawn.interruptedCargo?'Ce colon doit d’abord déposer sa cargaison interrompue. Libérez une case de sol à proximité.':pawn.collapsePending||world.restRules==='legacy'&&pawn.rest===0?'Ce colon doit récupérer de son épuisement.':undefined);
function orderView(world:World,pawn:Pawn,queue:boolean):World {
  if(queue)return world;
  return {...world,pawns:world.pawns.map(p=>p!==pawn?p:{...p,allowedAreaReturn:undefined,haul:null,need:null,cooking:null,orders:{active:null,queue:[]}})};
}
export function clearQueuedOrders(world:World,pawn:Pawn):void {
  if(pawn.orders.queue.length){
    const ids=new Set(pawn.orders.queue.filter(id=>typeof id==='number'));
    if(ids.size)for(const job of world.jobs)if(ids.has(job.id)&&job.reservedBy===pawn.id){delete job.clearance;delete job.installationWork;job.reservedBy=null;job.status='pending';}
    pawn.orders.queue=[];
  }
  if(world.schemaVersion>=386&&pawn.draft?.queue.length)pawn.draft.queue=[];
  delete pawn.orderedQueue378;
}
export function startJobOrder(pawn:Pawn,job:Job,path:Cell[]):void {
  if(job.kind==='install')job.installationWork??=asBuilder(pawn)?'build':'haul';
  job.reservedBy=pawn.id;job.status='active';pawn.jobId=job.id;
  startWallDoorWork296(job);
  pawn.orders.active=job.id;pawn.path=path;pawn.planCooldown=0;
  pawn.state=path.length||pawn.moveCooldown>0?'moving':'working';
}
export function applyOrderCommand(world:World,command:OrderCommand):CommandResult {
  const pawn=world.pawns.find(p=>p.id===command.pawnId);
  if(!pawn)return fail('Colon introuvable.');
  if(command.type==='clear-orders') {
    if(isForcedConsuming(pawn)){interruptDraftWork(world,pawn);return {ok:true};}
    const active=pawn.orders.active!==null||!!pawn.shipCasketTask277||!!pawn.cryptosleepTask||!!pawn.openCasket||!!pawn.strip351?.forced||!!pawn.firefoamTask290||!!pawn.orbitalTrade||!!factionCommsTask298(pawn)||!!pawn.allowedAreaReturn||world.schemaVersion>=378&&(isForcedPersonalAnimalOrder378(pawn)||!!pawn.animalRescue?.forced||!!pawn.cleaning?.forced||!!pawn.firefighting?.forced)||(Number(world.schemaVersion)===295||(Number(world.schemaVersion)===296||isCorePhysicalSchema297(Number(world.schemaVersion))))&&pawn.recreation.task?.activity==='read'&&pawn.recreation.task.manual===true;
    const drops=active?planCommandDrops(world,command):new Map();
    if(!drops)return fail('Pas de place pour déposer la cargaison.');
    if(active&&!releaseWork(world,pawn,drops))return fail('Impossible d’interrompre ce travail.');
    clearQueuedOrders(world,pawn);delete pawn.priorityWork;return {ok:true};
  }
  if(command.type==='order-haul'||command.type==='order-cook') {
    if(typeof command.queue!=='boolean'||(command.type==='order-cook'?!Number.isSafeInteger(command.structureId):!command.target||!['pile','furniture','job','clear','clear-sow','fuel','turret'].includes(command.target.type)
      ||!Number.isSafeInteger(command.target.type==='pile'?command.target.pileId:command.target.type==='turret'||command.target.type==='fuel'||command.target.type==='furniture'?command.target.structureId:command.target.jobId)))return fail('Ordre de transport invalide.');
    const reason=exhausted(world,pawn);if(reason)return fail(reason);
    if(command.queue&&pawn.orders.queue.length>=MAX_QUEUED_ORDERS)return fail(`File limitée à ${MAX_QUEUED_ORDERS} travaux.`);
    let view=orderView(world,pawn,command.queue);
    const drops=command.queue?new Map():planCommandDrops(view,command);if(!drops)return fail('Pas de place pour déposer la cargaison.');
    if(drops.size)view={...view,packed:view.packed.map(p=>drops.has(p.building.id)?{...p,owner:{type:'ground',...drops.get(p.building.id)!}}:p),piles:view.piles.map(p=>drops.has(p.id)?{...p,owner:{type:'ground',...drops.get(p.id)!}}:p)};
    const actor=view.pawns.find(p=>p.id===pawn.id)!;
    const proposal=command.type==='order-cook'?planCookingOrder(view,actor,command.structureId):(()=>{const p=planHaulOrder(view,actor,command.target);return {...p,order:p.task};})();
    if(!proposal.order||!proposal.path)return fail(proposal.reason??'Transport impossible.');
    if(command.queue&&(busy(pawn)||pawn.orders.queue.length))pawn.orders.queue.push(proposal.order);
    else {
      if(!releaseWork(world,pawn,drops))return fail('Impossible d’interrompre ce travail.');
      clearQueuedOrders(world,pawn);if(isCookingOrder(proposal.order))startCookingOrder(pawn,proposal.order,proposal.path);else startHaulOrder(pawn,proposal.order,proposal.path);
    }
    rememberPriorityWork(world,pawn,command,proposal.order);
    if(pawn.draft&&command.type==='order-haul'&&command.target.type==='turret'){
      cancelShooting(pawn);cancelMelee(pawn);pawn.draft.target=null;pawn.draft.queue=[];pawn.draft.lastActiveTick=world.tick;
    }
    world.events.push({tick:world.tick,type:'command',message:`${pawn.name} : ${proposal.label}${command.queue?' (file)':''}.`});
    if(world.events.length>80)world.events.shift();return {ok:true};
  }
  if(typeof command.queue!=='boolean'||!Number.isSafeInteger(command.jobId))return fail('Ordre invalide.');
  const job=world.jobs.find(j=>j.id===command.jobId);if(!job)return fail('Ce travail n’existe plus.');
  const reason=preflight(world,pawn,job,command.queue);if(reason)return fail(reason);
  if(command.queue&&pawn.orders.queue.length>=MAX_QUEUED_ORDERS)return fail(`File limitée à ${MAX_QUEUED_ORDERS} travaux.`);
  const path=route(world,pawn,job);if(path===null)return fail('Aucun accès praticable à ce travail.');
  const plant=clearingPlant(world,job),label=orderLabel(world,job);
  if(command.queue&&(busy(pawn)||pawn.orders.queue.length>0)) {
    // Queue reservations are exclusive from acceptance, as in the reference.
    if(job.kind==='install')job.installationWork=asBuilder(pawn)?'build':'haul';
    job.reservedBy=pawn.id;job.status='active';pawn.orders.queue.push(job.id);
    if(plant)job.clearance={resourceId:plant.id,progress:0};
  } else {
    const drops=planCommandDrops(world,command);if(!drops)return fail('Pas de place pour déposer la cargaison.');
    if(!releaseWork(world,pawn,drops))return fail('Impossible d’interrompre ce travail.');
    clearQueuedOrders(world,pawn);startJobOrder(pawn,job,path);
    if(plant)job.clearance={resourceId:plant.id,progress:0};
  }
  rememberPriorityWork(world,pawn,command);
  world.events.push({tick:world.tick,type:'command',message:`${pawn.name} : ${label}${command.queue?' (file)':''}.`});
  if(world.events.length>80)world.events.shift();
  return {ok:true};
}
/** Reconcile cancellations before a save can observe
 * dangling reservations. No navigation and no scan when nobody has orders. */
export function reconcileOrders(world:World):void {
  let jobs:Map<number,Job>|undefined;
  for(const pawn of world.pawns) {
    expirePriorityWork(world,pawn);
    const orders=pawn.orders;if(orders.active===null&&!orders.queue.length)continue;
    if(orders.active==='bury'?!pawn.burial:orders.active==='equipment'?!pawn.equipmentTask:orders.active==='haul'?!pawn.haul:orders.active==='cook'?!pawn.cooking:orders.active==='feed'?!pawn.feed:orders.active==='tend'?!pawn.tend:orders.active==='rescue'?!pawn.rescue:orders.active==='consume'?!isForcedConsuming(pawn):orders.active!==pawn.jobId)orders.active=null;
    if(!orders.queue.length)continue;
    jobs??=new Map(world.jobs.map(j=>[j.id,j]));
    orders.queue=orders.queue.filter(id=>{
      if(typeof id!=='number') {
        const station=isCookingOrder(id)?structureById(world,id.cooking.stationId):undefined;
        const work=isCookingOrder(id)?station?taskWork(id.cooking,station):undefined:haulingWork(id.destination);
        const reason=(work?backgroundWorkRefusal(pawn,work):undefined)??(isCookingOrder(id)?queuedCookingReason(world,id,pawn):queuedHaulReason(world,id,pawn));
        if(reason){world.events.push({tick:world.tick,type:'command',message:`${pawn.name} : livraison abandonnée. ${reason}`});if(world.events.length>80)world.events.shift();}
        return !reason;
      }
      const job=jobs!.get(id);
      if(job&&job.reservedBy===pawn.id&&!backgroundWorkRefusal(pawn,workType(job))&&!allowedAreaReason(world,pawn,job))return true;
      if(job?.reservedBy===pawn.id){delete job.installationWork;job.reservedBy=null;job.status='pending';}
      return false;
    });
  }
}
/** Returns true if a queued decision has to wait for the shared search budget. */
export function advanceOrders(world:World,pawn:Pawn,getBlocked:NavigationGrid,budget:SearchBudget):boolean {
  if(busy(pawn)||!pawn.orders.queue.length)return false;
  const order=pawn.orders.queue[0]!;
  if(isCookingOrder(order))return advanceCookingOrder(world,pawn,order,getBlocked,budget);
  if(typeof order!=='number') {
    let reason=backgroundWorkRefusal(pawn,haulingWork(order.destination))??queuedHaulReason(world,order,pawn);const source=haulOrderCell(world,order),target=destinationCell(world,order.destination);
    let path:Cell[]|null=null;
    if(!reason&&source&&target) {
      const targetGoals=interactionGoals(world,'kind' in target?footprintCells(target as Job):[target]);
      if(order.destination.type==='job')for(const cell of footprintCells(target as Job))targetGoals.delete(cellIndex(world,cell.x,cell.z));
      const reach=search(world,pawn,getBlocked(),new Set(),budget,undefined,[interactionGoals(world,[source]),targetGoals]);if(!reach)return true;
      path=routeToJob(world,source,reach,true);
      if(!path||!canReach(world,target,reach,order.destination.type!=='job'))reason='Accès perdu.';
    }
    pawn.orders.queue.shift();
    if(!reason&&path)startHaulOrder(pawn,order,path);
    else {
      world.events.push({tick:world.tick,type:'command',message:`${pawn.name} : livraison abandonnée. ${reason??'Cible disparue.'}`});
      if(world.events.length>80)world.events.shift();return true;
    }
    return false;
  }
  const id=pawn.orders.queue[0]!,job=world.jobs.find(j=>j.id===id);
  let reason=job?orderReadiness(world,pawn,job,true):'Travail annulé.';
  let path:Cell[]|null=null;
  if(!reason&&job) {
    const reach=search(world,pawn,getBlocked(),new Set(),budget,goals(world,job));
    if(!reach)return true;
    path=routeToJob(world,clearingPlant(world,job)??furnitureWorkTarget(world,job),reach,false);if(path===null)reason='Accès perdu.';
  }
  pawn.orders.queue.shift();
  if(!reason&&job&&path)startJobOrder(pawn,job,path);
  else {
    if(job?.reservedBy===pawn.id){delete job.clearance;delete job.installationWork;job.reservedBy=null;job.status='pending';}
    world.events.push({tick:world.tick,type:'command',message:`${pawn.name} : ordre abandonné. ${reason}`});
    if(world.events.length>80)world.events.shift();
    return true; // Process at most one queue entry per pawn/tick.
  }
  return false;
}
import { medicalWorkRefusal } from './health-rules.ts';
import { structureById } from './structure-navigation.ts';
