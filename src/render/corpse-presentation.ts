import {nativeAnimalAnatomy256} from '../sim/native-animal-anatomy-256';
import {CORE_ANIMAL_BODIES_256} from '../sim/animal-anatomy-data-v256';
import {animalPartId256} from '../sim/animal-anatomy-v256';
import {isAnimalSpecies256} from '../sim/animal-core-v256';
import {animalVisualParts256} from './animal-visual-parts-v256';
import type { BodyPartId } from '../sim/body-definition';
import type { CorpseState } from '../sim/corpses';
import { medicalModel,modelHasPart,type BodyModel } from '../sim/body-model';

export type CorpseStage='fresh'|'rotting'|'desiccated';
/** At most 23 exact bits fit in a float32 cargo word. Anatomical absence is
 * derived at snapshot adoption, never stored or searched during a frame. */
const visualParts:readonly BodyPartId[]=['torso','neck','head','jaw','nose','left-eye','right-eye','left-ear','right-ear','tail',
  'left-front-leg','right-front-leg','left-rear-leg','right-rear-leg',
  'left-front-paw','right-front-paw','left-rear-paw','right-rear-paw',
  'left-front-hoof','right-front-hoof','left-rear-hoof','right-rear-hoof','hump'];
/** Existing seven graphical meshes retain their stable bit layout. Only a
 * prospective clinical record maps those slots to its native anatomical IDs. */
function nativeOriginalVisualPart256(corpse:CorpseState,part:BodyPartId):BodyPartId {
 if(corpse.health.animalGrowth===undefined||isAnimalSpecies256(corpse.species))return part;
 const match=/^(left|right)-(front|rear)-(leg|paw|hoof)$/.exec(part);if(!match)return part;
 const body=nativeAnimalAnatomy256(corpse.species).body,rows=CORE_ANIMAL_BODIES_256[body],legs=rows.filter(row=>row.defId==='Leg'),index=(match[2]==='rear'?2:0)+(match[1]==='right'?1:0),leg=legs[index];
 if(!leg)throw Error('Missing native quadruped graphical limb');
 const row=match[3]==='leg'?leg:rows.find(row=>row.parent===leg.index&&row.defId===(match[3]==='paw'?'Paw':'Hoof'));
 return row?animalPartId256(body,row.index):part;
}
interface VisualAbsences {readonly base:number;readonly lost:ReadonlyMap<BodyPartId,number>}
const legacyVisualMasks=new WeakMap<BodyModel,Map<CorpseState['species'],VisualAbsences>>();
const grownVisualMasks=new WeakMap<BodyModel,Map<CorpseState['species'],VisualAbsences>>();
function visualAbsences(corpse:CorpseState):VisualAbsences {
 const model=medicalModel(corpse.health),cache=corpse.health.animalGrowth===undefined?legacyVisualMasks:grownVisualMasks;
 let species=cache.get(model);if(!species){species=new Map();cache.set(model,species);}
 const held=species.get(corpse.species);if(held)return held;
 const lost=new Map<BodyPartId,number>();let base=0;
 (animalVisualParts256(corpse.species)??visualParts).forEach((part,index)=>{
  const clinical=nativeOriginalVisualPart256(corpse,part),bit=2**index;
  if(!modelHasPart(model,clinical)){base|=bit;return;}
  for(let root:BodyPartId|null=clinical;root!==null;root=model.byId[root].parent)lost.set(root,(lost.get(root)??0)|bit);
 });
 const value={base,lost};species.set(corpse.species,value);return value;
}
export function corpseVisualMask(corpse:CorpseState,absent?:(part:BodyPartId)=>boolean):number {
 if(absent)return (animalVisualParts256(corpse.species)??visualParts).reduce((mask,part,index)=>mask+(absent(nativeOriginalVisualPart256(corpse,part))?2**index:0),0);
 // Only the immutable anatomy is prepared. Missing and consumed parts are
 // read from the actual record, including edits within the same macro-tic.
 const {base,lost}=visualAbsences(corpse);let mask=base;
 for(const part of corpse.health.missing)mask|=lost.get(part.part)??0;
 for(const part of corpse.consumedParts??[])mask|=lost.get(part.part)??0;
 return mask;
}
export const corpseVisualPartBit=(part:BodyPartId,species?:string):number=>{const index=(species?animalVisualParts256(species)??visualParts:visualParts).indexOf(part);return index<0?0:2**index;};
