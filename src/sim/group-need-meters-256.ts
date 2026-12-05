import {clinicalRestFall} from './human-need-rates.ts';
import {humanRestGain} from './human-need-rates.ts';
import type {Pawn} from './types.ts';
import type {AwayGroup} from './group-capture.ts';
import {groupPawnInterval256} from './group-core-cadence-256.ts';
import {depletedHumanHunger,depletedHumanRest,BED_REST_PER_TICK} from './human-need-rates.ts';
import {parasiteRestFactor306} from './parasites-306.ts';
import {pawnBody} from './health-rules.ts';
import {updateRecreation} from './recreation-rules.ts';
import {advanceCaravanOutdoors359} from './outdoors-need-359.ts';
import {advanceColonyOptimism392} from './colony-optimism-392.ts';
import {advanceChemicalDesire392} from './chemical-desire-392.ts';
import {advanceCaravanIndoors362} from './indoors-need-362.ts';
/** Historical schemas keep their original runtime marks. From266 the actual
 * actor retains the last real service so load cannot change its next needs150.
 * Neither representation owns a second cadence or grants an immediate gain. */
export class GroupRestMarks256 {
 readonly #marks=new Map<number,{at:number;effectiveness:number}>();
 #persistent266=false;
 bootstrap(persistent266:boolean):void {this.#persistent266=persistent266;this.clear();}
 clear():void {this.#marks.clear();}
 remove(pawnId:number):void {this.#marks.delete(pawnId);}
 mark(p:Pick<Pawn,'id'|'state'|'health'|'caravanRest'>,coreTick:number,effectiveness:number):void {
  if(!Number.isSafeInteger(coreTick)||coreTick<0||!Number.isFinite(effectiveness)||effectiveness<=0)throw Error('Invalid caravan rest mark');
  if(p.state!=='dead'&&!p.health?.death){
   if(this.#persistent266){
    const mark=p.caravanRest;
    if(mark){mark.atCore=coreTick;mark.effectiveness=effectiveness;}
    else p.caravanRest={atCore:coreTick,effectiveness};
   }
   else this.#marks.set(p.id,{at:coreTick,effectiveness});
  }
 }
 /** Off-map human Thing.UpdateRateTicks=15 (GetCameraUpdateRate), even with
  * globe selected. Strict < is the real rest mark lifetime. */
 effectiveness(pawnId:number,coreTick:number,actor?:Pick<Pawn,'id'|'caravanRest'>):number|undefined {
  if(this.#persistent266){
   if(!actor||actor.id!==pawnId)throw Error('Missing actual caravan rest owner');
   const mark=actor.caravanRest;
   return mark&&coreTick>=mark.atCore&&coreTick-mark.atCore<15?mark.effectiveness:undefined;
  }
  const m=this.#marks.get(pawnId);return m&&coreTick>=m.at&&coreTick<m.at+15?m.effectiveness:undefined;
 }
}
export interface GroupNeedMetersContext256 {
 coreTick:number;schemaVersion:number;legacyFood:boolean;legacyRest:boolean;joyToleranceFall:number;restMarks:GroupRestMarks256;
 /** Schema 359: Need_Outdoors runs in the same interval, after Joy (NeedDef order). */
 outdoors359?:boolean;
 /** Schema 362: Need_Indoors (an undergrounder's), after Outdoors (NeedDef order). */
 indoors362?:boolean;
 coreMoodNeeds392?:boolean;
}
/** WorldPawns-side meter phase, BEFORE MotionRuntime.stepCore at this same
 * Core tick. Needs150 is not delta gain from the caravan interval callback.
 * Reuses the existing personal scalar rates; no age/health/RNG owner here. */
export function advanceGroupNeedMeters256(group:AwayGroup,c:GroupNeedMetersContext256):void {
 for(const p of group.members){
  if(p.state==='dead'||p.health?.death||!groupPawnInterval256(p.id,c.coreTick,150,1))continue;
  const nextHunger=depletedHumanHunger(p,c.legacyFood);
  p.hunger=Math.max(0,p.hunger-(p.hunger-nextHunger)*15);
  const effectiveness=c.restMarks.effectiveness(p.id,c.coreTick,p);
  const body=pawnBody(p);
  p.rest=effectiveness===undefined?Math.max(0,p.rest-(p.rest-depletedHumanRest(p.rest,c.legacyRest,clinicalRestFall(p.health,c.schemaVersion)))*15):Math.min(100,p.rest+BED_REST_PER_TICK*effectiveness*15*humanRestGain(p,c.schemaVersion,body));
  updateRecreation(p,body,c.joyToleranceFall*15,15);
  if(c.outdoors359)advanceCaravanOutdoors359(p);
  if(c.indoors362)advanceCaravanIndoors362(p);
  if(c.coreMoodNeeds392){
    if(p.colonyOptimism392)advanceColonyOptimism392(p);
    advanceChemicalDesire392(p,body);
  }
 }
}
