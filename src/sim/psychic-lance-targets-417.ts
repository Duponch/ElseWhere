import {wakeTempleMechGroup256} from './temple-mech-duty-256.ts';
import {animalCarrier} from './animal-rest-state.ts';
import {createAnimalMedicalRecord256} from './animal-clinical-age-v256.ts';
import {startAnimalManhunter} from './animal-manhunter.ts';
import {medicalModel,modelHasPart} from './body-model.ts';
import {isAnimalTarget,isMechanoidTarget,type LivingTarget} from './combat-target.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {healthRandom,injurePawn,reconcilePawnHealth} from './health.ts';
import {HP_UNIT} from './injury-rules.ts';
import {addResolvedInjury,createMedicalRecord,partMissing} from './injury-state.ts';
import {commitMechanoidImpact,createMechaMedicalRecord} from './mechanoid-health.ts';
import {cancelMelee} from './melee-state.ts';
import {cancelMechanoidRanged} from './mechanoid-ranged-state.ts';
import {startPsychicBerserk416} from './mental-break.ts';
import {wornPiles} from './pile-index.ts';
import {psychicSensitivityWithFoil408} from './psychic-foil-408.ts';
import {carrierOf} from './rescue-state.ts';
import {shipCasketCarrierOf277} from './ship-casket-carry-277.ts';
import {PSYCHIC_SHOCK_CORE_416} from './utility-apparel-content-416.ts';
import {notifyHarmfulPsychicUse416} from './visitor-hostility-384.ts';
import {reconcileAnimalHealth} from './wildlife-health.ts';
import type {World} from './types.ts';
import type {Mechanoid} from './mechanoid-state.ts';
import type {MedicalRecord} from './injury-types.ts';

export function eligiblePsychicTarget417(w:World,target:LivingTarget):boolean {
  if(target.state==='dead'||target.state==='downed'||target.health?.death)return false;
  if(isAnimalTarget(target))return !animalCarrier(w,target.id)&&target.shipCryptosleepHeldAt277===undefined;
  if(isMechanoidTarget(target))return !shipCasketCarrierOf277(w,{kind:'mechanical',id:target.id});
  return target.cryptosleepHeldAt271===undefined&&target.shipCryptosleepHeldAt277===undefined&&!carrierOf(w,target.id)&&
    psychicSensitivityWithFoil408(target,w.schemaVersion,wornPiles(w,target.id))>0;
}

function burnBrain417(w:World,record:MedicalRecord):void {
  if(record.death||healthRandom(w)>=.3)return;
  const model=medicalModel(record),brain=model.parts.find(part=>part.id==='brain'||part.id.endsWith('-brain'))?.id;
  if(brain&&modelHasPart(model,brain)&&!partMissing(record,brain))
    addResolvedInjury(record,brain,'burn',HP_UNIT*(1+Math.floor(healthRandom(w)*5)),()=>healthRandom(w));
}

export function applyPsychicLance417(w:World,target:LivingTarget,shock:boolean):void {
  const core=effectiveCore297(w),duration=PSYCHIC_SHOCK_CORE_416/10;
  if(isAnimalTarget(target)){
    if(!shock)startAnimalManhunter(w,target,core,false,true,'psychic');
    const health=target.health??=createAnimalMedicalRecord256(w,target,w.tick);
    if(shock)health.psychicShockUntil416=health.tick+duration;
    burnBrain417(w,health);reconcileAnimalHealth(w,target);
    return;
  }
  if(isMechanoidTarget(target)){
    if(!shock&&target.psychicBerserk417===undefined){
      wakeTempleMechGroup256(w,target,core);
      // Schema 582: the berserk think tree replaces the duty; a held trash job ends.
      target.psychicBerserk417=core;delete target.trash582;delete target.sap650;cancelMelee(target);cancelMechanoidRanged(target);target.path=[];target.planCooldown=0;
    }
    const health=target.health?structuredClone(target.health):createMechaMedicalRecord(w.tick,target.mechKind);
    health.tick=w.tick;
    if(shock)health.psychicShockUntil416=w.tick+duration;
    burnBrain417(w,health);
    commitMechanoidImpact(w,target,health,w,core,{externalViolence:false});
    return;
  }
  if(shock){
    const health=target.health??=createMedicalRecord(w.tick);
    health.psychicShockUntil416=health.tick+duration;
    reconcilePawnHealth(w,target);
  }else startPsychicBerserk416(w,target);
  if(target.state!=='dead'&&healthRandom(w)<.3)injurePawn(w,target,'brain','burn',HP_UNIT*(1+Math.floor(healthRandom(w)*5)));
  notifyHarmfulPsychicUse416(w,target);
}

/** Core Berserk's 40,000–60,000 tick recovery window. Hash checks avoid
 * random draws on machines or animals without an actual mental state. */
export function psychicRageExpired417(start:number,core:number,id:number,draw:()=>number,interval=1):boolean {
  const elapsed=core-start;
  return elapsed>=60000||elapsed>=40000&&(core+id)%30<interval&&draw()<1-Math.exp(-30/(.166*60000));
}

export function advanceMechPsychic417(w:World,m:Mechanoid,core:number):void {
  const health=m.health;
  if(!health?.death&&health?.psychicShockUntil416!==undefined&&core>=health.psychicShockUntil416*10){
    const recovered={...health,tick:w.tick};
    delete recovered.psychicShockUntil416;
    commitMechanoidImpact(w,m,recovered,w,core,{externalViolence:false});
  }
  const start=m.psychicBerserk417;
  if(start!==undefined&&(m.state==='dead'||m.state==='downed'||psychicRageExpired417(start,core,m.id,()=>healthRandom(w)))){
    delete m.psychicBerserk417;cancelMechanoidRanged(m);cancelMelee(m);m.path=[];
  }
}
