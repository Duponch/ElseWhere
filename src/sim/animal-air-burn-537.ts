import {animalPartId256} from './animal-anatomy-v256.ts';
import {CORE_ANIMAL_BODIES_256,type AnimalBodyDef256} from './animal-anatomy-data-v256.ts';
import {animalThermalProfile466} from './animal-thermal-v466.ts';
import type {BodyPartId} from './body-definition.ts';
import {medicalModel} from './body-model.ts';
import {groupHashOffset256} from './group-core-cadence-256.ts';
import {HEAT_EXCESS_POINTS} from './heat-severity.ts';
import {addResolvedInjury,medicalStatus,partMissing,remainingPartHealth} from './injury-state.ts';
import {HP_UNIT} from './injury-rules.ts';
import type {MedicalRandom,MedicalRecord} from './injury-types.ts';
import {nativeAnimalAnatomy256} from './native-animal-anatomy-256.ts';
import {naturalArmor321,naturalArmorProtection321} from './natural-armor-321.ts';
import type {WildAnimal} from './wildlife-state.ts';

export const ANIMAL_AIR_BURN_SCHEMA_537=537;
const single=Math.fround;

/** Call only on the already admitted hash60 opportunity. Mono uses signed
 * integer addition, then division toward zero before taking the remainder. */
export function animalAirBurnOverage537(a:WildAnimal,core:number,air:number):number {
 const profile=animalThermalProfile466(a);
 if(!profile||Math.trunc(((((core|0)+groupHashOffset256(a.id))|0)/60))%7!==0)return 0;
 return Math.max(0,single(single(air)-single(single(profile.max)+150)));
}

function burnMagnitude(overage:number,random:MedicalRandom):number {
 let adjusted=HEAT_EXCESS_POINTS.at(-1)![1] as number;
 for(let index=1;index<HEAT_EXCESS_POINTS.length;index++){
  const [rightX,rightY]=HEAT_EXCESS_POINTS[index]!;
  if(overage>rightX)continue;
  const [leftX,leftY]=HEAT_EXCESS_POINTS[index-1]!;
  const fraction=single(single(overage-leftX)/(rightX-leftX));
  adjusted=single(leftY+single((rightY-leftY)*fraction));
  break;
 }
 const amount=single(adjusted*single(.06));
 return Math.max(3,Math.floor(amount)+Number(random()<amount%1));
}

type BurnPart={part:BodyPartId;weight:number};
const externalParts=new Map<AnimalBodyDef256,readonly BurnPart[]>();
function externalCoverage(body:AnimalBodyDef256):readonly BurnPart[] {
 const cached=externalParts.get(body);
 if(cached)return cached;
 const rows=CORE_ANIMAL_BODIES_256[body],withChildren:number[]=[],local=rows.map(()=>1);
 for(const row of rows){
  const fraction=single(row.coverage);
  withChildren[row.index]=row.parent===null?1:single(withChildren[row.parent]!*fraction);
  if(row.parent!==null)local[row.parent]=single(local[row.parent]!-fraction);
 }
 const parts=rows.filter(row=>row.depth==='outside').map(row=>({
  part:animalPartId256(body,row.index),weight:local[row.index]!<.00001?0:single(withChildren[row.index]!*local[row.index]!),
 }));
 externalParts.set(body,parts);
 return parts;
}

function chooseExternalPart(record:MedicalRecord,parts:readonly BurnPart[],random:MedicalRandom):BodyPartId|undefined {
 let selected:BurnPart|undefined,total=0;
 for(const candidate of parts){
  if(partMissing(record,candidate.part)||(!selected&&candidate.weight<=0))continue;
  const next=single(total+candidate.weight);
  // After the first positive part the Core enumerable draws even for zero weights.
  if(!selected||single(random()*next)>=total)selected=candidate;
  total=next;
 }
 return selected?.part;
}

/** Burn uses Heat armor and exposed parts, without attaching a Fire thing.
 * The caller owns a private record and random stream until death is admitted. */
export function resolveAnimalAirBurn537(a:WildAnimal,record:MedicalRecord,overage:number,random:MedicalRandom):void {
 const amount=burnMagnitude(overage,random);
 random(); // The unoriented damage packet draws its angle before the part.
 const parts=externalCoverage(nativeAnimalAnatomy256(a.species).body),part=chooseExternalPart(record,parts,random);
 if(!part)return;
 const model=medicalModel(record),armor=naturalArmor321(a);
 const protect=armor?.heat?naturalArmorProtection321(armor,'heat',0,random):undefined;
 const before=a.state==='downed'?'downed':medicalStatus(record);
 const apply=(part:BodyPartId)=>{
  let damage=protect?.(part,amount).amount??amount;
  const definition=model.byId[part];
  if(!damage||definition.conceptual)return;
  const hp=remainingPartHealth(record,part)/HP_UNIT;
  if(definition.depth==='outside'&&definition.parent!==null&&damage>=hp){
   const chance=single(single(single(damage-hp)/definition.hp)/single(.7));
   if(chance<=0||(chance<1&&random()>=chance))damage=hp-1;
  }
  if(damage>0)addResolvedInjury(record,part,'burn',damage*HP_UNIT,random);
 };
 apply(part);
 const parent=model.byId[part].parent;
 if(!record.death&&parent!==null&&amount>=10&&model.healthScale<=single(.5001)
  &&model.coverage[model.index[parent]]!>0&&remainingPartHealth(record,parent)>0)apply(parent);
 if(!a.domestic&&before==='mobile'&&medicalStatus(record)==='downed'&&random()<.5)record.death={tick:record.tick,cause:'downed'};
}
