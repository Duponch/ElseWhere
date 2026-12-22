import {incrementRecord652} from './pawn-records-652.ts';
import {isNeurotrainer400,neurotrainerSkill400,newTrainableSkill400,NEUROTRAINER_FACTS_400} from './neurotrainers-400.ts';
import {weaponBiocodeRefusal495} from './weapon-biocoding-495.ts';
import {learnDirectSkill} from './skills.ts';
import {neutralLossPlan} from './destruction-losses.ts';
import {isColonist} from './affiliation.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {pileById,filterPileEntries,appendPileEntries} from './pile-identity-directory.ts';
import {assignPileOwner} from './pile-index.ts';
import {orderedTargetClaimed378} from './order-types.ts';
import {isLongswordItem270} from './longsword-content-270.ts';
import {isSpearItem272} from './spear-content-272.ts';
import {isMaceItem269} from './mace-content-269.ts';
import { apparelDuration } from './apparel-rules.ts';
import { allowedAreaReason,allowedAreaWorkAllowed } from './allowed-area-state.ts';
import { backgroundSkillRefusal,violentWorkRefusal } from './colonist-backgrounds.ts';
import { apparelReason,processApparel } from './apparel.ts';
import { equippedWeapon,weaponLabel,type EquipmentAction,type EquipmentCommand } from './equipment-rules.ts';
import { medicalWorkRefusal } from './health-rules.ts';
import { carrierOf } from './rescue-state.ts';
import { refreshStock,reservedSource,transferPile } from './materials.ts';
import { groundCapacity,nearbyGround } from './ground-placement.ts';
import { adjacent,blockedCells,reachableCells,routeToJob,type Reachability } from './pathfinding.ts';
import { planCommandDrops,releaseWork } from './work-release.ts';
import { clearQueuedOrders } from './player-orders.ts';
import { dropIncapacitatedEquipment } from './equipment-state.ts';
import { releaseDraftForOrder346 } from './drafted-orders-346.ts';
import { dressReason633,processDress633 } from './dress-633.ts';
import { administerReason640,processAdminister640 } from './administer-drug-640.ts';
import { processStock657,stockTaskReason657 } from './personal-stock-657.ts';
import type { NeedContext } from './needs.ts';
import type { Cell,CommandResult,MaterialPile,Pawn,World } from './types.ts';

export function equipmentReason(world:World,pawn:Pawn,pile:MaterialPile|undefined,action:EquipmentAction,accepted=false):string|undefined {
  const reason=medicalWorkRefusal(pawn);if(reason)return reason;
  if(carrierOf(world,pawn.id)||pawn.equipmentDropPending||pawn.interruptedCargo)return 'Ce colon doit d’abord être libre de son portage.';
  if(pawn.collapsePending||world.restRules==='legacy'&&pawn.rest===0)return 'Ce colon doit récupérer de son épuisement.';
  if(action==='wear'||action==='remove')return apparelReason(world,pawn,pile,action,accepted);
  if(action==='use-artifact411'){
    if(!isColonist(pawn))return 'Seuls les colons peuvent recevoir cet ordre.';
    if(world.schemaVersion<411||!pile||pile.owner.type!=='ground'||!isUltratechArtifact411(pile.item))return 'Artefact introuvable.';
    if(accepted&&pile.forbidden||orderedTargetClaimed378(world,'pile',pile.id,pawn.id)||reservedSource(world,pile.id,pawn.id)>0)return 'Artefact réservé ou interdit.';
    return artifactUseReason411(world,pawn,pile.item);
  }
  if(action==='use-pulser'){
    if(!isColonist(pawn))return 'Seuls les colons peuvent recevoir cet ordre.';
    if(world.schemaVersion<405||!pile||pile.owner.type!=='ground'||!isPsychicPulser405(pile.item))return 'Pulsateur introuvable.';
    if(accepted&&pile.forbidden||orderedTargetClaimed378(world,'pile',pile.id,pawn.id)||reservedSource(world,pile.id,pawn.id)>0)return 'Pulsateur réservé ou interdit.';
    return;
  }
  if(action==='use-neurotrainer'){
    if(!isColonist(pawn))return 'Seuls les colons peuvent recevoir cet ordre.';
    if(world.schemaVersion<400||!pile||pile.owner.type!=='ground'||!isNeurotrainer400(pile.item))return 'Neurotrainer introuvable.';
    if(backgroundSkillRefusal(pawn,neurotrainerSkill400(pile.item)))return 'Ce colon ne peut pas exercer cette compétence.';
    if(accepted&&pile.forbidden)return 'Ce neurotrainer est interdit.';
    if(orderedTargetClaimed378(world,'pile',pile.id,pawn.id)||reservedSource(world,pile.id,pawn.id)>0)return 'Ce neurotrainer est déjà réservé.';
    return;
  }
  if(!pile||pile.kind!=='weapon'||world.schemaVersion<269&&isMaceItem269(pile.item)||world.schemaVersion<270&&isLongswordItem270(pile.item)||world.schemaVersion<272&&isSpearItem272(pile.item))return 'Arme introuvable.';
  if(action==='drop')return pile.owner.type==='equipment'&&pile.owner.pawnId===pawn.id?undefined:'Cette arme n’est pas équipée par ce colon.';
  const coded=weaponBiocodeRefusal495(pile,pawn.id);if(coded)return coded;
  const violence=violentWorkRefusal(pawn);if(violence)return violence;
  if(pile.owner.type!=='ground')return 'Cette arme n’est plus au sol.';
  if(orderedTargetClaimed378(world,'pile',pile.id,pawn.id)||reservedSource(world,pile.id,pawn.id)>0)return 'Cette arme est réservée par un autre travail.';
  if(accepted&&pile.weapon?.forbidden&&!pawn.equipmentTask?.automatic)return 'Cette arme est interdite.';
}
/** A replacement command will release this actor's waiting reservations, but
 * must still respect every other actor. The query and execution use this view. */
export function equipmentOrderReason(world:World,pawn:Pawn,pile:MaterialPile|undefined,action:EquipmentAction):string|undefined {
  const view=pawn.orders.queue.length?{...world,pawns:world.pawns.map(p=>p===pawn?{...p,orders:{...p.orders,queue:[]}}:p)}:world;
  return equipmentReason(view,pawn,pile,action);
}
function release(world:World,pawn:Pawn):void {releaseWork(world,pawn);}
function announce(world:World,message:string):void {world.events.push({tick:world.tick,type:'job',message});if(world.events.length>80)world.events.shift();}
import {isPsychicPulser405,PULSER_USE_CORE_405} from './psychic-pulser-content-405.ts';
import {isUltratechArtifact411,ULTRATECH_ARTIFACTS_411} from './ultratech-artifacts-411.ts';
import {applyUltratechArtifact411,artifactUseReason411} from './ultratech-artifact-use-411.ts';
import {applyPsychicPulse405} from './psychic-pulsers-405.ts';
import {isDisposalRecipe} from './burn-apparel-content.ts';
const gearRecoveryRecipe=(recipe:unknown):boolean=>recipe==='smelt-or-destroy'||recipe==='smelt-weapon'||recipe==='smelt-apparel'||isDisposalRecipe(recipe);
function begin(pawn:Pawn,itemId:number,action:EquipmentAction,path:Cell[],automatic=false,duration?:number):void {
  pawn.equipmentTask={itemId,action,progress:0,...duration!==undefined?{duration}:{},...automatic?{automatic:true as const}:{}};
  if(action==='equip'||action==='drop')delete pawn.droppedWeaponId;pawn.path=path;pawn.state='moving';pawn.planCooldown=0;
  if(!automatic)pawn.orders.active='equipment';
}
export function applyEquipment(world:World,command:EquipmentCommand):CommandResult {
  const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
  if(command.type==='weapon-permission'||command.type==='apparel-permission'){
    const pile=pileById(world,command.itemId);
    const state=command.type==='weapon-permission'?pile?.weapon:pile?.apparel;
    if(!pile||!state||pile.owner.type!=='ground'||typeof command.allowed!=='boolean')return fail('Objet au sol introuvable.');
    if(command.allowed)delete markPileContentWrite379(state).forbidden;else markPileContentWrite379(state).forbidden=true;
    if(!command.allowed)for(const p of world.pawns){
      if(p.haul?.phase==='pickup'&&p.haul.sourcePileId===pile!.id)release(world,p);
      if(p.cooking&&gearRecoveryRecipe(p.cooking.recipe)&&p.cooking.ingredients.some(i=>i.pileId===pile.id))release(world,p);
      p.orders.queue=p.orders.queue.filter(o=>typeof o==='number'||('cooking' in o
        ?!gearRecoveryRecipe(o.cooking.recipe)||!o.cooking.ingredients.some(i=>i.pileId===pile.id)
        :o.sourcePileId!==pile.id));
    }
    return {ok:true};
  }
  const pawn=world.pawns.find(p=>p.id===command.pawnId);if(!pawn)return fail('Colon introuvable.');
  if(command.type==='forget-weapon'){delete pawn.droppedWeaponId;return {ok:true};}
  if(!['equip','drop','wear','remove','use-neurotrainer','use-pulser','use-artifact411'].includes(command.action)||typeof command.queue!=='boolean')return fail('Ordre d’équipement invalide.');
  if(command.queue)return fail('La file d’équipement n’est pas encore disponible.');
  const pile=pileById(world,command.itemId),reason=equipmentOrderReason(world,pawn,pile,command.action);if(reason)return fail(reason);
  const path=(command.action!=='drop'&&command.action!=='remove')&&pile!.owner.type==='ground'?routeToJob(world,pile!.owner,reachableCells(world,pawn,blockedCells(world),new Set()),true):[];
  if(!path)return fail('Aucun chemin praticable vers cet objet.');
  const drops=planCommandDrops(world,command);if(!drops||!releaseWork(world,pawn,drops))return fail('Pas de place pour déposer la cargaison.');
  clearQueuedOrders(world,pawn);delete pawn.priorityWork;releaseDraftForOrder346(world,pawn);
  if(command.action==='equip')delete markPileContentWrite379(pile!.weapon!).forbidden;
  if(command.action==='wear')delete markPileContentWrite379(pile!.apparel!).forbidden;
  if(command.action==='use-neurotrainer'||command.action==='use-pulser'||command.action==='use-artifact411')delete markPileContentWrite379(pile!).forbidden;
  const duration=command.action==='wear'||command.action==='remove'?apparelDuration(world,pawn,pile!,command.action):undefined;
  begin(pawn,pile!.id,command.action,path,false,duration);return {ok:true};
}
/** Starts one low-priority apparel action without creating a parallel task
 * system. The ordinary equipment state machine owns travel, conflicts and the
 * final physical transfer. */
export function beginAutomaticEquipment(world:World,pawn:Pawn,itemId:number,action:'wear'|'remove',reachable?:Reachability):boolean {
  const pile=pileById(world,itemId),reason=equipmentReason(world,pawn,pile,action,true);if(reason)return false;
  if(pile?.owner.type==='ground'&&allowedAreaReason(world,pawn,pile.owner))return false;
  const path=action==='wear'&&pile!.owner.type==='ground'?routeToJob(world,pile!.owner,reachable??reachableCells(world,pawn,blockedCells(world),new Set()),true):[];
  if(!path)return false;
  begin(pawn,itemId,action,path,true,apparelDuration(world,pawn,pile!,action));return true;
}
export function reconcileEquipmentTasks(world:World):void {
  // A bed/service can disappear during another action or command, after this
  // pawn's health update. Reconcile before exposing a save, not one tick later.
  for(const pile of world.piles)if(pile.owner.type==='equipment'){
    const id=pile.owner.pawnId,pawn=world.pawns.find(p=>p.id===id);
    if(pawn?.health||pawn?.equipmentDropPending)dropIncapacitatedEquipment(world,pawn!,false,pile);
  }
  for(const pawn of world.pawns)if(pawn.equipmentTask){
    const t=pawn.equipmentTask,pile=pileById(world,t.itemId);
    if(!allowedAreaWorkAllowed(world,pawn)||(t.action==='dress'?dressReason633(world,pawn,world.pawns.find(p=>p.id===t.targetId),pile,true):t.action==='administer640'?administerReason640(world,pawn,world.pawns.find(p=>p.id===t.targetId),pile,true):t.action==='stock657'?stockTaskReason657(world,pawn,pile):equipmentReason(world,pawn,pile,t.action,true)))release(world,pawn);
  }
}
/** At contact the new gun leaves the floor and the old gun can use that freed
 * cell. Preflight both owners against the same view, then commit without IDs/RNG. */
function exchange(world:World,pawn:Pawn,pile:MaterialPile):boolean {
  const split=pile.item==='elephant-tusk'&&pile.quantity>1;
  if(split&&(world.piles.length>=32768||!Number.isSafeInteger(world.nextId+1)))return false;
  const old=equippedWeapon(world,pawn),view=old&&!split?{...world,piles:world.piles.filter(p=>p!==pile)}:world;
  const drop=old?nearbyGround(view,pawn).find(c=>groundCapacity(view,c,old.item,pawn.id)>=1
    &&(old.item!=='elephant-tusk'||!view.piles.some(p=>p.owner.type==='ground'&&p.owner.x===c.x&&p.owner.z===c.z))):undefined;
  if(old&&!drop)return false;
  if(old){assignPileOwner(old,{type:'ground',...drop!});delete markPileContentWrite379(old.weapon!).forbidden;}
  if(split){
    markPileContentWrite379(pile).quantity--;
    appendPileEntries(world.piles,{...pile,id:world.nextId++,quantity:1,owner:{type:'equipment',pawnId:pawn.id},weapon:{hitPoints:pile.weapon!.hitPoints,quality:'normal'}});
  }else{
    assignPileOwner(pile,{type:'equipment',pawnId:pawn.id});
    delete markPileContentWrite379(pile.weapon!).forbidden;
  }
  if(pawn.draft)delete pawn.draft.holdFire;delete pawn.droppedWeaponId;return true;
}
/** Schema 659: the same exchange for an assailant or an escapee. */
export const equipGroundWeapon659=(world:World,pawn:Pawn,pile:MaterialPile):boolean=>exchange(world,pawn,pile);
export function processEquipment(world:World,pawn:Pawn,context:NeedContext):void {
  const task=pawn.equipmentTask;if(!task)return;
  if(task.action==='dress'){if(!allowedAreaWorkAllowed(world,pawn))release(world,pawn);else processDress633(world,pawn,context);return;}
  if(task.action==='administer640'){if(!allowedAreaWorkAllowed(world,pawn))release(world,pawn);else processAdminister640(world,pawn,context);return;}
  if(task.action==='stock657'){if(!allowedAreaWorkAllowed(world,pawn))release(world,pawn);else processStock657(world,pawn,context);return;}
  const pile=pileById(world,task.itemId);
  if(!allowedAreaWorkAllowed(world,pawn)||equipmentReason(world,pawn,pile,task.action,true)){release(world,pawn);return;}
  if(task.action==='wear'||task.action==='remove'){processApparel(world,pawn,pile!,context);return;}
  if(task.action==='use-neurotrainer'||task.action==='use-pulser'||task.action==='use-artifact411'){
    const target=pile!.owner as Cell;
    if((pawn.x!==target.x||pawn.z!==target.z)&&!adjacent(pawn,target)){
      if(task.progress>0)release(world,pawn);else context.move(target,false);
      return;
    }
    const item=pile!.item,coreTimed=task.action!=='use-neurotrainer';
    if(coreTimed&&pawn.moveCooldown>0)return;
    pawn.path=[];pawn.state='working';task.progress+=coreTimed?10:1;
    const duration=isUltratechArtifact411(item)?ULTRATECH_ARTIFACTS_411[item].useCore:
      coreTimed?PULSER_USE_CORE_405:NEUROTRAINER_FACTS_400.useTicks;
    if(task.progress<duration)return;
    const losses=neutralLossPlan(world,{items:{[item]:1}});
    if(!losses||isUltratechArtifact411(item)&&!applyUltratechArtifact411(world,pawn,item,message=>announce(world,message))){release(world,pawn);return;}
    world.piles=filterPileEntries(world.piles,p=>p!==pile);world.destroyed=losses;
    refreshStock(world);
    if(isPsychicPulser405(item)){
      applyPsychicPulse405(world,item);incrementRecord652(world,pawn,'ArtifactsActivated');
      announce(world,`${pawn.name} a activé un pulsateur psychique.`);
    }else if(isNeurotrainer400(item)){
      const skill=neurotrainerSkill400(item),record=pawn.skills[skill]??=newTrainableSkill400();
      learnDirectSkill(record,NEUROTRAINER_FACTS_400.experience);
      announce(world,`${pawn.name} a utilisé un neurotrainer (niveau ${record.level}).`);
    }
    release(world,pawn);return;
  }
  if(task.action==='equip'){
    const cell=pile!.owner as Cell;
    if((pawn.x!==cell.x||pawn.z!==cell.z)&&!adjacent(pawn,cell)){context.move(cell,false);return;}
    if(exchange(world,pawn,pile!))announce(world,`${pawn.name} équipe ${weaponLabel(pile!)}.`);
    else announce(world,`${pawn.name} ne peut pas déposer son ancienne arme.`);
    release(world,pawn);return;
  }
  pawn.path=[];pawn.state='working';task.progress++;
  if(task.progress<3)return; // Core DropEquipment: 30 ticks, independent of skill.
  const drop=nearbyGround(world,pawn).find(c=>groundCapacity(world,c,pile!.item,pawn.id)>=1);
  if(drop){
    if(pile!.item==='elephant-tusk'){
      const weapon=pile!.weapon!;
      markPileContentWrite379(weapon).forbidden=true;
      if(!transferPile(world,pile!,{type:'ground',...drop})){delete markPileContentWrite379(weapon).forbidden;release(world,pawn);return;}
    }else{
      assignPileOwner(pile!,{type:'ground',...drop});markPileContentWrite379(pile!.weapon!).forbidden=true;
    }
    announce(world,`${pawn.name} dépose ${weaponLabel(pile!)}.`);
  }
  else announce(world,`${pawn.name} garde son arme : aucun dépôt disponible.`);
  release(world,pawn);
}
/** Recover only the remembered primary weapon, not an unsolicited better gun.
 * Invoked at an idle decision after personal needs and accepted orders. */
export function recoverDroppedWeapon(world:World,pawn:Pawn,search:()=>Reachability|null):boolean {
  if(pawn.droppedWeaponId===undefined||equippedWeapon(world,pawn)||pawn.equipmentTask||pawn.orders.active!==null||pawn.jobId!==null||pawn.haul||pawn.cooking||pawn.tend||pawn.ward||pawn.feed||pawn.rescue||pawn.need||pawn.recreation.task)return false;
  const pile=pileById(world,pawn.droppedWeaponId);
  if(pile?.owner.type==='ground'&&allowedAreaReason(world,pawn,pile.owner))return false;
  if(equipmentReason(world,pawn,pile,'equip'))return false;
  const reach=search();if(!reach)return true;
  const path=routeToJob(world,pile!.owner as Cell,reach,true);if(!path)return false;
  begin(pawn,pile!.id,'equip',path,true);return true;
}
