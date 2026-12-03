/** Core1.6.4871: OrganDecay / SeverityPerDay / DestroyOrgan. Human natural
 * Heart, Lung and Kidney only. Neither tending nor immunity changes it. */
import type {MedicalRecord} from './injury-types.ts';
import type {BodyPartId} from './body-definition.ts';
import {HUMAN_MODEL,medicalModel} from './body-model.ts';
import {partMissing,reconcileMedicalDeath} from './injury-state.ts';
import {artificialPartCovering} from './artificial-parts-rules.ts';
import {isWithinPart} from './injury-rules.ts';
import {removeInfectionsWithin} from './infection-state.ts';
import {removeAnimalConditionsWithin256} from './animal-age-condition-state-256.ts';
import {removeChemicalDamageWithin397} from './drug-complications-397.ts';
import {groupPawnInterval256} from './group-core-cadence-256.ts';
const F=Math.fround;
export const ORGAN_DECAY_PARTS457=['heart','left-lung','right-lung','left-kidney','right-kidney'] as const;
export type OrganDecayPart457=typeof ORGAN_DECAY_PARTS457[number];
export interface OrganDecay457 {part:OrganDecayPart457;severity:number;perDay:number;bornAt:number}
const NO_EFFECTS457=Object.freeze({pain:0,partOffsets:Object.freeze([] as {part:BodyPartId;offset:number}[])});
export const isOrganDecayPart457=(v:unknown):v is OrganDecayPart457=>typeof v==='string'&&(ORGAN_DECAY_PARTS457 as readonly string[]).includes(v);
export function eligibleOrganDecayParts457(record:MedicalRecord):OrganDecayPart457[] {
 if(record.body||record.death)return [];
 return ORGAN_DECAY_PARTS457.filter(part=>!partMissing(record,part)&&!artificialPartCovering(record,part)&&!record.organDecay457?.some(c=>c.part===part));
}
/** HediffGiverUtility weights the actual remaining body parts by coverage. */
export function acquireOrganDecay457(record:MedicalRecord,draw:()=>number):boolean {
 const parts=eligibleOrganDecayParts457(record);if(!parts.length)return false;
 let ticket=draw()*parts.reduce((n,p)=>n+HUMAN_MODEL.byId[p].coverage,0),part=parts.at(-1)!;
 for(const p of parts){ticket-=HUMAN_MODEL.byId[p].coverage;if(ticket<0){part=p;break;}}
 const perDay=F(F(draw()*F(F(.0334)-F(.0166)))+F(.0166));
 (record.organDecay457??=[]).push({part,severity:F(.001),perDay,bornAt:record.tick});return true;
}
export function clearOrganDecayWithin457(record:MedicalRecord,part:BodyPartId):void {
 if(!record.organDecay457)return;
 record.organDecay457=record.organDecay457.filter(c=>!isWithinPart(c.part,part,medicalModel(record)));
 if(!record.organDecay457.length)delete record.organDecay457;
}
export function organDecayEffects457(record:MedicalRecord){
 if(!record.organDecay457?.length)return NO_EFFECTS457;
 let pain=0;const partOffsets:{part:BodyPartId;offset:number}[]=[];
 for(const c of record.organDecay457??[]){const stage=c.severity>=F(.6)?3:c.severity>=F(.4)?2:c.severity>=F(.2)?1:0;
  pain=F(pain+F([.05,.1,.15,.25][stage]!));partOffsets.push({part:c.part,offset:F([-.1,-.25,-.5,-.75][stage]!)});
 }return {pain,partOffsets};
}
/** The native organ loss transaction preserves the actual MissingPart owner;
 * no violent injury, scar, infection roll, parent damage or loot is invented.
 * The separate Core corpse-only Decayed injury label is not represented. */
function destroyOrgan(record:MedicalRecord,part:OrganDecayPart457):void {
 clearOrganDecayWithin457(record,part);removeInfectionsWithin(record,part);removeChemicalDamageWithin397(record,part);removeAnimalConditionsWithin256(record,part,medicalModel(record));
 record.injuries=record.injuries.filter(i=>!isWithinPart(i.part,part,medicalModel(record)));
 record.missing=record.missing.filter(m=>!isWithinPart(m.part,part,medicalModel(record)));
 record.missing.push({part,bornAt:record.tick});reconcileMedicalDeath(record);
}
/** Called on the owner's genuine consecutive Core frontier. SeverityPerDay
 * hashes every200 Core ticks; DestroyOrgan runs before that adjustment. */
export function advanceOrganDecayCore457(record:MedicalRecord,actorId:number,atCore:number,civilCore:number):void {
 if(!record.organDecay457||record.death)return;
 if(record.body||!Number.isSafeInteger(atCore)||atCore<=(record.tick-1)*10||atCore>record.tick*10)throw Error('Organ decay requires the actual human clinical frontier');
 const hash=groupPawnInterval256(actorId,civilCore,200,1);
 for(const c of [...record.organDecay457]){
  if(record.death)return;
  if(c.severity>=1){destroyOrgan(record,c.part);continue;}
  if(hash)c.severity=Math.min(1,F(c.severity+F(c.perDay*F(.0033333334))));
  // Heart is the sole lethalSeverity organ. Core's death notification runs
  // the same decay effect immediately, before the next health interval.
  if(c.part==='heart'&&c.severity>=1)destroyOrgan(record,c.part);
 }
}
export function validOrganDecay457(record:MedicalRecord,version:number):boolean {
 const field=Object.getOwnPropertyDescriptor(record,'organDecay457');
 if(!field)return !('organDecay457'in record);
 if(!field.enumerable||!Object.hasOwn(field,'value'))return false;
 const values=record.organDecay457;
 if(version<457||record.body||!Array.isArray(values)||values.length<1||values.length>5)return false;
 const parts=new Set<string>();
 for(const c of values){
  if(!c||Object.getPrototypeOf(c)!==Object.prototype||Reflect.ownKeys(c).length!==4||!['part','severity','perDay','bornAt'].every(k=>{const d=Object.getOwnPropertyDescriptor(c,k);return !!d&&d.enumerable&&Object.hasOwn(d,'value');})
   ||!isOrganDecayPart457(c.part)||parts.has(c.part)||partMissing(record,c.part)||artificialPartCovering(record,c.part)
   ||!Number.isSafeInteger(c.bornAt)||c.bornAt<0||c.bornAt>record.tick
   ||!Number.isFinite(c.severity)||F(c.severity)!==c.severity||c.severity<F(.001)||c.severity>1
   ||!Number.isFinite(c.perDay)||F(c.perDay)!==c.perDay||c.perDay<F(.0166)||c.perDay>F(.0334))return false;
  parts.add(c.part);
 }return true;
}
