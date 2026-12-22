import {recordTale659} from './tales-659.ts';
import {markMessage659} from './messages-659.ts';
import {tamedTale659} from './tale-moments-659.ts';
import {appendInteraction407} from './history-407.ts';
import {incrementRecord652} from './pawn-records-652.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {formingCaravanAnimalIds566} from './forming-caravan-566.ts';
import {pileById,appendPileEntries,splicePileEntries} from './pile-identity-directory.ts';
import {animalLabel364,processReleaseWild364,releaseWildHolding364,type ReleaseWildTask364} from './execute-release-364.ts';
import {assignPileOwner} from './pile-index.ts';
import {releaseAnimalThermalRefuge288} from './animal-thermal-refuge-288.ts';
import {isSchema287OrLater} from './schema-compatibility-257.ts';
import {backgroundWorkRefusal} from './colonist-backgrounds.ts';
// Scaria remains a real illness even after actual ClearMind.

import {tameHiveInsect256} from './cave-hive-lifecycle-256.ts';
import {rollManhunterOnTameFail348} from './animal-manhunter-revenge-348.ts';
import {animalHandlingSkill256,tameWildnessFactor256,tameWildnessFactor315,trainWildnessFactor315,animalHandlingFood256} from './animal-domestic-v256.ts';
import {SCHEMA_593} from './schema-593.ts';
import {legacyInteractionFood593,legacyPet593,tamenessFades593,tamenessPeriod593} from './legacy-pets-593.ts';
import {isAnimalSpecies256} from './animal-core-v256.ts';
import {eggAllowedForPlayer256} from './animal-egg-permission-v256.ts';
import { allowedAreaServicesAllowed } from './allowed-area-services.ts';
import { allowedAreaAllows } from './allowed-area-state.ts';
import { workPriority } from './work-types.ts';
import { roundToInt } from './verse-rand.ts';
import { animalMessageLabel606, BOND_CHANCES_606, checkRespectedMasterBond606, generateNecessaryName606, tryDevelopBondRelation606 } from './animal-bonds.ts';
import { actualAnimalName256 } from './starting-pet-state-256.ts';
import { isColonist } from './affiliation.ts';
import { animalSpecies } from './animal-species.ts';
import { animalNutritionMax } from './animal-life.ts';
import type { AnimalHandlingTask, DomesticCommand } from './domestic-state.ts';
import { ingestFoodRisk } from './food-hygiene.ts';
import { healthRandom } from './health.ts';
import { useInspiration360 } from './inspirations-360.ts';
import { cancelHunting } from './hunting-state.ts';
import { medicalWorkRefusal, pawnBody } from './health-rules.ts';
import { ITEM_DEFINITIONS, type ItemId } from './items.ts';
import { reservedSource } from './materials.ts';
import type { NeedContext } from './needs.ts';
import { adjacent, routeToJob, type Reachability } from './pathfinding.ts';
import { copyPileCondition } from './pile-condition.ts';
import { learnSkill } from './skills.ts';
import { SCHEMA_VERSION, TICKS_PER_DAY, type Cell, type CommandResult, type Pawn, type World } from './types.ts';
import { animalBody } from './wildlife-health.ts';
import type { WildAnimal } from './wildlife-state.ts';
import { interruptWork } from './interrupted-cargo.ts';
import { releaseWork } from './work-release.ts';
import { leadingClaimIds,processLeading,processUnroping643, type LeadingTask } from './animal-leading.ts';
import type { UnropeTask643 } from './hitching-643.ts';
import { processProduct, productHandlerAvailable, productKind, type ProductTask } from './animal-products.ts';
import { processSlaughter,slaughterHolding,type SlaughterTask } from './animal-slaughter.ts';
import { animalClaimed } from './animal-rest-state.ts';
import {animalCare660} from './medical-defaults-660.ts';
import {advanceAnimalTraining282,ANIMAL_TRAINING_LABELS_282} from './animal-training-282.ts';
import {interruptAnimalHaul282} from './animal-hauling-282.ts';
import {animalTrainingLesson282,animalTrainingFood282,animalTrainingFeedUnits282,processAnimalTraining282,type AnimalTrainingTask282} from './animal-training-service-282.ts';
import {TRAINING_RESERVE_SCHEMA_533,hasTrainingFood533,processTrainingFoodPickup533,proposeTrainingFood533} from './animal-training-reserve-533.ts';

/** Core's 60,000-tick day is represented by 6,000 local ticks. */
export const TAME_COOLDOWN = TICKS_PER_DAY / 2;
export const TRAIN_COOLDOWN = TICKS_PER_DAY / 4;
export const TAMENESS_DECAY = TICKS_PER_DAY * 7.5;
export const MIN_HANDLING = 8;
export const handlingSkill = (species:WildAnimal['species']):number => animalHandlingSkill256(species)??(species==='dromedary'?2:species==='muffalo'?6:8);
export const canTameSpecies = (species:WildAnimal['species'],version:number=SCHEMA_VERSION):boolean => isAnimalSpecies256(species)||['hare','deer','gazelle','muffalo','dromedary'].includes(species)||legacyPet593(species,version);
const TALK_TICKS = 27;
const FINAL_TAME_TICKS = 35;
const FINAL_TRAIN_TICKS = 10;
const FOOD:ReadonlySet<ItemId> = new Set(['berries','rice','potato','corn','agave-fruit']);
/** Core interaction accepts foods through RawTasty, including Hay and Kibble.
 * All five local tameable species eat plants; both new foods have .05 nutrition.
 * From schema 593 the older profiles follow their own Core food flags. */
export const handlingFoodAllowed=(w:Pick<World,'schemaVersion'>,item:ItemId,a?:WildAnimal):boolean=>a&&w.schemaVersion>=256&&isAnimalSpecies256(a.species)?animalHandlingFood256(a,item)===true:a&&w.schemaVersion>=SCHEMA_593?legacyInteractionFood593(a.species,item,false):FOOD.has(item)||w.schemaVersion>=227&&(item==='hay'||item==='kibble');
/** Core's collection group excludes pure Plant food even when it is a pile. */
export const handlingFoodCollectable=(w:Pick<World,'schemaVersion'>,item:ItemId,a?:WildAnimal):boolean=>a&&w.schemaVersion>=256&&isAnimalSpecies256(a.species)?animalHandlingFood256(a,item)===true:a&&w.schemaVersion>=SCHEMA_593?legacyInteractionFood593(a.species,item,true):FOOD.has(item)||w.schemaVersion>=227&&item==='kibble';
/** FoodUtility.StackCountForNutrition(JobDriver_InteractAnimal.RequiredNutritionPerFeed,
 * nutrition): Max(RoundToInt(wanted / nutrition), 1) in single precision, with
 * wanted = Min(0.15 x the adult's maximum food, 0.3). */
export const handlingFeedUnits=(species:WildAnimal['species'],item:ItemId='berries'):number=>{
  const f=Math.fround,wanted=f(Math.min(f(f(.15)*f(animalSpecies(species).nutrition)),f(.3)));
  return Math.max(1,roundToInt(f(wanted/f(isAnimalSpecies256(species)?ITEM_DEFINITIONS[item].nutrition/100:.05))));
};
/** The ration rounded up, as before lot 606: a task already begun keeps it. */
export const legacyHandlingFeedUnits=(species:WildAnimal['species'],item:ItemId='berries'):number=>Math.max(1,Math.ceil(Math.min(.15*animalSpecies(species).nutrition,.3)/(isAnimalSpecies256(species)?ITEM_DEFINITIONS[item].nutrition/100:.05)));
/** One feed of a taming or maintenance task: the food picked up holds both
 * feeds, so a task keeps the ration it started with. */
export const handlingTaskFeedUnits=(task:Pick<AnimalHandlingTask,'step'|'quantity'>):number=>task.step<3?task.quantity/2:task.quantity;
const MAX_TAMENESS = 5;
/** All explicitly supported interaction foods have 0.05 nutrition per unit. */
export const HANDLING_FEED_TICKS=Math.ceil(TALK_TICKS*(ITEM_DEFINITIONS.berries.nutrition*10)/30);
/** From schema 593 a feed lasts as long as everything the animal is given (Core
 * StartFeedAnimal: 270 ticks x nutrition given / nutrition of one feed); before,
 * only its first unit counted, and a muffalo was fed in five ticks. */
export function handlingStepDuration(task:Pick<AnimalHandlingTask,'kind'|'step'>,species:WildAnimal['species']='hare',version:number=SCHEMA_VERSION,item:ItemId='berries',units:number=handlingFeedUnits(species,item)):number {
  const feedNutrition=Math.round(Math.min(.15*animalSpecies(species).nutrition,.3)*1000);
  const given=version>=SCHEMA_593?units*ITEM_DEFINITIONS[item].nutrition*10:ITEM_DEFINITIONS.berries.nutrition*10;
  return task.step===2||task.step===4?Math.ceil(TALK_TICKS*given/feedNutrition)
    :task.step===5?task.kind==='tame'?FINAL_TAME_TICKS:FINAL_TRAIN_TICKS:TALK_TICKS;
}

function animalAvailable(w:World,a:WildAnimal):boolean {
  return canTameSpecies(a.species,w.schemaVersion)&&!['dead','downed','sleeping','eating'].includes(a.state)
    &&!a.manhunter&&!a.confusion&&!a.stun&&!a.burning&&!a.flee&&!(a.health?.foodPoisoning?.vomit||a.health?.cryptosleepSickness?.vomit||a.health?.toxicBuildup?.vomit||a.health?.toxicBuildup?.vomitRequestedAt!==undefined);
}
function handlerAvailable(p:Pawn):boolean {
  const body=pawnBody(p).capacities;
  return isColonist(p)&&(workPriority(p,'handle')>0||p.animalHandling?.forced378===true&&!backgroundWorkRefusal(p,'handle'))&&!p.draft&&!p.mental?.crisis&&!p.flee&&!p.interruptedCargo
    &&!medicalWorkRefusal(p)&&body.talking>0&&body.hearing>0&&body.manipulation>0;
}
function trainableAt(w:World,a:WildAnimal):boolean {
  return !a.training&&tamenessFades593(a.species,w.schemaVersion)&&!!a.domestic&&a.domestic.tameness<MAX_TAMENESS
    &&w.tick-(a.domestic.lastTraining??a.domestic.since)>=TRAIN_COOLDOWN;
}
function tameableAt(w:World,a:WildAnimal,p:Pawn):boolean {
  return !!a.taming?.designated&&!a.domestic&&(p.skills.animals?.level??0)>=handlingSkill(a.species)
    &&w.tick-(a.taming.lastAttempt??-TAME_COOLDOWN)>=TAME_COOLDOWN;
}
export function animalHandlingClaimed(w:World,id:number):boolean {
  return animalClaimed(w,id);
}
/** Only physical contact freezes wildlife movement, not a distant reservation. */
export function animalHandlingHolding(w:World,id:number):boolean {
  // Both holds below need a pawn handling this very animal id: without one,
  // the answer is false, without looking the animal up among all wildlife.
  if(!w.pawns.some(p=>p.animalHandling?.animalId===id))return false;
  const a=w.wildlife?.animals.find(a=>a.id===id);
  if(a&&w.pawns.some(p=>slaughterHolding(w,p,a)))return true;
  if(a&&w.schemaVersion>=364&&w.pawns.some(p=>releaseWildHolding364(w,p,a)))return true;
  if(!a||!animalAvailable(w,a)||(a.motion?.end??0)>w.tick)return false;
  return w.pawns.some(p=>p.animalHandling?.animalId===id&&p.animalHandling.kind!=='lead'&&p.animalHandling.kind!=='slaughter'&&p.animalHandling.phase==='interact'
    &&allowedAreaAllows(w,p,a)&&p.moveCooldown===0&&adjacent(p,a)
    &&((p.animalHandling.kind==='milk'||p.animalHandling.kind==='shear')?productHandlerAvailable(p):handlerAvailable(p)));
}
export function handlingWanted(w:World,p:Pawn,animalId?:number):boolean {
  if(!handlerAvailable(p))return false;
  const reserve=w.schemaVersion>=TRAINING_RESERVE_SCHEMA_533;
  const forming=formingCaravanAnimalIds566(w);
  return !!w.wildlife?.animals.some(a=>(animalId===undefined||a.id===animalId)&&allowedAreaAllows(w,p,a)&&animalAvailable(w,a)&&!forming?.has(a.id)&&!animalClaimed(w,a.id,animalId===undefined?undefined:p.id)
    &&(animalTrainingLesson282(w,p,a,reserve)!==undefined||trainableAt(w,a)||tameableAt(w,a,p)));
}
export interface HandlingProposal { task:AnimalHandlingTask; path:Cell[]; target:Cell }
export function handlingProposal(w:World,p:Pawn,reach:Reachability,animalId?:number):HandlingProposal|undefined {
  if(!handlingWanted(w,p,animalId))return;
  const reserve=w.schemaVersion>=TRAINING_RESERVE_SCHEMA_533;
  const forming=formingCaravanAnimalIds566(w);
  const animals=w.wildlife!.animals.filter(a=>(animalId===undefined||a.id===animalId)&&allowedAreaAllows(w,p,a)&&animalAvailable(w,a)&&!forming?.has(a.id)&&!animalClaimed(w,a.id,animalId===undefined?undefined:p.id)
    &&(animalTrainingLesson282(w,p,a,reserve)!==undefined||trainableAt(w,a)||tameableAt(w,a,p)))
    .sort((a,b)=>(a.x-p.x)**2+(a.z-p.z)**2-((b.x-p.x)**2+(b.z-p.z)**2)||a.id-b.id);
  const sources=()=>w.piles.filter(i=>i.kind==='food'&&eggAllowedForPlayer256(i)&&(w.schemaVersion>=256||handlingFoodCollectable(w,i.item))&&i.owner.type==='ground'&&allowedAreaAllows(w,p,i.owner))
    .sort((a,b)=>(a.owner.type==='ground'?(a.owner.x-p.x)**2+(a.owner.z-p.z)**2:Infinity)
      -(b.owner.type==='ground'?(b.owner.x-p.x)**2+(b.owner.z-p.z)**2:Infinity)||a.id-b.id);
  let legacySources:ReturnType<typeof sources>|undefined;
  for(const a of animals) {
    const trainable=animalTrainingLesson282(w,p,a,reserve);

    // An inaccessible animal must not reserve food, a worker or its attempt.
    const approach=routeToJob(w,a,reach,false);if(!approach)continue;
    if(reserve&&trainable){
      if(!hasTrainingFood533(w,p,a)){
        const pickup=proposeTrainingFood533(w,p,a,reach);if(pickup)return pickup;
      }else if(animalTrainingLesson282(w,p,a)===trainable){
        return {task:{animalId:a.id,kind:'train',trainable,feedNutritionLeft533:0,sourcePileId:0,carryPileId:null,
          quantity:0,phase:'approach',step:0,progress:0},path:approach,target:a};
      }
      continue;
    }
    for(const pile of legacySources??=sources()) {
    if(pile.owner.type!=='ground'||Number(w.schemaVersion)>=378&&pile.forbidden||!(trainable?!pile.forbidden&&animalTrainingFood282(a,pile.item):handlingFoodCollectable(w,pile.item,a)))continue;
    const feedUnits=trainable?animalTrainingFeedUnits282(a,pile.item):handlingFeedUnits(a.species,pile.item),feeds=feedUnits*2;
    if(pile.quantity-reservedSource(w,pile.id)<feeds)continue;
    const path=routeToJob(w,pile.owner,reach,true);if(!path)continue;
    return {task:{animalId:a.id,kind:trainable?'train':a.domestic?'maintain':'tame',...(trainable?{trainable,feedUnits}:{}),sourcePileId:pile.id,carryPileId:null,
      quantity:feeds,phase:'pickup',step:0,progress:0},path,target:pile.owner};
    }
  }
}
export function startHandling(p:Pawn,proposal:HandlingProposal,w?:World):void {
  if(proposal.task.kind==='train'){
    const a=w?.wildlife?.animals.find(a=>a.id===proposal.task.animalId);
    if(!w||!a||animalTrainingLesson282(w,p,a)!==proposal.task.trainable)return;
    // Admission alone revokes a physical haul. A failed Near drop keeps the
    // original cargo in holding while this distinct human service proceeds.
    if(a.haul&&a.haul.phase!=='holding')interruptAnimalHaul282(w,a);
  }
  p.animalHandling=proposal.task;p.path=proposal.path;p.state=proposal.path.length?'moving':'working';p.planCooldown=0;
}
export function tameRefusal(_w:World,a:WildAnimal|undefined):string|undefined {
  return !a||a.state==='dead'?'Animal vivant introuvable.'
    :a.traderCarrier390?'Cet animal accompagne une caravane marchande.'
    :a.health?.scaria261?'Cet animal souffre de scaria et ne peut pas être apprivoisé.'
    :a.manhunter?'Cet animal est en rage.'
    :!canTameSpecies(a.species,_w.schemaVersion)||_w.schemaVersion<256&&isAnimalSpecies256(a.species)?'Cette espèce n’est pas apprivoisable ici.'
    :a.domestic?'Cet animal appartient déjà à la colonie.':undefined;
}
export function applyTaming(w:World,cmd:Extract<DomesticCommand,{type:'tame'}>):CommandResult {
  const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
  const a=w.wildlife?.animals.find(a=>a.id===cmd.animalId);
  if(!Number.isSafeInteger(cmd.animalId)||typeof cmd.enabled!=='boolean')return fail('Ordre d’apprivoisement invalide.');
  const refusal=tameRefusal(w,a);if(refusal)return fail(refusal);
  if(!a)return fail('Animal vivant introuvable.');
  if(cmd.enabled) {
    if(!a.taming)a.taming={designated:true};else a.taming.designated=true;
  } else {
    const worker=w.pawns.find(p=>p.animalHandling&&leadingClaimIds(p.animalHandling).includes(a.id));
    if(worker&&!releaseWork(w,worker))return fail('Impossible de déposer la nourriture portée.');
    if(a.taming)a.taming.designated=false;
  }
  for(const p of w.pawns)p.planCooldown=0;
  return {ok:true};
}
function capacityFactor(value:number,weight:number,allowedDefect:number):number {
  return Math.max(0,Math.min(1,1-weight*(1-Math.max(allowedDefect,Math.min(1,value)))));
}
/** Core PawnCapacityFactor.GetFactor with max 1, weighted as StatWorker does:
 * below 100 %, the allowed defect rescales InverseLerp(0, 1 - defect, value). */
export function coreCapacityFactor315(value:number,weight:number,allowedDefect:number):number {
  const rescaled=value<1&&allowedDefect!==0?Math.max(0,Math.min(1,value/(1-allowedDefect))):Math.min(1,value);
  return 1-weight*(1-Math.max(0,rescaled));
}
/** TameAnimalChance stat; from schema 315 it carries no extra factor: the
 * animal's wildness is applied separately by tameWildnessFactor315. */
export function tameChance(p:Pawn,version:number=SCHEMA_VERSION):number {
  const c=pawnBody(p).capacities,level=p.skills.animals?.level??0;
  if(version>=315)return Math.max(.01,(.04+.03*level)
    *coreCapacityFactor315(c.talking,.9,.2)*coreCapacityFactor315(c.hearing,.3,.05)*coreCapacityFactor315(c.manipulation,.5,.2));
  return Math.max(.01,(.04+.03*level)*.5
    *capacityFactor(c.talking,.9,.2)*capacityFactor(c.hearing,.3,.05)*capacityFactor(c.manipulation,.5,.2));
}
/** TrainAnimalChance stat; from schema 315 the wildness factor is applied
 * separately by trainWildnessFactor315 (the old literal .75 was the hare's). */
export function trainChance(p:Pawn,version:number=SCHEMA_VERSION):number {
  const c=pawnBody(p).capacities,level=p.skills.animals?.level??0;
  if(version>=315)return Math.max(.01,(.10+.05*level)
    *coreCapacityFactor315(c.talking,.7,.2)*coreCapacityFactor315(c.hearing,.3,.05)*coreCapacityFactor315(c.manipulation,.5,.2));
  return Math.max(.01,(.10+.05*level)*.75
    *capacityFactor(c.talking,.7,.2)*capacityFactor(c.hearing,.3,.05)*capacityFactor(c.manipulation,.5,.2));
}
function stillValid(w:World,p:Pawn,a:WildAnimal,task:AnimalHandlingTask):boolean {
  return handlerAvailable(p)&&(p.skills.animals?.level??0)>=handlingSkill(a.species)&&animalAvailable(w,a)&&
    (task.kind==='tame'?!!a.taming?.designated&&!a.domestic:(!!a.domestic&&a.domestic.tameness<MAX_TAMENESS))
    &&!animalClaimed(w,a.id,p.id);
}
function carried(w:World,p:Pawn,task:AnimalHandlingTask) {
  return w.piles.find(i=>i.id===task.carryPileId&&i.owner.type==='pawn'&&i.owner.pawnId===p.id
    &&i.kind==='food'&&eggAllowedForPlayer256(i)&&handlingFoodAllowed(w,i.item,w.wildlife?.animals.find(a=>a.id===task.animalId))&&i.quantity===task.quantity);
}
/** A wild animal joins the colony: the conversion of a successful taming,
 * also used by the schema 305 self-tame and farm animal incidents. */
export function adoptAsColonyAnimal(w:World,a:WildAnimal):void {
  delete a.exitAtCore382;
  delete a.herdMigration463;
  if(isSchema287OrLater(w.schemaVersion)){delete a.animalThermalRefuge288;delete a.animalMapAreas287;delete a.animalAreaReturn287;}tameHiveInsect256(w,a);a.domestic={since:w.tick,care:animalCare660(w),tameness:MAX_TAMENESS,nextDecay:w.tick+tamenessPeriod593(a.species,w.schemaVersion),lastTraining:w.tick,...(productKind(a)?{productFullness:0}:{})};
  delete a.taming;delete a.flee;delete a.threat;delete a.retaliation;
  if(w.hunting)w.hunting.targets=w.hunting.targets.filter(id=>id!==a.id);
  for(const hunter of w.pawns)if(hunter.hunting?.animalId===a.id){cancelHunting(hunter);hunter.path=[];hunter.state='idle';hunter.planCooldown=0;}
  // Pawn.SetFaction -> GenerateNecessaryName (schema 606).
  generateNecessaryName606(w,a);
}
function finish(w:World,p:Pawn,a:WildAnimal,task:AnimalHandlingTask,ctx:NeedContext):void {
  const skill=p.skills.animals;
  if(skill)learnSkill(skill,task.kind==='tame'?90_000:70_000,p);
  const v=w.schemaVersion;
  // Schema 360: an Inspired_Taming handler spends it and succeeds without a
  // draw (Core: chance 1, Rand.Chance(1) draws nothing).
  const success=task.kind==='tame'&&useInspiration360(w,p,'taming')||healthRandom(w)<(v>=315?(task.kind==='tame'?tameChance(p,v)*tameWildnessFactor315(a.species):trainChance(p,v)*trainWildnessFactor315(a.species))
    :task.kind==='tame'?tameChance(p,v)*tameWildnessFactor256(a.species):trainChance(p,v));
  if(task.kind==='tame') {
    if(success){
      // InteractionWorker_RecruitAttempt.DoRecruit: SetFaction names an unnamed
      // animal (MessageTameAndNameSuccess, else MessageTameSuccess), then the
      // tamer may bond with it (0.01).
      const named=Object.hasOwn(a,'startingPet'),before=animalMessageLabel606(a),before659=!a.domestic;
      adoptAsColonyAnimal(w,a);incrementRecord652(w,p,'AnimalsTamed');
      const name=named?undefined:actualAnimalName256(a);
      appendInteraction407(w,'TameAttempt',p,a,['Sentence_RecruitAttemptAccepted']);
      ctx.event(name?`${p.name} a apprivoisé ${before}. Nom donné : ${name}.`:`${p.name} a apprivoisé ${before}.`);
      markMessage659(w,'PositiveEvent',{kind:'actor',id:a.id});
      if(before659&&Number(w.schemaVersion)>=659)tamedTale659(w,p,a);
      tryDevelopBondRelation606(w,p,a,BOND_CHANCES_606.tame,message=>ctx.event(message));
    } else {
      appendInteraction407(w,'TameAttempt',p,a,['Sentence_RecruitAttemptRejected']);
      ctx.event(`${p.name} n’a pas réussi à apprivoiser ${animalSpecies(a.species).label} ${a.id}.`);
      // Schema 348: a failed attempt may enrage the wild animal (Core recruit attempt).
      rollManhunterOnTameFail348(w,a,p);
    }
  } else if(a.domestic) {
    appendInteraction407(w,'TrainAttempt',p,a);
    if(success)a.domestic.tameness=Math.min(MAX_TAMENESS,a.domestic.tameness+1);
    ctx.event(`${p.name} ${success?'a entretenu':'n’a pas amélioré'} la familiarité de ${animalMessageLabel606(a)}.`);
    if(success)recordTale659(w,'TrainedAnimal',[p,a],{detail:'Docilité'});
    // Toils_Interpersonal.TryTrain: a successful lesson, Tameness included (0.007).
    if(success)tryDevelopBondRelation606(w,p,a,BOND_CHANCES_606.training,message=>ctx.event(message));
  }
  if(!releaseWork(w,p))interruptWork(w,p);
}
interface HandlingContext extends NeedContext { candidates():Reachability|null; blocked():Uint8Array; searchWith?(grid:Uint8Array,goals:ReadonlySet<number>):Reachability|null }
export function processHandling(w:World,p:Pawn,ctx:HandlingContext):void {
  if(!allowedAreaServicesAllowed(w,p)){interruptWork(w,p);return;}
  const task=p.animalHandling;if(!task)return;
  if(task.kind==='gather-training-food'){
    const finish=()=>{if(!releaseWork(w,p))interruptWork(w,p);};
    if(!handlerAvailable(p)){finish();return;}
    processTrainingFoodPickup533(w,p,task,ctx,finish);return;
  }
  if(task.kind==='train'){processAnimalTraining282(w,p,task as AnimalTrainingTask282,ctx);return;}
  if(task.kind==='slaughter'){processSlaughter(w,p,task as SlaughterTask,ctx);return;}
  if(task.kind==='release'){processReleaseWild364(w,p,task as ReleaseWildTask364,ctx);return;}
  if(w.wildlife?.animals.some(a=>a.manhunter&&leadingClaimIds(task).includes(a.id))){interruptWork(w,p);return;}
  if(task.kind==='lead'){if(task.markerId===undefined){interruptWork(w,p);return;}processLeading(w,p,task as LeadingTask,ctx);return;}
  if(task.kind==='unrope643'){processUnroping643(w,p,task as UnropeTask643,ctx);return;}
  if(task.kind==='milk'||task.kind==='shear'){processProduct(w,p,task as ProductTask,ctx);return;}
  const a=w.wildlife?.animals.find(a=>a.id===task.animalId);
  if(!a||!stillValid(w,p,a,task)){interruptWork(w,p);return;}
  if(task.phase==='pickup') {
    const pile=pileById(w,task.sourcePileId);
    if(!pile||pile.owner.type!=='ground'||pile.kind!=='food'||!eggAllowedForPlayer256(pile)||!handlingFoodCollectable(w,pile.item,a)
      ||pile.quantity-reservedSource(w,pile.id,p.id)<task.quantity){interruptWork(w,p);return;}
    if(!adjacent(p,pile.owner)&&(p.x!==pile.owner.x||p.z!==pile.owner.z)){ctx.move(pile.owner,false);return;}
    if(pile.quantity===task.quantity){assignPileOwner(pile,{type:'pawn',pawnId:p.id});task.carryPileId=pile.id;}
    else {
      if(w.piles.length>=32768||!Number.isSafeInteger(w.nextId+1)){interruptWork(w,p);return;}
      markPileContentWrite379(pile).quantity-=task.quantity;task.carryPileId=w.nextId++;
      appendPileEntries(w.piles,{id:task.carryPileId,kind:'food',item:pile.item,quantity:task.quantity,
        owner:{type:'pawn',pawnId:p.id},...copyPileCondition(pile)});
    }
    task.phase='approach';p.path=[];p.state='moving';return;
  }
  const food=task.quantity>0?carried(w,p,task):undefined;
  if(task.quantity>0&&!food||task.quantity===0&&task.step!==5){interruptWork(w,p);return;}
  if(!adjacent(p,a)||(a.motion?.end??0)>w.tick||a.meal) {
    task.phase='approach';task.progress=0;
    if(!adjacent(p,a)){ctx.move(a,false);return;}
    p.path=[];p.state='idle';return;
  }
  releaseAnimalThermalRefuge288(w,a);task.phase='interact';p.path=[];p.state='working';
  if(task.kind==='tame'&&task.step===5&&task.progress===0&&a.taming
    &&(a.taming.lastAttempt===undefined||w.tick-a.taming.lastAttempt>=TAME_COOLDOWN))a.taming.lastAttempt=w.tick;
  if(task.kind==='maintain'&&task.step===5&&task.progress===0&&a.domestic
    &&w.tick-(a.domestic.lastTraining??a.domestic.since)>=TRAIN_COOLDOWN)a.domestic.lastTraining=w.tick;
  const feeding=task.step===2||task.step===4,final=task.step===5;
  const duration=handlingStepDuration(task,a.species,w.schemaVersion,food?.item,food?handlingTaskFeedUnits(task):undefined);
  if(++task.progress<duration)return;
  task.progress=0;
  if(feeding) {
    const consumed=food!;
    const foodRisk={item:consumed.item,...consumed.foodPoison?{foodPoison:{...consumed.foodPoison}}:{}} as const;
    const units=handlingTaskFeedUnits(task);
    markPileContentWrite379(consumed).quantity-=units;markPileContentWrite379(task).quantity-=units;
    if(!consumed.quantity){splicePileEntries(w.piles,w.piles.indexOf(consumed),1);task.carryPileId=null;}
    a.food=Math.min(animalNutritionMax(a),a.food+units*ITEM_DEFINITIONS[consumed.item].nutrition/100);
    ingestFoodRisk(w,a,foodRisk,false);
    if(a.state==='dead'||a.state==='downed'){interruptWork(w,p);return;}
  } else if(!final){
    // JobDriver_InteractAnimal.TalkToAnimal, told once it is complete.
    appendInteraction407(w,'AnimalChat',p,a);
    if(p.skills.animals)learnSkill(p.skills.animals,70_000,p);
  }
  task.step++;
  if(task.step===6)finish(w,p,a,task,ctx);
}
function bondMessage606(w:World,message:string):void {
  w.events.push({tick:w.tick,type:'need',message});
  if(w.events.length>80)w.events.splice(0,w.events.length-80);
}
function tamenessMessage593(w:World,a:WildAnimal,text:string):void {
  if(w.schemaVersion<SCHEMA_593)return;
  w.events.push({tick:w.tick,type:'need',message:`${animalLabel364(a)} ${text}`});
  if(w.events.length>80)w.events.splice(0,w.events.length-80);
}
/** Sparse caller: once per world tick, with no path or map scan. From schema 593
 * the player is told when an animal returns to the wild or forgets a learned
 * skill, and an overdue animal loses one step, not one per missed period (Core
 * TrainingTrackerTickRare counts again from now). */
export function advanceTameness(w:World):void {
  for(const a of w.wildlife?.animals??[]) {
    // Pawn_RelationsTracker.Tick_CheckDevelopBondRelation (schema 606).
    if(a.domestic){const master=a.training?.masterId??a.startingPet?.masterId;if(master!==undefined)checkRespectedMasterBond606(w,a,master,message=>bondMessage606(w,message));}
    if(a.training){
      const {becameWild,forgotten}=advanceAnimalTraining282(w,a);
      if(becameWild)tamenessMessage593(w,a,'est retourné à l’état sauvage.');
      else if(forgotten)tamenessMessage593(w,a,`a oublié « ${ANIMAL_TRAINING_LABELS_282[forgotten]} ».`);
      continue;
    }
    const d=a.domestic;if(!d||w.tick<d.nextDecay||a.state==='dead'||!tamenessFades593(a.species,w.schemaVersion))continue;
    while(a.domestic&&w.tick>=a.domestic.nextDecay) {
      a.domestic.tameness--;
      if(a.domestic.tameness<=0){if(isSchema287OrLater(w.schemaVersion)){delete a.animalThermalRefuge288;delete a.animalMapAreas287;delete a.animalAreaReturn287;}delete a.domestic;delete a.taming;tamenessMessage593(w,a,'est retourné à l’état sauvage.');break;}
      a.domestic.nextDecay=w.schemaVersion>=SCHEMA_593?w.tick+tamenessPeriod593(a.species,w.schemaVersion):a.domestic.nextDecay+TAMENESS_DECAY;
    }
  }
}
