import {pileById} from './pile-identity-directory.ts';
import {isMedicine,type MedicineItem} from './medicine-rules.ts';
import {reservedSource} from './materials.ts';
import type {SurgicalIngredient} from './surgery-state.ts';
import type {Cell,Pawn,World} from './types.ts';

export const MIXED_SURGERY_SCHEMA493=493;
/** A physical hold can outlive the one recipe dose removed from its pile.
 * It belongs to this doctor until the DoBill driver ends, independently of
 * the portions which still take part in the recipe. */
export interface SurgicalHold493 {pileId:number;item:MedicineItem;cell:Cell}
export interface MixedSurgeryLedger493 {holds:SurgicalHold493[]}
export interface MixedSurgeryOwner493 {ledger493?:MixedSurgeryLedger493;ingredients?:SurgicalIngredient[];consumedMedicine?:MedicineItem;phase:string}
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const exact=(v:Record<string,unknown>,keys:readonly string[])=>Reflect.ownKeys(v).length===keys.length&&keys.every(key=>{
 const field=Object.getOwnPropertyDescriptor(v,key);return !!field?.enumerable&&Object.hasOwn(field,'value');
});
const integer=(n:unknown,min:number,max:number):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<=max;
export function validMixedSurgeryLedgerShape493(value:unknown,version:number,w:Pick<World,'width'|'height'|'nextId'>):value is MixedSurgeryLedger493 {
 if(version<MIXED_SURGERY_SCHEMA493||!plain(value)||!exact(value,['holds'])||!Array.isArray(value.holds)
  ||Object.getPrototypeOf(value.holds)!==Array.prototype||Reflect.ownKeys(value.holds).length!==value.holds.length+1||value.holds.length>1)return false;
 for(let index=0;index<value.holds.length;index++){
  const field=Object.getOwnPropertyDescriptor(value.holds,String(index));if(!field?.enumerable||!Object.hasOwn(field,'value'))return false;
  const hold:unknown=field.value;
  if(!plain(hold)||!exact(hold,['pileId','item','cell'])||!integer(hold.pileId,1,w.nextId-1)||!isMedicine(hold.item as never)
   ||!plain(hold.cell)||!exact(hold.cell,['x','z'])||!integer(hold.cell.x,0,w.width-1)||!integer(hold.cell.z,0,w.height-1))return false;
 }
 return true;
}
export function validMixedSurgeryLedger493(w:World,doctor:Pawn,task:MixedSurgeryOwner493):boolean {
 const ledger=task.ledger493;if(!ledger)return true;
 if(!validMixedSurgeryLedgerShape493(ledger,w.schemaVersion,w))return false;
 if(ledger.holds.length&&(!task.consumedMedicine||task.phase!=='work'))return false;
 for(const hold of ledger.holds){
  const pile=pileById(w,hold.pileId);
  if(!pile||pile.kind!=='medicine'||pile.item!==hold.item||pile.item!==task.consumedMedicine||pile.quantity<1
   ||pile.owner.type!=='ground'||pile.owner.x!==hold.cell.x||pile.owner.z!==hold.cell.z
   ||task.ingredients?.some(row=>row.pileId===pile.id)||reservedSource(w,pile.id,doctor.id)!==0)return false;
 }
 return true;
}
/** SplitOff creates and destroys a new Thing identity when the consumed
 * portion is smaller than the live stack. Preflight precedes anesthesia. */
export function mixedSurgerySplitBudget493(w:World,task:MixedSurgeryOwner493,firstDose:boolean,additionalIds=0):boolean {
 if(!task.ledger493)return true;
 const portions=firstDose?task.ingredients?.filter(row=>isMedicine(row.item)).slice(0,1):task.ingredients;
 const ids=portions?.reduce((count,row)=>count+Number((pileById(w,row.pileId)?.quantity??0)>(firstDose?1:row.quantity)),0)??0;
 return Number.isSafeInteger(w.nextId+ids+additionalIds);
}
