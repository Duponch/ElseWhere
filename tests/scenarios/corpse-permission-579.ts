import { applyCommand } from '../../src/sim/index.ts';
import { materialAllowedForPlayer256 } from '../../src/sim/material-permission-256.ts';
import { setMaterialForbidden256 } from '../../src/sim/material-permission-256.ts';
import type { MaterialPile,World } from '../../src/sim/types.ts';

/** Schema 579 (Core `Pawn.Kill` → `SetForbiddenIfOutsideHomeArea`): a body
 * that falls outside the home area is forbidden. Fixtures whose death is not
 * about that rule stand for a player who has already allowed the body
 * ("Autoriser"); this clears the flag the death placed, nothing else. */
export function allowCorpsePiles579(w:World,only?:(p:MaterialPile)=>boolean):number {
  let n=0;
  for(const p of w.piles)if(p.kind==='corpse'&&p.owner.type==='ground'&&!materialAllowedForPlayer256(p)&&(!only||only(p))){setMaterialForbidden256(p,false);n++;}
  return n;
}

/** The same choice made in play: the real "Autoriser" area order over the
 * body's cell, with its reconciliations (transport, orders, planners). */
export function allowCorpseByOrder579(w:World,pileId:number):void {
  const p=w.piles.find(q=>q.id===pileId);
  if(!p||p.owner.type!=='ground')throw Error(`No ground body ${pileId}`);
  const at={x:p.owner.x,z:p.owner.z},r=applyCommand(w,{type:'area',action:'allow',from:at,to:at});
  if(!r.ok)throw Error(r.reason);
}
