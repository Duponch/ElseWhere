import {animalConditionMtbEvent256} from './animal-age-condition-runtime-256.ts';
import {animalClinicalRandom256} from './animal-condition-medical-frontier-256.ts';
import {tryApplyAnimalAgeCondition256} from './animal-birthday-application-256.ts';
import {medicalModel} from './body-model.ts';
import type {BodyPartId} from './body-definition.ts';
import type {DrugClinical395} from './drug-clinical-395.ts';
import type {MedicalRandom,MedicalRecord} from './injury-types.ts';

const f=Math.fround;
const damage={brain:1,'left-kidney':2,'right-kidney':4} as const;
type DamagePart=keyof typeof damage;
const parts=Object.keys(damage) as DamagePart[];
const offsets=Array.from({length:8},(_,mask)=>parts.filter(part=>mask&damage[part]).map(part=>({part,offset:part==='brain'?-.5:-.8})));
const lungs=['left-lung','right-lung'] as const;

export function chemicalDamageOffsets397(record:MedicalRecord):readonly {part:DamagePart;offset:number}[] {
  const mask=record.drugs395?.chemicalDamage397??0;
  return offsets[record.alcohol?.brainDamage?mask&~damage.brain:mask]!;
}

export function recordChemicalDamage397(record:MedicalRecord,def:string,part:BodyPartId|undefined):boolean {
  if(part==='brain'?def!=='ChemicalDamageModerate':def!=='ChemicalDamageSevere'||part!=='left-kidney'&&part!=='right-kidney')return false;
  if(!part)return false;
  const state=record.drugs395??={};state.chemicalDamage397=(state.chemicalDamage397??0)|damage[part as DamagePart];
  return true;
}

export function removeChemicalDamageWithin397(record:MedicalRecord,removed:BodyPartId):void {
  const state=record.drugs395;
  if(!state?.chemicalDamage397)return;
  const model=medicalModel(record);
  let mask=state.chemicalDamage397;
  for(const part of parts)if(mask&damage[part]){
    for(let id:BodyPartId|null=part;id!==null;id=model.byId[id]?.parent??null)if(id===removed){mask&=~damage[part];break;}
  }
  if(mask)state.chemicalDamage397=mask;else delete state.chemicalDamage397;
  if(!Object.keys(state).length)delete record.drugs395;
}

export function hasChronicDrugRisk397(state:DrugClinical395):boolean {
  const t=state.tolerance;
  return !!t&&((t.smokeleaf??0)>f(.36)||(t.psychite??0)>f(.45)||(t['go-juice']??0)>f(.45)||(t['wake-up']??0)>f(.45));
}

/** HediffGiver_RandomDrugEffect samples the curve once per 60-Core interval.
 * The first point is a strict eligibility boundary, even with a zero draw. */
export function advanceChronicDrugRisk397(record:MedicalRecord,state:DrugClinical395,draw:MedicalRandom):void {
  const t=state.tolerance;
  if(!t)return;
  const random=animalClinicalRandom256(draw);
  const roll=(severity:number|undefined,threshold:number,knee:number,mid:number,last:number)=>{
    const value=severity??0,lo=f(threshold),bend=f(knee);
    if(value<=lo)return false;
    const days=value<bend?99999+(mid-99999)*((value-lo)/(bend-lo)):mid+(last-mid)*((value-bend)/(1-bend));
    return animalConditionMtbEvent256(f(days),60,random);
  };
  const apply=(candidates:readonly DamagePart[],def:string)=>{
    const model=medicalModel(record),owned=state.chemicalDamage397??0;
    const eligible=candidates.filter(part=>{
      if(!model.byId[part]||(owned&damage[part])||part==='brain'&&record.alcohol?.brainDamage)return false;
      for(let id:BodyPartId|null=part;id!==null;id=model.byId[id]?.parent??null)
        if(record.missing.some(p=>p.part===id)||record.artificialParts?.some(p=>p.part===id))return false;
      return true;
    });
    if(!eligible.length)return;
    const part=eligible.length===1?eligible[0]!:eligible[random.integer(0,eligible.length)]!;
    random.value(); // Hediff.PostMake initializes its own RNG seed.
    recordChemicalDamage397(record,def,part);
  };
  if(roll(t['go-juice'],.45,.5,120,90))apply(['brain'],'ChemicalDamageModerate');
  if(roll(t.psychite,.45,.5,180,135))apply(['left-kidney','right-kidney'],'ChemicalDamageSevere');
  if(roll(t.smokeleaf,.45,.5,180,135))tryApplyAnimalAgeCondition256(record,'Asthma',random);
  if(roll(t.smokeleaf,.36,.4,180,135))tryApplyAnimalAgeCondition256(record,'Carcinoma',random,undefined,lungs);
  if(roll(t['wake-up'],.45,.5,180,135))apply(['left-kidney','right-kidney'],'ChemicalDamageSevere');
}
