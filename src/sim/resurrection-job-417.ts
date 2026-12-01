import {isColonist} from './affiliation.ts';
import {animalNutritionMax} from './animal-life.ts';
import {corpseStage} from './corpses.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {rotAge} from './food-preservation.ts';
import {healthRandom,reconcilePawnHealth} from './health.ts';
import {corpsePawn} from './human-corpses.ts';
import {medicalStatus,reconcileMedicalDeath} from './injury-state.ts';
import {commitInventoryPickup,planInventoryPickup} from './inventory-pickup.ts';
import {refreshStock,reservedSource} from './materials.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {blockedCells,hasReachableCell,interactionGoals,reachableCells} from './pathfinding.ts';
import {pileById,splicePileEntries} from './pile-identity-directory.ts';
import {assignPileOwner} from './pile-index.ts';
import {RESURRECTION_CORE_417,RESURRECTION_SERUM_417} from './resurrection-content-417.ts';
import {afterResurrection417} from './resurrection-effects-417.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

export interface ResurrectionJob417 {
  kind:'resurrect-417';
  itemId:number;
  corpseId:number;
  endCore?:number;
}

const isClose=(a:Cell,b:Cell)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z)<=1;
function serum417(w:World,p:Pawn,id:number):MaterialPile|undefined {
  const pile=pileById(w,id);
  if(pile?.item===RESURRECTION_SERUM_417&&(pile.owner.type==='ground'||pile.owner.type==='pawn'&&pile.owner.pawnId===p.id))return pile;
}
function corpse417(w:World,id:number):MaterialPile|undefined {
  const pile=pileById(w,id);
  if(pile?.owner.type==='ground'&&(pile.corpse||corpsePawn(w,pile)?.health?.death)&&corpseStage(pile,w.tick)!=='desiccated')return pile;
}

export function reserveResurrection417(w:World,p:Pawn,itemId:number,corpseId:number):ResurrectionJob417|undefined {
  if(w.schemaVersion<417||!isColonist(p))return;
  const item=serum417(w,p,itemId),corpse=corpse417(w,corpseId);
  if(item?.owner.type!=='ground'||!corpse||corpse.owner.type!=='ground'||reservedSource(w,itemId,p.id)||reservedSource(w,corpseId,p.id))return;
  const grid=blockedCells(w),stops=interactionGoals(w,[corpse.owner]),pickup=interactionGoals(w,[item.owner]);
  const access=reachableCells(w,p,grid,new Set(),undefined,[pickup,stops]);
  if(![...pickup].some(i=>hasReachableCell(access,i))||![...stops].some(i=>hasReachableCell(access,i)))return;
  return {kind:'resurrect-417',itemId,corpseId};
}

function resurrect417(w:World,corpse:MaterialPile):boolean {
  if(corpse.owner.type!=='ground')return false;
  const {x,z}=corpse.owner,animal=corpse.corpse,person=corpsePawn(w,corpse),source=animal?.health??person?.health;
  if(!source?.death||animal&&!w.wildlife)return false;
  const health=structuredClone(source),random={rng:w.rng};
  if(health.civilTick271!==undefined||health.tick!==w.tick)health.civilTick271=w.tick;
  afterResurrection417(health,rotAge(corpse,w.tick)/6000,()=>healthRandom(random));
  reconcileMedicalDeath(health);
  if(health.death)return false;
  splicePileEntries(w.piles,w.piles.indexOf(corpse),1);
  if(person){
    delete person.body;
    Object.assign(person,{x,z,health,state:'idle',path:[],motion:null,moveCooldown:0});
    if(person.prisoner?.mode==='execute')person.prisoner.mode='maintain';
    reconcilePawnHealth(w,person);
  }else if(animal){
    const restored:WildAnimal={id:animal.animalId,species:animal.species,sex:animal.sex,ageTicks:animal.ageTicks,x,z,food:0,rest:.75,
      state:medicalStatus(health)==='mobile'?'idle':'downed',path:[],nextDecision:w.tick,health,
      ...animal.revival417??{},
      ...animal.growthTracker?{growthTracker:animal.growthTracker}:{},
      ...animal.ageCoreRemainder===undefined?{}:{ageCoreRemainder:animal.ageCoreRemainder},
      ...animal.animalMapAreas287?{animalMapAreas287:animal.animalMapAreas287}:{}};
    if(!animal.revival417)restored.food=animalNutritionMax(restored)*.5;
    w.wildlife!.animals.push(restored);
  }
  w.rng=random.rng;
  w.events.push({tick:w.tick,type:'need',message:person?`${person.name} revient à la vie.`:'Un animal revient à la vie.'});
  if(w.events.length>80)w.events.shift();
  return true;
}

export function advanceResurrection417(w:World,p:Pawn,task:ResurrectionJob417,context:NeedContext):'working'|'moving'|'done'|'stop' {
  const item=serum417(w,p,task.itemId),corpse=corpse417(w,task.corpseId);
  if(!item||!corpse||corpse.owner.type!=='ground')return 'stop';
  if(item.owner.type==='ground'){
    if(item.forbidden)return 'stop';
    if(!isClose(p,item.owner)){context.move(item.owner,false);return 'moving';}
    const plan=planInventoryPickup(w,item,p.id,1);
    if(!plan||!commitInventoryPickup(w,plan))return 'stop';
    assignPileOwner(plan.carried,{type:'pawn',pawnId:p.id});
    task.itemId=plan.carried.id;p.path=[];
    return 'moving';
  }
  if(!isClose(p,corpse.owner)){delete task.endCore;context.move(corpse.owner,false);return 'moving';}
  const core=effectiveCore297(w);
  task.endCore??=core+RESURRECTION_CORE_417;
  p.path=[];
  if(core<task.endCore)return 'working';
  resurrect417(w,corpse);
  markPileContentWrite379(item).quantity--;
  if(!item.quantity)splicePileEntries(w.piles,w.piles.indexOf(item),1);
  refreshStock(w);
  return 'done';
}

export function validResurrectionJob417(w:World,p:Pawn,version:number,task:ResurrectionJob417,core:number):boolean {
  if(version<417||!Number.isSafeInteger(task.corpseId)||!Object.keys(task).every(k=>['kind','itemId','corpseId','endCore'].includes(k)))return false;
  const item=serum417(w,p,task.itemId),corpse=corpse417(w,task.corpseId);
  if(!item||!corpse||corpse.owner.type!=='ground')return false;
  const carried=item.owner.type==='pawn'&&item.quantity===1;
  return task.endCore===undefined?carried||item.owner.type==='ground'&&!item.forbidden:
    carried&&p.state==='working'&&p.moveCooldown===0&&isClose(p,corpse.owner)&&Number.isSafeInteger(task.endCore)&&task.endCore>core&&task.endCore<=core+RESURRECTION_CORE_417;
}
