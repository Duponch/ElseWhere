import type {World,AreaCommand,CommandResult} from './types.ts';
import type {AreaQuery} from './designation.ts';
import {strokeBounds,validStrokeCells} from './designation-stroke.ts';
import {footprintCells} from './definitions.ts';
import {inBounds} from './pathfinding.ts';
import {applyServiceOrder439,serviceTargetAvailable439} from './service-order-439.ts';
import type {ServiceWorld439} from './service-order-state-439.ts';

export function queryServiceArea439(w:World,c:AreaCommand):AreaQuery{
 if(w.schemaVersion<439)return {ok:false,code:'invalid-command',reason:'Cette partie historique ne permet pas cet ordre d’ouverture.'};
 if(!c.from||!c.to||!inBounds(w,c.from.x,c.from.z)||!inBounds(w,c.to.x,c.to.z))return {ok:false,code:'out-of-bounds',reason:'Rectangle hors de la carte.'};
 if(!validStrokeCells(w,c)||c.floor!==undefined||c.targetZoneId!==undefined)return {ok:false,code:'invalid-command',reason:'Tracé d’ouverture invalide.'};
 const kind=c.action==='fill-in'?'fill-in':'open';
 const bounds=strokeBounds(c),shape=c.cells?new Set(c.cells):undefined,chosen=(i:number)=>shape?shape.has(i):i%w.width>=bounds.minX&&i%w.width<=bounds.maxX&&Math.floor(i/w.width)>=bounds.minZ&&Math.floor(i/w.width)<=bounds.maxZ;
 const cells=w.structures.filter(s=>serviceTargetAvailable439(w,s,kind)&&!(w as ServiceWorld439).service439?.some(d=>d.kind===kind&&d.targetId===s.id)&&footprintCells(s).some(p=>chosen(p.z*w.width+p.x))).map(s=>s.z*w.width+s.x);
 const selected=c.cells?.length??(bounds.maxX-bounds.minX+1)*(bounds.maxZ-bounds.minZ+1);return {ok:true,bounds,cells,selected:Math.max(selected,cells.length),skipped:Math.max(0,selected-cells.length)};
}
export function applyServiceArea439(w:World,c:AreaCommand):CommandResult{
 const kind=c.action==='fill-in'?'fill-in':'open',query=queryServiceArea439(w,c);if(!query.ok)return query;
 if(!query.cells.length)return {ok:false,code:'missing-target',reason:'Aucun contenant à ouvrir dans ce tracé.'};
 const cells=new Set(query.cells),targets=w.structures.filter(s=>cells.has(s.z*w.width+s.x)&&serviceTargetAvailable439(w,s,kind));
 for(const s of targets){const result=applyServiceOrder439(w,{type:'service-order',kind,targetId:s.id,enabled:true});if(!result.ok)throw Error('Preflighted opening order changed.');}
 return {ok:true,affected:targets.length,skipped:query.skipped};
}
export function cancelServiceArea439(w:World,cells:ReadonlySet<number>):number{
 const targets=w.structures.filter(s=>footprintCells(s).some(c=>cells.has(c.z*w.width+c.x)));let removed=0;
 for(const d of [...(w as ServiceWorld439).service439??[]])if(targets.some(s=>s.id===d.targetId)){
  if(applyServiceOrder439(w,{type:'service-order',...d,enabled:false}).ok)removed++;
 }
 return removed;
}
