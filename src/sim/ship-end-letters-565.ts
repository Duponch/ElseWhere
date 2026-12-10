import {journalLetter352,cell352} from './letter-producers-352.ts';
import {isShipCasket277} from './ship-casket-state-277.ts';
import {appendLaunchedShipTale565} from './history-407.ts';
import type {World} from './types.ts';
/** Schema 565: CompHibernatable.CompTick sends one PositiveEvent letter per
 * reactor whose startup ends (Starting to Running), aimed at the reactor.
 * Before, only a line of the event log. */
export const SHIP_END_LETTERS_SCHEMA_565=565;
export function reactorReadyLetters565(w:World,reactorIds:readonly number[]):void {
 if(w.schemaVersion<SHIP_END_LETTERS_SCHEMA_565)return;
 for(const id of reactorIds){const reactor=w.structures.find(s=>s.id===id);journalLetter352(w,'positive','Réacteur prêt',reactor?[cell352(reactor)]:[]);}
}

/** Schema 565: ShipCountdown.CountdownEnded records one LaunchedShip tale per
 * occupied casket of the departed ship (its contained thing as actor). The
 * story statistic colonistsLaunched has no Elsewhere counterpart yet. */
export function launchedShipTales565(w:World,parts:readonly object[]):void {
 if(w.schemaVersion<SHIP_END_LETTERS_SCHEMA_565)return;
 for(const part of parts){
  if(!isShipCasket277(part as never))continue;
  const o=(part as {shipCryptosleep277:{occupant:{kind:string;pawn?:{id:number;name:string};animal?:{id:number;species:string};mech?:{id:number}}|null}}).shipCryptosleep277.occupant;
  if(o?.kind==='human'&&o.pawn)appendLaunchedShipTale565(w,{name:o.pawn.name,reference:`Pawn_${o.pawn.id}`,kind:'Human'});
  else if(o?.kind==='animal'&&o.animal)appendLaunchedShipTale565(w,{reference:`Pawn_${o.animal.id}`,kind:o.animal.species});
  else if(o?.kind==='mechanical'&&o.mech)appendLaunchedShipTale565(w,{reference:`Pawn_${o.mech.id}`,kind:'Mechanoid'});
 }
}
