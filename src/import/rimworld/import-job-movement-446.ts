import type {ImportContext} from './convert.ts';
import {num,text,type XmlNode} from './xml.ts';
import {referencedThingId} from './rws-save.ts';
import {importedMovementCell,readImportedChargedEdge,applyImportedMovement} from './import-movement.ts';
import {blockedCells,canStep,reachableCells,routeToCell,routeToJob} from '../../sim/pathfinding.ts';
import {allowedAreaAllows} from '../../sim/allowed-area-state.ts';
import {haulOrderCell} from '../../sim/player-hauling.ts';
import {destinationCell} from '../../sim/work-planner.ts';
import {footprintCells} from '../../sim/definitions.ts';
import {paintCell438} from '../../sim/surface-paint-state-438.ts';
import type {Cell,Pawn} from '../../sim/types.ts';

/** Use the already admitted leg and destination. The source destination and
 * contact mode must agree, including both legs of a cell haul. Services and
 * television own their readers. */
export function resumeImportedJobMovement446(ctx:ImportContext,p:Pawn,node:XmlNode):string|undefined {
 if(ctx.w.schemaVersion<446||p.state!=='moving'||p.motion)return;
 const def=text(node,'jobs/curJob/def'),toil=num(node,'jobs/curDriver/curToilIndex'),
  currentIngredient=ctx.thingIds.get(referencedThingId(text(node,'jobs/curJob/targetB')??'')??'');
 const sourceMode=text(node,'pather/peMode');
 let target:Cell|undefined,thingId:number|undefined,contacts:Cell[]|undefined,mode:'OnCell'|'InteractionCell'|'ClosestTouch'|'Touch';
 if(p.research){target=p.research.spot;thingId=p.research.stationId;mode='InteractionCell';}
 else if(p.deepWork){target=p.deepWork.spot;thingId=p.deepWork.structureId;mode='InteractionCell';}
 else if(p.need?.kind==='sleep'&&p.need.phase==='travel'){target=p.need.target;thingId=p.need.bedId??undefined;mode='OnCell';}
 else if(p.recreation.task?.phase==='travel'&&p.recreation.task.activity!=='watch-television'&&p.recreation.task.activity!=='read'){target=p.recreation.task.target;mode='OnCell';}
 else if(p.cooking?.phase==='gather'&&def==='DoBill'){
  const task=p.cooking,held=task.ingredients.find(i=>i.stage==='held'),source=task.ingredients.find(i=>i.stage==='source');
  if(toil===4&&source&&source.pileId===currentIngredient&&(!held||task.pickupWithCargo449===source.pileId)){
   const pile=ctx.w.piles.find(s=>s.id===source.pileId);if(pile?.owner.type!=='ground')return;
   target=pile.owner;thingId=pile.id;mode='ClosestTouch';
  }else if(toil===7&&held&&held.pileId===currentIngredient||toil===12&&task.ingredients.every(i=>i.stage==='placed')){
   target=task.spot;thingId=task.stationId;mode='InteractionCell';
  }else return;
 }
 else if(p.paintTask438){
  const task=p.paintTask438,painting=def==='PaintBuilding'||def==='PaintFloor',removing=def==='RemovePaintBuilding'||def==='RemovePaintFloor';
  if(!painting&&!removing||task.progress!==0)return;
  if(task.phase==='collect'&&painting&&toil===2){
   const dye=task.dyes[0],pile=ctx.w.piles.find(s=>s.id===dye?.pileId);
   if(!dye||dye.pileId!==currentIngredient||pile?.owner.type!=='ground')return;
   target=pile.owner;thingId=pile.id;mode='ClosestTouch';
  }else if(task.phase==='approach'&&toil===(def==='PaintBuilding'?8:def==='PaintFloor'?7:def==='RemovePaintBuilding'?3:2)){
   const surface=task.targets[0];if(!surface||(surface.target==='building')!==def.endsWith('Building'))return;
   target=paintCell438(ctx.w,surface);mode='Touch';
   if(surface.target==='building'){
    const building=ctx.w.structures.find(s=>s.id===surface.id);if(!building)return;
    thingId=building.id;contacts=footprintCells(building);
   }
  }else return;
 }
 else if(p.haul&&!p.haul.whole&&def==='HaulToCell'){
  mode='ClosestTouch';
  if(p.haul.phase==='pickup'){target=haulOrderCell(ctx.w,p.haul);thingId=p.haul.sourcePileId;}
  else target=destinationCell(ctx.w,p.haul.destination)??undefined;
 }
 else if(def==='TakeInventory'&&toil===0&&p.animalHandling?.kind==='gather-training-food'){
  if(sourceMode!=='Touch'&&sourceMode!=='OnCell')return;
  const pile=ctx.w.piles.find(q=>q.id===p.animalHandling!.sourcePileId);
  if(pile?.owner.type!=='ground')return;
  mode=sourceMode;target=pile.owner;thingId=pile.id;
 }
 else if(def==='HaulToContainer'&&p.haul?.phase==='pickup'&&toil===1){
  if(sourceMode!=='Touch'&&sourceMode!=='OnCell')return;
  mode=sourceMode;target=haulOrderCell(ctx.w,p.haul);thingId=p.haul.sourcePileId;
 }
 else if(def==='HaulToContainer'&&p.haul?.destination.type==='job'&&toil===5){
  const {jobId}=p.haul.destination,frame=ctx.w.jobs.find(j=>j.id===jobId);
  const cell=importedMovementCell(ctx,node,'pather/destination');
  if(!frame||!cell)return;
  const footprint=footprintCells(frame);
  if(footprint.some(c=>c.x===cell.x&&c.z===cell.z)||!footprint.some(c=>Math.abs(c.x-cell.x)+Math.abs(c.z-cell.z)===1))return;
  mode='OnCell';target=cell;
 }
 else if(def==='HaulToContainer'&&p.burial){
  const burial=p.burial;
  if(burial.phase==='pickup'&&toil===1){
   const corpse=ctx.w.piles.find(q=>q.id===burial.corpseId);if(corpse?.owner.type!=='ground')return;
   if(sourceMode!=='Touch'&&sourceMode!=='OnCell')return;
   mode=sourceMode;target=corpse.owner;thingId=corpse.id;
  }else if(burial.phase==='carry'&&toil===5){
   const grave=ctx.w.structures.find(s=>s.id===burial.graveId);if(!grave)return;
   mode='Touch';target=grave;thingId=grave.id;contacts=footprintCells(grave);
  }else return;
 }
 else return;
 const rawDestination=text(node,'pather/destination'),cell=importedMovementCell(ctx,node,'pather/destination'),
  id=ctx.thingIds.get(referencedThingId(rawDestination??'')??'');
 if(!target||sourceMode!==mode||!(cell?cell.x===target.x&&cell.z===target.z:thingId!==undefined&&id===thingId))return;
 const w=ctx.w,occupied=new Set<number>();let blocked:ReturnType<typeof blockedCells>|undefined;
 const movement=readImportedChargedEdge(ctx,p,node,from=>{
  const reach=reachableCells(w,from,blocked??=blockedCells(w),occupied);
  let path:Cell[]|null;
  if(mode==='Touch'){
   path=null;for(const cell of contacts??[target]){const candidate=routeToJob(w,cell,reach,def!=='HaulToContainer');if(candidate&&(!path||candidate.length<path.length))path=candidate;}
  }else path=mode==='ClosestTouch'&&(from.x!==target.x||from.z!==target.z)?routeToJob(w,target,reach):routeToCell(w,target,reach);
  return path&&path.every(c=>allowedAreaAllows(w,p,c))?path:undefined;
 },(from,to)=>canStep(w,from,to,blocked??=blockedCells(w),occupied)&&allowedAreaAllows(w,p,to));
 if(!movement)return;
 applyImportedMovement(p,movement);return movement.detail;
}
