import type {ImportContext} from './convert.ts';
import type {GapOrigin} from './gap-origin.ts';
import {at,num,text,type XmlNode} from './xml.ts';
import {referencedThingId} from './rws-save.ts';
import {serviceTargetAvailable439,serviceTargetClaimed439,serviceWorkerCapable439,serviceSpotValid439,validateService439} from '../../sim/service-order-439.ts';
import {serviceInteraction439} from '../../sim/service-order-geometry-439.ts';
import {isCrater439,CRATERS_439} from '../../sim/crater-data-439.ts';
import {isPlayerCasket271} from '../../sim/cryptosleep-state-271.ts';
import {validateCryptosleepTasks271} from '../../sim/cryptosleep-task-save-271.ts';
import {canStandAt} from '../../sim/furniture-travel.ts';
import {allowedAreaAllows} from '../../sim/allowed-area-state.ts';
import {reservedServiceCells} from '../../sim/service-reservations.ts';
import {deconstructionReserved} from '../../sim/deconstruction-rules.ts';
import {fuelStationReserved} from '../../sim/fuel.ts';
import {workPriority} from '../../sim/work-types.ts';
import type {Pawn} from '../../sim/types.ts';
import type {ServiceKind439} from '../../sim/service-order-state-439.ts';
import {blockedCells,canStep,reachableCells,routeToCell,routeToJob} from '../../sim/pathfinding.ts';
import {applyImportedMovement,readImportedMovement,importedMovementCell} from './import-movement.ts';

type Outcome={ok:true;detail:string}|{ok:false;reason:string;origin:GapOrigin};
/** Core Open/EjectFuel: init 0, InteractionCell travel 1, saved wait 2,
 * instantaneous effect 3. FillIn/RemoveBuilding: Touch travel 0, saved work 1,
 * instantaneous destruction 2. Travel owns no earned service progress;
 * conversion never performs the effect or invents earned work. */
export function bindImportedService439(ctx:ImportContext,p:Pawn,job:XmlNode,driver:XmlNode|undefined,def:string,node?:XmlNode):Outcome {
 const reject=(reason:string,origin:GapOrigin='source'):Outcome=>({ok:false,reason,origin}),w=ctx.w;
 if(!['Open','EjectFuel','FillIn'].includes(def))return reject('Type de service Core inconnu.');
 const kind:ServiceKind439=def==='Open'?'open':def==='EjectFuel'?'eject-fuel':'fill-in',toil=num(driver,'curToilIndex');
 if(w.schemaVersion<439)return reject('Service indisponible dans ce schéma.','model');
 if(!driver||!at(driver,'curToilIndex'))return reject('Index du toil Core absent.');
 const expectedClass='JobDriver_'+def,cls=driver.attrs?.Class;
 if(cls&&cls!==expectedClass&&cls!=='RimWorld.'+expectedClass)return reject('Classe du driver Core contradictoire.');
 const falseOrAbsent=(key:string)=>!at(driver,key)||text(driver,key)==='False';
 if(!falseOrAbsent('ended')||!falseOrAbsent('wantBeginNextToil')||!falseOrAbsent('asleep')||(at(driver,'nextToilIndex')&&num(driver,'nextToilIndex')!==-1))return reject('Driver terminé, transition de toil ou état source ambigu.');
 const traveling=toil===(kind==='fill-in'?0:1);
 if(traveling&&!node)return reject('Acteur source et lecteur de déplacement absents pour ce trajet.');
 if(!traveling&&toil!==(kind==='fill-in'?1:2))return reject('Effet instantané ou stade Core non traduisible sans exécuter le travail pendant l’import.','importer');
 const id=ctx.thingIds.get(referencedThingId(text(job,'targetA')??'')??''),s=w.structures.find(s=>s.id===id);
 if(!s)return reject('Cible source exacte absente.');
 if(traveling&&text(node,'pather/moving')!=='False'){
  const destination=text(node,'pather/destination'),cell=importedMovementCell(ctx,node,'pather/destination'),mode=text(node,'pather/peMode');
  if(mode&&mode!==(kind==='fill-in'?'Touch':'InteractionCell'))return reject('Mode d’arrivée source contradictoire avec le service.');
  if(destination&&(cell?kind==='fill-in'||cell.x!==serviceInteraction439(w,s).x||cell.z!==serviceInteraction439(w,s).z:ctx.thingIds.get(referencedThingId(destination)??'')!==s.id))return reject('Destination source contradictoire avec la cible du service.');
 }
 if(!w.service439?.some(d=>d.kind===kind&&d.targetId===s.id))return reject('Désignation source exacte absente ou contradictoire.');
 if(p.jobId!==null||p.haul||p.cooking||p.need||p.research||p.cleaning||p.recreation.task||p.ward||p.feed||p.tend||p.surgery||p.rescue||p.animalRescue||p.animalHandling||p.animalCare||p.animalFeed||p.trade||p.orbitalTrade||p.deepWork||p.hunting||p.firefighting||p.burial||p.equipmentTask||p.priorityWork||p.strip351||p.paintTask438||p.serviceTask439||p.cryptosleepTask||p.openCasket||p.shipCasketTask277||p.orders.active!==null||p.orders.queue.length)return reject('Acteur déjà occupé dans le modèle chargé.','model');
 if(!serviceTargetAvailable439(w,s,kind))return reject('La cible conservée ne permet pas ce service.','model');
 if(!serviceWorkerCapable439(w,p)||serviceTargetClaimed439(w,s.id,p.id)||deconstructionReserved(w,s.id,p.id)||kind==='eject-fuel'&&fuelStationReserved(w,s.id,p.id))return reject('Acteur ou réservation incompatible avec le service conservé.','model');
 if(text(job,'playerForced')!=='True'&&!workPriority(p,kind==='fill-in'?'build':'basic'))return reject('Travail désactivé pour cet acteur.','model');
 const blocked=traveling?blockedCells(w):undefined,occupied=new Set<number>();
 const movement=traveling?readImportedMovement(ctx,p,node,from=>{
  const reach=reachableCells(w,from,blocked!,occupied),path=kind==='fill-in'?routeToJob(w,s,reach):routeToCell(w,serviceInteraction439(w,s),reach);
  return path&&path.every(c=>allowedAreaAllows(w,p,c))?path:undefined;
 },(from,to)=>canStep(w,from,to,blocked!,occupied)&&allowedAreaAllows(w,p,to)):undefined;
 if(traveling&&!movement)return reject('La destination physique du service n’est plus accessible.','model');
 const spot=traveling?(movement!.path.at(-1)??{x:movement!.x,z:movement!.z}):kind==='fill-in'?{x:p.x,z:p.z}:serviceInteraction439(w,s);
 if(!canStandAt(w,spot)||!serviceSpotValid439(w,s,{kind,spot})||!allowedAreaAllows(w,p,spot)||reservedServiceCells(w,p.id).has(spot.z*w.width+spot.x)
  ||!traveling&&(p.x!==spot.x||p.z!==spot.z||p.moveCooldown!==0||(p.motion?.end??0)>w.tick))return reject('Le toil Core ne possède plus sa place de service physique.','model');
 let progress:number;
 if(traveling)progress=0;
 else if(kind==='fill-in'){
  if(!isCrater439(s.kind))return reject('Crater source non représenté.','model');
  const total=num(driver,'totalNeededWork'),left=num(driver,'workLeft');
  if(total!==CRATERS_439[s.kind].work||left===undefined||left<=0||left>total)return reject('Travail restant ou total du Crater source invalide.');
  progress=total-left;
 }else{
  const total=kind==='open'?300:120,left=num(driver,'ticksLeftThisToil');
  if(!Number.isSafeInteger(left)||left!<=0||left!>total)return reject('Horloge du toil d’attente Core absente ou invalide.');
  progress=total-left!;
 }
 const delegated=kind==='open'&&isPlayerCasket271(s);
 if(delegated&&progress%10!==0)return reject('La progression Core ne tient pas dans l’horloge de cryptosommeil locale par dix ticks.','model');
 const old={...p};
 if(movement)applyImportedMovement(p,movement);else{p.path=[];p.state='working';}p.planCooldown=0;
 p.serviceTask439={kind,targetId:s.id,spot,phase:delegated?'delegated':traveling?'approach':'work',progressCore:delegated?0:progress,lastWorkedAt:w.tick};
 if(delegated)p.cryptosleepTask={casketId:s.id,action:'open',phase:traveling?'approach':'opening',progressCore:progress,lastWorkedAt:w.tick};
 const errors=[...validateService439(w,w.schemaVersion),...delegated?validateCryptosleepTasks271(w):[]];
 if(errors.length){
  for(const key of Object.keys(p))if(!Object.hasOwn(old,key))delete (p as unknown as Record<string,unknown>)[key];
  Object.assign(p,old);return reject(errors.join(' '),'model');
 }
 return {ok:true,detail:movement?movement.detail+' Même acteur, cible et désignation de service conservés sans travail crédité pendant le trajet.':'Même acteur, cible, désignation et progression du toil conservés; reprise au contact sans exécuter son effet pendant l’import. La cadence locale reste de dix ticks Core.'};
}
