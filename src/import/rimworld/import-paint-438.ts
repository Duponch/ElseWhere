import type {ImportContext} from './convert.ts';
import {items,num,text,type XmlNode} from './xml.ts';
import {referencedThingId,parseCell} from './rws-save.ts';
import {samePaintTarget438,type PaintDesignation438,type PaintTask438} from '../../sim/surface-paint-state-438.ts';
import {validateSurfacePaint438} from '../../sim/surface-paint-438.ts';
import type {Pawn} from '../../sim/types.ts';

/** Core queues own each target and source; no new dye or designation is
 * inferred from an active job. Acquired dye was imported by its real owner. */
export function bindImportedPaint438(ctx:ImportContext,p:Pawn,job:XmlNode,driver:XmlNode|undefined,def:string):{ok:true;detail:string}|{ok:false;reason:string} {
 const reject=(reason:string)=>({ok:false as const,reason}),w=ctx.w,target=def.endsWith('Building')?'building':'floor',painting=def.startsWith('Paint');
 if(w.schemaVersion<438)return reject('Version de peinture indisponible.');
 const raws=[text(job,'targetA'),...items(job,'targetQueueA').map(n=>n.text)],targets:PaintDesignation438[]=[];
 for(const raw of raws){
  if(!raw||raw==='null')continue;
  const parsed=target==='floor'?parseCell(raw):undefined,cell=parsed?ctx.coordinates.cell(parsed):undefined;
  const id=target==='floor'?cell&&ctx.inside(cell)?ctx.index(cell):undefined:ctx.thingIds.get(referencedThingId(raw)??'');
  if(id===undefined)return reject('Cible de peinture source absente.');
  const d=w.paint438?.find(d=>d.target===target&&d.id===id);
  if(!d||(d.color!==undefined)!==painting)return reject('Désignation de peinture source absente ou contradictoire.');
  if(!targets.some(t=>samePaintTarget438(t,d)))targets.push({...d});
 }
 if(!targets.length)return reject('File de surfaces vide.');
 const held=w.piles.filter(s=>s.item==='dye'&&s.owner.type==='pawn'&&s.owner.pawnId===p.id).reduce((n,s)=>n+s.quantity,0);
 const sourceRaws=[text(job,'targetB'),...items(job,'targetQueueB').map(n=>n.text)],dyes:PaintTask438['dyes']=[];
 let missing=painting?Math.max(0,targets.length-held):0;
 const counts=items(job,'countQueue').map(n=>Number(n.text));
 for(let i=0;i<sourceRaws.length&&missing;i++){
  const raw=sourceRaws[i];if(!raw||raw==='null')continue;
  const id=ctx.thingIds.get(referencedThingId(raw)??''),s=w.piles.find(s=>s.id===id);if(!s||s.item!=='dye'||s.owner.type!=='ground')continue;
  if(dyes.some(d=>d.pileId===s.id))continue;
  const saved=i===0?num(job,'count'):counts[i-1],count=Math.min(missing,saved&&Number.isSafeInteger(saved)&&saved>0?saved:missing,s.quantity);
  if(count){dyes.push({pileId:s.id,count});missing-=count;}
 }
 if(missing)return reject('La teinture réellement portée et réservée ne couvre pas les surfaces de la file.');
 const rawProgress=num(driver,painting?'paintingTime':'removalTime')??0,toil=num(driver,'curToilIndex'),
  workToil=def==='PaintBuilding'?9:def==='PaintFloor'?8:def==='RemovePaintBuilding'?4:3;
 // These counters survive the completed surface until the next work toil
 // initializes them. They are not work acquired on an approach or pickup.
 const progress=w.schemaVersion>=446&&toil!==undefined&&toil!==workToil?0:rawProgress*60;
 if(!Number.isFinite(rawProgress)||rawProgress<0)return reject('Progression de peinture invalide.');
 if(!Number.isFinite(progress)||progress<0||progress>=60)return reject('Progression de peinture invalide.');
 const task:PaintTask438={targets,dyes,phase:dyes.length?'collect':progress>0?'work':'approach',progress:dyes.length?0:progress,lastWorkedAt:w.tick};
 p.paintTask438=task;const errors=validateSurfacePaint438(w,w.schemaVersion);if(errors.length){delete p.paintTask438;return reject(errors.join(' '));}
 p.path=[];p.moveCooldown=0;p.state=task.phase==='work'?'working':'moving';
 return {ok:true,detail:painting?'Surfaces, teinture portée, réservations et progression conservées; trajets recalculés.':def==='RemovePaintFloor'?'File de sols conservée; Core ne sérialise pas removalTime de ce driver, reprise du travail à zéro.':'File de bâtiments et progression conservées; trajets recalculés.'};
}
