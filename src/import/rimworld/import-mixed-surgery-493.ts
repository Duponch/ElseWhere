import {at,items,num,text,type XmlNode} from './xml.ts';
import {referencedThingId} from './rws-save.ts';
import {importedMovementCell,readImportedChargedEdge,applyImportedMovement} from './import-movement.ts';
import type {ImportContext} from './convert.ts';
import type {ImportedMedicalBill458} from './import-medical-bills-458.ts';
import {ARTIFICIAL_PARTS,isArtificialPartSite} from '../../sim/artificial-parts-rules.ts';
import {isProstheticItem273,type ProstheticItem273} from '../../sim/prosthetic-content-273.ts';
import {isMedicine,medicineAllowed,type MedicineItem} from '../../sim/medicine-rules.ts';
import {pileById} from '../../sim/pile-identity-directory.ts';
import {materialAllowedForPlayer256} from '../../sim/material-permission-256.ts';
import {bedServicePlace339} from '../../sim/care-access.ts';
import {blockedCells,reachableCells,routeToCell,canStep} from '../../sim/pathfinding.ts';
import {allowedAreaAllows} from '../../sim/allowed-area-state.ts';
import {anestheticCivilBornAt271} from '../../sim/anesthetic.ts';
import {surgeryReason} from '../../sim/surgery.ts';
import {validateSurgeries} from '../../sim/surgery-save.ts';
import {readMedicalCollection488} from './import-medical-collection-488.ts';
import type {SurgicalIngredient,SurgeryRequest,LocatedSurgeryTask} from '../../sim/surgery-state.ts';
import type {MixedSurgeryLedger493} from '../../sim/mixed-surgery-ledger-493.ts';
import type {Pawn} from '../../sim/types.ts';

const recipes:Readonly<Record<string,ProstheticItem273>>={
 InstallSimpleProstheticLeg:'prosthetic-leg',InstallSimpleProstheticArm:'prosthetic-arm',InstallSimpleProstheticHeart:'simple-prosthetic-heart',
 InstallCochlearImplant:'cochlear-implant',InstallPowerClaw:'power-claw',InstallJoywire:'joywire',InstallPainstopper:'painstopper',InstallDeathAcidifier:'death-acidifier',
 InstallBionicLeg:'bionic-leg',InstallBionicArm:'bionic-arm',InstallBionicEye:'bionic-eye',InstallBionicHeart:'bionic-heart',InstallBionicSpine:'bionic-spine',
 InstallBionicStomach:'bionic-stomach',InstallBionicEar:'bionic-ear',InstallBionicTongue:'bionic-tongue',InstallBionicJaw:'bionic-jaw',
 InstallArchotechArm:'archotech-arm',InstallArchotechEye:'archotech-eye',InstallArchotechLeg:'archotech-leg',
 InstallNaturalHeart:'heart',InstallNaturalLung:'lung',InstallNaturalKidney:'kidney',InstallNaturalLiver:'liver',
};
export const mixedImplantItem493=(recipe:string):ProstheticItem273|undefined=>Object.hasOwn(recipes,recipe)?recipes[recipe]:undefined;
export function mixedImplantFront493(c:ImportedMedicalBill458,version:number){
 const implant=mixedImplantItem493(c.recipe);if(!implant)return;
 if(version<493)return {reason:'La reprise des recettes mêlant pièce et médicaments exige le nouveau schéma.'};
 if(!c.part||!isArtificialPartSite(c.part)||!ARTIFICIAL_PARTS[implant].sites.includes(c.part))return {reason:'Le site anatomique de cette implantation n’est pas représenté.'};
 if(c.allowedMedicine?.length!==3||c.allowedParts493?.length!==1||c.allowedParts493[0]!==implant)return {reason:'Le filtre original de cette implantation ne correspond pas à sa prescription.'};
 return {request:{part:c.part,implant} as Omit<SurgeryRequest,'requestedAt'>,work:ARTIFICIAL_PARTS[implant].work,acceptsMedicine:()=>true};
}
type Context={ctx:ImportContext;p:Pawn;node:XmlNode;job:XmlNode;driver:XmlNode|undefined;toil:number|undefined;forced:boolean};
type Outcome={ok:true;detail:string}|{ok:false;reason:string;origin:'source'|'model'|'importer'};
const refuse=(reason:string,origin:'source'|'model'|'importer'='source'):Outcome=>({ok:false,reason,origin});

/** A source ledger consists only of current recipe portions, in Core's saved
 * order. A consumed one-dose portion can disappear while its whole physical
 * reservation survives on an ordinary ground stack. */
function readLedger(j:Context,c:ImportedMedicalBill458,implant:ProstheticItem273,worked:boolean):{ingredients:SurgicalIngredient[];ledger493:MixedSurgeryLedger493}|undefined {
 const {ctx,p,job}=j,w=ctx.w,jobId=num(job,'loadID');if(!Number.isSafeInteger(jobId)||jobId!<0)return;
 const find=(raw:string|undefined)=>ctx.thingIds.get(referencedThingId(raw)??'');
 const target=(row:XmlNode)=>find(text(row,'target')),ours=(row:XmlNode)=>find(text(row,'claimant'))===p.id&&text(row,'job')===`Job_${jobId}`;
 const normal=items(ctx.map.node,'reservationManager/reservations'),physical=items(ctx.map.node,'physicalInteractionReservationManager/reservations');
 const validNormal=(row:XmlNode,count?:number)=>ours(row)&&num(row,'maxPawns')===1&&(num(row,'stackCount')===-1||count!==undefined&&num(row,'stackCount')===count)&&!text(row,'layer');
 const patient=normal.filter(row=>target(row)===c.patient.id);if(patient.length!==1||!validNormal(patient[0]!))return;
 const ingredients:SurgicalIngredient[]=[],ids=new Set<number>();let doses=0,parts=0,medicine:MedicineItem|undefined;
 for(const row of items(job,'placedThings')){
  const id=find(text(row,'thing')),quantity=num(row,'count'),pile=id===undefined?undefined:pileById(w,id);
  if(!pile||ids.has(pile.id)||pile.owner.type!=='ground'||!materialAllowedForPlayer256(pile)||!Number.isSafeInteger(quantity)||quantity!<1||quantity!>pile.quantity)return;
  if(pile.item===implant){if(pile.kind!=='prosthesis'||quantity!==1)return;parts++;}
  else if(pile.kind==='medicine'&&isMedicine(pile.item)&&medicineAllowed(c.patient,pile.item)&&c.allowedMedicine?.includes(pile.item)){
   if(medicine&&medicine!==pile.item)return;medicine=pile.item;doses+=quantity!;
  }else return;
  const hold=physical.filter(row=>target(row)===pile.id),claims=normal.filter(row=>target(row)===pile.id);
  if(hold.length>1||hold.some(row=>!ours(row))||claims.length>1||claims.some(row=>!validNormal(row,quantity))
   ||!hold.length&&(claims.length>0||pile.quantity===quantity))return;
  ingredients.push({pileId:pile.id,item:pile.item,quantity:quantity!,stage:'placed',cell:{x:pile.owner.x,z:pile.owner.z},claim485:hold.length?'whole':'none',corePlaced488:true});ids.add(pile.id);
 }
 if(parts!==1||doses!==(worked?1:2)||worked&&medicine!==c.consumedMedicine[0]?.item)return;
 const ledger493:MixedSurgeryLedger493={holds:[]};
 for(const row of physical){
  if(!ours(row))continue;const id=target(row);if(id!==undefined&&ids.has(id))continue;
  const pile=id===undefined?undefined:pileById(w,id);
  if(!worked||!pile||pile.kind!=='medicine'||!isMedicine(pile.item)||pile.item!==c.consumedMedicine[0]?.item||pile.owner.type!=='ground'||ledger493.holds.length)return;
  const claims=normal.filter(row=>target(row)===pile.id);
  if(claims.length>1||claims.some(row=>!validNormal(row))||physical.filter(row=>target(row)===pile.id).length!==1)return;
  ledger493.holds.push({pileId:pile.id,item:pile.item,cell:{x:pile.owner.x,z:pile.owner.z}});
 }
 const retained=new Set([...ids,...ledger493.holds.map(row=>row.pileId),c.patient.id]);
 if(normal.some(row=>ours(row)&&!retained.has(target(row)??-1)))return;
 return {ingredients,ledger493};
}
export function bindImportedMixedSurgery493(j:Context,c:ImportedMedicalBill458,request:Omit<SurgeryRequest,'requestedAt'>):Outcome {
 const {ctx,p,node,job,driver,toil}=j,w=ctx.w,patient=c.patient,implant=request.implant;
 if(w.schemaVersion<493||!isProstheticItem273(implant))return refuse('Cette reprise exige une pièce implantable représentée.','model');
 if(w.schemaVersion>=494&&(toil===4||toil===7)){
  const need=patient.need,bed=need?.kind==='sleep'?w.structures.find(s=>s.id===need.bedId):undefined;
  if(j.forced||!bed||!patient.surgeryRequest||patient.health?.anesthetic||c.consumedMedicine.length)
   return refuse('La collecte mixte manque du patient au lit et de sa prescription non administrée.','model');
  const read=readMedicalCollection488(ctx,p,node,job,patient.id,3,item=>medicineAllowed(patient,item)&&c.allowedMedicine!.includes(item),spot=>bedServicePlace339(w,patient,spot),false,implant);
  if(!read.ok)return refuse(read.reason,read.origin);
  const oldDoctor={...p},base={...request,patientId:patient.id,progress:0,workCore:0,ingredients:read.ingredients,collection488:read.collection,ledger493:{holds:[]}};
  p.surgery=read.spot?{...base,phase:'approach',bedId:bed.id,spot:read.spot}:{...base,phase:'pickup'};
  delete p.interruptedCargo;p.planCooldown=0;applyImportedMovement(p,read.movement);
  const reason=surgeryReason(w,p,patient,true),errors=reason?[reason]:validateSurgeries(w,w.schemaVersion);
  if(errors.length){for(const key of Object.keys(p))if(!Object.hasOwn(oldDoctor,key))delete (p as unknown as Record<string,unknown>)[key];Object.assign(p,oldDoctor);return refuse(errors.join(' '),'model');}
  return {ok:true,detail:'Collecte de la pièce et des deux doses reprise dans la file et les quantités d’origine, avec la cargaison réellement portée. Les prochains dépôts seront choisis au chevet. '+read.movement.detail};
 }
 if(toil!==12&&toil!==14)return refuse('La collecte de cette recette mixte conserve encore une étape sans chevet résolu.','model');
 if(!driver||driver.attrs?.Class&&!['JobDriver_DoBill','Verse.AI.JobDriver_DoBill'].includes(driver.attrs.Class)
  ||['ended','wantBeginNextToil'].some(key=>at(driver,key)&&text(driver,key)!=='False')
  ||at(driver,'nextToilIndex')&&num(driver,'nextToilIndex')!==-1)return refuse('Le pilote mixte est terminé, inconnu ou en transition.');
 if(j.forced||p.interruptedCargo||w.piles.some(row=>row.owner.type==='pawn'&&row.owner.pawnId===p.id)||w.packed.some(row=>row.owner.type==='pawn'&&row.owner.pawnId===p.id)
  ||items(job,'targetQueueB').length||items(job,'countQueue').length)return refuse('Le médecin porte encore une cargaison ou une collecte non achevée.','model');
 const worked=toil===14;
 if(worked?c.consumedMedicine.length!==1||c.consumedMedicine[0]!.quantity!==1:!!c.consumedMedicine.length||!!patient.health?.anesthetic||!patient.surgeryRequest)return refuse('Le compteur des doses et la demande ne concordent pas avec cette étape.');
 const read=readLedger(j,c,implant,worked);if(!read)return refuse('La pièce, les doses déposées ou leurs mandats ne constituent pas la prescription originale.','model');
 const need=patient.need,bed=need?.kind==='sleep'?w.structures.find(s=>s.id===need.bedId):undefined;
 if(!bed)return refuse('Le patient ne possède pas son véritable lit opératoire.','model');
 let task:LocatedSurgeryTask;let movement:ReturnType<typeof readImportedChargedEdge>|undefined;
 if(!worked){
  if(['workLeft','billStartTick','ticksSpentDoingRecipeWork'].some(key=>at(driver,key)&&num(driver,key)!==0))return refuse('Le retour porte du travail déjà commencé.');
  const lastRef=text(job,'targetB'),last=ctx.thingIds.get(referencedThingId(lastRef)??''),place=importedMovementCell(ctx,job,'targetC'),count=num(job,'count');
  const final=read.ingredients.filter(row=>row.cell.x===place?.x&&row.cell.z===place.z&&(lastRef?row.pileId===last:row.claim485==='none'));
  if(final.length!==1||!Number.isSafeInteger(count)||count!<1||count!>2)return refuse('La dernière livraison B/C de la recette mixte manque.');
  const spot=importedMovementCell(ctx,node,'pather/destination');
  if(!spot||!bedServicePlace339(w,patient,spot)||at(node,'pather/moving')&&text(node,'pather/moving')!=='True'||text(node,'pather/peMode')!=='OnCell')return refuse('Le retour ne vise pas le chevet réel.');
  const grid=blockedCells(w),occupied=new Set<number>();
  movement=readImportedChargedEdge(ctx,p,node,from=>{const path=routeToCell(w,spot,reachableCells(w,from,grid,occupied));return path&&path.every(cell=>allowedAreaAllows(w,p,cell))?path:undefined;},(from,to)=>canStep(w,from,to,grid,occupied)&&allowedAreaAllows(w,p,to));
  if(!movement)return refuse('Le pas payé du retour opératoire ne peut pas être repris.','model');
  task={...request,patientId:patient.id,bedId:bed.id,spot,phase:'approach',progress:0,workCore:0,...read};
 }else {
  const medicine=c.consumedMedicine[0]!.item,born=patient.health&&anestheticCivilBornAt271(patient.health),start=num(driver,'billStartTick'),raw=num(driver,'workLeft'),spent=num(driver,'ticksSpentDoingRecipeWork'),work=ARTIFICIAL_PARTS[implant].work,left=raw===undefined?undefined:Math.fround(raw);
  if(!patient.health?.anesthetic||born===undefined||!Number.isSafeInteger(start)||start!<0||start!>ctx.save.ticksGame||Math.floor(start!/10)!==born
   ||left===undefined||left<=0||left>=work||!Number.isSafeInteger(spent)||spent!<10||!medicineAllowed(patient,medicine)
   ||text(node,'pather/moving')==='True'||p.moveCooldown>0||(p.motion?.end??0)>w.tick||!bedServicePlace339(w,patient,p))return refuse('Anesthésie, chevet ou deux horloges opératoires ne concordent pas.');
  task={...request,patientId:patient.id,bedId:bed.id,spot:{x:p.x,z:p.z},phase:'work',progress:Math.fround(work-left),workCore:Math.floor(spent!/10)*10,consumedMedicine:medicine,...read};
 }
 const oldDoctor={...p},oldRequest=patient.surgeryRequest;
 if(worked)patient.surgeryRequest={...request,requestedAt:anestheticCivilBornAt271(patient.health!)!};
 p.surgery=task;p.planCooldown=0;
 if(movement)applyImportedMovement(p,movement);else {p.path=[];p.moveCooldown=0;delete p.motion;p.state='working';}
 const reason=surgeryReason(w,p,patient,true),errors=reason?[reason]:validateSurgeries(w,w.schemaVersion);
 if(errors.length){for(const key of Object.keys(p))if(!Object.hasOwn(oldDoctor,key))delete (p as unknown as Record<string,unknown>)[key];Object.assign(p,oldDoctor);if(oldRequest)patient.surgeryRequest=oldRequest;else delete patient.surgeryRequest;return refuse(errors.join(' '),'model');}
 return {ok:true,detail:worked?'Même pièce, dose administrée, portions restantes ordonnées et mandats physiques pendant le travail.':'Même pièce et prescription déposée dans son ordre, avec le pas payé jusqu’au chevet. Aucun travail ni médicament consommé pendant l’import.'};
}
