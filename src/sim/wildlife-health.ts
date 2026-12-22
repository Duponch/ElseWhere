import {downedTale659,killedTales659,woundedTale659} from './combat-tales-659.ts';
import {animalInfectionNotice659,animalRecoveryNotice659,bondOf659} from './health-notices-659.ts';
import {noteParts653,noteTransition653} from './battle-log-653.ts';
import {noteDowned652,noteImpact652,noteKill652} from './pawn-records-652.ts';
import {noteAnimalHarmGuilt613} from './guilt-613.ts';
import {notifyAnimalKilledBy592} from './killed-my-583.ts';
import {noteColonyAnimalKilledTale634} from './thoughts-634.ts';
import {animalRestingSpot} from './animal-rest.ts';
import {isAnimalFurnitureKind440} from './animal-bed-kinds-440.ts';
import { detachCarrier390 } from './visitor-carriers-390.ts';
import {markActorMotionSource297} from './actor-motion-source-297.ts';
import {scariaRotChance347} from './game-profile.ts';
import {animalDeathLetter352} from './letter-producers-352.ts';
import {naturalArmor321,naturalArmorProtection321} from './natural-armor-321.ts';
import {animalBodySize} from './animal-life.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {medicalCivilTick271,medicalElapsedTicks271} from './suspended-human-clock-271.ts';
import {advanceAnimalScaria261,commitScariaDeath261,scariaCorpseRot261} from './animal-scaria-261.ts';
import {isSchema256Or257} from './schema-compatibility-257.ts';
import {activeHiveInsect256,hiveInstigatorFaction256,notifyHivePawnHarmed256,receiveHiveMemo256,combatTargetKeyForHive256} from './cave-hive-lord-256.ts';
import {detachHiveInsect256} from './cave-hive-lifecycle-256.ts';
import {commitToxicDeath256,cancelToxicVomit256} from './toxic-buildup-256.ts';
import {toxicFalloutDue294,toxicFalloutExposure294,type ToxicFalloutExposure294} from './toxic-fallout-dose-294.ts';
import {localAnimalConditionFrontier256} from './animal-condition-medical-frontier-256.ts';
import {cancelCryptosleepVomit256} from './cryptosleep-sickness-256.ts';
import {dropAnimalContentsOnDeath256,dropAnimalInventory256,cancelAnimalLocalGroupIntents256} from './animal-local-contents-256.ts';
import {beginDuckFlyExit256} from './duck-flyer-runtime-256.ts';
import {planAnimalDeathExplosion256,isExplosiveAnimal256,requireAnimalDeathCapacity256} from './animal-death-explosion-v256.ts';
import {createAnimalMedicalRecord256} from './animal-clinical-age-v256.ts';
import {isAnimalSpecies256} from './animal-core-v256.ts';
import { animalBodyModel } from './body-model.ts';
import { assessBody,HEALTHY_BODY_INPUT,type BodyAssessment } from './body-capacities.ts';
import { advanceMedical } from './injury-evolution.ts';
import { assessMedical,medicalStatus } from './injury-state.ts';
import { resolveUnarmoredBullet,validateUnarmoredBullet,type UnarmoredBullet } from './bullet-impact.ts';
import { healthRandom } from './health.ts';
import { mergeSlowIntervals,travelEnd } from './travel-timing.ts';
import type { WildAnimal } from './wildlife-state.ts';
import { animalSpecies } from './animal-species.ts';
import { animalNutritionMax } from './animal-life.ts';
import type { Cell,World } from './types.ts';
import { malnutritionRate } from './malnutrition.ts';
import { cancelAnimalPredation } from './wildlife-predation.ts';
import { recoverAnimalManhunter } from './animal-manhunter.ts';
import { animalCarrier } from './animal-rest-state.ts';
import {applyAnimalThermal466,type AnimalThermalOpportunity466} from './animal-thermal-v466.ts';
import {ANIMAL_AIR_BURN_SCHEMA_537,animalAirBurnOverage537,resolveAnimalAirBurn537} from './animal-air-burn-537.ts';
import {isManhunterRevengeSchema348,rollManhunterOnHarm348} from './animal-manhunter-revenge-348.ts';

const HEALTHY_ANIMALS=new Map<ReturnType<typeof animalBodyModel>,ReturnType<typeof assessBody>>();
export const animalBody=(a:WildAnimal)=>{
  if(a.health)return assessMedical(a.health);
  const model=animalBodyModel(a.species,a.ageTicks,a.growthTracker?.value);let body=HEALTHY_ANIMALS.get(model);if(!body){body=assessBody(HEALTHY_BODY_INPUT,model);HEALTHY_ANIMALS.set(model,body);}return body;
};
export function reconcileAnimalHealth(w:World,a:WildAnimal,instigator653?:string):BodyAssessment|undefined {
  if(!a.health)return;
  if(a.health.death&&isAnimalSpecies256(a.species))a.ageTicks=a.health.tick-a.health.animalBirthTick!;
  const body=assessMedical(a.health),status=medicalStatus(a.health,body);if(status==='dead'){commitToxicDeath256(a.health,()=>healthRandom(w));commitScariaDeath261(a.health,scariaRotChance347(w)??(w.schemaVersion>=421?0:undefined),()=>healthRandom(w));if(a.health.scaria261)a.corpseRot=scariaCorpseRot261(a.health,a.corpseRot??{progress:0,atTick:w.tick});}
  if(a.state!==status&&status!=='mobile'&&!animalCarrier(w,a.id))noteTransition653(w,a,status==='downed'?'downed':isExplosiveAnimal256(a.species)?'exploded':'died',instigator653);
  if(w.schemaVersion>=256&&status==='dead'){if(a.state!=='dead'){detachHiveInsect256(w,a);const wasSpawned=!animalCarrier(w,a.id);dropAnimalContentsOnDeath256(w,a,wasSpawned);cancelAnimalLocalGroupIntents256(w,a.id);}delete a.mapBed;if(a.domestic)delete a.domestic.bedId;}
  if(status!=='mobile') {
    if(status==='dead'&&a.surgery466)delete a.surgery466;
    delete a.animalThermalRefuge288;
    delete a.animalAreaReturn287;
    // A real downing also releases the implicit Hive job reservation now;
    // Lord membership and the captured physical edge keep their own owners.
    if(isSchema256Or257(w.schemaVersion))delete a.hiveJob;
    cancelCryptosleepVomit256(a.health);if(a.state!==status||status==='dead'||!assessMedical(a.health).canBeAwake)cancelToxicVomit256(a.health);
    if(status==='dead'||!a.manhunter?.permanent261)recoverAnimalManhunter(w,a);else{delete a.manhunter.targetId;delete a.manhunter.door;}
    delete a.confusion;if(a.wander)delete a.wander.job;
    const changed=a.state!==status;
    if(changed&&a.traderCarrier390){
      if(status==='downed')dropAnimalInventory256(w,a);
      detachCarrier390(w,a,true);
    }
    a.state=status;a.path=[];delete a.exitFlight;delete a.meal;delete a.flee;delete a.threat;delete a.retaliation;delete a.strike;delete a.stun;delete a.exiting;delete a.eggLay;delete a.predation;if(!a.manhunter?.permanent261||status==='dead')delete a.manhunter;
    // Keep a captured edge. Presentation finishes its continuous falling path.
    if(changed){w.events.push({tick:w.tick,type:'need',message:`${animalSpecies(a.species).label} ${a.id} ${status==='dead'?'est mort':'est à terre'}.`});if(w.events.length>80)w.events.splice(0,w.events.length-80);}
    if(changed&&status==='dead')animalDeathLetter352(w,a,animalSpecies(a.species).label,Number(w.schemaVersion)>=659?bondOf659(w,a):undefined);
  } else {
    if(a.state==='downed'){a.state='idle';a.nextDecision=w.tick;}
    // The mobile branch has left the medical record untouched. The immediate
    // wildlife decision can use the same literal capacity projection.
    return body;
  }
}
export function advanceAnimalHealth(w:World,a:WildAnimal,thermal?:AnimalThermalOpportunity466,readCarrier:(id:number)=>ReturnType<typeof animalCarrier>=id=>animalCarrier(w,id)):BodyAssessment|undefined {
  advanceAnimalScaria261(w,a);if(a.health?.scaria261&&a.health.death){reconcileAnimalHealth(w,a);return;}
  const fallout=toxicFalloutDue294(w)?toxicFalloutExposure294(w,a,!readCarrier(a.id),a.health?medicalCivilTick271(a.health):Math.max(0,w.tick-1)):undefined;
  const airOverage=w.schemaVersion>=ANIMAL_AIR_BURN_SCHEMA_537&&thermal&&thermal.temperature>150?animalAirBurnOverage537(a,w.tick*10,thermal.temperature):0;
  if(airOverage>0){advanceExplosiveAnimalHealth256(w,a,!!(a.health?.toxicBuildup||fallout),thermal,fallout,readCarrier,airOverage);return;}
  if(w.schemaVersion>=256&&(a.health?.toxicBuildup||fallout)&&!a.health?.death&&a.state!=='dead'){advanceExplosiveAnimalHealth256(w,a,true,thermal,fallout,readCarrier);return;}
  if(w.schemaVersion>=256&&isExplosiveAnimal256(a.species)){advanceExplosiveAnimalHealth256(w,a,false,thermal,undefined,readCarrier);return;}
  if(w.schemaVersion>=84&&a.food<=0&&a.state!=='dead')a.health??=createAnimalMedicalRecord256(w,a,Math.max(0,w.tick-1));
  if(a.stagger&&a.stagger.untilCore<=w.tick*10)delete a.stagger;
  if(a.sleepUntilCore!==undefined&&a.sleepUntilCore<=w.tick*10)delete a.sleepUntilCore;
  if(a.health?.death||!a.health&&!thermal)return;
  const lying=(!a.motion||a.motion.end<=w.tick)&&['sleeping','downed'].includes(a.state)&&!(w.schemaVersion>=221&&readCarrier(a.id));
  const bed=lying&&w.schemaVersion>=440?animalRestingSpot(w,a):undefined,bedFurniture=bed&&isAnimalFurnitureKind440(bed.kind)?bed:undefined;
  const conditionFrontier=a.health?localAnimalConditionFrontier256(w,a,a.health,()=>healthRandom(w)):undefined;
  const told659=a.domestic&&a.health&&Number(w.schemaVersion)>=659?{wounds:a.health.injuries.length,infection:a.health.infections?.nextId??1}:undefined;
  if(a.health)advanceMedical(a.health,medicalElapsedTicks271(a.health,w.tick),{phase:a.id%60,toxicOwner:{id:a.id,spawned:!readCarrier(a.id),awake:a.state!=='sleeping'&&!a.stun},cryptosleepSicknessSpawned:!readCarrier(a.id),posture:bedFurniture?'bed':lying?'ground':'standing',...(bedFurniture?{bedHealPerDay:4 as const,bedImmunityFactor:bedFurniture.kind==='animal-bed'?1.07 as const:1.05 as const}:{}),starving:a.food<=0,malnutritionRate:w.schemaVersion>=84?malnutritionRate(a.id):undefined,
    hunger:a.food/animalNutritionMax(a)*100,rest:a.rest*100,restingBonus:lying&&a.state==='sleeping',schemaVersion:w.schemaVersion,infectionSeed:(w.seed^Math.imul(a.id,0x9e3779b1))>>>0},()=>healthRandom(w),conditionFrontier);
  if(thermal){const record=applyAnimalThermal466(w,a,a.health,thermal,()=>healthRandom(w));if(record)a.health=record;}
  conditionFrontier?.commit();const body=reconcileAnimalHealth(w,a);
  if(told659&&a.health&&!a.health.death){
    if((a.health.infections?.nextId??1)>told659.infection)animalInfectionNotice659(w,a);
    if(a.health.injuries.length<told659.wounds)animalRecoveryNotice659(w,a);
  }
  return body;
}
export function scareAnimal(w:World,a:WildAnimal,danger:Cell,core:number):void {
  if(a.state==='dead'||a.state==='downed'||a.manhunter||a.exitFlight||activeHiveInsect256(a))return;
  delete a.animalThermalRefuge288;
  if(a.health)cancelToxicVomit256(a.health);
  cancelAnimalPredation(w,a);
  a.sleepUntilCore=Math.max(a.sleepUntilCore??0,core+1000);
  if(beginDuckFlyExit256(w,a,core,'flee'))return;
  delete a.threat;delete a.retaliation;
  a.flee={danger:{x:danger.x,z:danger.z},until:w.tick+600};
  delete a.exiting;
  delete a.meal;a.path=[];a.state=a.motion&&a.motion.end>w.tick?'moving':'idle';a.nextDecision=w.tick;
}
/** Real projectile producer. Commit localized injuries, death roll and PRNG
 * together; no global animal hit-point counter or resource creation. */
export function damageAnimalWithBullet(w:World,a:WildAnimal,hit:UnarmoredBullet,core=isCorePhysicalSchema297(Number(w.schemaVersion))?effectiveCore297(w):w.tick*10,danger?:Cell,instigatorId?:number,launcherKey348?:string):void {
  const model=animalBodyModel(a.species,a.ageTicks,a.growthTracker?.value);validateUnarmoredBullet(hit,model);
  if(!Number.isSafeInteger(core)||(isCorePhysicalSchema297(Number(w.schemaVersion))?core!==effectiveCore297(w):core<Math.max(0,(w.tick-1)*10)||core>w.tick*10))throw new Error('Invalid animal impact time');
  if(w.schemaVersion<77||!w.wildlife?.animals.includes(a))throw new Error('Invalid animal impact owner');
  if(a.state==='dead'||!hit.damage)return;
  requireAnimalDeathCapacity256(w,a);advanceAnimalHealth(w,a);if(a.health?.death)return;
  const random={rng:w.rng};
  const record=a.health??createAnimalMedicalRecord256(w,a);
  const armor=w.schemaVersion>=321&&hit.armorPenetration!==undefined?naturalArmor321(a):undefined;
  const impact=resolveUnarmoredBullet(record,hit,()=>healthRandom(random),armor?naturalArmorProtection321(armor,'sharp',hit.armorPenetration!,()=>healthRandom(random)):undefined,w.schemaVersion>=324);
  if(!impact.selected)return;
  const preyId=a.predation?.targetId;
  if(instigatorId!==undefined)noteImpact652(w,impact.layers,combatTargetKeyForHive256(w,instigatorId),true);
  noteParts653(impact);
  commitAnimalImpact(w,a,impact.record,random,core,instigatorId===undefined?undefined:combatTargetKeyForHive256(w,instigatorId));
  // Schema 348, Pawn_MindState.Notify_DamageTaken: the revenge draw precedes
  // the flight below, which an enraged animal no longer takes.
  if(isManhunterRevengeSchema348(w.schemaVersion)){const draw={rng:w.rng};rollManhunterOnHarm348(w,a,launcherKey348??(instigatorId===undefined?undefined:combatTargetKeyForHive256(w,instigatorId)),draw,core);w.rng=draw.rng;}
  // A predator's own prey is not a third-party ranged interruption. Without
  // an identified instigator, preserve the hunt rather than invent ownership.
  if(danger&&(preyId===undefined||instigatorId!==undefined&&instigatorId!==preyId))scareAnimal(w,a,danger,core);
  // Core StaggerHandler.Notify_BulletImpact: a body larger than the
  // projectile's stopping power keeps its pace (schema 318).
  if(w.schemaVersion<318||hit.stoppingPower===undefined||animalBodySize(a)<=hit.stoppingPower+.001)delayAnimalImpact(a,core);
}
/** Shared violent-injury transaction; delayed blood loss never enters it. */
export function commitAnimalImpact(w:World,a:WildAnimal,record:import('./injury-types.ts').MedicalRecord,random:{rng:number},core=isCorePhysicalSchema297(Number(w.schemaVersion))?effectiveCore297(w):w.tick*10,instigator?:import('./mini-turret-state.ts').BombInstigatorKey,collapse=false):void {
  const lordId=a.hive?.lordId,wasAlive=a.state!=='dead'&&!a.health?.death,wasDowned652=a.state==='downed';
  if(wasAlive){noteAnimalHarmGuilt613(w,a,instigator);if(instigator)woundedTale659(w,a,instigator);}
  // Core DeathOnDownedChance_NonColonyAnimal: never for a colony animal (318).
  if(a.state!=='downed'&&medicalStatus(record)==='downed'&&!(w.schemaVersion>=318&&a.domestic)&&healthRandom(random)<.5)record.death={tick:w.tick,cause:'downed'};
  const death=planAnimalDeathExplosion256(w,a,record,core);death.commit();
  commitToxicDeath256(record,()=>healthRandom(random));
  // Death decisions belong to this same impact stream, including callers
  // which retain it after reconciliation (melee, explosions and Hive hooks).
  commitScariaDeath261(record,scariaRotChance347(w),()=>healthRandom(random));
  w.rng=random.rng;a.health=record;reconcileAnimalHealth(w,a,instigator);
  // Schema 592: the blow's instigator killed it (KilledMyBondedAnimal).
  if(wasAlive&&a.state==='dead'){notifyAnimalKilledBy592(w,a,instigator);noteKill652(w,'animal',instigator);killedTales659(w,a,instigator);}
  if(wasAlive&&!wasDowned652&&(a.state as string)==='downed'){noteDowned652(w,'animal',instigator);downedTale659(w,a,instigator);}
  // Schema 634: KilledColonyAnimal (a slaughter goes through its own transaction).
  if(wasAlive&&a.state==='dead')noteColonyAnimalKilledTale634(w,a,instigator);
  if(lordId!==null&&lordId!==undefined){if(a.state==='dead'){if(!collapse)receiveHiveMemo256(w,'pawn-lost',core,lordId);}else{const f=hiveInstigatorFaction256(w,instigator);notifyHivePawnHarmed256(w,lordId,f.hasFaction,f.parentFaction,core,()=>healthRandom(random));}w.rng=random.rng;}
}
export function delayAnimalImpact(a:WildAnimal,core:number,stun=false,stunDurationCore=45):void {
  if(a.state==='dead')return;
  // Revolver stopping power .5 exceeds this species' body size .2.
  const at=core/10;
  a.stagger={sinceCore:a.stagger&&a.stagger.untilCore>=core?a.stagger.sinceCore:core,untilCore:Math.max(a.stagger?.untilCore??0,core+95)};
  if(stun&&a.state!=='downed')a.stun={sinceCore:a.stun&&a.stun.untilCore>=core?a.stun.sinceCore:core,untilCore:Math.max(a.stun?.untilCore??0,core+stunDurationCore)};
  if(stun&&a.exiting){delete a.exiting;a.path=[];}
  if(a.motion&&a.motion.end>at){const m={...a.motion,stagger:mergeSlowIntervals([...(a.motion.stagger??[]),{start:Math.max(a.motion.start,at),end:a.stagger.untilCore/10}])};if(stun&&a.stun)m.stuns=mergeSlowIntervals([...(m.stuns??[]),{start:Math.max(m.start,at),end:a.stun!.untilCore/10}]);m.end=travelEnd(m);a.motion=m;markActorMotionSource297(m);}
}

/** Explosive health evolves a private record/stream so a capacity refusal
 * cannot leave clinical death or RNG committed without its required wave. */
function advanceExplosiveAnimalHealth256(w:World,a:WildAnimal,privateActor:boolean,thermal:AnimalThermalOpportunity466|undefined,fallout:ToxicFalloutExposure294|undefined,readCarrier:(id:number)=>ReturnType<typeof animalCarrier>,airOverage=0):void {
 const staged=privateActor||thermal!==undefined;
 const originalHealth=a.health,actualRng=w.rng,actualTick=w.tick,actualActors=w.wildlife?.animals,actorBefore=staged?JSON.stringify(a):undefined;
 if(privateActor&&(!actualActors?.includes(a)||!Object.isExtensible(a)||Reflect.ownKeys(a).some(k=>{const d=Object.getOwnPropertyDescriptor(a,k)!;return !('value'in d)||!d.writable||!d.configurable;})))throw Error('Toxic animal lacks its mutable actual original');
 const outcome=privateActor?structuredClone(a):a;
 const expire=()=>{if(outcome.stagger&&outcome.stagger.untilCore<=w.tick*10)delete outcome.stagger;if(outcome.sleepUntilCore!==undefined&&outcome.sleepUntilCore<=w.tick*10)delete outcome.sleepUntilCore;};
 // New thermal death may need a reserved explosion. Keep even timer cleanup
 // private/deferred until that reservation succeeds, preserving nested owners.
 if(!staged||privateActor)expire();
 if(a.state==='dead'||a.health?.death)return;
 let record=privateActor?(outcome.health??(fallout?createAnimalMedicalRecord256(w,a,Math.max(0,w.tick-1)):undefined)):a.health?structuredClone(a.health):a.food<=0?createAnimalMedicalRecord256(w,a,Math.max(0,w.tick-1)):undefined;if(!record&&!thermal)return;
 const lying=(!a.motion||a.motion.end<=w.tick)&&['sleeping','downed'].includes(a.state)&&!readCarrier(a.id),random={rng:w.rng};
 const bed=lying&&w.schemaVersion>=440?animalRestingSpot(w,a):undefined,bedFurniture=bed&&isAnimalFurnitureKind440(bed.kind)?bed:undefined;
 const conditionFrontier=record?localAnimalConditionFrontier256(w,a,record,()=>healthRandom(random)):undefined;
 if(record)advanceMedical(record,medicalElapsedTicks271(record,w.tick),{phase:a.id%60,toxicOwner:{id:a.id,spawned:!readCarrier(a.id),awake:a.state!=='sleeping'&&!a.stun},...(fallout?{toxicFallout294:fallout}:{}),cryptosleepSicknessSpawned:!readCarrier(a.id),posture:bedFurniture?'bed':lying?'ground':'standing',...(bedFurniture?{bedHealPerDay:4 as const,bedImmunityFactor:bedFurniture.kind==='animal-bed'?1.07 as const:1.05 as const}:{}),starving:a.food<=0,malnutritionRate:malnutritionRate(a.id),hunger:a.food/animalNutritionMax(a)*100,rest:a.rest*100,restingBonus:lying&&a.state==='sleeping',schemaVersion:w.schemaVersion,infectionSeed:(w.seed^Math.imul(a.id,0x9e3779b1))>>>0},()=>healthRandom(random),conditionFrontier);
 if(thermal)record=applyAnimalThermal466(w,a,record,thermal,()=>healthRandom(random));
 if(!record){if(staged&&!privateActor)expire();return;}
 const airBurned=airOverage>0&&!record.death,lordId=airBurned?a.hive?.lordId:undefined;
 if(airBurned)resolveAnimalAirBurn537(a,record,airOverage,()=>healthRandom(random));
 const core=isCorePhysicalSchema297(Number(w.schemaVersion))?effectiveCore297(w):w.tick*10;
 const death=planAnimalDeathExplosion256(w,a,record,core,thermal!==undefined);
 if(staged&&(w.tick!==actualTick||w.rng!==actualRng||w.wildlife?.animals!==actualActors||!actualActors?.includes(a)||a.health!==originalHealth||JSON.stringify(a)!==actorBefore))throw Error('Stale actual toxic animal outcome');
 commitToxicDeath256(record,()=>healthRandom(random));death.commit();
 if(privateActor){outcome.health=record;for(const key of Object.keys(a))if(!Object.hasOwn(outcome,key))delete (a as unknown as Record<string,unknown>)[key];Object.assign(a,outcome);}else a.health=record;
 if(staged&&!privateActor)expire();
 w.rng=random.rng;conditionFrontier?.commit();reconcileAnimalHealth(w,a);
 if(lordId!==null&&lordId!==undefined)receiveHiveMemo256(w,record.death?'pawn-lost':'heat-burn',core,lordId);
}
