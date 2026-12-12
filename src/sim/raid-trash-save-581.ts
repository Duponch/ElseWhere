import {TRASH_ACTS_581,TRASH_GIVERS_581,trashableBuilding581} from './raid-trash-581.ts';
import {isCrop} from './plants.ts';
import type {Pawn,World} from './types.ts';

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,min:number,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const KEYS=new Set(['targetId','plant','giver','act','startCore','interval','damageCheckCore','stanceCore','cast','due']);

/** Schema 581: the trash job of an assaulting raider (RaiderState.trash581).
 * The held thing may have vanished since the raider's last decision (it then
 * thinks again); a held melee order must name the job's target. */
export function validTrash581(w:World,p:Pawn,value:unknown):boolean {
 if(Number(w.schemaVersion)<581||!object(value)||!Object.keys(value).every(k=>KEYS.has(k)))return false;
 const now=w.tick*10,r=p.raid!;
 if(r.exiting||r.kidnap261||p.prisoner||p.tactics?.targetId!=null||p.shooting?.order)return false;
 if(!integer(value.targetId,1,w.nextId-1)||value.plant!==undefined&&value.plant!==true
  ||!TRASH_GIVERS_581.includes(value.giver as never)||!TRASH_ACTS_581.includes(value.act as never)
  ||value.plant&&(value.act!=='ignite'||value.giver!=='close')
  ||!integer(value.startCore,0,now)||!integer(value.interval,450,500)
  ||value.damageCheckCore!==undefined&&!integer(value.damageCheckCore,Number(value.startCore)+1,now+10)
  ||value.cast!==undefined&&(value.cast!==true||value.stanceCore===undefined)
  ||value.due!==undefined&&value.due!==true)return false;
 if(value.stanceCore!==undefined&&(value.act!=='ignite'||!integer(value.stanceCore,Number(value.startCore))))return false;
 const order=p.melee?.order;
 // A due think has dropped the job's melee order.
 if(value.due&&order?.auto==='trash581')return false;
 if(value.act==='ignite'){
  if(order?.auto==='trash581')return false;
  const target=value.plant?w.resources.find(x=>x.id===value.targetId):w.structures.find(s=>s.id===value.targetId);
  return !target||(value.plant?isCrop(target as import('./types.ts').Resource):true);
 }
 if(order&&order.auto==='trash581'&&order.targetId!==value.targetId)return false;
 const s=w.structures.find(x=>x.id===value.targetId);
 return !s||trashableBuilding581(w,s);
}
