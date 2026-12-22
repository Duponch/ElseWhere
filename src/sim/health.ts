import {conditionNotice659,nextCondition659} from './age-heart-attack-659.ts';
import {downedTale659,killedTales659} from './combat-tales-659.ts';
import {infectionNotice659,recoveryNotice659,toxicRevealed659} from './health-notices-659.ts';
import {markMessage659} from './messages-659.ts';
import {noticed659} from './notices-659.ts';
import {noteTransition653} from './battle-log-653.ts';
import {noteDowned652,noteKill652} from './pawn-records-652.ts';
import {noteDownedGuilt613} from './guilt-613.ts';
import {noteAssistLoss489} from './assist-panic-489.ts';
import {isDoubleBedKind} from './bed-kinds.ts';
import {activatesDeathAcidifier418,burnAcidifierBody418,dissolveDeathAcidifierGear418} from './death-acidifier-418.ts';
import {superImmune361} from './traits.ts';
import {isPenoxycyline337} from './penoxycyline-337.ts';
import {deathLetter352} from './letter-producers-352.ts';
import {deathOnDownedChance320,deathOnDownedEligible320} from './population-intent-320.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {stopCapturedTravel297} from './movement.ts';
import {isSchema285OrLater} from './schema-compatibility-257.ts';
import {notifyKidnapLordHarm261} from './caravan-kidnap-lord-261.ts';
import {notifyBillWorkerUnavailable283} from './bill-worker-owners-283.ts';
import {cancelAlcoholSpatial265} from './alcohol-state-265.ts';
import {humanConditionMedicalFrontier256} from './human-condition-frontier-256.ts';
import {recoverHumanConfusion256} from './human-condition-mind-256.ts';
import {commitToxicDeath256,cancelToxicVomit256} from './toxic-buildup-256.ts';
import {toxicFalloutDue294,toxicFalloutExposure294,adoptFalloutClinicalMind294} from './toxic-fallout-dose-294.ts';
import {cancelCryptosleepVomit256} from './cryptosleep-sickness-256.ts';
import { notifyColonyLoss } from './colony-economy.ts';
import { finishMentalBreak } from './mental-state.ts';
import {commitWithdrawalMental398,startScariaBerserk421,withdrawalMentalPlan398} from './mental-break.ts';
import {catatonicRecovered} from './catatonic-breakdown.ts';
import {advanceScariaRecord261,commitScariaDeath261} from './animal-scaria-261.ts';
import type {MentalCrisis} from './mental-state.ts';
import type {Chemical395,WithdrawalMentalOffer398} from './drug-clinical-395.ts';
import { playerInfectionFactor,scariaRotChance347 } from './game-profile.ts';
import { resetTactics } from './tactics-state.ts';
import { carrierOf } from './rescue-state.ts';
import {keepLyingWhenUndowned596} from './undowned-lay-down-596.ts';
import { dropIncapacitatedEquipment } from './equipment-state.ts';
import type { BodyAssessment } from './body-capacities.ts';
import { advanceMedical } from './injury-evolution.ts';
import { addResolvedInjury,createMedicalRecord } from './injury-state.ts';
import { notifyVisitorDeath389 } from './visitor-hostility-384.ts';
import { equippedMedicalStatus402,pawnBody,medicallyStopped } from './health-rules.ts';
import { interruptWork,retryInterruptedCargo } from './interrupted-cargo.ts';
import type { BodyPartId } from './body-definition.ts';
import type { InjuryKind } from './injury-rules.ts';
import type { Pawn,World } from './types.ts';
import { malnutritionRate } from './malnutrition.ts';
import { humanAgeImmunityFactor } from './human-age.ts';
import { notifyPawnDeath } from './bereavement.ts';
import {markCorpseWornApparel284} from './apparel-provenance-284.ts';
import { currentMedicalBed,bedHealPerDay,bedImmunityFactor } from './hospital-medical-stats.ts';
import {coupleBed285} from './couple-bed-285.ts';
import {medicalCivilTick271,medicalElapsedTicks271} from './suspended-human-clock-271.ts';
import {televisionBedRest446} from './television-bed-state-446.ts';
import {dropIncapacitatedInventory577} from './incapacitation-drop-577.ts';
import {notifyMasterDraftChange580} from './draft-followers-580.ts';

export function healthRandom(world:Pick<World,'rng'>):number {let n=world.rng;n^=n<<13;n^=n>>>17;n^=n<<5;world.rng=n>>>0;return world.rng/0x100000000;}
function announce(world:World,message:string):void {world.events.push({tick:world.tick,type:'need',message});if(world.events.length>80)world.events.splice(0,world.events.length-80);}

/** Actions stop at this tick. A captured edge finishes as the fall's translation:
 * no new edge, work or ingestion is performed during it (documented 3D choice). */
/** `killerKey` (schema 583): the instigator of the blow being reconciled
 * (`pawn:<id>` for a human), read only if this call commits the death. */
export function reconcilePawnHealth(world:World,pawn:Pawn,body=pawnBody(pawn),externalViolence=false,retainTravellingCargo=false,visitorDeathSource?:'collapse'|'unaffiliated',killerKey?:string):void {
  if(!pawn.health)return;
  if(externalViolence)notifyKidnapLordHarm261(world,pawn);
  let status=equippedMedicalStatus402(world,pawn,body);
  // Core CheckForStateChange (schema 320): a non-colony humanlike downed by
  // external violence dies with the population-intent chance.
  if(externalViolence&&pawn.state!=='downed'&&pawn.state!=='dead'&&!pawn.health.death&&deathOnDownedEligible320(world,pawn)
    &&status==='downed'&&healthRandom(world)<deathOnDownedChance320(world)){
    pawn.health.death={tick:medicalCivilTick271(pawn.health),cause:'downed'};
    status='dead';
  }
  if(status==='dead'){
    commitToxicDeath256(pawn.health,()=>healthRandom(world));
    if(pawn.health.scaria261)commitScariaDeath261(pawn.health,scariaRotChance347(world)??0,()=>healthRandom(world));
  }
  if(status!=='mobile') {
    let dropInventory577:boolean|undefined;
    if(isCorePhysicalSchema297(Number(world.schemaVersion))&&pawn.state!==status)stopCapturedTravel297(world,pawn);
    if(pawn.state!==status||status==='dead'||!body.canBeAwake)cancelAlcoholSpatial265(pawn.health);
    cancelCryptosleepVomit256(pawn.health);if(pawn.state!==status||status==='dead'||!body.canBeAwake)cancelToxicVomit256(pawn.health);
    delete pawn.bombRefuge;
    if(pawn.mental?.crisis?.kind==='confused-wander')recoverHumanConfusion256(pawn);else finishMentalBreak(world,pawn,status!=='dead');
    // Schema 580: MakeDowned undrafts through Pawn_DraftController (followers notified).
    if(pawn.draft){delete pawn.draft;notifyMasterDraftChange580(world,pawn);}
    // Schema 649: death ends the crawl (crawl-649.ts).
    if(status==='dead'&&pawn.crawl649){if(pawn.crawl649.job!=='wait')pawn.path=[];delete pawn.crawl649;}
    delete pawn.draft;delete pawn.shooting;delete pawn.flee;delete pawn.melee;resetTactics(pawn);if(pawn.raid){pawn.raid.goal=null;delete pawn.raid.trash581;delete pawn.raid.sap638;}delete pawn.stun;delete pawn.combatDrugIngest574;
    if(pawn.state!==status) {
      notifyKidnapLordHarm261(world,pawn);
      if(status==='dead'||externalViolence)notifyColonyLoss(world,pawn,status==='dead'?'died':'downed');
      const wasSleeping=pawn.state==='sleeping';
      const coupled=pawn.coupleTask285,physicalCoupleBed=isSchema285OrLater(world.schemaVersion)&&coupled&&!carrierOf(world,pawn.id)?coupleBed285(world,pawn):undefined;
      const bed=pawn.need?.kind==='sleep'&&pawn.need.phase==='sleep'&&pawn.need.bedId!==null?pawn.need
        :world.schemaVersion>=446&&televisionBedRest446(pawn)?{kind:'sleep' as const,phase:'sleep' as const,...televisionBedRest446(pawn)!}
        :physicalCoupleBed&&coupled?{kind:'sleep' as const,phase:'sleep' as const,bedId:physicalCoupleBed.id,target:{x:pawn.x,z:pawn.z},
          ...coupled.roomRest?{roomRest:coupled.roomRest}:{},...coupled.medical?{medical:coupled.medical}:{}}:null;
      interruptWork(world,pawn,retainTravellingCargo);
      if(status==='downed'&&bed)pawn.need=bed;
      // Core MakeDowned keeps the inventory only in a bed; Kill always drops it.
      dropInventory577=status==='dead'||!bed;
      if(status==='downed'&&wasSleeping)pawn.medicalSleep=true;else delete pawn.medicalSleep;
      if(status==='downed'&&pawn.state!=='dead'){noteDownedGuilt613(world,pawn);noteDowned652(world,'human',killerKey);if(!carrierOf(world,pawn.id))downedTale659(world,pawn,killerKey);if(!carrierOf(world,pawn.id))noteTransition653(world,pawn,'downed',killerKey);}
      pawn.collapsePending=false;pawn.restZeroTicks=0;pawn.state=status;
        if(pawn.assist482!==undefined)noteAssistLoss489(world,pawn,status==='dead'?'killed':'incapped');
        if(status==='dead'){
          if(world.schemaVersion>=256){delete pawn.mapBed;pawn.bedId=null;delete pawn.bedSlot;}
        if(world.structures.some(b=>b.id===pawn.bedId&&(isDoubleBedKind(b.kind)||b.kind==='sleeping-spot'))||(world.packed??[]).some(pack=>pack.building.id===pawn.bedId&&isDoubleBedKind(pack.building.kind))){pawn.bedId=null;delete pawn.bedSlot;}
        if(activatesDeathAcidifier418(pawn,world.schemaVersion)){
          burnAcidifierBody418(pawn,()=>healthRandom(world));
          dissolveDeathAcidifierGear418(world,pawn);
        }
        markCorpseWornApparel284(world.piles,pawn,world.schemaVersion);
        if(pawn.visitor&&visitorDeathSource)notifyVisitorDeath389(world,pawn,visitorDeathSource);
        noteKill652(world,'human',killerKey);killedTales659(world,pawn,killerKey);if(!carrierOf(world,pawn.id))noteTransition653(world,pawn,'died',killerKey);
        delete pawn.surgeryRequest;notifyPawnDeath(world,pawn,killerKey);notifyBillWorkerUnavailable283(world,pawn.id);
      }
      announce(world,status==='dead'?`${pawn.name} est décédé.`:`${pawn.name} est à terre.`);
      if(status==='dead')deathLetter352(world,pawn);
    }
    dropIncapacitatedEquipment(world,pawn);
    if(dropInventory577)dropIncapacitatedInventory577(world,pawn,status==='dead');
    return;
  }
  if(pawn.state==='downed') {
    // Schema 596: a person lying in a bed keeps lying there (MakeUndowned).
    // Otherwise this releases the medical use of a bed; ordinary needs may
    // seek it again.
    if(pawn.crawl649){if(pawn.crawl649.job!=='wait')pawn.path=[];delete pawn.crawl649;}
    if(keepLyingWhenUndowned596(world,pawn)){pawn.planCooldown=0;pawn.needCooldown=0;}
    else {pawn.need=null;delete pawn.medicalSleep;pawn.state='idle';pawn.planCooldown=0;pawn.needCooldown=0;}
    announce(world,`${pawn.name} peut de nouveau se relever.`);
    if(noticed659(pawn))markMessage659(world,'PositiveEvent',{kind:'actor',id:pawn.id});
  }
  if((world.schemaVersion>=265&&pawn.need?.kind==='eat'&&pawn.need.alcoholReason!==undefined||isPenoxycyline337(world.schemaVersion)&&pawn.need?.kind==='eat'&&pawn.need.drugReason337!==undefined||world.schemaVersion>=383&&pawn.need?.kind==='eat'&&pawn.need.ambrosiaReason383!==undefined||world.schemaVersion>=395&&pawn.need?.kind==='eat'&&pawn.need.coreDrug395!==undefined)&&(body.capacities.eating<=0||body.capacities.manipulation<=0))interruptWork(world,pawn,retainTravellingCargo);
  if(body.capacities.manipulation===0&&(pawn.hunting||pawn.research||pawn.equipmentTask||pawn.jobId!==null||pawn.ward||pawn.feed||pawn.tend||pawn.surgery||pawn.rescue||pawn.animalRescue||pawn.haul||pawn.cooking||pawn.recreation.task?.activity==='chess'||pawn.orders.active!==null||pawn.orders.queue.length||pawn.priorityWork))interruptWork(world,pawn,retainTravellingCargo);
  if(body.capacities.manipulation===0)delete pawn.shooting;
  dropIncapacitatedEquipment(world,pawn);
}
export function updatePawnHealth(world:World,pawn:Pawn,retainTravellingCargo=false):BodyAssessment|undefined {
  if((pawn.cryptosleepHeldAt271!==undefined||pawn.shipCryptosleepHeldAt277!==undefined))return pawn.health?pawnBody(pawn):undefined;
  if(world.schemaVersion>=84&&pawn.hunger<=0&&pawn.state!=='dead')pawn.health??=createMedicalRecord(Math.max(0,world.tick-1));
  const fallout=toxicFalloutDue294(world)?toxicFalloutExposure294(world,pawn,!carrierOf(world,pawn.id),pawn.health?medicalCivilTick271(pawn.health):Math.max(0,world.tick-1)):undefined;
  let record=pawn.health;if(!record){if(!fallout)return;record=createMedicalRecord(Math.max(0,world.tick-1));}
  if(record.death){if(!carrierOf(world,pawn.id)&&pawn.moveCooldown===0)retryInterruptedCargo(world,pawn);return;}
  if(!record.death) {
    const restingCandidate=pawn.moveCooldown===0&&(pawn.state==='sleeping'||pawn.state==='resting'||pawn.state==='downed');
    const carried=restingCandidate&&!!carrierOf(world,pawn.id);
    const resting=restingCandidate&&!carried;
    // Awake couple activity still owns its physical bed posture: natural
    // healing and both immunity factors do not depend on gaining sleep rest.
    const coupleBed=isSchema285OrLater(world.schemaVersion)&&pawn.coupleTask285&&!carrierOf(world,pawn.id)?coupleBed285(world,pawn):undefined;
    const bed=coupleBed??(resting?currentMedicalBed(world,pawn,carried):undefined);
    const nextInfection=record.infections?.nextId??1,woundsBefore=record.injuries.length,toxicBefore=record.toxicBuildup?.severity??0,conditionsBefore=nextCondition659(record);
    const sky=pawn.moveCooldown===0&&pawn.state==='recreating'&&pawn.recreation.task?.activity==='skygaze'&&pawn.recreation.task.phase==='active';
    const actualPawn=fallout||record.toxicBuildup||(record.alcohol?.tolerance??0)>.45?pawn:undefined,actualRecord=pawn.health,actualRng=world.rng,actualTick=world.tick,actualActors=world.pawns;
    const actorBefore=actualPawn?JSON.stringify(actualPawn):undefined,privateRandom=actualPawn?{rng:world.rng}:undefined;
    if(actualPawn){
      if(!world.pawns.includes(actualPawn)||!Object.isExtensible(actualPawn)||Reflect.ownKeys(actualPawn).some(k=>{const d=Object.getOwnPropertyDescriptor(actualPawn,k)!;return !('value'in d)||!d.writable||!d.configurable;}))throw Error('Toxic clinical original is not a mutable actual map owner');
      pawn=structuredClone(actualPawn);record=pawn.health??=record;
      if(fallout)adoptFalloutClinicalMind294(pawn,world.schemaVersion,fallout);
    }
    const medicalDraw=privateRandom?()=>healthRandom(privateRandom):()=>healthRandom(world);
    const conditionFrontier=humanConditionMedicalFrontier256(pawn,record,world.tick,medicalDraw,{kind:'map',world},actualPawn);
    let withdrawal:{crisis:MentalCrisis;chemical:Chemical395}|undefined;
    const withdrawalMental398:WithdrawalMentalOffer398|undefined=world.schemaVersion>=398&&record.drugs395?.addictions&&!pawn.mental?.crisis?
      (kind,chemical)=>{
        const crisis=withdrawalMentalPlan398(world,pawn,kind,medicalDraw);
        if(!crisis)return false;
        withdrawal={crisis,chemical};return true;
      }:undefined;
    advanceMedical(record,medicalElapsedTicks271(record,world.tick),{civilTick:world.tick,phase:pawn.id%60,alcoholOwner:{id:pawn.id,spawned:!carrierOf(world,pawn.id),awake:pawn.state!=='sleeping'&&!pawn.medicalSleep&&!pawn.stun,inMentalState:!!pawn.mental?.crisis},toxicOwner:{id:pawn.id,spawned:!carrierOf(world,pawn.id),awake:pawn.state!=='sleeping'&&!pawn.medicalSleep&&!pawn.stun},...(fallout?{toxicFallout294:fallout}:{}),cryptosleepSicknessSpawned:!carrierOf(world,pawn.id),posture:bed?'bed':resting?'ground':'standing',starving:pawn.hunger<=0,malnutritionRate:world.schemaVersion>=84?malnutritionRate(pawn.id):undefined,infectionChanceFactor:playerInfectionFactor(world,pawn),
      withdrawalMental398,hunger:pawn.hunger,rest:pawn.rest,restingBonus:!!bed||resting&&pawn.state!=='downed'||sky,schemaVersion:world.schemaVersion,infectionSeed:(world.seed^Math.imul(pawn.id,0x9e3779b1))>>>0,
      ageImmunityFactor:humanAgeImmunityFactor(pawn.age),...superImmune361(pawn),catatonicRecovered600:()=>catatonicRecovered(world,pawn),...(bed?{bedHealPerDay:bedHealPerDay(bed),bedImmunityFactor:bedImmunityFactor(bed,world)}:{})},medicalDraw,conditionFrontier);
    if(actualPawn){
      if(world.tick!==actualTick||world.rng!==actualRng||world.pawns!==actualActors||!world.pawns.includes(actualPawn)||actualPawn.health!==actualRecord||JSON.stringify(actualPawn)!==actorBefore)throw Error('Stale actual toxic clinical owner');
      commitToxicDeath256(record,medicalDraw);
      for(const key of Object.keys(actualPawn))if(!Object.hasOwn(pawn,key))delete (actualPawn as unknown as Record<string,unknown>)[key];
      Object.assign(actualPawn,pawn);world.rng=privateRandom!.rng;pawn=actualPawn;
    }
    conditionFrontier?.commit();
    if(record.scaria261&&!record.death){
      if(!pawn.mental?.crisis&&equippedMedicalStatus402(world,pawn)==='mobile')startScariaBerserk421(world,pawn);
      const crisis=pawn.mental?.crisis;
      advanceScariaRecord261(record,world.tick*10,crisis?.kind==='berserk'&&crisis.scaria421===true);
    }
    if(withdrawal&&!record.death&&equippedMedicalStatus402(world,pawn)==='mobile')commitWithdrawalMental398(world,pawn,withdrawal.crisis,withdrawal.chemical);
    for(const infection of record.infections?.cases??[])if(infection.id>=nextInfection)announce(world,`${pawn.name} souffre d’une infection : consultez Santé et organisez des soins réguliers.`);
    // Schema 659: Hediff.BecameVisible and HealthTick, on the change only.
    if((record.infections?.nextId??1)>nextInfection)infectionNotice659(world,pawn);
    if(record.injuries.length<woundsBefore)recoveryNotice659(world,pawn);
    if(nextCondition659(record)>conditionsBefore)conditionNotice659(world,pawn,conditionsBefore);
    if(record.toxicBuildup)toxicRevealed659(world,pawn,toxicBefore,record.toxicBuildup.severity);
  }
  const body=pawnBody(pawn);reconcilePawnHealth(world,pawn,body,false,retainTravellingCargo);
  if(medicallyStopped(pawn)&&!carrierOf(world,pawn.id)&&pawn.moveCooldown===0)retryInterruptedCargo(world,pawn);
  return body;
}
/** Called by a damage producer after it has resolved hit selection/protection. */
export function injurePawn(world:World,pawn:Pawn,part:BodyPartId,kind:InjuryKind,severity:number):void {
  if(pawn.state==='dead')return;
  if(!pawn.health||medicalCivilTick271(pawn.health)<world.tick)updatePawnHealth(world,pawn);
  if(pawn.health?.death)return;
  pawn.health??=createMedicalRecord(world.tick);
  addResolvedInjury(pawn.health,part,kind,severity,()=>healthRandom(world));
  reconcilePawnHealth(world,pawn,undefined,true);
}
