import {pawnWorldGroup} from './world-map-context.ts';
import {groupHumanHandler257} from './group-human-admission-257.ts';
import {transferPile} from './materials.ts';
import {nearbyGround,groundCapacity} from './ground-placement.ts';
import type {PreparingGroup} from './group-capture.ts';
import type {GroupSource} from './group-state.ts';
import type {Pawn,World} from './types.ts';

/** Schema 567: a member who goes down while an engaged caravan forms is not
 * a reason to cancel it (LordJob_FormAndSendCaravan.Notify_PawnLost): Core
 * moves it to `downedPawns`, drops the goods it was still hauling
 * (DropAllPackingCaravanThings), keeps what it had packed, and the others
 * carry it to the exit (LordToil_PrepareCaravan_GatherDownedPawns). Only when
 * no player colonist is left does the formation end.
 * Adaptation: Elsewhere carries every downed member during its leaving phase,
 * where Core leaves behind one who falls after its downed-gathering step and
 * more than 7 cells from the exit. */
export const DOWNED_MEMBER_SCHEMA_567=567;

function engaged(w:World,id:number):PreparingGroup|undefined {
 const g=pawnWorldGroup(w,id)?.state??w.group;
 return g&&'manifest'in g&&g.travelPreparation===true&&g.memberIds.includes(id)?g:undefined;
}
/** Least busy first, then the lowest id: deterministic and spread out. */
export function leastBusy567(handlers:readonly Pawn[],load:(q:Pawn)=>number):Pawn {
 return handlers.slice().sort((a,b)=>load(a)-load(b)||a.id-b.id)[0]!;
}
/** Undoes the contact ledger of a loaded line put back in the queue (the
 * exact reverse of prepareGroupPickup's increments). */
export function unloadLedger567(g:PreparingGroup,line:GroupSource):void {
 if(line.item==='pemmican'&&g.provisions)g.provisions.pemmicanLoadedUnits-=line.quantity;
 else if(line.item==='survival-meal')g.ledger.foodLoaded-=line.quantity;
 else if(line.item==='silver')g.ledger.silverLoaded-=line.quantity;
 else if((line.item==='wood'||line.item==='steel')&&g.freight)g.freight[line.item==='wood'?'woodLoaded':'steelLoaded']-=line.quantity;
 else if(line.item==='cloth'||line.item==='muffalo-wool')g.ledger.cargoLoaded[line.item]-=line.quantity;
}
/** Goods a member carried towards a pack animal (loaded line `i`) go back to
 * the ground next to it and to the queue, as the first future line. */
export function dropHeldLine567(w:World,g:PreparingGroup,i:number,p:Pawn):boolean {
 const lines=g.manifest,line=lines[i]!,pile=w.piles.find(x=>x.id===line.carriedPileId);
 if(!pile||pile.owner.type!=='inventory'||pile.owner.pawnId!==p.id)return false;
 const cell=nearbyGround(w,p).find(c=>groundCapacity(w,c,pile,p.id)>=pile.quantity);if(!cell)return false;
 if(!transferPile(w,pile,{type:'ground',...cell}))return false;
 const ground=w.piles.find(x=>x.owner.type==='ground'&&x.owner.x===cell.x&&x.owner.z===cell.z&&x.item===line.item&&x.quantity>=line.quantity);if(!ground)return false;
 line.pileId=ground.id;delete line.carriedPileId;unloadLedger567(g,line);
 g.cursor--;lines.splice(i,1);lines.splice(g.cursor,0,line);
 return true;
}
/** Turns the downed member into a carried passenger and hands its pending
 * duties to the other members. False leaves the caller's cancellation. */
export function keepDownedMember567(w:World,p:Pawn):boolean {
 if(w.schemaVersion<DOWNED_MEMBER_SCHEMA_567||p.state!=='downed')return false;
 const g=engaged(w,p.id),prep=g?.humanPreparation;
 if(!g||!prep||prep.releaseIds.length||prep.passengers.some(r=>r.pawnId===p.id))return false;
 const handlers=g.memberIds.filter(id=>id!==p.id).map(id=>w.pawns.find(q=>q.id===id)).filter((q):q is Pawn=>!!q&&groupHumanHandler257(q)&&!prep.passengers.some(r=>r.pawnId===q.id));
 if(!handlers.length)return false;
 // Schema 584: one member carries one animal and never a person at the same
 // time (validGroupAnimalPreparation256, validGroupHumanPreparation257). Its
 // carried animals go to members who carry nothing; checked before any write.
 const v584=Number(w.schemaVersion)>=584,animalLines=g.animalPreparation?.lines??[];
 const ownCarry584=v584?animalLines.filter(l=>l.mode==='carry'&&l.handlerId===p.id):[];
 const animalCarriers584=new Set(animalLines.filter(l=>l.mode==='carry'&&l.handlerId!==p.id).map(l=>l.handlerId));
 const free584=handlers.filter(q=>!animalCarriers584.has(q.id)&&!prep.passengers.some(r=>r.carrierId===q.id&&r.pawnId!==p.id));
 if(v584&&(free584.length<ownCarry584.length||handlers.filter(q=>!animalCarriers584.has(q.id)).length<=ownCarry584.length))return false;
 // A pack still in its hands or bound for a pack animal is "being packed".
 if(g.bedrollLoading?.manifest.some(r=>r.carrierId===p.id&&r.loaded&&r.animalCarrierId!==undefined&&!r.deliveredToAnimal))return false;
 const lines=g.manifest;
 // Goods it carried towards a pack animal go back to the ground and to the
 // queue, as the last loaded line, so that another member hauls them.
 for(let i=g.cursor-1;i>=0;i--){
  const line=lines[i]!;if(line.carrierId!==p.id||line.animalCarrierId===undefined||line.deliveredToAnimal)continue;
  if(!dropHeldLine567(w,g,i,p))return false;
 }
 const remaining=(q:Pawn)=>lines.slice(g.cursor).filter(l=>l.carrierId===q.id).length;
 for(const line of lines.slice(g.cursor))if(line.carrierId===p.id)line.carrierId=leastBusy567(handlers,remaining).id;
 for(const row of g.bedrollLoading?.manifest??[])if(row.carrierId===p.id&&!row.loaded)row.carrierId=leastBusy567(handlers,q=>(g.bedrollLoading?.manifest??[]).filter(r=>r.carrierId===q.id&&!r.loaded).length).id;
 for(const line of g.animalPreparation?.lines??[])if(line.handlerId===p.id){
  if(v584&&line.mode==='carry'){
   // The animal it held is put down where it is; a free member fetches it.
   const taken=new Set(animalLines.filter(l=>l.mode==='carry'&&l!==line).map(l=>l.handlerId));
   const carrier=leastBusy567(free584.filter(q=>!taken.has(q.id)),q=>animalLines.filter(l=>l.handlerId===q.id).length);
   const a=w.wildlife?.animals.find(x=>x.id===line.animalId);if(a&&line.gathered)a.path=[];
   line.gathered=false;line.handlerId=carrier.id;continue;
  }
  line.handlerId=leastBusy567(handlers,q=>(g.animalPreparation?.lines??[]).filter(l=>l.handlerId===q.id).length).id;
 }
 const carrying=(q:Pawn)=>prep.passengers.filter(r=>r.carrierId===q.id).length;
 // Schema 584: a person is carried only by a member who carries no animal.
 const personCarriers=v584?handlers.filter(q=>!animalLines.some(l=>l.mode==='carry'&&l.handlerId===q.id)):handlers;
 for(const row of prep.passengers)if(row.carrierId===p.id){
  const patient=w.pawns.find(q=>q.id===row.pawnId);
  if(row.phase==='carry'&&patient){patient.path=[];patient.motion=null;patient.moveCooldown=0;patient.x=p.x;patient.z=p.z;}
  if(row.phase==='carry')row.phase='approach';
  row.carrierId=leastBusy567(personCarriers,carrying).id;
 }
 prep.passengers.push({pawnId:p.id,carrierId:leastBusy567(personCarriers,carrying).id,phase:'approach'});
 if(g.phase==='leaving'&&lines.slice(0,g.cursor).some(l=>l.animalCarrierId!==undefined&&!l.deliveredToAnimal))g.phase='loading';
 p.path=[];
 return true;
}
