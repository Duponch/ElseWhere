import {actors352} from './letter-producers-352.ts';
import {sendLetter352} from './letters-352.ts';
import {noticed659,notices659} from './notices-659.ts';
import {animalMessageLabel606} from './animal-bonds.ts';
import {isAnimalSpecies256} from './animal-core-v256.ts';
import {INITIAL_ANIMAL_FACTS_256} from './initial-animal-data-256.ts';
import {createAnimalMedicalRecord256} from './animal-clinical-age-v256.ts';
import {tryApplyAnimalAgeCondition256} from './animal-birthday-application-256.ts';
import {animalClinicalRandom256} from './animal-condition-medical-frontier-256.ts';
import {animalConditionMtbEvent256} from './animal-age-condition-runtime-256.ts';
import {hasHumanConditionMind256} from './human-condition-mind-256.ts';
import {campaignLivingObservers} from './campaign-people.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import {isColonist} from './affiliation.ts';
import {HUMAN_LIFE_EXPECTANCY,HUMAN_YEAR_TICKS} from './human-age.ts';
import {VerseRand,hashCombineInt,stableStringHash} from './verse-rand.ts';
import type {AnimalAgeConditionKind256} from './animal-age-condition-data-256.ts';
import type {MedicalRecord} from './injury-types.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {Pawn,World} from './types.ts';

/* HediffGiverSetDef OrganicStandard, HediffGiver_RandomAgeCurved: the heart of
 * an old person or animal may fail by itself (schema 659). */

/** ageFractionMtbDaysCurve: share of the life expectancy, mean days. */
export const HEART_ATTACK_CURVE_659=[[.6,9999999],[.8,2500],[1,300]] as const;
/** minPlayerPopulation: a colony of one is spared. */
export const HEART_ATTACK_POPULATION_659=2;
/** OnIntervalPassed runs every 60 Core ticks: six local ones, one slot a person. */
const INTERVAL_CORE=60,SLOTS=6;

export function heartAttackMtbDays659(fraction:number):number {
  const curve=HEART_ATTACK_CURVE_659;
  if(fraction<=curve[0][0])return curve[0][1];
  for(let i=1;i<curve.length;i++){
    const [x1,y1]=curve[i-1]!,[x2,y2]=curve[i]!;
    if(fraction<=x2)return y1+(y2-y1)*(fraction-x1)/(x2-x1);
  }
  return curve.at(-1)![1];
}
const lifeExpectancies=new Map(Object.values(INITIAL_ANIMAL_FACTS_256).map(f=>[f.species as string,f.lifeExpectancy]));

/** Under six tenths of a life the mean time is ten million days: no draw. */
const OLD_HUMAN_TICKS=HEART_ATTACK_CURVE_659[0][0]*HUMAN_LIFE_EXPECTANCY*HUMAN_YEAR_TICKS;
export const oldHeart659=(p:Pawn):boolean=>!!p.age&&p.age.biologicalTicks>OLD_HUMAN_TICKS;

const draw659=(world:{readonly seed:number},id:number,core:number):VerseRand=>
  new VerseRand(hashCombineInt(hashCombineInt(world.seed,core),stableStringHash(`HeartAttack${id}`)));
const attacked=(world:{readonly seed:number},id:number,core:number,fraction:number):ReturnType<typeof animalClinicalRandom256>|undefined=>{
  const days=heartAttackMtbDays659(fraction),stream=draw659(world,id,core),random=animalClinicalRandom256(()=>Math.min(stream.value,1-2**-24));
  return animalConditionMtbEvent256(days,INTERVAL_CORE,random)?random:undefined;
};
const colonists=(world:World):number=>campaignLivingObservers(world).filter(({pawn})=>isColonist(pawn)&&!pawn.prisoner&&pawn.state!=='dead').length;

/** One health interval of a person, called just before their health tick, which
 * then settles the new state of the body. `true` when the attack struck. */
export function advanceHumanHeart659(world:Pick<World,'schemaVersion'|'seed'|'tick'>,patient:Pawn,population:()=>number):boolean {
  if(!notices659(world)||(world.tick+patient.id)%SLOTS!==0||!oldHeart659(patient)||patient.state==='dead'||patient.health?.death||!hasHumanConditionMind256(patient))return false;
  // The anatomy of the condition is that of a person born with Core's dossier.
  const record=patient.health;if(record?.humanHealthScale===undefined)return false;
  const fraction=Math.floor(patient.age!.biologicalTicks/HUMAN_YEAR_TICKS)/HUMAN_LIFE_EXPECTANCY,random=attacked(world,patient.id,world.tick*10,fraction);
  if(!random||(patient.faction??'colony')==='colony'&&population()<HEART_ATTACK_POPULATION_659)return false;
  return tryApplyAnimalAgeCondition256(record,'HeartAttack',random).status==='applied';
}

export function advanceAnimalHeart659(world:World,animal:WildAnimal):boolean {
  if(!notices659(world)||(world.tick+animal.id)%SLOTS!==0||animal.state==='dead'||animal.health?.death||!(animal as {wander?:unknown}).wander||!isAnimalSpecies256(animal.species))return false;
  const life=lifeExpectancies.get(animal.species);
  if(!life||animal.ageTicks<=HEART_ATTACK_CURVE_659[0][0]*life*HUMAN_YEAR_TICKS)return false;
  const random=attacked(world,animal.id,world.tick*10,Math.floor(animal.ageTicks/HUMAN_YEAR_TICKS)/life);
  if(!random||animal.domestic&&colonists(campaignAuthority(world))<HEART_ATTACK_POPULATION_659)return false;
  const record=animal.health??createAnimalMedicalRecord256(world,animal,Math.max(0,world.tick-1));
  if(tryApplyAnimalAgeCondition256(record,'HeartAttack',random).status!=='applied')return false;
  animal.health=record;
  if(animal.domestic)sendLetter352(world,{cls:'negative',title:`Crise cardiaque : ${animalMessageLabel606(animal)}`,
    text:`Le cœur de ${animalMessageLabel606(animal)} a lâché avec l’âge. Des soins répétés, sans attendre, peuvent encore passer la crise.`,targets:actors352([animal.id])});
  return true;
}

const LABELS:Readonly<Record<AnimalAgeConditionKind256,string>>={BadBack:'lumbago',Frail:'fragilité',Cataract:'cataracte',HearingLoss:'perte d’audition',Dementia:'démence',
  Alzheimers:'maladie d’Alzheimer',Asthma:'asthme',HeartArteryBlockage:'artères bouchées',Carcinoma:'carcinome',HeartAttack:'crise cardiaque'};
export const nextCondition659=(record:MedicalRecord|undefined):number=>record?.animalAgeConditions?.nextId??1;
/** HediffGiver.SendLetter: a condition that a giver has just produced, with
 * what caused it when another illness did. Compared around one health update. */
export function conditionNotice659(world:World,patient:Pawn,before:number,targets=actors352([patient.id])):void {
  const record=patient.health;
  if(!notices659(world)||!record||nextCondition659(record)<=before||!noticed659(patient))return;
  for(const c of record.animalAgeConditions?.cases??[]){
    if(c.id<before)continue;
    const cause=c.kind==='HeartAttack'&&record.animalAgeConditions!.cases.some(o=>o.kind==='HeartArteryBlockage')?LABELS.HeartArteryBlockage
      :(c.kind==='Dementia'||c.kind==='Carcinoma')&&record.toxicBuildup?'intoxication':undefined,label=LABELS[c.kind];
    sendLetter352(world,{cls:'negative',title:`${patient.name} : ${label}`,
      text:`${patient.name} souffre désormais d’une nouvelle affection : ${label}.${cause?` Elle vient d’un mal plus ancien : ${cause}.`:''}${c.kind==='HeartAttack'?' Sans soins répétés, une crise peut le tuer en quelques heures.':''}`,targets});
  }
}
/** The heart of an old person on a map or in a caravan, with its letter. */
export function ageHeart659(world:World,patient:Pawn,targets?:Parameters<typeof conditionNotice659>[3]):void {
  if(!oldHeart659(patient))return;
  const before=nextCondition659(patient.health);
  if(advanceHumanHeart659(world,patient,()=>colonists(campaignAuthority(world))))conditionNotice659(world,patient,before,targets);
}
