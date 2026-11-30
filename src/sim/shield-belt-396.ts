import {effectiveCore297} from './core-phase-297.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {indexedWornShield396} from './pile-index.ts';
import {projectedShield396,SHIELD_BELT_396} from './shield-belt-content-396.ts';
import {reportShieldImpact397} from './shield-impact-397.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';

export function wornShield396(world:World,pawn:Pawn):MaterialPile|undefined {
  if(world.schemaVersion<396)return;
  return indexedWornShield396(world,pawn.id);
}

export function startWearingShield396(world:World,pile:MaterialPile):void {
  if(pile.item!=='shield-belt'||!pile.apparel?.shield396)return;
  const {resetTicks}=pile.apparel.shield396;
  markPileContentWrite379(pile.apparel).shield396={energy:0,resetTicks,atCore:effectiveCore297(world)};
  if(pile.owner.type==='apparel'){
    const {pawnId}=pile.owner,wearer=world.pawns.find(p=>p.id===pawnId);
    if(wearer)delete wearer.shooting;
  }
}

export function stopWearingShield396(world:World,pile:MaterialPile):void {
  if(pile.item!=='shield-belt'||!pile.apparel?.shield396)return;
  const {resetTicks}=projectedShield396(pile.apparel.shield396,pile.apparel.quality,effectiveCore297(world));
  markPileContentWrite379(pile.apparel).shield396={energy:0,resetTicks};
}

/** Call before armor and anatomical damage. A shot that breaks a shield
 * is itself absorbed. EMP breaks the shield without absorbing the EMP. */
export function receiveShieldHit396(world:World,pawn:Pawn,amount:number,kind:'ranged'|'blast'|'emp',atCore=effectiveCore297(world),from?:Cell):'absorbed'|'emp-break'|undefined {
  if(pawn.state==='dead')return;
  const apparel=wornShield396(world,pawn)?.apparel,state=apparel?.shield396;
  if(!apparel||!state)return;
  const {energy,resetTicks}=projectedShield396(state,apparel.quality,atCore);
  if(resetTicks>0)return;
  const f=Math.fround,next=kind==='emp'?-1:f(energy-f(f(amount)*f(SHIELD_BELT_396.lossPerDamage)));
  markPileContentWrite379(apparel).shield396=next<0
    ?{energy:0,resetTicks:SHIELD_BELT_396.resetTicks,atCore}
    :{energy:next,resetTicks:0,atCore,displayUntilCore:atCore+SHIELD_BELT_396.displayTicks};
  if(world.schemaVersion>=397)reportShieldImpact397(world,pawn,atCore,next<0?'break':'absorb',from);
  return kind==='emp'?'emp-break':'absorbed';
}

export function shieldBubbleEnergy396(pawn:Pawn,piece:MaterialPile|undefined,atCore:number,hostile=false):number|undefined {
  const apparel=piece?.apparel,state=apparel?.shield396;
  if(!apparel||!state||pawn.state==='dead'||pawn.state==='downed')return;
  if(!pawn.draft&&!(hostile&&!pawn.prisoner)&&pawn.mental?.crisis?.kind!=='berserk'&&atCore>=(state.displayUntilCore??0))return;
  const {energy,resetTicks}=projectedShield396(state,apparel.quality,atCore);
  return resetTicks?undefined:energy;
}
