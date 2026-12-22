/** Schema 658: pods loaded, launched and landed together. Core 1.6 facts read
 * in CompTransporter (groupID, MaxCargoMass, CancelLoad), TransporterUtility,
 * Dialog_LoadTransporters (AssignTransferablesToRandomTransporters),
 * Command_LoadToTransporter (launchers connected by a flood fill),
 * LoadTransportersJobUtility and CompLaunchable, rewritten here.
 *
 * A group is the same `podGroup658` on several pods of one map (the smallest
 * pod identity). Its loading list is the existing `podLoadOrders410`: one line
 * a pod and a thing, a pile being spread over the pods as Core spreads it. */
import {placePlan656} from './auto-rebuild-656.ts';
import {footprintCells} from './definitions.ts';
import {FUEL_UNIT_TICKS} from './fuel.ts';
import {groupPackedMassGrams258} from './group-freight-mass-258.ts';
import {pileById} from './pile-identity-directory.ts';
import {blockedCells,hasReachableCell,reachableCells} from './pathfinding.ts';
import {releaseWork} from './work-release.ts';
import {releaseIdleWander300} from './idle-wander-300.ts';
import {carriedPassenger658} from './pod-carry-658.ts';
import {structureById} from './structure-navigation.ts';
import {targetBuildingPlayerUse263} from './world-target-building-263.ts';
import {launcherAtPod409,podLauncherPort409,POD_MASS_GRAMS_409} from './transport-pod-content-409.ts';
import {emptyPodContents409,podPayloadCount409,type PodContents409,type PodGroupCommand658} from './transport-flight-409.ts';
import {podAnimalGrams658,podCargoRefusal658,podAnimalRefusal658,podPersonRefusal658,usablePod410} from './transport-freight-410.ts';
import {itemGrams409,podMass409,podAlreadyOwned409,prepareDrops658} from './transport-pods-409.ts';
import {podPackOrderRefusal654} from './transport-pack-haul-654.ts';
import {removePodLoadOrder410,type PodLoadOrder410} from './transport-load-state-410.ts';
import {animalById379} from './animal-identity-directory-379.ts';
import type {Cell,CommandResult,Pawn,Structure,World} from './types.ts';

export const POD_GROUP_SCHEMA_658=658;
const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
const ok:CommandResult={ok:true};
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const id=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>0;
const ids=(v:unknown,max:number):v is number[]=>Array.isArray(v)&&v.length<=max&&Object.keys(v).length===v.length&&v.every(id)&&new Set(v).size===v.length;
export const POD_GROUP_MAX_658=64,POD_LINES_MAX_658=4096;

/** Every pod loaded together with this one, in map order; itself alone when
 * it was never grouped (a pod filled one thing at a time). */
export function podGroupOf658(world:Pick<World,'structures'>,pod:Structure):Structure[] {
  return pod.podGroup658===undefined?[pod]:world.structures.filter(s=>s.podGroup658===pod.podGroup658);
}
/** What the group may still take: Core compares the sum of the masses with
 * the sum of the capacities, never one pod with its own 150 kg. */
export function podRoomGrams658(world:World,pod:Structure):number|undefined {
  let room=0;
  for(const member of podGroupOf658(world,pod)){
    const grams=podMass409(member.podContents409??emptyPodContents409(),world.schemaVersion);if(grams===undefined)return;
    room+=POD_MASS_GRAMS_409-grams;
  }
  return room;
}
/** Launchers whose footprints touch by a side, from the first one. */
export function connectedLaunchers658(launchers:readonly Structure[]):Set<Structure> {
  const connected=new Set(launchers.slice(0,1));
  for(const reached of connected){
    const cells=footprintCells(reached);
    for(const other of launchers)if(!connected.has(other)&&footprintCells(other).some(c=>
      cells.some(x=>Math.abs(x.x-c.x)+Math.abs(x.z-c.z)===1)))connected.add(other);
  }
  return connected;
}
/** The pods that can be loaded in one go with this one: on launchers that
 * touch, not already part of another loading, in map order. */
export function podNeighbours658(world:World,pod:Structure):Structure[] {
  const own=launcherAtPod409(world,pod);if(!own)return [];
  const reach=connectedLaunchers658([own,...world.structures.filter(s=>s.kind==='pod-launcher'&&s!==own&&targetBuildingPlayerUse263(world,s))]);
  const queued=new Set((world.podLoadOrders410??[]).map(o=>o.podId));
  return world.structures.filter(s=>s.kind==='transport-pod'&&(s===pod||s.podGroup658===undefined&&!s.podContents409&&!queued.has(s.id))
    &&targetBuildingPlayerUse263(world,s)&&[...reach].some(l=>{const port=podLauncherPort409(l);return port.x===s.x&&port.z===s.z;}));
}

/** Someone is at work for this pod: an armful on its way, or an animal. */
export function podHauler658(p:Pawn,podIds:ReadonlySet<number>):boolean {
  return p.haul?.destination.type==='transport-pod410'&&podIds.has(p.haul.destination.structureId)
    ||p.animalRescue?.transportPod421===true&&podIds.has(p.animalRescue.spotId)||p.rescue?.load658!==undefined&&podIds.has(p.rescue.load658);
}
export function groupBusy658(world:World,group:readonly Structure[],except?:number):boolean {
  const podIds=new Set(group.map(s=>s.id));return world.pawns.some(p=>p.id!==except&&podHauler658(p,podIds));
}

export interface PodLoadChoice658 {people:readonly number[];animals:readonly number[];items:readonly {pileId:number;quantity:number}[];packed:readonly number[]}
interface Line658 {grams:number;quantity:number;make(podId:number,quantity:number):PodLoadOrder410}
/** AssignTransferablesToRandomTransporters: the heaviest transferable first,
 * each cut in equal shares (rounded up) over the pods, starting with the pod
 * whose list is the shortest; the last pod takes what remains. */
export function distributePodLoad658(podIds:readonly number[],lines:readonly Line658[]):PodLoadOrder410[] {
  const lists=podIds.map(()=>0),orders:PodLoadOrder410[]=[];
  for(const line of [...lines].sort((a,b)=>b.grams*b.quantity-a.grams*a.quantity)){
    const share=Math.ceil(line.quantity/podIds.length);let left=line.quantity,slot=0;
    for(let i=1;i<lists.length;i++)if(lists[i]!<lists[slot]!)slot=i;
    for(let i=0;i<podIds.length&&left>0;i++){
      const quantity=i===podIds.length-1?left:Math.min(share,left);
      orders.push(line.make(podIds[slot]!,quantity));lists[slot]!++;left-=quantity;slot=(slot+1)%podIds.length;
    }
  }
  return orders;
}

export interface PodGroupPlan658 {pods:Structure[];orders:PodLoadOrder410[];grams:number;capacity:number}
/** Every check of the loading dialog, before anything is written
 * (Dialog_LoadTransporters.CheckForErrors). */
export function planPodGroupLoad658(world:World,podIds:readonly number[],choice:PodLoadChoice658):PodGroupPlan658|string {
  const pods=podIds.map(podId=>usablePod410(world,podId));
  if(!pods.length||pods.some(p=>!p))return 'Chaque capsule doit être posée sur le port d’un lanceur.';
  const real=pods as Structure[],launchers=real.map(p=>launcherAtPod409(world,p)!);
  if(new Set(launchers).size!==launchers.length||connectedLaunchers658(launchers).size!==launchers.length)return 'Les capsules ne sont pas sur des lanceurs adjacents.';
  const queued=world.podLoadOrders410??[];
  if(real.some(p=>p.podGroup658!==undefined||queued.some(o=>o.podId===p.id)))return 'Un chargement est déjà en cours. Annulez-le pour en changer.';
  if(!choice.people.length&&!choice.animals.length&&!choice.items.length&&!choice.packed.length)return 'Choisissez au moins une personne, un animal ou un objet.';
  const taken=(kind:PodLoadOrder410['kind'],target:number)=>queued.some(o=>o.kind===kind&&o.id===target);
  const version=Number(world.schemaVersion),lines:Line658[]=[],first=real[0]!;
  // One search from the first pod, doors open, answers for every line.
  const access=reachableCells(world,{x:first.x,z:first.z},blockedCells(world),new Set());
  const reaches=(to:Cell)=>{
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const x=to.x+dx,z=to.z+dz;
      if(x>=0&&z>=0&&x<world.width&&z<world.height&&hasReachableCell(access,z*world.width+x))return true;}
    return false;
  };
  for(const person of choice.people){
    const p=world.pawns.find(a=>a.id===person),refusal=podPersonRefusal658(world,p);
    if(!p||refusal||taken('human',person))return refusal??'Cette personne est déjà attendue par une capsule.';
    if(!reaches(p))return `${p.name} ne peut pas atteindre la capsule.`;
    lines.push({grams:podMass409({people:[p],animals:[],piles:podAlreadyOwned409(world,p.id)},version)??0,quantity:1,make:podId=>({podId,kind:'human',id:person})});
  }
  for(const beast of choice.animals){
    const a=animalById379(world,beast);
    if(podAnimalRefusal658(a)||taken('animal',beast)||!reaches(a!))return 'Un animal choisi ne peut pas être chargé.';
    lines.push({grams:podAnimalGrams658(world,a!),quantity:1,make:podId=>({podId,kind:'animal',id:beast})});
  }
  for(const item of choice.items){
    const pile=pileById(world,item.pileId),grams=pile&&itemGrams409(pile.item,version);
    if(!pile||podCargoRefusal658(pile)||grams===undefined||taken('item',item.pileId)||item.quantity>pile.quantity)return 'Une pile choisie n’est plus disponible en cette quantité.';
    if(pile.owner.type==='ground'&&!reaches(pile.owner))return 'Une pile choisie est hors d’atteinte des capsules.';
    lines.push({grams,quantity:item.quantity,make:(podId,remaining)=>({podId,kind:'item',id:item.pileId,remaining})});
  }
  for(const building of choice.packed){
    const pack=world.packed.find(p=>p.building.id===building),refusal=podPackOrderRefusal654(world,undefined,building);
    if(!pack||refusal||taken('packed654',building))return refusal??'Ce meuble emballé est déjà attendu par une capsule.';
    if(pack.owner.type==='ground'&&!reaches(pack.owner))return 'Un meuble choisi est hors d’atteinte des capsules.';
    lines.push({grams:groupPackedMassGrams258(pack,version)??0,quantity:1,make:podId=>({podId,kind:'packed654',id:building})});
  }
  const held=real.reduce((sum,p)=>sum+(p.podContents409?podMass409(p.podContents409,version)??Infinity:0),0);
  const grams=held+lines.reduce((sum,l)=>sum+l.grams*l.quantity,0),capacity=real.length*POD_MASS_GRAMS_409;
  if(grams>capacity)return real.length===1?'La charge dépasse ce que la capsule peut porter.':'La charge dépasse ce que les capsules peuvent porter ensemble.';
  const orders=distributePodLoad658(real.map(p=>p.id),lines);
  if(queued.length+orders.length>POD_LINES_MAX_658)return 'La liste de chargement est trop longue.';
  return {pods:real,orders,grams,capacity};
}

export function validPodGroupCommand658(value:unknown):value is PodGroupCommand658 {
  if(!plain(value))return false;
  const keys=Object.keys(value).length;
  if(value.type==='pod-group-cancel658')return keys===2&&id(value.podId);
  if(value.type==='pod-auto658')return keys===3&&id(value.launcherId)&&typeof value.enabled==='boolean';
  return value.type==='pod-group-load658'&&keys===6&&ids(value.podIds,POD_GROUP_MAX_658)&&ids(value.people,256)&&ids(value.animals,256)&&ids(value.packed,1024)
    &&Array.isArray(value.items)&&value.items.length<=POD_LINES_MAX_658&&value.items.every(i=>plain(i)&&Object.keys(i).length===2&&id(i.pileId)&&id(i.quantity))
    &&new Set(value.items.map(i=>(i as {pileId:number}).pileId)).size===value.items.length;
}
export const isPodGroupCommand658=(c:{type?:unknown}|undefined):c is PodGroupCommand658=>c?.type==='pod-group-load658'||c?.type==='pod-group-cancel658'||c?.type==='pod-auto658';

/** Whoever carries something for these pods puts it down where they stand. */
export function releasePodHaulers658(world:World,podIds:ReadonlySet<number>):boolean {
  for(const p of world.pawns)if(podHauler658(p,podIds)&&!releaseWork(world,p))return false;
  return true;
}
const journal=(world:World,message:string)=>{world.events.push({tick:world.tick,type:'command',message});if(world.events.length>80)world.events.splice(0,world.events.length-80);};

/** The place Core calls the group's own: everything it holds falls around its
 * pods, the lists are cleared and the pods are no longer grouped. */
export function planPodGroupRelease658(world:World,group:readonly Structure[]):{commit():void}|undefined {
  const loaded=group.filter(p=>p.podContents409),drop=loaded.length?prepareDrops658(world,loaded.map(p=>({contents:p.podContents409!,anchor:p})),false):undefined;
  if(loaded.length&&!drop)return;
  return {commit(){
    releasePodHaulers658(world,new Set(group.map(p=>p.id)));
    drop?.commit();for(const p of group){delete p.podContents409;delete p.podGroup658;}
    const podIds=new Set(group.map(p=>p.id));
    for(const order of (world.podLoadOrders410??[]).filter(o=>podIds.has(o.podId)))removePodLoadOrder410(world,order);
  }};
}

export function applyPodGroupCommand658(world:World,command:PodGroupCommand658):CommandResult {
  if(Number(world.schemaVersion)<POD_GROUP_SCHEMA_658||!validPodGroupCommand658(command))return fail('Chargement groupé indisponible.');
  if(command.type==='pod-auto658'){
    const launcher=structureById(world,command.launcherId);
    if(launcher?.kind!=='pod-launcher'||!targetBuildingPlayerUse263(world,launcher))return fail('Lanceur introuvable.');
    if(command.enabled){launcher.autoPod658=true;placeAutoPod658(world,launcher);}else delete launcher.autoPod658;
    return ok;
  }
  if(command.type==='pod-group-cancel658'){
    const pod=structureById(world,command.podId);
    if(pod?.kind!=='transport-pod'||!targetBuildingPlayerUse263(world,pod))return fail('Capsule introuvable.');
    const group=podGroupOf658(world,pod),podIds=new Set(group.map(p=>p.id));
    if(pod.podGroup658===undefined&&!pod.podContents409&&!world.podLoadOrders410?.some(o=>o.podId===pod.id))return fail('Cette capsule n’a ni chargement ni passager.');
    const release=planPodGroupRelease658(world,group);
    if(!release)return fail('Il manque de la place pour décharger les capsules.');
    if(!releasePodHaulers658(world,podIds))return fail('Un porteur ne peut pas poser son chargement ici.');
    release.commit();return ok;
  }
  const plan=planPodGroupLoad658(world,command.podIds,command);
  if(typeof plan==='string')return fail(plan);
  const group=Math.min(...plan.pods.map(p=>p.id));
  for(const p of plan.pods)p.podGroup658=group;
  (world.podLoadOrders410??=[]).push(...plan.orders);
  // TransporterUtility.MakeLordsAsAppropriate: those who walk stop their job
  // and join the loading; one who cannot put down what they carry finishes.
  for(const id of command.people){
    const p=world.pawns.find(x=>x.id===id)!;
    if(carriedPassenger658(p)||p.draft)continue;
    releaseIdleWander300(p);if(p.need?.kind!=='sleep'&&releaseWork(world,p)){p.path=[];p.planCooldown=0;}
  }
  journal(world,'Le chargement des capsules de transport commence.');
  return ok;
}

/** CompLaunchable.Notify... then Building_PodLauncher.CheckPlacePod: with the
 * automatic setting on, a launcher left without a pod gets a blueprint. */
export function placeAutoPod658(world:World,launcher:Structure):void {
  if(!launcher.autoPod658)return;
  const port=podLauncherPort409(launcher);
  if(world.structures.some(s=>s.x===port.x&&s.z===port.z)||world.jobs.some(j=>j.x===port.x&&j.z===port.z))return;
  placePlan656(world,{type:'designate',kind:'transport-pod',orientation:0,material:'steel',x:port.x,z:port.z});
}

/** The pods of a flight, each with its own things. */
export function podShares658(contents:PodContents409,pods:readonly (readonly number[])[]|undefined):PodContents409[] {
  if(!pods)return [contents];
  return pods.map(list=>{
    const own=new Set(list),packed=contents.packed654?.filter(p=>own.has(p.building.id));
    return {people:contents.people.filter(p=>own.has(p.id)),animals:contents.animals.filter(a=>own.has(a.id)),
      piles:contents.piles.filter(p=>own.has(p.owner.type==='ground'?p.id:'pawnId'in p.owner?p.owner.pawnId:-1)),...packed?.length?{packed654:packed}:{}};
  });
}
export const podShareIds658=(contents:PodContents409):number[]=>[...contents.people.map(p=>p.id),...contents.animals.map(a=>a.id),
  ...contents.piles.filter(p=>p.owner.type==='ground').map(p=>p.id),...(contents.packed654??[]).map(p=>p.building.id)];
/** Saved shares: at least two pods, none empty, each thing in one of them. */
export function validPodShares658(value:unknown,contents:PodContents409):value is number[][] {
  if(!Array.isArray(value)||value.length<2||value.length>POD_GROUP_MAX_658||Object.keys(value).length!==value.length||value.some(v=>!ids(v,32768)||!v.length))return false;
  const all=(value as number[][]).flat(),expected=new Set(podShareIds658(contents));
  return all.length===expected.size&&new Set(all).size===all.length&&all.every(v=>expected.has(v));
}
export const podGroupHolds658=(group:readonly Structure[]):boolean=>group.some(p=>p.podContents409&&podPayloadCount409(p.podContents409)>0);
/** CompLaunchable.MaxLaunchDistance of a group: the least fuelled launcher. */
export function podGroupFuel658(world:World,group:readonly Structure[]):number {
  return Math.min(...group.map(p=>(launcherAtPod409(world,p)?.fuel?.ticks??0)/FUEL_UNIT_TICKS));
}
