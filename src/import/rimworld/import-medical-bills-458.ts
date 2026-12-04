import type {ImportContext} from './convert.ts';
import type {GapOrigin} from './gap-origin.ts';
import {at,items,num,text,type XmlNode} from './xml.ts';
import {referencedThingId,type RwsThing} from './rws-save.ts';
import {HUMAN_PART_MAP} from './map-pawns.ts';
import {isMedicine,medicineAllowed,type MedicineItem} from '../../sim/medicine-rules.ts';
import {readMedicalCollection488} from './import-medical-collection-488.ts';
import {applyImportedMovement} from './import-movement.ts';
import {bedServicePlace339} from '../../sim/care-access.ts';
import {surgeryRequestReason} from '../../sim/surgery-rules.ts';
import {validateSurgeries} from '../../sim/surgery-save.ts';
import {surgeryReason} from '../../sim/surgery.ts';
import {createMedicalRecord} from '../../sim/injury-state.ts';
import {anestheticCivilBornAt271} from '../../sim/anesthetic.ts';
import {medicalRemovalFront460,readPlacedExcisionDoses460} from './import-operative-removals-460.ts';
import {bindImportedMedicalApproach,bindImportedMedicalPlaced482} from './import-medical-preparation.ts';
import {bindImportedMedicalSource475} from './import-medical-source-475.ts';
import type {CommonSurgery458} from '../../sim/common-surgery-458.ts';
import type {BodyPartId} from '../../sim/body-definition.ts';
import type {Pawn} from '../../sim/types.ts';
import type {SurgeryRequest} from '../../sim/surgery-state.ts';
import {ITEM_MAP} from './map-items.ts';
import {isProstheticItem273,type ProstheticItem273} from '../../sim/prosthetic-content-273.ts';
import {mixedImplantItem493,mixedImplantFront493,bindImportedMixedSurgery493} from './import-mixed-surgery-493.ts';

type Refusal={ok:false;reason:string;origin:GapOrigin};
type Outcome={ok:true;detail:string}|Refusal;
const reject=(reason:string,origin:GapOrigin='source'):Refusal=>({ok:false,reason,origin});
const sourceMedicine:Readonly<Record<string,MedicineItem>>={MedicineHerbal:'herbal-medicine',MedicineIndustrial:'medicine',MedicineUltratech:'glitterworld-medicine'};
const operationOf=(recipe:string):CommonSurgery458|undefined=>recipe==='Anesthetize'?'anesthetize':recipe==='Euthanize'?'euthanize':undefined;
export interface ImportedMedicalBill458 {
 patient:Pawn;source:RwsThing;bill:XmlNode;id:string;recipe:string;part:BodyPartId|null;
 allowedMedicine:readonly MedicineItem[]|undefined;consumedMedicine:readonly {item:MedicineItem;quantity:number}[];
 allowedParts493?:readonly ProstheticItem273[];
 /** Readable restrictions that the current one-request native owner cannot
  * retain. Future recipe adapters can inspect the same original bill. */
 policyReason?:string;
}
/** Pure source reader shared by medical recipe adapters. A list is not
 * silently collapsed to one operation; every rejected original is reported. */
export function readMedicalBillFacts458(source:RwsThing,resolvePart:(part:XmlNode)=>BodyPartId|undefined):{ok:true;candidate:Omit<ImportedMedicalBill458,'patient'>}|Refusal {
 const rows=items(source.node,'billStack/bills');
 if(rows.length!==1)return reject(rows.length?'File de plusieurs factures médicales non représentée par la demande native unique.':'Aucune facture médicale source.','model');
 const bill=rows[0]!,cls=bill.attrs?.Class;
 if(cls!=='Bill_Medical'&&cls!=='RimWorld.Bill_Medical')return reject('Classe de facture médicale inconnue.');
 const recipe=text(bill,'recipe'),load=num(bill,'loadID');
 if(!recipe||load===undefined||!Number.isSafeInteger(load)||load<0)return reject('Recette ou identité de facture médicale introuvable.');
 let part:BodyPartId|null=null;
 const rawPart=at(bill,'part');
 if(rawPart&&rawPart.attrs?.IsNull!=='True'&&(rawPart.children.length||text(rawPart))){
  part=resolvePart(rawPart)??null;
  if(part===null)return reject('Partie médicale source non représentée par l’anatomie native.','model');
 }
 const keys=items(bill,'consumedMedicine/keys'),values=items(bill,'consumedMedicine/values'),consumedMedicine:{item:MedicineItem;quantity:number}[]=[];
 if(keys.length!==values.length)return reject('Compteur des médicaments consommés illisible.');
 const seen=new Set<string>();
 for(let i=0;i<keys.length;i++){
  const item=sourceMedicine[text(keys[i])??''],quantity=num(values[i]);
  if(!item||seen.has(item)||!Number.isSafeInteger(quantity)||quantity!<1)return reject('Médicament consommé ou quantité source non identifiable.');
  seen.add(item);consumedMedicine.push({item,quantity:quantity!});
 }
 const legacy=text(bill,'consumedInitialMedicineDef');
 if(legacy){const item=sourceMedicine[legacy];if(!item||consumedMedicine.length)return reject('Ancien compteur de dose contradictoire.');consumedMedicine.push({item,quantity:1});}
 const filter=at(bill,'ingredientFilter'),allowed=at(filter,'allowedDefs');let allowedMedicine:MedicineItem[]|undefined;const allowedParts493:ProstheticItem273[]=[];
 if(allowed){
  allowedMedicine=[];
  for(const n of items(allowed)){
   const def=text(n)??'',item=sourceMedicine[def];
   if(item){if(allowedMedicine.includes(item))return reject('Filtre médical contenant une définition répétée.','model');allowedMedicine.push(item);continue;}
   const mapped=ITEM_MAP[def],part=mapped&&'to'in mapped&&isProstheticItem273(mapped.to)?mapped.to:undefined;
   if(!part||part!==mixedImplantItem493(recipe)||allowedParts493.includes(part))return reject('Filtre médical contenant une définition non représentée ou répétée.','model');
   allowedParts493.push(part);
  }
 }
 let policyReason:string|undefined;
 if(text(bill,'suspended')==='True')policyReason='La facture médicale est suspendue et conserve cet état dans le rapport.';
 else if(text(bill,'iterationCompleted')==='True')policyReason='Facture médicale déjà terminée.';
 else if(text(bill,'pawnRestriction')||text(bill,'allowedSkillRange')&&text(bill,'allowedSkillRange')!=='0~20'||['slavesOnly','mechsOnly','nonMechsOnly'].some(k=>text(bill,k)==='True'))policyReason='Restriction d’exécutant de la facture médicale non représentée par la demande native.';
 else if((num(bill,'ingredientSearchRadius')??999)!==999)policyReason='Rayon de collecte médical source non représenté par la demande native.';
 else if(items(bill,'uniqueRequiredIngredients').length)policyReason='Ingrédients médicaux uniques non représentés par cette demande native.';
 else if(text(filter,'onlySpecialFilters')==='True'||items(filter,'disallowedSpecialFilters').length||text(filter,'allowedHitPointsPercents')&&text(filter,'allowedHitPointsPercents')!=='0~1'||text(filter,'allowedQualityLevels')&&text(filter,'allowedQualityLevels')!=='Awful~Legendary')policyReason='Filtre détaillé des médicaments non représenté par la demande native.';
 return {ok:true,candidate:{source,bill,id:`Bill_${load}`,recipe,part,allowedMedicine,consumedMedicine,...allowedParts493.length?{allowedParts493}:{},...policyReason?{policyReason}:{}}};
}
export function readMedicalBillCandidate458(ctx:ImportContext,source:RwsThing):{ok:true;candidate:ImportedMedicalBill458}|Refusal {
 const read=readMedicalBillFacts458(source,part=>{const index=num(part,'index');return text(part,'body')==='Human'&&index!==undefined?HUMAN_PART_MAP[index]:undefined;});
 if(!read.ok)return read;
 const patient=ctx.w.pawns.find(p=>p.id===ctx.thingIds.get(source.id));
 return patient?{ok:true,candidate:{...read.candidate,patient}}:reject('Patient médical d’origine introuvable.');
}
type NativeMedicalFront={request:Omit<SurgeryRequest,'requestedAt'>;work:number;acceptsMedicine:(item:MedicineItem)=>boolean};
function medicalFront(candidate:ImportedMedicalBill458,version:number):NativeMedicalFront|Refusal {
 if(candidate.policyReason)return reject(candidate.policyReason,'model');
 if(!candidate.allowedMedicine)return reject('La liste des médicaments autorisés manque dans la source.');
 const implant=mixedImplantFront493(candidate,version);
 if(implant)return implant.reason===undefined?implant:reject(implant.reason,'model');
 if(candidate.allowedParts493?.length)return reject('Cette recette médicale ne prescrit aucune pièce implantable.','model');
 const removal=medicalRemovalFront460(candidate);
 if(removal)return 'reason' in removal?reject(removal.reason,'model'):removal;
 const operation=operationOf(candidate.recipe);
 if(!operation)return reject('Recette médicale non traduite dans ce raccord.','importer');
 if(candidate.allowedMedicine.length!==3)return reject('La demande native ne peut pas conserver ce filtre de médicaments restreint.','model');
 if(candidate.part!==null)return reject('Une opération du corps entier porte une partie source inattendue.');
 return {request:{part:'torso',common458:operation},work:operation==='euthanize'?500:0,acceptsMedicine:()=>true};
}
const sourceForPatient=(ctx:ImportContext,id:number)=>ctx.map.things.find(t=>t.cls==='Pawn'&&t.def==='Human'&&ctx.thingIds.get(t.id)===id);
export function isImportedMedicalDoBill458(ctx:ImportContext,job:XmlNode):boolean {
 const id=ctx.thingIds.get(referencedThingId(text(job,'targetA')??'')??'');return id!==undefined&&ctx.w.pawns.some(p=>p.id===id);
}
function reportBill(ctx:ImportContext,candidate:ImportedMedicalBill458,ok:boolean,detail:string,origin:GapOrigin='model'):void {
 if(ok)ctx.notes.countAfter('production');
 ctx.notes.def('production',`${candidate.recipe} (${candidate.id})`,ok?'adapted':'dropped',ok?'demande opératoire native':undefined,detail,1,origin);
}
/** Pending original intent only. No command, RNG, medicine, anesthesia or XP
 * is executed during import. Core has no bill-created date: the native request
 * timestamp is explicitly the local admission frontier, not a fictional age. */
export function importMedicalRequests458(ctx:ImportContext):void {
 for(const source of ctx.map.things){
  if(source.cls!=='Pawn'||source.def!=='Human')continue;const rows=items(source.node,'billStack/bills');if(!rows.length)continue;
  for(const _ of rows)ctx.notes.countBefore('production');
  const read=readMedicalBillCandidate458(ctx,source);
  if(!read.ok){for(const row of rows)ctx.notes.def('production',`${text(row,'recipe')??'Opération inconnue'} (${source.id})`,'dropped',undefined,read.reason,1,read.origin);continue;}
  const c=read.candidate,front=medicalFront(c,ctx.w.schemaVersion);
  if('reason' in front){reportBill(ctx,c,false,front.reason,front.origin);continue;}
  const active=ctx.map.things.find(t=>text(t.node,'jobs/curJob/def')==='DoBill'&&text(t.node,'jobs/curJob/bill')===c.id&&ctx.thingIds.get(referencedThingId(text(t.node,'jobs/curJob/targetA')??'')??'')===c.patient.id);
  // An anesthetized source needs the actual consumed-dose driver, not a
  // detached pending request that could apply a second dose on resumption.
  if(c.consumedMedicine.length||c.patient.health?.anesthetic){
   if(active)continue;
   reportBill(ctx,c,false,'Dose déjà consommée ou anesthésie présente sans pilote opératoire actif correspondant.','source');continue;
  }
  const reason=surgeryRequestReason(c.patient,front.request.part,{version:ctx.w.schemaVersion,...front.request});
  if(reason||c.patient.surgeryRequest){reportBill(ctx,c,false,reason??'Une demande native existe déjà.');continue;}
  c.patient.health??=createMedicalRecord(ctx.w.tick);c.patient.surgeryRequest={...front.request,requestedAt:ctx.w.tick};c.patient.planCooldown=0;
  reportBill(ctx,c,true,'Recette et patient conservés dans une demande. L’import ne consomme aucune dose et n’effectue aucun travail. Core omet la date de création, la demande utilise donc la date d’admission locale.');
 }
}

type JobContext={ctx:ImportContext;p:Pawn;node:XmlNode;job:XmlNode;driver:XmlNode|undefined;def:string;forced:boolean;toil:number|undefined};
/** Active medical work resumes from its exact original patient, bed, dose
 * ledger and two driver clocks. Preparatory and instant stages stay explicit. */
export function bindImportedMedicalWork458(j:JobContext):Outcome {
 const {ctx,p,job,driver,toil,node}=j,w=ctx.w,id=ctx.thingIds.get(referencedThingId(text(job,'targetA')??'')??''),source=id===undefined?undefined:sourceForPatient(ctx,id);
 if(!source)return reject('Patient opératoire source introuvable.');
 const read=readMedicalBillCandidate458(ctx,source);if(!read.ok)return read;
 const c=read.candidate,front=medicalFront(c,w.schemaVersion);if('reason' in front)return front;
 const deferred=!c.patient.surgeryRequest&&(c.consumedMedicine.length>0||!!c.patient.health?.anesthetic);
 const refuse=(reason:string,origin:GapOrigin='source'):Refusal=>{if(deferred)reportBill(ctx,c,false,reason,origin);return reject(reason,origin);};
 if(text(job,'bill')!==c.id)return refuse('Le pilote ne référence pas l’identité de la facture médicale du patient.');
 if(front.request.implant){
  const result=bindImportedMixedSurgery493(j,c,front.request);
  if(deferred)reportBill(ctx,c,result.ok,result.ok?result.detail:result.reason,result.ok?'model':result.origin);
  return result;
 }
 if((toil===4||toil===7)&&front.request.exciseCarcinoma460){
  const patient=c.patient,need=patient.need,bed=need?.kind==='sleep'?w.structures.find(s=>s.id===need.bedId):undefined;
  if(j.forced||!bed||!patient.surgeryRequest||patient.health?.anesthetic||c.consumedMedicine.length)
   return refuse('La collecte manque du patient au lit et de sa prescription encore non administrée.','model');
  const prepared=readMedicalCollection488(ctx,p,node,job,patient.id,4,item=>front.acceptsMedicine(item)&&medicineAllowed(patient,item),spot=>bedServicePlace339(w,patient,spot));
  if(!prepared.ok)return refuse(prepared.reason,prepared.origin);
  const oldDoctor={...p};
  const task={...front.request,patientId:patient.id,progress:0,workCore:0,collection488:prepared.collection,ingredients:prepared.ingredients};
  p.surgery=prepared.spot?{...task,phase:'approach',bedId:bed.id,spot:prepared.spot}:{...task,phase:'pickup'};
  delete p.interruptedCargo;p.planCooldown=0;applyImportedMovement(p,prepared.movement);
  const reason=surgeryReason(w,p,patient,true),errors=reason?[reason]:validateSurgeries(w,w.schemaVersion);
  if(errors.length){for(const key of Object.keys(p))if(!Object.hasOwn(oldDoctor,key))delete (p as unknown as Record<string,unknown>)[key];Object.assign(p,oldDoctor);return refuse(errors.join(' '),'model');}
  return {ok:true,detail:'Collecte des doses reprise avec la file B, ses quantités et la cargaison d’origine. Les prochains dépôts seront choisis au chevet. '+prepared.movement.detail};
 }
 if(toil===4)return bindImportedMedicalSource475(j,c,front.request);
 if(toil===7)return bindImportedMedicalApproach(j,c,front.request);
 if(toil===12)return bindImportedMedicalPlaced482(j,c,front.request);
 if(!front.work||toil!==14)return refuse(c.recipe==='Anesthetize'?'Étape instantanée d’anesthésie déjà commencée. L’état clinique et les doses sont conservés.':'Étape médicale inconnue ou préparation au sol non représentée. La demande admissible reste en attente.','importer');
 const cls=driver?.attrs?.Class;if(!driver||cls&&!['JobDriver_DoBill','Verse.AI.JobDriver_DoBill'].includes(cls))return refuse('Classe du pilote opératoire contradictoire.');
 for(const field of ['ended','wantBeginNextToil'])if(at(driver,field)&&text(driver,field)!=='False')return refuse('Pilote opératoire terminé ou en transition.');
 if(at(driver,'nextToilIndex')&&num(driver,'nextToilIndex')!==-1)return refuse('Transition opératoire non achevée.');
 if(j.forced||p.interruptedCargo||text(node,'pather/moving')==='True'||p.moveCooldown>0||(p.motion?.end??0)>w.tick)return refuse('Médecin forcé, chargé ou encore en déplacement.','model');
 if(c.consumedMedicine.length!==1||c.consumedMedicine[0]!.quantity!==1)return refuse('La facture ne prouve pas l’unique dose réellement consommée.');
 const medicine=c.consumedMedicine[0]!.item;
 if(!isMedicine(medicine)||!front.acceptsMedicine(medicine)||!medicineAllowed(c.patient,medicine))return refuse('La dose source dépasse le plafond médical actuel ou le filtre de la recette.','model');
 const h=c.patient.health,born=h&&anestheticCivilBornAt271(h),started=num(driver,'billStartTick'),rawLeft=num(driver,'workLeft'),left=rawLeft===undefined?undefined:Math.fround(rawLeft),spent=num(driver,'ticksSpentDoingRecipeWork');
 if(!h?.anesthetic||born===undefined||!Number.isSafeInteger(started)||started!<0||started!>ctx.save.ticksGame||Math.floor(started!/10)!==born||left===undefined||left<=0||left>=front.work||!Number.isSafeInteger(spent)||spent!<10)return refuse('Anesthésie, début du travail, progression ou temps travaillé source non identifiables.');
 const placed=items(job,'placedThings'),excision=c.recipe==='ExciseCarcinoma',ingredients=excision?readPlacedExcisionDoses460(ctx,placed,item=>medicineAllowed(c.patient,item)):undefined;
 if(items(job,'targetQueueB').length||(excision?!ingredients:placed.some(n=>(num(n,'count')??0)>0)))return refuse('Les doses préparées ne correspondent pas aux piles et quantités réelles de la recette.','model');
 const need=c.patient.need,bed=need?.kind==='sleep'?w.structures.find(s=>s.id===need.bedId):undefined;
 if(!bed)return refuse('Le patient ne possède pas sa place réelle de repos opératoire.','model');
 const oldDoctor={...p},oldRequest=c.patient.surgeryRequest;
 c.patient.surgeryRequest={...front.request,requestedAt:born};
 p.surgery={...front.request,patientId:c.patient.id,bedId:bed.id,spot:{x:p.x,z:p.z},phase:'work',progress:Math.fround(front.work-left),workCore:Math.floor(spent!/10)*10,consumedMedicine:medicine,...ingredients?{ingredients}:{}};
 p.path=[];p.moveCooldown=0;delete p.motion;p.state='working';
 const reason=surgeryReason(w,p,c.patient,true),errors=reason?[reason]:validateSurgeries(w,w.schemaVersion);
 if(errors.length){for(const key of Object.keys(p))if(!Object.hasOwn(oldDoctor,key))delete (p as unknown as Record<string,unknown>)[key];Object.assign(p,oldDoctor);if(oldRequest)c.patient.surgeryRequest=oldRequest;else delete c.patient.surgeryRequest;return refuse(errors.join(' '),'model');}
 reportBill(ctx,c,true,'Même facture, patient, chevet, dose déjà consommée et travail restant. Les piles préparées restent sur leurs cases. Horloge native par dizaines de ticks Core, sans consommation ni issue pendant l’import.');
 return {ok:true,detail:'Travail opératoire repris sur son patient et son chevet réels. La dose consommée et l’anesthésie sont conservées sans anticiper le résultat.'};
}
