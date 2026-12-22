import {SAPPER_GIVER_650,TRASH_ACTS_581,TRASH_GIVERS_581,trashableBuilding581} from './raid-trash-581.ts';
import {isCrop} from './plants.ts';
import type {Pawn,World} from './types.ts';

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,min:number,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const KEYS=new Set(['targetId','plant','giver','act','startCore','interval','damageCheckCore','stanceCore','cast','due']);
/** Schema 622: a breacher's ordinary gun fired at a wall (act 'shoot'). */
const SHOOT_SCHEMA_622=622;
const cell=(v:unknown,w:World):v is {x:number;z:number}=>object(v)&&Object.keys(v).length===2&&integer(v.x,0,w.width-1)&&integer(v.z,0,w.height-1);

/** Schema 581: the trash job of an assaulting raider (RaiderState.trash581).
 * The held thing may have vanished since the raider's last decision (it then
 * thinks again); a held melee order must name the job's target. */
export function validTrash581(w:World,p:Pawn,value:unknown):boolean {
 const version=Number(w.schemaVersion);
 if(version<581||!object(value)||!Object.keys(value).every(k=>KEYS.has(k)||k==='post'&&version>=582||k==='shots'&&version>=SHOOT_SCHEMA_622))return false;
 const now=w.tick*10,r=p.raid!;
 // Schema 614: JobGiver_AIBreaching's job (TrashJobCheckOverrideInterval).
 const breach=version>=614&&value.giver==='breach614';
 if(r.exiting||r.kidnap261||p.prisoner||p.tactics?.targetId!=null||p.shooting?.order)return false;
 // Schema 650: JobGiver_AISapper's grenade at a wall or a door.
 const sapper=version>=650&&value.giver===SAPPER_GIVER_650;
 // Schema 635: a breach job aimed at natural rock (-(cell index + 1)); a
 // demolish strike there keeps its own stance and melee position.
 const rock=version>=635&&breach&&integer(value.targetId,-w.width*w.height,-1);
 if(rock&&(value.act!=='throw'&&value.act!=='shoot'&&value.act!=='demolish'||value.post===undefined&&value.act==='demolish'))return false;
 if(!rock&&!integer(value.targetId,1,w.nextId-1)||value.plant!==undefined&&value.plant!==true
  ||!(TRASH_GIVERS_581.includes(value.giver as never)||breach&&value.act!=='ignite'&&value.plant===undefined||sapper&&value.act==='throw'&&value.plant===undefined)||!TRASH_ACTS_581.includes(value.act as never)
  ||value.plant&&(value.act!=='ignite'||value.giver!=='close')
  ||!integer(value.startCore,0,now)||!(breach?integer(value.interval,120,300):integer(value.interval,450,sapper?550:500))
  ||value.damageCheckCore!==undefined&&!integer(value.damageCheckCore,Number(value.startCore)+1,now+10)
  ||value.cast!==undefined&&(value.cast!==true||value.stanceCore===undefined)
  ||value.due!==undefined&&value.due!==true
  ||value.act==='throw'&&version<582||value.act==='shoot'&&(version<SHOOT_SCHEMA_622||!breach))return false;
 const own=value.act==='ignite'||value.act==='throw'||value.act==='shoot'||rock;
 const aimed=value.act==='throw'||value.act==='shoot'||rock;
 if(value.stanceCore!==undefined&&(!own||!integer(value.stanceCore,Number(value.startCore))))return false;
 // Schema 582: a throw's cast position, chosen once; its warmup and cooldown
 // happen there, standing.
 if(value.post!==undefined&&(!aimed||!cell(value.post,w)))return false;
 if(aimed&&value.stanceCore!==undefined&&(!value.post||p.x!==value.post.x||p.z!==value.post.z||p.path.length))return false;
 // Schema 622: the shots of a burst still to fire, the next due at stanceCore.
 if(value.shots!==undefined&&(value.act!=='shoot'||!integer(value.shots,1,30)||value.stanceCore===undefined||value.cast!==undefined))return false;
 const order=p.melee?.order;
 // A due think has dropped the job's melee order.
 if(value.due&&order?.auto==='trash581')return false;
 if(own){
  if(order?.auto==='trash581')return false;
  if(rock)return value.stanceCore===undefined||value.act!=='demolish'||value.cast===true;
  const target=value.plant?w.resources.find(x=>x.id===value.targetId):w.structures.find(s=>s.id===value.targetId);
  return !target||(value.plant?isCrop(target as import('./types.ts').Resource):true);
 }
 if(order&&order.auto==='trash581'&&order.targetId!==value.targetId)return false;
 const s=w.structures.find(x=>x.id===value.targetId);
 return !s||trashableBuilding581(w,s);
}
