import {isAdmittedGuest,isPlayerPatient} from './affiliation.ts';
import type {BodyAssessment} from './body-capacities.ts';
import type {MoodThought} from './mood.ts';
import type {Pawn} from './types.ts';

const f=Math.fround;
const INTEREST=[.01,.15,.3,.6,.75].map(f);
const FASCINATION=[.1,.25,.4,.7,.85].map(f);
const FALL_PER_DAY=f(.071), FASCINATION_MULTIPLIER=f(1.25);
const CURVE_KNEE=f(.001);

export function chemicalDesireDegree392(pawn:Pick<Pawn,'traits'>):0|1|2 {
  return pawn.traits?.includes('chemical-fascination')?2:pawn.traits?.includes('chemical-interest')?1:0;
}

export const chemicalDesireApplies392=(pawn:Pawn):boolean=>isPlayerPatient(pawn)||isAdmittedGuest(pawn);
export const chemicalDesireLevel392=(pawn:Pick<Pawn,'chemicalDesire392'>):number=>pawn.chemicalDesire392??.5;
export const chemicalDesireThresholds392=(degree:1|2):readonly number[]=>degree===2?FASCINATION:INTEREST;

function store(pawn:Pawn,level:number):void {
  if(level===.5)delete pawn.chemicalDesire392;
  else pawn.chemicalDesire392=level;
}

function lerp(value:number,from:number,to:number,a:number,b:number):number {
  return f(a+f(f(b-a)*f(f(value-from)/f(to-from))));
}

/** Need_Chemical_Any, at the existing 150-Core-tick needs interval. */
export function advanceChemicalDesire392(pawn:Pawn,body:BodyAssessment|undefined):void {
  const degree=chemicalDesireDegree392(pawn);
  if(!degree||!chemicalDesireApplies392(pawn)){
    if(pawn.chemicalDesire392!==undefined)delete pawn.chemicalDesire392;
    return;
  }
  if(pawn.state==='sleeping'||pawn.state==='downed'||pawn.state==='dead'||pawn.medicalSleep||body?.canBeAwake===false||pawn.cryptosleepHeldAt271!==undefined||pawn.shipCryptosleepHeldAt277!==undefined)return;
  const level=chemicalDesireLevel392(pawn);
  if(level===0)return;
  // In 1.6.4871 the CLR initializer builds the curves before writing their
  // threshold struct. The points meant to use .4 and .7 are both at zero.
  const factor=degree===2?f(FASCINATION_MULTIPLIER*(level>CURVE_KNEE?lerp(level,CURVE_KNEE,1,1,f(1.15)):1)):1;
  const fall=f(f(f(FALL_PER_DAY*factor)/60000)*150);
  store(pawn,Math.max(0,f(level-fall)));
}

/** Need_Chemical_Any.Notify_IngestedDrug: Medical does not satisfy this need. */
export function notifyDrugDesire392(pawn:Pawn,version:number,category:'social'|'hard'|'medical'):void {
  if(category!=='medical'&&version>=392&&chemicalDesireApplies392(pawn)&&chemicalDesireDegree392(pawn))store(pawn,Math.min(1,f(chemicalDesireLevel392(pawn)+f(category==='hard'?.3:.2))));
}

/** Beer and ambrosia retain the same notification on the map and in caravans. */
export function notifySocialDrugDesire392(pawn:Pawn,version:number):void {
  notifyDrugDesire392(pawn,version,'social');
}

const labels=['Privation de drogues','Forte envie de drogues','Envie de drogues','Apaisement chimique','Satisfaction chimique'];
const offsets=[[-6,-4,-2,1,3],[-12,-8,-4,3,6]];
const thoughts=offsets.map((stages,degree)=>stages.map((offset,stage):MoodThought=>Object.freeze({
  id:`chemical-desire-${degree===0?'interest':'fascination'}-${stage<3?'unsatisfied':'satisfied'}`,
  label:labels[stage]!,kind:'situation',offset,description:'Effet du niveau de besoin chimique sur l’humeur.',
})));

export function chemicalDesireThought392(pawn:Pawn):MoodThought|undefined {
  const degree=chemicalDesireDegree392(pawn);
  if(!degree||!chemicalDesireApplies392(pawn))return;
  const level=chemicalDesireLevel392(pawn),marks=chemicalDesireThresholds392(degree);
  const band=level<=marks[0]!?0:level<=marks[1]!?1:level<=marks[2]!?2:level<=marks[3]!?-1:level<=marks[4]!?3:4;
  if(band>=0)return thoughts[degree-1]![band];
}

export function validChemicalDesire392(pawn:Record<string,unknown>,version:number):boolean {
  if(!('chemicalDesire392' in pawn))return true;
  const field=Object.getOwnPropertyDescriptor(pawn,'chemicalDesire392');
  if(!field)return false;
  const level=field.value;
  return version>=392&&field.enumerable===true&&Object.hasOwn(field,'value')&&typeof level==='number'&&level>=0&&level<=1&&f(level)===level
    &&Array.isArray(pawn.traits)&&chemicalDesireDegree392(pawn as unknown as Pawn)>0;
}
