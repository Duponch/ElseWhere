import {isNonReplacingImplant405,isOrgan405} from './medical-parts-405.ts';
import {isSchema273OrLater} from './schema-compatibility-257.ts';
import {isSchema256Or257} from './schema-compatibility-257.ts';
/** Prospective direct tumor loss reuses MissingPart, never an installed prosthesis. */
import {HUMAN_MODEL,modelHasPart,medicalModel} from './body-model.ts';
import {isWithinPart} from './injury-rules.ts';
import {ARTIFICIAL_PARTS,artificialPartAvailable273,isArtificialPartSite,isWoodenPartSite} from './artificial-parts-rules.ts';
import {validHumanHealthScaleHeader256} from './native-human-clinical-scale-256.ts';
import type {ArtificialPart} from './artificial-parts-types.ts';
import type {MedicalRecord} from './injury-types.ts';

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const dense=(v:unknown[])=>Object.keys(v).length===v.length&&Object.keys(v).every((key,index)=>key===String(index));

/** Called after ordinary injury/missing shapes, before physiological replay.
 * Added roots are present; their direct biological children remain absent. */
export function validArtificialParts(record:MedicalRecord,version:number,human=true):boolean {
  const raw=record as unknown as Record<string,unknown>,value=raw.artificialParts;
  if(Object.hasOwn(raw,'artificialParts')&&(version<210||!human||!Array.isArray(value)||!value.length||value.length>(version>=405?17:version>=383?12:4)||!dense(value)))return false;
  const parts:ArtificialPart[]=value===undefined?[]:value as ArtificialPart[];
  const nativeHuman=isSchema256Or257(version)&&human&&Object.hasOwn(raw,'humanHealthScale')&&validHumanHealthScaleHeader256(raw,version);
  if(parts.length&&record.infections!==undefined&&(!object(record.infections)||!Array.isArray(record.infections.cases)))return false;
  const sites=new Set<string>();
  for(const part of parts){
    if(!object(part)||Reflect.ownKeys(part).length!==3||Object.keys(part).some(k=>!['part','kind','installedAt'].includes(k))
      ||!artificialPartAvailable273(part.kind,version)||!isArtificialPartSite(part.part)||!ARTIFICIAL_PARTS[part.kind].sites.includes(part.part)
      ||!integer(part.installedAt,0,record.tick)||isOrgan405(part.kind))return false;
    const site=isNonReplacingImplant405(part.kind)?part.kind:part.part;
    if(sites.has(site))return false;
    sites.add(site);
    if(isNonReplacingImplant405(part.kind)){
      if(record.missing.some(m=>isWithinPart(part.part,m.part,HUMAN_MODEL)))return false;
      continue;
    }
    if(part.kind==='bionic-stomach'&&record.parasites306?.['gut-worms']||part.kind==='bionic-spine'&&record.ageAilments?.includes('bad-back'))return false;
    if(parts.some(other=>other!==part&&(!object(other)||!isArtificialPartSite(other.part)
      ||!isNonReplacingImplant405(other.kind)&&(isWithinPart(part.part,other.part,HUMAN_MODEL)||isWithinPart(other.part,part.part,HUMAN_MODEL))))
      ||record.missing.some(m=>isWithinPart(part.part,m.part,HUMAN_MODEL))
      ||record.injuries.some(i=>i.part===part.part?Object.hasOwn(i,'scar')||Object.hasOwn(i,'infection'):isWithinPart(i.part,part.part,HUMAN_MODEL))
      ||record.infections?.cases.some(i=>!object(i)||i.part!==null&&(!modelHasPart(HUMAN_MODEL,i.part)||isWithinPart(i.part,part.part,HUMAN_MODEL))))return false;
    for(const child of HUMAN_MODEL.parts.filter(p=>p.parent===part.part)){
      const marker=record.missing.find(m=>m.part===child.id);
      if(!marker||marker.nonFresh!==true||marker.bornAt!==part.installedAt||Object.hasOwn(marker,'tended'))return false;
    }
  }
  for(const marker of record.missing){
    if(!Object.hasOwn(marker,'nonFresh'))continue;
    if(version>=256&&(nativeHuman||record.animalAgeConditions||!human&&record.body&&medicalModel(record).byId[marker.part]?.nativeDefId)){const d=Object.getOwnPropertyDescriptor(marker,'nonFresh');if(!d||!Object.hasOwn(d,'value')||d.enumerable!==true||d.value!==true||Object.hasOwn(marker,'tended'))return false;continue;}
    if(version<210||!human||marker.nonFresh!==true||Object.hasOwn(marker,'tended'))return false;
    const parent=parts.find(p=>HUMAN_MODEL.byId[marker.part]?.parent===p.part);
    if(parent?marker.bornAt!==parent.installedAt:!(isWoodenPartSite(marker.part)||isSchema273OrLater(version)&&['left-shoulder','right-shoulder'].includes(marker.part)||version>=383&&isArtificialPartSite(marker.part))||parts.some(p=>isWithinPart(marker.part,p.part,HUMAN_MODEL)))return false;
  }
  return true;
}

/** Sparse new-domain detection also catches explicit undefined/future fields. */
export function hasArtificialPartData(record:unknown):boolean {
  return object(record)&&(Object.hasOwn(record,'artificialParts')
    ||Array.isArray(record.missing)&&record.missing.some(m=>object(m)&&Object.hasOwn(m,'nonFresh')));
}
