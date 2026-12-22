import {isColonist} from './affiliation.ts';
import {allowedAreaReason} from './allowed-area-state.ts';
import {footprintCells,footprintContains} from './definitions.ts';
import {foggedCell256} from './exploration-state-256.ts';
import {firePosition} from './fire-rules.ts';
import {dropRetainingIdentity} from './ground-placement.ts';
import {materialAllowedForPlayer256} from './material-permission-256.ts';
import {refreshStock,reservedSource,tryAddGroundMaterial,transferPile} from './materials.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {adjacent,routeToJob,type Reachability} from './pathfinding.ts';
import {appendPileEntries,splicePileEntries} from './pile-identity-directory.ts';
import {assignPileOwner} from './pile-index.ts';
import {learnSkill,XP_SCALE} from './skills.ts';
import {markTerrainCellChanged} from './terrain-mutation-journal.ts';
import {workSpeedGlobal361} from './traits.ts';
import {workSpeedInspirationFactor360} from './inspirations-360.ts';
import {targetBuildingPlayerUse263} from './world-target-building-263.ts';
import {orderedTargetClaimed378} from './order-types.ts';
import {deconstructionReserved} from './deconstruction-rules.ts';
import {caveRadialPattern256} from './local-cave-radial-256.ts';
import {isPaintColor438,paintableBuilding438,paintableFloor438,paintCell438,samePaintTarget438,samePaintOrder438,validSurfacePaintField438,validPaintDesignationsField438,validPaintTaskField438,type PaintDesignation438,type PaintTask438,type SurfacePaintCommand438} from './surface-paint-state-438.ts';
import type {NeedContext} from './needs.ts';
import {strokeBounds,validStrokeCells} from './designation-stroke.ts';
import type {AreaCommand,Cell,Command,CommandResult,MaterialPile,Pawn,World} from './types.ts';

const dist=(a:Cell,b:Cell)=>(a.x-b.x)**2+(a.z-b.z)**2;
export const paintWanted438=(w:World):boolean=>w.schemaVersion>=438&&!!w.paint438?.length;
export function surfacePaintRefusal438(w:World,d:PaintDesignation438):string|undefined {
 const c=paintCell438(w,d);if(!c||foggedCell256(w,c.z*w.width+c.x))return 'Surface inconnue.';
 if(d.target==='building'){
  const s=w.structures.find(s=>s.id===d.id)!;
  if(!paintableBuilding438(s)||!targetBuildingPlayerUse263(w,s)||s.factionId!==undefined&&s.factionId!==w.worldFactions?.playerFactionId)return 'Ce bâtiment ne peut pas être peint.';
  if(w.jobs.some(j=>j.furniture?.structureId===s.id&&j.kind==='uninstall'))return 'Ce bâtiment doit être désinstallé.';
  if(d.color===s.paint438)return 'La surface a déjà cette couleur.';
 }else{
  const tile=w.tiles[d.id]!;
  if(!paintableFloor438(tile))return 'Ce sol ne peut pas être peint.';
  if(w.structures.some(s=>(s.kind==='wall'||s.kind==='cooler')&&footprintContains(s,c)))return 'Sol couvert par un bâtiment.';
  if(w.jobs.some(j=>j.kind==='remove-floor'&&j.x===c.x&&j.z===c.z))return 'Ce sol doit être retiré.';
  if(d.color===tile.paint438)return 'La surface a déjà cette couleur.';
 }
}
function executable(w:World,d:PaintDesignation438):boolean {
 if(surfacePaintRefusal438(w,d))return false;
 const c=paintCell438(w,d)!;
 return !w.jobs.some(j=>j.kind==='deconstruct'&&j.deconstruction?.structureId===d.id&&d.target==='building')&&!w.fires?.items.some(f=>{const at=firePosition(w,f);return at?.x===c.x&&at.z===c.z;});
}
export const paintExecutable660=executable;
export function applySurfacePaint438(w:World,c:SurfacePaintCommand438):CommandResult {
 const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
 if(!c||typeof c!=='object'||Array.isArray(c))return fail('Ordre de peinture invalide.');
 const keys=Reflect.ownKeys(c);if(w.schemaVersion<438||Object.getPrototypeOf(c)!==Object.prototype||keys.some(k=>{const d=Object.getOwnPropertyDescriptor(c,k)!;return typeof k!=='string'||!['type','target','ids','color','cancel'].includes(k)||!d.enumerable||!Object.hasOwn(d,'value');})||!['type','target','ids'].every(k=>Object.hasOwn(c,k))||!['building','floor'].includes(c.target)||!Array.isArray(c.ids)||Object.getPrototypeOf(c.ids)!==Array.prototype||Reflect.ownKeys(c.ids).length!==c.ids.length+1||!c.ids.length||c.ids.length>32768||new Set(c.ids).size!==c.ids.length||c.ids.some((id,i)=>{const d=Object.getOwnPropertyDescriptor(c.ids,String(i));return !d?.enumerable||!Object.hasOwn(d,'value')||!Number.isSafeInteger(id)||id<(c.target==='floor'?0:1);})||Object.hasOwn(c,'color')&&!isPaintColor438(c.color)||Object.hasOwn(c,'cancel')&&c.cancel!==true||c.cancel&&c.color!==undefined)return fail('Ordre de peinture invalide.');
 const orders=c.ids.map(id=>({target:c.target,id,...c.color?{color:c.color}:{}}));
 if(c.cancel){const before=w.paint438?.length??0;w.paint438=w.paint438?.filter(d=>!orders.some(o=>samePaintTarget438(o,d)));if(!w.paint438?.length)delete w.paint438;reconcilePaint438(w,true);return {ok:true,affected:before-(w.paint438?.length??0)};}
 for(const d of orders){const reason=surfacePaintRefusal438(w,d);if(reason)return fail(reason);}
 for(const d of orders){const i=w.paint438?.findIndex(o=>samePaintTarget438(o,d))??-1;if(i<0)(w.paint438??=[]).push(d);else w.paint438![i]=d;}
 reconcilePaint438(w);
 for(const p of w.pawns)if(isColonist(p))p.planCooldown=0;
 return {ok:true,affected:orders.length};
}
export function queryPaintArea438(w:World,c:AreaCommand):{ok:false;reason:string;code:CommandResult['code']}|{ok:true;bounds:{minX:number;maxX:number;minZ:number;maxZ:number};cells:number[];selected:number;skipped:number;orders:PaintDesignation438[]} {
 const bounds=strokeBounds(c);if(![c.from,c.to].every(v=>Number.isSafeInteger(v.x)&&Number.isSafeInteger(v.z)&&v.x>=0&&v.z>=0&&v.x<w.width&&v.z<w.height))return {ok:false,code:'out-of-bounds',reason:'Surface hors de la carte.'};
 if(w.schemaVersion<438||c.paintColor438!==undefined&&!isPaintColor438(c.paintColor438)||!validStrokeCells(w,c))return {ok:false,code:'invalid-command',reason:'Tracé de peinture invalide.'};
 const target=c.action==='paint-building'||c.action==='remove-building-paint'?'building':'floor',color=c.action.startsWith('paint-')?c.paintColor438??'Structure_Red':undefined;
 const selected=c.cells?[...c.cells]:Array.from({length:(bounds.maxX-bounds.minX+1)*(bounds.maxZ-bounds.minZ+1)},(_,i)=>(bounds.minZ+Math.floor(i/(bounds.maxX-bounds.minX+1)))*w.width+bounds.minX+i%(bounds.maxX-bounds.minX+1));
 const cells:number[]=[],orders:PaintDesignation438[]=[],seen=new Set<number>();
 for(const i of selected){const ids=target==='floor'?[i]:w.structures.filter(s=>footprintContains(s,{x:i%w.width,z:Math.floor(i/w.width)})).map(s=>s.id);let accepted=false;
  for(const id of ids){const d:PaintDesignation438={target,id,...color?{color}:{}};if(surfacePaintRefusal438(w,d))continue;accepted=true;if(!seen.has(id)){seen.add(id);orders.push(d);}}
  if(accepted)cells.push(i);
 }
 return {ok:true,bounds,cells,orders,selected:selected.length,skipped:selected.length-cells.length};
}
export function applyPaintArea438(w:World,c:AreaCommand):CommandResult {const q=queryPaintArea438(w,c);if(!q.ok)return q;if(!q.orders.length)return {ok:false,code:'missing-target',reason:'Aucune case compatible dans ce rectangle.'};for(const d of q.orders){const i=w.paint438?.findIndex(o=>samePaintTarget438(o,d))??-1;if(i<0)(w.paint438??=[]).push(d);else w.paint438![i]=d;}reconcilePaint438(w);for(const p of w.pawns)if(isColonist(p))p.planCooldown=0;return {ok:true,affected:q.orders.length,skipped:q.skipped};}
export interface PaintProposal438 {task:PaintTask438;path:Cell[];cell:Cell;giver:'PaintBuilding'|'PaintFloor'|'RemovePaintBuilding'|'RemovePaintFloor'}
export function paintGiver438(d:PaintDesignation438):PaintProposal438['giver'] {return d.target==='building'?(d.color?'PaintBuilding':'RemovePaintBuilding'):(d.color?'PaintFloor':'RemovePaintFloor');}
const claimed=(w:World,d:PaintDesignation438,except:number)=>w.pawns.some(p=>p.id!==except&&(p.paintTask438?.targets.some(t=>samePaintTarget438(t,d))||d.target==='building'&&(p.cooking?.stationId===d.id||p.research?.stationId===d.id||p.need?.kind==='sleep'&&p.need.bedId===d.id)))||d.target==='building'&&(deconstructionReserved(w,d.id,except)||orderedTargetClaimed378(w,'structure',d.id,except));
const surfaceCells=(w:World,d:PaintDesignation438):Cell[]=>d.target==='building'?footprintCells(w.structures.find(s=>s.id===d.id)!):[paintCell438(w,d)!];
function paintPath(w:World,d:PaintDesignation438,reach:Reachability):Cell[]|null {let best:Cell[]|null=null;for(const c of surfaceCells(w,d)){const path=routeToJob(w,c,reach,true);if(path&&(!best||path.length<best.length))best=path;}return best;}
export function paintProposal438(w:World,p:Pawn,reach:Reachability,allows:(c:Cell)=>boolean,giver:PaintProposal438['giver'],only?:number):PaintProposal438|undefined {
 if(!paintWanted438(w))return;
 const available=w.paint438!.filter(d=>paintGiver438(d)===giver&&!claimed(w,d,p.id)&&executable(w,d)&&allows(paintCell438(w,d)!)).sort((a,b)=>dist(p,paintCell438(w,a)!)-dist(p,paintCell438(w,b)!));
 for(const first of only===undefined?available:available.filter(d=>d.id===only)){
  const cell=paintCell438(w,first)!,targetPath=paintPath(w,first,reach);if(!targetPath)continue;
  const sources:MaterialPile[]=[];let path=targetPath;
  if(first.color){
   const candidates=w.piles.filter(s=>s.item==='dye'&&s.owner.type==='ground'&&materialAllowedForPlayer256(s)&&reservedSource(w,s.id,p.id)===0&&allows(s.owner)).sort((a,b)=>dist(a.owner as Cell,cell)-dist(b.owner as Cell,cell));
   let quantity=0;for(const s of candidates){const route=routeToJob(w,s.owner as Cell,reach,true);if(route){if(!sources.length)path=route;sources.push(s);quantity+=s.quantity;if(quantity>=10)break;}}
   if(!sources.length)continue;
  }
  // Core gathers up to ten nearby targets and carries their dye together.
  const max=first.color?Math.min(10,sources.reduce((n,s)=>n+s.quantity,0)):10;
  const radial=new Map<number,number>();caveRadialPattern256(6).offsets.slice(0,100).forEach(([dx,dz],i)=>{const x=cell.x+dx,z=cell.z-dz;if(x>=0&&z>=0&&x<w.width&&z<w.height)radial.set(z*w.width+x,i);});
  const rank=(d:PaintDesignation438)=>Math.min(...surfaceCells(w,d).map(c=>radial.get(c.z*w.width+c.x)??Infinity));
  const targets=[first,...available.filter(d=>d!==first&&rank(d)!==Infinity&&paintPath(w,d,reach)!==null).sort((a,b)=>rank(a)-rank(b))].slice(0,max).map(d=>({...d}));
  if(targets.length>=5)targets.sort((a,b)=>dist(p,paintCell438(w,a)!)-dist(p,paintCell438(w,b)!));
  let remaining=targets.length;const dyes:PaintTask438['dyes']=[];for(const s of sources){const count=Math.min(s.quantity,remaining);if(count)dyes.push({pileId:s.id,count});remaining-=count;if(!remaining)break;}
  return {cell,path,giver,task:{targets,dyes,phase:dyes.length?'collect':'approach',progress:0,lastWorkedAt:w.tick}};
 }
}
export function startPaint438(w:World,p:Pawn,proposal:PaintProposal438):void {p.paintTask438=proposal.task;p.path=proposal.path;p.state=p.path.length?'moving':'working';p.planCooldown=0;}
function stop(w:World,p:Pawn):void {
 delete p.paintTask438;p.path=[];p.planCooldown=0;
 for(const s of w.piles)if(s.item==='dye'&&s.owner.type==='pawn'&&s.owner.pawnId===p.id){if(p.moveCooldown>0||(p.motion?.end??0)>w.tick)p.interruptedCargo=true;else if(!dropRetainingIdentity(w,s,p,true))p.interruptedCargo=true;}
 if(p.moveCooldown===0&&(p.motion?.end??0)<=w.tick)p.state='idle';refreshStock(w);
}
/** Designations vanish with their physical surface. Called at existing
 * reconciliation boundaries, and immediately after replacing/cancelling one. */
export function reconcilePaint438(w:World,force=false):void {
 if(!w.paint438&&!force)return;
 if(w.paint438){w.paint438=w.paint438.filter(d=>{const c=paintCell438(w,d);return !!c&&(d.target==='building'?paintableBuilding438(w.structures.find(s=>s.id===d.id)!):paintableFloor438(w.tiles[d.id]!));});if(!w.paint438.length)delete w.paint438;}
 for(const p of w.pawns){const t=p.paintTask438;if(t?.targets.some(d=>!w.paint438?.some(o=>samePaintOrder438(o,d))))stop(w,p);}
}
function contact(w:World,p:Pawn,c:Cell):boolean{return p.moveCooldown===0&&(p.motion?.end??0)<=w.tick&&(p.x===c.x&&p.z===c.z||adjacent(p,c));}
export function processPaint438(w:World,p:Pawn,ctx:NeedContext):boolean {
 const t=p.paintTask438;if(!t)return false;
 if(!t.targets.length){stop(w,p);return false;}
 const d=t.targets[0]!,c=paintCell438(w,d);
 if(!c||!w.paint438?.some(o=>samePaintOrder438(o,d))||!executable(w,d)||claimed(w,d,p.id)||allowedAreaReason(w,p,c)){t.targets.shift();t.progress=0;t.phase=t.phase==='collect'?'collect':'approach';if(!t.targets.length)stop(w,p);return true;}
 if(t.phase==='collect'){
  const next=t.dyes[0];if(!next){t.phase='approach';return true;}
  const s=w.piles.find(s=>s.id===next.pileId);
  if(!s||s.item!=='dye'||s.owner.type!=='ground'||!materialAllowedForPlayer256(s)||s.quantity-reservedSource(w,s.id,p.id)<next.count||allowedAreaReason(w,p,s.owner)){stop(w,p);return false;}
  if(!contact(w,p,s.owner)){ctx.move(s.owner,false);return true;}
  if(s.quantity===next.count){if(!transferPile(w,s,{type:'pawn',pawnId:p.id})){stop(w,p);return false;}}
  else {if(!Number.isSafeInteger(w.nextId+1)||w.piles.length>=32768){stop(w,p);return false;}const carried={...s,id:w.nextId++,quantity:next.count,owner:{...s.owner}};markPileContentWrite379(s).quantity-=next.count;appendPileEntries(w.piles,carried);if(!transferPile(w,carried,{type:'pawn',pawnId:p.id}))throw Error('Admitted physical dye pickup failed');}
  t.dyes.shift();refreshStock(w);if(!t.dyes.length)t.phase='approach';return true;
 }
 const cells=surfaceCells(w,d);
 if(!cells.some(c=>contact(w,p,c))){t.phase='approach';t.progress=0;ctx.move(cells.reduce((best,c)=>dist(p,c)<dist(p,best)?c:best),false);return true;}
 p.path=[];p.state='working';
 if(t.phase==='approach'){t.phase='work';t.progress=0;t.lastWorkedAt=w.tick;return true;}
 if(t.lastWorkedAt>=w.tick)return true;
 t.lastWorkedAt=w.tick;t.progress+=10*workSpeedGlobal361(p)*workSpeedInspirationFactor360(p);
 if(d.color){const skill=p.skills.artistic??=( {level:0,xp:0,dailyXp:0,passion:0});learnSkill(skill,XP_SCALE,p);}
 if(t.progress<60)return true;
 const dye=d.color?w.piles.find(s=>s.item==='dye'&&s.owner.type==='pawn'&&s.owner.pawnId===p.id):undefined;
 if(d.color&&!dye){stop(w,p);return false;}
 if(!d.color&&!tryAddGroundMaterial(w,'dye',1,p,'dye')){t.progress=59;return true;}
 if(dye){if(dye.quantity>1)markPileContentWrite379(dye).quantity--;else splicePileEntries(w.piles,w.piles.indexOf(dye),1);}
 const owner=d.target==='building'?w.structures.find(s=>s.id===d.id)!:w.tiles[d.id]!;
 if(d.color)owner.paint438=d.color;else delete owner.paint438;
 if(d.target==='floor')markTerrainCellChanged(w.tiles,d.id);
 w.paint438=w.paint438!.filter(o=>!samePaintTarget438(o,d));if(!w.paint438.length)delete w.paint438;
 t.targets.shift();t.phase='approach';t.progress=0;refreshStock(w);if(!t.targets.length)stop(w,p);return true;
}
/** Local ownership validation after strict shape validation. */
export function validateSurfacePaint438(w:World,version:number):string[] {
 const errors:string[]=[];
 if(!validPaintDesignationsField438(w,version))return ['Invalid paint designations.'];
 for(const t of w.tiles)if(!validSurfacePaintField438(t,version,paintableFloor438(t)))errors.push('Invalid floor paint.');
 for(const s of w.structures)if(!validSurfacePaintField438(s,version,paintableBuilding438(s)))errors.push('Invalid building paint.');
 const reservations=new Set<string>();
 for(const p of w.pawns){
  if(!validPaintTaskField438(p,version,w.tick,w.nextId,w.tiles.length)){errors.push('Invalid paint task.');continue;}
  const task=p.paintTask438;if(!task)continue;
  if(!isColonist(p)||p.state==='dead'||p.state==='downed'||p.draft||p.jobId!==null||p.haul||p.cooking||p.cleaning||p.strip351||p.need||p.research)errors.push('Conflicting paint worker.');
  for(const d of task.targets){const key=d.target+d.id;if(reservations.has(key)||!paintCell438(w,d)||!w.paint438?.some(o=>samePaintOrder438(o,d)))errors.push('Invalid paint reservation.');reservations.add(key);}
  for(const d of task.dyes){const pile=w.piles.find(s=>s.id===d.pileId);if(task.phase!=='collect'||!pile||pile.item!=='dye'||pile.owner.type!=='ground'||reservedSource(w,d.pileId)>pile.quantity)errors.push('Invalid dye reservation.');}
  if(task.phase!=='collect'&&task.targets[0]?.color&&!w.piles.some(s=>s.item==='dye'&&s.owner.type==='pawn'&&s.owner.pawnId===p.id&&s.quantity>=task.targets.length))errors.push('Missing carried dye.');
 }
 for(const d of w.paint438??[])if(!paintCell438(w,d)||d.target==='building'&&!paintableBuilding438(w.structures.find(s=>s.id===d.id)!)||d.target==='floor'&&!paintableFloor438(w.tiles[d.id]!))errors.push('Missing paint surface.');
 return errors;
}
export function cancelPaint438(w:World,c:Command,result:CommandResult):CommandResult {
 if(!w.paint438||!result.ok&&result.code!=='missing-target')return result;
 const rect=c.type==='area'&&c.action==='cancel'?c:c.type==='cancel'?{from:c,to:c}:undefined;if(!rect)return result;
 const cells=c.type==='area'&&c.cells?new Set(c.cells):undefined,before=w.paint438.length;
 w.paint438=w.paint438.filter(d=>{const cell=paintCell438(w,d);return !cell||!(cells?cells.has(cell.z*w.width+cell.x):cell.x>=Math.min(rect.from.x,rect.to.x)&&cell.x<=Math.max(rect.from.x,rect.to.x)&&cell.z>=Math.min(rect.from.z,rect.to.z)&&cell.z<=Math.max(rect.from.z,rect.to.z));});
 const n=before-w.paint438.length;if(!w.paint438.length)delete w.paint438;if(n)reconcilePaint438(w,true);return n?{ok:true,affected:(result.affected??0)+n}:result;
}
