import {artificialPartCovering} from './artificial-parts.ts';
import {clearOrganDecayWithin457} from './organ-decay-457.ts';
import type {BodyPart,BodyPartId} from './body-definition.ts';
import {medicalModel} from './body-model.ts';
import {reconcilePawnHealth} from './health.ts';
import {BLOOD_UNIT} from './injury-rules.ts';
import {injuryBleed,medicalBleedUnits} from './injury-state.ts';
import {insectColdStage534} from './insect-cold-534.ts';
import type {MedicalRecord} from './injury-types.ts';
import {addSchematicResearch391,researchCost,researchPrerequisite,RESEARCH_SCALE} from './research.ts';
import type {Pawn,World} from './types.ts';
import type {UltratechArtifact411} from './ultratech-artifacts-411.ts';
import {LUNG_ROT_SIDES632,LUNG_ROT_UNIT632,lungPart632,removeLungRotWithin632} from './lung-rot-state-632.ts';

type Cure411={priority:number;weight:number;apply():void};

/** HealthUtility.TryGetWorstHealthCondition, over the health domains the
 * simulation represents. The selector executes only on an explicit use. */
export function worstSerumCondition411(health:MedicalRecord):Cure411|undefined {
 if(health.death)return;
 let best:Cure411|undefined;
 const offer=(priority:number,weight:number,apply:()=>void)=>{
  if(!best||priority<best.priority||priority===best.priority&&weight>best.weight)best={priority,weight,apply};
 };
 const model=medicalModel(health);
 const coverage=(id:BodyPartId|undefined):number=>{
  if(!id)return 999;
  let fraction=1;
  for(let part:BodyPartId|null=id;part!==null;){
   const definition:BodyPart|undefined=model.byId[part];
   if(!definition)return 0;
   fraction*=definition.coverage;
   part=definition.parent;
  }
  return fraction;
 };
 const bleed=medicalBleedUnits(health);
 const urgentBleed=bleed>0&&(BLOOD_UNIT-health.bloodLoss)*60/bleed<2500;
 for(const wound of health.injuries){
  if(artificialPartCovering(health,wound.part))continue;
  const permanent=wound.scar?.pain!==undefined;
  const brain=wound.part==='brain',eye=wound.part==='left-eye'||wound.part==='right-eye';
  const amount=urgentBleed?injuryBleed(health,wound):0;
  const priority=amount>0?1:permanent&&brain?2:permanent&&eye?4:brain?8:permanent?11:12;
  offer(priority,amount||wound.severity,()=>{health.injuries=health.injuries.filter(w=>w!==wound);});
 }
 for(const missing of health.missing){
  if(artificialPartCovering(health,missing.part))continue;
  const size=coverage(missing.part);
  offer(size>=coverage('left-hand')?3:9,size,()=>{
   health.missing=health.missing.filter(m=>{
    for(let part:BodyPartId|null=m.part;part!==null;part=model.byId[part]?.parent??null)if(part===missing.part)return false;
    return true;
   });
  });
 }
 const infection=health.infections;
 for(const entry of infection?.cases??[]){
  if(infection!.immunity>=1_000_000_000)continue;
  const urgent=entry.severity>=800_000_000;
  offer(urgent?0:5,urgent?coverage(entry.part??undefined):entry.severity,()=>{infection!.cases=infection!.cases.filter(c=>c!==entry);});
 }
 if(health.flu?.severity&&health.flu.immunity<1_000_000_000){
  const severity=health.flu.severity;
  offer(severity>=800_000_000?0:5,severity>=800_000_000?999:severity,()=>{delete health.flu;});
 }
 for(const kind of ['malaria','plague','sleeping-sickness'] as const){
  const illness=health.immuneDiseases?.[kind];
  if(!illness?.severity||illness.immunity>=1_000_000_000)continue;
  offer(illness.severity>=800_000_000?0:5,illness.severity>=800_000_000?999:illness.severity,()=>{
   delete health.immuneDiseases![kind];
   if(!Object.keys(health.immuneDiseases!).length)delete health.immuneDiseases;
  });
 }
 for(const key of ['heatstroke','hypothermia','malnutrition'] as const){
  const amount=health[key];
  if(amount)offer(amount>=800_000_000?0:6,999,()=>{delete health[key];});
 }
 if(health.toxicBuildup?.severity)offer(health.toxicBuildup.severity>=800_000_000?0:6,999,()=>{delete health.toxicBuildup;});
 for(const entry of health.organDecay457??[])offer(entry.part==='heart'&&entry.severity>=.6?0:6,coverage(entry.part),()=>clearOrganDecayWithin457(health,entry.part));
 if(insectColdStage534(health.insectCold534)>0)offer(7,999,()=>{delete health.insectCold534;});
 for(const entry of health.animalAgeConditions?.cases??[]){
  const lethal=entry.kind==='HeartAttack',dangerous=lethal||entry.kind==='Carcinoma';
  offer(lethal?0:dangerous?6:7,coverage(entry.part??undefined),()=>{
   health.animalAgeConditions!.cases=health.animalAgeConditions!.cases.filter(c=>c!==entry);
  });
 }
 for(const ailment of health.ageAilments??[])offer(7,999,()=>{
  health.ageAilments=health.ageAilments!.filter(a=>a!==ailment);
  if(!health.ageAilments.length)delete health.ageAilments;
 });
 if(health.bloodLoss)offer(health.bloodLoss>=.8*BLOOD_UNIT?0:13,999,()=>{health.bloodLoss=0;});
 if(health.foodPoisoning?.severity)offer(7,999,()=>{delete health.foodPoisoning;});
 if(health.parasites306)offer(7,999,()=>{delete health.parasites306;});
 for(const side of LUNG_ROT_SIDES632){const rot=health.lungRot632?.[side];if(rot)offer(rot.severity>=.8*LUNG_ROT_UNIT632?0:6,coverage(lungPart632(side)),()=>removeLungRotWithin632(health,lungPart632(side)));}
 return best;
}

export function artifactUseReason411(world:World,pawn:Pawn,item:UltratechArtifact411):string|undefined {
 if(item==='healer-mech-serum')return pawn.health&&worstSerumCondition411(pawn.health)?undefined:'Aucune affection soignable.';
 return world.research?.project&&!researchPrerequisite(world,world.research.project)?undefined:'Choisissez une recherche à terminer.';
}

export function applyUltratechArtifact411(world:World,pawn:Pawn,item:UltratechArtifact411,notice:(message:string)=>void):boolean {
 if(item==='healer-mech-serum'){
  const cure=pawn.health&&worstSerumCondition411(pawn.health);
  if(!cure)return false;
  cure.apply();
  reconcilePawnHealth(world,pawn);
  notice(`${pawn.name} a utilisé un sérum de guérison.`);
  return true;
 }
 const project=world.research?.project;
 if(!project||artifactUseReason411(world,pawn,item))return false;
 addSchematicResearch391(world,project,researchCost(project)/RESEARCH_SCALE,notice);
 return world.research!.project===null;
}
