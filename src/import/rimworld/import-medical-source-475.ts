/** Core DoBill toil 4: one dose from an exclusively reserved ground stack, before
 * StartCarryThing or selection of the patient's future interaction cell. */
import type {ImportContext} from './convert.ts';
import type {ImportedMedicalBill458} from './import-medical-bills-458.ts';
import {at,items,num,text,type XmlNode} from './xml.ts';
import {referencedThingId} from './rws-save.ts';
import {applyImportedMovement,importedMovementCell,readImportedChargedEdge} from './import-movement.ts';
import {allowedAreaAllows} from '../../sim/allowed-area-state.ts';
import {blockedCells,canStep,reachableCells,routeToCell} from '../../sim/pathfinding.ts';
import {isMedicine,medicineAllowed} from '../../sim/medicine-rules.ts';
import {materialAllowedForPlayer256} from '../../sim/material-permission-256.ts';
import {surgeryReason} from '../../sim/surgery.ts';
import {validateSurgeries} from '../../sim/surgery-save.ts';
import {SURGERY_STACK_SOURCE_SCHEMA,type SurgeryRequest} from '../../sim/surgery-state.ts';
import type {Pawn} from '../../sim/types.ts';
import {surgicalDoseTouchRoute476} from '../../sim/surgery-touch-476.ts';

type Preparation={ctx:ImportContext;p:Pawn;node:XmlNode;job:XmlNode;driver:XmlNode|undefined;forced:boolean};
type Outcome={ok:true;detail:string}|{ok:false;reason:string;origin:'source'|'model'|'importer'};
const refuse=(reason:string,origin:'source'|'model'|'importer'='source'):Outcome=>({ok:false,reason,origin});

export function bindImportedMedicalSource475(j:Preparation,c:ImportedMedicalBill458,request:Omit<SurgeryRequest,'requestedAt'>):Outcome {
 const {ctx,p,job,driver,node}=j,w=ctx.w,patient=c.patient;
 if(!['Anesthetize','Euthanize','RemoveBodyPart'].includes(c.recipe))return refuse('La collecte de cette recette à plusieurs ingrédients reste non représentée.','importer');
 const choice=request.common458?{part:'torso' as const,common458:request.common458}:request.removePart459?{part:request.part,removePart459:true as const}:undefined;
 if(!choice)return refuse('La demande ne possède pas une recette native à dose unique.','model');
 if(w.schemaVersion<475||j.forced||p.interruptedCargo||c.consumedMedicine.length||patient.health?.anesthetic||!patient.surgeryRequest)return refuse('La collecte ne possède pas une demande native sans cargaison ni dose déjà administrée.','model');
 if(!driver||driver.attrs?.Class&&!['JobDriver_DoBill','Verse.AI.JobDriver_DoBill'].includes(driver.attrs.Class))return refuse('Classe du pilote opératoire contradictoire.');
 if(['ended','wantBeginNextToil'].some(k=>at(driver,k)&&text(driver,k)!=='False')||at(driver,'nextToilIndex')&&num(driver,'nextToilIndex')!==-1
  ||['workLeft','billStartTick','ticksSpentDoingRecipeWork'].some(k=>at(driver,k)&&num(driver,k)!==0))return refuse('La collecte porte une transition ou du travail opératoire déjà commencé.');
 if(items(job,'targetQueueB').length||items(job,'countQueue').length||items(job,'placedThings').length||num(job,'count')!==1
  ||referencedThingId(text(job,'targetC'))||importedMovementCell(ctx,job,'targetC'))return refuse('La source ne prouve pas une dose unique encore à prendre sans future place de dépôt.');
 const jobId=num(job,'loadID'),id=ctx.thingIds.get(referencedThingId(text(job,'targetB'))??''),pile=w.piles.find(q=>q.id===id);
 if(!Number.isSafeInteger(jobId)||jobId!<0)return refuse('Identité du travail opératoire source absente.');
 if(!pile||pile.kind!=='medicine'||!Number.isSafeInteger(pile.quantity)||pile.quantity<1||pile.quantity>1&&w.schemaVersion<SURGERY_STACK_SOURCE_SCHEMA||pile.owner.type!=='ground'||!isMedicine(pile.item)
  ||!materialAllowedForPlayer256(pile)||!medicineAllowed(patient,pile.item)||!c.allowedMedicine?.includes(pile.item)||!allowedAreaAllows(w,p,pile.owner)
  ||w.piles.some(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id)||w.packed.some(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id))return refuse('La source originale ne contient pas de dose accessible au sol pour ce médecin sans cargaison.','model');
 const targetId=(r:XmlNode)=>ctx.thingIds.get(referencedThingId(text(r,'target'))??'');
 const reservations=items(ctx.map.node,'reservationManager/reservations');
 for(const target of [patient.id,pile.id]){
  const rows=reservations.filter(r=>targetId(r)===target);
  if(rows.length!==1||text(rows[0],'job')!=='Job_'+jobId||ctx.thingIds.get(referencedThingId(text(rows[0],'claimant'))??'')!==p.id
   ||num(rows[0],'maxPawns')!==1||num(rows[0],'stackCount')!==-1||text(rows[0],'layer'))return refuse('La réservation exclusive originale du patient ou de la dose est absente ou contradictoire.');
 }
 if(items(ctx.map.node,'physicalInteractionReservationManager/reservations').some(r=>targetId(r)===pile.id))return refuse('Une interaction physique avec la dose précède déjà sa prise.');
 // Core's moving default is true; a proven active edge need not repeat it.
 const mode=text(node,'pather/peMode'),touch=mode==='Touch'&&w.schemaVersion>=476;
 if(at(node,'pather/moving')&&text(node,'pather/moving')!=='True'||mode!=='OnCell'&&!touch
  ||ctx.thingIds.get(referencedThingId(text(node,'pather/destination'))??'')!==pile.id)return refuse('Le trajet ne désigne pas la source originale avec un mode de contact identifiable.','model');
 const grid=blockedCells(w),occupied=new Set<number>(),destination={x:pile.owner.x,z:pile.owner.z};
 const movement=readImportedChargedEdge(ctx,p,node,from=>{
  const reach=reachableCells(w,from,grid,occupied),path=touch?surgicalDoseTouchRoute476(w,p,from,destination,reach):routeToCell(w,destination,reach);
  return path&&path.every(cell=>allowedAreaAllows(w,p,cell))?path:undefined;
 },(from,to)=>canStep(w,from,to,grid,occupied)&&allowedAreaAllows(w,p,to));
 if(!movement)return refuse('Le pas Core déjà engagé vers la dose ne peut pas être conservé.','model');
 const old={...p};
 p.surgery={...choice,patientId:patient.id,phase:'pickup',progress:0,workCore:0,medicine:{item:pile.item,sourcePileId:pile.id,carryPileId:null,quantity:1},...touch?{touch476:true as const}:{}};
 p.planCooldown=0;applyImportedMovement(p,movement);
 const reason=surgeryReason(w,p,patient,true),errors=reason?[reason]:validateSurgeries(w,w.schemaVersion);
 if(errors.length){for(const key of Object.keys(p))if(!Object.hasOwn(old,key))delete (p as unknown as Record<string,unknown>)[key];Object.assign(p,old);return refuse(errors.join(' '),'model');}
 return {ok:true,detail:'Même patient et même pile au sol réservés en entier. Le pas payé vers la source est conservé. Le médecin prélèvera une dose et choisira alors le chevet, sans consommation, anesthésie ni travail anticipés. '+movement.detail};
}
