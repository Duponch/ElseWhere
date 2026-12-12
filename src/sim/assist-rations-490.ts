import {freshRot} from './food-preservation.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import type {GearKind575} from './trader-kinds-575.ts';
import type {MaterialPile} from './types.ts';

/** PawnInventoryGenerator.GiveRandomFood for the twelve supported allied
 * combat kinds. Exact branch/rounding/draw counts; the caller owns its stream.
 * This does not claim full PawnGenerator gear/global-RNG parity. */
export function drawAssistRation490(kind:GearKind575,draw:()=>number):{item:'pemmican'|'simple-meal'|'fine-meal'|'survival-meal';quantity:number}|undefined {
 // Tribal_Penitent and SpaceRefugeeBase have no invNutrition.
 if(kind==='tribal-penitent'||kind==='space-refugee')return;
 const next=()=>{const v=Math.fround(draw());if(!Number.isFinite(v)||v<0||v>1)throw Error('Invalid ration draw');return v;};
 let item:'pemmican'|'simple-meal'|'fine-meal'|'survival-meal';
 // Schema 580: Slave has invFoodDef Pemmican and invNutrition 1 (20 pemmicans).
 if(kind==='slave'||kind.startsWith('tribal-'))item='pemmican';
 else {const v=next();item=v<.5?'simple-meal':v<.75?'fine-meal':'survival-meal';}
 const amount=Math.fround(Math.fround(kind==='slave'?1:2.55)/Math.fround(ITEM_DEFINITIONS[item].nutrition/100));
 // RoundRandom always consumes one Value, even if amount is integral.
 const quantity=Math.trunc(amount)+(next()<amount%1?1:0);
 return {item,quantity};
}
export function makeAssistRation490(kind:GearKind575,pawnId:number,id:number,tick:number,draw:()=>number):MaterialPile|undefined {
 const ration=drawAssistRation490(kind,draw);if(!ration)return;
 return {id,kind:'food',item:ration.item,quantity:ration.quantity,owner:{type:'inventory',pawnId},...freshRot(ration.item,tick)};
}
