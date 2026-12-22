import {actors352} from './letter-producers-352.ts';
import {sendLetter352,type LetterTarget352} from './letters-352.ts';
import {sendMessage659} from './messages-659.ts';
import {noticed659,notices659} from './notices-659.ts';
import {recordTale659} from './tales-659.ts';
import {HEAT_UNIT} from './heat-rules.ts';
import {medicalRestNeeded,treatmentTarget} from './care-rules.ts';
import {animalMessageLabel606} from './animal-bonds.ts';
import {actualAnimalName256} from './starting-pet-state-256.ts';
import {campaignLivingObservers} from './campaign-people.ts';
import type {MedicalRecord} from './injury-types.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {Pawn,World} from './types.ts';

/* Health letters, messages and tales of Core (schema 659): wounds that become
 * infected, new addictions, overdoses, recovery and what the weather or a
 * poison first shows. Everything is read where the change happens. */

/** HediffStage.becomeVisible: the first stage of heat, cold and poison stays
 * hidden under 4 %, the first stage of an overdose under half. */
export const VISIBLE_SEVERITY_659=.04,VISIBLE_OVERDOSE_659=.5;

/** Hediff.BecameVisible for WoundInfection (sendLetterWhenDiscovered): a letter
 * for a person, a NegativeHealthEvent message for an animal of the colony. */
export function infectionNotice659(world:World,patient:Pawn):void {
  if(!notices659(world)||!noticed659(patient))return;
  sendLetter352(world,{cls:'negative',title:`Infection : ${patient.name}`,
    text:`Une blessure de ${patient.name} s’est infectée. L’infection progresse tant que son corps ne l’a pas vaincue : du repos au lit et des soins réguliers, avec de bons médicaments, lui donnent le temps d’y parvenir.`,targets:actors352([patient.id])});
}
export function animalInfectionNotice659(world:World,animal:WildAnimal):void {
  if(notices659(world)&&animal.domestic)sendMessage659(world,'NegativeHealthEvent',`Une blessure s’est infectée : ${animalMessageLabel606(animal)}.`,actors352([animal.id])[0]);
}

/** Pawn_HealthTracker.HealthTick: the last wound closed, nothing left to tend
 * and no reason to stay in bed. Called only on a tick that closed a wound. */
export function recoveryNotice659(world:World,patient:Pawn):void {
  const record=patient.health;
  if(!notices659(world)||!record||record.death||!noticed659(patient)||record.injuries.some(i=>i.scar?.pain===undefined)
    ||treatmentTarget(patient)||medicalRestNeeded(patient))return;
  sendMessage659(world,'PositiveEvent',`${patient.name} est complètement rétabli.`,actors352([patient.id])[0]);
}
export function animalRecoveryNotice659(world:World,animal:WildAnimal):void {
  const record=animal.health;
  if(!notices659(world)||!animal.domestic||!record||record.death||animal.state==='downed'||record.bloodLoss>0||record.injuries.some(i=>i.scar?.pain===undefined)||record.infections?.cases.length)return;
  sendMessage659(world,'PositiveEvent',`${animalMessageLabel606(animal)} est complètement rétabli.`,actors352([animal.id])[0]);
}

/** The own name of a colony animal and the living person it is bonded to. */
export function bondOf659(world:World,animal:WildAnimal):{name?:string;master?:string} {
  const name=actualAnimalName256(animal),id=animal.startingPet?.bondedPawnId,person=id===undefined||id===null?undefined:campaignLivingObservers(world).find(slot=>slot.pawn.id===id)?.pawn;
  return {...name?{name}:{},...person&&person.state!=='dead'?{master:person.name}:{}};
}

/** HediffDef.taleOnVisible of ToxicBuildup. Severities on the scale 0 to 1. */
export function toxicRevealed659(world:World,patient:Pawn|WildAnimal,before:number,after:number):void {
  if(notices659(world)&&before<VISIBLE_SEVERITY_659&&after>=VISIBLE_SEVERITY_659)recordTale659(world,'ToxicityRevealed',[patient]);
}
/** The same for Heatstroke and Hypothermia, kept in heat units. */
export function thermalRevealed659(world:World,patient:Pawn|WildAnimal,heat:readonly [number,number],cold:readonly [number,number]):void {
  if(!notices659(world))return;
  const line=VISIBLE_SEVERITY_659*HEAT_UNIT;
  if(heat[0]<line&&heat[1]>=line)recordTale659(world,'HeatstrokeRevealed',[patient]);
  if(cold[0]<line&&cold[1]>=line)recordTale659(world,'HypothermiaRevealed',[patient]);
}

const CHEMICALS:Readonly<Record<string,string>>={alcohol:'alcool','go-juice':'go-juice',psychite:'psychite',smokeleaf:'fumefeuille','wake-up':'wake-up',luciferium:'luciférium'};
const chemical=(key:string):string=>CHEMICALS[key]??key;
export interface DrugMark659 {readonly addicted:readonly string[];readonly overdose:number;readonly high:number}
/** Read before the dose, so the notice compares two facts and draws nothing. */
export const drugMark659=(record:MedicalRecord|undefined):DrugMark659=>({
  addicted:[...record?.alcohol?.addiction?['alcohol']:[],...Object.keys(record?.drugs395?.addictions??{})],overdose:record?.drugs395?.overdose??0,high:record?.alcohol?.high??0,
});
export const DRUNK_659=.4;
/** CompDrug.PostIngested: a letter for a new addiction, a message for an
 * accidental overdose; and the letter of an overdose that becomes visible. */
export function drugNotice659(world:World,patient:Pawn,drug:string,before:DrugMark659,targets:readonly LetterTarget352[]=actors352([patient.id])):void {
  const record=patient.health;
  if(!notices659(world)||!record)return;
  const now=drugMark659(record),told=noticed659(patient);
  // AlcoholHigh, third stage (0.4): its tale, once per bout of drinking.
  if(before.high<DRUNK_659&&now.high>=DRUNK_659)recordTale659(world,'Drunk',[patient]);
  if(told)for(const key of now.addicted)if(!before.addicted.includes(key))sendLetter352(world,{cls:'negative',title:`Nouvelle dépendance : ${chemical(key)}`,
    text:`${patient.name} est désormais dépendant (${chemical(key)}). Sans nouvelle dose, le manque pèsera sur son humeur et sur son corps ; il faudra de longues semaines d’abstinence pour en guérir.`,targets});
  if(now.overdose<=before.overdose)return;
  // The accidental share always lands at 0.85 or above, from below 0.9.
  if(before.overdose<.9&&now.overdose>=.85&&now.overdose-before.overdose>.35&&(patient.faction??'colony')==='colony')
    sendMessage659(world,'NegativeHealthEvent',`${patient.name} fait une overdose accidentelle : ${drug.toLocaleLowerCase('fr-FR')}.`,targets[0]);
  if(told&&before.overdose<VISIBLE_OVERDOSE_659&&now.overdose>=VISIBLE_OVERDOSE_659)sendLetter352(world,{cls:'negative',title:`Overdose : ${patient.name}`,
    text:`${patient.name} a pris trop de drogue. Son état peut s’aggraver jusqu’à la mort si d’autres doses suivent ; le corps élimine l’excès avec le temps.`,targets});
}

/** IncidentWorker_Disease.ApplyToPawns: a tale for each new patient. */
export function illnessTales659(world:World,ids:readonly number[],label:string):void {
  if(!notices659(world))return;
  for(const id of ids){
    const patient=world.pawns.find(p=>p.id===id)??world.wildlife?.animals.find(a=>a.id===id);
    if(patient)recordTale659(world,'IllnessRevealed',[patient],{detail:label});
  }
}
