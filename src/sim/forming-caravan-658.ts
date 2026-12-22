/** Schema 658: correcting a caravan while it forms, read from RimWorld 1.6 Core
 * (CaravanFormingUtility, LordJob_FormAndSendCaravan).
 *
 * - RemovePawnFromCaravan: the person or the animal leaves the formation, which
 *   goes on. What it was packing towards a pack animal falls beside it and is
 *   loaded by the others while the goods are gathered
 *   (DropAllPackingCaravanThings); what it already carries is unloaded to
 *   storage (UnloadEverything). Nobody left able to own the caravan: the
 *   formation stops (StopFormingCaravan).
 * - LateJoinFormingCaravan: somebody of the colony joins at any step, its
 *   current job interrupted.
 * - ForceCaravanDepart: members in a mental state leave the caravan, mobilised
 *   ones are released, the downed are left behind (downedPawns.Clear), and the
 *   memo ForceDepartNow sends everybody to the exit with what is loaded.
 *   Absent while the caravan already leaves (LordToil_PrepareCaravan_Leave).
 * - Notify_PawnLost: a member who dies leaves the formation alone.
 * - A promised good that disappears is no longer loaded; the caravan leaves
 *   without it (the transferable counts what still exists).
 *
 * Adaptation: the loading plan is made at the order (schema 590), so the lines
 * of who leaves are given to the least busy of the others, and a newcomer
 * takes its share of the lines still waiting. */
import {interruptBusyFormationAnimal589} from './caravan-busy-animal-589.ts';
import {bestAnimalCarrier590} from './caravan-mass-590.ts';
import {endDraft} from './drafting.ts';
import {furnitureDropCell} from './furniture-transfer.ts';
import {cancelGroupPreparation,groupFormationAuthority,groupLog} from './group-authority.ts';
import {captureGroupMass,formationHeldPile566} from './group-capture.ts';
import {dropHeldLine567,leastBusy567,unloadLedger567} from './group-downed-member-567.ts';
import {groupAnimalFormationReason259,interruptFormationAnimal584,releaseGroupAnimals256,syncGroupAnimalsCarriedBy256} from './group-animal-formation-256.ts';
import {endGroupMemberJobs566,groupHumanAdmissionReason257,groupHumanHandler257,syncGroupHumanPassenger257} from './group-human-admission-257.ts';
import {usableGroupPackAnimal258} from './group-packed-animal-loading-258.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {hasMentalBreak} from './mental-state.ts';
import {assignPileOwner} from './pile-index.ts';
import {actualAnimalName256} from './starting-pet-state-256.ts';
import {animalSpecies} from './animal-species.ts';
import {bornUnloading658,leaveUnloading658,unloadsEverything658} from './unload-everything-658.ts';
import {animalBody} from './wildlife-health.ts';
import {planPawnDrops} from './work-release.ts';
import {localWorldGroups,pawnWorldGroup,registeredCampaign,registeredMap,withWorldGroup} from './world-map-context.ts';
import type {PreparingGroup} from './group-capture.ts';
import type {GroupSource} from './group-state.ts';
import type {ItemId} from './items.ts';
import type {Cell,CommandResult,Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {CampaignState,WorldGroupRecord} from './world-map-state.ts';

export type FormingCaravanCommand658=
 |{type:'forming-remove658';groupId:number;pawnId:number}
 |{type:'forming-add658';groupId:number;pawnId:number}
 |{type:'forming-depart658';groupId:number};
export function validFormingCaravanCommand658(v:unknown):v is FormingCaravanCommand658 {
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.getPrototypeOf(v)!==Object.prototype)return false;
 const keys=Reflect.ownKeys(v);if(keys.some(k=>typeof k!=='string'||!Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value')))return false;
 const c=v as Record<string,unknown>,id=(n:unknown)=>Number.isSafeInteger(n)&&Number(n)>0;
 return c.type==='forming-depart658'?keys.length===2&&id(c.groupId):(c.type==='forming-remove658'||c.type==='forming-add658')&&keys.length===3&&id(c.groupId)&&id(c.pawnId);
}
const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
const personName=(p:Pawn)=>p.name??'Cette personne';
const animalName=(a:WildAnimal)=>actualAnimalName256(a)??animalSpecies(a.species).label;
const member=(w:World,id:number)=>w.pawns.find(p=>p.id===id);
const beast=(w:World,id:number)=>w.wildlife?.animals.find(a=>a.id===id);

/** Members able to lead, to load and to carry; passengers are not. */
function handlersOf(w:World,g:PreparingGroup,except?:number):Pawn[] {
 return g.memberIds.filter(id=>id!==except&&!g.humanPreparation?.passengers.some(r=>r.pawnId===id)).map(id=>member(w,id)).filter((p):p is Pawn=>!!p&&groupHumanHandler257(p)&&!p.mental?.crisis);
}
const animalLines=(g:PreparingGroup)=>g.animalPreparation?.lines??[];
const carriesAnimal=(g:PreparingGroup,id:number)=>animalLines(g).some(l=>l.mode==='carry'&&l.handlerId===id);
const carriesPerson=(g:PreparingGroup,id:number)=>!!g.humanPreparation?.passengers.some(r=>r.carrierId===id);
const waitingLines=(g:PreparingGroup,id:number)=>g.manifest.reduce((n,l,i)=>n+Number(i>=g.cursor&&l.carrierId===id),0);
/** FindCarrier: the best pack animal of the caravan that is not over-encumbered. */
function packAnimal(w:World,g:PreparingGroup):number|undefined {
 const beasts=animalLines(g).filter(l=>l.mode==='lead').map(l=>beast(w,l.animalId)).filter((a):a is WildAnimal=>!!a&&usableGroupPackAnimal258(w,a,true));if(!beasts.length)return;
 const all=animalLines(g).map(l=>beast(w,l.animalId)).filter((a):a is WildAnimal=>!!a),ids=new Set([...g.memberIds,...all.map(a=>a.id)]);
 const mass=captureGroupMass(w.pawns.filter(p=>g.memberIds.includes(p.id)),w.piles.filter(p=>'pawnId'in p.owner&&ids.has(p.owner.pawnId)&&!formationHeldPile566(w,p)),!!g.freight,w.schemaVersion,w.packed.filter(p=>p.owner.type==='inventory'&&ids.has(p.owner.pawnId)),all,w);
 return mass&&bestAnimalCarrier590(mass.carriers.filter(c=>beasts.some(a=>a.id===c.pawnId)))?.pawnId;
}
function dropLoadedLine(g:PreparingGroup,i:number):void {unloadLedger567(g,g.manifest[i]!);g.manifest.splice(i,1);g.cursor--;}
function clearEmpty(g:PreparingGroup):void {
 if(g.bedrollLoading&&!g.bedrollLoading.manifest.length)delete g.bedrollLoading;
 if(g.animalPreparation&&!g.animalPreparation.lines.length)delete g.animalPreparation;
 if(g.humanPreparation?.undraftIds261&&!g.humanPreparation.undraftIds261.length)delete g.humanPreparation.undraftIds261;
}
/** An animal taken out: its load leaves with it, promises go to another one. */
function takeOutAnimal(w:World,g:PreparingGroup,id:number):void {
 const line=animalLines(g).find(l=>l.animalId===id);if(!line)return;
 if(line.mode==='carry'&&line.gathered){const p=member(w,line.handlerId);if(p)syncGroupAnimalsCarriedBy256(w,p);}
 // Already led to the meeting point: it stays roped there (hitching, 643).
 releaseGroupAnimals256(w,{...g,animalPreparation:{revision:1,lines:[line]}});
 g.animalPreparation!.lines=animalLines(g).filter(l=>l!==line);
 const other=packAnimal(w,g);
 for(let i=g.manifest.length-1;i>=0;i--){
  const row=g.manifest[i]!;if(row.animalCarrierId!==id)continue;
  if(i<g.cursor&&row.deliveredToAnimal){dropLoadedLine(g,i);continue;}
  if(other!==undefined)row.animalCarrierId=other;else delete row.animalCarrierId;
 }
 const beds=g.bedrollLoading;
 if(beds){
  beds.manifest=beds.manifest.filter(r=>!(r.animalCarrierId===id&&r.deliveredToAnimal));
  for(const r of beds.manifest)if(r.animalCarrierId===id){delete r.handoffReadyCore;if(other!==undefined&&!r.loaded)r.animalCarrierId=other;else delete r.animalCarrierId;}
 }
 clearEmpty(g);
}
/** A person taken out. Its duties go to the others; an animal or a person it
 * was to carry and nobody else can is taken out too. The ids are returned;
 * undefined: nobody is left to own the caravan, nothing was changed. */
function takeOutPerson(w:World,g:PreparingGroup,p:Pawn):{people:number[];animals:number[]}|undefined {
 const handlers=handlersOf(w,g,p.id);if(!handlers.length)return;
 const people=[p.id],animals:number[]=[],prep=g.humanPreparation;
 for(let i=g.cursor-1;i>=0;i--){
  const row=g.manifest[i]!;if(row.carrierId!==p.id)continue;
  if(row.deliveredToAnimal)row.carrierId=handlers[0]!.id;
  // In its hands towards a pack animal: back to the ground and to the queue.
  else if(row.animalCarrierId===undefined||p.state==='dead'||!dropHeldLine567(w,g,i,p))dropLoadedLine(g,i);
 }
 for(let i=g.cursor;i<g.manifest.length;i++)if(g.manifest[i]!.carrierId===p.id)g.manifest[i]!.carrierId=leastBusy567(handlers,q=>waitingLines(g,q.id)).id;
 const beds=g.bedrollLoading;
 if(beds){
  const waiting=(q:Pawn)=>beds.manifest.filter(r=>r.carrierId===q.id&&!r.loaded).length,requeued:typeof beds.manifest=[];
  beds.manifest=beds.manifest.filter(r=>{
   if(r.carrierId!==p.id)return true;
   if(r.loaded&&!r.deliveredToAnimal){
    const pack=w.packed.find(k=>k.building.id===r.structureId),cell=r.animalCarrierId!==undefined&&p.state!=='dead'&&pack?.owner.type==='inventory'?furnitureDropCell(w,p,p.id):undefined;
    if(pack&&cell){assignPileOwner(pack,{type:'ground',...cell});r.loaded=false;delete r.handoffReadyCore;r.carrierId=leastBusy567(handlers,waiting).id;requeued.push(r);}
    return false;
   }
   r.carrierId=leastBusy567(handlers,waiting).id;return true;
  });
  beds.manifest.push(...requeued);
 }
 for(const line of [...animalLines(g)])if(line.handlerId===p.id){
  if(line.mode==='carry'){
   if(line.gathered)syncGroupAnimalsCarriedBy256(w,p);
   const free=handlers.filter(q=>!carriesAnimal(g,q.id)&&!carriesPerson(g,q.id)),a=beast(w,line.animalId);
   if(!free.length){animals.push(line.animalId);takeOutAnimal(w,g,line.animalId);continue;}
   if(a)a.path=[];line.gathered=false;line.handlerId=leastBusy567(free,q=>animalLines(g).filter(l=>l.handlerId===q.id).length).id;continue;
  }
  line.handlerId=leastBusy567(handlers,q=>animalLines(g).filter(l=>l.handlerId===q.id).length).id;
 }
 const drop=(id:number)=>{
  g.memberIds=g.memberIds.filter(i=>i!==id);g.meeting=g.meeting.filter(e=>e.pawnId!==id);g.exits=g.exits.filter(e=>e.pawnId!==id);
  if(prep){prep.releaseIds=prep.releaseIds.filter(i=>i!==id);prep.passengers=prep.passengers.filter(r=>r.pawnId!==id);if(prep.undraftIds261)prep.undraftIds261=prep.undraftIds261.filter(i=>i!==id);}
 };
 for(const row of [...prep?.passengers??[]]){
  if(row.pawnId!==p.id&&row.carrierId!==p.id)continue;
  const patient=member(w,row.pawnId),carrier=member(w,row.carrierId);
  // The carried body is put down where its carrier stands.
  if(row.phase==='carry'&&patient&&carrier){syncGroupHumanPassenger257(w,carrier);patient.path=[];patient.motion=null;patient.moveCooldown=0;}
  if(row.pawnId===p.id)continue;
  const able=handlers.filter(q=>!carriesAnimal(g,q.id));
  if(!able.length){people.push(row.pawnId);drop(row.pawnId);continue;}
  row.phase='approach';row.carrierId=leastBusy567(able,q=>prep!.passengers.filter(r=>r.carrierId===q.id).length).id;
 }
 drop(p.id);clearEmpty(g);
 // Its own danger, fight or job keeps its route, as on a cancellation.
 if(!['dead','downed'].includes(p.state)&&!(p.flee||p.melee||p.shooting||p.burning||p.bombRefuge||p.heatRefuge||p.equipmentTask||p.need||p.haul||p.jobId!==null||p.cooking||p.tend||p.feed||p.ward||p.rescue||p.recreation?.task||p.mental?.crisis)){p.path=[];p.state='idle';}
 p.planCooldown=0;
 return {people,animals};
}

type Forming={root:CampaignState;record:WorldGroupRecord;map:World};
function forming(input:CampaignState,groupId:number):Forming|CommandResult {
 const root=registeredCampaign(input),record=root.worldGroups?.groups.find(r=>r.state.id===groupId);
 if(!unloadsEverything658(root.schemaVersion))return fail('Cette action demande une sauvegarde actuelle.');
 if(!record||!('manifest'in record.state)||record.localMapId===null||!record.state.travelPreparation||!record.state.humanPreparation)return fail('Cette caravane n’est plus en formation.');
 if(record.retreat261)return fail('Une retraite emmène tout le monde.');
 const map=registeredMap(root,record.localMapId);return map?{root,record,map}:fail('La carte de cette caravane n’est plus là.');
}
/** Runs on the group's own view; the second records are born once it is settled. */
function edit(f:Forming,change:(w:World,g:PreparingGroup)=>{people:readonly number[];animals:readonly number[]}|string):CommandResult {
 let out:{people:readonly number[];animals:readonly number[]}|string='Cette caravane n’est plus en formation.',before:PreparingGroup|undefined;
 withWorldGroup(f.root,f.record.state.id,w=>{const g=w.group;if(g&&'manifest'in g){before={...g};out=change(w,g);}});
 const result=out as {people:readonly number[];animals:readonly number[]}|string;
 if(typeof result==='string')return fail(result);
 if(before&&(result.people.length||result.animals.length))bornUnloading658(f.root,f.record,registeredMap(f.root,f.record.localMapId!)!,before,result.people,result.animals);
 return {ok:true};
}
function removeOne(w:World,g:PreparingGroup,id:number):{people:number[];animals:number[]}|string {
 const a=animalLines(g).some(l=>l.animalId===id)?beast(w,id):undefined;
 if(a){takeOutAnimal(w,g,id);groupLog(w,`${animalName(a)} ne part plus avec la caravane.`);return {people:[],animals:[id]};}
 const p=g.memberIds.includes(id)?member(w,id):undefined;if(!p)return 'Cette personne ne fait pas partie de la caravane.';
 const out=takeOutPerson(w,g,p);
 if(!out){groupLog(w,`${personName(p)} ne part plus avec la caravane : plus personne ne peut la mener, sa formation s’arrête.`);cancelGroupPreparation(w);return {people:[],animals:[]};}
 groupLog(w,`${personName(p)} ne part plus avec la caravane.`);return out;
}

/** Free stand cells around a point, closest first, in rings: Core's packing spot has no reserved place. */
function meetingCell(w:World,g:PreparingGroup,ok:(c:Cell)=>boolean):Cell|undefined {
 const used=new Set(g.meeting.map(m=>m.cell.z*w.width+m.cell.x)),o=g.rendezvous;
 for(let radius=0;radius<Math.max(w.width,w.height);radius++){
  const ring:Cell[]=[];
  for(let z=Math.max(0,o.z-radius);z<=Math.min(w.height-1,o.z+radius);z++)for(let x=Math.max(0,o.x-radius);x<=Math.min(w.width-1,o.x+radius);x++)if(Math.max(Math.abs(x-o.x),Math.abs(z-o.z))===radius&&!used.has(z*w.width+x))ring.push({x,z});
  const cell=ring.sort((a,b)=>((a.x-o.x)**2+(a.z-o.z)**2)-((b.x-o.x)**2+(b.z-o.z)**2)||a.z-b.z||a.x-b.x).find(ok);if(cell)return cell;
 }
}
/** A free edge cell beside the exit of the others (one exit spot, 583). */
function exitCell(w:World,g:PreparingGroup,ok:(c:Cell)=>boolean):Cell|undefined {
 const used=new Set(g.exits.map(e=>e.cell?e.cell.z*w.width+e.cell.x:-1)),o=g.exits.find(e=>e.cell)?.cell??g.rendezvous,edges:Cell[]=[];
 for(let x=0;x<w.width;x++)edges.push({x,z:0},{x,z:w.height-1});for(let z=1;z<w.height-1;z++)edges.push({x:0,z},{x:w.width-1,z});
 return edges.filter(c=>!used.has(c.z*w.width+c.x)).sort((a,b)=>((a.x-o.x)**2+(a.z-o.z)**2)-((b.x-o.x)**2+(b.z-o.z)**2)||a.z-b.z||a.x-b.x).find(ok);
}
/** The newcomer takes lines from the busiest until the shares are even. */
function shareLines(w:World,g:PreparingGroup,p:Pawn,reaches:(l:GroupSource)=>boolean):void {
 const handlers=handlersOf(w,g,p.id);
 for(let i=g.manifest.length-1;i>=g.cursor;i--){
  const line=g.manifest[i]!,busiest=handlers.slice().sort((a,b)=>waitingLines(g,b.id)-waitingLines(g,a.id)||a.id-b.id)[0];
  if(!busiest||waitingLines(g,busiest.id)-waitingLines(g,p.id)<2)return;
  if(line.carrierId===busiest.id&&reaches(line))line.carrierId=p.id;
 }
}
function addPerson(w:World,g:PreparingGroup,p:Pawn):string|undefined {
 const reason=groupHumanAdmissionReason257(w,p,true);if(reason)return reason;
 const authority=groupFormationAuthority(w,true),downed=p.state==='downed',prep=g.humanPreparation!;
 const carrier=downed?handlersOf(w,g).filter(q=>!carriesAnimal(g,q.id)&&authority.reachable(q,p)).sort((a,b)=>prep.passengers.filter(r=>r.carrierId===a.id).length-prep.passengers.filter(r=>r.carrierId===b.id).length||a.id-b.id)[0]:undefined;
 if(downed&&!carrier)return 'Aucun membre de la caravane ne peut rejoindre et porter cette personne à terre.';
 const actor=carrier??p,ok=(c:Cell)=>authority.stand(c)&&authority.reachable(actor,c);
 const meeting=meetingCell(w,g,ok),exit=exitCell(w,g,ok);if(!meeting||!exit)return 'Cette personne ne peut atteindre ni le rassemblement ni la sortie de la caravane.';
 // JobCondition.InterruptForced: the job in hand ends now, its cargo on the ground.
 if(!downed&&!p.draft&&!endGroupMemberJobs566(w,{...g,memberIds:[p.id]}))return 'La cargaison de travail ne peut pas être déposée sur la carte.';
 g.memberIds=[...g.memberIds,p.id];g.meeting=[...g.meeting,{pawnId:p.id,cell:meeting}];g.exits=[...g.exits,{pawnId:p.id,cell:exit}];
 if(carrier)prep.passengers=[...prep.passengers,{pawnId:p.id,carrierId:carrier.id,phase:'approach'}];
 else if(groupHumanHandler257(p))shareLines(w,g,p,l=>{const s=w.piles.find(i=>i.id===l.pileId);return !!s&&authority.sourceAccess(w,p,s)==='reachable';});
 return;
}
function addAnimal(w:World,g:PreparingGroup,a:WildAnimal):string|undefined {
 const carry=a.state==='downed'||animalBody(a).capacities.moving<=0,authority=groupFormationAuthority(w,true);
 const handler=handlersOf(w,g).filter(q=>(!carry||!carriesAnimal(g,q.id)&&!carriesPerson(g,q.id))&&authority.reachable(q,a)).sort((x,y)=>animalLines(g).filter(l=>l.handlerId===x.id).length-animalLines(g).filter(l=>l.handlerId===y.id).length||x.id-y.id)[0];
 if(!handler)return 'Aucun membre de la caravane ne peut mener cet animal.';
 delete a.animalThermalRefuge288;interruptBusyFormationAnimal589(w,a);interruptFormationAnimal584(w,a);
 const line={animalId:a.id,handlerId:handler.id,mode:carry?'carry' as const:'lead' as const,gathered:false};
 if(g.animalPreparation)g.animalPreparation.lines.push(line);else g.animalPreparation={revision:1,lines:[line]};
 if(!carry&&usableGroupPackAnimal258(w,a,true))for(let i=g.cursor;i<g.manifest.length;i++)g.manifest[i]!.animalCarrierId??=a.id;
 return;
}
/** Dialog_FormCaravan.AllSendablePawns, the part a click can still join. */
export function lateJoinRefusal658(map:World,id:number):string|undefined {
 const held=pawnWorldGroup(map,id);if(held&&'manifest'in held.state)return 'Déjà dans une caravane en formation.';
 const p=member(map,id);if(p)return groupHumanAdmissionReason257(map,p,true);
 const a=beast(map,id);if(!a)return 'Cette personne ou cet animal n’est plus sur la carte.';
 return localWorldGroups(map).some(r=>'manifest'in r.state&&animalLines(r.state).some(l=>l.animalId===id))?'Déjà dans une caravane en formation.':groupAnimalFormationReason259(map,a);
}
function join(f:Forming,id:number):CommandResult {
 const undo=leaveUnloading658(f.root,[id]),reason=lateJoinRefusal658(f.map,id);if(reason){undo();return fail(reason);}
 const result=edit(f,(w,g)=>{
  const p=member(w,id),a=beast(w,id),refused=p?addPerson(w,g,p):a?addAnimal(w,g,a):'Cette personne ou cet animal n’est plus sur la carte.';if(refused)return refused;
  groupLog(w,`${p?personName(p):animalName(a!)} rejoint la caravane en formation.`);return {people:[],animals:[]};
 });
 if(!result.ok)undo();return result;
}

/** GetForceDepartWarningMessage: what stays behind if the caravan leaves now. */
export interface ForceDepartWarning658 {waiting:{item:ItemId;quantity:number}[];packs:number[];staying:{id:number;name:string}[];held:{item:ItemId;quantity:number}[]}
const grouped=(rows:readonly {item:string;quantity:number}[]):{item:ItemId;quantity:number}[]=>{const sums=new Map<ItemId,number>();for(const r of rows){const item=r.item as ItemId;sums.set(item,(sums.get(item)??0)+r.quantity);};return [...sums].map(([item,quantity])=>({item,quantity}));};
/** ITab_Pawn_FormingCaravan: the goods still to load, one row per kind. */
export const waitingGoods658=(g:PreparingGroup):{item:ItemId;quantity:number}[]=>grouped(g.manifest.slice(g.cursor));
export function forceDepartWarning658(w:World,g:PreparingGroup):ForceDepartWarning658 {
 const staying:{id:number;name:string}[]=[];
 for(const id of g.memberIds){const p=member(w,id);if(p&&(p.state==='downed'||hasMentalBreak(p)||!!p.mental?.crisis||!!p.social?.fight))staying.push({id,name:personName(p)});}
 for(const l of animalLines(g)){const a=beast(w,l.animalId);if(a&&(a.state==='downed'||l.mode==='carry'))staying.push({id:a.id,name:animalName(a)});}
 const ids=new Set(staying.map(s=>s.id));
 return {waiting:waitingGoods658(g),packs:g.bedrollLoading?.manifest.filter(r=>!r.loaded).map(r=>r.structureId)??[],staying,held:grouped(w.piles.filter(p=>p.owner.type==='inventory'&&ids.has(p.owner.pawnId)))};
}
function depart(w:World,g:PreparingGroup):{people:number[];animals:number[]}|string {
 if(g.phase==='leaving')return 'La caravane rejoint déjà la sortie.';
 const staying=forceDepartWarning658(w,g).staying,gone=new Set(staying.map(s=>s.id)),people:number[]=[],animals:number[]=[];
 const leaving=g.memberIds.filter(id=>!gone.has(id));
 if(!planPawnDrops(w,new Set(leaving)))return 'La cargaison de travail ne peut pas être déposée sur la carte.';
 if(!leaving.some(id=>{const p=member(w,id);return !!p&&groupHumanHandler257(p);})){
  groupLog(w,'Plus personne ne peut mener la caravane : sa formation s’arrête.');cancelGroupPreparation(w);return {people,animals};
 }
 for(const s of staying){
  if(beast(w,s.id)){if(animalLines(g).some(l=>l.animalId===s.id)){takeOutAnimal(w,g,s.id);animals.push(s.id);}continue;}
  const p=g.memberIds.includes(s.id)?member(w,s.id):undefined;if(!p)continue;
  const out=takeOutPerson(w,g,p);if(!out)return 'Plus personne ne peut mener la caravane.';
  people.push(...out.people);animals.push(...out.animals);
 }
 for(const id of g.memberIds){const p=member(w,id);if(p?.draft)endDraft(w,p);}
 delete g.paused566;
 if(!endGroupMemberJobs566(w,g))return 'La cargaison de travail ne peut pas être déposée sur la carte.';
 g.humanPreparation!.releaseIds=[];delete g.humanPreparation!.undraftIds261;
 g.manifest.length=g.cursor;
 for(const l of g.manifest)if(l.animalCarrierId!==undefined&&!l.deliveredToAnimal)delete l.animalCarrierId;
 if(g.bedrollLoading){g.bedrollLoading.manifest=g.bedrollLoading.manifest.filter(r=>r.loaded);for(const r of g.bedrollLoading.manifest)if(!r.deliveredToAnimal){delete r.animalCarrierId;delete r.handoffReadyCore;}}
 clearEmpty(g);g.phase='leaving';
 groupLog(w,'La caravane part sans attendre, avec ce qui est déjà chargé.');
 return {people,animals};
}
export function applyFormingCaravan658(input:CampaignState,c:FormingCaravanCommand658):CommandResult {
 const f=forming(input,c.groupId);if('ok'in f)return f;
 if(c.type==='forming-remove658')return edit(f,(w,g)=>removeOne(w,g,c.pawnId));
 if(c.type==='forming-add658')return join(f,c.pawnId);
 return edit(f,depart);
}

/** Notify_PawnLost: a dead member or animal leaves the formation alone; an
 * unloading group keeps the living. False: the caller cancels, as before. */
export function loseFormingMember658(w:World,id:number):boolean {
 if(!unloadsEverything658(w.schemaVersion))return false;
 const root=registeredCampaign(w),record=root.worldGroups?.groups.find(r=>{
  const g=r.state;return r.localMapId!==null&&('manifest'in g?g.memberIds.includes(id)||animalLines(g).some(l=>l.animalId===id):g.phase==='unloading'&&(g.memberIds.includes(id)||!!g.animalIds?.includes(id)));
 });
 if(!record)return false;
 // Downed, in a crisis or fleeing: its goods wait for it (UnloadEverything stays set).
 if(record.state.phase==='unloading')return true;
 if(!('manifest'in record.state)||record.state.travelPreparation!==true||record.retreat261)return false;
 return withWorldGroup(root,record.state.id,view=>{
  const g=view.group;if(!g||!('manifest'in g))return false;
  if(beast(view,id)||animalLines(g).some(l=>l.animalId===id)){takeOutAnimal(view,g,id);return true;}
  const p=member(view,id);if(!p||p.state!=='dead'||!g.humanPreparation||!takeOutPerson(view,g,p))return false;
  groupLog(view,`${personName(p)} est perdu pour la caravane en formation ; les autres continuent.`);return true;
 })??false;
}
/** The transferables count what still exists: a promised stack that shrank or
 * vanished is loaded for what is left, and the caravan forms on. */
export function trimMissingGoods658(w:World,g:PreparingGroup,left:(pileId:number,item:ItemId)=>number):boolean {
 if(!unloadsEverything658(w.schemaVersion)||g.travelPreparation!==true)return false;
 const rest=new Map<number,number>(),missing:{item:ItemId;quantity:number}[]=[];
 for(let i=g.cursor;i<g.manifest.length;i++){
  const line=g.manifest[i]!,have=rest.get(line.pileId)??left(line.pileId,line.item),take=Math.min(have,line.quantity);
  rest.set(line.pileId,have-take);if(take===line.quantity)continue;
  missing.push({item:line.item,quantity:line.quantity-take});
  if(take>0)line.quantity=take;else{g.manifest.splice(i,1);i--;}
 }
 if(missing.length)groupLog(w,`La caravane partira sans des biens disparus : ${grouped(missing).map(r=>`${ITEM_DEFINITIONS[r.item].label} ×${r.quantity}`).join(', ')}.`);
 return missing.length>0;
}
