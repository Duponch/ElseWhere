/** Core1.6.4871: ExciseCarcinoma / Recipe_RemoveHediff / SurgeryOutcomeBase.
 * Isolated clinical helpers. The physical surgery owner must still own the
 * actual bed, doctor contact, four real doses, anesthesia, work and XP. */
import {isColonist} from './affiliation.ts';
import {prisonBreakActive} from './prison-break-state.ts';
import {medicalModel} from './body-model.ts';
import {partMissing,reconcileMedicalDeath} from './injury-state.ts';
import {artificialPartCovering} from './artificial-parts-rules.ts';
import {medicalCivilTick271} from './suspended-human-clock-271.ts';
import {checkedSurgeryRandom} from './surgery-damage.ts';
import {resolveSurgeryOutcome,type SurgeryOutcome} from './surgery-outcomes.ts';
import type {AnimalAgeConditionCase256} from './animal-age-condition-state-256.ts';
import type {MedicalRecord,MedicalRandom} from './injury-types.ts';
import type {BodyPartId} from './body-definition.ts';
import type {Pawn} from './types.ts';
import type {MedicineItem} from './medicine-rules.ts';

export const EXCISE_CARCINOMA_460=Object.freeze({schema:460,recipe:'ExciseCarcinoma',work:4500,medicineSkill:10,doses:4,deathOnFailure:.25,successFactor:1});
/** Payload to add to the existing native surgery request and its real task.
 * Part remains their ordinary anatomical field; the ID prevents stale work
 * from silently excising a replacement condition on the same body part. */
export interface ExciseCarcinomaChoice460 {conditionId:number}
const integer=(v:unknown,min=0):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min;
const own=(v:object,k:string)=>{const d=Object.getOwnPropertyDescriptor(v,k);return !!d&&d.enumerable===true&&Object.hasOwn(d,'value');};
export function validExciseCarcinomaChoice460(value:unknown,version:number):value is ExciseCarcinomaChoice460 {
 return version>=460&&!!value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype
  &&Reflect.ownKeys(value).length===1&&own(value,'conditionId')&&integer((value as ExciseCarcinomaChoice460).conditionId,1);
}
/** Core's RemoveHediff enumerates visible matching hediffs on a real part.
 * All native Carcinoma stages are visible. A debugging whole-body hediff
 * has no selectable part and must not become an invented surgical target. */
export function excisableCarcinomas460(record:MedicalRecord):(AnimalAgeConditionCase256&{part:BodyPartId})[] {
 if(record.death||record.body!==undefined)return [];
 const model=medicalModel(record),seen=new Set<BodyPartId>();
 return (record.animalAgeConditions?.cases??[]).filter((c):c is AnimalAgeConditionCase256&{part:BodyPartId}=>c.kind==='Carcinoma'&&c.part!==null
  &&!!model.byId[c.part]&&!model.byId[c.part].conceptual&&!partMissing(record,c.part)&&!artificialPartCovering(record,c.part)
  &&!seen.has(c.part)&&!!seen.add(c.part));
}
export function selectedCarcinoma460(record:MedicalRecord,part:unknown,choice:ExciseCarcinomaChoice460):AnimalAgeConditionCase256|undefined {
 return excisableCarcinomas460(record).find(c=>c.id===choice.conditionId&&c.part===part);
}
/** No recipe age minimum exists in Core. The native surgery owner retains
 * its common affiliation/physical service gates; this helper does not grant
 * treatment to visitors or change the patient's detention or anesthesia. */
export function exciseCarcinomaRequestReason460(patient:Pawn,part:unknown,choice:unknown,version:number,allowAnesthetic=false):string|undefined {
 if(!validExciseCarcinomaChoice460(choice,version))return 'L’exérèse du carcinome est indisponible ou sa cible est invalide.';
 const captive=!!patient.prisoner&&!patient.prisoner.escape&&!prisonBreakActive(patient)&&patient.prisoner.releasedAt===undefined;
 if(!captive&&(!isColonist(patient)||patient.prisoner||patient.visitor||patient.raid||patient.podRescue))return 'Le patient doit être un colon ou une personne détenue.';
 if(patient.state==='dead'||!patient.health||patient.health.death||patient.health.body!==undefined)return 'Le patient doit être une personne vivante.';
 if(patient.health.anesthetic&&!allowAnesthetic)return 'Attendre la disparition de l’anesthésie avant une nouvelle demande.';
 return selectedCarcinoma460(patient.health,part,choice)?undefined:'Le carcinome exact n’est plus présent sur cette partie du corps.';
}
export const exciseCarcinomaDoctorSkill460=(doctor:Pick<Pawn,'skills'>):boolean=>doctor.skills.medicine.level>=EXCISE_CARCINOMA_460.medicineSkill;
export const exciseCarcinomaMedicine460=(item:unknown):item is Exclude<MedicineItem,'herbal-medicine'>=>item==='medicine'||item==='glitterworld-medicine';
/** Recipe-only ledger guard. Existing native ingredient guards remain
 * authoritative for source reservations, actual carry/staging and policy.
 * One real dose is consumed at anesthesia; the other three stay staged. */
export function validExciseCarcinomaDoses460(parts:readonly {item:unknown;quantity:unknown}[],anesthesiaConsumed=false):boolean {
 if(!parts.length)return false;let total=0;
 for(const p of parts){if(!exciseCarcinomaMedicine460(p.item)||!integer(p.quantity,1))return false;total+=p.quantity;}
 return Number.isSafeInteger(total)&&total===EXCISE_CARCINOMA_460.doses-Number(anesthesiaConsumed);
}
/** Successful RemoveHediff removes this hediff alone, without removing its
 * organ, unrelated conditions, existing injuries or delivered inventory. */
export function exciseCarcinoma460(record:MedicalRecord,part:unknown,choice:ExciseCarcinomaChoice460):boolean {
 const selected=selectedCarcinoma460(record,part,choice);if(!selected)return false;
 const checked={...record};reconcileMedicalDeath(checked);if(checked.death)return false;
 const state=record.animalAgeConditions!;state.cases.splice(state.cases.indexOf(selected),1);return true;
}
export interface CarcinomaFatalReceipt460 {part:BodyPartId;conditionId:number;atTick:number}
/** For the host's prospective surgery-failure death marker. The generic Core
 * fatal outcome has no configured damage: it calls Kill(null,null). A valid
 * receipt names the retained clinical original, never a manufactured wound. */
export function validCarcinomaFatalReceipt460(record:MedicalRecord,value:unknown,version:number):value is CarcinomaFatalReceipt460 {
 if(version<460||!value||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype||Reflect.ownKeys(value).length!==3||!['part','conditionId','atTick'].every(k=>own(value,k)))return false;
 const receipt=value as CarcinomaFatalReceipt460;
 if(!integer(receipt.conditionId,1)||!integer(receipt.atTick)||receipt.atTick!==medicalCivilTick271(record))return false;
 const living={...record};delete living.death;reconcileMedicalDeath(living);
 return !living.death&&!!selectedCarcinoma460(living,receipt.part,receipt);
}
export type ExciseCarcinomaOutcome460=SurgeryOutcome|{kind:'fatal460';record:MedicalRecord;hits:[];fatal:CarcinomaFatalReceipt460};
/** Clinical outcome only, on a private record. The real service awards its
 * actual-work XP before querying chance. Its native death adapter must commit
 * fatal460 (and its proof) at the same clock, before publishing the result.
 * Returning fatal460 deliberately does not pretend an uncommitted record is
 * already dead or invent an execution, organ removal, injury or RNG draw. */
export function resolveExciseCarcinoma460(record:MedicalRecord,part:BodyPartId,choice:ExciseCarcinomaChoice460,chance:number,random:MedicalRandom,options:{nativeScratch382?:boolean}={}):ExciseCarcinomaOutcome460 {
 if(!selectedCarcinoma460(record,part,choice)||!Number.isFinite(chance)||chance<0||chance>.98)throw RangeError('Invalid actual Carcinoma excision outcome');
 const next=structuredClone(record);reconcileMedicalDeath(next);if(next.death)throw RangeError('Terminal original cannot receive Carcinoma excision');
 const first=checkedSurgeryRandom(random);
 if(first<chance){if(!exciseCarcinoma460(next,part,choice))throw Error('Actual Carcinoma changed during private excision');return {kind:'success',record:next,hits:[]};}
 if(checkedSurgeryRandom(random)<EXCISE_CARCINOMA_460.deathOnFailure)return {kind:'fatal460',record:next,hits:[],fatal:{part,conditionId:choice.conditionId,atTick:medicalCivilTick271(record)}};
 // Reuse the already drawn failed success ticket for the existing injury
 // kernel's first branch; no second success ticket is consumed or invented.
 // Its catastrophic45/ridiculous5/minor and physical damage remain native.
 let replay=true;
 return resolveSurgeryOutcome(next,part,chance,()=>{if(replay){replay=false;return first;}return checkedSurgeryRandom(random);},options);
}
