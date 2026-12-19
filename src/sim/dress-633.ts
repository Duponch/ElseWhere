/** Schema 633: a colonist dresses another person, as Core 1.6 does
 * (FloatMenuOptionProvider_DressOtherPawn, TargetingParameters.ForForceWear,
 * JobDriver_ForceTargetWear). Reserve the person and the garment, fetch it,
 * put it down beside the person, then dress while the person waits: each tick
 * of work removes at most one incompatible piece (outermost first) once its
 * own equip delay is reached, and the garment is put on at the end. The task
 * is an ordered equipment job ('dress'); below 633 it does not exist. */
import {isColonist} from './affiliation.ts';
import {isAggressiveCrisis} from './aggressive-crisis.ts';
import {apparelDefinition,apparelDuration,apparelLabel,conflictsWith,hasApparelParts,wornApparel} from './apparel-rules.ts';
import {isWarVeil402} from './apparel-definitions.ts';
import {startWearingShield396} from './shield-belt-396.ts';
import {reconcilePawnHealth} from './health.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {dropRetainingIdentity} from './ground-placement.ts';
import {assignPileOwner} from './pile-index.ts';
import {pileById} from './pile-identity-directory.ts';
import {orderedTargetClaimed378} from './order-types.ts';
import {reservedSource} from './materials.ts';
import {carrierOf,rescueClaim} from './rescue-state.ts';
import {medicalWorkRefusal} from './health-rules.ts';
import {prisonerSecure351,notifyMemberStripped351} from './strip-351.ts';
import {adjacent,blockedCells,reachableCells,routeToJob,type Reachability} from './pathfinding.ts';
import {planCommandDrops,releaseWork} from './work-release.ts';
import {clearQueuedOrders} from './player-orders.ts';
import {releaseDraftForOrder346} from './drafted-orders-346.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,CommandResult,MaterialPile,Pawn,World} from './types.ts';

export const DRESS_SCHEMA_633=633;
export type DressCommand633={type:'order-dress633';pawnId:number;patientId:number;itemId:number};

const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
function report(world:World,message:string):void {world.events.push({tick:world.tick,type:'job',message});if(world.events.length>80)world.events.shift();}
const near=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z||adjacent(a,b);

/** ForForceWear: not oneself; a downed person of any faction, a secure
 * prisoner of the colony, or a colonist. */
export function dressTargetRefusal633(world:World,actor:Pawn,target:Pawn|undefined):string|undefined {
  if(!target||target===actor||target.state==='dead'||target.health?.death)return 'Choisissez une autre personne vivante.';
  if(target.cryptosleepHeldAt271!==undefined||target.shipCryptosleepHeldAt277!==undefined||carrierOf(world,target.id))return 'Cette personne n’est pas disponible.';
  if(target.state!=='downed'&&!prisonerSecure351(target)&&!(isColonist(target)&&!target.prisoner))return 'Seuls un colon, un prisonnier détenu ou une personne à terre peuvent être habillés.';
  if(isAggressiveCrisis(target.mental))return 'Cette personne est en crise violente.';
  if(orderedTargetClaimed378(world,'pawn',target.id,actor.id)||rescueClaim(world,target.id,actor.id)
    ||world.pawns.some(p=>p!==actor&&p.equipmentTask?.action==='dress'&&p.equipmentTask.targetId===target.id))return 'Cette personne est réservée par un autre travail.';
}

export function dressReason633(world:World,actor:Pawn,target:Pawn|undefined,pile:MaterialPile|undefined,accepted=false):string|undefined {
  if(Number(world.schemaVersion)<DRESS_SCHEMA_633)return 'Habiller quelqu’un n’est pas disponible dans cette partie.';
  if(!isColonist(actor)||actor.prisoner)return 'Seul un colon libre peut habiller quelqu’un.';
  const medical=medicalWorkRefusal(actor);if(medical)return medical;
  if(carrierOf(world,actor.id)||actor.mental?.crisis||actor.equipmentDropPending||!accepted&&actor.interruptedCargo)return 'Ce colon n’est pas disponible.';
  if(actor.collapsePending||world.restRules==='legacy'&&actor.rest===0)return 'Ce colon doit récupérer de son épuisement.';
  if(!pile?.apparel||pile.kind!=='apparel')return 'Vêtement introuvable.';
  const phase=accepted?actor.equipmentTask?.phase:undefined;
  if(phase==='carry'?!(pile.owner.type==='pawn'&&pile.owner.pawnId===actor.id):pile.owner.type!=='ground')return 'Ce vêtement n’est plus disponible.';
  if(orderedTargetClaimed378(world,'pile',pile.id,actor.id)||reservedSource(world,pile.id,actor.id)>0)return 'Ce vêtement est réservé.';
  if(accepted&&phase!=='carry'&&pile.apparel.forbidden)return 'Ce vêtement est interdit.';
  const refusal=dressTargetRefusal633(world,actor,target);if(refusal)return refusal;
  if(!hasApparelParts(target!,pile))return 'Aucune partie de son corps ne peut porter ce vêtement.';
}

export function dressPath633(world:World,actor:Pawn,target:Pawn,pile:MaterialPile,reach:Reachability):Cell[]|null {
  if(pile.owner.type!=='ground'||!routeToJob(world,target,reach,true))return null;
  return routeToJob(world,pile.owner,reach,true);
}

export function applyDress633(world:World,command:DressCommand633):CommandResult {
  const actor=world.pawns.find(p=>p.id===command.pawnId),target=world.pawns.find(p=>p.id===command.patientId);
  if(!actor||!target)return fail('Colon ou personne introuvable.');
  const pile=pileById(world,command.itemId),reason=dressReason633(world,actor,target,pile);if(reason)return fail(reason);
  const path=dressPath633(world,actor,target,pile!,reachableCells(world,actor,blockedCells(world),new Set()));
  if(!path)return fail('Le vêtement ou la personne est inaccessible.');
  const drops=planCommandDrops(world,command);
  if(!drops||!releaseWork(world,actor,drops))return fail('Pas de place pour déposer la cargaison.');
  clearQueuedOrders(world,actor);delete actor.priorityWork;releaseDraftForOrder346(world,actor);
  delete markPileContentWrite379(pile!.apparel!).forbidden;
  // Core Notify_Starting: the garment's delay plus those of every conflicting piece worn.
  actor.equipmentTask={itemId:pile!.id,action:'dress',targetId:target.id,phase:'pickup',progress:0,duration:apparelDuration(world,target,pile!,'wear')};
  actor.orders.active='equipment';actor.path=path;actor.state='moving';actor.planCooldown=0;
  return {ok:true};
}

export function processDress633(world:World,actor:Pawn,context:NeedContext):void {
  const task=actor.equipmentTask!,pile=pileById(world,task.itemId),target=world.pawns.find(p=>p.id===task.targetId);
  if(dressReason633(world,actor,target,pile,true)){releaseWork(world,actor);return;}
  if(task.phase==='pickup'){
    const cell=pile!.owner as Cell;
    if(!near(actor,cell)){actor.state='moving';context.move(cell,false);return;}
    assignPileOwner(pile!,{type:'pawn',pawnId:actor.id});task.phase='carry';actor.path=[];actor.state='moving';return;
  }
  if(task.phase==='carry'){
    if(!near(actor,target!)){actor.state='moving';context.move(target!,false);return;}
    if(actor.moveCooldown>0||target!.moveCooldown>0)return;
    // Core PlaceHauledThingInCell at the person's cell, then the wait toil.
    if(!dropRetainingIdentity(world,pile!,target!)){report(world,`${actor.name} ne peut pas poser ${apparelLabel(pile!)}.`);releaseWork(world,actor);return;}
    task.phase='dress';actor.path=[];actor.state='working';return;
  }
  if(!near(actor,target!)){releaseWork(world,actor);return;}
  actor.path=[];actor.state='working';task.progress++;
  const old=wornApparel(world,target!).sort((a,b)=>apparelDefinition(a).coverage.outerLayer-apparelDefinition(b).coverage.outerLayer).reverse().find(p=>conflictsWith(p,pile!));
  if(old&&task.progress>=apparelDefinition(old).equipTicks){
    if(!dropRetainingIdentity(world,old,target!)){report(world,`${actor.name} ne peut pas retirer ${apparelLabel(old)}.`);releaseWork(world,actor);return;}
    // Forbidden when the person's faction is hostile to the player.
    if(target!.faction==='outlaws')markPileContentWrite379(old.apparel!).forbidden=true;else delete markPileContentWrite379(old.apparel!).forbidden;
    delete old.apparel!.forced;
    if(target!.health&&(isWarVeil402(old.item)||old.item==='wood-war-mask')){reconcilePawnHealth(world,target!);if(!actor.equipmentTask)return;}
  }
  if(task.progress<task.duration!)return;
  if(!wornApparel(world,target!).some(p=>conflictsWith(p,pile!))){
    assignPileOwner(pile!,{type:'apparel',pawnId:target!.id});if(pile!.item==='shield-belt')startWearingShield396(world,pile!);
    delete markPileContentWrite379(pile!.apparel!).forbidden;
    // Core forcedHandler.SetForced on a pawn that has outfits.
    if(isColonist(target!)&&!target!.prisoner)pile!.apparel!.forced=true;else delete pile!.apparel!.forced;
    report(world,`${actor.name} habille ${target!.name} : ${apparelLabel(pile!)}.`);
    notifyMemberStripped351(world,{pawn:target!,dead:false,cell:{x:target!.x,z:target!.z}});
  }
  releaseWork(world,actor);
  if(target!.health&&(isWarVeil402(pile!.item)||pile!.item==='wood-war-mask'))reconcilePawnHealth(world,target!);
}

/** The people being dressed wait in place (Core ForceWait, sleep kept). */
export function dressedTargets633(world:World):ReadonlySet<number>|undefined {
  let held:Set<number>|undefined;
  for(const p of world.pawns)if(p.equipmentTask?.action==='dress'&&p.equipmentTask.phase==='dress')(held??=new Set()).add(p.equipmentTask.targetId!);
  return held;
}
export const dressHeld633=(held:ReadonlySet<number>|undefined,pawn:Pawn):boolean=>!!held?.has(pawn.id)&&pawn.need?.kind!=='sleep';
