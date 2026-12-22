import {incrementRecord652} from './pawn-records-652.ts';
import {isCrater439,CRATERS_439,fillCrater439} from './crater-439.ts';
import {constructionSpeed} from './skills.ts';
import {physicalWorkFactor} from './health-rules.ts';
import {footprintCells} from './definitions.ts';
import {sameService439,validServiceCommand439,validServiceDesignationsField439,validServiceTaskField439,type ServiceKind439,type ServiceDesignation439,type ServiceCommand439,type ServiceTask439,type ServiceWorld439,type ServicePawn439} from './service-order-state-439.ts';
import {serviceInteraction439} from './service-order-geometry-439.ts';
import {isAncientCasket256,ancientCasketHasContents256} from './ancient-casket-state-256.ts';
import {planAncientCasketRelease256} from './ancient-casket-release-256.ts';
import {isPlayerCasket271} from './cryptosleep-state-271.ts';
import {applyCryptosleep271} from './cryptosleep-task-271.ts';
import {isShipCasket277} from './ship-casket-state-277.ts';
import {planShipCasketRelease277} from './ship-casket-transfer-277.ts';
import {isBurialContainer256} from './ancient-monument-runtime-256.ts';
import {planGraveRelease,commitGraveRelease} from './burial.ts';
import {fuelItem,fuelFillPerItem,fuelStationReserved} from './fuel.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {addMaterial,refreshStock} from './materials.ts';
import {groundCapacity,nearbyGround,groundPilesAt} from './ground-placement.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {isColonist} from './affiliation.ts';
import {medicalWorkRefusal} from './health-rules.ts';
import {allowedAreaReason} from './allowed-area-state.ts';
import {foggedCell256} from './exploration-state-256.ts';
import {deconstructionReserved} from './deconstruction-rules.ts';
import {reservedServiceCells} from './service-reservations.ts';
import {releaseWork} from './work-release.ts';
import {routeToCell,routeToJob,type Reachability} from './pathfinding.ts';
import type {World,Pawn,Structure,Cell,CommandResult} from './types.ts';
import type {NeedContext} from './needs.ts';

const same=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;
const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
const map=(w:World)=>w as ServiceWorld439,actor=(p:Pawn)=>p as ServicePawn439;
export const EJECTABLE_FUEL_KINDS_439=new Set(['fueled-stove','fueled-smithy','wood-generator','chemfuel-generator','pod-launcher']);
export function serviceTargetAvailable439(w:World,s:Structure,kind:ServiceKind439):boolean{
 if(w.schemaVersion<439||foggedCell256(w,s.z*w.width+s.x))return false;
 if(kind==='fill-in')return isCrater439(s.kind);
 if(kind==='eject-fuel')return EJECTABLE_FUEL_KINDS_439.has(s.kind)&&!!s.fuel&&s.fuel.ticks>0&&!s.casketWick;
 if(isAncientCasket256(s))return !!s.casket&&ancientCasketHasContents256(s.casket);
 if(isPlayerCasket271(s))return !!s.cryptosleep?.human;
 if(isShipCasket277(s))return !!s.shipCryptosleep277?.occupant;
 return isBurialContainer256(s.kind,w.schemaVersion)&&s.grave?.corpseId!==undefined;
}
export const serviceWanted439=(w:World):boolean=>w.schemaVersion>=439&&!!map(w).service439?.length;
export const serviceTargetClaimed439=(w:World,id:number,except?:number):boolean=>w.pawns.some(p=>p.id!==except&&(actor(p).serviceTask439?.targetId===id||p.openCasket?.casketId===id||p.cryptosleepTask?.casketId===id||p.shipCasketTask277?.casketId===id));
export function serviceWorkerCapable439(w:World,p:Pawn):boolean{
 return isColonist(p)&&!p.prisoner&&!p.draft&&!p.mental?.crisis&&!p.burning&&!p.flee&&!p.bombRefuge&&!p.heatRefuge&&!medicalWorkRefusal(p)&&p.state!=='dead'&&p.state!=='downed'&&!(p.stun&&p.stun.untilCore>w.tick*10);
}
/** Graphical designation only; a worker is chosen by BasicWorker later. */
export function applyServiceOrder439(w:World,c:ServiceCommand439):CommandResult{
 if(w.schemaVersion<439||!validServiceCommand439(c,w.nextId))return fail('Ordre de service invalide.');
 const orders=map(w).service439??[],s=w.structures.find(s=>s.id===c.targetId);
 if(!s)return fail('Le bâtiment cible n’existe plus.');
 if(c.enabled&&!serviceTargetAvailable439(w,s,c.kind))return fail('Ce bâtiment ne permet pas ce service.');
 const old=orders.find(d=>sameService439(d,c));
 if(c.enabled){if(old)return {ok:true};map(w).service439=[...orders,{kind:c.kind,targetId:c.targetId}];}
 else {
  if(!old)return fail('Aucun ordre de service à annuler.');
  // Service carries no cargo; cancellation reuses ordinary assignment release.
  for(const p of w.pawns)if(actor(p).serviceTask439&&sameService439(actor(p).serviceTask439!,c)){
   if(!releaseWork(w,p))return fail('Le service ne peut pas être interrompu ici.');delete actor(p).serviceTask439;
  }
  const kept=orders.filter(d=>!sameService439(d,c));if(kept.length)map(w).service439=kept;else delete map(w).service439;
 }
 for(const p of w.pawns)p.planCooldown=0;return {ok:true};
}
export interface ServiceProposal439 {giver:'Open'|'EjectFuel'|'FillIn';cell:Cell;path:Cell[];task:ServiceTask439}
export function serviceProposal439(w:World,p:Pawn,reach:Reachability,allows:(c:Cell)=>boolean,giver:ServiceProposal439['giver'],only?:number):ServiceProposal439|undefined{
 if(!serviceWanted439(w)||!serviceWorkerCapable439(w,p))return;
 const kind:ServiceKind439=giver==='FillIn'?'fill-in':giver==='Open'?'open':'eject-fuel';
 const orders=map(w).service439!.filter(d=>d.kind===kind&&(only===undefined||d.targetId===only)).map(d=>({d,s:w.structures.find(s=>s.id===d.targetId)})).filter((v):v is {d:ServiceDesignation439;s:Structure}=>!!v.s&&serviceTargetAvailable439(w,v.s,kind)&&!serviceTargetClaimed439(w,v.s.id,p.id)&&!deconstructionReserved(w,v.s.id,p.id)&&!(kind==='eject-fuel'&&fuelStationReserved(w,v.s.id,p.id)))
  .sort((a,b)=>(a.s.x-p.x)**2+(a.s.z-p.z)**2-((b.s.x-p.x)**2+(b.s.z-p.z)**2)||a.s.id-b.s.id);
 for(const {d,s}of orders){const preliminary=kind==='fill-in'?routeToJob(w,s,reach):undefined,spot=kind==='fill-in'?(preliminary?.at(-1)??{x:p.x,z:p.z}):serviceInteraction439(w,s);if(kind==='fill-in'&&!preliminary||!allows(spot)||reservedServiceCells(w,p.id).has(spot.z*w.width+spot.x))continue;const path=preliminary??routeToCell(w,spot,reach);if(path)return {giver,cell:spot,path,task:{...d,spot,phase:'approach',progressCore:0,lastWorkedAt:w.tick}};}
}
export function startService439(w:World,p:Pawn,proposal:ServiceProposal439):void{
 const s=w.structures.find(s=>s.id===proposal.task.targetId);if(!s)return;
 if(proposal.task.kind==='open'&&isPlayerCasket271(s)){
  // This existing physical transfer explicitly requires its completed native
  // cryptosleep task; delegate from admission rather than bypass that guard.
  const result=applyCryptosleep271(w,{type:'order-open-cryptosleep',pawnId:p.id,casketId:s.id});
  if(result.ok)actor(p).serviceTask439={...proposal.task,phase:'delegated'};else p.planCooldown=10;return;
 }
 actor(p).serviceTask439=proposal.task;p.path=proposal.path;p.state=p.path.length?'moving':'working';p.planCooldown=0;
}
export function serviceSpotValid439(w:World,s:Structure,t:Pick<ServiceTask439,'kind'|'spot'>):boolean{
 if(t.kind!=='fill-in')return same(t.spot,serviceInteraction439(w,s));
 const cells=footprintCells(s);return !cells.some(c=>same(c,t.spot))&&cells.some(c=>Math.max(Math.abs(c.x-t.spot.x),Math.abs(c.z-t.spot.z))===1);
}
function stop(p:Pawn):void{delete actor(p).serviceTask439;p.path=[];p.planCooldown=0;if(!p.moveCooldown&&!p.motion||p.state==='working')p.state='idle';}
function finish(w:World,p:Pawn,t:ServiceTask439):void{
 const kept=map(w).service439?.filter(d=>!sameService439(d,t));if(kept?.length)map(w).service439=kept;else delete map(w).service439;stop(p);refreshStock(w);for(const q of w.pawns)q.planCooldown=0;
}
/** EjectFuel is floor(current fuel), after 120 Core ticks; fractional reserve
 * disappears. New physical stacks are forbidden, as CompRefuelable.EjectFuel. */
export function ejectFuelAtService439(w:World,s:Structure,p:Pawn):boolean{
 const task=actor(p).serviceTask439;
 if(!task||task.kind!=='eject-fuel'||task.targetId!==s.id||task.phase!=='work'||task.progressCore!==120||task.lastWorkedAt!==w.tick||!same(p,task.spot)||p.moveCooldown!==0||(p.motion?.end??0)>w.tick)return false;
 if(!serviceTargetAvailable439(w,s,'eject-fuel'))return false;
 const item=fuelItem(s.kind),definition=ITEM_DEFINITIONS[item],count=Math.floor(s.fuel!.ticks/fuelFillPerItem(s.kind)),plans:{cell:Cell;count:number}[]=[];
 let remaining=count;
 for(const cell of nearbyGround(w,task.spot)){
  if(!remaining)break;if(groundPilesAt(w,cell).length)continue;
  const quantity=Math.min(remaining,definition.stackLimit);if(groundCapacity(w,cell,item)<quantity)continue;
  plans.push({cell,count:quantity});remaining-=quantity;
 }
 if(remaining||w.piles.length+plans.length>32768||!Number.isSafeInteger(w.nextId+plans.length))return false;
 for(const plan of plans){const id=w.nextId;addMaterial(w,definition.kind,plan.count,{type:'ground',...plan.cell},item);const pile=w.piles.find(p=>p.id===id)!;markPileContentWrite379(pile).forbidden=true;}
 s.fuel!.ticks=0;if(s.fuel!.burnRemainder!==undefined)s.fuel!.burnRemainder=0;if(s.power)s.power.on=false;
 refreshStock(w);return true;
}
function openAtService(w:World,s:Structure):boolean{
 if(isAncientCasket256(s)){const plan=planAncientCasketRelease256(w,s);return plan.ok&&plan.commit().ok;}
 if(isShipCasket277(s)){const plan=planShipCasketRelease277(w,s);return plan.ok&&plan.commit();}
 if(isBurialContainer256(s.kind,w.schemaVersion)){
  const plan=planGraveRelease(w,s);if(!plan||plan.corpseId===null)return false;
  const pile=w.piles.find(p=>p.id===plan.corpseId);if(!pile)return false;
  const cell=nearbyGround(w,s).find(c=>groundCapacity(w,c,pile)>=pile.quantity);return !!cell&&commitGraveRelease(w,s,{...plan,cell});
 }
 return false;
}
export function processService439(w:World,p:Pawn,ctx:NeedContext,light:()=>number=()=>1):boolean{
 const t=actor(p).serviceTask439;if(!t)return false;
 const s=w.structures.find(s=>s.id===t.targetId),ordered=map(w).service439?.some(d=>sameService439(d,t));
 if(!s||!ordered||!serviceTargetAvailable439(w,s,t.kind)){if(ordered)finish(w,p,t);else stop(p);return false;}
 if(t.phase==='delegated'){
  if(!p.cryptosleepTask){stop(p);return false;}return false;
 }
 if(!serviceWorkerCapable439(w,p)||serviceTargetClaimed439(w,s.id,p.id)||allowedAreaReason(w,p,t.spot)||!serviceSpotValid439(w,s,t)){stop(p);return false;}
 const contact=same(p,t.spot)&&p.moveCooldown===0&&(p.motion?.end??0)<=w.tick;
 if(!contact){t.phase='approach';t.progressCore=0;ctx.move(t.spot,true);return true;}
 p.path=[];p.state='working';
 if(t.phase==='approach'){t.phase='work';t.progressCore=0;t.lastWorkedAt=w.tick;return true;}
 if(t.lastWorkedAt===w.tick)return true;
 if(t.lastWorkedAt!==w.tick-1){t.progressCore=0;t.lastWorkedAt=w.tick;return true;}
 t.lastWorkedAt=w.tick;t.progressCore+=t.kind==='fill-in'?17*constructionSpeed(p)*physicalWorkFactor(p,'build')*light():10;
 const total=t.kind==='fill-in'&&isCrater439(s.kind)?CRATERS_439[s.kind].work:t.kind==='open'?300:120;if(t.progressCore<total)return true;
 // Imported waits retain individual Core ticks, including a final remainder
 // shorter than our ten-Core interval. The completed-service guard owns the
 // exact terminal value; never discard that last partial earned interval.
 t.progressCore=total;
 const completed=t.kind==='fill-in'?fillCrater439(w,s,p):t.kind==='eject-fuel'?ejectFuelAtService439(w,s,p):openAtService(w,s);
 if(!completed){t.progressCore=total-10;return true;}
 if(t.kind==='open')incrementRecord652(w,p,'ContainersOpened');
 ctx.event(t.kind==='fill-in'?`${p.name} a comblé le cratère.`:t.kind==='open'?`${p.name} a ouvert le contenant.`:`${p.name} a éjecté le combustible au sol.`);finish(w,p,t);return true;
}
export function reconcileService439(w:World):void{
 const orders=map(w).service439;if(!orders)return;
 const kept=orders.filter(d=>{const s=w.structures.find(s=>s.id===d.targetId);return !!s&&serviceTargetAvailable439(w,s,d.kind);});
 if(kept.length)map(w).service439=kept;else delete map(w).service439;
 for(const p of w.pawns){const t=actor(p).serviceTask439;if(t&&!kept.some(d=>sameService439(d,t)))stop(p);}
}
export function validateService439(w:World,version:number):string[]{
 if(!validServiceDesignationsField439(map(w),version))return ['Invalid service designations.'];
 const errors:string[]=[],claimed=new Set<number>();
 for(const d of map(w).service439??[]){const s=w.structures.find(s=>s.id===d.targetId);if(!s||!serviceTargetAvailable439(w,s,d.kind))errors.push('Missing executable service target.');}
 for(const p of w.pawns){
  if(!validServiceTaskField439(actor(p),version,w.tick,w.nextId,w.width,w.height)){errors.push('Invalid service task.');continue;}
  const t=actor(p).serviceTask439;if(!t)continue;const s=w.structures.find(s=>s.id===t.targetId);
  if(!s||!serviceWorkerCapable439(w,p)||!map(w).service439?.some(d=>sameService439(d,t))||claimed.has(t.targetId)||!serviceSpotValid439(w,s,t)||allowedAreaReason(w,p,t.spot)||p.jobId!==null||p.haul||p.cooking||p.need||p.research||p.cleaning||p.strip351||p.paintTask438||p.orders.active!==null||p.orders.queue.length)errors.push('Invalid service worker/claim.');
  if(t.phase==='delegated'?!p.cryptosleepTask||p.cryptosleepTask.action!=='open'||p.cryptosleepTask.casketId!==t.targetId:!!p.cryptosleepTask||!!p.openCasket||!!p.shipCasketTask277)errors.push('Invalid delegated opening owner.');
  if(t.kind==='fill-in'&&s&&isCrater439(s.kind)&&t.progressCore>=CRATERS_439[s.kind].work)errors.push('Invalid crater work progress.');
  if(t.phase==='work'&&(!same(p,t.spot)||p.moveCooldown!==0||(p.motion?.end??0)>w.tick||p.path.length||p.state!=='working'))errors.push('Service work lost settled contact.');
  claimed.add(t.targetId);
 }
 return errors;
}
