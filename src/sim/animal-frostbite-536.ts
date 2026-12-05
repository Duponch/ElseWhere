import {animalPartFact256,animalPartId256} from './animal-anatomy-v256.ts';
import {CORE_ANIMAL_BODIES_256} from './animal-anatomy-data-v256.ts';
import {isAnimalSpecies} from './animal-species.ts';
import type {BodyPartId} from './body-definition.ts';
import {HEAT_UNIT} from './heat-severity.ts';
import {isInsectColdSpecies534} from './insect-cold-534.ts';
import {addAnimalFrostbiteInjury536,partMissing} from './injury-state.ts';
import {HP_UNIT} from './injury-rules.ts';
import type {MedicalRandom,MedicalRecord} from './injury-types.ts';
import {nativeAnimalAnatomy256} from './native-animal-anatomy-256.ts';

export const ANIMAL_FROSTBITE_SCHEMA_536=536;

export function animalFrostbitePart536(species:MedicalRecord['body'],part:BodyPartId):boolean {
 if(!isAnimalSpecies(species)||isInsectColdSpecies534(species))return false;
 return (animalPartFact256(nativeAnimalAnatomy256(species).body,part)?.frostbiteVulnerability??0)>0;
}

/** Evaluated after the existing exposure has advanced, on spawned animals only. */
export function frostbiteOpportunity536(previous:number,next:number,air:number,comfortableMin:number,mapHeld:boolean):boolean {
 return previous>0&&mapHeld&&Math.fround(air)<0&&Math.fround(air)<=Math.fround(comfortableMin)
  &&Math.fround(next/HEAT_UNIT)>Math.fround(.37);
}

export function resolveAnimalFrostbite536(record:MedicalRecord,random:MedicalRandom):void {
 if(random()>=Math.fround(Math.fround(.025)*Math.fround(record.hypothermia!/HEAT_UNIT)))return;
 if(!isAnimalSpecies(record.body))return;
 const {body}=nativeAnimalAnatomy256(record.body);
 let weight=0;
 let selected:{part:BodyPartId;rawHp:number}|undefined;
 for(const row of CORE_ANIMAL_BODIES_256[body]){
  if(!(row.frostbiteVulnerability>0))continue;
  const part=animalPartId256(body,row.index);
  if(partMissing(record,part))continue;
  const total=Math.fround(weight+Math.fround(row.frostbiteVulnerability));
  // The Core enumerable keeps a weighted reservoir, starting with no draw.
  if(!selected||Math.fround(random()*total)>=weight)selected={part,rawHp:row.hp};
  weight=total;
 }
 if(!selected)return;
 random(); // The unoriented damage packet draws its angle before admission.
 addAnimalFrostbiteInjury536(record,selected.part,Math.ceil(selected.rawHp*.5)*HP_UNIT,random);
}
