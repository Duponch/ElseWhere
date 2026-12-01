import {artificialPartCovering} from './artificial-parts.ts';
import {tryApplyAnimalAgeCondition256} from './animal-birthday-application-256.ts';
import {medicalModel} from './body-model.ts';
import type {MedicalRecord} from './injury-types.ts';

export interface ResurrectionEffects417 {
  /** Witnesses can remember an earlier death even while this pawn is alive. */
  deathAt?:number;
  sicknessUntil?:number;
  vomit?:import('./food-poisoning.ts').VomitState;
  blind?:true;
  psychosisAt?:number;
}

const EYES=['left-eye','right-eye'] as const;
export const resurrectionPsychosis417=(tick:number,started:number)=>(tick-started)/600_000+.001;

/** Hediff ticks a 60-Core hash interval and the stage defines the MTB. */
export function resurrectionBreakDue417(record:MedicalRecord,core:number,id:number,draw:()=>number):boolean {
  const started=record.resurrection417?.psychosisAt;
  if(started===undefined||(core+id)%60>=10)return false;
  const severity=resurrectionPsychosis417(record.tick,started);
  if(severity<.1||severity>=.85)return false;
  const days=severity>=.7?.25:severity>=.55?.5:severity>=.4?3:severity>=.25?6:9;
  return draw()<1-Math.exp(-60/(60000*days));
}

/** Pawn_HealthTracker.Notify_Resurrected followed by the serum's separate
 * after-effects. Age, implants and established scars stay with the owner. */
export function afterResurrection417(record:MedicalRecord,rotDays:number,draw:()=>number):void {
  const death=record.death?.tick;
  delete record.death;
  record.injuries=record.injuries.filter(wound=>wound.scar?.pain!==undefined);
  record.missing=record.missing.filter(m=>!!artificialPartCovering(record,m.part));
  record.bloodLoss=0;
  delete record.infections;delete record.flu;delete record.immuneDiseases;
  delete record.heatstroke;delete record.hypothermia;delete record.malnutrition;
  delete record.toxicBuildup;delete record.psychicShockUntil416;delete record.scaria261;
  if(record.drugs395)delete record.drugs395.overdose;
  const ageCases=record.animalAgeConditions;
  if(ageCases)ageCases.cases=ageCases.cases.filter(c=>c.kind!=='HeartAttack'&&c.kind!=='HeartArteryBlockage'&&c.kind!=='Carcinoma');
  const effects:ResurrectionEffects417={...record.resurrection417,sicknessUntil:record.tick+9000+Math.floor(draw()*6001)};
  if(death!==undefined)effects.deathAt=Math.min(death,effects.deathAt??death);
  delete effects.psychosisAt;
  const risk=.02+.78*Math.min(1,Math.max(0,(rotDays-.1)/4.9)),brain=!!medicalModel(record).byId.brain;
  if(draw()<risk&&brain)tryApplyAnimalAgeCondition256(record,'Dementia',{
    value:draw,integer:(min,max)=>min+Math.floor(draw()*(max-min)),float:(min,max)=>min+draw()*(max-min),
  });
  if(draw()<risk&&EYES.some(part=>medicalModel(record).byId[part]&&!artificialPartCovering(record,part)))effects.blind=true;
  if(brain&&draw()<risk)effects.psychosisAt=record.tick;
  record.resurrection417=effects;
}

export function resurrectionBodyEffects417(record:MedicalRecord) {
  const state=record.resurrection417;
  const severity=state?.psychosisAt===undefined?0:resurrectionPsychosis417(record.tick,state.psychosisAt);
  return {
    mobilityFactor:state?.sicknessUntil===undefined?1:.1,
    consciousness:severity>=.7?-.4:severity>=.55?-.3:severity>=.4?-.2:severity>=.25?-.1:0,
    consciousnessMax:severity>=.85?.1:Infinity,
    eyeOffsets:state?.blind?EYES.filter(part=>medicalModel(record).byId[part]&&!artificialPartCovering(record,part)).map(part=>({part,offset:-1})):[],
  };
}

export function advanceResurrectionEffects417(record:MedicalRecord,ticks:number):void {
  const state=record.resurrection417;
  if(!state||state.sicknessUntil===undefined||record.tick+ticks<state.sicknessUntil)return;
  delete state.sicknessUntil;
  if(!state.blind&&!state.vomit&&state.psychosisAt===undefined&&state.deathAt===undefined)delete record.resurrection417;
}
