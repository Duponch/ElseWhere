import {medicalWorkRefusal} from './health-rules.ts';
import {animalById379} from './animal-identity-directory-379.ts';
import {animalClaimed,releaseAnimalRescue,syncCarriedAnimals} from './animal-rest-state.ts';
import type {WildAnimal} from './wildlife-state.ts';
import {isColonist} from './affiliation.ts';
import {carryStackLimit379} from './carry-quantity-379.ts';
import {groupCaravanUnitMass256} from './group-caravan-mass-256.ts';
import {commercialItemMassGrams} from './commercial-mass.ts';
import {reservedSource} from './materials.ts';
import type {NeedContext} from './needs.ts';
import {pileById,splicePileEntries} from './pile-identity-directory.ts';
import {assignPileOwner} from './pile-index.ts';
import {cellIndex,hasReachableCell,inBounds,workNeighbours} from './pathfinding.ts';
import {structureById} from './structure-navigation.ts';
import {targetBuildingPlayerUse263} from './world-target-building-263.ts';
import {launcherAtPod409,POD_MASS_GRAMS_409} from './transport-pod-content-409.ts';
import {emptyPodContents409} from './transport-flight-409.ts';
import {boardCarriedAnimal421,boardTransportPerson410,canFitPodAnimal421,freeHandler409,podMass409} from './transport-pods-409.ts';
import {removePodLoadOrder410,type PodLoadCommand410,type PodLoadOrder410} from './transport-load-state-410.ts';
import {planPodPack654,podPackOrderRefusal654} from './transport-pack-haul-654.ts';
import {deconstructionReserved} from './deconstruction-rules.ts';
import {releaseIdleWander300} from './idle-wander-300.ts';
import {workPriority} from './work-types.ts';
import type {Cell,CommandResult,HaulDestination,MaterialPile,Pawn,Structure,World} from './types.ts';

type Destination410=Extract<HaulDestination,{type:'transport-pod410'}>;
const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
const ok:CommandResult={ok:true};
const same=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;
const touch=(a:Cell,b:Cell)=>Math.abs(a.x-b.x)<=1&&Math.abs(a.z-b.z)<=1;
const validId=(id:unknown):id is number=>typeof id==='number'&&Number.isSafeInteger(id)&&id>0;
const cargo=(p:MaterialPile)=>!['corpse','mech-corpse','unfinished','plant'].includes(p.kind);

export function usablePod410(w:World,id:number):Structure|undefined {
  const pod=structureById(w,id);
  if(pod?.kind!=='transport-pod'||!targetBuildingPlayerUse263(w,pod)||deconstructionReserved(w,id))return;
  const launcher=launcherAtPod409(w,pod);
  return launcher&&targetBuildingPlayerUse263(w,launcher)&&!deconstructionReserved(w,launcher.id)?pod:undefined;
}

function capacity410(w:World,pod:Structure,item:MaterialPile['item']):number {
  const grams=pod.podContents409?podMass409(pod.podContents409,w.schemaVersion):0;
  const unit=commercialItemMassGrams(item,w.schemaVersion)??groupCaravanUnitMass256(item,true,w.schemaVersion);
  return grams===undefined||!unit?0:Math.max(0,Math.floor((POD_MASS_GRAMS_409-grams)/unit));
}

export function podFreightCapacity410(w:World,d:Destination410,item:MaterialPile['item'],claimer?:number):number {
  if(w.schemaVersion<410||!w.podLoadOrders410)return 0;
  const line=w.podLoadOrders410.find(l=>l.kind==='item'&&l.podId===d.structureId&&l.id===d.loadSourceId);
  if(line?.kind!=='item')return 0;
  const pod=usablePod410(w,d.structureId);
  if(!pod||w.pawns.some(p=>p.id!==claimer&&p.haul?.destination.type==='transport-pod410'&&p.haul.destination.structureId===pod.id))return 0;
  return Math.min(line.remaining,capacity410(w,pod,item));
}

export function applyPodLoadCommand410(w:World,c:PodLoadCommand410):CommandResult {
  if(w.schemaVersion<410||!validId(c.podId))return fail('Chargement de capsule indisponible.');
  if(c.type==='pod-cancel-load410'){
    const orders=w.podLoadOrders410?.filter(o=>o.podId===c.podId);
    if(!orders?.length)return fail('Aucun chargement demandé pour cette capsule.');
    if(w.pawns.some(p=>p.haul?.destination.type==='transport-pod410'&&p.haul.destination.structureId===c.podId||p.animalRescue?.transportPod421&&p.animalRescue.spotId===c.podId))
      return fail('Un transport est engagé. Attendez son dépôt ou interrompez le porteur.');
    for(const o of orders)removePodLoadOrder410(w,o);
    return ok;
  }
  const pod=usablePod410(w,c.podId);
  if(!pod||!c.target||!validId(c.target.id))return fail('Le chargement exige une capsule reliée.');
  const {kind,id}=c.target;
  const orders=w.podLoadOrders410??[];
  if(orders.length>=256||orders.some(o=>o.kind===kind&&o.id===id))return fail('Cette cible est déjà prévue ou la liste est pleine.');
  let line:PodLoadOrder410;
  if(kind==='item'){
    const pile=pileById(w,id);
    if(!pile||pile.owner.type!=='ground'||pile.forbidden||pile.apparel?.forbidden||!cargo(pile))
      return fail('Une pile libre au sol est nécessaire.');
    const quantity=c.quantity??pile.quantity;
    if(!validId(quantity)||quantity>pile.quantity||capacity410(w,pod,pile.item)<quantity)return fail('La pile dépasse la place disponible.');
    line={podId:pod.id,kind,id,remaining:quantity};
  }else if(kind==='human'){
    const p=w.pawns.find(a=>a.id===id);
    if(!p||p.state==='dead'||p.state==='downed'||p.prisoner||!isColonist(p))return fail('Ce passager ne peut pas rejoindre la capsule.');
    releaseIdleWander300(p);
    line={podId:pod.id,kind,id};
  }else if(kind==='animal'&&w.schemaVersion>=421){
    const a=animalById379(w,id);
    if(!boardableAnimal421(a)||!canFitPodAnimal421(w,pod,a))return fail('Animal absent ou charge excessive pour la capsule.');
    line={podId:pod.id,kind,id};
  }else if(kind==='packed654'&&w.schemaVersion>=654){
    const reason=podPackOrderRefusal654(w,pod,id);if(reason)return fail(reason);
    line={podId:pod.id,kind,id};
  }else return fail('Cible de chargement invalide.');
  (w.podLoadOrders410??=[]).push(line);
  return ok;
}

function boardableAnimal421(a:WildAnimal|undefined):a is WildAnimal {
  return !!a?.domestic&&!a.domestic.slaughter&&!a.traderCarrier390&&a.state!=='dead'&&!a.health?.death&&!a.flight&&!a.exitFlight;
}

function animalLoadTarget421(w:World,p:Pawn):{animal:WildAnimal;pod:Structure;order:PodLoadOrder410}|undefined {
  const task=p.animalRescue;
  if(!task?.transportPod421||!freeForAnimalLoad421(p))return;
  const order=w.podLoadOrders410?.find(o=>o.kind==='animal'&&o.id===task.animalId&&o.podId===task.spotId);
  const animal=animalById379(w,task.animalId),pod=usablePod410(w,task.spotId);
  if(!order||!boardableAnimal421(animal)||!pod||animal.burning||!canFitPodAnimal421(w,pod,animal))return;
  return {animal,pod,order};
}

function freeForAnimalLoad421(p:Pawn):boolean {
  return isColonist(p)&&!p.prisoner&&!p.draft&&p.state!=='dead'&&p.state!=='downed'&&!p.medicalSleep&&!p.burning&&!p.mental?.crisis&&!medicalWorkRefusal(p);
}

export function reconcilePodAnimalLoad421(w:World,p:Pawn):void {
  if(!animalLoadTarget421(w,p))releaseAnimalRescue(w,p);
}

export function processPodAnimalLoad421(w:World,p:Pawn,context:NeedContext):void {
  const target=animalLoadTarget421(w,p);
  if(!target){releaseAnimalRescue(w,p);return;}
  const task=p.animalRescue!,{animal,pod,order}=target;
  if((p.motion?.end??0)>w.tick||p.moveCooldown>0)return;
  p.state='moving';
  if(task.phase==='approach'){
    if(!touch(p,animal)){context.move(animal,false);return;}
    if((animal.motion?.end??0)>w.tick||animal.haul||animal.mating||animal.eggLay)return;
    delete animal.animalThermalRefuge288;delete animal.animalRest;delete animal.meal;delete animal.wander;delete animal.exiting;
    if(animal.state!=='downed')animal.state='idle';
    animal.path=[];task.phase='carry';p.path=[];syncCarriedAnimals(w,p);
  }
  if(!touch(p,pod)){context.move(pod,false);syncCarriedAnimals(w,p);return;}
  p.path=[];syncCarriedAnimals(w,p);
  if(boardCarriedAnimal421(w,p,pod,animal).ok)removePodLoadOrder410(w,order);
  releaseAnimalRescue(w,p);
}

function hasApproach410(w:World,c:Cell,context:NeedContext):boolean {
  const cells=[c,...workNeighbours(c)].filter(p=>inBounds(w,p.x,p.z));
  const goals=new Set(cells.map(p=>cellIndex(w,p.x,p.z))),reach=context.search(goals);
  return !!reach&&[...goals].some(cell=>hasReachableCell(reach,cell));
}

/** WorkGiver_LoadTransporters uses the normal pickup/carry pipeline. The
 * queue is read only when a capsule actually has requested work. */
export function processPodLoading410(w:World,p:Pawn,context:NeedContext,passengers:boolean):boolean {
  const orders=w.podLoadOrders410;
  if(!orders||p.draft||p.state==='dead'||p.state==='downed'||p.mental?.crisis)return false;
  const passenger=passengers?orders.find(o=>o.kind==='human'&&o.id===p.id):undefined;
  if(passenger?.kind==='human'){
    const pod=usablePod410(w,passenger.podId);
    if(!pod){removePodLoadOrder410(w,passenger);return false;}
    if(passenger.walking&&p.path.length&&!p.need&&!p.haul&&p.jobId===null&&!p.orders.active){
      if(!touch(p,pod)||p.moveCooldown>0){context.move(pod,false);return true;}
      p.path=[];
    }
    if(freeHandler409(p)){
      if(touch(p,pod)){
        if(boardTransportPerson410(w,p,pod).ok){removePodLoadOrder410(w,passenger);return true;}
      }else {
        passenger.walking=true;context.move(pod,false);return true;
      }
    }
  }
  if(passengers||!freeHandler409(p)||workPriority(p,'haul')===0)return false;
  for(const order of orders){
    if(order.kind==='animal'){
      const a=animalById379(w,order.id),pod=usablePod410(w,order.podId);
      if(!freeForAnimalLoad421(p)||!boardableAnimal421(a)||!pod||a.haul||a.mating||a.eggLay||a.burning||animalClaimed(w,a.id)||!canFitPodAnimal421(w,pod,a))continue;
      if(!touch(p,a)&&!hasApproach410(w,a,context))continue;
      p.animalRescue={animalId:a.id,spotId:pod.id,phase:'approach',transportPod421:true};
      p.state='moving';
      return true;
    }
    if(order.kind==='packed654'){
      const task=planPodPack654(w,p,order,c=>touch(p,c)||hasApproach410(w,c,context));if(!task)continue;
      p.haul=task;return true;
    }
    if(order.kind!=='item')continue;
    const d:Destination410={type:'transport-pod410',structureId:order.podId,loadSourceId:order.id};
    const pile=pileById(w,order.id);
    if(!pile||pile.owner.type!=='ground'||pile.forbidden||pile.apparel?.forbidden||!cargo(pile))continue;
    const quantity=Math.min(podFreightCapacity410(w,d,pile.item,p.id),pile.quantity-reservedSource(w,pile.id),
      carryStackLimit379(w,p,pile.item));
    if(quantity<=0)continue;
    if(!same(p,pile.owner)&&!touch(p,pile.owner)&&!hasApproach410(w,pile.owner,context))continue;
    p.haul={sourcePileId:pile.id,quantity,phase:'pickup',destination:d,carryPileId:null};
    return true;
  }
  return false;
}

/** Core deposits the carried Thing directly into the transporter owner. */
export function commitPodFreight410(w:World,p:Pawn,d:Destination410,carry:MaterialPile):boolean {
  if(podFreightCapacity410(w,d,carry.item,p.id)<carry.quantity)return false;
  const pod=usablePod410(w,d.structureId),order=w.podLoadOrders410?.find(o=>o.kind==='item'&&o.id===d.loadSourceId&&o.podId===d.structureId);
  if(!pod||order?.kind!=='item')return false;
  const position=w.piles.indexOf(carry);
  if(position<0||carry.owner.type!=='pawn'||carry.owner.pawnId!==p.id)return false;
  splicePileEntries(w.piles,position,1);
  assignPileOwner(carry,{type:'ground',x:pod.x,z:pod.z});
  (pod.podContents409??=emptyPodContents409()).piles.push(carry);
  order.remaining-=carry.quantity;
  if(order.remaining===0)removePodLoadOrder410(w,order);
  return true;
}

export function reconcilePodLoadOrders410(w:World):void {
  const orders=w.podLoadOrders410;
  if(!orders)return;
  for(const order of orders.slice()){
    const outstanding=order.kind==='human'
      ?w.pawns.some(p=>p.id===order.id&&p.state!=='dead')
      :order.kind==='animal'?boardableAnimal421(animalById379(w,order.id))
      :order.kind==='packed654'?w.packed.some(x=>x.building.id===order.id):
        !!pileById(w,order.id)||w.pawns.some(p=>p.haul?.destination.type==='transport-pod410'
        &&p.haul.destination.loadSourceId===order.id&&p.haul.destination.structureId===order.podId);
    if(!outstanding||!structureById(w,order.podId))removePodLoadOrder410(w,order);
  }
}
