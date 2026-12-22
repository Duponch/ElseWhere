/* Schema 660: "Prioritize" for the work that owns no persistent job here.
 * Facts read from RimWorld 1.6 Core (FloatMenuOptionProvider_WorkGivers,
 * WorkGiverDefs, WorkGiver_* classes, ReservationManager, JobFailReason):
 *
 *  - the work types in natural priority order, then their givers by
 *    priorityInType, are asked in turn for the things and the cell under the
 *    cursor; a giver that finds nothing to do says nothing, one that gives a
 *    JobFailReason is listed as refused, and two identical labels make one row;
 *  - the refusals follow in Core's order: health, work the person can never
 *    do, work already under way, work type at priority 0, research (never
 *    ordered at a bench), allowed area, path;
 *  - a job ordered by the player takes the target from whoever reserved it
 *    (Reserve with playerForced ends the other job): the row only names them.
 *
 * Only the clicked cell is read, on a click, in the Worker. Each giver is a
 * row of one table: its target predicate, its reason and its proposal are
 * those of the automatic planner. */
import {isColonist} from './affiliation.ts';
import {allowedAreaAllows,allowedAreaReason} from './allowed-area-state.ts';
import {animalPatientReady660,animalCareProposal,startAnimalCare} from './animal-care.ts';
import {animalFeedingProposal,startAnimalFeeding} from './animal-feeding.ts';
import {knownAnimalFeedingReason379} from './animal-feeding-rules.ts';
import {handlingProposal,startHandling} from './animal-handling.ts';
import {leadingProposal,leadingPurpose660,rebalanceProposal,startLeading} from './animal-leading.ts';
import {availableProductKind,productProposal,startProduct} from './animal-products.ts';
import {pawnServesAnimal} from './animal-rest-state.ts';
import {animalSurgeryPatientReady466} from './animal-surgery-466.ts';
import {nextTrainable282} from './animal-training-282.ts';
import {burialProposal,burialReason} from './burial.ts';
import {applyCleanRoom,cleaningProposal,filthCleanable660,startCleaning,type CommandCleaning} from './cleaning.ts';
import {carryStackLimit379} from './carry-quantity-379.ts';
import {backgroundWorkRefusal,violentWorkRefusal} from './colonist-backgrounds.ts';
import {deepWorkProposal,startDeepWork} from './deep-drilling.ts';
import {deepWorkReason} from './deep-drilling-rules.ts';
import {footprintCells} from './definitions.ts';
import {releaseDraftForOrder346} from './drafted-orders-346.ts';
import {draftedFlickJob660,draftedRepairable660,draftedWorkStructure660,startDraftedWork660} from './drafted-work-660.ts';
import {eggBoxCanEmpty374,eggBoxContent374,eggBoxEmptyProposal374,installedEggBox374,startEggBoxEmpty374} from './egg-box-374.ts';
import {escortProposal633,escortWanted633,startEscort633} from './escort-633.ts';
import {animalLabel364,executionProposal364,executionTarget364,releaseWildProposal364,releaseWildTargetAvailable364} from './execute-release-364.ts';
import {foggedCell256} from './exploration-state-256.ts';
import {barrelExtractionProposal265,barrelFillAllowed265,fermentationHaulCandidates265} from './fermentation-runtime-265.ts';
import {FILTH_DEFINITIONS,type FilthRecord} from './filth-rules.ts';
import {temperatureAt} from './temperature.ts';
import {guiltyExecutionTarget616} from './guilty-execution-616.ts';
import {groundPile,groundPilesAt,storageCapacity} from './ground-placement.ts';
import {haulReservations} from './haul-reservations.ts';
import {mergeProposal656} from './haul-merge-656.ts';
import {medicalWorkRefusal,pawnBody} from './health-rules.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {trainerSkill593} from './legacy-pets-593.ts';
import {reservedSource} from './materials.ts';
import {mentalCrisisRefusal} from './mental-presentation.ts';
import {automaticallyHaulable} from './mining-rules.ts';
import {hopperAccepts,hopperCapacity,hopperFillWanted,pasteHoppers} from './nutrient-paste.ts';
import {orderedQueueBusy378} from './ordered-queue-378.ts';
import type {OrderedCommand378} from './order-types.ts';
import {afterRelease378} from './personal-animal-orders-378.ts';
import {blockedCells,reachableCells,routeToJob,type Reachability} from './pathfinding.ts';
import {clearQueuedOrders} from './player-orders.ts';
import {prisonFoodChecker} from './prison-food.ts';
import {prisonerChatReady} from './prisoner-state.ts';
import {releaseProposal,releaseReady,startPrisonerRelease} from './prisoner-release.ts';
import {researchStationUsable} from './research.ts';
import {captureRoomQuality} from './room-quality.ts';
import {ROOM_ROLE_LABEL} from './room-role.ts';
import {carrierOf} from './rescue-state.ts';
import {serviceProposal439,serviceTargetAvailable439,startService439,type ServiceProposal439} from './service-order-439.ts';
import {storageAt,storageCellAccepts,storageCells} from './shelf-storage.ts';
import {snowAreaHas,snowClearingProposal} from './snow-clearing.ts';
import {snowDepthAt} from './snow-surface.ts';
import {paintExecutable660,paintGiver438,paintProposal438,startPaint438,type PaintProposal438} from './surface-paint-438.ts';
import {startSurgery,surgeryProposal,surgeryReason} from './surgery.ts';
import {prisonerFoodWanted660,startWarden,wardenChatPossible660,wardenProposal} from './warden.ts';
import {startWildHumanTame470,wildHumanTameProposal470,wildHumanTameable470} from './wild-man-taming-470.ts';
import {WILD_MAN_COOLDOWN_CORE_470} from './wild-man-state-470.ts';
import {canReach} from './work-planner.ts';
import {compareRimWorkGivers,rimWorkGiver} from './work-givers-rimworld.ts';
import {planCommandDrops,releaseWork,type DropPlan} from './work-release.ts';
import {workPriority} from './work-types.ts';
import {SUSTAINED_TICKS_660,SUSTAINED_WORK_660,WORK_ORDER_SCHEMA_660,isForcedWorkOrder660,validWorkOrderCommand660,type WorkOrderCommand660,type WorkOrderGiver660,type WorkOrderTask660,type WorkTarget660} from './work-order-state-660.ts';
import type {BurialCommand} from './burial.ts';
import type {Cell,CommandResult,HaulTask,MaterialPile,Pawn,Structure,WorkType,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

export interface WorkOrderOption660 {
 /** The command this row sends: a work order, or the two older commands whose
  * only button used to be outside the menu. */
 command:WorkOrderCommand660|CommandCleaning|Extract<BurialCommand,{type:'order-bury'}>;
 label:string;enabled:boolean;reason?:string;
 /** MenuOptionPriority.VeryLow (CleanRoom). */
 low?:true;
}
interface View {world:World;pawn:Pawn;reach():Reachability}
/** `ideal` ignores what is personal to the colonist (area, table, background):
 * it answers "is there work here"; `real` proposes the actual task. */
interface Case {ideal:View;real:View;self:Pawn}
type Things={pawn:Pawn;animal:WildAnimal;structure:Structure;pile:MaterialPile;filth:FilthRecord;cell:Cell};
type Kind=keyof Things;
type Start=(world:World,pawn:Pawn)=>void;
interface Provider<K extends Kind=Kind> {
 giver:WorkOrderGiver660;kind:K;task:WorkOrderTask660;works?:readonly WorkType[];
 /** The label when there is such work on this target, else undefined. */
 offer(v:View,thing:Things[K]):string|undefined;
 /** JobFailReason. */
 reason?(c:Case,thing:Things[K]):string|undefined;
 propose(v:View,thing:Things[K]):Start|undefined;
 /** Why a proposal can still fail once everything above agrees. */
 lost:string;
 /** Core gives no reason: no row at all without a proposal. */
 silent?:true;
 /** Never ordered, whatever the state (Research). */
 never?:string;
 /** FloatMenuOptionProvider with Drafted, or canBeDoneWhileDrafted: drafted
  * colonists only, the undrafted ones order the ordinary job. `free`: neither
  * the Work tab nor the area counts (a provider, not a work giver). */
 drafted?:'giver'|'free';
 /** The colonist already does this very work. */
 same?(p:Pawn):boolean;
}
const provider=<K extends Kind>(p:Provider<K>):Provider=>p as unknown as Provider;
const NO_PATH='Aucun accès praticable.';
const NO_FOOD='Aucune nourriture adaptée, libre et accessible.';
const TOO_SOON='Une séance a eu lieu trop récemment.';
const allows=(v:View)=>(cell:Cell)=>allowedAreaAllows(v.world,v.pawn,cell);
const startHaul=(task:HaulTask,path:Cell[]):Start=>(_w,p)=>{p.haul=task;p.path=path;p.state=path.length||p.moveCooldown>0?'moving':'working';p.planCooldown=0;};
const chatMode=(p:Pawn):boolean=>!!p.prisoner&&!p.prisoner.breakout?.active&&!p.prisoner.escape&&!['maintain','release','execute'].includes(p.prisoner.mode)&&!(p.prisoner.mode==='reduce'&&p.prisoner.resistance<=0);

const service=(giver:ServiceProposal439['giver'],kind:'open'|'eject-fuel'|'fill-in',label:string):Provider=>provider<'structure'>({
 giver,kind:'structure',task:'serviceTask439',lost:NO_PATH,
 offer:(v,s)=>v.world.service439?.some(d=>d.kind===kind&&d.targetId===s.id)&&serviceTargetAvailable439(v.world,s,kind)?label:undefined,
 propose:(v,s)=>{const p=serviceProposal439(v.world,v.pawn,v.reach(),allows(v),giver,s.id);return p&&((w,a)=>startService439(w,a,p));},
});
const paint=(giver:PaintProposal438['giver'],kind:'structure'|'cell',label:string):Provider=>{
 const id=(v:View,t:Structure|Cell)=>'id' in t?t.id:t.z*v.world.width+t.x,target=kind==='structure'?'building':'floor';
 return provider<'structure'|'cell'>({giver,kind,task:'paintTask438',lost:giver==='PaintBuilding'||giver==='PaintFloor'?'Aucune teinture libre et accessible.':NO_PATH,
  offer:(v,t)=>v.world.paint438?.some(d=>d.target===target&&d.id===id(v,t)&&paintGiver438(d)===giver&&paintExecutable660(v.world,d))?label:undefined,
  propose:(v,t)=>{const p=paintProposal438(v.world,v.pawn,v.reach(),allows(v),giver,id(v,t));return p&&((w,a)=>startPaint438(w,a,p));},
 });
};
const product=(giver:'Milk'|'Shear',label:string):Provider=>provider<'animal'>({
 giver,kind:'animal',task:'animalHandling',lost:NO_PATH,same:p=>p.animalHandling?.kind==='milk'||p.animalHandling?.kind==='shear',
 offer:(_v,a)=>{const kind=availableProductKind(a);return kind&&(kind==='milk')===(giver==='Milk')?`${label} ${animalLabel364(a)}`:undefined;},
 propose:(v,a)=>{const p=productProposal(v.world,v.pawn,v.reach(),a.id);return p&&((_w,q)=>startProduct(q,p));},
});
const care=(giver:'DoctorTendToAnimals'|'DoBillsMedicalAnimalOperation',label:string,lost:string):Provider=>provider<'animal'>({
 giver,kind:'animal',task:'animalCare',lost,
 offer:(v,a)=>animalPatientReady660(v.world,a,v.pawn)&&(!!a.surgery466&&animalSurgeryPatientReady466(v.world,a,v.pawn))===(giver==='DoBillsMedicalAnimalOperation')?`${label} ${animalLabel364(a)}`:undefined,
 propose:(v,a)=>{const p=animalCareProposal(v.world,v.pawn,v.reach(),a.id);return p&&((_w,q)=>startAnimalCare(q,p));},
});
const deep=(giver:'Drill'|'LongRangeScan'|'GroundPenetratingScan',structure:'deep-drill'|'long-range-scanner'|'ground-scanner',label:string):Provider=>provider<'structure'>({
 giver,kind:'structure',task:'deepWork',lost:NO_PATH,
 // WorkGiver_DeepDrill gives no reason; WorkGiver_OperateScanner gives its scanner's.
 offer:(v,s)=>s.kind===structure&&(giver!=='Drill'||!deepWorkReason(v.world,v.pawn,s))?label:undefined,
 reason:(c,s)=>deepWorkReason(c.ideal.world,c.ideal.pawn,s),
 propose:(v,s)=>{const p=deepWorkProposal(v.world,v.pawn,s,v.reach());return p&&((w,q)=>startDeepWork(q,p,w));},
});
const TABLE:readonly Provider[]=[
 provider<'structure'>({giver:'Repair',kind:'structure',task:'draftedWork660',drafted:'free',lost:NO_PATH,
  offer:(v,s)=>draftedRepairable660(v.world,v.pawn,s)?'Réparer':undefined,
  propose:(v,s)=>{const path=routeToJob(v.world,s,v.reach());return path?(_w,q)=>startDraftedWork660(q,{progress:0,repair:{structureId:s.id}},path):undefined;}}),
 provider<'structure'>({giver:'Flick',kind:'structure',task:'draftedWork660',drafted:'giver',lost:NO_PATH,
  offer:(v,s)=>draftedFlickJob660(v.world,s)?'Actionner l’interrupteur':undefined,
  propose:(v,s)=>{const job=draftedFlickJob660(v.world,s),path=job&&routeToJob(v.world,s,v.reach());return job&&path?(_w,q)=>startDraftedWork660(q,{progress:0,flickJobId:job.id},path):undefined;}}),
 care('DoctorTendToAnimals','Soigner','Aucune place accessible au chevet de cet animal.'),
 provider<'animal'>({giver:'DoctorFeedAnimals',kind:'animal',task:'animalFeed',lost:NO_FOOD,
  offer:(v,a)=>!knownAnimalFeedingReason379(v.world,v.pawn,a)?`Nourrir ${animalLabel364(a)}`:undefined,
  propose:(v,a)=>{const p=animalFeedingProposal(v.world,v.pawn,v.reach(),a.id);return p&&((_w,q)=>startAnimalFeeding(q,p));}}),
 provider<'pawn'>({giver:'DoBillsMedicalHumanOperation',kind:'pawn',task:'surgery',lost:'Ingrédients nécessaires absents ou chevet inaccessible.',
  offer:(_v,p)=>p.surgeryRequest&&p.need?.kind==='sleep'&&p.need.bedId!==null&&p.need.phase==='sleep'?`Opérer ${p.name}`:undefined,
  reason:(c,p)=>surgeryReason(c.ideal.world,c.ideal.pawn,p),
  propose:(v,p)=>{const s=surgeryProposal(v.world,v.pawn,p,v.reach());return s&&((_w,q)=>startSurgery(q,s));}}),
 care('DoBillsMedicalAnimalOperation','Opérer','Ingrédients nécessaires absents ou chevet inaccessible.'),
 service('Open','open','Ouvrir'),service('EjectFuel','eject-fuel','Vider le combustible'),service('FillIn','fill-in','Combler le cratère'),
 provider<'pawn'>({giver:'DoExecution',kind:'pawn',task:'ward',lost:NO_PATH,same:p=>p.ward?.kind==='execute',
  offer:(v,p)=>executionTarget364(v.world,v.pawn,p)||guiltyExecutionTarget616(v.world,v.pawn,p)?`Exécuter ${p.name}`:undefined,
  reason:c=>violentWorkRefusal(c.self),
  propose:(v,p)=>{const e=executionProposal364(v.world,v.pawn,v.reach(),undefined,p.id);return e&&((_w,q)=>startWarden(q,e));}}),
 provider<'pawn'>({giver:'ReleasePrisoner',kind:'pawn',task:'rescue',works:['warden','basic'],lost:'Aucune sortie accessible pour cette personne.',same:p=>!!p.rescue?.release,
  offer:(v,p)=>releaseReady(v.world,v.pawn,p)?`Libérer ${p.name}`:undefined,
  propose:(v,p)=>{const r=releaseProposal(v.world,v.pawn,p,v.reach());return r&&((_w,q)=>startPrisonerRelease(q,r));}}),
 provider<'pawn'>({giver:'TakePrisonerToBed',kind:'pawn',task:'rescue',lost:'Aucun lit de prison libre et accessible.',same:p=>!!p.rescue?.escort633,
  offer:(v,p)=>escortWanted633(v.world,v.pawn,p)?`Mener ${p.name} à un lit de prison`:undefined,
  propose:(v,p)=>{const e=escortProposal633(v.world,v.pawn,p,v.reach());return e&&((w,q)=>startEscort633(w,q,e));}}),
 provider<'pawn'>({giver:'DeliverFoodToPrisoner',kind:'pawn',task:'ward',lost:'Aucune nourriture autorisée, libre et accessible hors de la cellule.',same:p=>p.ward?.kind==='food',
  offer:(v,p)=>prisonerFoodWanted660(v.world,p)?`Apporter un repas à ${p.name}`:undefined,
  propose:(v,p)=>{const f=wardenProposal(v.world,v.pawn,v.reach(),undefined,{id:p.id,kind:'food'});return f&&((_w,q)=>startWarden(q,f));}}),
 provider<'pawn'>({giver:'ChatWithPrisoner',kind:'pawn',task:'ward',lost:NO_PATH,same:p=>p.ward?.kind==='chat',
  offer:(v,p)=>chatMode(p)&&wardenChatPossible660(v.world,v.pawn,p)?`Parler à ${p.name}`:undefined,
  reason:(c,p)=>prisonerChatReady(c.ideal.world,p)?undefined:'Ce prisonnier a déjà reçu une visite trop récemment.',
  propose:(v,p)=>{const f=wardenProposal(v.world,v.pawn,v.reach(),undefined,{id:p.id,kind:'chat'});return f&&((_w,q)=>startWarden(q,f));}}),
 provider<'animal'>({giver:'TakeToPen',kind:'animal',task:'animalHandling',lost:'Aucun chemin praticable avec cet animal.',same:p=>p.animalHandling?.kind==='lead'||p.animalHandling?.kind==='unrope643',
  offer:(v,a)=>{const purpose=leadingPurpose660(v.world,v.pawn,a);return purpose&&(purpose==='unrope'?`Détacher ${animalLabel364(a)}`:`Mener ${animalLabel364(a)} ${purpose==='hitch'?'au poste d’attache':'à l’enclos'}`);},
  reason:(c,a)=>leadingPurpose660(c.ideal.world,c.ideal.pawn,a)==='no-pen'?'Aucun enclos fermé et accessible n’accepte cette espèce.':undefined,
  propose:(v,a)=>{const l=leadingProposal(v.world,v.pawn,v.reach(),a.id);return l&&((w,q)=>startLeading(w,q,l));}}),
 provider<'animal'>({giver:'ReleaseToWild',kind:'animal',task:'animalHandling',lost:'Aucune cellule extérieure accessible.',same:p=>p.animalHandling?.kind==='release',
  offer:(v,a)=>releaseWildTargetAvailable364(v.world,a,v.pawn)?`Relâcher ${animalLabel364(a)} dans la nature`:undefined,
  propose:(v,a)=>{const r=releaseWildProposal364(v.world,v.pawn,v.reach(),a.id);return r&&((w,q)=>startHandling(q,r,w));}}),
 product('Milk','Traire'),product('Shear','Tondre'),
 provider<'pawn'>({giver:'Tame',kind:'pawn',task:'wildManTame470',lost:NO_FOOD,
  offer:(v,p)=>wildHumanTameable470(v.world,p)&&p.wildMan470?.designated?`Apprivoiser ${p.name}`:undefined,
  reason:(c,p)=>wildHumanTameable470(c.ideal.world,p)&&c.ideal.world.tick*10-(p.wildMan470?.lastAttemptCore??-Infinity)<WILD_MAN_COOLDOWN_CORE_470?TOO_SOON:undefined,
  propose:(v,p)=>{const t=wildHumanTameProposal470(v.world,v.pawn,v.reach(),p.id);return t&&((_w,q)=>startWildHumanTame470(q,t));}}),
 provider<'animal'>({giver:'Train',kind:'animal',task:'animalHandling',lost:NO_FOOD,same:p=>p.animalHandling?.kind==='train'||p.animalHandling?.kind==='gather-training-food',
  offer:(v,a)=>a.domestic&&a.training&&!carrierAnimal(v.world,a)&&nextTrainable282(v.world,a,true)?`Dresser ${animalLabel364(a)}`:undefined,
  reason:(c,a)=>{
   const needed=trainerSkill593(a.species,Number(c.ideal.world.schemaVersion))??0,body=pawnBody(c.self).capacities;
   return a.state==='downed'?'Cet animal est à terre.':a.state==='sleeping'?'Cet animal dort.'
    :(c.self.skills.animals?.level??0)<needed?`Animaux ${needed} nécessaire pour dresser cet animal.`
    :body.talking<=0||body.hearing<=0?'Ce colon doit pouvoir parler et entendre cet animal.'
    :nextTrainable282(c.ideal.world,a)?undefined:TOO_SOON;
  },
  propose:(v,a)=>{const h=handlingProposal(v.world,v.pawn,v.reach(),a.id);return h&&h.task.kind!=='tame'?(w,q)=>startHandling(q,h,w):undefined;}}),
 provider<'animal'>({giver:'RebalanceAnimalsInPens',kind:'animal',task:'animalHandling',lost:NO_PATH,silent:true,same:p=>p.animalHandling?.kind==='lead',
  offer:(_v,a)=>a.domestic?`Mener ${animalLabel364(a)} à un enclos moins chargé`:undefined,
  propose:(v,a)=>{const l=rebalanceProposal(v.world,v.pawn,v.reach(),a.id);return l&&((w,q)=>startLeading(w,q,l));}}),
 provider<'structure'>({giver:'CookFillHopper',kind:'structure',task:'haul',lost:'Aucun aliment brut libre et accessible hors des réserves plus importantes.',
  offer:(v,s)=>s.kind==='hopper'&&v.world.structures.some(d=>d.kind==='nutrient-paste-dispenser'&&pasteHoppers(v.world,d).some(h=>h.id===s.id))?'Remplir la trémie':undefined,
  reason:(c,s)=>hopperFillWanted(c.ideal.world,s.id)?undefined:'Cette trémie est déjà assez remplie.',
  propose:(v,s)=>{const h=hopperFill(v,s);return h&&startHaul(h.task,h.path);}}),
 deep('Drill','deep-drill','Forer'),deep('LongRangeScan','long-range-scanner','Scanner à longue portée'),deep('GroundPenetratingScan','ground-scanner','Scanner le sous-sol'),
 provider<'structure'>({giver:'Research',kind:'structure',task:'ward',lost:NO_PATH,never:'La recherche ne peut pas être imposée sur un bureau ; réglez sa priorité dans Travail.',
  offer:(v,s)=>{const project=v.world.research?.project;return project&&(s.kind==='research-bench'||s.kind==='hi-tech-research-bench')&&researchStationUsable(v.world,s,project)?'Faire de la recherche':undefined;},
  propose:()=>undefined}),
 paint('RemovePaintBuilding','structure','Retirer la peinture'),paint('RemovePaintFloor','cell','Retirer la peinture du sol'),
 paint('PaintBuilding','structure','Peindre'),paint('PaintFloor','cell','Peindre le sol'),
 provider<'structure'>({giver:'EmptyEggBox',kind:'structure',task:'haul',lost:'Aucune réserve accessible ne peut recevoir ces œufs.',
  offer:(v,s)=>s.kind==='egg-box'&&installedEggBox374(v.world,s.id)&&eggBoxCanEmpty374(eggBoxContent374(v.world,s.id))?'Vider la boîte à œufs':undefined,
  propose:(v,s)=>{const e=eggBoxEmptyProposal374(v.world,v.pawn,v.reach(),allows(v),cell=>canReach(v.world,cell,v.reach(),true),s.id);return e&&((_w,q)=>startEggBoxEmpty374(q,e));}}),
 provider<'structure'>({giver:'TakeBeerOutOfFermentingBarrel',kind:'structure',task:'brewing',works:['haul'],lost:NO_PATH,
  offer:(_v,s)=>s.kind==='fermenting-barrel'&&s.fermentation&&s.fermentation.wort>0&&s.fermentation.progress>=1?'Sortir la bière du tonneau':undefined,
  propose:(v,s)=>{const b=barrelExtractionProposal265(v.world,v.pawn,v.reach(),s.id);return b?(_w,q)=>{q.brewing=b.task;q.path=b.path;q.state=b.path.length?'moving':'working';q.planCooldown=0;}:undefined;}}),
 provider<'structure'>({giver:'FillFermentingBarrel',kind:'structure',task:'haul',lost:'Aucun moût libre et accessible.',
  offer:(_v,s)=>s.kind==='fermenting-barrel'&&s.fermentation&&s.fermentation.progress<1&&s.fermentation.wort<25?'Remplir le tonneau de moût':undefined,
  reason:(c,s)=>{const t=temperatureAt(c.ideal.world,s);return t<1||t>30?'Il fait trop froid ou trop chaud ici pour la fermentation (1 à 30 °C).':barrelFillAllowed265(c.ideal.world,s)?undefined:'Ce tonneau ne peut pas être rempli maintenant.';},
  propose:(v,s)=>{
   const best=fermentationHaulCandidates265(v.world,v.pawn,v.reach(),s.id).sort((a,b)=>a.distance-b.distance||a.id-b.id)[0],path=best&&routeToJob(v.world,best.target,v.reach(),true);
   return best&&path?startHaul({sourcePileId:best.sourceId,quantity:best.quantity,phase:'pickup',destination:best.destination,carryPileId:null},path):undefined;
  }}),
 provider<'pile'>({giver:'HaulMerge',kind:'pile',task:'haul',lost:'Aucune autre pile de cette réserve ne peut la recevoir.',
  offer:(v,p)=>{
   if(Number(v.world.schemaVersion)<656||p.owner.type!=='ground'||p.quantity>=ITEM_DEFINITIONS[p.item].stackLimit||!automaticallyHaulable(p))return;
   const cell=storageAt(v.world,p.owner);return cell&&storageCellAccepts(v.world,cell,p)?`Regrouper : ${ITEM_DEFINITIONS[p.item].label}`:undefined;
  },
  propose:(v,p)=>{
   const w=v.world,zones=new Map(storageCells(w).map(c=>[c.z*w.width+c.x,c])),free=allows(v),isPrisonFood=prisonFoodChecker(w),busy=new Set(haulReservations(w,v.pawn.id).flatMap(h=>h.destination.type==='stockpile'?[h.destination.stockpileId]:[]));
   const m=mergeProposal656(w,v.pawn,{only:p.id,piles:w.piles.filter(q=>q.item===p.item&&q.owner.type==='ground'&&automaticallyHaulable(q)&&!isPrisonFood(q)&&free(q.owner)),zones,
    pileReserved:q=>reservedSource(w,q.id,v.pawn.id)>0,cellReserved:c=>busy.has(c.id),reach:c=>canReach(w,c,v.reach(),true),capacity:(c,q)=>free(c)?storageCapacity(w,c,q):0});
   const path=m&&routeToJob(w,m.source.owner as Cell,v.reach(),true),quantity=m?Math.min(m.quantity,carryStackLimit379(w,v.pawn,p.item)):0;
   return m&&path&&quantity>0?startHaul({sourcePileId:m.source.id,quantity,phase:'pickup',destination:{type:'stockpile',stockpileId:m.cell.id},carryPileId:null},path):undefined;
  }}),
 provider<'cell'>({giver:'CleanClearSnow',kind:'cell',task:'cleaning',lost:NO_PATH,
  offer:(v,c)=>{const i=c.z*v.world.width+c.x;return v.world.snow&&snowAreaHas(v.world,i)&&snowDepthAt(v.world,i)>=.2?'Déneiger':undefined;},
  propose:(v,c)=>{const s=snowClearingProposal(v.world,v.pawn,v.reach(),c.z*v.world.width+c.x);return s&&((_w,q)=>startCleaning(q,s));}}),
 provider<'filth'>({giver:'CleanFilth',kind:'filth',task:'cleaning',lost:NO_PATH,
  offer:(v,f)=>filthCleanable660(v.world,f)?`Nettoyer : ${FILTH_DEFINITIONS[f.kind].label}`:undefined,
  propose:(v,f)=>{const c=cleaningProposal(v.world,v.pawn,v.reach(),undefined,f.id);return c&&((_w,q)=>startCleaning(q,c));}}),
];
/** WorkTypeDefs by natural priority, then the givers of each by priorityInType.
 * Sorted at the first menu: this module may load inside an import cycle. */
let sorted:readonly Provider[]|undefined;
const providers=():readonly Provider[]=>sorted??=[...TABLE].sort((a,b)=>compareRimWorkGivers(rimWorkGiver(a.giver as Parameters<typeof rimWorkGiver>[0]),1,rimWorkGiver(b.giver as Parameters<typeof rimWorkGiver>[0]),1));
const worksOf=(p:Provider):readonly WorkType[]=>p.works??[rimWorkGiver(p.giver as Parameters<typeof rimWorkGiver>[0]).work];
const carrierAnimal=(w:World,a:WildAnimal):boolean=>w.pawns.some(p=>p.animalRescue?.phase==='carry'&&p.animalRescue.animalId===a.id);

/** WorkGiver_CookFillHopper.HopperFillFoodJob: the nearest accepted food that
 * does not already lie in a storage as important as the hopper. */
function hopperFill(v:View,s:Structure):{task:HaulTask;path:Cell[]}|undefined {
 const w=v.world,p=v.pawn,isPrisonFood=prisonFoodChecker(w),hoppers=new Set(w.structures.filter(h=>h.kind==='hopper').map(h=>h.z*w.width+h.x)),held=groundPile(w,s);
 const near=(q:MaterialPile)=>((q.owner as Cell).x-p.x)**2+((q.owner as Cell).z-p.z)**2;
 const foods=w.piles.filter(q=>q.kind==='food'&&q.owner.type==='ground'&&hopperAccepts(q.item,w.schemaVersion)&&(!held||held.item===q.item)&&automaticallyHaulable(q)&&!isPrisonFood(q)
  &&allowedAreaAllows(w,p,q.owner)&&!hoppers.has(q.owner.z*w.width+q.owner.x)&&!((c=>c&&storageCellAccepts(w,c,q)&&c.priority>=3)(storageAt(w,q.owner)))).sort((a,b)=>near(a)-near(b)||a.id-b.id);
 for(const food of foods){
  const quantity=Math.min(carryStackLimit379(w,p,food.item),food.quantity-reservedSource(w,food.id),hopperCapacity(w,s.id,food.item,p.id));
  if(quantity<=0||!canReach(w,s,v.reach(),true))continue;
  const path=routeToJob(w,food.owner as Cell,v.reach(),true);if(path)return {task:{sourcePileId:food.id,quantity,phase:'pickup',destination:{type:'hopper',structureId:s.id},carryPileId:null},path};
 }
}

/** The building a map job is about. */
function jobStructure(w:World,id:number):number|undefined {const j=w.jobs.find(j=>j.id===id);return j?.repair?.structureId??j?.flick?.structureId??j?.fixBreakdown?.structureId??j?.deconstruction?.structureId??j?.furniture?.structureId;}
/** Pawns whose current task holds this target (Core reservations). */
function holds(p:Pawn,target:WorkTarget660,w:World):boolean {
 if(target.kind==='animal')return pawnServesAnimal(p,target.id)||p.hunting?.animalId===target.id;
 if(target.kind==='pawn')return p.id!==target.id&&(p.ward?.patientId===target.id||p.feed?.patientId===target.id||p.tend?.patientId===target.id||p.surgery?.patientId===target.id
  ||p.rescue?.patientId===target.id||p.strip351?.targetId===target.id||(p as Pawn&{wildManTame470?:{targetId:number}}).wildManTame470?.targetId===target.id);
 if(target.kind==='structure')return draftedWorkStructure660(w,p)===target.id||p.jobId!==null&&jobStructure(w,p.jobId)===target.id||p.deepWork?.structureId===target.id||p.brewing?.barrelId===target.id||p.research?.stationId===target.id||p.cooking?.stationId===target.id||p.serviceTask439?.targetId===target.id
  ||!!p.paintTask438?.targets.some(t=>t.target==='building'&&t.id===target.id)||!!p.haul&&'structureId' in p.haul.destination&&p.haul.destination.structureId===target.id
  ||p.haul?.eggBox374!==undefined&&w.piles.some(q=>q.id===p.haul!.sourcePileId&&q.owner.type==='egg-box374'&&q.owner.structureId===target.id);
 if(target.kind==='pile')return p.haul?.sourcePileId===target.id;
 if(target.kind==='filth')return !!p.cleaning?.targets.includes(target.id);
 if(target.kind!=='cell')return false;
 const i=target.z*w.width+target.x;
 return p.cleaning?.snowCell===i||!!p.paintTask438?.targets.some(t=>t.target==='floor'&&t.id===i);
}
function resolve(w:World,target:WorkTarget660):Things[Kind]|undefined {
 if(target.kind==='cell')return target.x<w.width&&target.z<w.height?{x:target.x,z:target.z}:undefined;
 if(target.kind==='pawn')return w.pawns.find(p=>p.id===target.id);
 if(target.kind==='animal')return w.wildlife?.animals.find(a=>a.id===target.id);
 if(target.kind==='structure')return w.structures.find(s=>s.id===target.id);
 if(target.kind==='pile')return w.piles.find(p=>p.id===target.id&&p.owner.type==='ground');
 return w.filth?.items.find(f=>f.id===target.id);
}
/** The cell of the target, for the allowed area. */
const cellOf=(thing:Things[Kind]):Cell=>'owner' in thing&&'item' in thing?thing.owner as unknown as Cell:thing as Cell;
function targetsAt(w:World,pawnId:number,cell:Cell):WorkTarget660[] {
 const here=(c:Cell)=>c.x===cell.x&&c.z===cell.z,found:WorkTarget660[]=[];
 for(const p of w.pawns)if(p.id!==pawnId&&p.state!=='dead'&&here(p))found.push({kind:'pawn',id:p.id});
 for(const a of w.wildlife?.animals??[])if(a.state!=='dead'&&here(a))found.push({kind:'animal',id:a.id});
 for(const s of w.structures)if(footprintCells(s).some(here))found.push({kind:'structure',id:s.id});
 for(const p of groundPilesAt(w,cell))found.push({kind:'pile',id:p.id});
 for(const f of w.filth?.items??[])if(here(f))found.push({kind:'filth',id:f.id});
 found.push({kind:'cell',x:cell.x,z:cell.z});return found;
}

interface Prepared {case:Case;drops:{pawnId:number;plan:DropPlan}[]}
const view=(world:World,pawn:Pawn):View=>{let reach:Reachability|undefined;return {world,pawn,reach:()=>reach??=reachableCells(world,pawn,blockedCells(world),new Set())};};
/** The world once every holder of the target, then the colonist, has put its
 * work down. Nothing real is touched. */
function prepare(world:World,pawn:Pawn,holders:readonly Pawn[]):Prepared|undefined {
 let current=world;const drops:Prepared['drops']=[];
 for(const q of [...holders,pawn]){
  const plan=planCommandDrops(current,{type:'clear-orders',pawnId:q.id});if(!plan)return;
  current=afterRelease378(current,current.pawns.find(p=>p.id===q.id)!,plan).world;drops.push({pawnId:q.id,plan});
 }
 const actor=current.pawns.find(p=>p.id===pawn.id)!,free={...actor,priorities:{...actor.priorities}} as Pawn;
 delete free.allowedAreaId;delete free.background;delete (free as Partial<Pawn>).traits;
 for(const work of Object.keys(free.priorities) as (keyof Pawn['priorities'])[])free.priorities[work]=Math.max(1,free.priorities[work]??0);
 return {drops,case:{self:pawn,real:view(current,actor),ideal:view({...current,pawns:current.pawns.map(p=>p.id===pawn.id?free:p)},free)}};
}
/** What keeps this colonist from any order at all. */
function personalRefusal(world:World,pawn:Pawn):string|undefined {
 return medicalWorkRefusal(pawn)??(carrierOf(world,pawn.id)?'Ce colon est transporté.':pawn.mental?.crisis?mentalCrisisRefusal(pawn)
  :pawn.flee||pawn.burning||pawn.stun?'Ce colon doit sortir du danger avant de travailler.'
  :pawn.interruptedCargo?'Ce colon doit d’abord déposer sa cargaison interrompue. Libérez une case de sol à proximité.'
  :pawn.collapsePending||world.restRules==='legacy'&&pawn.rest===0?'Ce colon doit récupérer de son épuisement.':undefined);
}
type Admission={label:string;holders:Pawn[]}&({reason:string}|{start:Start;drops:Prepared['drops'];task:WorkOrderTask660});
function admit(world:World,pawn:Pawn,p:Provider,target:WorkTarget660,alone:()=>Prepared|undefined):Admission|undefined {
 const holders=world.pawns.filter(q=>q.id!==pawn.id&&holds(q,target,world)),ready=holders.length?prepare(world,pawn,holders):alone();
 const c=ready?.case,seen=c?.ideal??view(world,pawn),thing=resolve(seen.world,target);if(!thing)return;
 const label=p.offer(seen,thing);if(!label)return;
 const row={label,holders},no=(reason:string):Admission=>({...row,reason});
 if(!c||!ready)return no('Pas de place pour déposer la cargaison avant ce travail.');
 if(p.silent&&!p.propose(c.ideal,thing))return;
 const personal=personalRefusal(world,pawn);if(personal)return no(personal);
 const works=worksOf(p),able=works.filter(work=>!backgroundWorkRefusal(pawn,work));
 if(!able.length)return no(backgroundWorkRefusal(pawn,works[0]!)!);
 const reason=p.reason?.(c,thing);if(reason)return no(reason);
 if((pawn as unknown as Record<string,unknown>)[p.task]&&holds(pawn,target,world)&&(p.same?.(pawn)??true))return no('Ce colon s’en occupe déjà.');
 if(p.drafted!=='free'&&!able.some(work=>workPriority(pawn,work)>0))return no('Ce travail est désactivé dans le tableau Travail.');
 if(p.never)return no(p.never);
 const real=resolve(c.real.world,target)!,area=pawn.draft?undefined:allowedAreaReason(world,pawn,cellOf(real));if(area)return no(area);
 const start=p.propose(c.real,real);
 return start?{...row,start,drops:ready.drops,task:p.task}:no(p.lost);
}
const once=<T>(make:()=>T)=>{let value:{v:T}|undefined;return ()=>(value??={v:make()}).v;};

function cleanRoomLabel(world:World,cell:Cell):string {
 const room=captureRoomQuality(world).room(cell);
 return room&&room.role!=='none'?`Nettoyer cette pièce (${ROOM_ROLE_LABEL[room.role]})`:'Nettoyer cette pièce';
}
/** The rows of the clicked cell, in Core's order. A drafted colonist only gets
 * what Core leaves to drafted pawns; turrets to reload keep their own row. */
export function queryWorkOrders660(world:World,pawnId:number,cell:Cell):WorkOrderOption660[] {
 const pawn=world.pawns.find(p=>p.id===pawnId);
 if(Number(world.schemaVersion)<WORK_ORDER_SCHEMA_660||!pawn||!isColonist(pawn)||pawn.prisoner||pawn.mental?.crisis||foggedCell256(world,cell.z*world.width+cell.x))return [];
 const targets=targetsAt(world,pawnId,cell),alone=once(()=>prepare(world,pawn,[])),rows:WorkOrderOption660[]=[],labels=new Set<string>();
 for(const p of providers())if(!!p.drafted===!!pawn.draft)for(const target of targets)if(target.kind===p.kind){
  const found=admit(world,pawn,p,target,alone);if(!found||labels.has(found.label))continue;labels.add(found.label);
  const refused='reason' in found?found.reason:undefined,label=refused||!found.holders.length?found.label:`${found.label} (réservé par ${found.holders.map(q=>q.name).join(', ')})`;
  rows.push({command:{type:'order-work-660',pawnId,giver:p.giver,target},label,enabled:!refused,...refused?{reason:refused}:{}});
 }
 if(pawn.draft)return rows;
 // WorkGiver_HaulCorpses to a grave: the older command, in the menu at last.
 for(const body of world.pawns)if(body.state==='dead'&&body.x===cell.x&&body.z===cell.z&&world.structures.some(s=>s.grave&&s.grave.corpseId===undefined)){
  const ready=alone(),reason=burialReason(world,pawn,body)??(!ready||!burialProposal(ready.case.real.world,ready.case.real.pawn,ready.case.real.world.pawns.find(p=>p.id===body.id)!,ready.case.real.reach())?'Aucune tombe accessible et disponible.':undefined);
  rows.push({command:{type:'order-bury',pawnId,bodyPawnId:body.id,queue:false},label:`Enterrer ${body.name}`,enabled:!reason,...reason?{reason}:{}});
 }
 // FloatMenuOptionProvider_CleanRoom: listed only when something can be cleaned.
 if(!applyCleanRoom(world,{type:'clean-room',pawnId,x:cell.x,z:cell.z},true))rows.push({command:{type:'clean-room',pawnId,x:cell.x,z:cell.z},label:cleanRoomLabel(world,cell),enabled:true,low:true});
 return rows;
}
const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
function plan(world:World,command:WorkOrderCommand660):{pawn:Pawn;found:Admission}|{reason:string} {
 if(Number(world.schemaVersion)<WORK_ORDER_SCHEMA_660||!validWorkOrderCommand660(command))return {reason:'Ordre de travail invalide.'};
 const pawn=world.pawns.find(p=>p.id===command.pawnId),p=providers().find(p=>p.giver===command.giver&&p.kind===command.target.kind);
 if(!pawn)return {reason:'Colon introuvable.'};
 if(!isColonist(pawn)||pawn.prisoner)return {reason:'Seul un colon libre peut recevoir un ordre de travail.'};
 if(pawn.draft&&!p?.drafted)return {reason:'Démobilisez ce colon avant de lui confier ce travail.'};
 if(!pawn.draft&&p?.drafted)return {reason:'Seul un colon mobilisé reçoit cet ordre ; un colon démobilisé suit le travail ordinaire.'};
 const found=p&&admit(world,pawn,p,command.target,()=>prepare(world,pawn,[]));
 return found?{pawn,found}:{reason:'Il n’y a plus de travail de ce genre sur cette cible.'};
}
/** Read-only admission, shared by the menu and the general queue. */
export function workOrderReason660(world:World,command:WorkOrderCommand660):string|undefined {
 const result=plan(world,command);return 'reason' in result?result.reason:'reason' in result.found?result.found.reason:undefined;
}
/** Pawn_JobTracker.TryTakeOrderedJob with playerForced: the holders of the
 * target lose their job, the queue is cleared, the task starts at once. */
export function applyWorkOrder660(world:World,command:WorkOrderCommand660):CommandResult {
 const result=plan(world,command);if('reason' in result)return fail(result.reason);
 const {pawn,found}=result;if('reason' in found)return fail(found.reason);
 const refused=begin(world,pawn,found,command,world.tick);if(refused)return fail(refused);
 world.events.push({tick:world.tick,type:'command',message:`${pawn.name} : ${found.label}.`});if(world.events.length>80)world.events.shift();
 return {ok:true};
}
function begin(world:World,pawn:Pawn,found:Extract<Admission,{start:Start}>,command:WorkOrderCommand660,startedAt:number):string|undefined {
 for(const {pawnId,plan:drops} of found.drops){const q=world.pawns.find(p=>p.id===pawnId)!;if(!releaseWork(world,q,drops))return `Le travail de ${q.name} ne peut pas être interrompu maintenant.`;}
 clearQueuedOrders(world,pawn);delete pawn.priorityWork;releaseDraftForOrder346(world,pawn);
 found.start(world,pawn);
 if(!(pawn as unknown as Record<string,unknown>)[found.task])return 'Ce travail n’a pas pu commencer.';
 pawn.workOrder660={giver:command.giver,task:found.task,target:{...command.target},startedAt,taskAt:world.tick};return;
}
/** At the start of the colonist's turn. A finished order leaves no mark that a
 * later automatic task of the same kind could inherit; the givers that sustain
 * their priority (JobGiver_Work with PriorityWork) are asked once more for the
 * same target, before needs, until they have nothing left to do there. A task
 * that ends as soon as it starts is not asked again. */
export function advanceWorkOrder660(world:World,pawn:Pawn):void {
 const mark=pawn.workOrder660;if(!mark||isForcedWorkOrder660(pawn)||pawn.moveCooldown>0)return;
 delete pawn.workOrder660;
 if(!SUSTAINED_WORK_660.has(mark.giver)||world.tick-mark.startedAt>=SUSTAINED_TICKS_660||world.tick-mark.taskAt<=1||pawn.draft||pawn.need||pawn.orderedQueue378?.length||orderedQueueBusy378(world,pawn))return;
 const command:WorkOrderCommand660={type:'order-work-660',pawnId:pawn.id,giver:mark.giver,target:mark.target},result=plan(world,command);
 if(!('reason' in result)&&!('reason' in result.found))begin(world,pawn,result.found,command,mark.startedAt);
}
export type WorkOrderQueued660=Extract<OrderedCommand378,{type:'order-work-660'}>;
