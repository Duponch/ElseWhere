import type {World,Structure,Cell,Pawn} from './types.ts';
import type {ServicePawn439} from './service-order-state-439.ts';
import {addFilth} from './filth.ts';
import {appendStructureEntries} from './structure-navigation.ts';
import {CRATERS_439,isCrater439,craterCells439,type CraterKind439} from './crater-data-439.ts';
export {CRATERS_439,isCrater439,craterCells439,type CraterKind439} from './crater-data-439.ts';

/** Installed Core Buildings_Misc.xml: Crater buildings are inert and have no
 * hitpoints, Stuff, contents, construction recipe or deconstruction refund. */
/** Position is the local minimum corner, matching the occupied source cells. */
export function createCrater439(w:World,kind:CraterKind439,minimum:Cell):Structure|undefined{
 if(w.schemaVersion<439||!Number.isSafeInteger(w.nextId+1))return;
 const cells=craterCells439({...minimum,kind});if(cells.some(c=>c.x<0||c.z<0||c.x>=w.width||c.z>=w.height))return;
 const s:Structure={id:w.nextId++,kind,...minimum,orientation:0,footprint:'standard'};appendStructureEntries(w,s);return s;
}
/** GenExplosion preExplosionSpawnSingleThingDef CraterMedium. No roll: the
 * Core antigrain definition has chance1. Existing same-size owner is retained. */
export function spawnAntigrainCrater439(w:World,center:Cell):Structure|undefined{
 if(w.schemaVersion<439)return;
 const minimum={x:center.x-1,z:center.z-1};
 return w.structures.find(s=>s.kind==='crater-medium'&&s.x===minimum.x&&s.z===minimum.z)??createCrater439(w,'crater-medium',minimum);
}
export function fillCrater439(w:World,s:Structure,p:Pawn):boolean{
 if(!isCrater439(s.kind)||!w.structures.includes(s))return false;
 const task=(p as ServicePawn439).serviceTask439,cells=craterCells439({...s,kind:s.kind});
 if(!task||task.kind!=='fill-in'||task.targetId!==s.id||task.phase!=='work'||task.progressCore<CRATERS_439[s.kind].work||task.lastWorkedAt!==w.tick||p.x!==task.spot.x||p.z!==task.spot.z||p.moveCooldown!==0||(p.motion?.end??0)>w.tick||!cells.some(c=>Math.max(Math.abs(c.x-p.x),Math.abs(c.z-p.z))===1)||cells.some(c=>c.x===p.x&&c.z===p.z))return false;
 if(!Number.isSafeInteger(w.nextId+21))return false;
 w.structures=w.structures.filter(t=>t!==s);
 // CompLeaveFilthOnDestroyed: radial cells within size.x/2 - 0.1 around the
 // true Core Thing.Position. Reflection puts the even-sized Z pivot at +1.
 const size=CRATERS_439[s.kind].size,cell={x:s.x+Math.floor((size-1)/2),z:s.z+Math.ceil((size-1)/2)},radius=Math.fround(size/2-.1);
 const offsets:Cell[]=[];for(let dz=-size;dz<=size;dz++)for(let dx=-size;dx<=size;dx++)if(dx*dx+dz*dz<=radius*radius)offsets.push({x:dx,z:dz});
 offsets.sort((a,b)=>a.x*a.x+a.z*a.z-(b.x*b.x+b.z*b.z)||a.z-b.z||a.x-b.x);
 for(const d of offsets)addFilth(w,{x:cell.x+d.x,z:cell.z+d.z},'loose-ground',2);return true;
}
export function validateCraters439(w:World,version:number):string[]{
 const errors:string[]=[];
 for(const s of w.structures)if(isCrater439(s.kind)){
  if(version<439||s.orientation!==0||s.footprint!=='standard'||Object.keys(s).some(k=>!['id','kind','x','z','orientation','footprint','factionId'].includes(k))||craterCells439({...s,kind:s.kind}).some(c=>c.x<0||c.z<0||c.x>=w.width||c.z>=w.height))errors.push('Invalid or future inert crater.');
 }
 return errors;
}
