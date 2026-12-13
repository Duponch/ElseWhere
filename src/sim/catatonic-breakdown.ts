import {isColonist} from './affiliation.ts';
import {carrierOf} from './rescue-state.ts';
import {createMedicalRecord} from './injury-state.ts';
import {journalLetter352,actors352} from './letter-producers-352.ts';
import {CATHARSIS_DURATION,mentalState} from './mental-state.ts';
import type {Pawn,World} from './types.ts';
import {CATATONIC_MAX_CORE,CATATONIC_MIN_CORE,isCatatonicSchema} from './catatonic-state.ts';

/** Core Catatonic (MentalBreakWorker_Catatonic, extreme, commonality 1): no
 * mental state, the hediff CatatonicBreakdown. Consciousness set to at most
 * 0.1, so the person collapses unconscious; HediffComp_Disappears removes it
 * after 100000~300000 ticks (catatonic-state), and HediffComp_RecoveryThought
 * then gives Catharsis to a living person. */

/** BreakCanOccur: a colonist (IsColonist) spawned on the map, with
 * MentalBreaker.CanHaveMentalBreak's awake, not downed, no state. */
export function catatonicBreakCanOccur(world:World,pawn:Pawn):boolean {
  return isCatatonicSchema(world.schemaVersion)&&isColonist(pawn)&&!pawn.prisoner&&!pawn.visitor&&!pawn.raid&&!pawn.podRescue
    &&!['dead','downed','sleeping'].includes(pawn.state)&&!pawn.health?.death&&!pawn.mental?.crisis&&!carrierOf(world,pawn.id)
    &&pawn.health?.catatonic600===undefined;
}
/** TryStart: AddHediff, then the NegativeEvent letter with the reason.
 * IntRange.RandomInRange draws the duration on the mental stream. The
 * caller reconciles the body (the person falls). */
export function addCatatonicBreakdown(world:World,pawn:Pawn,random:()=>number,reason?:string):void {
  const record=pawn.health??=createMedicalRecord(world.tick);
  const core=CATATONIC_MIN_CORE+Math.floor(random()*(CATATONIC_MAX_CORE-CATATONIC_MIN_CORE+1));
  record.catatonic600=record.tick+Math.ceil(core/10);
  world.events.push({tick:world.tick,type:'need',message:`${pawn.name} s’effondre dans un état catatonique.${reason?` Dernière cause : ${reason}.`:''}`});
  if(world.events.length>80)world.events.splice(0,world.events.length-80);
  journalLetter352(world,'negative',`Catatonie : ${pawn.name}`,actors352([pawn.id]));
}
/** HediffComp_RecoveryThought: Catharsis for a living person, wherever
 * the record ticks (map or caravan). */
export function catatonicCatharsis(pawn:Pawn,tick:number):boolean {
  if(pawn.state==='dead'||pawn.health?.death)return false;
  const m=mentalState(pawn);
  m.catharsis=m.catharsis.filter(t=>t>tick);
  if(m.catharsis.length===5)m.catharsis.shift();
  m.catharsis.push(tick+CATHARSIS_DURATION);
  return true;
}
export function catatonicRecovered(world:World,pawn:Pawn):void {
  if(!catatonicCatharsis(pawn,world.tick))return;
  world.events.push({tick:world.tick,type:'need',message:`${pawn.name} sort de son état catatonique.`});
  if(world.events.length>80)world.events.splice(0,world.events.length-80);
}
