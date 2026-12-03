import {medicalModel,modelHasPart} from './body-model.ts';
import {clinicalConditionPartFacts256} from './clinical-condition-parts-256.ts';
import {isWithinPart,HP_UNIT} from './injury-rules.ts';
import {addResolvedInjury,createMedicalRecord,partMissing,reconcileMedicalDeath} from './injury-state.ts';
import {removeInfectionsWithin} from './infection-state.ts';
import {removeAnimalConditionsWithin256} from './animal-age-condition-state-256.ts';
import {clearOrganDecayWithin457} from './organ-decay-457.ts';
import {chemicalDamageOffsets397,removeChemicalDamageWithin397} from './drug-complications-397.ts';
import {isNonReplacingImplant405,organForSite405,type Organ405} from './medical-parts-405.ts';
import {isProstheticItem273} from './prosthetic-content-273.ts';
import {ARTIFICIAL_PARTS} from './artificial-parts-rules.ts';
import {isMechanoidKind} from './mechanoid-definition.ts';
import {isColonist} from './affiliation.ts';
import {prisonBreakActive} from './prison-break-state.ts';
import {biologicalYears} from './human-age.ts';
import type {ArtificialPartKind} from './artificial-parts-types.ts';
import type {BodyPartId} from './body-definition.ts';
import type {MedicalRecord} from './injury-types.ts';
import type {ItemId} from './items.ts';
import {SCHEMA_VERSION,type Pawn} from './types.ts';

/** Core4871 Recipe_RemoveBodyPart, Recipes_Surgery_Misc and BodyPartDefs.
 * These are immutable recipe/definition facts, never persistent patient data. */
export const GENERAL_REMOVAL_459=Object.freeze({schema:459,workCore:2000,medicineCount:1,successChanceFactor:1.2,minimumHumanAge:3});
const NEVER_SUGGEST=new Set(['Torso','Head','Skull','Brain','Neck','Spine','Heart','Liver']);
export interface GeneralRemovalOption459 {
 part:BodyPartId;
 /** HealthUtility.PartRemovalIntent also counts acute visible injuries;
  * the narrower permanent-injury eligibility test below is independent. */
 intent:'amputate'|'harvest';
 clean:boolean;
 label:string;
 addedKind?:ArtificialPartKind;
 naturalDrop?:Organ405;
 /** One newly spawned Thing per entry, in anatomical traversal order. */
 returns:readonly ItemId[];
 effect:'missing-part'|'surgical-cut';
 /** Keep an eligible Core conceptual target explicit when the current native
  * injury model cannot represent its SurgicalCut, rather than invent a cure. */
 unavailableReason?:string;
}

function directlyAffected(record:MedicalRecord,part:BodyPartId,permanentInjuriesOnly=false):boolean {
 return record.injuries.some(i=>i.part===part&&(!permanentInjuriesOnly||i.scar?.pain!==undefined))
  ||record.infections?.cases.some(c=>c.part===part)===true
  ||record.animalAgeConditions?.cases.some(c=>c.part===part)===true
  ||record.organDecay457?.some(c=>c.part===part)===true
  ||chemicalDamageOffsets397(record).some(c=>c.part===part)
  ||part==='liver'&&record.alcohol?.cirrhosis===true
  ||part==='brain'&&record.alcohol?.brainDamage===true
  ||part==='spine'&&record.ageAilments?.includes('bad-back')===true
  ||part==='torso'&&record.ageAilments?.includes('frail')===true;
}
/** Core IsClean counts EVERY same-part hediff, including good implants and
 * transient injuries. Descendant and systemic conditions do not dirty it. */
export function cleanRemovalPart459(record:MedicalRecord,part:BodyPartId):boolean {
 return !record.death&&!partMissing(record,part)&&!directlyAffected(record,part)
  &&!record.artificialParts?.some(p=>p.part===part);
}
function living(record:MedicalRecord):boolean {
 if(record.death||isMechanoidKind(record.body)||!Number.isSafeInteger(record.tick)||record.tick<0)return false;
 const checked={...record};reconcileMedicalDeath(checked);return !checked.death;
}
/** UI/queue discovery is read-only. Missing historical human health denotes
 * the existing neutral human profile; no record or timestamp is persisted. */
type PartFacts459=ReturnType<typeof clinicalConditionPartFacts256>;
const partFacts459=new WeakMap<object,{historical?:PartFacts459;native?:PartFacts459}>();
function facts459(record:MedicalRecord):PartFacts459 {
 const model=medicalModel(record),key=Object.hasOwn(record,'humanHealthScale')?'native':'historical';
 let cached=partFacts459.get(model);if(!cached){cached={};partFacts459.set(model,cached);}
 return cached[key]??=(clinicalConditionPartFacts256(model,record));
}
function removalAt459(record:MedicalRecord,part:unknown,includeReturns:boolean):GeneralRemovalOption459|undefined {
 const model=medicalModel(record);if(!modelHasPart(model,part)||partMissing(record,part))return;
 const definition=model.byId[part],row=facts459(record).find(r=>r.part===part);if(!row)return;
 const added=record.artificialParts?.find(p=>p.part===part&&!isNonReplacingImplant405(p.kind));
 const clean=cleanRemovalPart459(record,part),naturalDrop=record.body===undefined&&clean?organForSite405(part):undefined;
 if(!added&&!naturalDrop&&!(definition.parent!==null&&!NEVER_SUGGEST.has(row.defId)&&directlyAffected(record,part,true))&&row.defId!=='Tongue')return;
 const intent=directlyAffected(record,part)?'amputate':'harvest',returns:ItemId[]=[];
 if(includeReturns){
  if(naturalDrop)returns.push(naturalDrop);
  // SpawnThingsFromHediffs visits each present part, then its actual children.
  for(const candidate of facts459(record))if(isWithinPart(candidate.part,part,model)&&!partMissing(record,candidate.part)){
   for(const installed of record.artificialParts??[])if(installed.part===candidate.part)returns.push(isProstheticItem273(installed.kind)?installed.kind:'wood');
  }
 }
 const label=row.defId==='Tongue'?'Retirer':added?`Retirer ${ARTIFICIAL_PARTS[added.kind].label}`:intent==='harvest'?'Prélever un organe':definition.depth==='inside'||row.defId==='Eye'?'Retirer un organe':'Amputer';
 return {part,intent,clean,label,...added?{addedKind:added.kind}:{},...naturalDrop?{naturalDrop}:{},returns,effect:!definition.destroyable||definition.parent===null?'surgical-cut':'missing-part',
  ...definition.conceptual?{unavailableReason:'Le site conceptuel Core ne permet pas une incision dans le modèle anatomique natif.'}:{}};
}
export function generalRemovalOptions459(source:MedicalRecord|undefined,version:number):GeneralRemovalOption459[] {
 if(version<459||version>SCHEMA_VERSION)return [];
 const record=source??createMedicalRecord(0);if(!living(record))return [];
 return facts459(record).flatMap(row=>{const option=removalAt459(record,row.part,true);return option?[option]:[];});
}
/** Driver checks one actual site. Descendant return lists are requested only
 * for UI and transactional output preflight, never during ordinary admission. */
export function generalRemovalOption459(source:MedicalRecord|undefined,part:unknown,version:number,includeReturns=true):GeneralRemovalOption459|undefined {
 if(version<459||version>SCHEMA_VERSION)return;
 const record=source??createMedicalRecord(0);if(!living(record))return;
 return removalAt459(record,part,includeReturns);
}

/** Human request boundary. Physical bed/contact, physician eligibility,
 * medicine policy, outcome and output capacity belong to the existing driver. */
export function generalRemovalRequestReason459(patient:Pawn,part:unknown,version:number,allowAnesthetic=false):string|undefined {
 if(version<459||version>SCHEMA_VERSION)return 'Le retrait général de parties du corps est indisponible dans ce schéma.';
 const captive=!!patient.prisoner&&!patient.prisoner.escape&&!prisonBreakActive(patient)&&patient.prisoner.releasedAt===undefined;
 if(!captive&&(!isColonist(patient)||patient.prisoner||patient.visitor||patient.raid||patient.podRescue))return 'Le patient doit être un colon ou une personne détenue.';
 if(patient.age&&biologicalYears(patient.age)<GENERAL_REMOVAL_459.minimumHumanAge)return 'Cette opération est réservée aux enfants et aux adultes.';
 if(patient.state==='dead'||patient.health?.body!==undefined)return 'Le patient doit être une personne vivante.';
 if(patient.health?.anesthetic&&!allowAnesthetic)return 'Attendre la disparition de l’anesthésie avant une nouvelle demande.';
 const option=generalRemovalOption459(patient.health,part,version,false);
 return !option?'Cette partie ne permet pas le retrait proposé par le jeu de base.':option.unavailableReason;
}

export interface PreparedGeneralRemoval459 {record:MedicalRecord;option:GeneralRemovalOption459}
/** Prepare SUCCESS physiology on a private record only. This grants no dose,
 * work, success roll, item ID, placement, XP, memory or diplomatic consequence.
 * The world transaction must preflight option.returns before final medicine
 * consumption/outcome RNG, then publish this record ONLY on actual success. */
export function prepareGeneralRemoval459(source:MedicalRecord,part:unknown,version:number):PreparedGeneralRemoval459|undefined {
 const option=generalRemovalOption459(source,part,version);if(!option||option.unavailableReason)return;
 const record=structuredClone(source),model=medicalModel(record);
 if(!modelHasPart(model,part))return;
 const target=model.byId[part];
 if(!target.destroyable||target.parent===null){
  // Core SurgicalCut does not propagate to outside layers. Indestructible
  // bones retain at least1HP; the99999HP injury still crosses the native
  // lethal damage threshold. Do not silently turn this into MissingPart.
  addResolvedInjury(record,part,'surgical-cut',99999*HP_UNIT,()=>{throw Error('Indestructible surgical bone must not draw a scar or infection');});
  return {record,option};
 }
 record.injuries=record.injuries.filter(i=>!isWithinPart(i.part,part,model));
 record.missing=record.missing.filter(m=>!isWithinPart(m.part,part,model));
 record.missing.push({part,bornAt:record.tick,...option.addedKind?{nonFresh:true as const}:{}});
 removeInfectionsWithin(record,part);removeChemicalDamageWithin397(record,part);clearOrganDecayWithin457(record,part);removeAnimalConditionsWithin256(record,part,model);
 if(record.artificialParts){record.artificialParts=record.artificialParts.filter(p=>!isWithinPart(p.part,part,model));if(!record.artificialParts.length)delete record.artificialParts;}
 if(record.alcohol){if(isWithinPart('liver',part,model))delete record.alcohol.cirrhosis;if(isWithinPart('brain',part,model))delete record.alcohol.brainDamage;}
 if(record.ageAilments){record.ageAilments=record.ageAilments.filter(c=>!isWithinPart(c==='bad-back'?'spine':'torso',part,model));if(!record.ageAilments.length)delete record.ageAilments;}
 reconcileMedicalDeath(record);return {record,option};
}
