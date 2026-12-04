import {pileById} from './pile-identity-directory.ts';
import {MEDICINES,isMedicine,medicineAllowed} from './medicine-rules.ts';
import {materialAllowedForPlayer256} from './material-permission-256.ts';
import {reservedSource} from './materials.ts';
import {isProstheticItem273,type ProstheticItem273} from './prosthetic-content-273.ts';
import {surgicalCollectionReason488,processSurgicalCollection488,type SurgicalCollection488} from './surgical-collection-488.ts';
import {approachSurgicalDoseTouch476,surgicalDoseTouchRoute476} from './surgery-touch-476.ts';
import {blockedCells,reachableCells,type Reachability} from './pathfinding.ts';
import {captureStandability} from './furniture-travel.ts';
import type {NeedContext} from './needs.ts';
import type {SurgicalIngredient} from './surgery-state.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const integer=(value:unknown,min:number,max:number):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=min&&value<=max;
const exact=(value:Record<string,unknown>,keys:readonly string[])=>Reflect.ownKeys(value).length===keys.length&&keys.every(key=>{
 const descriptor=Object.getOwnPropertyDescriptor(value,key);
 return !!descriptor?.enumerable&&Object.hasOwn(descriptor,'value');
});

export function validMedicalDeposits488(value:unknown,w:Pick<World,'width'|'height'|'nextId'>,component?:ProstheticItem273):value is SurgicalIngredient[] {
 if(!Array.isArray(value)||Object.keys(value).length!==value.length||value.length>4)return false;
 const ids=new Set<number>();
 for(const row of value){
  if(!object(row)||!exact(row,['pileId','item','quantity','stage','cell','corePlaced488','claim485'])
   ||row.corePlaced488!==true||row.stage!=='placed'||row.claim485!=='whole'&&row.claim485!=='none'
   ||!integer(row.pileId,1,w.nextId-1)||ids.has(row.pileId)||!integer(row.quantity,1,4)||!isMedicine(row.item as never)&&!(component&&row.item===component)
   ||!object(row.cell)||!exact(row.cell,['x','z'])||!integer(row.cell.x,0,w.width-1)||!integer(row.cell.z,0,w.height-1))return false;
  ids.add(row.pileId);
 }
 return true;
}

/** A mixed prescription still belongs to the human clinical driver. The
 * collector admits only its exact implant and the patient's allowed medicine. */
export function collectionImplant494(patient:Pawn,component:ProstheticItem273):(pile:MaterialPile)=>boolean {
 const medicine=collectionMedicine488(patient,false);
 return pile=>pile.kind==='prosthesis'&&pile.item===component||medicine(pile);
}

export function collectionMedicine488(patient:Pawn|WildAnimal,excision:boolean): (pile:MaterialPile)=>boolean {
 return pile=>{
  if(pile.kind!=='medicine'||!isMedicine(pile.item)||excision&&pile.item==='herbal-medicine')return false;
  if(!('species' in patient))return medicineAllowed(patient,pile.item);
  const care=patient.domestic?.care;
  return care==='best'||care==='industrial'&&MEDICINES[pile.item].potency<=1||care==='herbal'&&pile.item==='herbal-medicine';
 };
}

export function medicalCollectionReason488(w:World,doctor:Pawn,state:SurgicalCollection488,ingredients:SurgicalIngredient[],doses:number,
 canUse:(pile:MaterialPile)=>boolean,instantAnesthetic=false,component?:ProstheticItem273):string|undefined {
 if(component&&(w.schemaVersion<494||!isProstheticItem273(component)||doses!==3))return 'Invalid or future mixed surgical collection.';
 const collector=surgicalCollectionReason488(w,doctor,state,canUse);
 if(collector)return collector;
 if(!validMedicalDeposits488(ingredients,w,component))return 'Invalid Core surgical deposit ledger.';
 const first=ingredients[0];
 if(!component&&!instantAnesthetic&&first?.quantity===1&&first.claim485==='whole'&&(pileById(w,first.pileId)?.quantity??0)>1)
  return 'The first surgical dose would leave a physical reservation on its residual stack.';
 const held=state.heldPileId===null?undefined:pileById(w,state.heldPileId);
 let total=(held?.quantity??0)+(state.toil===4?state.count:0);
 const quantities=new Map<number,number>();
 const retain=(pileId:number,quantity:number)=>quantities.set(pileId,(quantities.get(pileId)??0)+quantity);
 if(state.toil===4)retain(state.targetPileId,state.count);
 for(const entry of state.queue){total+=entry.quantity;retain(entry.pileId,entry.quantity);}
 for(const [id,quantity] of quantities){
  const pile=pileById(w,id)!;
  if(pile.quantity<quantity)return 'The original medical sources no longer cover the ordered portions.';
 }
 for(const entry of ingredients){
  const pile=pileById(w,entry.pileId);
  if(!pile||!canUse(pile)||!materialAllowedForPlayer256(pile)||pile.item!==entry.item||pile.owner.type!=='ground'
   ||pile.owner.x!==entry.cell.x||pile.owner.z!==entry.cell.z||pile.quantity<entry.quantity||quantities.has(pile.id)
   ||reservedSource(w,pile.id)+(entry.claim485==='none'?entry.quantity:0)>pile.quantity)
   return 'A Core surgical portion lacks its original quantity or ground owner.';
  total+=entry.quantity;
 }
 if(total!==doses)return 'The medical collection does not account for the full prescription.';
 if(component){
  let parts=0,medicine:string|undefined,medicines=0;
  const portions=[...ingredients,...state.queue,...state.toil===4?[{pileId:state.targetPileId,quantity:state.count}]:[],...held?[{pileId:held.id,quantity:held.quantity}]:[]];
  for(const entry of portions){
   const pile=pileById(w,entry.pileId);
   if(pile?.item===component)parts+=entry.quantity;
   else if(pile&&isMedicine(pile.item)&&(!medicine||medicine===pile.item)){medicine=pile.item;medicines+=entry.quantity;}
   else return 'The mixed prescription contains an unexpected ingredient or medicine.';
  }
  if(parts!==1||medicines!==2)return 'The mixed prescription requires one implant and two medicine doses.';
 }
 return undefined;
}

interface CollectionAccess488 {
 enterSource:()=>void;
 enterPatient:()=>Cell|undefined;
 patientSpot:()=>Cell|undefined;
 currentInteractionCell:()=>Cell|undefined;
}

/** Reuse the same contact search for both kinds of patient. A synchronous
 * decision is confined to the actual pickup with nearby compatible sources;
 * it may not leave a half-mutated Core instant toil in the saved state. */
export function processMedicalCollection488(w:World,doctor:Pawn,state:SurgicalCollection488,placed:SurgicalIngredient[],
 canUse:(pile:MaterialPile)=>boolean,context:NeedContext,access:CollectionAccess488) {
 let reach:Reachability|undefined,standable:((cell:Cell)=>boolean)|undefined;
 doctor.state='moving';
 return processSurgicalCollection488(w,doctor,{
  state,placed,canUse,...access,
  sourcePhysicalAvailable:source=>reservedSource(w,source.id,doctor.id)===0,
  canReserveAndReach:source=>{
   if(source.owner.type!=='ground'||reservedSource(w,source.id,doctor.id)!==0)return false;
   reach??=reachableCells(w,doctor,blockedCells(w),new Set());
   return !!surgicalDoseTouchRoute476(w,doctor,doctor,source.owner,reach);
  },
  approachSource:(source,touch)=>{
   if(source.owner.type!=='ground')return false;
   if(touch)return approachSurgicalDoseTouch476(w,doctor,source.owner,context);
   context.move(source.owner,true);return true;
  },
  moveToPatient:cell=>{context.move(cell,true);return true;},
  placementGeometry:{
   canSpawnAt:(_pile,cell)=>(standable??=captureStandability(w))(cell),
   radialCellAllowed:()=>true, // CanSpawnAt already excludes impassable cells.
  },
 });
}
