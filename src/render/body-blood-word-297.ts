import type { BodyPartId } from '../sim/body-definition';
import { medicalModel } from '../sim/body-model';
import { FRESH_MISSING_TICKS,HP_UNIT, INJURY_RULES, injuryPartRules, isWithinPart } from '../sim/injury-rules';
import type { MedicalRecord } from '../sim/injury-types';
export function bodyBloodRegion(part:BodyPartId,animal=false):number {
  if(animal){
    if(part.includes('-front-'))return part.startsWith('left-')?2:3;
    if(part.includes('-rear-'))return part.startsWith('left-')?4:5;
  }else{
    if(/-(arm|shoulder|clavicle|humerus|radius|hand|finger)$/.test(part))return part.startsWith('left-')?2:3;
    if(/-(leg|femur|tibia|foot|toe)$/.test(part))return part.startsWith('left-')?4:5;
  }
  return /^(head|neck|skull|brain|jaw|nose|tongue)$/.test(part)||/-(eye|ear)$/.test(part)?1:0;
}
export function bodyBloodWord(record:MedicalRecord|undefined,absent?:(part:BodyPartId)=>boolean):number {
  if(!record)return 0;
  const model=medicalModel(record);
  if(!record.injuries.length&&!record.missing.length)return 0;
  const regions=[0,0,0,0,0,0],rules=injuryPartRules(model);
  for(const injury of record.injuries){
    if(injury.severity<=0||injury.scar?.pain!==undefined||!model.byId[injury.part]||model.byId[injury.part].depth!=='outside'
      ||INJURY_RULES[injury.kind].bleedUnits===0||rules[injury.part].bleed===0
      ||absent?.(injury.part)||record.missing.some(m=>isWithinPart(injury.part,m.part,model)))continue;
    const region=bodyBloodRegion(injury.part,!!record.body);
    regions[region]=Math.max(regions[region]!,Math.min(3,Math.max(1,Math.ceil(injury.severity/(4*HP_UNIT*model.healthScale)))));
  }
  // A stump stains the parent silhouette, never the missing limb itself.
  for(const missing of record.missing){
    const part=model.byId[missing.part];
    if(!part||part.depth!=='outside'||rules[missing.part].bleed===0||record.tick-missing.bornAt>=FRESH_MISSING_TICKS)continue;
    const parent=part.parent;
    if(parent&&!absent?.(parent))regions[bodyBloodRegion(parent,!!record.body)]=Math.max(regions[bodyBloodRegion(parent,!!record.body)]!,2);
  }
  return regions.reduce((word,value,region)=>word+value*4**region,0);
}
