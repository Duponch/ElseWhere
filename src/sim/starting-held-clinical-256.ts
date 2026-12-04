import type {MedicalRecord} from './injury-types.ts';
/** Actual generated initial owners have not been in any ticking ThingOwner.
 * Rebase the existing initial dossier at its first real Spawn; no elapsed
 * interval, healing, tend, birthday or disappearance draw is manufactured. */
export function prepareStartingHeldClinicalResume256(record:MedicalRecord|undefined,atTick:number,nativeStarter=false):MedicalRecord|undefined {
 if(!Number.isSafeInteger(atTick)||atTick<0)throw Error('Invalid actual starting spawn clock');if(!record)return;
 const keys=['tick','nextInjuryId','injuries','missing','bloodLoss','body','animalBirthTick','animalGrowth','ageAilments','animalAgeConditions','cryptosleepSickness'];
 if(nativeStarter)keys.push('humanHealthScale','wimp362','artificialParts','alcohol','ambrosia382','drugs395');
 if(record.tick!==0||Reflect.ownKeys(record).some(k=>typeof k!=='string'||!keys.includes(k)))throw Error('Initial held dossier has an unrepresented acquired clinical clock');
 if(record.injuries.some(i=>i.bornAt!==0||i.infection||i.tended!==undefined)||record.missing.some(i=>i.bornAt!==0||i.tended!==undefined)
  ||record.animalAgeConditions?.cases.some(c=>c.bornAt!==0||c.ageCore!==0)||record.cryptosleepSickness?.vomit)throw Error('Initial holder was advanced or treated before Spawn');
 if(nativeStarter&&(record.artificialParts?.some(part=>part.installedAt!==0)
  ||record.alcohol&&(record.alcohol.bornAt!==0||record.alcohol.lastDoseTick!==null||record.alcohol.high!==0||record.alcohol.hangover!==0||record.alcohol.vomit||record.alcohol.vomitRequestedAt!==undefined||record.alcohol.bingeRequestedAt!==undefined)
  ||record.ambrosia382&&(record.ambrosia382.high||record.ambrosia382.take383||[record.ambrosia382.tolerance,record.ambrosia382.addiction].some(hediff=>hediff&&(hediff.bornAtCore!==0||hediff.ageCore!==0)))
  ||record.drugs395&&(record.drugs395.highs||record.drugs395.taken||record.drugs395.overdose!==undefined||record.drugs395.luciferiumHealLeft397!==undefined)))
   throw Error('Initial held Human carried an acquired clinical timestamp');
 const next=structuredClone(record);next.tick=atTick;
 for(const injury of next.injuries)injury.bornAt=atTick;for(const missing of next.missing)missing.bornAt=atTick;
 for(const condition of next.animalAgeConditions?.cases??[])condition.bornAt=atTick;
 if(nativeStarter){
  for(const part of next.artificialParts??[])part.installedAt=atTick;
  if(next.alcohol)next.alcohol.bornAt=atTick;
  if(next.ambrosia382?.tolerance)next.ambrosia382.tolerance.bornAtCore=atTick*10;
  if(next.ambrosia382?.addiction)next.ambrosia382.addiction.bornAtCore=atTick*10;
 }
 if(next.animalBirthTick!==undefined){next.animalBirthTick+=atTick;if(!Number.isSafeInteger(next.animalBirthTick))throw Error('Initial animal birth clock exhausted');}
 return next;
}
