/** Schema 568, Core's desperate meal (JobGiver_GetFood, FoodUtility,
 * ThingDefGenerator_Corpses, Corpse, JobDriver_Ingest):
 * - a humanlike may eat a corpse only when it is starving (food level at 0:
 *   BestFoodSourceOnMap admits DesperateOnly) and its malnutrition exceeds
 *   0.4 (allowCorpse);
 * - a flesh corpse is DesperateOnly (-150 optimality), its taste thought is
 *   AteCorpse (-12, one day) and it must still be fresh (IngestibleNow);
 * - the eater carries the corpse to a chew spot and eats one outside body part
 *   after another, the one closest to the nutrition it wants, until 90 %
 *   (EatCorpseBodyPartsUntilFoodLevelPct); the torso consumes the whole body.
 * Schema 570 (corpse-food-570.ts): a human corpse too, with the ingestion
 * thoughts of human flesh eaten raw; an Ascetic gets no AteCorpse (taste). */
import {addToRecord652} from './pawn-records-652.ts';
import {MALNUTRITION_UNIT} from './malnutrition.ts';
import {corpseFresh,CORPSE_ROT_TICKS} from './corpses.ts';
import {corpsePartNutrition,selectCorpsePart,projectCorpseConsumption} from './corpse-anatomy.ts';
import {planAnimalBodyRetirement256} from './animal-body-retirement-256.ts';
import {foodMoodOptimality} from './food-ingestion-thoughts.ts';
import {rotAge} from './food-preservation.ts';
import {interactionGoals,routeToJob,type Reachability} from './pathfinding.ts';
import {splicePileEntries} from './pile-identity-directory.ts';
import {gainMoodPoolMemory350} from './mood-pool-memories-350.ts';
import {selfFoodPermission299} from './human-ingestion-clock299.ts';
import {HUMAN_CORPSE_FOOD_SCHEMA_570,edibleCorpse570,humanCorpsePerson570,planCorpseBite570,commitCorpseBite570} from './corpse-food-570.ts';
import {humanMeatIngestionThought} from './food-ingestion-thoughts.ts';
import {noteRawHumanMeat634} from './thoughts-634.ts';
import {MOOD_POOL_MEMORIES_350} from './mood-pool-memories-350.ts';
import {TICKS_PER_DAY,type Cell,type MaterialPile,type Pawn,type World} from './types.ts';

export const DESPERATE_CORPSE_SCHEMA_568=568;
export const CORPSE_MALNUTRITION_568=.4*MALNUTRITION_UNIT;
/** AteCorpse (Thoughts_Memory_Eating.xml). */
export const ATE_CORPSE_MOOD_568=-12;

export function desperateCorpseEater568(world:World,pawn:Pawn):boolean {
 return world.schemaVersion>=DESPERATE_CORPSE_SCHEMA_568&&pawn.hunger<=0&&(pawn.health?.malnutrition??0)>CORPSE_MALNUTRITION_568;
}
/** A fresh animal corpse with something left to eat. */
export function edibleCorpse568(world:World,pile:MaterialPile):boolean {
 if(world.schemaVersion>=HUMAN_CORPSE_FOOD_SCHEMA_570)return edibleCorpse570(world,pile);
 return pile.kind==='corpse'&&pile.item!=='human-corpse'&&!!pile.corpse&&corpseFresh(pile,world.tick)&&corpsePartNutrition(pile.corpse,'torso')>.001;
}
/** FoodOptimality without the common +300: DesperateOnly, AteCorpse through the
 * mood curve, +12 for a fresh corpse rotting within half a day. */
export function corpseFoodScore568(world:World,pile:MaterialPile,distance:number,eater?:Pawn):number {
 const rate=pile.rot?.rate??1,left=rate>0?(CORPSE_ROT_TICKS-rotAge(pile,world.tick))/rate:Infinity;
 const fresh=left<TICKS_PER_DAY/2?12:0;
 if(world.schemaVersion<HUMAN_CORPSE_FOOD_SCHEMA_570)return -150+foodMoodOptimality(ATE_CORPSE_MOOD_568)+fresh-distance;
 let score=-150+fresh-distance;
 for(const kind of corpseIngestionThoughts570(world,pile,eater))score+=foodMoodOptimality(MOOD_POOL_MEMORIES_350[kind].offset);
 return score;
}
/** FoodUtility.ThoughtsFromIngesting for a corpse: AteCorpse unless Ascetic,
 * then the human flesh thought of a human corpse (Cannibal's own). */
export function corpseIngestionThoughts570(world:World,pile:MaterialPile,eater?:Pawn):('ate-corpse'|'ate-human-raw'|'ate-human-raw-cannibal')[] {
 const out:('ate-corpse'|'ate-human-raw'|'ate-human-raw-cannibal')[]=[];
 if(!eater?.traits?.includes('ascetic'))out.push('ate-corpse');
 const human=pile.item==='human-corpse'&&!!humanCorpsePerson570(world,pile)&&humanMeatIngestionThought('human-meat',false,eater);
 if(human==='ate-human-raw'||human==='ate-human-raw-cannibal')out.push(human);
 return out;
}
/** Candidates on the ground, not forbidden, reachable for this eater's
 * access rules, not reserved by anyone else. */
export function desperateCorpses568(world:World,pawn:Pawn,accessible:(pile:MaterialPile)=>boolean,reserved:(pileId:number)=>number,ignoreForbidden=false):MaterialPile[] {
 if(!desperateCorpseEater568(world,pawn)||world.foodRules==='legacy')return [];
 const buried=world.schemaVersion>=HUMAN_CORPSE_FOOD_SCHEMA_570?new Set(world.pawns.map(a=>a.burial?.corpseId).filter(id=>id!==undefined)):undefined;
 return world.piles.filter(p=>p.kind==='corpse'&&p.owner.type==='ground'&&edibleCorpse568(world,p)&&selfFoodPermission299(p,ignoreForbidden)&&accessible(p)&&reserved(p.id)<1&&!buried?.has(p.id));
}
const distance=(pawn:Pawn,p:MaterialPile)=>p.owner.type==='ground'?Math.abs(pawn.x-p.owner.x)+Math.abs(pawn.z-p.owner.z):Infinity;
/** The flood target: the best ranked corpse, like the food search; the
 * caller floods towards it only when it outranks every other food source. */
export function corpseSearchPlan568(world:World,pawn:Pawn,corpses:readonly MaterialPile[]):{goals:Set<number>;score:number} {
 let best:MaterialPile|undefined,score=-Infinity;
 for(const p of corpses){const s=corpseFoodScore568(world,p,distance(pawn,p),pawn);if(s>score||s===score&&best&&p.id<best.id){best=p;score=s;}}
 return {goals:interactionGoals(world,best&&best.owner.type==='ground'?[best.owner]:[]),score};
}
export function selectDesperateCorpse568(world:World,pawn:Pawn,corpses:readonly MaterialPile[],reach:Reachability):{id:number;path:Cell[];score:number}|undefined {
 let best:{id:number;path:Cell[];score:number}|undefined;
 for(const p of corpses){
  if(p.owner.type!=='ground')continue;
  const score=corpseFoodScore568(world,p,distance(pawn,p),pawn);if(best&&score<best.score)continue;
  const path=routeToJob(world,p.owner,reach,true);if(!path)continue;
  if(!best||score>best.score||score===best.score&&p.id<best.id)best={id:p.id,path,score};
 }
 return best;
}
/** One body part eaten at the end of a chew: 'again' keeps chewing the same
 * corpse, 'done' ends the meal, 'stop' refuses (nothing changed). */
export function biteCorpse568(world:World,pawn:Pawn,pile:MaterialPile):'again'|'done'|'stop' {
 if(world.schemaVersion>=HUMAN_CORPSE_FOOD_SCHEMA_570){
  const thoughts=corpseIngestionThoughts570(world,pile,pawn),bite=planCorpseBite570(world,pile,Math.max(0,(100-pawn.hunger)/100));
  if(!bite||!commitCorpseBite570(world,pile,bite))return 'stop';
  pawn.hunger=Math.min(100,pawn.hunger+bite.nutrition*100);addToRecord652(world,pawn,'NutritionEaten',bite.nutrition);
  for(const kind of thoughts)gainMoodPoolMemory350(pawn,kind,world.tick);
  if(pile.item==='human-corpse'&&thoughts.some(kind=>kind!=='ate-corpse'))noteRawHumanMeat634(world,pawn,world.pawns);
  return bite.consumesWhole||pawn.hunger>=90?'done':'again';
 }
 const corpse=pile.corpse;if(!corpse||!edibleCorpse568(world,pile))return 'stop';
 const part=selectCorpsePart(corpse,Math.max(0,(100-pawn.hunger)/100)),projection=part&&projectCorpseConsumption(corpse,part.part,world.tick);
 if(!part||!projection)return 'stop';
 if(projection.consumesWhole){
  const contents=planAnimalBodyRetirement256(world,pile.id,false);if(!contents||!contents.commit())return 'stop';
  splicePileEntries(world.piles,world.piles.indexOf(pile),1);
 }else corpse.consumedParts=projection.consumedParts;
 pawn.hunger=Math.min(100,pawn.hunger+part.nutrition*100);addToRecord652(world,pawn,'NutritionEaten',part.nutrition);
 gainMoodPoolMemory350(pawn,'ate-corpse',world.tick);
 return projection.consumesWhole||pawn.hunger>=90?'done':'again';
}
