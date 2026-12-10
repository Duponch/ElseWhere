/** Schema 570: a human corpse is food like any flesh corpse (Core 1.6.4871,
 * ThingDefGenerator_Corpses: Corpse_Human is DesperateOnly, tasteThought
 * AteCorpse; FoodUtility.GetBodyPartNutrition; Corpse.Ingested).
 * - nutrition is the corpse's 5.2 × body size, shared by the natural parts
 *   still present (missing, artificial and already eaten parts give nothing);
 * - one outside body part per bite, the one closest to the wanted nutrition;
 *   the torso consumes the whole body (Corpse.PostCorpseDestroy destroys the
 *   person's equipment, apparel and inventory);
 * - the eaten parts stay on the person's terminal body record, the same
 *   collection an imported Core corpse already carries (consumedParts382).
 * Animal corpses keep their own record (CorpseState.consumedParts). */
import {HUMAN_MODEL} from './body-model.ts';
import {isWithinPart} from './injury-rules.ts';
import {artificialPartCovering} from './artificial-parts-rules.ts';
import {corpseFresh,corpseStage} from './corpses.ts';
import {corpsePartNutrition,selectCorpsePart,projectCorpseConsumption,humanConsumedPartAbsent382,validConsumedParts382,type ConsumedPart} from './corpse-anatomy.ts';
import {corpsePawn,destroyHumanCorpse,humanCorpse} from './human-corpses.ts';
import {planAnimalBodyRetirement256} from './animal-body-retirement-256.ts';
import {splicePileEntries} from './pile-identity-directory.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import type {BodyPartId} from './body-definition.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

export const HUMAN_CORPSE_FOOD_SCHEMA_570=570;

/** Same body size as human butchery: a 0.9 health scale is the smaller body. */
const humanBodySize570=(person:Pawn):number=>person.health?.humanHealthScale===Math.fround(.9)?.8:1;
function humanAbsent570(person:Pawn,part:BodyPartId):boolean {
 const health=person.health!;
 return health.missing.some(m=>isWithinPart(part,m.part))||!!artificialPartCovering(health,part)||humanConsumedPartAbsent382(person,part);
}
function humanCoverage570(person:Pawn,part:BodyPartId):number {
 if(humanAbsent570(person,part))return 0;
 return HUMAN_MODEL.parts.reduce((sum,p,index)=>sum+(isWithinPart(p.id,part)&&!humanAbsent570(person,p.id)?HUMAN_MODEL.coverage[index]!:0),0);
}
export function humanCorpsePartNutrition570(person:Pawn,part:BodyPartId):number {
 return 5.2*humanBodySize570(person)*humanCoverage570(person,part);
}
/** The dead person behind a human corpse pile, if its body record is whole. */
export function humanCorpsePerson570(world:World,pile:MaterialPile):Pawn|undefined {
 if(world.schemaVersion<HUMAN_CORPSE_FOOD_SCHEMA_570||!humanCorpse(pile))return;
 const person=corpsePawn(world,pile);
 return person&&person.state==='dead'&&person.health?.death&&person.body?.pileId===pile.id&&person.body.lostAt===undefined?person:undefined;
}
/** A fresh corpse (animal, or human from 570) with something left to eat. */
export function edibleCorpse570(world:World,pile:MaterialPile):boolean {
 if(pile.kind!=='corpse')return false;
 if(pile.corpse)return pile.item!=='human-corpse'&&corpseFresh(pile,world.tick)&&corpsePartNutrition(pile.corpse,'torso')>.001;
 const person=humanCorpsePerson570(world,pile);
 return !!person&&corpseStage(pile,world.tick)==='fresh'&&humanCorpsePartNutrition570(person,'torso')>.001;
}
export interface CorpseBite570 {part:BodyPartId;nutrition:number;consumesWhole:boolean;consumedParts?:ConsumedPart[]}
/** Core's nearest-nutrition part, without RNG, and the resulting record. */
export function planCorpseBite570(world:World,pile:MaterialPile,wanted:number):CorpseBite570|null {
 if(!edibleCorpse570(world,pile)||!Number.isFinite(wanted)||wanted<0)return null;
 if(pile.corpse){
  const part=selectCorpsePart(pile.corpse,wanted),projection=part&&projectCorpseConsumption(pile.corpse,part.part,world.tick);
  return part&&projection?{part:part.part,nutrition:part.nutrition,consumesWhole:projection.consumesWhole,...(projection.consumedParts?{consumedParts:projection.consumedParts}:{})}:null;
 }
 const person=humanCorpsePerson570(world,pile)!,health=person.health!;
 let selected:{part:BodyPartId;nutrition:number}|undefined,best=Infinity;
 for(const part of HUMAN_MODEL.parts){
  if(part.depth!=='outside'||part.conceptual||humanAbsent570(person,part.id))continue;
  const nutrition=humanCorpsePartNutrition570(person,part.id),distance=Math.abs(nutrition-wanted);
  if(nutrition>.001&&distance<best){selected={part:part.id,nutrition};best=distance;}
 }
 if(!selected)return null;
 if(selected.part==='torso')return {...selected,consumesWhole:true};
 const consumedParts=(person.body!.consumedParts382??[]).filter(entry=>!isWithinPart(entry.part,selected!.part)).map(entry=>({...entry}));
 consumedParts.push({part:selected.part,atTick:world.tick});
 consumedParts.sort((a,b)=>HUMAN_MODEL.index[a.part]-HUMAN_MODEL.index[b.part]);
 if(!validConsumedParts382(health,consumedParts,world.tick,world.schemaVersion))return null;
 return {...selected,consumesWhole:false,consumedParts};
}
/** Writes one planned bite: the eaten part, or the whole body and what it
 * held. False changes nothing. */
export function commitCorpseBite570(world:World,pile:MaterialPile,bite:CorpseBite570):boolean {
 if(pile.corpse){
  if(!bite.consumesWhole){markPileContentWrite379(pile.corpse).consumedParts=bite.consumedParts;return true;}
  if(world.schemaVersion>=256){const contents=planAnimalBodyRetirement256(world,pile.id,false);if(!contents||!contents.commit())return false;}
  splicePileEntries(world.piles,world.piles.indexOf(pile),1);return true;
 }
 const person=humanCorpsePerson570(world,pile);if(!person)return false;
 if(!bite.consumesWhole){markPileContentWrite379(person.body!).consumedParts382=bite.consumedParts;return true;}
 return destroyHumanCorpse(world,pile,'eaten');
}
