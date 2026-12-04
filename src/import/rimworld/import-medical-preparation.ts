/** One ordinary Core DoBill preparation boundary: its original single dose
 * is already carried toward the saved bedside, before placement/anesthesia.
 * No future operation, medicine selection or bedside is invented here. */
import type {ImportContext} from './convert.ts';
import type {ImportedMedicalBill458} from './import-medical-bills-458.ts';
import {at,items,num,text,type XmlNode} from './xml.ts';
import {referencedThingId} from './rws-save.ts';
import {applyImportedMovement,importedMovementCell,readImportedChargedEdge} from './import-movement.ts';
import {bedServicePlace339} from '../../sim/care-access.ts';
import {allowedAreaAllows} from '../../sim/allowed-area-state.ts';
import {blockedCells,canStep,reachableCells,routeToCell} from '../../sim/pathfinding.ts';
import {isMedicine,medicineAllowed} from '../../sim/medicine-rules.ts';
import {materialAllowedForPlayer256} from '../../sim/material-permission-256.ts';
import {surgeryReason} from '../../sim/surgery.ts';
import {validateSurgeries} from '../../sim/surgery-save.ts';
import type {SurgeryRequest} from '../../sim/surgery-state.ts';
import type {Pawn} from '../../sim/types.ts';
import {readPlacedMedicalApproach482} from './import-medical-placed-482.ts';

type Preparation={ctx:ImportContext;p:Pawn;node:XmlNode;job:XmlNode;driver:XmlNode|undefined;forced:boolean};
type Outcome={ok:true;detail:string}|{ok:false;reason:string;origin:'source'|'model'|'importer'};
const refuse=(reason:string,origin:'source'|'model'|'importer'='source'):Outcome=>({ok:false,reason,origin});

/** Preserve doses already deposited in Core, without transferring them to the doctor's cargo. */
export function bindImportedMedicalPlaced482(j:Preparation,c:ImportedMedicalBill458,request:Omit<SurgeryRequest,'requestedAt'>):Outcome {
 const {ctx,p,node,job}=j,w=ctx.w,patient=c.patient;
 const compound=c.recipe==='ExciseCarcinoma'&&!!request.exciseCarcinoma460;
 if(!compound&&!['Anesthetize','Euthanize','RemoveBodyPart'].includes(c.recipe))return refuse('La préparation au sol de cette recette n’est pas représentée.','model');
 if(j.forced||c.consumedMedicine.length||patient.health?.anesthetic||!patient.surgeryRequest)return refuse('La préparation ne possède pas sa demande sans dose déjà administrée.','model');
 const need=patient.need,bed=need?.kind==='sleep'?w.structures.find(s=>s.id===need.bedId):undefined;
 if(!bed)return refuse('Le patient ne possède pas son véritable lit opératoire.','model');
 const read=readPlacedMedicalApproach482(ctx,p,node,job,patient.id,compound?4:1,item=>(!compound||item!=='herbal-medicine')&&medicineAllowed(patient,item)&&!!c.allowedMedicine?.includes(item),spot=>bedServicePlace339(w,patient,spot),c.recipe==='Anesthetize');
 if(!read.ok)return read;
 const old={...p};
 p.surgery={...request,patientId:patient.id,bedId:bed.id,spot:read.spot,phase:'approach',progress:0,workCore:0,ingredients:read.ingredients};
 p.planCooldown=0;applyImportedMovement(p,read.movement);
 const reason=surgeryReason(w,p,patient,true),errors=reason?[reason]:validateSurgeries(w,w.schemaVersion);
 if(errors.length){for(const key of Object.keys(p))if(!Object.hasOwn(old,key))delete (p as unknown as Record<string,unknown>)[key];Object.assign(p,old);return refuse(errors.join(' '),'model');}
 return {ok:true,detail:read.detail};
}

export function bindImportedMedicalApproach(j:Preparation,c:ImportedMedicalBill458,request:Omit<SurgeryRequest,'requestedAt'>):Outcome {
 const {ctx,p,job,driver,node}=j,w=ctx.w,patient=c.patient;
 // JobDriver_DoBill's ordinal7 is GotoThing(A, InteractionCell), after
 // StartCarryThing has rewritten B to the actual carried (possibly split) ID.
 if(!['Anesthetize','Euthanize','RemoveBodyPart'].includes(c.recipe))return refuse('La préparation de cette recette à plusieurs ingrédients reste non représentée.','importer');
 if(j.forced||c.consumedMedicine.length||patient.health?.anesthetic||!patient.surgeryRequest)return refuse('La préparation ne possède pas une demande native sans dose déjà administrée.','model');
 if(!driver||driver.attrs?.Class&&!['JobDriver_DoBill','Verse.AI.JobDriver_DoBill'].includes(driver.attrs.Class))return refuse('Classe du pilote opératoire contradictoire.');
 if(['ended','wantBeginNextToil'].some(k=>at(driver,k)&&text(driver,k)!=='False')||at(driver,'nextToilIndex')&&num(driver,'nextToilIndex')!==-1
   ||['workLeft','billStartTick','ticksSpentDoingRecipeWork'].some(k=>at(driver,k)&&num(driver,k)!==0))return refuse('La préparation porte une transition ou du travail opératoire déjà commencé.');
 if(items(job,'targetQueueB').length||items(job,'countQueue').length||items(job,'placedThings').length||num(job,'count')!==1)return refuse('La dose portée ne constitue pas l’unique ingrédient non déposé de la recette.');
 const jobId=num(job,'loadID'),id=ctx.thingIds.get(referencedThingId(text(job,'targetB'))??''),held=w.piles.filter(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id),pile=held[0];
 if(!Number.isSafeInteger(jobId)||jobId!<0)return refuse('Identité du travail opératoire source absente.');
 const reservations=items(ctx.map.node,'reservationManager/reservations').filter(r=>text(r,'job')==='Job_'+jobId
   &&ctx.thingIds.get(referencedThingId(text(r,'claimant'))??'')===p.id&&ctx.thingIds.get(referencedThingId(text(r,'target'))??'')===patient.id);
 if(reservations.length!==1||num(reservations[0],'maxPawns')!==1||num(reservations[0],'stackCount')!==-1||text(reservations[0],'layer'))return refuse('La réservation exclusive originale du patient est absente ou contradictoire.');
 if(held.length!==1||!pile||pile.id!==id||pile.kind!=='medicine'||pile.quantity!==1||!isMedicine(pile.item)
   ||!materialAllowedForPlayer256(pile)||!medicineAllowed(patient,pile.item)||!c.allowedMedicine?.includes(pile.item)
   ||w.packed.some(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id))return refuse('Le médecin ne porte pas la dose originale unique et autorisée.','model');
 const need=patient.need,bed=need?.kind==='sleep'?w.structures.find(s=>s.id===need.bedId):undefined,spot=importedMovementCell(ctx,node,'pather/destination');
 if(!bed||!spot||!bedServicePlace339(w,patient,spot)||at(node,'pather/moving')&&text(node,'pather/moving')!=='True'||text(node,'pather/peMode')!=='OnCell'
   ||p.x===spot.x&&p.z===spot.z)return refuse('Le trajet ne désigne pas le chevet réel encore à rejoindre.','model');
 const grid=blockedCells(w),occupied=new Set<number>();
 const movement=readImportedChargedEdge(ctx,p,node,from=>{
  const path=routeToCell(w,spot,reachableCells(w,from,grid,occupied));
  return path&&path.every(cell=>allowedAreaAllows(w,p,cell))?path:undefined;
 },(from,to)=>canStep(w,from,to,grid,occupied)&&allowedAreaAllows(w,p,to));
 if(!movement)return refuse('Le pas Core déjà engagé vers le chevet ne peut pas être conservé.','model');
 const old={...p};
 p.surgery={...request,patientId:patient.id,bedId:bed.id,spot,phase:'approach',progress:0,workCore:0,
   medicine:{item:pile.item,sourcePileId:pile.id,carryPileId:pile.id,quantity:1}};
 delete p.interruptedCargo;p.planCooldown=0;applyImportedMovement(p,movement);
 const reason=surgeryReason(w,p,patient,true),errors=reason?[reason]:validateSurgeries(w,w.schemaVersion);
 if(errors.length){for(const key of Object.keys(p))if(!Object.hasOwn(old,key))delete (p as unknown as Record<string,unknown>)[key];Object.assign(p,old);return refuse(errors.join(' '),'model');}
 return {ok:true,detail:'Même patient réservé, dose réellement portée et chevet enregistré. Aucun médicament consommé, anesthésie ni travail anticipé. '+movement.detail};
}
