import type {BodyPartId} from './body-definition.ts';
import {isWithinPart,HP_UNIT} from './injury-rules.ts';
import {medicalModel} from './body-model.ts';
import {SCHEMA_632} from './schema-632.ts';
import type {MedicalRecord} from './injury-types.ts';

/* Schema 632: the two hediffs of rot stink, without the World. Core
 * LungRotExposure (HediffComp_SeverityFromGas, HediffComp_GiveHediffLungRot)
 * and the LungRot disease, one per lung. Exposure is counted in billionths; the
 * severity of lung rot in units of 6,000,000 per 1.0, so that one local tick
 * (10 Core ticks) moves it by exactly 300 - q units (tend quality q in
 * thousandths). lung-rot-632.ts applies them to the people and animals of a map. */
export const EXPOSURE_UNIT632=1_000_000_000,EXPOSURE_INITIAL632=1_000_000;
/** severityGasDensityFactor 0.04 and severityNotExposed -0.0002, every 60 Core
 * ticks; checked for new exposure every 50. */
export const EXPOSURE_GAS_FACTOR632=.04,EXPOSURE_RECOVERY632=200_000;
export const EXPOSURE_ADD_CORE632=50,EXPOSURE_INTERVAL_CORE632=60;
/** mtbOverRotGasExposureCurve (hours of 2,500 ticks), every 600 Core ticks
 * from a severity of 0.5. */
export const LUNG_ROT_CHECK_CORE632=600,LUNG_ROT_MIN_EXPOSURE632=500_000_000;
export const LUNG_ROT_MTB_POINTS632=Object.freeze([[.5,8],[1,.5]] as const);
export function lungRotMtbHours632(severity:number):number {
  const [[x0,y0],[x1,y1]]=LUNG_ROT_MTB_POINTS632;
  return severity<=x0?y0:severity>=x1?y1:y0+(severity-x0)/(x1-x0)*(y1-y0);
}
export const LUNG_ROT_UNIT632=6_000_000,LUNG_ROT_MIN632=6_000;
export const LUNG_ROT_MAJOR632=3_600_000,LUNG_ROT_EXTREME632=5_100_000;
/** SeverityPerDay 0.3; TendDuration -1 a day times quality, 48 h and 3 h of
 * overlap; Disappears after 240,000 to 480,000 ticks. */
export const LUNG_ROT_GROWTH_PER_TICK632=300;
export const LUNG_ROT_TEND_DURATION_CORE632=51*2500,LUNG_ROT_TEND_OVERLAP_CORE632=3*2500;
export const LUNG_ROT_DISAPPEAR_MIN_CORE632=240_000,LUNG_ROT_DISAPPEAR_MAX_CORE632=480_000;
/** ThoughtWorker_RotStinkLingering: 1,800 ticks after the last mark, itself
 * taken every 120 ticks (Pawn_MindState.lastRotStinkTick). */
export const ROT_STINK_LINGER_TICKS632=180,ROT_STINK_MARK_CORE632=120;

export const LUNG_ROT_SIDES632=['left','right'] as const;
export type LungSide632=typeof LUNG_ROT_SIDES632[number];
export const LUNG_ROT_KINDS632=['lung-rot-left','lung-rot-right'] as const;
export type LungRotKind632=typeof LUNG_ROT_KINDS632[number];
export const isLungRotKind632=(kind:string):kind is LungRotKind632=>kind==='lung-rot-left'||kind==='lung-rot-right';
export const lungPart632=(side:LungSide632):BodyPartId=>side==='left'?'left-lung':'right-lung';
export const lungSide632=(kind:LungRotKind632):LungSide632=>kind==='lung-rot-left'?'left':'right';
export const LUNG_ROT_LABELS632:Readonly<Record<LungRotKind632,string>>={'lung-rot-left':'Pourriture du poumon gauche','lung-rot-right':'Pourriture du poumon droit'};
export interface LungRotState632 {
  bornAt:number;
  /** Units of LUNG_ROT_UNIT632. */
  severity:number;
  disappearsAtCore:number;
  tend?:{quality:number;expiresAtCore:number};
}
export type LungRot632=Partial<Record<LungSide632,LungRotState632>>;

export const lungRotStage632=(severity:number):'minor'|'major'|'extreme'=>severity>=LUNG_ROT_EXTREME632?'extreme':severity>=LUNG_ROT_MAJOR632?'major':'minor';
export interface LungRotModifiers632 {pain:number;breathingOffset:number;consciousnessOffset:number}
const NONE:LungRotModifiers632=Object.freeze({pain:0,breathingOffset:0,consciousnessOffset:0});
/** Each sick lung adds its stage: pain 0.05/0.05/0.1, breathing -0.05/-0.1/
 * -0.15, consciousness -0.1 once extreme. */
export function lungRotModifiers632(record:Pick<MedicalRecord,'lungRot632'>|undefined):LungRotModifiers632 {
  const rot=record?.lungRot632;if(!rot)return NONE;
  const out={...NONE};
  for(const side of LUNG_ROT_SIDES632){
    const state=rot[side];if(!state)continue;
    const stage=lungRotStage632(state.severity);
    out.pain+=stage==='extreme'?.1:.05;
    out.breathingOffset-=stage==='extreme'?.15:stage==='major'?.1:.05;
    if(stage==='extreme')out.consciousnessOffset-=.1;
  }
  return out;
}
/** LungRot lethalSeverity 1. */
export const lungRotLethal632=(record:Pick<MedicalRecord,'lungRot632'>):boolean=>!!record.lungRot632&&LUNG_ROT_SIDES632.some(side=>(record.lungRot632![side]?.severity??0)>=LUNG_ROT_UNIT632);

export const lungRotTendable632=(record:MedicalRecord,kind:LungRotKind632):boolean=>{
  const state=record.lungRot632?.[lungSide632(kind)];
  return !!state&&!record.death&&(!state.tend||state.tend.expiresAtCore-record.tick*10<LUNG_ROT_TEND_OVERLAP_CORE632);
};
/** Hediff.TendPriority: 1 for a life-threatening stage, else 0.025. */
export function lungRotTargets632(record:MedicalRecord):{disease:LungRotKind632;priority:number;severity:number}[] {
  if(!record.lungRot632)return [];
  const out:{disease:LungRotKind632;priority:number;severity:number}[]=[];
  for(const kind of LUNG_ROT_KINDS632)if(lungRotTendable632(record,kind)){
    const severity=record.lungRot632[lungSide632(kind)]!.severity;
    out.push({disease:kind,priority:severity>=LUNG_ROT_EXTREME632?1:.025,severity:Math.round(severity/LUNG_ROT_UNIT632*HP_UNIT)});
  }
  return out;
}
export function tendLungRot632(record:MedicalRecord,kind:LungRotKind632,quality:number):boolean {
  if(!Number.isSafeInteger(quality)||quality<0||quality>1300)throw new Error('Invalid lung rot tending quality');
  const state=record.lungRot632?.[lungSide632(kind)];if(!state||!lungRotTendable632(record,kind))return false;
  const expiresAtCore=Math.max(record.tick*10,state.tend?.expiresAtCore??0)+LUNG_ROT_TEND_DURATION_CORE632;
  if(!Number.isSafeInteger(expiresAtCore))throw new Error('Lung rot treatment clock exhausted');
  state.tend={quality,expiresAtCore};return true;
}
/** A lung that is missing or replaced takes its disease with it. */
export function removeLungRotWithin632(record:MedicalRecord,part:BodyPartId):void {
  const rot=record.lungRot632;if(!rot)return;
  const model=medicalModel(record);
  for(const side of LUNG_ROT_SIDES632)if(rot[side]&&isWithinPart(lungPart632(side),part,model))delete rot[side];
  if(!rot.left&&!rot.right)delete record.lungRot632;
}
/** One local tick of 10 Core ticks, after record.tick moved to the new tick. */
export function advanceLungRot632(record:MedicalRecord):void {
  const rot=record.lungRot632;if(!rot)return;
  const now=record.tick*10;
  for(const side of LUNG_ROT_SIDES632){
    const state=rot[side];if(!state)continue;
    if(now>=state.disappearsAtCore){delete rot[side];continue;}
    const tended=state.tend&&state.tend.expiresAtCore>now-10?state.tend.quality:0;
    state.severity=Math.max(LUNG_ROT_MIN632,Math.min(LUNG_ROT_UNIT632,state.severity+LUNG_ROT_GROWTH_PER_TICK632-tended));
    if(state.tend&&state.tend.expiresAtCore<=now)delete state.tend;
  }
  if(!rot.left&&!rot.right)delete record.lungRot632;
}

export function validRotExposure632(value:unknown,version:number):boolean {
  return value===undefined||version>=SCHEMA_632&&Number.isSafeInteger(value)&&Number(value)>0&&Number(value)<=EXPOSURE_UNIT632;
}
export function validLungRot632(value:unknown,version:number,tick:number):boolean {
  if(value===undefined)return true;
  if(version<SCHEMA_632||!value||typeof value!=='object'||Array.isArray(value))return false;
  const entries=Object.entries(value as Record<string,unknown>);if(!entries.length)return false;
  for(const [side,state] of entries){
    if(side!=='left'&&side!=='right'||!state||typeof state!=='object'||Array.isArray(state))return false;
    const s=state as Record<string,unknown>;
    if(!Object.keys(s).every(k=>k==='bornAt'||k==='severity'||k==='disappearsAtCore'||k==='tend'))return false;
    if(!Number.isSafeInteger(s.bornAt)||Number(s.bornAt)<0||Number(s.bornAt)>tick)return false;
    if(!Number.isSafeInteger(s.severity)||Number(s.severity)<LUNG_ROT_MIN632||Number(s.severity)>LUNG_ROT_UNIT632)return false;
    const life=Number(s.disappearsAtCore)-Number(s.bornAt)*10;
    if(!Number.isSafeInteger(s.disappearsAtCore)||life<LUNG_ROT_DISAPPEAR_MIN_CORE632||life>LUNG_ROT_DISAPPEAR_MAX_CORE632||Number(s.disappearsAtCore)<=tick*10)return false;
    if(s.tend!==undefined){
      const t=s.tend as Record<string,unknown>;
      if(!t||typeof t!=='object'||Object.keys(t).length!==2||!Number.isSafeInteger(t.quality)||Number(t.quality)<0||Number(t.quality)>1300
        ||!Number.isSafeInteger(t.expiresAtCore)||Number(t.expiresAtCore)<=tick*10||Number(t.expiresAtCore)>tick*10+LUNG_ROT_TEND_DURATION_CORE632+LUNG_ROT_TEND_OVERLAP_CORE632-1)return false;
    }
  }
  return true;
}
