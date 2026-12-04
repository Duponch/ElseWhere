import type {ImportContext} from './convert.ts';
import {at,items,num,text,type XmlNode} from './xml.ts';
import {referencedThingId} from './rws-save.ts';
import {importedMovementCell,readImportedChargedEdge,type ImportedMovement} from './import-movement.ts';
import {allowedAreaAllows} from '../../sim/allowed-area-state.ts';
import {blockedCells,canStep,reachableCells,routeToCell} from '../../sim/pathfinding.ts';
import {isMedicine,type MedicineItem} from '../../sim/medicine-rules.ts';
import {materialAllowedForPlayer256} from '../../sim/material-permission-256.ts';
import type {SurgicalIngredient} from '../../sim/surgery-state.ts';
import type {Cell,Pawn} from '../../sim/types.ts';

type Refusal={ok:false;reason:string;origin:'source'|'model'|'importer'};
export type PlacedMedicalApproach482={ok:true;spot:Cell;ingredients:SurgicalIngredient[];movement:ImportedMovement;detail:string}|Refusal;
const refuse=(reason:string,origin:Refusal['origin']='source'):Refusal=>({ok:false,reason,origin});

/** Core DoBill toil12, after the complete collection loop and before work.
 * This boundary keeps the original staged portions, their order,
 * patient/physical claims and a paid edge to the original interaction cell.
 * It never allocates a dose, chooses a deposit cell or starts anesthesia. */
export function readPlacedMedicalApproach482(ctx:ImportContext,p:Pawn,node:XmlNode,job:XmlNode,patientId:number,doses:number,canUse:(item:MedicineItem)=>boolean,service:(spot:Cell)=>boolean,instant=false):PlacedMedicalApproach482 {
 const driver=at(node,'jobs/curDriver'),cls=driver?.attrs?.Class,w=ctx.w;
 if(!driver||num(driver,'curToilIndex')!==12||cls&&!['JobDriver_DoBill','Verse.AI.JobDriver_DoBill'].includes(cls))return refuse('Le pilote ne confirme pas le retour opératoire Core au toil 12.');
 if(['ended','wantBeginNextToil'].some(k=>at(driver,k)&&text(driver,k)!=='False')||at(driver,'nextToilIndex')&&num(driver,'nextToilIndex')!==-1
  ||['workLeft','billStartTick','ticksSpentDoingRecipeWork'].some(k=>at(driver,k)&&num(driver,k)!==0))return refuse('Le retour opératoire porte une transition ou du travail déjà commencé.');
 if(text(job,'playerForced')==='True'||p.interruptedCargo||w.piles.some(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id)||w.packed.some(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id))return refuse('Le retour exige le médecin non forcé sans cargaison originale.','model');
 if(items(job,'targetQueueB').length||items(job,'countQueue').length)return refuse('La collecte possède encore une file B ou des reliquats de quantité.','importer');
 const jobId=num(job,'loadID'),jobRef=`Job_${jobId}`;
 if(!Number.isSafeInteger(jobId)||jobId!<0)return refuse('Identité du travail opératoire absente.');
 const targetId=(r:XmlNode)=>ctx.thingIds.get(referencedThingId(text(r,'target'))??''),claimant=(r:XmlNode)=>ctx.thingIds.get(referencedThingId(text(r,'claimant'))??''),ours=(r:XmlNode)=>text(r,'job')===jobRef&&claimant(r)===p.id;
 const regular=items(ctx.map.node,'reservationManager/reservations'),physical=items(ctx.map.node,'physicalInteractionReservationManager/reservations');
 const patients=regular.filter(r=>targetId(r)===patientId);
 if(patients.length!==1||!ours(patients[0]!)||num(patients[0],'maxPawns')!==1||num(patients[0],'stackCount')!==-1||text(patients[0],'layer'))return refuse('La réservation exclusive originale du patient manque.');
 const ingredients:SurgicalIngredient[]=[],ids=new Set<number>();let total=0;
 for(const row of items(job,'placedThings')){
  const count=num(row,'count'),id=ctx.thingIds.get(referencedThingId(text(row,'thing'))??''),pile=id===undefined?undefined:w.piles.find(q=>q.id===id);
  if(!Number.isSafeInteger(count)||count!<1||!pile||ids.has(pile.id)||pile.kind!=='medicine'||!isMedicine(pile.item)||!canUse(pile.item)||pile.owner.type!=='ground'||!materialAllowedForPlayer256(pile))return refuse('Une dose déposée ne possède pas sa pile originale autorisée.','model');
  if(pile.quantity<count!)return refuse('La pile originale ne contient plus le nombre de doses déposées.');
  const claims=physical.filter(r=>targetId(r)===pile.id),normal=regular.filter(r=>targetId(r)===pile.id);
  const merged=pile.quantity>count!;
  const claim485: SurgicalIngredient['claim485']=!merged?undefined:claims.length?'whole':'none';
  if(claim485==='none'?normal.length!==0:claims.length!==1||!ours(claims[0]!)||normal.some(r=>!ours(r)||num(r,'maxPawns')!==1||num(r,'stackCount')!==-1&&num(r,'stackCount')!==count||text(r,'layer'))||normal.length>1)return refuse('La réservation originale de la pile déposée manque ou se contredit.');
  if(claim485==='whole'&&!instant&&!ingredients.length&&count===1)return refuse('Le reste de cette pile reste sous réserve physique après consommation de la seule dose : ce mandat n’a pas encore de porteur natif.','model');
  ids.add(pile.id);total+=count!;ingredients.push({pileId:pile.id,item:pile.item,quantity:count!,stage:'placed',cell:{x:pile.owner.x,z:pile.owner.z},...claim485?{claim485}:{}});
 }
 if(total!==doses||!ingredients.length)return refuse('Le compte des doses déposées ne constitue pas la prescription complète.');
 const lastRef=text(job,'targetB'),last=ctx.thingIds.get(referencedThingId(lastRef)??''),place=importedMovementCell(ctx,job,'targetC'),count=num(job,'count');
 // On a complete merge, GenPlace reports the receiving stack in placedThings
 // but does not replace B. Scribe omits a B or physical target destroyed by that merge.
 const lastIngredients=ingredients.filter(i=>i.cell.x===place?.x&&i.cell.z===place.z&&(lastRef?i.pileId===last:i.claim485==='none'));
 const mergedB=!lastRef&&lastIngredients.length===1;
 if(lastIngredients.length!==1||!Number.isSafeInteger(count)||count!<1||count!>doses)return refuse('La dernière pile B ou sa case de dépôt C n’est pas identifiée.');
 if(regular.some(r=>ours(r)&&targetId(r)!==patientId&&!ids.has(targetId(r)??-1))||physical.some(r=>ours(r)&&!ids.has(targetId(r)??-1)&&!(mergedB&&!text(r,'target'))))return refuse('Une réservation de source ou de cible supplémentaire n’a pas de mandat natif à cette frontière.','model');
 const spot=importedMovementCell(ctx,node,'pather/destination');
 if(!spot||!service(spot)||at(node,'pather/moving')&&text(node,'pather/moving')!=='True'||text(node,'pather/peMode')!=='OnCell')return refuse('Le retour ne vise pas le chevet réel avec son trajet encore engagé.','model');
 const grid=blockedCells(w),occupied=new Set<number>();
 const movement=readImportedChargedEdge(ctx,p,node,from=>{const path=routeToCell(w,spot,reachableCells(w,from,grid,occupied));return path&&path.every(c=>allowedAreaAllows(w,p,c))?path:undefined;},(from,to)=>canStep(w,from,to,grid,occupied)&&allowedAreaAllows(w,p,to));
 if(!movement)return refuse('Le pas Core déjà payé vers le chevet ne peut pas être conservé.','model');
 return {ok:true,spot,ingredients,movement,detail:'Retour Core au chevet avec la prescription entière physiquement déposée, son ordre et ses réservations. Aucun dépôt, dose, anesthésie ni travail inventé. '+movement.detail};
}
