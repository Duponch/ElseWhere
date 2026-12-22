import {recordTale659} from './tales-659.ts';
import {incrementRecord652} from './pawn-records-652.ts';
import {STERILIZE_SCHEMA_556,STERILIZE_WORK_556,STERILIZE_MEDICINE_SKILL_556} from './animal-sterilize-556.ts';
import {medicalModel,modelHasPart} from './body-model.ts';
import {partMissing,remainingPartHealth,addResolvedInjury,reconcileMedicalDeath} from './injury-state.ts';
import {generalRemovalOptions459,generalRemovalOption459,prepareGeneralRemoval459} from './general-removal-459.ts';
import {validExciseCarcinomaChoice460,type ExciseCarcinomaChoice460,type CarcinomaFatalReceipt460} from './excise-carcinoma-460.ts';
import {canAdministerAnesthetic,administerAnesthetic} from './anesthetic.ts';
import {medicalCivilTick271} from './suspended-human-clock-271.ts';
import {createAnimalMedicalRecord256} from './animal-clinical-age-v256.ts';
import {animalRestingSpot} from './animal-rest.ts';
import {animalCarrier} from './animal-rest-state.ts';
import {isAnimalFurnitureKind440} from './animal-bed-kinds-440.ts';
import {reconcileAnimalHealth} from './wildlife-health.ts';
import {surgeryBaseXp,medicalSurgerySpeed,surgerySuccessChance} from './surgery-rules.ts';
import {validImplantTaskRelations,gatherImplantIngredient,implantIngredientsReady,consumeImplantAnestheticDose273,consumeImplantIngredients,exciseCarcinomaPotency460} from './surgery-ingredients.ts';
import {resolveSurgeryOutcome} from './surgery-outcomes.ts';
import {checkedSurgeryRandom} from './surgery-damage.ts';
import {captureCleanliness} from './filth-room.ts';
import {surgeryOutdoors} from './surgery-room.ts';
import {useInspiration360} from './inspirations-360.ts';
import {learnSkill} from './skills.ts';
import {healthRandom} from './health.ts';
import {animalExecutionPart256} from './animal-execution-v256.ts';
import {planAnimalDeathExplosion256,requireAnimalDeathCapacity256} from './animal-death-explosion-v256.ts';
import {animalBodySize} from './animal-life.ts';
import {roundYield} from './cooking-statistics.ts';
import {addFilth} from './filth.ts';
import {releaseWork} from './work-release.ts';
import {interruptWork} from './interrupted-cargo.ts';
import type {BodyPartId} from './body-definition.ts';
import type {MedicalRecord,MedicalRandom} from './injury-types.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {AnimalCareTask} from './domestic-state.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,CommandResult,Pawn,World} from './types.ts';

/** Core AnimalBase recipes, using the clinical model of the real animal. */
export interface AnimalSurgeryOperation466 {part:BodyPartId;common458?:'anesthetize'|'euthanize';removePart459?:true;exciseCarcinoma460?:ExciseCarcinomaChoice460;sterilize556?:true}
export interface AnimalSurgeryRequest466 extends AnimalSurgeryOperation466 {requestedAt:number}
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype&&Reflect.ownKeys(value).every(key=>typeof key==='string'&&Object.getOwnPropertyDescriptor(value,key)?.enumerable===true&&Object.hasOwn(Object.getOwnPropertyDescriptor(value,key)!,'value'));
const integer=(value:unknown,min=0,max=Number.MAX_SAFE_INTEGER):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=min&&value<=max;
export function validAnimalSurgeryOperation466(value:unknown,version:number):value is AnimalSurgeryOperation466 {
 if(version<466||!object(value)||typeof value.part!=='string'||!Object.hasOwn(value,'part')||Reflect.ownKeys(value).some(key=>!['part','common458','removePart459','exciseCarcinoma460','sterilize556'].includes(String(key))))return false;
 return Number(Object.hasOwn(value,'common458'))+Number(Object.hasOwn(value,'removePart459'))+Number(Object.hasOwn(value,'exciseCarcinoma460'))+Number(Object.hasOwn(value,'sterilize556'))===1
  &&(!Object.hasOwn(value,'sterilize556')||value.sterilize556===true&&version>=STERILIZE_SCHEMA_556)
  &&(!Object.hasOwn(value,'common458')||value.common458==='anesthetize'||value.common458==='euthanize')
  &&(!Object.hasOwn(value,'removePart459')||value.removePart459===true)
  &&(!Object.hasOwn(value,'exciseCarcinoma460')||validExciseCarcinomaChoice460(value.exciseCarcinoma460,version));
}
export function validAnimalSurgeryRequest466(value:unknown,version:number,tick:number):value is AnimalSurgeryRequest466 {
 if(!object(value)||!Object.hasOwn(value,'requestedAt')||!integer(value.requestedAt,0,tick))return false;
 const {requestedAt,...operation}=value;return validAnimalSurgeryOperation466(operation,version);
}
export function validAnimalSurgeryOwner466(a:WildAnimal,version:number,tick:number):boolean {
 if(!Object.hasOwn(a,'surgery466'))return true;
 const request=a.surgery466;
 return validAnimalSurgeryRequest466(request,version,tick)&&!!a.domestic&&!!a.health&&a.state!=='dead'&&modelHasPart(medicalModel(a.health),request.part);
}
export const animalSurgeryWork466=(operation:AnimalSurgeryOperation466)=>operation.sterilize556?STERILIZE_WORK_556:operation.common458==='anesthetize'?0:operation.common458==='euthanize'?500:operation.exciseCarcinoma460?4500:2000;
export const animalSurgeryDoses466=(operation:AnimalSurgeryOperation466)=>operation.sterilize556?0:operation.exciseCarcinoma460?4:1;
export const sameAnimalSurgery466=(a:AnimalSurgeryOperation466,b:AnimalSurgeryOperation466)=>a.part===b.part&&a.common458===b.common458&&a.removePart459===b.removePart459&&a.exciseCarcinoma460?.conditionId===b.exciseCarcinoma460?.conditionId&&a.sterilize556===b.sterilize556;
export function animalSurgeryOperation466(request:AnimalSurgeryRequest466):AnimalSurgeryOperation466 {const {requestedAt,...operation}=request;return operation;}
export function animalCarcinomas466(record:MedicalRecord){
 const model=medicalModel(record),seen=new Set<BodyPartId>();
 return record.death?[]:(record.animalAgeConditions?.cases??[]).filter(c=>c.kind==='Carcinoma'&&c.part!==null&&modelHasPart(model,c.part)&&!model.byId[c.part].conceptual&&!partMissing(record,c.part)&&!seen.has(c.part)&&!!seen.add(c.part));
}
function carcinoma(record:MedicalRecord,operation:AnimalSurgeryOperation466){return animalCarcinomas466(record).find(c=>c.part===operation.part&&c.id===operation.exciseCarcinoma460?.conditionId);}
export function animalSurgeryRequestReason466(w:Pick<World,'tick'|'schemaVersion'>,a:WildAnimal,operation:unknown,allowAnesthetic=false):string|undefined {
 if(!validAnimalSurgeryOperation466(operation,w.schemaVersion))return 'Opération vétérinaire indisponible ou cible invalide.';
 // Medical care only filters medicine (WorkGiver_DoBill): it never blocks the ingredient-free Sterilize.
 if(!a.domestic||!operation.sterilize556&&(a.domestic.care==='none'||a.domestic.care==='dry')||a.state==='dead'||a.health?.death||a.manhunter||a.traderCarrier390||a.hive)return 'Le patient doit être un animal vivant de la colonie autorisé à recevoir un médicament.';
 if(a.health?.body!==undefined&&a.health.body!==a.species)return 'Le dossier anatomique ne correspond pas à cet animal.';
 if(a.health?.anesthetic&&!allowAnesthetic)return 'Attendre la disparition de l’anesthésie avant une nouvelle demande.';
 const record=a.health??createAnimalMedicalRecord256(w,a),model=medicalModel(record);
 if(!modelHasPart(model,operation.part)||model.byId[operation.part].conceptual||partMissing(record,operation.part))return 'La partie anatomique réelle est absente.';
 if(operation.common458)return model.byId[operation.part].parent===null?undefined:'Une opération du corps entier doit viser la racine anatomique réelle.';
 if(operation.sterilize556)return model.byId[operation.part].parent!==null?'Une opération du corps entier doit viser la racine anatomique réelle.':record.sterilized556?'L’animal est déjà stérile.':undefined;
 if(operation.exciseCarcinoma460){
  if(a.domestic.care!=='industrial'&&a.domestic.care!=='best')return 'L’exérèse exige des médicaments industriels ou supérieurs.';
  return carcinoma(record,operation)?undefined:'Le carcinome exact n’est plus présent sur cette partie.';
 }
 const option=generalRemovalOption459(record,operation.part,w.schemaVersion,false);return !option?'Cette partie ne permet pas le retrait proposé par le jeu de base.':option.unavailableReason;
}
export function animalSurgeryOptions466(w:World,a:WildAnimal):{label:string;operation:AnimalSurgeryOperation466;reason?:string}[] {
 if(w.schemaVersion<466||!a.domestic||a.state==='dead')return [];
 const record=a.health??createAnimalMedicalRecord256(w,a),model=medicalModel(record),root=model.parts.find(p=>p.parent===null)!.id;
 const entries:{label:string;operation:AnimalSurgeryOperation466}[]=[{label:'Anesthésier',operation:{part:root,common458:'anesthetize'}},{label:'Euthanasier par incision',operation:{part:root,common458:'euthanize'}},
  ...w.schemaVersion>=STERILIZE_SCHEMA_556?[{label:'Stériliser',operation:{part:root,sterilize556:true as const}}]:[],
  ...generalRemovalOptions459(record,w.schemaVersion).map(option=>({label:`${option.label} : ${model.byId[option.part].label}`,operation:{part:option.part,removePart459:true as const}})),
  ...animalCarcinomas466(record).map(c=>({label:`Retirer le carcinome : ${model.byId[c.part!].label}`,operation:{part:c.part!,exciseCarcinoma460:{conditionId:c.id}}}))];
 return entries.map(entry=>{const reason=animalSurgeryRequestReason466(w,a,entry.operation);return {...entry,...reason?{reason}:{}};});
}
export function animalSurgeryPatientReady466(w:World,a:WildAnimal,doctor?:Pawn):boolean {
 // An ingredient-free operation under way keeps its own anesthesia (phase treat, no dose).
 return !!a.surgery466&&!animalSurgeryRequestReason466(w,a,animalSurgeryOperation466(a.surgery466),!!doctor?.animalCare?.consumedMedicine||!!a.surgery466.sterilize556&&doctor?.animalCare?.animalId===a.id&&doctor.animalCare.phase==='treat')
  &&(a.state==='sleeping'||a.state==='downed')&&!!animalRestingSpot(w,a)&&!animalCarrier(w,a.id)&&(!doctor||!a.surgery466.exciseCarcinoma460||doctor.skills.medicine.level>=10)&&(!doctor||!a.surgery466.sterilize556||doctor.skills.medicine.level>=STERILIZE_MEDICINE_SKILL_556);
}
export function applyAnimalSurgery466(w:World,c:{animalId:number;operation?:AnimalSurgeryOperation466}):CommandResult {
 const a=w.wildlife?.animals.find(a=>a.id===c.animalId);if(!a||w.schemaVersion<466)return {ok:false,code:'invalid-command',reason:'Animal opérable introuvable.'};
 if(c.operation){const reason=animalSurgeryRequestReason466(w,a,c.operation);if(reason)return {ok:false,code:'invalid-command',reason};if(a.surgery466)return {ok:false,code:'occupied',reason:'Annulez l’opération précédente avant de modifier la prescription.'};}
 for(const doctor of w.pawns)if(doctor.animalCare?.animalId===a.id){if(!releaseWork(w,doctor))interruptWork(w,doctor);}
 if(c.operation){a.health??=createAnimalMedicalRecord256(w,a);a.surgery466={...structuredClone(c.operation),requestedAt:w.tick};a.nextDecision=w.tick;}
 else delete a.surgery466;
 for(const doctor of w.pawns)if(doctor.priorities.doctor>0)doctor.planCooldown=0;
 return {ok:true};
}
export function validAnimalCarcinomaFatal466(record:MedicalRecord,value:unknown,version:number):value is CarcinomaFatalReceipt460 {
 if(version<466||!object(value)||Reflect.ownKeys(value).length!==3||!['part','conditionId','atTick'].every(key=>Object.hasOwn(value,key))||!integer(value.conditionId,1)||value.atTick!==medicalCivilTick271(record))return false;
 const living={...record};delete living.death;reconcileMedicalDeath(living);
 return !living.death&&!!carcinoma(living,{part:value.part as BodyPartId,exciseCarcinoma460:{conditionId:value.conditionId}});
}
/** Reuses the failed success ticket, preserving the existing outcome stream. */
export function animalCarcinomaOutcome466(record:MedicalRecord,operation:AnimalSurgeryOperation466,chance:number,random:MedicalRandom){
 if(record.body===undefined||!carcinoma(record,operation)||!Number.isFinite(chance)||chance<0||chance>.98)throw Error('Invalid actual animal carcinoma outcome');
 const next=structuredClone(record);reconcileMedicalDeath(next);if(next.death)throw Error('Terminal animal cannot receive excision');
 const first=checkedSurgeryRandom(random);
 if(first<chance){const state=next.animalAgeConditions!;state.cases.splice(state.cases.findIndex(c=>c.id===operation.exciseCarcinoma460!.conditionId),1);return {kind:'success' as const,record:next};}
 if(checkedSurgeryRandom(random)<.25){const receipt={part:operation.part,conditionId:operation.exciseCarcinoma460!.conditionId,atTick:medicalCivilTick271(record)};next.death={tick:receipt.atTick,cause:'surgery-failure',carcinoma460:receipt};return {kind:'fatal' as const,record:next};}
 let replay=true;return resolveSurgeryOutcome(next,operation.part,chance,()=>{if(replay){replay=false;return first;}return checkedSurgeryRandom(random);},{animal425:true,nativeScratch382:true});
}
function euthanize(w:World,a:WildAnimal):void {
 const record=structuredClone(a.health!),random={rng:w.rng};
 const blood=Math.max(1,roundYield(Math.fround(Math.fround(animalBodySize(a))*8),()=>healthRandom(random)));
 const part=animalExecutionPart256(record,()=>healthRandom(random)),damage=Math.min(1000,Math.max(0,(Math.floor(remainingPartHealth(record,part)/1000)-1)*1000));
 if(damage>0)addResolvedInjury(record,part,'execution-cut',damage,()=>healthRandom(random));
 if(!record.death)record.death={tick:medicalCivilTick271(record),cause:'execution'};
 const death=planAnimalDeathExplosion256(w,a,record);death.commit();a.health=record;w.rng=random.rng;reconcileAnimalHealth(w,a);addFilth(w,a,'blood',blood);
}
/** Existing veterinary driver owns its real patient/spot/ingredient claims. */
export function processAnimalSurgery466(w:World,doctor:Pawn,a:WildAnimal,task:AnimalCareTask,context:NeedContext,doctorGlow:()=>number,patientGlow:(cell:Cell)=>number,release:()=>void):void {
 const operation=task.operation466!;
 if(task.ingredients?.some(i=>i.stage!=='placed')){if(!gatherImplantIngredient(w,doctor,task,context))release();return;}
 if(doctor.moveCooldown>0||(doctor.motion?.end??0)>w.tick||(a.motion?.end??0)>w.tick)return;
 if(doctor.x!==task.spot.x||doctor.z!==task.spot.z){context.move(task.spot,true);return;}
 if(operation.sterilize556?task.phase!=='treat':!task.consumedMedicine){
  requireAnimalDeathCapacity256(w,a);
  // Bill_Medical.Notify_BillWorkStarted anesthetizes; Sterilize places no medicine, so none is consumed.
  const medicine=operation.sterilize556?undefined:implantIngredientsReady(w,doctor,a,task);
  if((operation.sterilize556?!validImplantTaskRelations(w,doctor,a,task):!medicine)||!canAdministerAnesthetic(a.health!,true)){release();return;}
  if(!administerAnesthetic(a.health!,()=>healthRandom(w),true)){release();return;}
  if(medicine){consumeImplantAnestheticDose273(w,task);task.consumedMedicine=medicine;}
  task.phase='treat';task.duration=Math.max(1,animalSurgeryWork466(operation));reconcileAnimalHealth(w,a);
 }
 const work=animalSurgeryWork466(operation);task.progress+=10*medicalSurgerySpeed(doctor,doctorGlow());task.workCore425!+=10;doctor.state='working';doctor.path=[];
 if(task.progress<work)return;
 requireAnimalDeathCapacity256(w,a);
 learnSkill(doctor.skills.medicine,surgeryBaseXp(task.workCore425!),doctor);incrementRecord652(w,doctor,'OperationsPerformed');
 if(operation.common458){delete a.surgery466;if(operation.common458==='euthanize')euthanize(w,a);context.event(`${doctor.name} a ${operation.common458==='euthanize'?'euthanasié':'anesthésié'} l’animal ${a.id}.`);release();return;}
 if(operation.sterilize556){
  // surgeryIgnoreEnvironment: neither bed, light, cleanliness nor the outdoors; no consumed medicine reads potency 1.
  const chance=surgerySuccessChance({doctor,medicine:'medicine',medicinePotency:1,recipeFactor:1,ignoreEnvironment:true,patientGlow:1,roomCleanliness:0,outdoors:false,inspired:useInspiration360(w,doctor,'surgery')});
  const result=resolveSurgeryOutcome(a.health!,operation.part,chance,()=>healthRandom(w),{animal425:true,nativeScratch382:true,wholeBody:true});
  if(result.kind==='success'){result.record.sterilized556=true;recordTale659(w,'DidSurgery',[doctor,a]);}
  const death=planAnimalDeathExplosion256(w,a,result.record);death.commit();a.health=result.record;
  delete a.surgery466;reconcileAnimalHealth(w,a);context.event(result.kind==='success'?`${doctor.name} a stérilisé l’animal ${a.id}.`:`La stérilisation de l’animal ${a.id} a échoué (${result.kind}).`);release();return;
 }
 const bed=animalRestingSpot(w,a)!,capture=captureCleanliness(w),potency=operation.exciseCarcinoma460?exciseCarcinomaPotency460(task):undefined;
 if(operation.exciseCarcinoma460){if(potency===undefined)throw Error('Missing actual animal excision doses');consumeImplantIngredients(w,task);}
 const chance=surgerySuccessChance({doctor,medicine:task.consumedMedicine!,recipeFactor:operation.removePart459?1.2:1,...potency!==undefined?{medicinePotency:potency}:{},bedQuality:bed.quality,bedSurgeryFactor:isAnimalFurnitureKind440(bed.kind)?1:.7,patientGlow:patientGlow(bed),roomCleanliness:capture.cleanliness(bed),outdoors:surgeryOutdoors(w,bed,capture),inspired:useInspiration360(w,doctor,'surgery')});
 const result=operation.exciseCarcinoma460?animalCarcinomaOutcome466(a.health!,operation,chance,()=>healthRandom(w)):resolveSurgeryOutcome(a.health!,operation.part,chance,()=>healthRandom(w),{animal425:true,nativeScratch382:true});
 let record=result.record;
 if(result.kind==='success'&&operation.removePart459){const prepared=prepareGeneralRemoval459(record,operation.part,w.schemaVersion);if(!prepared||prepared.option.returns.length)throw Error('Animal surgical restitution is not physically represented');record=prepared.record;}
 const death=planAnimalDeathExplosion256(w,a,record);death.commit();a.health=record;
 delete a.surgery466;reconcileAnimalHealth(w,a);context.event(result.kind==='success'?`${doctor.name} a terminé l’opération de l’animal ${a.id}.`:`L’opération de l’animal ${a.id} a échoué (${result.kind}).`);release();
}
