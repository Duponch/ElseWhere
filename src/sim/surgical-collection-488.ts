/** Core DoBill's two noninstant collection boundaries. This module is deliberately
 * independent of the human/veterinary task adapters. Future deposit cells do not
 * exist here: the task's ordinary ingredients ledger contains PLACED portions only.
 *
 * `count` is job.count, not the held stack's quantity. At toil 4 the actor can
 * already hold a stack while B names another source. At toil 7 B is the actual
 * carried identity, including a split/merge performed by StartCarryThing.
 */
import {carryStackLimit379} from './carry-quantity-379.ts';
import {copyPileCondition,mergePileContamination,mergePileEgg256} from './pile-condition.ts';
import {mergeRot,rotAge} from './food-preservation.ts';
import {mergeThingDamage,pileMaxHp} from './thing-damage-rules.ts';
import {pileById,appendPileEntries,splicePileEntries} from './pile-identity-directory.ts';
import {assignPileOwner,indexedCarriedPiles} from './pile-index.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {refreshStock,reservedSource} from './materials.ts';
import {isMedicine} from './medicine-rules.ts';
import {isProstheticItem273} from './prosthetic-content-273.ts';
import {materialAllowedForPlayer256} from './material-permission-256.ts';
import {allowedAreaAllows} from './allowed-area-state.ts';
import {groundPilesAt} from './ground-placement.ts';
import {groundMaxStacks} from './shelf-storage.ts';
import {caveRadialPattern256} from './local-cave-radial-256.ts';
import {surgicalDoseTouch476} from './surgery-touch-476.ts';
import type {SurgicalIngredient} from './surgery-state.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';

export const SURGICAL_COLLECTION_SCHEMA488=488;
export interface SurgicalCollectionEntry488 {pileId:number;quantity:number}
export interface SurgicalCollection488 {
 toil:4|7;
 /** Imported resolved pather mode: absent retains Core's saved OnCell.
  * Every newly selected source uses ClosestTouch -> Touch. */
 touch?:true;
 targetPileId:number;
 count:number;
 queue:SurgicalCollectionEntry488[];
 heldPileId:number|null;
 /** Actual whole ordinary reservations, including a carried original when it
  * survived. A queue is NOT proof that its source remains reserved. */
 reservedPileIds:number[];
}
export type SurgicalCollectionResult488=
 |{status:'pending'}
 |{status:'refused';reason:string}
 |{status:'picked';taken:number}
 |{status:'source';pileId:number}
 |{status:'patient'}
 |{status:'complete'};
type Decision488=boolean|undefined;
const refuse=(reason:string):SurgicalCollectionResult488=>({status:'refused',reason});
const integer=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const keys=(v:Record<string,unknown>,required:readonly string[])=>Reflect.ownKeys(v).length===required.length&&required.every(k=>{
 const field=Object.getOwnPropertyDescriptor(v,k);return !!field?.enumerable&&Object.hasOwn(field,'value');
});
const array=(v:unknown):v is unknown[]=>Array.isArray(v)&&Object.keys(v).length===v.length;
const same=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;
const supported=(p:MaterialPile):boolean=>p.kind==='medicine'&&isMedicine(p.item)||p.item==='wood'&&p.kind==='wood'||isProstheticItem273(p.item);
const cargo=(w:World,p:Pawn):readonly MaterialPile[]=>indexedCarriedPiles(w,p.id)??w.piles.filter(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id);
const charged=(w:World,p:Pawn)=>p.moveCooldown>0||(p.motion?.end??0)>w.tick;

export function validSurgicalCollectionShape488(value:unknown,version:number,nextId:number):value is SurgicalCollection488 {
 if(version<SURGICAL_COLLECTION_SCHEMA488||!object(value)||!keys(value,['toil','targetPileId','count','queue','heldPileId','reservedPileIds',...Object.hasOwn(value,'touch')?['touch']:[]])
  ||Object.hasOwn(value,'touch')&&value.touch!==true||value.toil===7&&Object.hasOwn(value,'touch')
  ||value.toil!==4&&value.toil!==7||!integer(value.targetPileId,1,nextId-1)||!integer(value.count,1,500)
  ||value.heldPileId!==null&&!integer(value.heldPileId,1,nextId-1)||!array(value.queue)||value.queue.length>8
  ||!value.queue.every(row=>object(row)&&keys(row,['pileId','quantity'])&&integer(row.pileId,1,nextId-1)&&integer(row.quantity,1,500))
  ||!array(value.reservedPileIds)||value.reservedPileIds.length>16||!value.reservedPileIds.every(id=>integer(id,1,nextId-1))
  ||new Set(value.reservedPileIds).size!==value.reservedPileIds.length)return false;
 return value.toil===4?value.targetPileId!==value.heldPileId:value.heldPileId===value.targetPileId;
}

/** Use this in all three existing source-reservation readers. It does not
 * manufacture a claim from B/queue, and does not reserve a future deposit. */
export function surgicalCollectionSourceQuantity488(w:World,state:SurgicalCollection488,pileId:number):number {
 if(!state.reservedPileIds.includes(pileId))return 0;
 const pile=pileById(w,pileId);return pile?.owner.type==='ground'?pile.quantity:0;
}
/** Expiry/identity invalidation can use these original references without
 * visiting any roster or choosing a replacement source. */
export function surgicalCollectionPileIds488(state:SurgicalCollection488):number[] {
 return [...new Set([state.targetPileId,...state.queue.map(row=>row.pileId),...state.reservedPileIds,...state.heldPileId===null?[]:[state.heldPileId]])];
}

/** Patient eligibility, total recipe quantities, placed physical reservations
 * and bedside ownership are adapter checks. This checks only this collector's
 * original physical sources, held stack and whole ordinary reservations.
 * Existing cargo stays valid after a capacity loss; pickup clamps then. */
export function surgicalCollectionReason488(w:World,p:Pawn,state:SurgicalCollection488,canUse:(pile:MaterialPile)=>boolean):string|undefined {
 if(!validSurgicalCollectionShape488(state,w.schemaVersion,w.nextId))return 'Invalid or future surgical collection.';
 const held=cargo(w,p),carry=state.heldPileId===null?undefined:pileById(w,state.heldPileId);
 if(state.heldPileId!==null&&!carry||w.packed.some(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id)||held.length!==Number(!!carry)
  ||carry&&(held[0]!==carry||carry.owner.type!=='pawn'||carry.owner.pawnId!==p.id||!supported(carry)||!canUse(carry)))return 'Surgical collection lacks its sole original held stack.';
 const targets=[...state.queue,...state.toil===4?[{pileId:state.targetPileId,quantity:state.count}]:[]];
 for(const row of targets){
  const source=pileById(w,row.pileId);
  if(!source||source.owner.type!=='ground'||!supported(source)||!canUse(source)||source.quantity<row.quantity)return 'An original queued surgical source is absent or short.';
 }
 if(state.toil===4&&carry){const source=pileById(w,state.targetPileId)!;if(!surgicalCollectionCanStack488(carry,source))return 'The next surgical source cannot stack with the actual cargo.';}
 const known=new Set([state.targetPileId,...state.queue.map(row=>row.pileId),...state.heldPileId===null?[]:[state.heldPileId]]);
 for(const id of state.reservedPileIds){
  const source=pileById(w,id);
  if(!known.has(id)||!source||source.owner.type==='ground'&&reservedSource(w,id,p.id)!==0
   ||source.owner.type!=='ground'&&!(source.owner.type==='pawn'&&source.owner.pawnId===p.id&&source.id===state.heldPileId))return 'A surgical source reservation lacks its original exclusive target.';
 }
 return undefined;
}

/** The admitted medical items have no stuff, relic, quality or egg stack
 * distinction. Forbidden flags do not prohibit a Core merge and are not ORed.
 * Rich/opaque items are deliberately outside this collector's contract. */
export function surgicalCollectionCanStack488(a:MaterialPile,b:MaterialPile):boolean {
 return a!==b&&supported(a)&&supported(b)&&a.kind===b.kind&&a.item===b.item&&!a.egg&&!b.egg&&!a.book&&!b.book&&!a.weapon&&!b.weapon&&!a.apparel&&!b.apparel;
}
function merge(w:World,target:MaterialPile,source:MaterialPile,quantity:number):void {
 mergePileEgg256(target,quantity,source.egg);mergePileContamination(target,quantity,source.foodPoison,source.insectIngredient456);
 mergeThingDamage(target,quantity,source.damage,pileMaxHp(target,w.schemaVersion));mergeRot(target,quantity,rotAge(source,w.tick),w.tick);
 markPileContentWrite379(target).quantity+=quantity;markPileContentWrite379(source).quantity-=quantity;
}
const forgetClaim=(state:SurgicalCollection488,id:number)=>{state.reservedPileIds=state.reservedPileIds.filter(value=>value!==id);};

/** Core StartCarryThing at the already reached Touch boundary (toil 5).
 * This never moves the actor, selects the next source, resolves a bedside,
 * deposits a portion or consumes medication. */
export function takeSurgicalCollectionSource488(w:World,p:Pawn,state:SurgicalCollection488,canUse:(pile:MaterialPile)=>boolean):SurgicalCollectionResult488 {
 const reason=surgicalCollectionReason488(w,p,state,canUse);if(reason)return refuse(reason);
 if(state.toil!==4)return refuse('Surgical pickup requires Core toil 4.');
 const source=pileById(w,state.targetPileId)!;
 if(source.owner.type!=='ground'||!materialAllowedForPlayer256(source)||!allowedAreaAllows(w,p,source.owner))return refuse('The surgical source is no longer usable.');
 if(charged(w,p)||!(state.touch?surgicalDoseTouch476(w,p,source.owner):same(p,source.owner)))return {status:'pending'};
 // FailOnSomeonePhysicallyInteracting is an adapter precondition: ordinary
 // reservations on a now-unreserved B do not by themselves fail this toil.
 const held=state.heldPileId===null?undefined:pileById(w,state.heldPileId)!;
 const capacity=carryStackLimit379(w,p,source.item)-(held?.quantity??0),taken=Math.min(state.count,capacity,source.quantity);
 if(taken<=0)return refuse('The actor has no remaining Core carry volume.');
 const split=taken<source.quantity;
 if(split&&(!Number.isSafeInteger(w.nextId+1)||!held&&w.piles.length>=32768))return refuse('The physical split identity budget is exhausted.');
 const sourceId=source.id,originalQuantity=source.quantity;
 let carry:MaterialPile;
 if(held){
  // SplitOff consumes a new ID even when ThingOwner immediately absorbs and
  // destroys that split. No phantom stack is appended to World.piles.
  if(split)w.nextId++;
  merge(w,held,source,taken);carry=held;
  if(!source.quantity){splicePileEntries(w.piles,w.piles.indexOf(source),1);forgetClaim(state,sourceId);}
 }else if(!split){assignPileOwner(source,{type:'pawn',pawnId:p.id});carry=source;}
 else {
  carry={...copyPileCondition(source),id:w.nextId++,kind:source.kind,item:source.item,quantity:taken,owner:{type:'pawn',pawnId:p.id}};
  markPileContentWrite379(source).quantity-=taken;appendPileEntries(w.piles,carry);
 }
 if(taken<originalQuantity){
  const remaining=state.count-taken;
  if(remaining>0)state.queue.unshift({pileId:sourceId,quantity:remaining});
  else forgetClaim(state,sourceId);
 }
 state.targetPileId=carry.id;state.heldPileId=carry.id;
 // `count` deliberately retains the original selected quantity.
 refreshStock(w);return {status:'picked',taken};
}

/** Core JumpToCollectNextIntoHandsForBill (toil 6). Ask reachability only for
 * the original queued candidates within 8 cells, in original queue order.
 * An unresolved search budget returns pending without skipping that row.
 * No source/reservation is added by this opportunistic selection. */
export function selectSurgicalCollectionOpportunity488(w:World,p:Pawn,state:SurgicalCollection488,canUse:(pile:MaterialPile)=>boolean,canReserveAndReach:(pile:MaterialPile)=>Decision488):SurgicalCollectionResult488 {
 const held=state.heldPileId===null?undefined:pileById(w,state.heldPileId);
 if(!held||held.owner.type!=='pawn'||held.owner.pawnId!==p.id)return refuse('Core collection needs its actual carried stack.');
 const available=carryStackLimit379(w,p,held.item)-held.quantity;
 if(available>0)for(let i=0;i<state.queue.length;i++){
  const row=state.queue[i]!,source=pileById(w,row.pileId);
  if(!source||source.owner.type!=='ground'||!canUse(source)||!materialAllowedForPlayer256(source)||!allowedAreaAllows(w,p,source.owner)
   ||!surgicalCollectionCanStack488(held,source)||(p.x-source.owner.x)**2+(p.z-source.owner.z)**2>64)continue;
  const usable=canReserveAndReach(source);if(usable===undefined)return {status:'pending'};if(!usable)continue;
  const amount=Math.min(row.quantity,available);if(amount<=0)continue;
  state.count=amount;state.targetPileId=source.id;state.toil=4;
  state.touch=true;
  row.quantity-=amount;if(row.quantity<=0)state.queue.splice(i,1);
  return {status:'source',pileId:source.id};
 }
 state.toil=7;delete state.touch;state.targetPileId=held.id;return {status:'patient'};
}

export interface SurgicalIngredientPlacementGeometry488 {
 /** Exact equivalent of GenSpawn.CanSpawnAt for this ordinary medical item.
  * Undefined is a model gap, not permission to choose a later candidate. */
 canSpawnAt:(pile:MaterialPile,cell:Cell)=>Decision488;
 /** Only the radial fallback excludes an impassable/no-surface edifice. The
  * first Pawn.IngredientStackCells cell is always considered independently. */
 radialCellAllowed:(cell:Cell)=>Decision488;
}
export type SurgicalIngredientPlace488={status:'cell';cell:Cell;fallback:boolean}|{status:'pending'}|{status:'refused';reason:string};

/** Core toil 8: Pawn.IngredientStackCells yields the CURRENT interaction cell
 * first, followed by the first 200 GenRadial cells. This is neither BFS nor a
 * path search. A forbidden target or another job's future deposit is not an
 * extra GenSpawn/stacking veto. Unknown geometry remains explicit. */
export function findSurgicalIngredientPlace488(w:World,pile:MaterialPile,interactionCell:Cell,geometry:SurgicalIngredientPlacementGeometry488):SurgicalIngredientPlace488 {
 let fallback:Cell|undefined;
 const pattern=caveRadialPattern256(1000).offsets;
 for(let i=-1;i<200;i++){
  const cell=i<0?{...interactionCell}:{x:interactionCell.x+pattern[i]![0],z:interactionCell.z-pattern[i]![1]};
  if(i>=0&&same(cell,interactionCell))continue;
  if(cell.x<0||cell.z<0||cell.x>=w.width||cell.z>=w.height)continue;
  if(i>=0){const allowed=geometry.radialCellAllowed(cell);if(allowed===undefined)return {status:'pending'};if(!allowed)continue;}
  const spawn=geometry.canSpawnAt(pile,cell);if(spawn===undefined)return {status:'pending'};if(!spawn)continue;
  fallback??={...cell};
  const incompatible=groundPilesAt(w,cell).some(item=>!surgicalCollectionCanStack488(item,pile)||item.quantity>=carryQuantityBoundForItem488(item));
  const packed=w.packed.some(item=>item.owner.type==='ground'&&same(item.owner,cell));
  if(!incompatible&&!packed)return {status:'cell',cell,fallback:false};
 }
 return fallback?{status:'cell',cell:fallback,fallback:true}:{status:'refused',reason:'No actual Core ingredient-place cell can spawn this item.'};
}
// Stack limits are independent of current manipulation and carrying capacity.
import {ITEM_DEFINITIONS} from './items.ts';
const carryQuantityBoundForItem488=(p:MaterialPile)=>ITEM_DEFINITIONS[p.item].stackLimit;

export interface SurgicalDirectDrop488 {
 status:'placed'|'partial'|'refused';reason?:string;
 transferred:number;remaining:number;targetB:number|null;
 /** GenPlace's placedAction receipts, in actual callback order. */
 portions:SurgicalCollectionEntry488[];
}
/** Core toil 9's Direct mutation on the already selected cell. It deliberately
 * does not call groundCapacity, whose work/storage reservations are unrelated
 * to GenPlace. Full merge destroys B; partial transfer retains B in the hands.
 * The caller owns retrying toil 8 and applying toil 10's physical reservation.
 */
export function directDropSurgicalCollection488(w:World,p:Pawn,state:SurgicalCollection488,cell:Cell):SurgicalDirectDrop488 {
 const held=state.heldPileId===null?undefined:pileById(w,state.heldPileId);
 const fail=(reason:string):SurgicalDirectDrop488=>({status:'refused',reason,transferred:0,remaining:held?.quantity??0,targetB:held?.id??null,portions:[]});
 if(state.toil!==7||!held||held.owner.type!=='pawn'||held.owner.pawnId!==p.id||!supported(held)||state.targetPileId!==held.id)return fail('Direct placement lacks its original B/carry owner.');
 if(charged(w,p))return fail('Direct placement cannot precede the paid patient edge.');
 if(!integer(cell.x,0,w.width-1)||!integer(cell.z,0,w.height-1))return fail('Direct placement needs an in-bounds Core-selected cell.');
 const items=groundPilesAt(w,cell),packed=w.packed.filter(item=>item.owner.type==='ground'&&same(item.owner,cell)).length;
 // Native List.Sort's equal-key instability is not interchangeable with an ID
 // sort. The bounded medical path refuses an ambiguous equal-count merge.
 const compatible=items.filter(item=>surgicalCollectionCanStack488(item,held)&&item.quantity<carryQuantityBoundForItem488(item));
 if(compatible.some((item,i)=>compatible.slice(i+1).some(other=>other.quantity===item.quantity)))return fail('Equal-count receiving stacks need native cell ordering before Direct placement.');
 const before=held.quantity,portions:SurgicalCollectionEntry488[]=[];
 for(const target of compatible.sort((a,b)=>b.quantity-a.quantity)){
  const quantity=Math.min(held.quantity,carryQuantityBoundForItem488(target)-target.quantity);if(!quantity)continue;
  merge(w,target,held,quantity);portions.push({pileId:target.id,quantity});
  if(!held.quantity)break;
 }
 if(!held.quantity){
  splicePileEntries(w.piles,w.piles.indexOf(held),1);forgetClaim(state,held.id);state.heldPileId=null;
 }else if(groundMaxStacks(w,cell)-items.length-packed>0){
  const quantity=held.quantity;assignPileOwner(held,{type:'ground',...cell});portions.push({pileId:held.id,quantity});state.heldPileId=null;forgetClaim(state,held.id);
 }
 refreshStock(w);
 const remaining=state.heldPileId===null?0:held.quantity,targetB=w.piles.includes(held)?held.id:null;
 return {status:remaining?'partial':'placed',transferred:before-remaining,remaining,targetB,portions};
}

/** UpdateJobWithPlacedThings coalesces repeated receiving IDs in first-seen
 * order. A surviving B gets the whole physical hold only after full placement;
 * a destroyed/absorbed B creates no physical claim on the receiving stack. */
export function recordSurgicalPlacedPortions488(w:World,placed:SurgicalIngredient[],drop:SurgicalDirectDrop488,cell:Cell):string|undefined {
 if(drop.status==='refused')return drop.reason;
 for(const portion of drop.portions){
  const pile=pileById(w,portion.pileId);if(!pile||pile.owner.type!=='ground'||!same(pile.owner,cell)||!supported(pile))return 'A Direct receipt lacks its actual receiving ground stack.';
  const existing=placed.find(row=>row.pileId===pile.id);
  if(existing)existing.quantity+=portion.quantity;
  else placed.push({pileId:pile.id,item:pile.item as SurgicalIngredient['item'],quantity:portion.quantity,stage:'placed',cell:{...cell},claim485:'none',corePlaced488:true} as SurgicalIngredient);
 }
 if(drop.status==='placed'&&drop.targetB!==null){const current=placed.find(row=>row.pileId===drop.targetB);if(!current)return 'The surviving placed B has no original quantity receipt.';current.claim485='whole';}
 return undefined;
}

/** Core toil 11 -> toil 2. B/count remain the last delivery until the next
 * actual queue extraction, which rejects a now-short source without repair. */
export function nextSurgicalCollectionSource488(w:World,state:SurgicalCollection488):SurgicalCollectionResult488 {
 if(state.heldPileId!==null)return refuse('A partial Direct drop must finish before queue extraction.');
 const next=state.queue[0];if(!next)return {status:'complete'};
 const source=pileById(w,next.pileId);
 if(!source||source.owner.type!=='ground'||source.quantity<next.quantity)return refuse('Core queue extraction found its original source short or absent.');
 state.queue.shift();state.targetPileId=next.pileId;state.count=next.quantity;state.toil=4;state.touch=true;
 return {status:'source',pileId:next.pileId};
}

/** The adapters retain the human/veterinary patient, clinical request and
 * ordinary task owner. These callbacks are the only access to their located
 * task fields; this collector never writes a guessed bed or bedside itself. */
export interface SurgicalCollectionDriver488 {
 state:SurgicalCollection488;
 placed:SurgicalIngredient[];
 canUse:(pile:MaterialPile)=>boolean;
 /** A reliable synchronous query at real pickup contact. The native medical
  * prescription is tiny; one lazy reachableCells read can serve its queue.
  * Unlike ordinary movement, this instantaneous post-pickup step cannot yield
  * an unresolved path-search budget or a saved toil-6 surrogate. */
 canReserveAndReach:(pile:MaterialPile)=>boolean;
 /** Core GotoThing(B)'s FailOnSomeonePhysicallyInteracting. Ordinary source
  * claims and the actor's own physical holds do not replace this check. */
 sourcePhysicalAvailable:(pile:MaterialPile)=>Decision488;
 /** Issue/reuse the route to the original source. Undefined means a pending
  * path budget; false is a proved failure. Touch=false means saved OnCell. */
 approachSource:(pile:MaterialPile,touch:boolean)=>Decision488;
 /** Drop the prior path/destination after the actual source queue changes.
  * The prior bedside is no longer the next GotoThing(A) destination. */
 enterSource:()=>void;
 /** Resolve the patient's CURRENT InteractionCell when starting toil 7.
  * Undefined is a proved failure here, never a request to choose a fallback. */
 enterPatient:()=>Cell|undefined;
 /** The already captured destination at imported/running toil 7. */
 patientSpot:()=>Cell|undefined;
 moveToPatient:(cell:Cell)=>void;
 /** SetTargetToIngredientPlaceCell reads the patient's InteractionCell again
  * at arrival; a prior saved C is never supplied as a future deposit. */
 currentInteractionCell:()=>Cell|undefined;
 placementGeometry:SurgicalIngredientPlacementGeometry488;
}

/** Advance one real collection until movement/search is pending or the entire
 * ordered prescription is physically staged. Instantaneous toils are not
 * stretched over new local ticks. All mutations retain real pile owners and
 * receipts; a failure after a partial Direct transfer returns those transfers,
 * with the remaining cargo still owned by the doctor for ordinary release.
 *
 * This bounded tranche serves prescriptions of at most 8 selected stacks.
 * Its adapters must prove recipe quantities before admission. It never uses
 * a later place candidate to hide unknown geometry, and never invents stock.
 */
export function processSurgicalCollection488(w:World,p:Pawn,adapter:SurgicalCollectionDriver488):SurgicalCollectionResult488 {
 const {state,placed}=adapter;
 const reason=surgicalCollectionReason488(w,p,state,adapter.canUse);if(reason)return refuse(reason);
 for(let instant=0;instant<64;instant++){
  if(state.toil===4){
   const source=pileById(w,state.targetPileId);
   if(!source||source.owner.type!=='ground')return refuse('The selected surgical source disappeared before its real pickup.');
   const physical=adapter.sourcePhysicalAvailable(source);if(physical===undefined)return {status:'pending'};if(!physical)return refuse('Another actor physically interacts with the surgical source.');
   if(charged(w,p))return {status:'pending'};
   const arrived=state.touch?surgicalDoseTouch476(w,p,source.owner):same(p,source.owner);
   if(!arrived){const movement=adapter.approachSource(source,!!state.touch);return movement===false?refuse('The original surgical source cannot be reached.'):{status:'pending'};}
   const take=takeSurgicalCollectionSource488(w,p,state,adapter.canUse);if(take.status!=='picked')return take;
   // StartCarryThing changed B to the held identity before this instant jump.
   const next=selectSurgicalCollectionOpportunity488(w,p,state,adapter.canUse,adapter.canReserveAndReach);
   if(next.status==='pending'){
    // Only an untyped/custom adapter can violate the synchronous callback
    // contract. The caller must release the real cargo on any refusal.
    return refuse('The surgical adapter did not resolve its instantaneous opportunistic search.');
   }
   if(next.status==='refused')return next;
   if(next.status==='source'){adapter.enterSource();continue;}
   if(next.status!=='patient')return refuse('Unexpected surgical collection transition after pickup.');
   const spot=adapter.enterPatient();if(!spot)return refuse('The patient has no current Core interaction cell.');
  }
  const spot=adapter.patientSpot();if(!spot)return refuse('The patient-bound collection lacks its captured destination.');
  if(charged(w,p))return {status:'pending'};
  if(!same(p,spot)){adapter.moveToPatient(spot);return {status:'pending'};}
  const interaction=adapter.currentInteractionCell();if(!interaction)return refuse('The arrived patient has no current Core ingredient-place origin.');
  const held=state.heldPileId===null?undefined:pileById(w,state.heldPileId);if(!held)return refuse('The arrived surgical cargo has no original owner.');
  const place=findSurgicalIngredientPlace488(w,held,interaction,adapter.placementGeometry);
  if(place.status!=='cell')return place;
  const drop=directDropSurgicalCollection488(w,p,state,place.cell);
  if(drop.status==='refused')return refuse(drop.reason??'Core Direct placement refused its original cargo.');
  const recording=recordSurgicalPlacedPortions488(w,placed,drop,place.cell);if(recording)return refuse(recording);
  if(drop.status==='partial'){
   if(!drop.transferred)return refuse('Core fallback Direct placement made no progress; no arbitrary deposit fallback is represented.');
   continue;
  }
  const next=nextSurgicalCollectionSource488(w,state);
  if(next.status==='complete'||next.status==='refused')return next;
  if(next.status!=='source')return refuse('Unexpected surgical collection transition after placement.');
  adapter.enterSource();
 }
 return refuse('The bounded surgical collection exceeded its instantaneous transition budget.');
}
