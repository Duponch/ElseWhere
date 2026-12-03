import type {ImportContext} from './convert.ts';
import {items,num,text,type XmlNode} from './xml.ts';
import {referencedThingId} from './rws-save.ts';
import {allowedAreaAllows} from '../../sim/allowed-area-state.ts';
import {burialReason,BURIAL_TICKS,graveAccepts,type BurialTask} from '../../sim/burial.ts';
import {validateBurials} from '../../sim/burial-save.ts';
import {carryStackLimit379} from '../../sim/carry-quantity-379.ts';
import {validConstructionBatchTask379,type ConstructionBatch379} from '../../sim/construction-batch-379.ts';
import {constructionCapacity} from '../../sim/construction-materials.ts';
import {constructionSiteFree,isConstruction} from '../../sim/construction-rules.ts';
import {constructionJobAllowed379} from '../../sim/construction-state-379.ts';
import {footprintCells} from '../../sim/definitions.ts';
import {reservedSource} from '../../sim/materials.ts';
import {materialAllowedForPlayer256} from '../../sim/material-permission-256.ts';
import {copyPileCondition} from '../../sim/pile-condition.ts';
import {blockedCells,reachableCells,routeToJob} from '../../sim/pathfinding.ts';
import {backgroundWorkRefusal} from '../../sim/colonist-backgrounds.ts';
import {workPriority} from '../../sim/work-types.ts';
import type {Cell,HaulTask,MaterialPile,Pawn,Structure} from '../../sim/types.ts';

type Context={ctx:ImportContext;p:Pawn;job:XmlNode;driver:XmlNode|undefined;toil:number|undefined;forced:boolean};
type Outcome={ok:true;detail?:string}|{ok:false;reason:string;origin?:'source'|'model'};
const refuse=(reason:string,origin?:'source'|'model'):Outcome=>({ok:false,reason,...origin?{origin}:{}});
const identity=(ctx:ImportContext,ref:string|undefined)=>ctx.thingIds.get(referencedThingId(ref)??'');
const distance=(a:Cell,b:Cell)=>(a.x-b.x)**2+(a.z-b.z)**2;

/** Core uses a separate burial wait after the corpse reaches the grave. The
 * native order already owns the same physical corpse and its exclusive grave. */
function resumeBurial(j:Context,grave:Structure,corpse:MaterialPile):Outcome {
 const {ctx,p,toil,forced,driver,job}=j,w=ctx.w;
 const body=w.pawns.find(actor=>actor.id===corpse.humanCorpse?.pawnId);
 if(!body?.body||body.body.pileId!==corpse.id)return refuse('Propriétaire vivant ou défunt de la dépouille non relié.','model');
 const held=corpse.owner.type==='pawn'&&corpse.owner.pawnId===p.id;
 if(toil!==1&&toil!==5&&toil!==7||held!==(toil!==1))return refuse('Étape Core de transport funéraire et possession de la dépouille incompatibles.','source');
 const source=corpse.owner;
 if(!held&&(source.type!=='ground'||p.interruptedCargo||!materialAllowedForPlayer256(corpse)))return refuse('Dépouille au sol non disponible pour ce transport.','model');
 if(!forced&&!workPriority(p,'haul'))return refuse('Transport désactivé pour ce colon.','model');
 const actor={...p};delete actor.interruptedCargo;
 if(burialReason(w,actor,body,true)||!graveAccepts(w,grave,body,p.id)||!allowedAreaAllows(w,p,grave))return refuse('Tombe ou dépouille indisponible pour la réservation native.','model');
 const remaining=num(driver,'ticksLeftThisToil'),phase=toil===1?'pickup':toil===5?'carry':'bury';
 if(phase==='bury'&&(!Number.isSafeInteger(remaining)||remaining!<1||remaining!>500||!footprintCells(grave).some(c=>Math.abs(p.x-c.x)+Math.abs(p.z-c.z)<=1)))return refuse('Attente de 500 ticks ou contact de la tombe non lisible.','source');
 const grid=blockedCells(w),reach=reachableCells(w,p,grid,new Set());
 if(source.type==='ground'&&routeToJob(w,source,reach,true)===null||routeToJob(w,grave,reach,true)===null)return refuse('La dépouille ou la tombe n’a plus de trajet praticable.','model');
 const task:BurialTask={bodyPawnId:body.id,corpseId:corpse.id,graveId:grave.id,phase,progress:phase==='bury'?Math.floor((500-remaining!)/10):0};
 if(task.progress>=BURIAL_TICKS)return refuse('Travail funéraire déjà achevé dans la source.','source');
 const prior={state:p.state,cargo:p.interruptedCargo,order:p.orders.active};
 delete p.interruptedCargo;p.burial=task;p.state=phase==='bury'?'working':'moving';if(forced)p.orders.active='bury';
 const errors=validateBurials(w,w.schemaVersion);
 if(errors.length){delete p.burial;p.state=prior.state;p.orders.active=prior.order;if(prior.cargo)p.interruptedCargo=prior.cargo;return refuse(errors.join(' '),'model');}
 p.path=[];p.moveCooldown=0;p.planCooldown=0;
 const detail=phase==='bury'?`Inhumation au contact : ${remaining} ticks Core restants, à la cadence locale.`:'Trajet funéraire repris avec sa dépouille et sa tombe.';
 return {ok:true,detail:items(job,'targetQueueB').length?`${detail} Les dépôts suivants restent hors du transport funéraire.`:detail};
}

/** HaulToContainer's target A is a physical stack, while target B and its
 * queue are actual resource containers. Core's count falls as the pawn picks
 * up units. Keep the held portion once and derive outstanding allocations. */
export function bindImportedContainerHaul452(j:Context):Outcome {
 const {ctx,p,job,toil,forced}=j,w=ctx.w,sourceId=identity(ctx,text(job,'targetA')),destinationId=identity(ctx,text(job,'targetB'));
 const source=w.piles.find(q=>q.id===sourceId),structure=w.structures.find(s=>s.id===destinationId);
 if(source?.humanCorpse&&structure?.grave)return resumeBurial(j,structure,source);
 const first=w.jobs.find(q=>q.id===destinationId);
 if(!first||!isConstruction(first)||first.kind==='install')return refuse('Le réceptacle Core ne correspond ni à un chantier de matériaux, ni à une tombe compatible.','model');
 if(!source)return refuse('La pile exacte du transport de chantier est introuvable.','source');
 if(toil!==1&&toil!==5&&toil!==6)return refuse('Toil Core de chantier absent ou instantané, sans état intermédiaire équivalent.','source');
 if(backgroundWorkRefusal(p,'build')||!forced&&!workPriority(p,'build'))return refuse('Le travail de construction est indisponible pour ce colon.','model');
 const pickup=toil===1,held=w.piles.find(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id);
 if(pickup&&source.owner.type!=='ground'||!pickup&&held!==source||held&&held.item!==source.item||w.packed.some(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id))return refuse('La pile en cours et la possession de la cargaison contredisent le toil Core.','source');
 const requested=num(job,'count'),carried=held?.quantity??0,limit=carryStackLimit379(w,p,source.item);
 if(pickup&&(!Number.isSafeInteger(requested)||requested!<1))return refuse('Quota Core restant de collecte illisible.','source');
 const wanted=pickup?Math.min(limit,carried+requested!):carried;
 if(wanted<1||wanted<carried)return refuse('La cargaison ne tient pas dans les mains du colon.','model');
 const grid=blockedCells(w),from=(c:Cell)=>reachableCells(w,c,grid,new Set()),reach=from(p);
 const pileQueue=items(job,'targetQueueA'),siteQueue=items(job,'targetQueueB');
 const sourceIds=[...new Set([source.id,...pileQueue.map(ref=>identity(ctx,text(ref)))])];
 const sources:ConstructionBatch379['sources']=[];
 let supply=carried;
 if(pickup)for(const id of sourceIds){
  if(supply===wanted)break;
  const q=w.piles.find(row=>row.id===id);
  if(!q||q.owner.type!=='ground'||q.item!==source.item||!materialAllowedForPlayer256(q)||!allowedAreaAllows(w,p,q.owner)||routeToJob(w,q.owner,reach,true)===null)continue;
  if(JSON.stringify(copyPileCondition(q))!==JSON.stringify(copyPileCondition(held??source)))continue;
  const amount=Math.min(wanted-supply,q.quantity-reservedSource(w,q.id,p.id));
  if(amount>0){sources.push({pileId:q.id,quantity:amount});supply+=amount;}
 }
 if(pickup&&sources[0]?.pileId!==source.id)return refuse('La première pile ne peut pas conserver sa réservation et son accès.','model');
 const siteIds=[...new Set(siteQueue.map(ref=>identity(ctx,text(ref))))].filter(id=>id!==first.id);
 const queued=siteIds.flatMap(id=>{const target=w.jobs.find(row=>row.id===id);return target?[target]:[];});
 const primary=identity(ctx,text(job,'targetC'));
 const destinations:ConstructionBatch379['destinations']=[];
 let allocated=0,start:Cell=p,currentReach=reach;
 for(let target:typeof first|undefined=first;target&&allocated<supply;){
  const path=routeToJob(w,target,currentReach,false);
  if(!constructionJobAllowed379(target)||!allowedAreaAllows(w,p,target)||!constructionSiteFree(w,target,p.id)||!path)break;
  const capacity=constructionCapacity(w,target,source.item,p.id);
  const amount=Math.min(supply-allocated,capacity);
  if(amount>0){destinations.push({jobId:target.id,quantity:amount});allocated+=amount;}
  if(allocated===supply)break;
  start=path.at(-1)??start;currentReach=from(start);
  const primaryJob=queued.find(row=>row.id===primary);
  const spare=!primaryJob||supply-allocated>constructionCapacity(w,primaryJob,source.item,p.id);
  queued.sort((a,b)=>distance(start,a)-distance(start,b));
  const index=queued.findIndex(row=>(spare||row.id===primary)&&isConstruction(row)&&row.kind!=='install'&&constructionJobAllowed379(row)&&allowedAreaAllows(w,p,row)&&constructionSiteFree(w,row,p.id)&&constructionCapacity(w,row,source.item,p.id)>0&&routeToJob(w,row,currentReach,false)!==null);
  target=index<0?undefined:queued.splice(index,1)[0];
 }
 if(destinations[0]?.jobId!==first.id||allocated<carried||pickup&&allocated===carried)return refuse('La capacité réservée du chantier ne couvre plus le chargement actuel.','model');
 let uncollected=allocated-carried;
 const remaining=sources.flatMap(row=>{const amount=Math.min(uncollected,row.quantity);uncollected-=amount;return amount?[{pileId:row.pileId,quantity:amount}]:[];});
 const haul:HaulTask={sourcePileId:source.id,quantity:allocated,phase:pickup?'pickup':'deliver',destination:{type:'job',jobId:first.id,forConstruction:true},carryPileId:held?.id??null,
  constructionBatch379:{item:source.item,sources:remaining,destinations}};
 if(!validConstructionBatchTask379(w,p,haul,w.schemaVersion))return refuse('Les quantités et réservations en file ne satisfont pas le transport natif.','model');
 p.haul=haul;delete p.interruptedCargo;if(forced)p.orders.active='haul';p.state='moving';p.path=[];p.moveCooldown=0;p.planCooldown=0;
 return {ok:true,detail:`Transport vers chantier : ${carried} unité(s) portée(s), ${remaining.length} pile(s) à prendre, ${destinations.length} dépôt(s) réservé(s). Les allocations sont reconstituées à partir des capacités conservées.`};
}
