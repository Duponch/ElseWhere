import {HUMAN_BODY} from './body-definition.ts';
import {neutralLossPlan} from './destruction-losses.ts';
import {addFilth} from './filth.ts';
import {partMissing,remainingPartHealth} from './injury-state.ts';
import type {ItemId} from './items.ts';
import {refreshStock} from './materials.ts';
import {filterPileEntries} from './pile-identity-directory.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

const wornBy=(pile:MaterialPile,id:number)=>
  (pile.owner.type==='equipment'||pile.owner.type==='apparel')&&pile.owner.pawnId===id;

/** Core Notify_PawnDied adds ChemicalBurn hediffs to intact parts. The
 * resolved death and its original cause already belong to this body. */
export function burnAcidifierBody418(pawn:Pawn,draw:()=>number):void {
  const record=pawn.health!;
  const parts=HUMAN_BODY.filter(part=>part.coverage>0&&!part.conceptual&&
    !partMissing(record,part.id)&&remainingPartHealth(record,part.id)>1);
  const count=Math.min(3+Math.floor(draw()*4),parts.length);
  for(let i=0;i<count&&Number.isSafeInteger(record.nextInjuryId+1);i++){
    const [part]=parts.splice(Math.floor(draw()*parts.length),1);
    record.injuries.push({id:record.nextInjuryId++,part:part!.id,kind:'burn',severity:1,bornAt:record.tick});
  }
}

export const activatesDeathAcidifier418=(pawn:Pawn,version:number)=>
  version>=418&&pawn.health?.artificialParts?.some(part=>part.kind==='death-acidifier')===true;

export function retireAcidifierOffMap418(pawn:Pawn,piles:MaterialPile[],version:number,draw:()=>number):MaterialPile[]{
  if(!activatesDeathAcidifier418(pawn,version))return piles;
  burnAcidifierBody418(pawn,draw);
  delete pawn.equipmentDropPending;
  return filterPileEntries(piles,pile=>!wornBy(pile,pawn.id));
}

/** Notify_PawnKilled dissolves apparel and equipped weapons only. The actual
 * physical owner's piles and loss ledger change together at the death event. */
export function dissolveDeathAcidifierGear418(w:World,pawn:Pawn):void {
  const gear=w.piles.filter(pile=>wornBy(pile,pawn.id));
  if(gear.length){
    const items:Partial<Record<ItemId,number>>={};
    for(const pile of gear)items[pile.item]=(items[pile.item]??0)+pile.quantity;
    const losses=neutralLossPlan(w,{items});
    if(!losses)throw new RangeError('Destruction ledger cannot record acidifier loss');
    w.piles=filterPileEntries(w.piles,pile=>!wornBy(pile,pawn.id));
    w.destroyed=losses;
    delete pawn.equipmentDropPending;
    refreshStock(w);
  }
  addFilth(w,pawn,'slime');
}
