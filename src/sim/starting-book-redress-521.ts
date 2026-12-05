import {medicalBleedUnits,medicalStatus,partMissing} from './injury-state.ts';
import {worldPawnRedressChance256} from './world-pawn-redress-256.ts';
import {worldPawnSituation256} from './world-pawn-capture-256.ts';
import {startingInventoryAddictionOrder521} from './starting-inventory-496.ts';
import {drawDrifterGear518} from './drifter-gear-518.ts';
import type {WorldPawnOwner256} from './world-pawn-state-256.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {RelationshipLink} from './relationship-state.ts';

export const STARTING_BOOK_REDRESS_SCHEMA_521=521;
export type FreeBookHuman521=Extract<WorldPawnOwner256,{kind:'human'}>;
type RedressRandom=Pick<WorldGenerationRandom,'value'|'float'|'integer'|'integerValue'>;

/** PawnsBySituation(Free) supplies live rows before mothballed rows. Only the
 * actual ordinal of each cohort matters. The first compatible ticket is free. */
export function selectStartingBookAuthor521(rows:readonly WorldPawnOwner256[],links:readonly RelationshipLink[],factionId:number|null,random:Pick<RedressRandom,'value'|'float'>):FreeBookHuman521|undefined {
 const free=rows.filter(row=>worldPawnSituation256(row,STARTING_BOOK_REDRESS_SCHEMA_521)==='Free');
 if(!(random.value()<worldPawnRedressChance256(free.length)))return;
 const order=[...free.filter(row=>row.mode==='active'),...free.filter(row=>row.mode==='mothballed')];
 let selected:FreeBookHuman521|undefined,total=0;
 for(const row of order){
  if(row.kind!=='human'||row.factionId!==factionId||row.actor.state==='downed'||(row.actor.age?.biologicalTicks??0)<13*360000)continue;
  const health=row.actor.health;
  // The Free humans at this initial frontier were born healthy or with
  // permanent hediffs. The live-injury projection has no sub-unit bleed.
  if(health&&(partMissing(health,'brain')||medicalStatus(health)!=='mobile'||medicalBleedUnits(health)>0))continue;
  const related=links.some(link=>link.aId===row.actor.id||link.bId===row.actor.id);
  const weight=Math.fround(!row.everSeenByPlayer&&related?.1:1),next=Math.fround(total+weight);
  if(!selected||random.float(0,next)>=total)selected=row;
  total=next;
 }
 return selected;
}

/** Redress at map birth, at zero days in the WorldPawns registry. Core's
 * removal curves for all hediffs with a native birth producer give zero
 * there. No new identity, backstory, traits, health or relation draw. */
export function redressStartingBookAuthor521(row:FreeBookHuman521,random:RedressRandom,allocate:()=>number,tech:number|null,twelfths?:readonly [number,number]){
 if(row.clockCore!==0||row.mode!=='active')throw Error('Le vagabond doit être repris au jour de sa naissance.');
 const pawn=row.actor;
 const addictions=startingInventoryAddictionOrder521(row.items);
 const things=drawDrifterGear518(pawn,random,addictions,allocate,tech,{twelfthTemperatures:twelfths});
 const rest=random.float(.9,1)*100;
 return {things,rest};
}
