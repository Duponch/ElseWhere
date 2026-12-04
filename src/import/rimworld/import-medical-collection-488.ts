import type {ImportContext} from './convert.ts';
import {at,items,num,text,type XmlNode} from './xml.ts';
import {referencedThingId} from './rws-save.ts';
import {importedMovementCell,readImportedChargedEdge,type ImportedMovement} from './import-movement.ts';
import {allowedAreaAllows} from '../../sim/allowed-area-state.ts';
import {blockedCells,canStep,reachableCells,routeToCell} from '../../sim/pathfinding.ts';
import {surgicalDoseTouchRoute476} from '../../sim/surgery-touch-476.ts';
import {isMedicine,type MedicineItem} from '../../sim/medicine-rules.ts';
import {materialAllowedForPlayer256} from '../../sim/material-permission-256.ts';
import {pileById} from '../../sim/pile-identity-directory.ts';
import {isProstheticItem273,type ProstheticItem273} from '../../sim/prosthetic-content-273.ts';
import type {SurgicalIngredient} from '../../sim/surgery-state.ts';
import type {SurgicalCollection488} from '../../sim/surgical-collection-488.ts';
import type {Cell,Pawn} from '../../sim/types.ts';

type Preparation={ok:true;collection:SurgicalCollection488;ingredients:SurgicalIngredient[];movement:ImportedMovement;spot?:Cell}
 |{ok:false;reason:string;origin:'source'|'model'};
const refuse=(reason:string,origin:'source'|'model'='source'):Preparation=>({ok:false,reason,origin});

/** Core DoBill 4/7. The only imported cells are past deposits and the
 * current path target. A previous targetC is not an order to deposit again. */
export function readMedicalCollection488(ctx:ImportContext,p:Pawn,node:XmlNode,job:XmlNode,patientId:number,doses:number,
 canUse:(item:MedicineItem)=>boolean,service:(spot:Cell)=>boolean,instantAnesthetic=false,component?:ProstheticItem273):Preparation {
 const w=ctx.w,driver=at(node,'jobs/curDriver'),cls=driver?.attrs?.Class,toil=num(driver,'curToilIndex');
 if(component&&(w.schemaVersion<494||!isProstheticItem273(component)||doses!==3))return refuse('Cette collecte mixte exige un schéma et une prescription représentés.','model');
 if(!driver||toil!==4&&toil!==7||cls&&!['JobDriver_DoBill','Verse.AI.JobDriver_DoBill'].includes(cls)
  ||['ended','wantBeginNextToil'].some(key=>at(driver,key)&&text(driver,key)!=='False')
  ||at(driver,'nextToilIndex')&&num(driver,'nextToilIndex')!==-1
  ||['workLeft','billStartTick','ticksSpentDoingRecipeWork'].some(key=>at(driver,key)&&num(driver,key)!==0))
  return refuse('Le pilote ne confirme pas une collecte Core avant le prochain dépôt.');
 if(text(job,'playerForced')==='True'||w.packed.some(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id))
  return refuse('La collecte imposée ou la cargaison emballée ne possède pas de mandat médical local.','model');
 const find=(raw:string|undefined)=>ctx.thingIds.get(referencedThingId(raw)??'');
 const targetPileId=find(text(job,'targetB')),count=num(job,'count'),jobId=num(job,'loadID');
 if(targetPileId===undefined||!Number.isSafeInteger(count)||count!<1||count!>doses||!Number.isSafeInteger(jobId)||jobId!<0)
  return refuse('La cible B, le compte ou l’identité de la collecte source manque.');
 const canUsePile=(id:number|undefined)=>{
  const pile=id===undefined?undefined:pileById(w,id);
  return pile&&(pile.kind==='medicine'&&isMedicine(pile.item)&&canUse(pile.item)||component&&pile.kind==='prosthesis'&&pile.item===component)&&materialAllowedForPlayer256(pile)?pile:undefined;
 };
 const target=canUsePile(targetPileId),held=w.piles.filter(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id);
 if(!target||held.length>1||p.interruptedCargo&&!held.length||held.length&&!canUsePile(held[0]!.id)
  ||(toil===4?target.owner.type!=='ground'||target.quantity<count!||held[0]&&held[0].item!==target.item:target.id!==held[0]?.id))
  return refuse('La cible B et la cargaison ne prouvent pas la prochaine prise ou le trajet au patient.','model');
 const sourceQueue=items(job,'targetQueueB'),counts=items(job,'countQueue');
 if(sourceQueue.length!==counts.length||sourceQueue.length>doses)return refuse('La file des cibles B et ses quantités ne concordent pas.');
 const queue:SurgicalCollection488['queue']=[];
 for(const [index,row] of sourceQueue.entries()){
  const pile=canUsePile(find(text(row))),quantity=num(counts[index]);
  if(!pile||pile.owner.type!=='ground'||!Number.isSafeInteger(quantity)||quantity!<1||quantity!>doses||pile.quantity<quantity!)
   return refuse('Une cible encore en file n’a plus la quantité source lisible.','model');
  queue.push({pileId:pile.id,quantity:quantity!});
 }
 const regular=items(ctx.map.node,'reservationManager/reservations'),physical=items(ctx.map.node,'physicalInteractionReservationManager/reservations');
 const ours=(row:XmlNode)=>text(row,'job')===`Job_${jobId}`&&find(text(row,'claimant'))===p.id;
 const byTarget=(rows:XmlNode[],id:number)=>rows.filter(row=>find(text(row,'target'))===id);
 const whole=(row:XmlNode)=>ours(row)&&num(row,'maxPawns')===1&&num(row,'stackCount')===-1&&!text(row,'layer');
 const patientClaims=byTarget(regular,patientId);
 if(patientClaims.length!==1||!whole(patientClaims[0]!))return refuse('La réservation exclusive originale du patient manque.');
 const ingredients:SurgicalIngredient[]=[],placedIds=new Set<number>();
 for(const row of items(job,'placedThings')){
  const pid=find(text(row,'thing')),pile=canUsePile(pid),quantity=num(row,'count');
  if(!pile||pile.owner.type!=='ground'||placedIds.has(pile.id)||!Number.isSafeInteger(quantity)||quantity!<1||quantity!>pile.quantity)
   return refuse('Une portion déjà déposée ne possède pas sa pile et son compte d’origine.','model');
  const normal=byTarget(regular,pile.id),claim=byTarget(physical,pile.id);
  if(claim.length>1||claim.some(r=>!ours(r))||normal.length>1||normal.some(r=>!whole(r)))
   return refuse('Plusieurs mandats se contredisent sur une portion déjà déposée.');
  ingredients.push({pileId:pile.id,item:pile.item as SurgicalIngredient['item'],quantity:quantity!,stage:'placed',cell:{x:pile.owner.x,z:pile.owner.z},
   claim485:claim.length||normal.length?'whole':'none',corePlaced488:true});
  placedIds.add(pile.id);
 }
 const first=ingredients[0];
 if(!component&&!instantAnesthetic&&first?.quantity===1&&first.claim485==='whole'&&(pileById(w,first.pileId)?.quantity??0)>1)
  return refuse('Après la première dose, le mandat physique porte encore sur le reste de sa pile. Cette réserve ne peut pas être reprise pendant le travail.','model');
 const pendingSources=new Set(queue.map(row=>row.pileId));
 if(toil===4)pendingSources.add(target.id);
 if(held[0])pendingSources.add(held[0].id);
 const reservedPileIds:number[]=[];
 for(const id of pendingSources){
  if(placedIds.has(id))return refuse('Une pile sert à la fois de source et de dépôt pour le même mandat.','model');
  const claims=byTarget(regular,id);
  if(claims.length>1||claims.some(row=>!whole(row))||byTarget(physical,id).length)
   return refuse('La réservation d’une source ou de la cargaison se contredit.');
  if(claims.length)reservedPileIds.push(id);
 }
 if(regular.some(row=>ours(row)&&find(text(row,'target'))!==patientId&&!pendingSources.has(find(text(row,'target'))??-1)&&!placedIds.has(find(text(row,'target'))??-1))
  ||physical.some(row=>ours(row)&&text(row,'target')&&!placedIds.has(find(text(row,'target'))??-1)))
  return refuse('Une réservation supplémentaire ne désigne ni source, ni patient, ni dépôt.');
 const accounted=queue.reduce((sum,row)=>sum+row.quantity,0)+ingredients.reduce((sum,row)=>sum+row.quantity,0)+(held[0]?.quantity??0)+(toil===4?count!:0);
 if(accounted!==doses)return refuse('La cargaison, la file et les dépôts ne constituent pas la prescription.');
 if(component){
  let parts=0,medicine:string|undefined,medicines=0;
  const portions=[...ingredients,...queue,...toil===4?[{pileId:target.id,quantity:count!}]:[],...held[0]?[{pileId:held[0].id,quantity:held[0].quantity}]:[]];
  for(const entry of portions){
   const pile=pileById(w,entry.pileId)!;
   if(pile.item===component)parts+=entry.quantity;
   else if(isMedicine(pile.item)&&(!medicine||medicine===pile.item)){medicine=pile.item;medicines+=entry.quantity;}
   else return refuse('La prescription mixte utilise des ingrédients ou des médicaments incompatibles.','model');
  }
  if(parts!==1||medicines!==2)return refuse('La recette exige exactement une pièce et deux doses.');
 }
 const peMode=text(node,'pather/peMode'),touch=peMode==='Touch',spot=toil===7?importedMovementCell(ctx,node,'pather/destination'):undefined;
 if(at(node,'pather/moving')&&text(node,'pather/moving')!=='True'||toil===4&&(peMode!=='OnCell'&&!touch||find(text(node,'pather/destination'))!==target.id)
  ||toil===7&&(peMode!=='OnCell'||!spot||!service(spot)))return refuse('Le trajet réel du pilote vers la source ou le patient ne peut pas être reconstitué.','model');
 const destination=spot??(target.owner.type==='ground'?target.owner:undefined);
 if(!destination)return refuse('Le trajet ne possède pas de destination physique.');
 const grid=blockedCells(w),occupied=new Set<number>();
 const movement=readImportedChargedEdge(ctx,p,node,from=>{
  const reach=reachableCells(w,from,grid,occupied);
  const path=touch?surgicalDoseTouchRoute476(w,p,from,destination,reach):routeToCell(w,destination,reach);
  return path&&path.every(cell=>allowedAreaAllows(w,p,cell))?path:undefined;
 },(from,to)=>canStep(w,from,to,grid,occupied)&&allowedAreaAllows(w,p,to));
 if(!movement)return refuse('Le pas Core déjà engagé ne peut pas être repris.','model');
 return {ok:true,collection:{toil,targetPileId,count:count!,queue,heldPileId:held[0]?.id??null,reservedPileIds,...touch?{touch:true}:{}},ingredients,movement,...spot?{spot}:{}};
}
