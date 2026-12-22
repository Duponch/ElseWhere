import {incrementRecord652} from './pawn-records-652.ts';
import {BOND_CHANCES_606,tryDevelopBondRelation606} from './animal-bonds.ts';
import {isAnimalFurnitureKind440} from './animal-bed-kinds-440.ts';
import {animalRestingSpot} from './animal-rest.ts';
import {animalSurgeryDoses466,animalSurgeryPatientReady466,animalSurgeryOperation466,processAnimalSurgery466} from './animal-surgery-466.ts';
import {veterinaryInteractionCells488,veterinaryServiceContact488} from './care-access.ts';
import {collectionMedicine488,medicalCollectionReason488,processMedicalCollection488} from './medical-collection-488.ts';
import {canAdministerAnesthetic,administerAnesthetic} from './anesthetic.ts';
import {medicalSurgerySpeed,surgerySuccessChance,surgeryBaseXp} from './surgery-rules.ts';
import {resolveSurgeryOutcome} from './surgery-outcomes.ts';
import {recoverAnimalManhunter} from './animal-manhunter.ts';
import {captureCleanliness} from './filth-room.ts';
import {surgeryOutdoors} from './surgery-room.ts';
import {useInspiration360} from './inspirations-360.ts';
import {planImplantIngredients,validImplantTaskRelations,gatherImplantIngredient,implantIngredientsReady,consumeImplantAnestheticDose273,consumeImplantIngredients} from './surgery-ingredients.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {pileById,appendPileEntries,splicePileEntries} from './pile-identity-directory.ts';
import {assignPileOwner} from './pile-index.ts';
import {releaseAnimalThermalRefuge288} from './animal-thermal-refuge-288.ts';
import {materialAllowedForPlayer256} from './material-permission-256.ts';
import {animalConditionCareTargets256,animalConditionTreatmentBatch256,animalConditionMedicineCount256,type ActualAnimalTreatment256} from './animal-condition-care-256.ts';
import {tendAnimalAgeCondition256} from './animal-age-condition-runtime-256.ts';
import { allowedAreaServicesAllowed } from './allowed-area-services.ts';
import { allowedAreaAllows } from './allowed-area-state.ts';
import { workPriority } from './work-types.ts';
import { isColonist } from './affiliation.ts';
import { animalClaimed,animalCarrier } from './animal-rest-state.ts';
import { medicalTendQuality,medicalTendSpeed } from './care-rules.ts';
import { medicalModel,modelHasPart } from './body-model.ts';
import { infectionTargets,tendInfection,captureInfectionTendRoom } from './infection-state.ts';
import { infectionRoomFactor } from './infection-room.ts';
import { freshMissing,injuryBleed,tendInjury,tendMissingPart } from './injury-state.ts';
import { HP_UNIT,injuryPartRules } from './injury-rules.ts';
import {isAnimalImmuneDisease420} from './immune-diseases-types.ts';
import {immuneDiseaseTargets,tendImmuneDisease} from './immune-diseases-state.ts';
import {isLungRotKind632,lungRotTargets632,tendLungRot632} from './lung-rot-state-632.ts';
import { healthRandom } from './health.ts';
import { medicalWorkRefusal } from './health-rules.ts';
import { ITEM_DEFINITIONS } from './items.ts';
import { reservedSource } from './materials.ts';
import { medicineClaims } from './medicine-logistics.ts';
import {atMedicine657,healerMedicine657,medicinePlace657,medicinePotency657,packAnimalMedicine657} from './carried-medicine-657.ts';
import { veterinaryCareSpeciesAllowed } from './veterinary-rules.ts';
import { animalSpecies } from './animal-species.ts';
import { MEDICAL_CARE,MEDICINES,isMedicine,tendQuality,tendXp,type MedicalCare,type MedicineItem } from './medicine-rules.ts';
import { copyPileCondition } from './pile-condition.ts';
import { adjacent,routeCost,routeToCell,routeToJob,workNeighbours,type Reachability } from './pathfinding.ts';
import { reservedServiceCells } from './service-reservations.ts';
import { canStandAt } from './furniture-travel.ts';
import { learnSkill } from './skills.ts';
import { interruptWork } from './interrupted-cargo.ts';
import { releaseWork } from './work-release.ts';
import { advanceAnimalHealth,reconcileAnimalHealth } from './wildlife-health.ts';
import type { WildAnimal } from './wildlife-state.ts';
import type { AnimalCareTask,ActiveAnimalCareTask } from './domestic-state.ts';
import type { NeedContext } from './needs.ts';
import type { Cell,CommandResult,Pawn,World } from './types.ts';

export interface AnimalCareProposal {task:AnimalCareTask;path:Cell[];target:WildAnimal}
export type AnimalCareContext=NeedContext&{candidates:()=>Reachability|null;blocked:()=>Uint8Array};

/** The ordinary patient must belong to the colony and stay physically down.
 * The anatomy comes from the animal record, never a surrogate human Pawn. */
export function animalScariaCureReady425(w:World,a:WildAnimal,doctor?:Pawn):boolean {
 return w.schemaVersion>=425&&a.health?.scaria261?.cureRequested425===true&&!!a.domestic&&(a.domestic.care==='industrial'||a.domestic.care==='best')&&a.state==='downed'&&!a.health.death&&!!animalRestingSpot(w,a)&&(!doctor||doctor.skills.medicine.level>=8);
}
function patientReady(w:World,a:WildAnimal,doctor?:Pawn):boolean {
  const cure=a.state==='downed'&&a.health?.scaria261?.cureRequested425===true&&animalScariaCureReady425(w,a,doctor);
  const operation=!!a.surgery466&&animalSurgeryPatientReady466(w,a,doctor);
  return (!doctor||allowedAreaAllows(w,doctor,a))&&(!a.manhunter||cure)&&veterinaryCareSpeciesAllowed(a.species,w.schemaVersion,a)&&!!a.domestic&&(a.domestic.care!=='none'||operation&&a.surgery466!.sterilize556===true)&&
    (a.state==='downed'||a.state==='sleeping')&&(!a.motion||a.motion.end<=w.tick)&&
    (w.schemaVersion<212||!a.burning&&!a.flee&&!a.threat&&!a.retaliation&&!a.strike&&!a.stun&&!(a.health?.foodPoisoning?.vomit||a.health?.cryptosleepSickness?.vomit||a.health?.toxicBuildup?.vomit||a.health?.toxicBuildup?.vomitRequestedAt!==undefined))&&
    !!a.health&&!a.health.death&&(operation||cure||animalCareTargets(a).length>0)&&
    !animalCarrier(w,a.id)&&!animalClaimed(w,a.id,doctor?.id);
}
export const animalPatientReady660=patientReady;
function doctorReady(p:Pawn):boolean {
  return isColonist(p)&&!p.prisoner&&!p.visitor&&!p.draft&&!p.burning&&!p.mental?.crisis&&
    !p.interruptedCargo&&workPriority(p,'doctor')>0&&!medicalWorkRefusal(p);
}
export function animalCareTargets(a:WildAnimal):ActualAnimalTreatment256[] {
  const h=a.health;if(a.manhunter||!h||h.death||h.body!==a.species||!a.domestic||a.domestic.care==='none')return [];
  const model=medicalModel(h),rules=injuryPartRules(model),list:ActualAnimalTreatment256[]=[];
  for(const i of h.injuries)if(i.tended===undefined&&i.scar?.pain===undefined&&modelHasPart(model,i.part))
    list.push({injuryId:i.id,priority:injuryBleed(h,i)*1.5,severity:i.severity});
  for(const m of h.missing)if(modelHasPart(model,m.part)&&freshMissing(h,m))
    list.push({part:m.part,priority:model.byId[m.part].hp*.12*rules[m.part].bleed*1.5,severity:HP_UNIT});
  for(const i of infectionTargets(h))list.push({infectionId:i.infectionId,priority:i.priority,severity:i.severity});
  if(h.immuneDiseases)list.push(...immuneDiseaseTargets(h));
  if(h.lungRot632)list.push(...lungRotTargets632(h));
  list.push(...animalConditionCareTargets256(h));
  return list.sort((x,y)=>y.priority-x.priority||y.severity-x.severity);
}
export function animalCareWanted(w:World,doctor:Pawn):boolean {
  return doctorReady(doctor)&&!!w.wildlife?.animals.some(a=>patientReady(w,a,doctor));
}
function medicineAllowed(care:MedicalCare,item:MedicineItem):boolean {
  return care==='best'||care==='industrial'&&MEDICINES[item].potency<=1||care==='herbal'&&MEDICINES[item].potency<=.6;
}
/** A reservation changes only the proposed task. Source stock stays physical. */
function reserveMedicine(w:World,doctor:Pawn,a:WildAnimal,task:AnimalCareTask,reach:Reachability,bedside:Cell[]):Cell[]|undefined {
  const needed=animalConditionMedicineCount256(a.health!,animalCareTargets(a));if(!needed)return;
  const allowed=(item:MedicineItem)=>medicineAllowed(a.domestic!.care,item),own=healerMedicine657(w,doctor,allowed);
  const take=(pile:World['piles'][number])=>{task.medicine={item:pile.item as MedicineItem,sourcePileId:pile.id,carryPileId:null,quantity:Math.min(needed,pile.quantity-reservedSource(w,pile.id),25)};task.phase='pickup';};
  const path=reserveGroundMedicine(w,doctor,a,task,reach);
  if(own&&(!path||medicinePotency657(own)>=MEDICINES[task.medicine!.item].potency)){take(own);return bedside;}
  if(path)return path;
  const pack=packAnimalMedicine657(w,doctor,allowed,reach);if(pack)take(pack.pile);
  return pack?.path;
}
function reserveGroundMedicine(w:World,doctor:Pawn,a:WildAnimal,task:AnimalCareTask,reach:Reachability):Cell[]|undefined {
  const needed=animalConditionMedicineCount256(a.health!,animalCareTargets(a));if(!needed)return;
  const care=a.domestic!.care;
  const sources=w.piles.filter(p=>materialAllowedForPlayer256(p)&&p.owner.type==='ground'&&allowedAreaAllows(w,doctor,p.owner)&&isMedicine(p.item)&&medicineAllowed(care,p.item)
    &&p.quantity>reservedSource(w,p.id)&&medicineClaims(w,p.id)<10);
  sources.sort((x,y)=>MEDICINES[y.item as MedicineItem].potency-MEDICINES[x.item as MedicineItem].potency||
    (x.owner.type==='ground'?(x.owner.x-a.x)**2+(x.owner.z-a.z)**2:Infinity)-
    (y.owner.type==='ground'?(y.owner.x-a.x)**2+(y.owner.z-a.z)**2:Infinity)||x.id-y.id);
  for(const pile of sources){
    if(pile.owner.type!=='ground'||!isMedicine(pile.item))continue;
    const path=routeToJob(w,pile.owner,reach,true);if(!path)continue;
    task.medicine={item:pile.item,sourcePileId:pile.id,carryPileId:null,quantity:Math.min(needed,pile.quantity-reservedSource(w,pile.id),25)};
    task.phase='pickup';return path;
  }
}
export function animalCareProposal(w:World,doctor:Pawn,reach:Reachability,only?:number):AnimalCareProposal|undefined {
  if(!animalCareWanted(w,doctor))return;
  const reserved=reservedServiceCells(w,doctor.id);
  let best:{target:WildAnimal;spot:Cell;path:Cell[];cost:number}|undefined;
  for(const target of w.wildlife!.animals)if((only===undefined||target.id===only)&&patientReady(w,target,doctor))
    for(const spot of workNeighbours(target))if(canStandAt(w,spot)&&!reserved.has(spot.z*w.width+spot.x)){
      const path=routeToCell(w,spot,reach);if(!path)continue;
      const cost=routeCost(w,path,reach);
      if(!best||cost<best.cost||cost===best.cost&&target.id<best.target.id)best={target,spot,path,cost};
    }
  if(!best)return;
  const task:AnimalCareTask={animalId:best.target.id,spot:best.spot,phase:'approach',progress:0};
  if(best.target.surgery466&&animalSurgeryPatientReady466(w,best.target,doctor)){
    if(best.target.surgery466.sterilize556){task.operation466=animalSurgeryOperation466(best.target.surgery466);task.workCore425=0;return {task,path:best.path,target:best.target};}
    const planned=planImplantIngredients(w,doctor,best.target,task.spot,reach);if(!planned)return;
    task.operation466=animalSurgeryOperation466(best.target.surgery466);task.workCore425=0;task.ingredients=planned.ingredients;task.phase='pickup';return {task,path:planned.path,target:best.target};
  }
  if(best.target.health?.scaria261?.cureRequested425===true&&animalScariaCureReady425(w,best.target,doctor)){
    const planned=planImplantIngredients(w,doctor,best.target,task.spot,reach);if(!planned)return;
    task.cureScaria425=true;task.workCore425=0;task.ingredients=planned.ingredients;task.phase='pickup';return {task,path:planned.path,target:best.target};
  }
  return {task,path:reserveMedicine(w,doctor,best.target,task,reach,best.path)??best.path,target:best.target};
}
export function startAnimalCare(doctor:Pawn,proposal:AnimalCareProposal):void {
  doctor.animalCare=proposal.task;doctor.path=proposal.path;doctor.state='moving';doctor.planCooldown=0;
}
export function animalCareInProgress(w:World,a:WildAnimal):boolean {
  if(a.manhunter&&!animalScariaCureReady425(w,a)||!veterinaryCareSpeciesAllowed(a.species,w.schemaVersion,a)||!a.domestic||a.state!=='downed'&&a.state!=='sleeping'||a.burning||a.flee||a.threat||a.retaliation)return false;
  if(w.schemaVersion>=212&&(a.strike||a.stun||(a.health?.foodPoisoning?.vomit||a.health?.cryptosleepSickness?.vomit||a.health?.toxicBuildup?.vomit||a.health?.toxicBuildup?.vomitRequestedAt!==undefined)||a.health?.death||a.domestic.care==='none'&&!a.surgery466?.sterilize556||a.motion&&a.motion.end>w.tick))return false;
  return w.pawns.some(p=>p.animalCare?.animalId===a.id&&p.animalCare.phase==='treat'&&doctorReady(p)&&
    p.moveCooldown===0&&(!p.motion||p.motion.end<=w.tick)&&!p.path.length&&
    p.x===p.animalCare.spot.x&&p.z===p.animalCare.spot.z
    &&(adjacent(p,a)||!!p.animalCare.operation466&&veterinaryServiceContact488(w,a,p.animalCare.spot)));
}
function taskValid(w:World,doctor:Pawn,a:WildAnimal,task:AnimalCareTask):boolean {
  if(!doctorReady(doctor)||!patientReady(w,a,doctor)||!canStandAt(w,task.spot)
    ||!adjacent(task.spot,a)&&!(task.operation466&&veterinaryServiceContact488(w,a,task.spot)))return false;
  if(task.operation466)return animalSurgeryPatientReady466(w,a,doctor)&&validImplantTaskRelations(w,doctor,a,task);
  if(task.cureScaria425)return animalScariaCureReady425(w,a,doctor)&&validImplantTaskRelations(w,doctor,a,task);
  const m=task.medicine;if(!m)return task.phase!=='pickup';
  if(!medicineAllowed(a.domestic!.care,m.item))return false;
  const pile=w.piles.find(p=>p.id===(task.phase==='pickup'?m.sourcePileId:m.carryPileId));
  return !!pile&&materialAllowedForPlayer256(pile)&&pile.item===m.item&&(task.phase==='pickup'?!!medicinePlace657(w,doctor,pile,task.spot)&&reservedSource(w,pile.id)<=pile.quantity&&medicineClaims(w,pile.id)<=10:
    pile.owner.type==='pawn'&&pile.owner.pawnId===doctor.id&&pile.quantity===m.quantity);
}
function releaseCare(w:World,doctor:Pawn):void {if(!releaseWork(w,doctor))interruptWork(w,doctor);}

function processVeterinaryCollection488(w:World,doctor:Pawn,animal:WildAnimal,task:ActiveAnimalCareTask,context:NeedContext):boolean {
  const state=task.collection488,placed=task.ingredients,operation=task.operation466;
  if(!state||!placed||!operation||!doctorReady(doctor)||!patientReady(w,animal,doctor)||!animalSurgeryPatientReady466(w,animal,doctor))return false;
  const canUse=collectionMedicine488(animal,!!operation.exciseCarcinoma460);
  if(medicalCollectionReason488(w,doctor,state,placed,animalSurgeryDoses466(operation),canUse,operation.common458==='anesthetize'))return false;
  const interaction=()=>veterinaryInteractionCells488(w,animal)?.[0];
  const result=processMedicalCollection488(w,doctor,state,placed,canUse,context,{
    enterSource:()=>{
      const {spot:_spot,...unlocated}=doctor.animalCare!;
      doctor.animalCare={...unlocated,phase:'pickup',collection488:state,ingredients:placed,operation466:operation};
    },
    enterPatient:()=>{
      const spot=interaction();
      if(!spot||!allowedAreaAllows(w,doctor,spot)||reservedServiceCells(w,doctor.id).has(spot.z*w.width+spot.x))return;
      doctor.animalCare={...doctor.animalCare!,spot,phase:'approach',collection488:state,ingredients:placed};
      return spot;
    },
    patientSpot:()=>doctor.animalCare?.spot,
    currentInteractionCell:interaction,
  });
  if(result.status==='complete')delete doctor.animalCare!.collection488;
  return result.status!=='refused';
}
function pickup(w:World,doctor:Pawn,task:AnimalCareTask,ctx:NeedContext):void {
  const m=task.medicine!,pile=pileById(w,m.sourcePileId),place=pile&&medicinePlace657(w,doctor,pile,task.spot);
  if(!pile||!place||!materialAllowedForPlayer256(pile)||reservedSource(w,pile.id)>pile.quantity){interruptWork(w,doctor);return;}
  if(!atMedicine657(doctor,place)){ctx.move(place.at,place.exact);return;}
  if(pile.quantity===m.quantity){assignPileOwner(pile,{type:'pawn',pawnId:doctor.id});m.carryPileId=pile.id;}
  else {
    if(w.piles.length>=32768||!Number.isSafeInteger(w.nextId+1)){interruptWork(w,doctor);return;}
    markPileContentWrite379(pile).quantity-=m.quantity;m.carryPileId=w.nextId++;
    appendPileEntries(w.piles,{id:m.carryPileId,kind:'medicine',item:m.item,quantity:m.quantity,owner:{type:'pawn',pawnId:doctor.id},...copyPileCondition(pile)});
  }
  task.phase='approach';doctor.path=[];doctor.state='moving';
}
function consumeMedicine(w:World,task:AnimalCareTask):void {
  const m=task.medicine;if(!m)return;
  const pile=pileById(w,m.carryPileId)!;
  markPileContentWrite379(pile).quantity--;markPileContentWrite379(m).quantity--;
  if(!pile.quantity){splicePileEntries(w.piles,w.piles.indexOf(pile),1);delete task.medicine;}
}
export function processAnimalCare(w:World,doctor:Pawn,ctx:AnimalCareContext,light:()=>number,doctorGlow:()=>number=light,patientGlow:(cell:Cell)=>number=()=>1):void {
  if(!allowedAreaServicesAllowed(w,doctor)){releaseCare(w,doctor);return;}
  const task=doctor.animalCare;if(!task)return;
  const patient=w.wildlife?.animals.find(a=>a.id===task.animalId);
  if(patient?.health&&patient.health.tick<w.tick&&!patient.health.death)advanceAnimalHealth(w,patient);
  if(task.collection488){
    if(!patient||!processVeterinaryCollection488(w,doctor,patient,task,ctx))releaseCare(w,doctor);
    return;
  }
  if(!patient||!task.spot||!taskValid(w,doctor,patient,task)){releaseCare(w,doctor);return;}
  if(task.operation466){processAnimalSurgery466(w,doctor,patient,task,ctx,doctorGlow,patientGlow,()=>releaseCare(w,doctor));return;}
  if(task.cureScaria425){processAnimalScariaCure425(w,doctor,patient,task,ctx,doctorGlow,patientGlow);return;}
  if(task.phase==='pickup'){pickup(w,doctor,task,ctx);return;}
  if(doctor.x!==task.spot.x||doctor.z!==task.spot.z){ctx.move(task.spot,true);return;}
  task.duration??=Math.max(1,Math.floor(600/medicalTendSpeed(doctor,light())));
  releaseAnimalThermalRefuge288(w,patient);task.phase='treat';doctor.state='working';doctor.path=[];task.progress+=10;
  if(task.progress<task.duration)return;
  const batch=animalConditionTreatmentBatch256(patient.health!,animalCareTargets(patient),!!task.medicine);
  if(!batch.length){releaseCare(w,doctor);return;}
  const item=task.medicine?.item;
  // Core Toils_Tend: 175 XP base for an animal patient from schema 317.
  learnSkill(doctor.skills.medicine,tendXp(item,w.schemaVersion>=317),doctor);
  const quality=medicalTendQuality(doctor),record=patient.health!;
  let roomFactor:number|undefined;
  for(const target of batch){
    if('animalConditionId'in target){
      const rule=item?MEDICINES[item]:{potency:.3,maxQuality:.7},f=Math.fround;
      const base=f(Math.max(0,Math.min(f(rule.maxQuality),f(f(quality)*f(rule.potency)))));
      const random={value:()=>healthRandom(w),integer:(a:number,b:number)=>a+Math.floor(healthRandom(w)*(b-a)),float:(a:number,b:number)=>b<=a?a:f(f(f(healthRandom(w))*f(b-a))+a)};
      tendAnimalAgeCondition256(record,target.animalConditionId,base,rule.maxQuality,random);
    }else if(target.injuryId!==undefined){
      tendInjury(record,target.injuryId,tendQuality(quality,healthRandom(w),false,item));
      if(record.injuries.some(i=>i.id===target.injuryId&&i.infection)){
        roomFactor??=infectionRoomFactor(w,patient);captureInfectionTendRoom(record,target.injuryId,roomFactor);
      }
    }else if(target.infectionId!==undefined)tendInfection(record,target.infectionId,tendQuality(quality,healthRandom(w),false,item));
    else if(target.disease&&isLungRotKind632(target.disease))tendLungRot632(record,target.disease,tendQuality(quality,healthRandom(w),false,item));
    else if(isAnimalImmuneDisease420(target.disease)||target.disease==='scaria-infection')tendImmuneDisease(record,target.disease,tendQuality(quality,healthRandom(w),false,item));
    else if(target.part!==undefined)tendMissingPart(record,target.part);
  }
  // TendUtility.DoTend: a humanlike tending an animal may bond (0.004),
  // after the tends and before the medicine is used up.
  const bonds:string[]=[];tryDevelopBondRelation606(w,doctor,patient,BOND_CHANCES_606.tend,message=>bonds.push(message));
  consumeMedicine(w,task);reconcileAnimalHealth(w,patient);incrementRecord652(w,doctor,'TimesTendedOther');
  ctx.event(`${doctor.name} a soigné ${patient.species==='hare'?'le lièvre':animalSpecies(patient.species).label} ${patient.id} ${item?`avec ${ITEM_DEFINITIONS[item].label}`:'sans médicament'}.`);
  for(const message of bonds)ctx.event(message);
  task.progress=0;delete task.duration;
  if(!animalCareTargets(patient).length||item&&!task.medicine){releaseCare(w,doctor);return;}
  task.phase='approach';doctor.state='moving';
}
export function applyAnimalCarePolicy(w:World,command:{animalId:number;care:MedicalCare}):CommandResult {
  const animal=w.wildlife?.animals.find(a=>a.id===command.animalId);
  if(!animal||!veterinaryCareSpeciesAllowed(animal.species,w.schemaVersion,animal)||!animal.domestic||!Object.hasOwn(MEDICAL_CARE,command.care))
    return {ok:false,code:'invalid-command',reason:w.schemaVersion>=212?'Animal possédé admissible ou politique médicale introuvable.':'Lièvre possédé ou politique médicale introuvable.'};
  if(animal.domestic.care===command.care)return {ok:true};
  animal.domestic.care=command.care;
  for(const doctor of w.pawns)if(doctor.animalCare?.animalId===animal.id)interruptWork(w,doctor);
  return {ok:true};
}

/** The existing veterinary service owns reservations, cargo and interruption. */
function processAnimalScariaCure425(w:World,doctor:Pawn,a:WildAnimal,task:AnimalCareTask,ctx:NeedContext,light:()=>number,patientGlow:(cell:Cell)=>number):void {
 if(task.ingredients?.some(i=>i.stage!=='placed')){if(!gatherImplantIngredient(w,doctor,task,ctx))releaseCare(w,doctor);return;}
 if(doctor.moveCooldown>0)return;
 if(doctor.x!==task.spot.x||doctor.z!==task.spot.z){ctx.move(task.spot,true);return;}
 if(!task.consumedMedicine){
  const item=implantIngredientsReady(w,doctor,a,task);if(!item||!canAdministerAnesthetic(a.health!,true)){releaseCare(w,doctor);return;}
  if(!administerAnesthetic(a.health!,()=>healthRandom(w),true)){releaseCare(w,doctor);return;}
  consumeImplantAnestheticDose273(w,task);task.consumedMedicine=item;task.phase='treat';task.duration=4500;
  reconcileAnimalHealth(w,a);
 }
 task.progress+=10*medicalSurgerySpeed(doctor,light());task.workCore425!+=10;doctor.state='working';doctor.path=[];
 if(task.progress<4500)return;
 learnSkill(doctor.skills.medicine,surgeryBaseXp(task.workCore425!),doctor);incrementRecord652(w,doctor,'OperationsPerformed');
 const bed=animalRestingSpot(w,a)!;const capture=captureCleanliness(w);
 const chance=surgerySuccessChance({doctor,medicine:task.consumedMedicine!,recipeFactor:1,...(w.schemaVersion>=440?{bedSurgeryFactor:isAnimalFurnitureKind440(bed.kind)?1:.7,bedQuality:bed.quality}:{}),patientGlow:patientGlow(bed),roomCleanliness:capture.cleanliness(bed),outdoors:surgeryOutdoors(w,bed,capture),inspired:useInspiration360(w,doctor,'surgery')});
 consumeImplantIngredients(w,task);
 const root=medicalModel(a.health!).parts.find(p=>p.parent===null)!.id;
 const result=resolveSurgeryOutcome(a.health!,root,chance,()=>healthRandom(w),{animal425:true,wholeBody:true,nativeScratch382:true});a.health=result.record;
 if(result.kind==='success'){delete a.health.scaria261;if(a.manhunter?.permanent261)recoverAnimalManhunter(w,a);}
 else if(a.health.scaria261)delete a.health.scaria261.cureRequested425;
 reconcileAnimalHealth(w,a);ctx.event(result.kind==='success'?`Scaria gu\u00e9rie pour l'animal ${a.id}.`:`L'op\u00e9ration de l'animal ${a.id} a \u00e9chou\u00e9 (${result.kind}).`);releaseCare(w,doctor);
}
export function applyAnimalScariaCure425(w:World,c:{animalId:number;enabled:boolean}):CommandResult {
 const a=w.wildlife?.animals.find(a=>a.id===c.animalId);
 if(w.schemaVersion<425||!a?.domestic||!a.health?.scaria261||a.state==='dead'||a.health.death)return {ok:false,code:'invalid-command',reason:'Animal atteint de scaria introuvable.'};
 if(c.enabled&&a.state!=='downed')return {ok:false,code:'invalid-command',reason:'Le patient doit \u00eatre \u00e0 terre.'};
 if(c.enabled===!!a.health.scaria261.cureRequested425)return {ok:true};
 if(c.enabled)a.health.scaria261.cureRequested425=true;else delete a.health.scaria261.cureRequested425;
 for(const doctor of w.pawns)if(doctor.animalCare?.animalId===a.id)releaseCare(w,doctor);
 return {ok:true};
}
