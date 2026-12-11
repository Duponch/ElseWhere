import {clearOrganDecayWithin457} from './organ-decay-457.ts';
import {chemicalDamageOffsets397,removeChemicalDamageWithin397} from './drug-complications-397.ts';
import {isNonReplacingImplant405,isOrgan405} from './medical-parts-405.ts';
import { BODY_INDEX,BODY_PARTS,HUMAN_BODY } from './body-definition.ts';
import {HUMAN_MODEL} from './body-model.ts';
import {removeAnimalConditionsWithin256} from './animal-age-condition-state-256.ts';
import {isArchotechPart411} from './archotech-parts-411.ts';
import {isBionicItem383} from './prosthetic-content-273.ts';
import { isWithinPart } from './injury-rules.ts';
import { partMissing,reconcileMedicalDeath } from './injury-state.ts';
import { removeInfectionsWithin } from './infection-state.ts';
import { artificialPartCovering,isArtificialPartKind,isArtificialPartSite,isWoodenPartKind,isWoodenPartSite,ARTIFICIAL_PARTS,WOODEN_PARTS } from './artificial-parts-rules.ts';
import type { MedicalRecord } from './injury-types.ts';
export { artificialPartCovering,artificialPartEfficiencies,isArtificialPartKind,isArtificialPartSite,isWoodenPartKind,isWoodenPartSite,ARTIFICIAL_PARTS,WOODEN_PARTS } from './artificial-parts-rules.ts';
export type { ArtificialPart,ArtificialPartKind,ArtificialPartSite,WoodenPartKind,WoodenPartSite } from './artificial-parts-types.ts';

/** V210 intentionally restores missing sites only. Replacing a healthy limb,
 * replacing/removing an implant and organ harvesting are separate operations. */
export const WOODEN_ON_PRESENT_SCHEMA_574=574;
export function woodenPartInstallReason(record:MedicalRecord|undefined,part:unknown,kind:unknown):string|undefined {
  if(!record||record.body!==undefined)return 'Cette prothèse est réservée à un corps humain.';
  if(record.death)return 'Cette personne est décédée.';
  if(!Number.isSafeInteger(record.tick)||record.tick<0)return 'Horloge médicale invalide.';
  const site=isWoodenPartKind(kind)&&isWoodenPartSite(part)&&WOODEN_PARTS[kind].sites.includes(part)?part:kind==='denture'&&part==='jaw'?part:undefined;
  if(!site)return 'Cette prothèse ne correspond pas à cette partie du corps.';
  if(!record.missing.some(m=>m.part===site))return 'Cette partie doit être manquante pour recevoir une prothèse.';
  const parent=BODY_PARTS[site].parent;
  if(!parent||partMissing(record,parent)||artificialPartCovering(record,parent))return 'Le parent naturel de cette partie doit être présent.';
  if(record.artificialParts?.some(p=>isWithinPart(p.part,site)||isWithinPart(site,p.part)))return 'Une prothèse occupe déjà cette partie ou son parent.';
  const checked={...record};reconcileMedicalDeath(checked);
  if(checked.death)return 'Cette personne est décédée.';
  return undefined;
}
/** Physiological commit only; caller owns consent, wood, two medicines,
 * anesthesia, surgeon skill, elapsed work, failure and physical reservations. */
export function installWoodenPart(record:MedicalRecord,part:unknown,kind:unknown):boolean {
  if(woodenPartInstallReason(record,part,kind)||!isWoodenPartSite(part)||!isWoodenPartKind(kind))return false;
  return commitArtificialPart(record,part,kind);
}
/** Same-site hediffs prevent returning a clean natural organ. */
export function cleanNaturalOrgan405(record:MedicalRecord,part:import('./body-definition.ts').BodyPartId):boolean {
  return !partMissing(record,part)&&!artificialPartCovering(record,part)&&!organHasAilment405(record,part);
}
export function organHasAilment405(record:MedicalRecord,part:import('./body-definition.ts').BodyPartId):boolean {
  return record.injuries.some(i=>i.part===part)||record.infections?.cases.some(i=>i.part===part)===true||record.animalAgeConditions?.cases.some(i=>i.part===part)===true||record.organDecay457?.some(i=>i.part===part)===true
    ||part==='liver'&&record.alcohol?.cirrhosis===true||chemicalDamageOffsets397(record).some(i=>i.part===part);
}
/** Industrial parts may replace a present root or its real missing marker.
 * The world transaction owns restitution of every displaced added root. */
export function artificialPartInstallReason(record:MedicalRecord|undefined,part:unknown,kind:unknown,version=0):string|undefined {
  // Primitive parts (wooden limbs, denture) restored a missing site only
  // (V210). Schema 574: Core installs them with Recipe_InstallArtificialBodyPart
  // like any prosthesis, a present natural part being replaced.
  if((isWoodenPartKind(kind)||kind==='denture')&&version<WOODEN_ON_PRESENT_SCHEMA_574)return woodenPartInstallReason(record,part,kind);
  if(!record||record.body!==undefined)return 'Cette prothèse est réservée à un corps humain.';
  if(record.death)return 'Cette personne est décédée.';
  if(!Number.isSafeInteger(record.tick)||record.tick<0)return 'Horloge médicale invalide.';
  if(!isArtificialPartKind(kind)||!isArtificialPartSite(part)||!ARTIFICIAL_PARTS[kind].sites.includes(part))return 'Cette prothèse ne correspond pas à cette partie du corps.';
  if(isNonReplacingImplant405(kind))return partMissing(record,part)||record.artificialParts?.some(p=>p.part===part&&p.kind===kind)?'La partie naturelle doit être présente et cet implant ne peut pas être posé deux fois.':undefined;
  const parent=BODY_PARTS[part].parent;
  if(!parent||partMissing(record,parent)||artificialPartCovering(record,parent))return 'Le parent naturel de cette partie doit être présent.';
  if(isOrgan405(kind)&&!partMissing(record,part)&&cleanNaturalOrgan405(record,part))return 'Cet organe naturel est sain.';
  if(record.artificialParts?.some(p=>p.part===part&&p.kind===kind)&&!record.injuries.some(i=>i.part===part)&&!record.infections?.cases.some(c=>c.part===part))return 'Cette même prothèse est déjà installée sans affection directe à remplacer.';
  const checked={...record};reconcileMedicalDeath(checked);if(checked.death)return 'Cette personne est décédée.';
  return undefined;
}
export function installArtificialPart(record:MedicalRecord,part:unknown,kind:unknown,version=0):boolean {
  if(artificialPartInstallReason(record,part,kind,version)||!isArtificialPartSite(part)||!isArtificialPartKind(kind))return false;
  if(isNonReplacingImplant405(kind)){
    (record.artificialParts??=[]).push({part,kind,installedAt:record.tick});
    record.artificialParts.sort((a,b)=>BODY_INDEX[a.part]-BODY_INDEX[b.part]);
    return true;
  }
  return commitArtificialPart(record,part,kind);
}
function commitArtificialPart(record:MedicalRecord,part:import('./artificial-parts-types.ts').ArtificialPartSite,kind:import('./artificial-parts-types.ts').ArtificialPartKind):boolean {
  record.injuries=record.injuries.filter(i=>!isWithinPart(i.part,part));
  record.missing=record.missing.filter(m=>!isWithinPart(m.part,part));
  removeInfectionsWithin(record,part);
  removeChemicalDamageWithin397(record,part);clearOrganDecayWithin457(record,part);
  if(isBionicItem383(kind)||isArchotechPart411(kind)||kind==='simple-prosthetic-heart'||kind==='cochlear-implant'||kind==='power-claw')removeAnimalConditionsWithin256(record,part,HUMAN_MODEL);
  if(kind==='bionic-stomach'&&record.parasites306?.['gut-worms']){delete record.parasites306['gut-worms'];if(!Object.keys(record.parasites306).length)delete record.parasites306;}
  if(kind==='bionic-spine'&&record.ageAilments?.includes('bad-back')){record.ageAilments=record.ageAilments.filter(a=>a!=='bad-back');if(!record.ageAilments.length)delete record.ageAilments;}
  if(isOrgan405(kind)){
    if(part==='liver'&&record.alcohol)delete record.alcohol.cirrhosis;
    removeAnimalConditionsWithin256(record,part,HUMAN_MODEL);
    record.artificialParts=record.artificialParts?.filter(p=>!isWithinPart(p.part,part));
    if(!record.artificialParts?.length)delete record.artificialParts;
    return true;
  }
  // Core AddedPart.PostAdd restores the root and makes its immediate natural
  // children missing. nonFresh suppresses artificial stumps without false dates.
  for(const child of HUMAN_BODY)if(child.parent===part)record.missing.push({part:child.id,bornAt:record.tick,nonFresh:true});
  const added=record.artificialParts??=[];for(let i=added.length-1;i>=0;i--)if(isWithinPart(added[i]!.part,part))added.splice(i,1);
  added.push({part,kind,installedAt:record.tick});
  added.sort((a,b)=>BODY_INDEX[a.part]-BODY_INDEX[b.part]);
  return true;
}
export function artificialPartRemovalReason273(record:MedicalRecord|undefined,part:unknown,kind?:unknown):string|undefined {
  if(!record||record.body!==undefined||record.death)return 'Aucune prothèse retirable sur un corps humain vivant.';
  if(kind==='joywire'||part==='torso')return 'Cet implant ne dispose pas d’une opération de retrait.';
  if(!isArtificialPartSite(part)||!record.artificialParts?.some(p=>p.part===part&&(kind===undefined||p.kind===kind)))return 'La prothèse installée a changé ou est absente.';
  const checked={...record};reconcileMedicalDeath(checked);return checked.death?'Cette personne est décédée.':undefined;
}
/** Physiology only. The caller must preflight and return the removed piece. */
export function removeArtificialPart273(record:MedicalRecord,part:unknown,kind?:unknown):boolean {
  if(artificialPartRemovalReason273(record,part,kind)||!isArtificialPartSite(part))return false;
  if(kind==='painstopper'){
    record.artificialParts=record.artificialParts!.filter(p=>p.kind!=='painstopper');
    if(!record.artificialParts.length)delete record.artificialParts;
    return true;
  }
  record.injuries=record.injuries.filter(i=>!isWithinPart(i.part,part));
  record.missing=record.missing.filter(m=>!isWithinPart(m.part,part));
  removeInfectionsWithin(record,part);
  removeChemicalDamageWithin397(record,part);clearOrganDecayWithin457(record,part);
  record.artificialParts=record.artificialParts!.filter(p=>!isWithinPart(p.part,part));if(!record.artificialParts.length)delete record.artificialParts;
  record.missing.push({part,bornAt:record.tick,nonFresh:true});return true;
}
