import {STERILIZE_SCHEMA_556} from '../../sim/animal-sterilize-556.ts';
import type {ImportContext} from './convert.ts';
import {readMedicalBillFacts458} from './import-medical-bills-458.ts';
import {readPlacedExcisionDoses460} from './import-operative-removals-460.ts';
import {referencedThingId,type RwsThing} from './rws-save.ts';
import {at,items,num,text,type XmlNode} from './xml.ts';
import {nativeAnimalAnatomy256} from '../../sim/native-animal-anatomy-256.ts';
import {animalPartId256} from '../../sim/animal-anatomy-v256.ts';
import {medicalModel} from '../../sim/body-model.ts';
import {createAnimalMedicalRecord256} from '../../sim/animal-clinical-age-v256.ts';
import {animalRestingSpot} from '../../sim/animal-rest.ts';
import {anestheticCivilBornAt271} from '../../sim/anesthetic.ts';
import {MEDICINES,type MedicineItem} from '../../sim/medicine-rules.ts';
import {animalCarcinomas466,animalSurgeryRequestReason466,animalSurgeryWork466,type AnimalSurgeryOperation466} from '../../sim/animal-surgery-466.ts';
import {validVeterinaryCareTransport} from '../../sim/domestic-save.ts';
import {readPlacedMedicalApproach482} from './import-medical-placed-482.ts';
import {readMedicalCollection488} from './import-medical-collection-488.ts';
import {veterinaryServiceContact488} from '../../sim/care-access.ts';
import {applyImportedMovement} from './import-movement.ts';
import {animalSurgeryDoses466,animalSurgeryPatientReady466} from '../../sim/animal-surgery-466.ts';
import type {WildAnimal} from '../../sim/wildlife-state.ts';
import type {AnimalCareTask} from '../../sim/domestic-state.ts';

const veterinaryRecipes=new Set(['Anesthetize','Euthanize','RemoveBodyPart','ExciseCarcinoma','Sterilize']);
const targetId=(ctx:ImportContext,job:XmlNode)=>ctx.thingIds.get(referencedThingId(text(job,'targetA'))??'');

export function isVeterinaryDoBill466(ctx:ImportContext,job:XmlNode):boolean {
 if(ctx.w.schemaVersion<466)return false;
 const ref=referencedThingId(text(job,'targetA'));
 if(!ref)return false;
 const id=ctx.thingIds.get(ref);
 if(id===undefined||!ctx.w.wildlife?.animals.some(a=>a.id===id))return false;
 const source=ctx.map.things.find(t=>t.id===ref);
 return items(source?.node,'billStack/bills').some(row=>veterinaryRecipes.has(text(row,'recipe')??''));
}

function readOperation(ctx:ImportContext,source:RwsThing,animal:WildAnimal){
 const record=animal.health??createAnimalMedicalRecord256(ctx.w,animal),model=medicalModel(record),body=nativeAnimalAnatomy256(animal.species).body;
 const read=readMedicalBillFacts458(source,node=>{
  const index=num(node,'index');
  if(text(node,'body')!==body||index===undefined||!Number.isSafeInteger(index)||index<0)return;
  try{const id=animalPartId256(body,index);return model.byId[id]?id:undefined;}catch{return;}
 });
 if(!read.ok)return {reason:read.reason};
 const facts=read.candidate;
 if(facts.policyReason)return {reason:facts.policyReason};
 if(facts.recipe==='Sterilize'){
  // No ingredient: the empty source filter is the Core one.
  const root=model.parts.find(part=>part.parent===null);
  if(ctx.w.schemaVersion<STERILIZE_SCHEMA_556||facts.part!==null||!root)return {reason:'Stérilisation sans cible du corps entier.'};
  return {record,facts,operation:{part:root.id,sterilize556:true as const}};
 }
 const excise=facts.recipe==='ExciseCarcinoma',whole=facts.recipe==='Anesthetize'||facts.recipe==='Euthanize';
 const allowed=facts.allowedMedicine;
 if(!allowed||allowed.length!==(excise?2:3)||excise&&allowed.includes('herbal-medicine'))return {reason:'Filtre vétérinaire source sans équivalent dans la prescription native.'};
 let operation:AnimalSurgeryOperation466;
 if(whole){
  const root=model.parts.find(part=>part.parent===null);
  if(facts.part!==null||!root)return {reason:'L’opération du corps entier possède une cible inattendue.'};
  operation={part:root.id,common458:facts.recipe==='Anesthetize'?'anesthetize':'euthanize'};
 }else if(!facts.part)return {reason:'La partie du corps de l’animal manque.'};
 else if(excise){
  const condition=animalCarcinomas466(record).find(c=>c.part===facts.part);
  if(!condition)return {reason:'Le carcinome de cette partie n’est pas repris.'};
  operation={part:facts.part,exciseCarcinoma460:{conditionId:condition.id}};
 }else operation={part:facts.part,removePart459:true};
 return {record,facts,operation};
}

function readWorkingTask(ctx:ImportContext,doctor:RwsThing,job:XmlNode,animal:WildAnimal,operation:AnimalSurgeryOperation466,consumed:readonly {item:MedicineItem;quantity:number}[]):AnimalCareTask|string {
 const {w}=ctx,driver=at(doctor.node,'jobs/curDriver'),cls=driver?.attrs?.Class,work=animalSurgeryWork466(operation);
 if(!work||!driver||num(driver,'curToilIndex')!==14||cls&&!['JobDriver_DoBill','Verse.AI.JobDriver_DoBill'].includes(cls)
   ||text(driver,'ended')==='True'||text(driver,'wantBeginNextToil')==='True'||at(driver,'nextToilIndex')&&num(driver,'nextToilIndex')!==-1)
  return 'Étape de préparation ou transition vétérinaire dépourvue d’un pilote natif confirmé.';
 const p=w.pawns.find(p=>p.id===ctx.thingIds.get(doctor.id)),bed=animalRestingSpot(w,animal);
 if(!p||!bed||!animal.health?.anesthetic||p.draft||p.interruptedCargo||p.path.length||p.moveCooldown>0||(p.motion?.end??0)>w.tick
   ||text(job,'playerForced')==='True'||Math.abs(p.x-animal.x)+Math.abs(p.z-animal.z)!==1)
  return 'Couchage, contact, anesthésie ou vétérinaire d’origine non représentable.';
 const started=num(driver,'billStartTick'),raw=num(driver,'workLeft'),left=raw===undefined?undefined:Math.fround(raw),spent=num(driver,'ticksSpentDoingRecipeWork');
 if(started===undefined||!Number.isSafeInteger(started)||started<0||started>ctx.save.ticksGame||Math.floor(started/10)!==anestheticCivilBornAt271(animal.health)
   ||left===undefined||left<=0||left>=work||spent===undefined||!Number.isSafeInteger(spent)||spent<10)
  return 'Début, temps passé ou travail restant de l’opération illisible.';
 const canUse=(item:MedicineItem)=>animal.domestic?.care==='best'||animal.domestic?.care==='industrial'&&MEDICINES[item].potency<=1||animal.domestic?.care==='herbal'&&item==='herbal-medicine';
 const medicine=consumed[0]?.item;
 if(consumed.length!==1||consumed[0]?.quantity!==1||!medicine||!canUse(medicine)||operation.exciseCarcinoma460&&medicine==='herbal-medicine')
  return 'La dose effectivement administrée n’est pas prouvée.';
 const placed=items(job,'placedThings'),ingredients=operation.exciseCarcinoma460?readPlacedExcisionDoses460(ctx,placed,canUse):undefined;
 if(items(job,'targetQueueB').length||(operation.exciseCarcinoma460?!ingredients:placed.some(n=>(num(n,'count')??0)>0)))
  return 'La réserve d’ingrédients source n’est pas entièrement au chevet.';
 return {animalId:animal.id,spot:{x:p.x,z:p.z},phase:'treat',progress:Math.fround(work-left),duration:work,workCore425:Math.floor(spent/10)*10,consumedMedicine:medicine,operation466:operation,...ingredients?{ingredients}:{}};
}

/** Use the real imported animal, bed and ingredients after LayDown adoption. */
export function importVeterinaryBills466(ctx:ImportContext):void {
 if(ctx.w.schemaVersion<466||!ctx.w.wildlife?.animals.length)return;
 const {w,notes}=ctx;
 const sources=ctx.map.things.flatMap(source=>{
  if(source.cls!=='Pawn'||source.def==='Human')return [];
  const rows=items(source.node,'billStack/bills').filter(row=>veterinaryRecipes.has(text(row,'recipe')??''));
  return rows.length?[{source,rows}]:[];
 });
 if(!sources.length)return;
 const patients=new Map(w.wildlife!.animals.map(a=>[a.id,a])),workers=new Map<number,{source:RwsThing;job:XmlNode}>();
 for(const source of ctx.map.things){
  if(source.cls!=='Pawn'||source.def!=='Human')continue;
  const job=at(source.node,'jobs/curJob');
  if(!job||text(job,'def')!=='DoBill')continue;
  const id=targetId(ctx,job);
  if(id!==undefined&&patients.has(id))workers.set(id,{source,job});
 }
 for(const {source,rows} of sources){
  const id=ctx.thingIds.get(source.id),patient=id===undefined?undefined:patients.get(id),worker=id===undefined?undefined:workers.get(id);
  for(const _ of rows)notes.countBefore('production');
  if(worker)notes.countBefore('active-jobs');
  const report=(ok:boolean,reason:string)=>{
   for(const row of rows)notes.def('production',`${text(row,'recipe')} (${source.id})`,ok?'adapted':'dropped',ok?'opération vétérinaire':undefined,reason,1,'model');
   if(ok)notes.countAfter('production');
   if(worker){if(ok)notes.countAfter('active-jobs');notes.def('active-jobs','DoBill vétérinaire',ok?'adapted':'dropped',ok?'opération vétérinaire':undefined,reason,1,'model');}
  };
  if(!patient){report(false,'Animal source sans propriétaire clinique repris.');continue;}
  const read=readOperation(ctx,source,patient);
  if('reason'in read){report(false,read.reason??'Prescription vétérinaire illisible.');continue;}
  const {record,facts,operation}=read;
  const refusal=animalSurgeryRequestReason466(w,patient,operation,!!worker);
  if(refusal||patient.surgery466){report(false,refusal??'Une prescription existe déjà.');continue;}
  if(operation.sterilize556&&worker){report(false,'Stérilisation déjà engagée par un médecin : travail en cours non repris.');continue;}
  if(!worker){
   if(facts.consumedMedicine.length||patient.health?.anesthetic){report(false,'Dose consommée ou anesthésie sans pilote source identifiable.');continue;}
   patient.health??=record;patient.surgery466={...operation,requestedAt:w.tick};
   report(true,'Recette et partie anatomique conservées. La date de demande originale est omise par Core.');continue;
  }
  if(text(worker.job,'bill')!==facts.id){report(false,'La facture vétérinaire du pilote diffère de la prescription.');continue;}
  const toil=num(worker.source.node,'jobs/curDriver/curToilIndex');
  if(toil===4||toil===7){
   const doctor=w.pawns.find(p=>p.id===ctx.thingIds.get(worker.source.id));
   if(!doctor||doctor.animalCare||facts.consumedMedicine.length||patient.health?.anesthetic||!animalRestingSpot(w,patient)){
    report(false,'Collecte vétérinaire dépourvue du médecin libre, du couchage d’origine ou de la prescription avant administration.');continue;
   }
   const prepared=readMedicalCollection488(ctx,doctor,worker.source.node,worker.job,patient.id,animalSurgeryDoses466(operation),
    item=>!!facts.allowedMedicine?.includes(item)&&(patient.domestic?.care==='best'||patient.domestic?.care==='industrial'&&MEDICINES[item].potency<=1||patient.domestic?.care==='herbal'&&item==='herbal-medicine'),
    spot=>veterinaryServiceContact488(w,patient,spot),operation.common458==='anesthetize');
   if(!prepared.ok){report(false,prepared.reason);continue;}
   const prior={...doctor},oldHealth=patient.health;
   patient.health??=record;patient.surgery466={...operation,requestedAt:w.tick};
   const common={animalId:patient.id,progress:0,workCore425:0,operation466:operation,collection488:prepared.collection,ingredients:prepared.ingredients};
   doctor.animalCare=prepared.spot?{...common,phase:'approach',spot:prepared.spot}:{...common,phase:'pickup'};
   delete doctor.interruptedCargo;doctor.planCooldown=0;applyImportedMovement(doctor,prepared.movement);
   if(!animalSurgeryPatientReady466(w,patient,doctor)||!validVeterinaryCareTransport(w,w.schemaVersion)){
    delete patient.surgery466;if(oldHealth===undefined)delete patient.health;else patient.health=oldHealth;
    for(const key of Object.keys(doctor))if(!Object.hasOwn(prior,key))delete (doctor as unknown as Record<string,unknown>)[key];Object.assign(doctor,prior);
    report(false,'La collecte vétérinaire ne possède pas ses propriétaires, ses doses et son contact local.');continue;
   }
   report(true,'Collecte vétérinaire reprise avec file, quantités et cargaison réelles, avant le choix des dépôts. '+prepared.movement.detail);continue;
  }
  if(toil===12){
   const doctor=w.pawns.find(p=>p.id===ctx.thingIds.get(worker.source.id)),bed=animalRestingSpot(w,patient);
   if(!doctor||doctor.animalCare||facts.consumedMedicine.length||patient.health?.anesthetic||!bed){report(false,'Retour vétérinaire sans médecin libre, couchage réel ou prescription encore non administrée.');continue;}
   const prepared=readPlacedMedicalApproach482(ctx,doctor,worker.source.node,worker.job,patient.id,animalSurgeryDoses466(operation),item=>!!facts.allowedMedicine?.includes(item)&&(patient.domestic?.care==='best'||patient.domestic?.care==='industrial'&&MEDICINES[item].potency<=1||patient.domestic?.care==='herbal'&&item==='herbal-medicine'),spot=>Math.abs(spot.x-patient.x)+Math.abs(spot.z-patient.z)===1,operation.common458==='anesthetize');
   if(!prepared.ok){report(false,prepared.reason);continue;}
   const prior={...doctor},oldHealth=patient.health;
   patient.health??=record;patient.surgery466={...operation,requestedAt:w.tick};
   doctor.animalCare={animalId:patient.id,spot:prepared.spot,phase:'approach',progress:0,workCore425:0,operation466:operation,ingredients:prepared.ingredients};
   doctor.planCooldown=0;applyImportedMovement(doctor,prepared.movement);
   if(!animalSurgeryPatientReady466(w,patient,doctor)||!validVeterinaryCareTransport(w,w.schemaVersion)){
    delete patient.surgery466;if(oldHealth===undefined)delete patient.health;else patient.health=oldHealth;
    for(const key of Object.keys(doctor))if(!Object.hasOwn(prior,key))delete (doctor as unknown as Record<string,unknown>)[key];Object.assign(doctor,prior);
    report(false,'Le retour vétérinaire déposé ne passe pas les mandats natifs de clinique, de propriétaires et de réservations.');continue;
   }
   report(true,prepared.detail+' La date de demande originale, omise par Core, utilise la frontière locale d’admission.');continue;
  }
  const task=readWorkingTask(ctx,worker.source,worker.job,patient,operation,facts.consumedMedicine);
  const doctor=w.pawns.find(p=>p.id===ctx.thingIds.get(worker.source.id));
  if(typeof task==='string'||!doctor||doctor.animalCare){report(false,typeof task==='string'?task:'Vétérinaire source inconnu ou déjà assigné.');continue;}
  const prior=doctor.state;
  patient.surgery466={...operation,requestedAt:anestheticCivilBornAt271(record)!};doctor.animalCare=task;doctor.state='working';
  if(!validVeterinaryCareTransport(w,w.schemaVersion)){
   delete patient.surgery466;delete doctor.animalCare;doctor.state=prior;report(false,'Les propriétaires, les réservations ou le travail source ne passent pas le contrat vétérinaire.');continue;
  }
  report(true,'Travail au chevet repris avec sa progression, sa dose consommée et les piles préparées.');
 }
}
