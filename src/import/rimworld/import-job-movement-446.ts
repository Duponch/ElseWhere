import type {ImportContext} from './convert.ts';
import {text,type XmlNode} from './xml.ts';
import {referencedThingId} from './rws-save.ts';
import {importedMovementCell,readImportedChargedEdge,applyImportedMovement} from './import-movement.ts';
import {blockedCells,canStep,reachableCells,routeToCell,routeToJob} from '../../sim/pathfinding.ts';
import {allowedAreaAllows} from '../../sim/allowed-area-state.ts';
import {haulOrderCell} from '../../sim/player-hauling.ts';
import {destinationCell} from '../../sim/work-planner.ts';
import type {Cell,Pawn} from '../../sim/types.ts';

/** Use the already admitted leg and destination. The source destination and
 * contact mode must agree, including both legs of a cell haul. Services and
 * television own their readers. */
export function resumeImportedJobMovement446(ctx:ImportContext,p:Pawn,node:XmlNode):string|undefined {
 if(ctx.w.schemaVersion<446||p.state!=='moving'||p.motion)return;
 let target:Cell|undefined,thingId:number|undefined,mode:'OnCell'|'InteractionCell'|'ClosestTouch';
 if(p.research){target=p.research.spot;thingId=p.research.stationId;mode='InteractionCell';}
 else if(p.deepWork){target=p.deepWork.spot;thingId=p.deepWork.structureId;mode='InteractionCell';}
 else if(p.need?.kind==='sleep'&&p.need.phase==='travel'){target=p.need.target;thingId=p.need.bedId??undefined;mode='OnCell';}
 else if(p.recreation.task?.phase==='travel'&&p.recreation.task.activity!=='watch-television'&&p.recreation.task.activity!=='read'){target=p.recreation.task.target;mode='OnCell';}
 else if(p.cooking?.phase==='gather'&&text(node,'jobs/curJob/def')==='DoBill'&&p.cooking.ingredients.every(i=>i.stage==='placed')){
  target=p.cooking.spot;thingId=p.cooking.stationId;mode='InteractionCell';
 }
 else if(p.haul&&!p.haul.whole&&text(node,'jobs/curJob/def')==='HaulToCell'){
  mode='ClosestTouch';
  if(p.haul.phase==='pickup'){target=haulOrderCell(ctx.w,p.haul);thingId=p.haul.sourcePileId;}
  else target=destinationCell(ctx.w,p.haul.destination)??undefined;
 }
 else return;
 const rawDestination=text(node,'pather/destination'),cell=importedMovementCell(ctx,node,'pather/destination'),
  id=ctx.thingIds.get(referencedThingId(rawDestination??'')??''),sourceMode=text(node,'pather/peMode');
 if(!target||sourceMode!==mode||!(cell?cell.x===target.x&&cell.z===target.z:thingId!==undefined&&id===thingId))return;
 const w=ctx.w,occupied=new Set<number>();let blocked:ReturnType<typeof blockedCells>|undefined;
 const movement=readImportedChargedEdge(ctx,p,node,from=>{
  const reach=reachableCells(w,from,blocked??=blockedCells(w),occupied);
  const path=mode==='ClosestTouch'&&(from.x!==target.x||from.z!==target.z)?routeToJob(w,target,reach):routeToCell(w,target,reach);
  return path&&path.every(c=>allowedAreaAllows(w,p,c))?path:undefined;
 },(from,to)=>canStep(w,from,to,blocked??=blockedCells(w),occupied)&&allowedAreaAllows(w,p,to));
 if(!movement)return;
 applyImportedMovement(p,movement);return movement.detail;
}
