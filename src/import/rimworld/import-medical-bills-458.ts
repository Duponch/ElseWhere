import type {ImportContext} from './convert.ts';
import type {GapOrigin} from './gap-origin.ts';
import {at,items,num,text,type XmlNode} from './xml.ts';
import {referencedThingId,type RwsThing} from './rws-save.ts';
import {HUMAN_PART_MAP} from './map-pawns.ts';
import {isMedicine,medicineAllowed,type MedicineItem} from '../../sim/medicine-rules.ts';
import {surgeryRequestReason} from '../../sim/surgery-rules.ts';
import {validateSurgeries} from '../../sim/surgery-save.ts';
import {surgeryReason} from '../../sim/surgery.ts';
import {createMedicalRecord} from '../../sim/injury-state.ts';
import {anestheticCivilBornAt271} from '../../sim/anesthetic.ts';
import type {CommonSurgery458} from '../../sim/common-surgery-458.ts';
import type {BodyPartId} from '../../sim/body-definition.ts';
import type {Pawn} from '../../sim/types.ts';

type Refusal={ok:false;reason:string;origin:GapOrigin};
type Outcome={ok:true;detail:string}|Refusal;
const reject=(reason:string,origin:GapOrigin='source'):Refusal=>({ok:false,reason,origin});
const sourceMedicine:Readonly<Record<string,MedicineItem>>={MedicineHerbal:'herbal-medicine',MedicineIndustrial:'medicine',MedicineUltratech:'glitterworld-medicine'};
const operationOf=(recipe:string):CommonSurgery458|undefined=>recipe==='Anesthetize'?'anesthetize':recipe==='Euthanize'?'euthanize':undefined;
export interface ImportedMedicalBill458 {
 patient:Pawn;source:RwsThing;bill:XmlNode;id:string;recipe:string;part:BodyPartId|null;
 allowedMedicine:readonly MedicineItem[]|undefined;consumedMedicine:readonly {item:MedicineItem;quantity:number}[];
 /** Readable restrictions that the current one-request native owner cannot
  * retain. Future recipe adapters can inspect the same original bill. */
 policyReason?:string;
}
/** Pure source reader shared by medical recipe adapters. A list is not
 * silently collapsed to one operation; every rejected original is reported. */
export function readMedicalBillCandidate458(ctx:ImportContext,source:RwsThing):{ok:true;candidate:ImportedMedicalBill458}|Refusal {
 const rows=items(source.node,'billStack/bills');
 if(rows.length!==1)return reject(rows.length?'File de plusieurs factures médicales non représentée par la demande native unique.':'Aucune facture médicale source.','model');
 const bill=rows[0]!,cls=bill.attrs?.Class;
 if(cls!=='Bill_Medical'&&cls!=='RimWorld.Bill_Medical')return reject('Classe de facture médicale inconnue.');
 const patient=ctx.w.pawns.find(p=>p.id===ctx.thingIds.get(source.id)),recipe=text(bill,'recipe'),load=num(bill,'loadID')??0;
 if(!patient||!recipe||!Number.isSafeInteger(load)||load<0)return reject('Patient, recette ou identité de facture médicale introuvable.');
 let part:BodyPartId|null=null;
 const rawPart=at(bill,'part');
 if(rawPart&&rawPart.attrs?.IsNull!=='True'&&(rawPart.children.length||text(rawPart))){
  const index=num(rawPart,'index');part=text(rawPart,'body')==='Human'&&index!==undefined?HUMAN_PART_MAP[index]??null:null;
  if(part===null)return reject('Partie médicale source non représentée par l’anatomie humaine native.','model');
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
 const filter=at(bill,'ingredientFilter'),allowed=at(filter,'allowedDefs');let allowedMedicine:MedicineItem[]|undefined;
 if(allowed){
  allowedMedicine=[];
  for(const n of items(allowed)){const item=sourceMedicine[text(n)??''];if(!item||allowedMedicine.includes(item))return reject('Filtre médical contenant une définition non représentée ou répétée.','model');allowedMedicine.push(item);}
 }
 let policyReason:string|undefined;
 if(text(bill,'suspended')==='True')policyReason='Facture médicale suspendue : aucune activation implicite.';
 else if(text(bill,'iterationCompleted')==='True')policyReason='Facture médicale déjà terminée.';
 else if(text(bill,'pawnRestriction')||text(bill,'allowedSkillRange')&&text(bill,'allowedSkillRange')!=='0~20'||['slavesOnly','mechsOnly','nonMechsOnly'].some(k=>text(bill,k)==='True'))policyReason='Restriction d’exécutant de la facture médicale non représentée par la demande native.';
 else if((num(bill,'ingredientSearchRadius')??999)!==999)policyReason='Rayon de collecte médical source non représenté par la demande native.';
 else if(items(bill,'uniqueRequiredIngredients').length)policyReason='Ingrédients médicaux uniques non représentés par cette demande native.';
 else if(text(filter,'onlySpecialFilters')==='True'||items(filter,'disallowedSpecialFilters').length||text(filter,'allowedHitPointsPercents')&&text(filter,'allowedHitPointsPercents')!=='0~1'||text(filter,'allowedQualityLevels')&&text(filter,'allowedQualityLevels')!=='Awful~Legendary')policyReason='Filtre détaillé des médicaments non représenté par la demande native.';
 return {ok:true,candidate:{patient,source,bill,id:`Bill_${load}`,recipe,part,allowedMedicine,consumedMedicine,...policyReason?{policyReason}:{}}};
}
function nativePolicy(candidate:ImportedMedicalBill458):Refusal|undefined {
 if(candidate.policyReason)return reject(candidate.policyReason,'model');
 if(!candidate.allowedMedicine)return reject('Liste source des médicaments autorisés absente : aucun filtre plus large inventé.');
 if(candidate.allowedMedicine&&(candidate.allowedMedicine.length!==3||Object.values(sourceMedicine).some(i=>!candidate.allowedMedicine!.includes(i))))return reject('Filtre de types de médicaments restreint : la demande native ne peut pas conserver ce filtre.','model');
 if(candidate.part!==null)return reject('Une opération du corps entier porte une partie source inattendue.');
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
  const c=read.candidate,operation=operationOf(c.recipe),policy=nativePolicy(c);
  if(!operation||policy){reportBill(ctx,c,false,policy?.reason??'Recette médicale non traduite dans ce raccord.',policy?.origin??'importer');continue;}
  const active=ctx.map.things.find(t=>text(t.node,'jobs/curJob/def')==='DoBill'&&text(t.node,'jobs/curJob/bill')===c.id&&ctx.thingIds.get(referencedThingId(text(t.node,'jobs/curJob/targetA')??'')??'')===c.patient.id);
  // An anesthetized source needs the actual consumed-dose driver, not a
  // detached pending request that could apply a second dose on resumption.
  if(c.consumedMedicine.length||c.patient.health?.anesthetic){
   if(active)continue;
   reportBill(ctx,c,false,'Dose déjà consommée ou anesthésie présente sans pilote opératoire actif correspondant.','source');continue;
  }
  const reason=surgeryRequestReason(c.patient,'torso',{version:ctx.w.schemaVersion,common458:operation});
  if(reason||c.patient.surgeryRequest){reportBill(ctx,c,false,reason??'Une demande native existe déjà.');continue;}
  c.patient.health??=createMedicalRecord(ctx.w.tick);c.patient.surgeryRequest={part:'torso',requestedAt:ctx.w.tick,common458:operation};c.patient.planCooldown=0;
  reportBill(ctx,c,true,'Recette et patient conservés. Une seule demande native, sans dose ni travail pendant l’import ; date locale d’admission, la création de la facture Core n’étant pas sauvegardée.');
 }
}

type JobContext={ctx:ImportContext;p:Pawn;node:XmlNode;job:XmlNode;driver:XmlNode|undefined;def:string;forced:boolean;toil:number|undefined};
/** Only the one-dose active Euthanize work owner fits this native shape.
 * Ground-staged preparation, instantaneous completion and unknown stages
 * remain explicit refusals, leaving all physical medicine/clinical state. */
export function bindImportedMedicalWork458(j:JobContext):Outcome {
 const {ctx,p,job,driver,toil,node}=j,w=ctx.w,id=ctx.thingIds.get(referencedThingId(text(job,'targetA')??'')??''),source=id===undefined?undefined:sourceForPatient(ctx,id);
 if(!source)return reject('Patient opératoire source introuvable.');
 const read=readMedicalBillCandidate458(ctx,source);if(!read.ok)return read;
 const c=read.candidate,policy=nativePolicy(c);if(policy)return policy;
 const deferred=!c.patient.surgeryRequest&&!!operationOf(c.recipe)&&(c.consumedMedicine.length>0||!!c.patient.health?.anesthetic);
 const refuse=(reason:string,origin:GapOrigin='source'):Refusal=>{if(deferred)reportBill(ctx,c,false,reason,origin);return reject(reason,origin);};
 if(text(job,'bill')!==c.id)return refuse('Le pilote ne référence pas l’identité de la facture médicale du patient.');
 if(c.recipe!=='Euthanize'||toil!==14)return refuse(c.recipe==='Anesthetize'?'Étape instantanée d’anesthésie déjà commencée non reprise ; l’état clinique et les doses restent conservés.':'Étape médicale inconnue ou préparation au sol non représentée ; la demande admissible reste en attente.','importer');
 const cls=driver?.attrs?.Class;if(!driver||cls&&!['JobDriver_DoBill','Verse.AI.JobDriver_DoBill'].includes(cls))return refuse('Classe du pilote opératoire contradictoire.');
 for(const field of ['ended','wantBeginNextToil'])if(at(driver,field)&&text(driver,field)!=='False')return refuse('Pilote opératoire terminé ou en transition.');
 if(at(driver,'nextToilIndex')&&num(driver,'nextToilIndex')!==-1)return refuse('Transition opératoire non achevée.');
 if(j.forced||p.interruptedCargo||text(node,'pather/moving')==='True'||p.moveCooldown>0||(p.motion?.end??0)>w.tick)return refuse('Médecin forcé, chargé ou encore en déplacement.','model');
 if(c.consumedMedicine.length!==1||c.consumedMedicine[0]!.quantity!==1)return refuse('La facture ne prouve pas l’unique dose réellement consommée.');
 const medicine=c.consumedMedicine[0]!.item;
 if(!isMedicine(medicine)||!medicineAllowed(c.patient,medicine))return refuse('La dose source dépasse le plafond médical actuel.','model');
 const h=c.patient.health,born=h&&anestheticCivilBornAt271(h),started=num(driver,'billStartTick'),rawLeft=num(driver,'workLeft'),left=rawLeft===undefined?undefined:Math.fround(rawLeft),spent=num(driver,'ticksSpentDoingRecipeWork');
 if(!h?.anesthetic||born===undefined||!Number.isSafeInteger(started)||started!<0||started!>ctx.save.ticksGame||Math.floor(started!/10)!==born||left===undefined||left<=0||left>=500||!Number.isSafeInteger(spent)||spent!<10)return refuse('Anesthésie, début du travail, progression ou temps travaillé source non identifiables.');
 if(items(job,'targetQueueB').length||items(job,'placedThings').some(n=>(num(n,'count')??0)>0))return refuse('Des ingrédients préparés restent hors du propriétaire natif à dose unique.','model');
 const need=c.patient.need,bed=need?.kind==='sleep'?w.structures.find(s=>s.id===need.bedId):undefined;
 if(!bed)return refuse('Le patient ne possède pas sa place réelle de repos opératoire.','model');
 const oldDoctor={...p},oldRequest=c.patient.surgeryRequest;
 c.patient.surgeryRequest={part:'torso',requestedAt:born,common458:'euthanize'};
 p.surgery={patientId:c.patient.id,part:'torso',bedId:bed.id,spot:{x:p.x,z:p.z},phase:'work',progress:Math.fround(500-left),workCore:Math.floor(spent!/10)*10,consumedMedicine:medicine,common458:'euthanize'};
 p.path=[];p.moveCooldown=0;delete p.motion;p.state='working';
 const reason=surgeryReason(w,p,c.patient,true),errors=reason?[reason]:validateSurgeries(w,w.schemaVersion);
 if(errors.length){for(const key of Object.keys(p))if(!Object.hasOwn(oldDoctor,key))delete (p as unknown as Record<string,unknown>)[key];Object.assign(p,oldDoctor);if(oldRequest)c.patient.surgeryRequest=oldRequest;else delete c.patient.surgeryRequest;return refuse(errors.join(' '),'model');}
 reportBill(ctx,c,true,'Même facture, patient, chevet, dose déjà consommée et travail restant. Horloge de travail native par dizaines de ticks Core ; aucune dose, anesthésie, expérience ou issue créée pendant l’import.');
 return {ok:true,detail:'Travail opératoire repris sur son patient et son chevet réels ; dose déjà consommée et anesthésie source conservées, sans tirage ni résultat anticipé.'};
}
