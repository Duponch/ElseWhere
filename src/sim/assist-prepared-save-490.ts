import {validateDetachedPawnRecordShape} from './pawn-record-save.ts';
import {validatePawnHealthRecord} from './health-save.ts';
import {validatePileRecordShape} from './material-record-save.ts';
import {validateEquipmentOwners259} from './equipment-save.ts';
import {validateApparelOwners259} from './apparel-save.ts';
import {validWorldAffiliationForeignKeys259} from './world-affiliation-259.ts';
import {plainWorldPawnData256} from './world-pawn-save-256.ts';
import type {AssistColonyGroup482} from './assist-colony-state-482.ts';
import type {World} from './types.ts';
const int=(n:unknown,min:number,max:number):n is number=>Number.isSafeInteger(n)&&Number(n)>=min&&Number(n)<=max;
const object=(o:unknown):o is Record<string,unknown>=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype;
const exact=(o:object,keys:string[])=>Object.keys(o).length===keys.length&&keys.every(key=>Object.hasOwn(o,key));

/** Validate originals at their true held clock. The parent registers their
 * already reserved pawn IDs once and each actual possession occurrence once. */
export function validAssistPrepared490(w:World,g:AssistColonyGroup482,waiting:ReadonlySet<number>,claim:(id:number)=>boolean):boolean {
 try{
 if(!Object.hasOwn(g,'prepared490'))return true;
 const rows=g.prepared490,a=g.arrival;
 if(w.schemaVersion<490||g.origin==='rws'||!a||!rows?.length||rows.length!==waiting.size||!plainWorldPawnData256(rows))return false;
 const humans=new Set<number>();
 for(const row of rows){
  if(!object(row)||!exact(row,['heldAtCore','pawn','items'])||row.heldAtCore!==a.atCore||!int(row.heldAtCore,0,w.tick*10+9)||
     !object(row.pawn)||!Array.isArray(row.items)||row.items.length>64)return false;
  const p=row.pawn,id=p.id,tick=Math.floor(row.heldAtCore/10),pod=a.pods?.find(pod=>pod.pawnId===id);
  if(!int(id,1,w.nextId-1)||!waiting.has(id)||humans.has(id)||!pod||p.x!==pod.cell.x||p.z!==pod.cell.z||p.assist482!==undefined||
     p.raid||p.visitor||p.prisoner||p.podRescue||p.state==='dead'||p.state==='downed'||p.health?.death||!Array.isArray(p.path)||p.path.length||p.motion||p.moveCooldown||
     p.need||p.haul||p.cooking||p.rescue||p.bedId!==null||p.jobId!==null||p.worldAffiliation259?.factionId!==g.factionId||
     !validWorldAffiliationForeignKeys259(p,w.worldFactions!)||!w.foodPolicies.some(policy=>policy.id===p.foodPolicyId))return false;
  humans.add(id);
  if(validateDetachedPawnRecordShape(p,w,w.schemaVersion,tick,row.heldAtCore).length||
     validatePawnHealthRecord(p,{schemaVersion:w.schemaVersion,tick,width:w.width,height:w.height}).length)return false;
  for(const item of row.items){
   if(!object(item)||!object(item.owner)||!['apparel','equipment','inventory'].includes(item.owner.type)||
      !('pawnId'in item.owner)||item.owner.pawnId!==id||!int(item.id,1,w.nextId-1)||!claim(item.id)||
      validatePileRecordShape(item,w,w.schemaVersion,tick).length)return false;
  }
  if(validateEquipmentOwners259([p],row.items).length||validateApparelOwners259([p],row.items,w.schemaVersion).length)return false;
 }
 return true;
 }catch{return false;}
}
