import type {WorldSitesValidationContext263} from './world-sites-save-263.ts';
import type {NumericMembershipSink} from './numeric-membership.ts';
import type {ItemStash263} from './world-sites-state-263.ts';
import type {MaterialPile,Pawn} from './types.ts';
import {validateDetachedPawnRecordShape} from './pawn-record-save.ts';
import {validatePawnHealthRecord} from './health-save.ts';
import {validatePileRecordShape} from './material-record-save.ts';
import {validateEquipmentOwners259} from './equipment-save.ts';
import {validateApparelOwners259} from './apparel-save.ts';
import {medicalBleed,medicalStatus,assessMedical} from './injury-state.ts';
import {validWorldAffiliationForeignKeys259} from './world-affiliation-259.ts';
import {validGroupMapContext} from './world-map-context-save.ts';
import {heldRescueItemErrors580} from './prisoner-joiner-held-580.ts';
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const keys=(v:Record<string,unknown>,required:string[],optional:string[]=[])=>required.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>required.includes(k)||optional.includes(k));
const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
/** Called after the Site's plain-data envelope, before registration. 446 and
 * earlier reject this entire optional domain, including explicit undefined. */
export function validateRescueSite447(site:ItemStash263,root:WorldSitesValidationContext263,ids:NumericMembershipSink,core:number):string[] {
 if(!Object.hasOwn(site,'rescue447'))return [];
 const q:unknown=site.rescue447;
 if(root.schemaVersion<447||!object(q)||!keys(q,['kind','pawnId','name'],['held','spawnedAtCore','helpedAtCore','helperId','passedAtCore','relative625'])||!['downed-refugee','prisoner-joiner'].includes(String(q.kind))||!int(q.pawnId,1,root.nextId-1)||typeof q.name!=='string'||q.name.length<1||q.name.length>80||site.items.length||site.bandit411||site.mineral412||site.escapeShip419||site.aiCoreInformation298)return ['Invalid or future rescue Site holder.'];
 const spawned=Object.hasOwn(q,'spawnedAtCore'),passed=Object.hasOwn(q,'passedAtCore'),held=Object.hasOwn(q,'held');
 for(const field of ['spawnedAtCore','helpedAtCore','passedAtCore'])if(Object.hasOwn(q,field)&&(!int(q[field],site.createdAtCore,core)||Number(q[field])%10))return ['Invalid rescue Site event clock.'];
 if(held&&(spawned||passed||site.closed||site.mapId!==null)||spawned&&passed||!held&&!spawned&&!passed||passed&&(!site.closed||site.mapId!==null)||site.mapId!==null&&!spawned)return ['Rescue Site original lacks its exclusive current owner.'];
 if(Object.hasOwn(q,'helpedAtCore')&&(!spawned||!int(q.helperId,1,root.nextId-1)||q.helperId===q.pawnId||Number(q.helpedAtCore)<Number(q.spawnedAtCore))||Object.hasOwn(q,'helperId')&&!Object.hasOwn(q,'helpedAtCore'))return ['Invalid rescue help receipt.'];
 // Schema 625: the colonist related to the downed refugee, until the rescue or its failure.
 if(Object.hasOwn(q,'relative625')&&(root.schemaVersion<625||q.kind!=='downed-refugee'||!int(q.relative625,1,root.nextId-1)||q.relative625===q.pawnId||Object.hasOwn(q,'helpedAtCore')||passed))return ['Invalid rescue relative.'];
 if(q.kind==='prisoner-joiner'&&(site.factionId===null||site.threat.kind!=='outpost'&&site.threat.kind!=='turrets'))return ['Rescue prisoner lost its actual captor.'];
 if(!held)return [];
 const h=q.held;if(!object(h)||!keys(h,['pawn','items','context'])||!object(h.pawn)||!Array.isArray(h.items)||h.items.length>64||!validGroupMapContext(h.context,site.heldAtCore/10,root.schemaVersion,root as import('./types.ts').World))return ['Invalid held rescue human payload.'];
 const pawn=h.pawn as unknown as Pawn,tick=site.heldAtCore/10,context={...h.context,tick,nextId:root.nextId,schemaVersion:root.schemaVersion,worldFactions:root.worldFactions};
 const orders=h.pawn.orders;
 if(pawn.id!==q.pawnId||pawn.name!==q.name||pawn.state==='dead'||pawn.health?.death||pawn.x!==0||pawn.z!==0||pawn.jobId!==null||!Array.isArray(pawn.path)||pawn.path.length||pawn.motion||pawn.moveCooldown||pawn.need||pawn.haul||pawn.cooking||pawn.rescue||pawn.bedId!==null||!object(orders)||orders.active!==null||!Array.isArray(orders.queue)||orders.queue.length||pawn.visitor||pawn.podRescue||pawn.raid||!validWorldAffiliationForeignKeys259(pawn,root.worldFactions))return ['Invalid held rescue human identity or local activity.'];
 const errors=[...validateDetachedPawnRecordShape(h.pawn,context,root.schemaVersion,tick,tick*10),...validatePawnHealthRecord(pawn,context)];
 if(errors.length)return errors;
 if(q.kind==='downed-refugee'&&(!pawn.health||medicalStatus(pawn.health)!=='downed'||medicalBleed(pawn.health)!==0||assessMedical(pawn.health).movingCapable||pawn.prisoner)||q.kind==='prisoner-joiner'&&(!pawn.prisoner||pawn.worldAffiliation259?.hostFactionId!==site.factionId||pawn.worldAffiliation259.guestStatus!=='Prisoner'))return ['Rescue human clinical or captivity state differs from its promise.'];
 if(ids.has(pawn.id))errors.push('Rescue human has two physical owners.');ids.add(pawn.id);
 const items=h.items as MaterialPile[];
 for(const pile of items){
  if(!object(pile)||!object(pile.owner)||!['apparel','equipment','inventory'].includes(String(pile.owner.type))||!('pawnId'in pile.owner)||pile.owner.pawnId!==pawn.id||!int(pile.id,1,root.nextId-1)||ids.has(pile.id)){errors.push('Duplicate or unrelated held rescue possession.');continue;}
  errors.push(...validatePileRecordShape(pile,context,root.schemaVersion,tick));ids.add(pile.id);
 }
 errors.push(...validateEquipmentOwners259([pawn],items),...validateApparelOwners259([pawn],items,root.schemaVersion),...heldRescueItemErrors580(String(q.kind),items,tick,root.schemaVersion));return errors;
}
