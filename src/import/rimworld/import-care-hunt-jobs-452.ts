import type {ImportContext} from './convert.ts';
import type {GapOrigin} from './gap-origin.ts';
import {items,num,text,type XmlNode} from './xml.ts';
import {referencedThingId} from './rws-save.ts';
import {applyImportedMovement,importedMovementCell,readImportedMovement} from './import-movement.ts';
import {effectiveCore297} from '../../sim/core-phase-297.ts';
import {tendingReason,tendingPlaceValid} from '../../sim/tending.ts';
import {bedsideAccess} from '../../sim/care-access.ts';
import {validTendShape,validateCare} from '../../sim/care-save.ts';
import {animalCareProposal} from '../../sim/animal-care.ts';
import {validateDomesticAnimals} from '../../sim/domestic-save.ts';
import {isMedicine,medicineAllowed,type TendMedicine} from '../../sim/medicine-rules.ts';
import {reservedSource} from '../../sim/materials.ts';
import {medicineClaims} from '../../sim/medicine-logistics.ts';
import {materialAllowedForPlayer256} from '../../sim/material-permission-256.ts';
import {allowedAreaAllows} from '../../sim/allowed-area-state.ts';
import {canStandAt} from '../../sim/furniture-travel.ts';
import {reservedServiceCells} from '../../sim/service-reservations.ts';
import {adjacent,blockedCells,canStep,reachableCells,routeToCell,routeToJob} from '../../sim/pathfinding.ts';
import {huntingProposal} from '../../sim/hunting.ts';
import {validateHunting} from '../../sim/hunting-save.ts';
import {meleeContact} from '../../sim/melee-space.ts';
import {equippedWeapon} from '../../sim/equipment-rules.ts';
import {rangedWeaponProfile} from '../../sim/ranged-statistics.ts';
import {captureWorldShotGrid} from '../../sim/combat-world.ts';
import {findShotLine} from '../../sim/combat-space.ts';
import {isExplosiveAnimal256} from '../../sim/animal-death-explosion-v256.ts';
import {storageCells,storageCellAccepts} from '../../sim/shelf-storage.ts';
import {storageCapacity} from '../../sim/ground-placement.ts';
import {workPriority} from '../../sim/work-types.ts';
import type {Cell,Pawn} from '../../sim/types.ts';

export type ImportedCareHuntJob452={ctx:ImportContext;p:Pawn;node:XmlNode;job:XmlNode;driver:XmlNode|undefined;def:string;forced:boolean;toil:number|undefined};
type Outcome={ok:true;detail:string}|{ok:false;reason:string;origin:GapOrigin};
const reject=(reason:string,origin:GapOrigin='source'):Outcome=>({ok:false,reason,origin});
const accept=(detail:string):Outcome=>({ok:true,detail});
const same=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;
const ref=(j:ImportedCareHuntJob452,key:string)=>j.ctx.thingIds.get(referencedThingId(text(j.job,key))??'');
const integer=(n:number|undefined,min:number,max=Number.MAX_SAFE_INTEGER):n is number=>Number.isSafeInteger(n)&&n!>=min&&n!<=max;

/** Commit only after native domain validation. No injury, medicine, corpse,
 * designation, ledger or RNG is changed by a failed (or successful) binding. */
function bind(j:ImportedCareHuntJob452,apply:()=>void,check:()=>string[],detail:string):Outcome {
 const old={...j.p,orders:{...j.p.orders}};
 apply();const errors=check();if(!errors.length)return accept(detail);
 for(const key of Object.keys(j.p))if(!Object.hasOwn(old,key))delete (j.p as unknown as Record<string,unknown>)[key];
 Object.assign(j.p,old);return reject(errors.join(' '),'model');
}

function movement(j:ImportedCareHuntJob452,target:Cell,mode:'OnCell'|'Touch'|'ClosestTouch'|'InteractionCell',thingId?:number,stop?:Cell){
 const {ctx,p,node}=j,w=ctx.w,grid=blockedCells(w),occupied=new Set<number>();
 // A present, different source destination is evidence against this stage.
 const raw=text(node,'pather/destination'),cell=importedMovementCell(ctx,node,'pather/destination'),id=ctx.thingIds.get(referencedThingId(raw)??'');
 const sourceMode=text(node,'pather/peMode'),moving=text(node,'pather/moving')==='True';
 // GenPath.ResolvePathMode runs BEFORE Pawn_PathFollower persists its mode:
 // InteractionCell is a cell/OnCell; ClosestTouch becomes OnCell or Touch.
 const compatible=mode==='InteractionCell'?sourceMode==='OnCell':mode==='ClosestTouch'?sourceMode==='OnCell'||sourceMode==='Touch':sourceMode===mode;
 if(moving&&(!compatible||!(cell?same(cell,target):thingId!==undefined&&id===thingId)))return;
 return readImportedMovement(ctx,p,node,from=>{
  const reach=reachableCells(w,from,grid,occupied);
  if(stop)return routeToCell(w,stop,reach);
  return (moving?sourceMode==='Touch':mode==='ClosestTouch'||mode==='Touch')?routeToJob(w,target,reach,!moving&&mode==='ClosestTouch'):routeToCell(w,target,reach);
 },(from,to)=>canStep(w,from,to,grid,occupied)&&allowedAreaAllows(w,p,to));
}

/** Core TendPatient reserves the concrete medicine quantity independently of
 * job.count (PickupMedicine actually overwrites count with an unmet quota). */
function medicineReservation(j:ImportedCareHuntJob452,id:number):number|undefined {
 const jobId=text(j.job,'loadID');if(!jobId)return;
 const rows=items(j.ctx.map.node,'reservationManager/reservations').filter(r=>
  text(r,'job')==='Job_'+jobId&&j.ctx.thingIds.get(referencedThingId(text(r,'claimant'))??'')===j.p.id
  &&j.ctx.thingIds.get(referencedThingId(text(r,'target'))??'')===id);
 if(rows.length!==1)return;
 const quantity=num(rows[0],'stackCount');return integer(quantity,1,25)?quantity:undefined;
}

function tend(j:ImportedCareHuntJob452):Outcome {
 const {ctx,p,job,driver,toil,forced}=j,w=ctx.w,id=ref(j,'targetA'),patient=w.pawns.find(q=>q.id===id),animal=w.wildlife?.animals.find(a=>a.id===id);
 if(!patient&&!animal)return reject('Patient original absent de la carte convertie.','model');
 if(text(job,'draftedTend')==='True'||p.draft)return reject('Le soin mobilisé Core et son attente couplée ne sont pas repris par ce traducteur.','importer');
 if(text(job,'endAfterTendedOnce')==='True')return reject('La limite Core à un seul soin ne possède pas de marqueur dans la tâche native.','model');
 const usesMedicine=text(driver,'usesMedicine')==='True',travel=usesMedicine?10:0,wait=travel+3,pickup=usesMedicine&&toil===3,working=toil===wait;
 if(toil!==travel&&!working&&!pickup)return reject('Toil Core de soin instantané, collecte opportuniste ou transfert d’inventaire non traduit.','importer');
 const medicineId=ref(j,'targetB'),pile=w.piles.find(q=>q.id===medicineId),held=w.piles.filter(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id);
 let medicine:TendMedicine|undefined;
 if(usesMedicine){
  if(!pile||!isMedicine(pile.item)||!materialAllowedForPlayer256(pile))return reject('Le médicament exact du soin est absent ou interdit.','model');
  if(pickup){
   const quantity=medicineReservation(j,pile.id);
   if(quantity===undefined)return reject('Quantité réservée Core du médicament absente ou illisible.');
   if(pile.owner.type!=='ground'||held.length||quantity>pile.quantity-reservedSource(w,pile.id)||medicineClaims(w,pile.id)>=10)return reject('La réservation réelle du médicament ne peut pas être reprise.','model');
   medicine={item:pile.item,sourcePileId:pile.id,carryPileId:null,quantity};
  }else{
   if(held.length!==1||held[0]!==pile||pile.quantity>25)return reject('Le médicament n’est pas réellement porté par le médecin; transfert d’inventaire non traduit.','importer');
   medicine={item:pile.item,sourcePileId:pile.id,carryPileId:pile.id,quantity:pile.quantity};
  }
 }else if(held.length||p.interruptedCargo)return reject('Un soin sans médicament ne peut pas reprendre une autre cargaison.','model');
 const left=num(driver,'ticksLeftThisToil');
 if(working&&!integer(left,1,6000))return reject('Horloge restante du soin Core absente ou hors des bornes natives.');
 const doctor={...p};delete doctor.interruptedCargo;
 const view={...w,pawns:w.pawns.map(q=>q===p?doctor:q)};
 const reach=reachableCells(w,p,blockedCells(w),new Set());
 let spot:Cell|undefined;
 if(patient){
  const reason=tendingReason(view,doctor,patient===p?doctor:patient,true);if(reason)return reject(reason,'model');
  if(!forced&&!workPriority(p,'doctor'))return reject('Le travail de médecin est désactivé.','model');
  if(medicine&&!medicineAllowed(patient,medicine.item))return reject('La politique du patient refuse le médicament original.','model');
  const savedSpot=importedMovementCell(ctx,j.node,'pather/destination');
  spot=working?{x:p.x,z:p.z}:patient===p?{x:p.x,z:p.z}:savedSpot&&tendingPlaceValid(w,p,patient,{patientId:patient.id,spot:savedSpot,phase:'approach',progress:0})?savedSpot:bedsideAccess(w,p,patient,reach,undefined,true)?.spot;
 }else if(animal){
  if(!workPriority(p,'doctor'))return reject('Le soin animal forcé sans priorité ne possède pas de marqueur natif.','model');
  // Ask the real provider about this exact animal without selecting another
  // animal or a replacement drug. The proposal is read-only.
  const proposal=animalCareProposal({...view,piles:[],wildlife:{...w.wildlife!,animals:[animal]}},doctor,reach);
  if(!proposal||proposal.task.animalId!==animal.id)return reject('Le patient animal original ne permet pas le soin vétérinaire natif.','model');
  spot=working?{x:p.x,z:p.z}:proposal.task.spot;
  const care=animal.domestic?.care;
  if(medicine&&!(care==='best'||care==='industrial'&&medicine.item!=='glitterworld-medicine'||care==='herbal'&&medicine.item==='herbal-medicine'))return reject('La politique de l’animal refuse le médicament original.','model');
 }
 if(!spot||reservedServiceCells(w,p.id).has(ctx.index(spot)))return reject('La place de soin native est absente ou déjà réservée.','model');
 const phase=pickup?'pickup':working?'tend':'approach';
 const task={patientId:id!,spot,phase,progress:0,...working?{duration:left!}:{},...usesMedicine?{useMedicine:true as const,medicine}:{}} as const;
 if(patient&&!tendingPlaceValid(w,p,patient,task)||animal&&!adjacent(spot,animal)||!canStandAt(w,spot)||working&&((p.motion?.end??0)>w.tick||p.moveCooldown>0))return reject('Le travail de soin Core n’est pas au contact physique de sa vraie cible.','model');
 const target=pickup&&pile?.owner.type==='ground'?pile.owner:animal??spot,route=working?undefined:movement(j,target,pickup||animal?'ClosestTouch':patient===p?'OnCell':'InteractionCell',pickup?pile?.id:id,pickup?undefined:spot);
 if(!working&&!route)return reject('Le trajet de soin Core ne peut pas atteindre sa cible native.','model');
 return bind(j,()=>{
  delete p.interruptedCargo;p.planCooldown=0;
  if(route)applyImportedMovement(p,route);else{p.path=[];p.moveCooldown=0;delete p.motion;p.state='working';}
  if(patient){p.tend=task;if(forced)p.orders={...p.orders,active:'tend'};}
  else p.animalCare={animalId:id!,spot,phase:working?'treat':pickup?'pickup':'approach',progress:0,...working?{duration:left!}:{},...medicine?{medicine}:{}};
 },()=>patient?[...(!validTendShape(p.tend,w.schemaVersion,w)?['Invalid native tending shape.']:[]),...validateCare(w,undefined,new Set([p.id,id!]))]:validateDomesticAnimals(w,w.schemaVersion),
 `Patient et médicament originaux, quantités et place réservées par le soin natif. ${working?'Intervalle restant Core conservé sans inventer la durée initiale non sauvegardée; progression native à zéro sur cet intervalle restant, cadence de dix ticks Core.':route!.detail}`);
}

function huntHaul(j:ImportedCareHuntJob452):Outcome {
 const {ctx,p,toil,forced}=j,w=ctx.w,id=ref(j,'targetA'),pile=w.piles.find(q=>q.id===id),cell=importedMovementCell(ctx,j.job,'targetB');
 if(!pile||pile.kind!=='corpse'||pile.quantity!==1||!cell)return reject('Cadavre original ou dépôt Core de la chasse absent.','model');
 const held=pile.owner.type==='pawn'&&pile.owner.pawnId===p.id;
 if(toil!==14&&toil!==16||toil===14&&held||toil===16&&!held)return reject('Toil de portage de chasse instantané ou possession incohérente.','importer');
 if(!held&&(pile.owner.type!=='ground'||pile.forbidden||p.interruptedCargo)||held&&w.piles.some(q=>q!==pile&&q.owner.type==='pawn'&&q.owner.pawnId===p.id))return reject('La possession réelle du cadavre ne correspond pas au portage Core.','model');
 const slot=storageCells(w).find(s=>same(s,cell));
 if(!slot||!storageCellAccepts(w,slot,pile)||storageCapacity(w,slot,pile,p.id)<1||!allowedAreaAllows(w,p,slot)||reservedSource(w,pile.id,p.id)>0)return reject('Le cadavre ou le dépôt exact ne peut pas être réservé.','model');
 if(!forced&&!workPriority(p,'hunt'))return reject('Le travail de chasse est désactivé.','model');
 const reach=reachableCells(w,p,blockedCells(w),new Set());
 if(!routeToJob(w,slot,reach,true))return reject('Dépôt original de chasse inaccessible.','model');
 const target=held?slot:pile.owner.type==='ground'?pile.owner:undefined,route=target&&movement(j,target,'ClosestTouch',held?undefined:pile.id);
 if(!route)return reject('Le portage de chasse ne peut pas rejoindre sa cible réelle.','model');
 return bind(j,()=>{delete p.interruptedCargo;p.haul={sourcePileId:pile.id,carryPileId:held?pile.id:null,quantity:1,phase:held?'deliver':'pickup',destination:{type:'stockpile',stockpileId:slot.id,forHunting:true}};if(forced)p.orders={...p.orders,active:'haul'};applyImportedMovement(p,route);},()=>[],
 'Cadavre réel et dépôt original réservés par le transport natif de chasse. '+route.detail);
}

function hunt(j:ImportedCareHuntJob452):Outcome {
 const {ctx,p,driver,toil,forced}=j,w=ctx.w;
 if(toil===14||toil===16)return huntHaul(j);
 if(toil!==2&&toil!==9&&toil!==10)return reject('Toil de tir, saut ou effet instantané de chasse non traduit; la posture de tir ne peut pas être réinitialisée.','importer');
 const id=ref(j,'targetA'),animal=w.wildlife?.animals.find(a=>a.id===id);
 if(!animal||animal.state==='dead')return reject('Animal vivant original absent; aucun cadavre ou décès n’est inventé.','model');
 if(p.interruptedCargo)return reject('Un chasseur ne peut pas reprendre une autre cargaison.','model');
 if((toil===9||toil===10)&&animal.state!=='downed')return reject('L’approche ou l’attente d’achèvement Core exige sa victime à terre.');
 if(animal.state==='downed'&&isExplosiveAnimal256(animal.species))return reject('Le moteur de chasse natif ne distingue pas encore le refus Core d’achever un animal explosif en mêlée.','model');
 const started=num(driver,'jobStartTick'),now=effectiveCore297(w);
 if(!integer(started,0,now))return reject('Origine temporelle de la chasse Core absente ou invalide.');
 if(started%10!==0)return reject('Le début de chasse Core ne tient pas dans l’horloge entière native.','model');
 if(now-started>5000)return reject('La limite Core de cinq mille ticks de chasse est déjà dépassée.');
 const actor=forced?{...p,priorities:{...p.priorities,hunt:Math.max(1,p.priorities.hunt)}}:p;
 const plan=huntingProposal({...w,pawns:w.pawns.map(q=>q===p?actor:q)},actor,reachableCells(w,p,blockedCells(w),new Set()),animal.id);
 if(!plan)return reject('La cible, son arme, sa désignation ou sa réservation ne permettent pas cette chasse native.','model');
 const finish=toil===10,left=num(driver,'ticksLeftThisToil');
 if(finish&&(!integer(left,1,180)||left%10!==0))return reject('Le délai d’achèvement Core ne tient pas dans les dix-huit pas de travail natifs.','model');
 if(finish&&(!meleeContact(w,p,animal)||(animal.motion?.end??0)>w.tick||(p.motion?.end??0)>w.tick||p.moveCooldown>0))return reject('L’achèvement Core n’est pas au contact réel et immobile de l’animal.','model');
 let target:Cell=toil===9?animal:plan.target;
 const sourcePosition=toil===2?importedMovementCell(ctx,j.node,'pather/destination'):undefined;
 if(sourcePosition){
  const weapon=equippedWeapon(w,p),profile=weapon?.weapon?rangedWeaponProfile(weapon.item,weapon.weapon.quality):undefined;
  if(!profile||!canStandAt(w,sourcePosition)||!allowedAreaAllows(w,p,sourcePosition)||!findShotLine(captureWorldShotGrid(w),sourcePosition,{cell:animal,leans:false},Math.max(1.42,profile.range*.95)).ok)
   return reject('La position de tir Core n’est pas praticable ou ne voit pas la victime avec l’arme réelle.','model');
  target=sourcePosition;
 }
 const route=finish?undefined:movement(j,target,toil===9?'Touch':'OnCell',toil===9?animal.id:undefined);
 if(!finish&&!route)return reject('Le trajet Core de chasse ne peut pas atteindre sa position native.','model');
 return bind(j,()=>{
  p.hunting={animalId:animal.id,startedAt:started/10,phase:finish?'finish':'stalk',progress:finish?18-left!/10:0,...forced?{forced378:true as const}:{}};
  p.planCooldown=0;if(route)applyImportedMovement(p,route);else{p.path=[];p.moveCooldown=0;delete p.motion;p.state='working';}
 },()=>validateHunting(w,w.schemaVersion),finish?'Même animal réservé, temps de chasse et délai d’achèvement conservés; aucun coup porté pendant l’import.':'Même animal réservé et origine temporelle conservée; position de chasse native et suite du trajet recalculées. '+route!.detail);
}

/** Core drivers are classified before reading their stage-dependent fields. */
export function bindImportedCareHunt452(j:ImportedCareHuntJob452):Outcome {
 if(j.def!=='TendPatient'&&j.def!=='Hunt')return reject('Job de soin ou de chasse Core inconnu.');
 if(!j.driver||!integer(j.toil,0))return reject('JobDriver ou index de toil Core absent.');
 const cls=j.driver.attrs?.Class,expected='JobDriver_'+j.def;
 if(cls&&cls!==expected&&cls!=='RimWorld.'+expected)return reject('Classe du JobDriver Core différente de la tâche déclarée.');
 return j.def==='TendPatient'?tend(j):hunt(j);
}
