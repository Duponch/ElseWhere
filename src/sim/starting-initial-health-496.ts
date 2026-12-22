import {tribalStart655} from './scenario-start-655.ts';
import {ANIMAL_BIRTHDAY_KINDS_256,animalBirthdayChance256,animalConditionStage256} from './animal-age-condition-data-256.ts';
import {tryApplyAnimalAgeCondition256,simulateAnimalBirthdaySeverity256} from './animal-birthday-application-256.ts';
import {tendAnimalAgeCondition256} from './animal-age-condition-runtime-256.ts';
import {removeAnimalConditionsWithin256} from './animal-age-condition-state-256.ts';
import {artificialPartCovering} from './artificial-parts-rules.ts';
import type {ArtificialPartKind,ArtificialPartSite} from './artificial-parts-types.ts';
import {BODY_INDEX,type BodyPartId} from './body-definition.ts';
import {medicalModel} from './body-model.ts';
import type {ClassicScenarioSelection436} from './classic-start-436.ts';
import {HUMAN_CLINICAL_PART_FACTS_256} from './human-clinical-part-facts-256.ts';
import {HP_UNIT,isWithinPart,medicalPartInjuryRule,type InjuryKind,type ScarPain} from './injury-rules.ts';
import {assessMedical,createMedicalRecord,medicalStatus,partMissing,reconcileMedicalDeath,remainingPartHealth} from './injury-state.ts';
import type {Injury,MedicalRecord} from './injury-types.ts';
import {nativeHumanBiologicalCore256} from './native-human-identity-256.ts';
import {nativeHumanHealthScaleForCore256} from './native-human-clinical-scale-256.ts';
import {monoIntrospectiveSort} from './mono-sort.ts';
import {generateStartingAddictions447,type StartingChemical447} from './starting-addictions-447.ts';
import type {StartingBirthRandom447} from './starting-bio-traits-447.ts';
import {roundToInt} from './verse-rand.ts';
import type {Pawn} from './types.ts';

const f=Math.fround;
const humanParts=HUMAN_CLINICAL_PART_FACTS_256;
const amputable=new Set(['Finger','Toe']);
const frostable=new Set(['Ear','Nose','Hand','Finger','Foot','Toe']);

interface ScarTicket496 {part:BodyPartId;defId:string;coverage:number}
/** Anatomy order and float residuals are those of Human.AllParts. The body
 * model keeps the same public part identifiers used by clinical saves. */
const scars:readonly ScarTicket496[]=(()=>{
 const model=medicalModel({humanHealthScale:1}),absolute=new Map<BodyPartId,number>();
 return humanParts.flatMap(row=>{
  const subtree=row.parent===null?1:f(absolute.get(row.parent)!*f(row.coverage));
  absolute.set(row.id,subtree);
  let rest=f(1);
  for(const child of humanParts)if(child.parent===row.id)rest=f(rest-f(child.coverage));
  if(rest<=0||Math.abs(rest)<f(.00001))rest=0;
  const physical=model.byId[row.id],rule=medicalPartInjuryRule({humanHealthScale:1} as MedicalRecord,row.id);
  return physical.depth==='outside'&&(rule.scarFactor!==0||amputable.has(row.defId))
   ?[{part:row.id,defId:row.defId,coverage:f(subtree*rest)}]:[];
 });
})();
export const STARTING_OUTSIDE_SCARS_SCHEMA_516=516;
export const STARTING_CLINICAL_RESERVOIR_SCHEMA_520=520;
// BodyDef Human overrides Tongue to Inside. The historical medical model
// inherits its depth from the jaw and must keep that value for old births.
const outsideScars516=scars.filter(row=>row.defId!=='Tongue');
export const startingHumanScarTickets496=(version=496)=>version>=STARTING_OUTSIDE_SCARS_SCHEMA_516?outsideScars516:scars;

function chance(random:StartingBirthRandom447,probability:number):boolean {
 return probability>=1||probability>0&&random.value()<f(probability);
}
function pickWeighted<T>(pool:readonly T[],weight:(value:T)=>number,random:StartingBirthRandom447):T|undefined {
 if(!pool.length)return;
 if(pool.length===1)return pool[0];
 let total=0;
 for(const value of pool)total=f(total+f(weight(value)));
 const roll=f(random.value()*total);let cumulative=0;
 for(const value of pool){const amount=f(weight(value));if(amount>0){cumulative=f(cumulative+amount);if(cumulative>=roll)return value;}}
 throw Error('Starting health weighted draw exceeded its actual pool');
}

/** Anatomy and tech hediffs both use Where, so Core's weighted selection
 * walks an enumerable. The initial positive ticket owns no random draw. */
function pickClinicalTicket<T>(pool:readonly T[],weight:(value:T)=>number,random:StartingBirthRandom447,version:number):T|undefined {
 if(version<STARTING_CLINICAL_RESERVOIR_SCHEMA_520)return pickWeighted(pool,weight,random);
 let selected:T|undefined,total=0;
 for(const ticket of pool){
  const amount=f(weight(ticket)),combined=f(total+amount);
  if(total===0){if(amount>0)selected=ticket;}
  else if(random.float(0,combined)>=total)selected=ticket;
  total=combined;
 }
 return selected;
}
function pain(random:StartingBirthRandom447):ScarPain {
 const rows=[{value:0 as const,weight:.5},{value:1 as const,weight:.2},{value:3 as const,weight:.2},{value:6 as const,weight:.1}];
 return pickWeighted(rows,row=>row.weight,random)!.value;
}
function descendants(record:MedicalRecord,part:BodyPartId):BodyPartId[] {
 const model=medicalModel(record);
 return humanParts.filter(row=>isWithinPart(row.id,part,model)).map(row=>row.id);
}
function removeNaturalSubtree(record:MedicalRecord,part:BodyPartId):void {
 const model=medicalModel(record);
 record.injuries=record.injuries.filter(row=>!isWithinPart(row.part,part,model));
 record.missing=record.missing.filter(row=>!isWithinPart(row.part,part,model));
 removeAnimalConditionsWithin256(record,part,model);
}
/** Called for the REAL missing-part creation. The first constructor belongs
 * to the selected hediff, and descendant constructors run in body order. */
function commitMissing(record:MedicalRecord,part:BodyPartId,random:StartingBirthRandom447,rootAlreadyMade=false):void {
 const parts=descendants(record,part);
 for(let index=rootAlreadyMade?1:0;index<parts.length;index++)random.value();
 removeNaturalSubtree(record,part);
 record.missing.push({part,bornAt:record.tick,nonFresh:true});
}
function initialHealthChanged(record:MedicalRecord,random:StartingBirthRandom447):boolean {
 for(const condition of [...record.animalAgeConditions?.cases??[]]){
  if(condition.part!==null&&animalConditionStage256(condition.kind,condition.severity).destroyPart&&!partMissing(record,condition.part))commitMissing(record,condition.part,random);
 }
 reconcileMedicalDeath(record);
 return !record.death;
}

/** Original AgeInjuryUtility order. Every birthday trial runs even when its
 * probability is zero. Rand.Chance for an age-25 amputation gate consumes
 * no draw, including when no old injury was selected. */
export function generateStartingOldAge496(record:MedicalRecord,biologicalCore:number,random:StartingBirthRandom447,tryNotToKill=true,version=496):void {
 if(record.body!==undefined||record.humanHealthScale!==nativeHumanHealthScaleForCore256(biologicalCore)||record.ageAilments)throw Error('Initial Human health requires its actual native age and anatomy');
 const years=Math.floor(biologicalCore/3600000),floatYears=f(f(biologicalCore)/3600000);
 let count=0;
 for(let boundary=10;boundary<Math.min(years,120);boundary+=10)if(chance(random,.15))count++;
 const mayAmputate=chance(random,Math.max(0,Math.min(1,f(f(floatYears-13)/12))));
 const candidates=startingHumanScarTickets496(version);
 for(let index=0;index<count;index++){
  const selected=pickClinicalTicket(candidates.filter(row=>!partMissing(record,row.part)&&!artificialPartCovering(record,row.part)),row=>row.coverage,random,version);
  if(!selected)continue;
  const damage=random.integer(0,frostable.has(selected.defId)?5:4);
  const injuryKind:InjuryKind=medicalPartInjuryRule(record,selected.part).solid&&damage!==0?'crack':(['gunshot','scratch','bite','stab','frostbite'] as const)[damage]!;
  if(amputable.has(selected.defId)&&mayAmputate&&chance(random,.3)){
   random.value(); // MissingBodyPart.PostMake.
   const candidate={...record,injuries:[...record.injuries],missing:[...record.missing,{part:selected.part,bornAt:record.tick,nonFresh:true as const}]};
   if(tryNotToKill&&assessMedical(candidate).vitalFailure)continue;
   commitMissing(record,selected.part,random,true);initialHealthChanged(record,random);continue;
  }
  if(medicalPartInjuryRule(record,selected.part).scarFactor<=0)continue;
  random.value(); // Injury.PostMake.
  const severity=random.integer(2,7)*HP_UNIT;
  const injury:Injury={id:record.nextInjuryId,part:selected.part,kind:injuryKind,severity,bornAt:record.tick,scar:{threshold:severity,pain:pain(random)}};
  const candidate={...record,injuries:[...record.injuries,injury],missing:[...record.missing]};
  const lost=severity>=remainingPartHealth(record,selected.part)&&medicalModel(record).byId[selected.part].parent!==null;
  if(tryNotToKill&&lost){
   // WouldDie's temporary state owns its own missing constructors.
   for(const part of descendants(record,selected.part)){random.value();candidate.missing.push({part,bornAt:record.tick,nonFresh:true});}
  }
  const lethal=tryNotToKill&&assessMedical(candidate).vitalFailure;
  if(lethal)continue;
  record.nextInjuryId++;
  if(lost)commitMissing(record,selected.part,random);
  else record.injuries.push(injury);
  initialHealthChanged(record,random);
 }
 for(let year=1;year<years&&!record.death;year++)for(const kind of ANIMAL_BIRTHDAY_KINDS_256){
  if(!(random.value()<animalBirthdayChance256(kind,f(f(year)/80))))continue;
  const applied=tryApplyAnimalAgeCondition256(record,kind,random,()=>initialHealthChanged(record,random));
  if(applied.status==='blocked')throw Error('Initial Human birthday lost its native anatomy');
  if(applied.status==='applied')for(const condition of applied.added){
   if(record.death)break;
   simulateAnimalBirthdaySeverity256(condition,biologicalCore,year,random,tryNotToKill);
   initialHealthChanged(record,random);
  }
  if(record.death)break;
 }
}

interface TechPart496 {kind:ArtificialPartKind;sites:readonly ArtificialPartSite[]}
interface TechTicket496 {price:number;recipes:readonly TechPart496[];simple:boolean}
const prostheticPrice=(steel:number)=>{
 const raw=f(f(f(steel*f(1.9))+f(4*32))+f(15000*f(.0036)));
 return raw>200?f(roundToInt(f(raw/5))*5):raw;
};
/** Core-only Poor/Simple options in loaded ThingDef order. Empire implants
 * require Royalty. Each item contributes its actual silver weight. */
const techParts:readonly TechTicket496[]=[
 {price:f(1.2),simple:false,recipes:[{kind:'peg-leg',sites:['left-leg','right-leg']},{kind:'wooden-hand',sites:['left-hand','right-hand']},{kind:'wooden-foot',sites:['left-foot','right-foot']}]},
 {price:prostheticPrice(40),simple:true,recipes:[{kind:'prosthetic-leg',sites:['left-leg','right-leg']}]},
 {price:prostheticPrice(40),simple:true,recipes:[{kind:'prosthetic-arm',sites:['left-shoulder','right-shoulder']}]},
 {price:prostheticPrice(25),simple:true,recipes:[{kind:'simple-prosthetic-heart',sites:['heart']}]},
 {price:prostheticPrice(20),simple:true,recipes:[{kind:'cochlear-implant',sites:['left-ear','right-ear']}]},
];
function installBornPart(record:MedicalRecord,part:ArtificialPartSite,kind:ArtificialPartKind,random:StartingBirthRandom447):void {
 // Recipe restores the natural subtree before the added-part constructor.
 removeNaturalSubtree(record,part);
 record.artificialParts=record.artificialParts?.filter(row=>!isWithinPart(row.part,part,medicalModel(record)));
 random.value(); // Added part.PostMake.
 for(const descendant of descendants(record,part))if(descendant!==part)random.value();
 for(const row of humanParts)if(row.parent===part)record.missing.push({part:row.id,bornAt:record.tick,nonFresh:true});
 (record.artificialParts??=[]).push({part,kind,installedAt:record.tick});
 record.artificialParts.sort((a,b)=>BODY_INDEX[a.part]-BODY_INDEX[b.part]);
 initialHealthChanged(record,random);
}
export function generateStartingTechHealth496(record:MedicalRecord,scenario:ClassicScenarioSelection436,random:StartingBirthRandom447,pawnKind?:'Drifter',version=496):void {
 const tribe=tribalStart655(scenario),poorOnly=tribe||pawnKind==='Drifter',money=random.float(50,poorOnly?50:800);
 if(random.value()>f(pawnKind==='Drifter'?.15:tribe?.02:.03))return;
 const selected=pickClinicalTicket(techParts.filter(row=>row.price<=money&&(!poorOnly||!row.simple)),row=>row.price,random,version);
 if(!selected)return;
 const recipe=selected.recipes[random.integer(0,selected.recipes.length)]!;
 const model=medicalModel(record),sites=recipe.sites.filter(part=>{
  const parent=model.byId[part].parent;
  if(parent!==null&&partMissing(record,parent))return false;
  const added=record.artificialParts?.filter(row=>row.part===part)??[];
  const hasOther=record.injuries.some(row=>row.part===part)||record.animalAgeConditions?.cases.some(row=>row.part===part);
  if(added.length===1&&added[0]!.kind===recipe.kind&&!hasOther)return false;
  return !artificialPartCovering(record,part)||added.length>0;
 });
 if(sites.length)installBornPart(record,sites[random.integer(0,sites.length)]!,recipe.kind,random);
}

/** GenerateInitialHediffs for the four player requests. The caller has already
 * committed this person's native identity and relations. A reset discards the
 * rejected clinical attempt, retains the actual traits and consumes the same
 * ongoing stream for the next attempt. No birthday elapsed time is invented. */
export interface StartingInitialHealthOptions496 {
 version?:number;
 allowDeadAndDowned?:true;
 /** The PawnKind remains Colonist/Tribesperson for a generated parent. */
 factionTechLevel?:number|null;
 nonPlayer?:true;
 /** The book's real NonPlayer PawnKind; not the owning player's scenario. */
 pawnKind?:'Drifter';
 /** Transient hediff order of the accepted attempt, before gear generation. */
 onAddictions?:(chemicals:readonly StartingChemical447[])=>void;
}
export interface StartingInitialHealthResult496 {attempts:number;treatments:number}
export function generateStartingInitialHealth496(pawn:Pawn,scenario:ClassicScenarioSelection436,random:StartingBirthRandom447,options:StartingInitialHealthOptions496={}):StartingInitialHealthResult496 {
 const age=nativeHumanBiologicalCore256(pawn);
 if(pawn.health&&(pawn.health.injuries.length||pawn.health.missing.length||pawn.health.animalAgeConditions?.cases.length||pawn.health.ageAilments))throw Error('Initial health was already generated');
 const fresh=()=>Object.assign(createMedicalRecord(0),{humanHealthScale:nativeHumanHealthScaleForCore256(age)},pawn.traits?.includes('wimp')?{wimp362:true as const}:{});
 for(let attempt=0;attempt<=80;attempt++){
  const record=pawn.health=fresh();
  const addictions:StartingChemical447[]=[];
  generateStartingOldAge496(record,age,random,!options.allowDeadAndDowned,options.version);
  generateStartingTechHealth496(record,scenario,random,options.pawnKind,options.version);
  generateStartingAddictions447(pawn,scenario,random,options.factionTechLevel,chemical=>addictions.push(chemical),options.pawnKind);
  initialHealthChanged(record,random);
  if(record.death||options.allowDeadAndDowned||medicalStatus(record)!=='downed'){
   const treatments=options.nonPlayer&&!record.death?tendBornNonPlayer496(record,random):0;
   options.onAddictions?.(Object.freeze(addictions));
   return {attempts:attempt+1,treatments};
  }
 }
 pawn.health=fresh();
 options.onAddictions?.(Object.freeze([]));
 return {attempts:81,treatments:options.nonPlayer?tendBornNonPlayer496(pawn.health,random):0};
}

/** GenerateInitialHediffs gives nonplayer originals unmedicated tending
 * before its final state check. Every treatment owns a separate record count. */
export function tendBornNonPlayer496(record:MedicalRecord,random:StartingBirthRandom447):number {
 let treatments=0;
 while(!record.death){
  const ready=(record.animalAgeConditions?.cases??[]).filter(condition=>condition.tend&&condition.tend.ticksLeft<7500);
  if(!ready.length)return treatments;
  // Both represented initial chronic tendables have priority .025.
  monoIntrospectiveSort(ready,(a,b)=>b.severity-a.severity);
  const first=ready[0]!,batch=first.kind==='Asthma'?ready.filter(condition=>condition.kind===first.kind):[first];
  for(const condition of batch)if(!tendAnimalAgeCondition256(record,condition.id,f(f(.75)*f(.3)),f(.7),random))throw Error('Initial nonplayer treatment lost its condition');
  treatments++;
  initialHealthChanged(record,random);
 }
 return treatments;
}
