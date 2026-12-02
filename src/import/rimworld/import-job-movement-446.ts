import type {ImportContext} from './convert.ts';
import {num,text,type XmlNode} from './xml.ts';
import {referencedThingId} from './rws-save.ts';
import {importedMovementCell,readImportedMovement,applyImportedMovement} from './import-movement.ts';
import {blockedCells,canStep,reachableCells,routeToCell} from '../../sim/pathfinding.ts';
import {allowedAreaAllows} from '../../sim/allowed-area-state.ts';
import type {Cell,Pawn} from '../../sim/types.ts';

/** Additional admitted single-place jobs. DoBill and hauling can change their
 * destination during conversion: the original step is not evidence that it
 * belongs to that replacement leg. Services and television own their readers. */
export function resumeImportedJobMovement446(ctx:ImportContext,p:Pawn,node:XmlNode):string|undefined {
 if(ctx.w.schemaVersion<446||p.state!=='moving'||p.motion||text(node,'pather/moving')==='False')return;
 const total=num(node,'pather/nextCellCostInitial'),left=num(node,'pather/nextCellCostLeft');
 if(total===undefined||left===undefined||left<=0||left>=total)return;
 let target:Cell|undefined,thingId:number|undefined,mode:'OnCell'|'InteractionCell';
 if(p.research){target=p.research.spot;thingId=p.research.stationId;mode='InteractionCell';}
 else if(p.deepWork){target=p.deepWork.spot;thingId=p.deepWork.structureId;mode='InteractionCell';}
 else if(p.need?.kind==='sleep'&&p.need.phase==='travel'){target=p.need.target;thingId=p.need.bedId??undefined;mode='OnCell';}
 else if(p.recreation.task?.phase==='travel'&&p.recreation.task.activity!=='watch-television'&&p.recreation.task.activity!=='read'){target=p.recreation.task.target;mode='OnCell';}
 else return;
 const rawDestination=text(node,'pather/destination'),cell=importedMovementCell(ctx,node,'pather/destination'),
  id=ctx.thingIds.get(referencedThingId(rawDestination??'')??''),sourceMode=text(node,'pather/peMode');
 if(!target||sourceMode!==mode||!(cell?cell.x===target.x&&cell.z===target.z:thingId!==undefined&&id===thingId))return;
 const w=ctx.w,blocked=blockedCells(w),occupied=new Set<number>(),movement=readImportedMovement(ctx,p,node,from=>{
  const path=routeToCell(w,target,reachableCells(w,from,blocked,occupied));return path&&path.every(c=>allowedAreaAllows(w,p,c))?path:undefined;
 },(from,to)=>canStep(w,from,to,blocked,occupied)&&allowedAreaAllows(w,p,to));
 if(!movement?.motion)return;
 applyImportedMovement(p,movement);return movement.detail;
}
