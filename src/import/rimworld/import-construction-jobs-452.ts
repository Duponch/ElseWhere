/** Resume the actual Core building/mining visit through the existing native
 * Job owner. No target, material, damage, work, XP or effect is manufactured. */
import type {ImportContext} from './convert.ts';
import type {GapOrigin} from './gap-origin.ts';
import {at,num,text,type XmlNode} from './xml.ts';
import {referencedThingId} from './rws-save.ts';
import type {Cell,Job,Pawn} from '../../sim/types.ts';
import {allowedAreaAllows,allowedAreaOtherActivity} from '../../sim/allowed-area-state.ts';
import {idleOtherActivity300} from '../../sim/idle-wander-300.ts';
import {backgroundWorkRefusal} from '../../sim/colonist-backgrounds.ts';
import {medicalWorkRefusal,physicalWorkFactor} from '../../sim/health-rules.ts';
import {workPriority,workType} from '../../sim/work-types.ts';
import {isColonist} from '../../sim/affiliation.ts';
import {isConstruction,constructionSiteFree} from '../../sim/construction-rules.ts';
import {constructionJobAllowed379} from '../../sim/construction-state-379.ts';
import {constructionSupplied,constructionSkillRequired} from '../../sim/construction-materials.ts';
import {FLOOR_DEFINITIONS} from '../../sim/flooring.ts';
import {footprintCells} from '../../sim/definitions.ts';
import {isWallAttachment} from '../../sim/wall-torch-413.ts';
import {woodWallTouch301,isWoodWallFrame301} from '../../sim/wall-frame-kind-301.ts';
import {frameWorkProjectionUnits301} from '../../sim/frame-work-projection-301.ts';
import {jobDuration} from '../../sim/farming.ts';
import {setWorkUnits,workProgress} from '../../sim/work-progress.ts';
import {validateWorkProgress} from '../../sim/work-progress-save.ts';
import {validateConstruction} from '../../sim/construction-save.ts';
import {validFramePawn301} from '../../sim/finish-frame-save-301.ts';
import {validateMining} from '../../sim/mining-save.ts';
import {collapsedRockAt256} from '../../sim/collapsed-rocks-256.ts';
import {repairWanted} from '../../sim/repairs.ts';
import {validateBarriers} from '../../sim/barrier-save.ts';
import {ancientRepairTarget256,ancientRepairContact256} from '../../sim/ancient-monument-runtime-256.ts';
import {reservedServiceCells} from '../../sim/service-reservations.ts';
import {canStandAt} from '../../sim/furniture-travel.ts';
import {blockedCells,canStep,reachableCells,routeToCell,routeToJob,workNeighbours} from '../../sim/pathfinding.ts';
import {applyImportedMovement,importedMovementCell,readImportedMovement} from './import-movement.ts';

export type ImportedConstructionJob452={ctx:ImportContext;p:Pawn;node:XmlNode;job:XmlNode;driver:XmlNode|undefined;def:string;forced:boolean;toil:number|undefined};
type Outcome={ok:true;detail:string}|{ok:false;reason:string;origin:GapOrigin};
const same=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;
const reject=(reason:string,origin:GapOrigin='source'):Outcome=>({ok:false,reason,origin});

/** Mine/Repair: GotoThing0, work1. FinishFrame: GotoBuild0 (OnCell,
 * reserving its real contact on arrival), work1. Core saves no full path. */
export function bindImportedConstruction452(j:ImportedConstructionJob452):Outcome {
 const {ctx,p,node,job,driver,def,forced,toil}=j,w=ctx.w;
 if(!['Mine','ConstructFinishFrame','Repair'].includes(def))return reject('Famille de construction Core inconnue.');
 if(!driver||!at(driver,'curToilIndex')||toil!==num(driver,'curToilIndex')||toil!==0&&toil!==1)return reject('Toil Core de trajet ou de travail absent ou inconnu.');
 const cls=driver.attrs?.Class;
 if(cls&&cls!=='JobDriver_'+def&&cls!=='RimWorld.JobDriver_'+def)return reject('Classe du driver Core contradictoire.');
 const off=(key:string)=>!at(driver,key)||text(driver,key)==='False';
 if(!off('ended')||!off('wantBeginNextToil')||!off('asleep')||at(driver,'nextToilIndex')&&num(driver,'nextToilIndex')!==-1)return reject('Driver terminé ou transition de toil non consommée.');
 if(!isColonist(p)||p.state==='dead'||p.state==='downed'||p.health?.death||p.collapsePending||p.draft||p.mental?.crisis
  ||allowedAreaOtherActivity(p)||idleOtherActivity300(p)||p.idleWander300||p.frameToil301||p.postureUntilCore301!==undefined||medicalWorkRefusal(p))return reject('Acteur déjà occupé ou incapable dans le modèle chargé.','model');
 const ref=referencedThingId(text(job,'targetA')),id=ref?ctx.thingIds.get(ref):undefined;
 if(id===undefined)return reject('Identité native de la cible Core indisponible.','model');
 const sourceTarget=ctx.map.things.find(t=>t.id===ref);
 if(sourceTarget?.forbidden)return reject('La cible Core est interdite.');
 let target:Job|undefined,created=false;
 if(def==='Mine'){
  const index=w.tiles.findIndex(t=>t.terrain==='rock'&&(t.mineable?.id===id||collapsedRockAt256(t)?.id===id));
  if(index<0)return reject('Le Mineable exact n’est plus présent.','model');
  const cell={x:index%w.width,z:Math.floor(index/w.width)};
  const matches=w.jobs.filter(t=>t.kind==='mine'&&same(t,cell));
  if(matches.length!==1)return reject('La désignation native de minage exacte est absente ou ambiguë.','model');
  target=matches[0];
 }else if(def==='ConstructFinishFrame'){
  target=w.jobs.find(t=>t.id===id);
  if(!target||!isConstruction(target)||target.construction!=='frame'||target.furniture||target.clearance)return reject('La charpente Core exacte n’a pas de travail natif équivalent.','model');
  if(isWallAttachment(target.kind))return reject('Le travail OnCell de cette construction murale n’est pas représenté par le moteur natif.','model');
  if(!constructionSupplied(w,target)||!constructionSiteFree(w,target,p.id))return reject('Matériaux réellement livrés ou emprise de la charpente incompatibles.','model');
  const skill=target.kind==='lay-floor'&&target.floor?FLOOR_DEFINITIONS[target.floor].skill:constructionSkillRequired(target.kind,w.schemaVersion);
  if(p.skills.construction.level<skill)return reject('Compétence de construction insuffisante.','model');
 }else{
  const building=w.structures.find(s=>s.id===id);
  if(!building)return reject('Le bâtiment réparé exact est absent.','model');
  if(isWallAttachment(building.kind))return reject('La réparation OnCell de cette construction murale n’est pas représentée par le moteur natif.','model');
  const matches=w.jobs.filter(t=>t.kind==='repair'&&t.repair?.structureId===id);
  if(matches.length>1)return reject('Réservation native de réparation ambiguë.','model');
  target=matches[0];
  if(!target){
   if(w.jobs.some(t=>same(t,building))||!Number.isSafeInteger(w.nextId+1))return reject('La case de réparation est déjà engagée ou sans identité disponible.','model');
   target={id:w.nextId,kind:'repair',repair:{structureId:id},x:building.x,z:building.z,orientation:building.orientation,footprint:building.footprint,status:'pending',reservedBy:null,progress:0,escrow:{wood:0,food:0}};created=true;
  }
  if(!repairWanted(w,target))return reject('La réparation ne satisfait pas les règles natives de dommage, foyer ou démontage.','model');
  if(toil===1&&w.schemaVersion<453)return reject('Le compteur de réparation non sauvegardé par Core exige la frontière native de rechargement du schéma 453.','model');
  // Repair never serializes ticksToNextRepair. A saved field of that name
  // belongs to a different driver/mod, not to Core's post-load reset edge.
  if(at(driver,'ticksToNextRepair'))return reject('Compteur de réparation inattendu pour le driver Core.');
 }
 if(!target||target.status!=='pending'||target.reservedBy!==null||!constructionJobAllowed379(target)
  ||w.pawns.some(other=>other.id!==p.id&&(other.jobId===target!.id||other.orders.active===target!.id||other.orders.queue.includes(target!.id))))return reject('Cible interdite ou déjà réservée par un autre travail natif.','model');
 const work=workType(target);
 if(backgroundWorkRefusal(p,work)||physicalWorkFactor(p,def==='Mine'?'mine':'build')<=0||!forced&&!workPriority(p,work))return reject('Travail désactivé ou capacités physiques insuffisantes.','model');
 if(!allowedAreaAllows(w,p,target))return reject('La cible est hors de la zone autorisée.','model');
 const contact=(cell:Cell)=>def==='Repair'?ancientRepairContact256(w,{...p,...cell},target!):def==='Mine'?Math.max(Math.abs(cell.x-target!.x),Math.abs(cell.z-target!.z))===1:
  !footprintCells(target!).some(c=>same(cell,c))&&footprintCells(target!).some(c=>workNeighbours(c,target!.kind,woodWallTouch301(w,target!)).some(n=>same(n,cell)));
 let movement:ReturnType<typeof readImportedMovement>;
 if(toil===0){
  const mode=text(node,'pather/peMode'),raw=text(node,'pather/destination'),destination=importedMovementCell(ctx,node,'pather/destination');
  const destinationId=ctx.thingIds.get(referencedThingId(raw??'')??'');
  if(def==='ConstructFinishFrame'){
   if(mode!=='OnCell'||!destination||!contact(destination))return reject('La destination OnCell de GotoBuild ne prouve pas une vraie place de construction native.','model');
  }else if(mode!=='Touch'||!(destination?same(destination,target):destinationId===id))return reject('Destination ou mode de contact du trajet Core contradictoire.');
  const blocked=blockedCells(w),occupied=new Set<number>(),service=reservedServiceCells(w,p.id);
  movement=readImportedMovement(ctx,p,node,from=>{
   const reach=reachableCells(w,from,blocked,occupied),path=def==='ConstructFinishFrame'?routeToCell(w,destination!,reach):routeToJob(w,def==='Repair'?ancientRepairTarget256(w,target!):target!,reach);
   const end=path?.at(-1)??from;
   return path&&contact(end)&&!service.has(ctx.index(end))&&path.every(c=>allowedAreaAllows(w,p,c))?path:undefined;
  },(from,to)=>canStep(w,from,to,blocked,occupied)&&allowedAreaAllows(w,p,to));
  if(!movement)return reject('La place de travail réelle n’est plus accessible ou libre.','model');
 }else if(!contact(p)||!canStandAt(w,p)||!allowedAreaAllows(w,p,p)||reservedServiceCells(w,p.id).has(ctx.index(p))||p.moveCooldown!==0||(p.motion?.end??0)>w.tick)
  return reject('Le toil de travail Core n’a pas son acteur immobile au contact réel.','model');
 const candidate:Job={...target,...target.repair?{repair:{...target.repair}}:{},status:'active',reservedBy:p.id};
 let detail=`Driver ${def}, toil ${toil}, acteur et cible conservés; réservation portée par le vrai travail natif.`;
 if(def==='Mine'){
  const left=num(driver,'ticksToPickHit')??0;
  if(!Number.isSafeInteger(left)||left<0&&left!==-1000||left>25000)return reject('Compteur ticksToPickHit Core invalide.');
  if(toil===1&&left===0)return reject('Coup de pioche Core déjà dû : cette frontière immédiate n’a pas de représentation native sans créditer du travail.','model');
  candidate.progress=0;delete candidate.workRemainder;delete candidate.pickTicks;
  if(toil===1&&left>0){candidate.pickTicks=left;detail+=` Compteur restant ${left} ticks Core conservé comme première frappe restante, sans travail crédité; les frappes suivantes reprennent la cadence native par dix ticks.`;}
 }else if(def==='Repair'){
  candidate.progress=0;delete candidate.workRemainder;delete candidate.repair!.warmed;
  if(toil===1){candidate.repair!.loadedReset453=true;detail+=' Core ne sauvegarde pas ticksToNextRepair : sa vraie frontière de rechargement à zéro est conservée. Le premier point de vie attend le premier sous-pas physique natif, puis la cadence normale de réparation reprend.';}
 }else{
  const source=sourceTarget,done=num(source?.node,'workDone')??0,ticks=num(driver,'ticksLeftThisToil')??0;
  if(!source||source.cls!=='Frame'||!Number.isFinite(done)||done<0)return reject('Travail workDone de la charpente Core absent ou invalide.');
  if(!Number.isSafeInteger(ticks)||ticks<0||ticks>5000)return reject('Horloge du toil de construction Core invalide.');
  if(isWoodWallFrame301(candidate)){
   const single=Math.fround(done);
   if(single>=94.5)return reject('Travail Single de la charpente en bois hors du domaine natif.','model');
   candidate.frameWork301={required:94.5,done:single};setWorkUnits(candidate,frameWorkProjectionUnits301(single,94.5,jobDuration(w,candidate)));
  }else{
   if(workProgress(candidate)>=jobDuration(w,candidate)||Math.round(done*1000)!==Math.round(workProgress(candidate)*10000))return reject('Travail source et progression de la charpente native incompatibles.','model');
   if(toil===1)detail+=` Travail workDone ${done} conservé; durée restante du toil Core ${ticks} ticks non représentée pour ce type de charpente (cadence et règles natives conservées).`;
  }
 }
 const oldPawn={...p,orders:{...p.orders}},oldJob={...target},next=w.nextId;
 for(const key of Object.keys(target))if(!Object.hasOwn(candidate,key))delete (target as unknown as Record<string,unknown>)[key];
 Object.assign(target,candidate);if(created){w.jobs.push(target);w.nextId++;}
 p.jobId=target.id;if(forced)p.orders.active=target.id;p.planCooldown=0;
 if(movement){applyImportedMovement(p,movement);detail+=' '+movement.detail;}
 else {p.path=[];p.moveCooldown=0;p.state='working';delete p.motion;
  if(def==='ConstructFinishFrame'&&isWoodWallFrame301(target))p.frameToil301={kind:'work',jobId:target.id,ticksLeft:num(driver,'ticksLeftThisToil')??0};
 }
 const errors=[...validateWorkProgress(w,w.schemaVersion),...def==='Mine'?validateMining(w,w.schemaVersion):def==='Repair'?validateBarriers(w,w.schemaVersion):validateConstruction(w,w.schemaVersion)];
 if(!validFramePawn301(p,w.schemaVersion,true,w.tick*10))errors.push('Propriétaire natif du toil de charpente invalide.');
 if(errors.length){
  for(const key of Object.keys(p))if(!Object.hasOwn(oldPawn,key))delete (p as unknown as Record<string,unknown>)[key];Object.assign(p,oldPawn);
  if(created){w.jobs=w.jobs.filter(t=>t!==target);w.nextId=next;}else{for(const key of Object.keys(target))if(!Object.hasOwn(oldJob,key))delete (target as unknown as Record<string,unknown>)[key];Object.assign(target,oldJob);}
  return reject(errors.join(' '),'model');
 }
 return {ok:true,detail};
}
