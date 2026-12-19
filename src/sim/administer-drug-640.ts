/** Schema 640: a doctor makes another person take a drug, as Core 1.6 does
 * with the generated medical bills `Administer_<drug>` (RecipeDefGenerator.
 * DrugAdministerDefs, worker Recipe_AdministerIngestible).
 *
 * Core facts kept here:
 * - one bill per drug ThingDef (beer, smokeleaf joint, psychite tea, yayo,
 *   flake, go-juice, wake-up, luciferium, penoxycyline, ambrosia), one unit as
 *   ingredient, workAmount = ingestible.baseIngestTicks, no workSpeedStat (speed
 *   1), no workSkill (no experience), surgerySuccessChanceFactor 99999 and
 *   ApplyOnPawn without CheckSurgeryFail (never fails), no anesthesia;
 * - the bill giver must be lying in a bed (Pawn.CurrentlyUsableForBills,
 *   InBed) and the doer must not be the patient; the work is the Doctor's;
 * - ApplyOnPawn: Thing.Ingested on the patient, the nutrition taken added to
 *   the food need, then ForcedMeToTakeDrugs (opinion -30, 60 days, stack 10,
 *   one per doer) about the doer when the patient is a teetotaler and the drug
 *   is not medical, else ForcedMeToTakeLuciferium (opinion -30, 120 days) when
 *   the patient is a body purist and the drug is luciferium; each makes its
 *   mood memory (thoughtToMake, -20, 6 days, one stack, renewed);
 * - IsViolationOnPawn only warns in the health tab: ReportViolation is never
 *   called by this worker, so no goodwill changes.
 *
 * Adaptation: the bill is a direct order given from the person's menu (the
 * Health tab bill queue of Core does not exist here). The order is refused
 * unless the person already lies in a bed: Core's patient would walk to bed by
 * itself, here a prisoner or a colonist must be asleep, resting or downed in a
 * bed. The unit stays in the doctor's hands during the work instead of being
 * put on a cell beside the bed. The task is an equipment order
 * ('administer640'): below 640 it does not exist. */
import {isColonist} from './affiliation.ts';
import {isAggressiveCrisis} from './aggressive-crisis.ts';
import {allowedAreaReason} from './allowed-area-state.ts';
import {AMBROSIA_INGEST_TICKS_383} from './ambrosia-clinical-382.ts';
import {ambrosiaPile383,ingestAmbrosia383} from './ambrosia-ingestion-383.ts';
import {beerPile265,ingestBeer265} from './alcohol-ingestion-265.ts';
import {lyingPatient,patientClaimed} from './care-access.ts';
import {backgroundWorkRefusal} from './colonist-backgrounds.ts';
import {CORE_DRUGS_395,isCoreDrug395} from './core-drugs-395.ts';
import {coreDrugPile395,finishCoreDrug395} from './drug-intake-395.ts';
import {gainGrudge} from './grudges.ts';
import {medicalWorkRefusal} from './health-rules.ts';
import {commitHumanIngestion299,localIngestionCore299} from './human-ingestion-clock299.ts';
import {ITEM_DEFINITIONS,nutritionOf} from './items.ts';
import {actors352,journalLetter352} from './letter-producers-352.ts';
import {reservedSource} from './materials.ts';
import {gainMoodPoolMemory350} from './mood-pool-memories-350.ts';
import {orderedTargetClaimed378} from './order-types.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {adjacent,blockedCells,reachableCells,routeToJob,type Reachability} from './pathfinding.ts';
import {PENOXYCYLINE_FACTS_337} from './penoxycyline-337.ts';
import {ingestPenoxycyline337,penoxycylinePile337} from './penoxycyline-intake-337.ts';
import {copyPileCondition} from './pile-condition.ts';
import {assignPileOwner} from './pile-index.ts';
import {appendPileEntries,pileById,splicePileEntries} from './pile-identity-directory.ts';
import {clearQueuedOrders} from './player-orders.ts';
import {carrierOf,rescueClaim} from './rescue-state.ts';
import {prisonerSecure351} from './strip-351.ts';
import {planCommandDrops,releaseWork} from './work-release.ts';
import {workPriority} from './work-types.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,CommandResult,MaterialPile,Pawn,World} from './types.ts';

export const ADMINISTER_SCHEMA_640=640;
export const isAdminister640=(version:unknown):boolean=>Number(version)>=ADMINISTER_SCHEMA_640;
export type AdministerCommand640={type:'order-administer640';pawnId:number;patientId:number;itemId:number};

/** The drug ThingDefs of Core and Elsewhere: drugCategory and
 * baseIngestTicks / 10 (one local tick is ten Core ticks). Beer and every
 * drug without its own value keep IngestibleProperties' 500. */
export type AdministeredDrug640='beer'|'ambrosia'|'penoxycyline'|keyof typeof CORE_DRUGS_395;
export const ADMINISTERED_DRUGS_640:Readonly<Record<AdministeredDrug640,{category:'social'|'hard'|'medical';workTicks:number}>>=Object.freeze({
  beer:{category:'social',workTicks:50},
  'smokeleaf-joint':{category:CORE_DRUGS_395['smokeleaf-joint'].category,workTicks:CORE_DRUGS_395['smokeleaf-joint'].ingestTicks},
  'psychite-tea':{category:CORE_DRUGS_395['psychite-tea'].category,workTicks:CORE_DRUGS_395['psychite-tea'].ingestTicks},
  yayo:{category:CORE_DRUGS_395.yayo.category,workTicks:CORE_DRUGS_395.yayo.ingestTicks},
  flake:{category:CORE_DRUGS_395.flake.category,workTicks:CORE_DRUGS_395.flake.ingestTicks},
  'go-juice':{category:CORE_DRUGS_395['go-juice'].category,workTicks:CORE_DRUGS_395['go-juice'].ingestTicks},
  'wake-up':{category:CORE_DRUGS_395['wake-up'].category,workTicks:CORE_DRUGS_395['wake-up'].ingestTicks},
  luciferium:{category:CORE_DRUGS_395.luciferium.category,workTicks:CORE_DRUGS_395.luciferium.ingestTicks},
  penoxycyline:{category:'medical',workTicks:PENOXYCYLINE_FACTS_337.ingestTicks},
  ambrosia:{category:'social',workTicks:AMBROSIA_INGEST_TICKS_383},
});
export const ADMINISTERED_DRUG_ITEMS_640=Object.keys(ADMINISTERED_DRUGS_640) as AdministeredDrug640[];

/** The unit of a real drug pile this bill can use. */
export function administeredDrug640(pile:MaterialPile|undefined):AdministeredDrug640|undefined {
  if(!pile||pile.quantity<1)return;
  if(beerPile265(pile)||ambrosiaPile383(pile)||penoxycylinePile337(pile)||coreDrugPile395(pile))return pile.item as AdministeredDrug640;
}
export const drugLabel640=(item:AdministeredDrug640):string=>ITEM_DEFINITIONS[item].label;
/** ThingDef.IsNonMedicalDrug. */
export const nonMedicalDrug640=(item:AdministeredDrug640):boolean=>ADMINISTERED_DRUGS_640[item].category!=='medical';

/** Which memory Recipe_AdministerIngestible.ApplyOnPawn gives the patient, if
 * any (PawnUtility.IsTeetotaler: DrugDesire below zero; IsProsthophobe:
 * BodyPurist). */
export function forcedDrugMemory640(patient:Pawn,item:AdministeredDrug640):'forced-me-drugs'|'forced-me-luciferium'|undefined {
  if(patient.traits?.includes('teetotaler')&&nonMedicalDrug640(item))return 'forced-me-drugs';
  if(patient.traits?.includes('body-purist')&&item==='luciferium')return 'forced-me-luciferium';
}
/** Recipe_AdministerIngestible.GetLabelWhenUsedOn, as a menu warning. */
export function administerWarning640(patient:Pawn,item:AdministeredDrug640):string|undefined {
  const memory=forcedDrugMemory640(patient,item);
  if(memory==='forced-me-drugs')return `${patient.name} est abstinent : forcé à prendre une drogue, son humeur et son opinion du médecin baisseront.`;
  if(memory==='forced-me-luciferium')return `${patient.name} est puriste du corps : forcé à prendre du luciférium, son humeur et son opinion du médecin baisseront.`;
}

const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
const near=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z||adjacent(a,b);
function report(world:World,message:string):void {world.events.push({tick:world.tick,type:'job',message});if(world.events.length>80)world.events.shift();}

/** The bill giver: a colonist or a held prisoner, alive, lying in a bed
 * (CurrentlyUsableForBills), not the doer, not reserved by another service. */
export function administerTargetRefusal640(world:World,actor:Pawn,target:Pawn|undefined):string|undefined {
  if(!target||target===actor||target.state==='dead'||target.health?.death)return 'Choisissez une autre personne vivante.';
  if(target.cryptosleepHeldAt271!==undefined||target.shipCryptosleepHeldAt277!==undefined||carrierOf(world,target.id))return 'Cette personne n’est pas disponible.';
  if(!prisonerSecure351(target)&&!(isColonist(target)&&!target.prisoner))return 'Seuls un colon ou un prisonnier détenu peuvent recevoir une drogue.';
  if(isAggressiveCrisis(target.mental))return 'Cette personne est en crise violente.';
  if(!lyingPatient(target))return 'Cette personne doit être allongée dans un lit.';
  if(patientClaimed(world,target.id,actor)||rescueClaim(world,target.id,actor.id)
    ||world.pawns.some(p=>p!==actor&&(p.equipmentTask?.action==='administer640'||p.equipmentTask?.action==='dress')&&p.equipmentTask.targetId===target.id))return 'Cette personne est déjà prise en charge.';
}

export function administerReason640(world:World,actor:Pawn,target:Pawn|undefined,pile:MaterialPile|undefined,accepted=false):string|undefined {
  if(!isAdminister640(world.schemaVersion))return 'Faire prendre une drogue n’est pas disponible dans cette partie.';
  if(!isColonist(actor)||actor.prisoner)return 'Seul un colon libre peut administrer une drogue.';
  const doctor=backgroundWorkRefusal(actor,'doctor')??medicalWorkRefusal(actor);if(doctor)return doctor;
  if(workPriority(actor,'doctor')===0)return 'Médecin est désactivé.';
  if(carrierOf(world,actor.id)||actor.mental?.crisis||actor.equipmentDropPending||!accepted&&actor.interruptedCargo)return 'Ce colon n’est pas disponible.';
  if(actor.collapsePending||world.restRules==='legacy'&&actor.rest===0)return 'Ce colon doit récupérer de son épuisement.';
  const item=administeredDrug640(pile);if(!item)return 'Drogue introuvable.';
  const phase=accepted?actor.equipmentTask?.phase:undefined;
  if(phase==='carry'||phase==='administer'){if(!(pile!.owner.type==='pawn'&&pile!.owner.pawnId===actor.id)||pile!.quantity!==1)return 'Cette drogue n’est plus disponible.';}
  else{
    if(pile!.owner.type!=='ground')return 'Cette drogue n’est plus disponible.';
    if(pile!.forbidden)return 'Cette drogue est interdite.';
    if(orderedTargetClaimed378(world,'pile',pile!.id,actor.id)||reservedSource(world,pile!.id,actor.id)>=pile!.quantity)return 'Cette drogue est réservée.';
  }
  const refusal=administerTargetRefusal640(world,actor,target);if(refusal)return refusal;
  if(!accepted&&target)return allowedAreaReason(world,actor,target);
}

export function administerPath640(world:World,target:Pawn,pile:MaterialPile,reach:Reachability):Cell[]|null {
  if(pile.owner.type!=='ground'||!routeToJob(world,target,reach,true))return null;
  return routeToJob(world,pile.owner,reach,true);
}

/** The nearest usable pile of each drug for this doctor (bill ingredient search). */
export function administerSources640(world:World,actor:Pawn,reach:Reachability):Map<AdministeredDrug640,MaterialPile> {
  const best=new Map<AdministeredDrug640,{pile:MaterialPile;distance:number}>();
  for(const pile of world.piles){
    if(pile.owner.type!=='ground'||pile.forbidden)continue;
    const item=administeredDrug640(pile);if(!item)continue;
    const distance=Math.abs(pile.owner.x-actor.x)+Math.abs(pile.owner.z-actor.z),known=best.get(item);
    if(known&&known.distance<=distance)continue;
    if(reservedSource(world,pile.id,actor.id)>=pile.quantity||orderedTargetClaimed378(world,'pile',pile.id,actor.id)||!routeToJob(world,pile.owner,reach,true))continue;
    best.set(item,{pile,distance});
  }
  return new Map([...best].map(([item,{pile}])=>[item,pile]));
}

export function applyAdminister640(world:World,command:AdministerCommand640):CommandResult {
  const actor=world.pawns.find(p=>p.id===command.pawnId),target=world.pawns.find(p=>p.id===command.patientId);
  if(!actor||!target)return fail('Colon ou personne introuvable.');
  const pile=pileById(world,command.itemId),reason=administerReason640(world,actor,target,pile);if(reason)return fail(reason);
  const path=administerPath640(world,target,pile!,reachableCells(world,actor,blockedCells(world),new Set()));
  if(!path)return fail('La drogue ou la personne est inaccessible.');
  const drops=planCommandDrops(world,command);
  if(!drops||!releaseWork(world,actor,drops))return fail('Pas de place pour déposer la cargaison.');
  clearQueuedOrders(world,actor);delete actor.priorityWork;
  actor.equipmentTask={itemId:pile!.id,action:'administer640',targetId:target.id,phase:'pickup',progress:0,duration:ADMINISTERED_DRUGS_640[administeredDrug640(pile)!].workTicks};
  actor.orders.active='equipment';actor.path=path;actor.state='moving';actor.planCooldown=0;
  return {ok:true};
}

/** Take one unit into the hands; the rest of the stack stays on the ground. */
function takeUnit(world:World,actor:Pawn,pile:MaterialPile):MaterialPile|undefined {
  if(pile.quantity===1){assignPileOwner(pile,{type:'pawn',pawnId:actor.id});return pile;}
  if(world.piles.length>=32768||!Number.isSafeInteger(world.nextId+1))return;
  markPileContentWrite379(pile).quantity--;
  const unit:MaterialPile={id:world.nextId++,kind:pile.kind,item:pile.item,quantity:1,owner:{type:'pawn',pawnId:actor.id},...copyPileCondition(pile)};
  appendPileEntries(world.piles,unit);return unit;
}

export function processAdminister640(world:World,actor:Pawn,context:NeedContext):void {
  const task=actor.equipmentTask!,pile=pileById(world,task.itemId),target=world.pawns.find(p=>p.id===task.targetId);
  if(administerReason640(world,actor,target,pile,true)){releaseWork(world,actor);return;}
  if(task.phase==='pickup'){
    const cell=pile!.owner as Cell;
    if(!near(actor,cell)){actor.state='moving';context.move(cell,false);return;}
    const unit=takeUnit(world,actor,pile!);if(!unit){releaseWork(world,actor);return;}
    task.itemId=unit.id;task.phase='carry';actor.path=[];actor.state='moving';return;
  }
  if(task.phase==='carry'){
    if(!near(actor,target!)){actor.state='moving';context.move(target!,false);return;}
    if(actor.moveCooldown>0)return;
    task.phase='administer';actor.path=[];actor.state='working';return;
  }
  if(!near(actor,target!)){releaseWork(world,actor);return;}
  actor.path=[];actor.state='working';
  if(++task.progress<task.duration!)return;
  const item=administeredDrug640(pile)!;
  commitAdminister640(world,actor,target!,pile!,item,context);
  releaseWork(world,actor);
}

/** Recipe_AdministerIngestible.ApplyOnPawn on the actual held unit. */
export function commitAdminister640(world:World,doctor:Pawn,patient:Pawn,unit:MaterialPile,item:AdministeredDrug640,context:Pick<NeedContext,'event'>):void {
  const index=world.piles.indexOf(unit);if(index<0)return;
  const ingestedAt=localIngestionCore299(world,patient);
  splicePileEntries(world.piles,index,1);
  patient.hunger=Math.min(100,patient.hunger+nutritionOf(unit));
  commitHumanIngestion299(patient,ingestedAt);
  if(isCoreDrug395(item))finishCoreDrug395(world,patient,item);
  else if(item==='beer')ingestBeer265(world,patient);
  else if(item==='penoxycyline')ingestPenoxycyline337(world,patient);
  else if(ingestAmbrosia383(world,patient)){context.event(`${patient.name} est devenu dépendant à l’ambroisie.`);journalLetter352(world,'negative','Dépendance à l’ambroisie',actors352([patient.id]));}
  context.event(`${doctor.name} a fait prendre ${drugLabel640(item).toLowerCase()} à ${patient.name}.`);
  if(patient.state==='dead'||patient.health?.death)return;
  const memory=forcedDrugMemory640(patient,item);if(!memory)return;
  // TryGainMemory of the social memory, then its thoughtToMake.
  gainGrudge(world,patient,doctor.id,memory);
  gainMoodPoolMemory350(patient,memory==='forced-me-drugs'?'forced-drugs-mood':'forced-luciferium-mood',world.tick);
}

/** The menu of a person lying in a bed: one entry per drug available. */
export function administerOptions640(world:World,actor:Pawn,cell:Cell,queue:boolean):{command:AdministerCommand640;label:string;reason?:string;warning?:string}[] {
  // A drafted colonist does no bill (Core offers work givers to undrafted pawns only).
  if(!isAdminister640(world.schemaVersion)||!isColonist(actor)||actor.prisoner||actor.draft)return [];
  const rows:{command:AdministerCommand640;label:string;reason?:string;warning?:string}[]=[];
  let sources:Map<AdministeredDrug640,MaterialPile>|undefined,reach:Reachability|undefined;
  for(const target of world.pawns){
    // A person lying in a bed, or downed on the ground (refused, with its reason).
    if(target===actor||target.x!==cell.x||target.z!==cell.z||!lyingPatient(target)&&target.state!=='downed')continue;
    if(target.state==='dead'||!prisonerSecure351(target)&&!(isColonist(target)&&!target.prisoner))continue;
    reach??=reachableCells(world,actor,blockedCells(world),new Set());
    sources??=administerSources640(world,actor,reach);
    for(const item of ADMINISTERED_DRUG_ITEMS_640){
      const pile=sources.get(item);if(!pile)continue;
      const reason=queue?'Ce geste est un ordre direct, sans mise en file.':administerReason640(world,actor,target,pile)??(administerPath640(world,target,pile,reach)?undefined:'Aucun trajet praticable.');
      const warning=administerWarning640(target,item);
      rows.push({command:{type:'order-administer640',pawnId:actor.id,patientId:target.id,itemId:pile.id},label:`Faire prendre ${drugLabel640(item).toLowerCase()} à ${target.name}`,...reason?{reason}:{},...warning?{warning}:{}});
    }
  }
  return rows;
}
