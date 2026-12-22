import {illnessTales659} from './health-notices-659.ts';
import {rowDisabled655,scenarioFiring655,scenarioRules655} from './scenario-rules-655.ts';
import type {ScenarioIncident655} from './scenario-catalog-655.ts';
import {hasBionicPart383} from './artificial-parts-rules.ts';
import {acquireOrganDecay457,eligibleOrganDecayParts457} from './organ-decay-457.ts';
import {HUMAN_YEAR_TICKS} from './human-age.ts';
import { isPenoxycyline337,penoxycylineImmuneTo337 } from './penoxycyline-337.ts';
import {journalLetter352,actors352} from './letter-producers-352.ts';
import {storytellerIncidents347,isPhoebe382,isRandy629,diseaseIntervalFactor382,diseasesDisabled646} from './game-profile.ts';
import {BIOME_DISEASE_FACTS_256,biomeDiseaseChoice256,biomeDiseaseChoice655} from './biome-disease-facts-256.ts';
import { isPlayerPatient } from './affiliation.ts';
import { acquireFlu } from './flu-state.ts';
import { acquireImmuneDisease } from './immune-diseases-state.ts';
import { acquireParasite306,isParasites306,PARASITE_LABELS306,type ParasiteKind306 } from './parasites-306.ts';
import { acquireMechanite307,isMechanites307,MECHANITE_LABELS307,type MechaniteKind307 } from './mechanites-307.ts';
import {animalBodySize} from './animal-life.ts';
import {createAnimalMedicalRecord256} from './animal-clinical-age-v256.ts';
import {advanceAnimalHealth,reconcileAnimalHealth} from './wildlife-health.ts';
import type {WorldLandBiome} from './world-biome-selection.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type { AnimalImmuneDiseaseKind420,HumanImmuneDiseaseKind } from './immune-diseases-types.ts';
import { createMedicalRecord } from './injury-state.ts';
import { reconcilePawnHealth,updatePawnHealth } from './health.ts';
import { TICKS_PER_DAY,type Pawn,type World } from './types.ts';

/** One Core disease check is 1,000 Core ticks = 100 local ticks. Cassandra's
 * DiseaseHuman component is dormant until day nine. The biome MTB belongs to
 * the whole category, not to Flu alone. Unimplemented diseases consume their
 * selected opportunities instead of making the one implemented disease more
 * frequent. Adventure Story multiplies the biome MTB by 1.5. */
export const FLU_CHECK_INTERVAL=100;
/** Core skips a comp while DaysPassedSinceSettleFloat <= minDaysPassed: the first
 * check is one interval after day 9 (Cassandra), day 12 (Phoebe), and one
 * interval after the start for Randy (minDaysPassed 0). Before schema 629 the
 * Cassandra first check wrongly fell on day 9 itself. */
export const FLU_FIRST_CHECK=9*TICKS_PER_DAY+FLU_CHECK_INTERVAL;
export const fluFirstCheck382=(world:Pick<World,'gameProfile'>):number=>isPhoebe382(world)?12*TICKS_PER_DAY+FLU_CHECK_INTERVAL:isRandy629(world)?FLU_CHECK_INTERVAL:FLU_FIRST_CHECK;
/** The first check of a Cassandra save made before schema 629, which fell on day 9 itself; its calendar stays valid. */
export const FLU_LEGACY_FIRST_CHECK=9*TICKS_PER_DAY;
export const fluLegacyFirstCheck629=(world:Pick<World,'gameProfile'>):number=>fluFirstCheck382(world)===FLU_FIRST_CHECK?FLU_LEGACY_FIRST_CHECK:fluFirstCheck382(world);
const BIOMES={
  'temperate-forest':{mtbDays:50,humanWeight:470},
  'boreal-forest':{mtbDays:60,humanWeight:370},
  'arid-shrubland':{mtbDays:65,humanWeight:390},
  tundra:{mtbDays:80,humanWeight:330},
} as const;
const FLU_WEIGHT=100;

export interface FluIncidentCalendar {
  profile:'cassandra-flu-v1';
  /** xorshift32 independent of the world medical/combat random stream. */
  rng:number;
  nextCheck:number;
  checks:number;
  fluDraws:number;
  episodes:number;
  cases:number;
  /** V207 prospective extension; never shares the historical Flu victim RNG. */
  immuneDiseases?:ImmuneDiseaseIncidentCalendar;
  /** Core's independent DiseaseAnimal opportunity, absent in older saves. */
  animalRng420?:number;
}
export interface ImmuneDiseaseIncidentCalendar {
  adoptedAt:number;
  rng:number;
  draws:number;
  episodes:number;
  cases:number;
}

function random(state:{rng:number}):number {
  let n=state.rng;n^=n<<13;n^=n>>>17;n^=n<<5;state.rng=n>>>0;
  return state.rng/0x100000000;
}
function coreRound(value:number):number {
  const whole=Math.floor(value);
  return value-whole===.5?whole+(whole%2):Math.round(value);
}
/** Schema-free: an incident may strike a caravan instead of a map (Core
 * IIncidentTarget). Its view then names its own people and animals, whose
 * clinical clock belongs to the caravan (caravan-diseases-657.ts). */
export interface DiseaseTravellers657 {people:readonly Pawn[];animals:readonly WildAnimal[]}
const travellers657=new WeakMap<World,DiseaseTravellers657>();
export function strikeTravellers657(view:World,who:DiseaseTravellers657,strike:()=>void):void {travellers657.set(view,who);try{strike();}finally{travellers657.delete(view);}}
const refresh=(world:World,pawn:Pawn):void=>{if(!travellers657.has(world)&&pawn.health&&pawn.health.tick<world.tick)updatePawnHealth(world,pawn);};
const settle=(world:World,pawn:Pawn):void=>{if(!travellers657.has(world))reconcilePawnHealth(world,pawn);};
/** The letter of a caravan names its sick: they are on no map to look at. */
const sick=(world:World,ids:readonly number[])=>travellers657.has(world)?[]:actors352(ids);
function fluCandidates(world:World):Pawn[] {
  // Only spawned human owners participate. Starting pods, cryptosleep holders
  // and travellers keep their originals outside this active pawn collection.
  return (travellers657.get(world)?.people??world.pawns).filter(p=>p.state!=='dead'&&isPlayerPatient(p)&&!p.visitor&&!p.health?.body);
}
function emit(world:World,message:string):void {
  world.events.push({tick:world.tick,type:'need',message});
  if(world.events.length>80)world.events.splice(0,world.events.length-80);
}

/** Adopt prospectively. An old save never receives a retrospective roll, and
 * merely adding this state does not consume either RNG stream. */
export function adoptFluIncidents(world:World):void {
  if(!storytellerIncidents347(world)||world.fluIncidents)return;
  world.fluIncidents={profile:'cassandra-flu-v1',rng:((world.seed^0xf10a1270)>>>0)||1,
    nextCheck:Math.max(fluFirstCheck382(world),(Math.floor(world.tick/FLU_CHECK_INTERVAL)+1)*FLU_CHECK_INTERVAL),
    checks:0,fluDraws:0,episodes:0,cases:0};
}

/** Called only by the real advancing clock, never by load/create adoption. */
export function adoptImmuneDiseaseIncidents(world:World):void {
  const state=world.fluIncidents;
  if(world.schemaVersion<207||world.tick<1||!world.gameProfile||!state||state.immuneDiseases)return;
  state.immuneDiseases={adoptedAt:world.tick,rng:((world.seed^0x207d15ea)>>>0)||1,draws:0,episodes:0,cases:0};
}

/** Resolve only a selected Flu incident. Kept separate so focused tests can
 * cover a physical case without simulating the many disease-free days. */
export function resolveFluIncident(world:World,state:FluIncidentCalendar=world.fluIncidents!):number {
  if(!state)return 0;
  const candidates=fluCandidates(world);
  if(!candidates.length)return 0;
  const min=coreRound(candidates.length*.2),max=coreRound(candidates.length*.5);
  const requested=Math.max(1,min+Math.floor(random(state)*(max-min+1)));
  // A partial Fisher-Yates shuffle samples without favoring a pawn's stable
  // world-array position. The entire O(n) operation occurs only on an incident.
  let acquired=0;const names:string[]=[],ids352:number[]=[];
  for(let index=0;index<Math.min(requested,candidates.length);index++){
    const swap=index+Math.floor(random(state)*(candidates.length-index));
    [candidates[index],candidates[swap]]=[candidates[swap]!,candidates[index]!];
    const pawn=candidates[index]!;
    const flu=pawn.health?.flu;
    const immunity=flu?.immunity??0;
    const contractChance=flu?.severity?0:Math.max(0,1-immunity/600_000_000);
    if(random(state)>=contractChance)continue;
    refresh(world,pawn);
    if(pawn.state==='dead')continue;
    const record=pawn.health??=createMedicalRecord(world.tick);
    const luck=800_000+Math.floor(random(state)*400_001);
    if(!acquireFlu(record,luck))continue;
    settle(world,pawn);
    acquired++;names.push(pawn.name);ids352.push(pawn.id);
  }
  if(acquired){
    state.episodes++;state.cases+=acquired;
    emit(world,`Grippe : ${names.join(', ')} ${acquired===1?'est malade':'sont malades'}. Consultez Santé, organisez les soins et le repos au lit.`);
    journalLetter352(world,'negative','Grippe',sick(world,ids352));illnessTales659(world,ids352,'la grippe');
  }
  return acquired;
}

/** Core IncidentWorker_DiseaseAnimal: only the colony's spawned animals
 * enter the victim pool. Immunity remains specific to the selected Def. */
export function resolveAnimalImmuneDisease420(world:World,kind:AnimalImmuneDiseaseKind420,draw:()=>number):number {
  if(world.schemaVersion<420)return 0;
  const travelling=travellers657.get(world);
  const domestic=(travelling?.animals??world.wildlife?.animals??[]).filter(a=>(travelling||a.domestic)&&!a.health?.death&&a.state!=='dead');
  if(!domestic.length)return 0;
  // Core picks one race, weighted by the sum of its current body sizes.
  const races=new Map<typeof domestic[number]['species'],number>();
  let total=0;
  for(const a of domestic){
    const size=animalBodySize(a);
    races.set(a.species,(races.get(a.species)??0)+size);
    total+=size;
  }
  let ticket=draw()*total,race=domestic[0]!.species;
  for(const [species,weight] of races){
    race=species;ticket-=weight;if(ticket<0)break;
  }
  const candidates=domestic.filter(a=>a.species===race);
  const min=coreRound(candidates.length*.3),max=coreRound(candidates.length*.7);
  const count=Math.max(1,min+Math.floor(draw()*(max-min+1))),ids659:number[]=[];
  let acquired=0;
  for(let i=0;i<count;i++){
    const j=i+Math.floor(draw()*(candidates.length-i));
    [candidates[i],candidates[j]]=[candidates[j]!,candidates[i]!];
    const animal=candidates[i]!;
    if(!travelling&&animal.health&&animal.health.tick<world.tick)advanceAnimalHealth(world,animal);
    const previous=animal.health?.immuneDiseases?.[kind];
    if(animal.health?.death||previous?.severity||draw()>=Math.max(0,1-(previous?.immunity??0)/600_000_000))continue;
    const record=animal.health??=createAnimalMedicalRecord256(world,animal);
    if(acquireImmuneDisease(record,kind,1_000_000)){
      if(!travelling)reconcileAnimalHealth(world,animal);
      acquired++;ids659.push(animal.id);
    }
  }
  if(acquired){
    const label=kind==='animal-flu'?'Grippe animale':'Peste animale';
    emit(world,`${label} : ${acquired} ${acquired===1?'animal atteint':'animaux atteints'}.`);
    // The letter leads to the sick animals, as SendStandardLetter does.
    journalLetter352(world,'negative',label,sick(world,ids659));illnessTales659(world,ids659,kind==='animal-flu'?'la grippe':'la peste');
  }
  return acquired;
}

/** The existing DiseaseHuman opportunity selected one new implemented type.
 * Victim sampling/admission/luck consume only the prospective extension. */
export function resolveImmuneDiseaseIncident(world:World,kind:HumanImmuneDiseaseKind,
  state:ImmuneDiseaseIncidentCalendar|undefined=world.fluIncidents?.immuneDiseases):number {
  if(world.schemaVersion<207||!state||kind==='sleeping-sickness'&&Number(world.schemaVersion)<309)return 0;
  if(kind==='malaria'){
    const site=world.site;
    // The geographic selector already owns the resolved biome weights. Keep
    // its admission coherent without rewriting legacy calendars or rolls.
    const offered=site?.revision===3
      ?BIOME_DISEASE_FACTS_256[site.biome].diseases.some(d=>d.id==='Disease_Malaria'&&d.weight>0)
      :(site?.biome??'temperate-forest')==='temperate-forest';
    if(!offered&&!scenarioFiring655()&&!travellers657.has(world))return 0;
  }
  const candidates=fluCandidates(world);if(!candidates.length)return 0;
  const min=coreRound(candidates.length*.2),max=coreRound(candidates.length*.5);
  const requested=Math.min(99_999,Math.max(1,min+Math.floor(random(state)*(max-min+1))));
  let acquired=0;const names:string[]=[],ids352:number[]=[],blocked:string[]=[];
  for(let index=0;index<Math.min(requested,candidates.length);index++){
    const swap=index+Math.floor(random(state)*(candidates.length-index));
    [candidates[index],candidates[swap]]=[candidates[swap]!,candidates[index]!];
    const pawn=candidates[index]!,disease=pawn.health?.immuneDiseases?.[kind];
    // Schema 337: PenoxycylineHigh makes the contract chance 0 before any
    // other check (Core ImmunityHandler, immunity cause reported); the roll
    // is still drawn, as for an existing case, so the stream keeps its shape.
    const protectedNow=isPenoxycyline337(world.schemaVersion)&&penoxycylineImmuneTo337(pawn.health,world.tick,kind);
    const contractChance=disease?.severity||protectedNow?0:Math.max(0,1-(disease?.immunity??0)/600_000_000);
    if(random(state)>=contractChance){if(protectedNow)blocked.push(pawn.name);continue;}
    refresh(world,pawn);
    if(pawn.state==='dead')continue;
    const record=pawn.health??=createMedicalRecord(world.tick),luck=800_000+Math.floor(random(state)*400_001);
    if(!acquireImmuneDisease(record,kind,luck))continue;
    settle(world,pawn);acquired++;names.push(pawn.name);ids352.push(pawn.id);
  }
  if(acquired){
    state.episodes++;state.cases+=acquired;
    emit(world,`${kind==='malaria'?'Paludisme':kind==='plague'?'Peste':'Maladie du sommeil'} : ${names.join(', ')} ${acquired===1?'est malade':'sont malades'}. Consultez Santé, organisez les soins et le repos au lit.`);
    journalLetter352(world,'negative',kind==='malaria'?'Paludisme':kind==='plague'?'Peste':'Maladie du sommeil',sick(world,ids352));illnessTales659(world,ids352,kind==='malaria'?'le paludisme':kind==='plague'?'la peste':'la maladie du sommeil');
  }
  // Core adds the protected victims to the letter (LetterDisease_Blocked).
  if(blocked.length)emit(world,`${kind==='malaria'?'Paludisme':kind==='plague'?'Peste':'Maladie du sommeil'} bloqué par la pénoxycyline : ${blocked.join(', ')}.`);
  return acquired;
}

/** Schema 306: Core Disease_GutWorms / Disease_MuscleParasites. The victim
 * count comes from all candidates (20 to 50 %, at least one); victims are
 * then drawn among those who can catch it: not already infected and, for gut
 * worms, with a stomach. No immunity, so no contract roll. Uses the prospective
 * disease extension's random stream and counters. */
export function resolveParasiteIncident306(world:World,kind:ParasiteKind306,
  state:ImmuneDiseaseIncidentCalendar|undefined=world.fluIncidents?.immuneDiseases):number {
  if(!state||!isParasites306(Number(world.schemaVersion)))return 0;
  const all=fluCandidates(world);if(!all.length)return 0;
  const candidates=all.filter(p=>!p.health?.parasites306?.[kind]&&(kind!=='gut-worms'||!p.health?.missing.some(m=>m.part==='stomach'||m.part==='torso')&&!hasBionicPart383(p.health,'bionic-stomach')));
  if(!candidates.length)return 0;
  const min=coreRound(all.length*.2),max=coreRound(all.length*.5);
  const requested=Math.min(99_999,Math.max(1,min+Math.floor(random(state)*(max-min+1))));
  let acquired=0;const names:string[]=[],ids352:number[]=[];
  for(let index=0;index<Math.min(requested,candidates.length);index++){
    const swap=index+Math.floor(random(state)*(candidates.length-index));
    [candidates[index],candidates[swap]]=[candidates[swap]!,candidates[index]!];
    const pawn=candidates[index]!;
    refresh(world,pawn);
    if(pawn.state==='dead')continue;
    const record=pawn.health??=createMedicalRecord(world.tick);
    if(!acquireParasite306(record,kind))continue;
    settle(world,pawn);acquired++;names.push(pawn.name);ids352.push(pawn.id);
  }
  if(acquired){
    state.episodes++;state.cases+=acquired;
    emit(world,`${PARASITE_LABELS306[kind]} : ${names.join(', ')} ${acquired===1?'est atteint':'sont atteints'}. Consultez Santé : des soins répétés en viennent à bout.`);
    journalLetter352(world,'negative',PARASITE_LABELS306[kind],sick(world,ids352));illnessTales659(world,ids352,PARASITE_LABELS306[kind].toLocaleLowerCase('fr-FR'));
  }
  return acquired;
}

/** Schema 307: Core Disease_FibrousMechanites / Disease_SensoryMechanites,
 * on the whole body. Same victim count and draw as the parasites; one more
 * draw per victim fixes the 15 to 30 day lifetime. Without an immunity record
 * the contract chance is 1. */
export function resolveMechaniteIncident307(world:World,kind:MechaniteKind307,
  state:ImmuneDiseaseIncidentCalendar|undefined=world.fluIncidents?.immuneDiseases):number {
  if(!state||!isMechanites307(Number(world.schemaVersion)))return 0;
  const all=fluCandidates(world);if(!all.length)return 0;
  const candidates=all.filter(p=>!p.health?.mechanites307?.[kind]);if(!candidates.length)return 0;
  const min=coreRound(all.length*.2),max=coreRound(all.length*.5);
  const requested=Math.min(99_999,Math.max(1,min+Math.floor(random(state)*(max-min+1))));
  let acquired=0;const names:string[]=[],ids352:number[]=[];
  for(let index=0;index<Math.min(requested,candidates.length);index++){
    const swap=index+Math.floor(random(state)*(candidates.length-index));
    [candidates[index],candidates[swap]]=[candidates[swap]!,candidates[index]!];
    const pawn=candidates[index]!;
    refresh(world,pawn);
    if(pawn.state==='dead')continue;
    const record=pawn.health??=createMedicalRecord(world.tick);
    if(!acquireMechanite307(record,kind,random(state)))continue;
    settle(world,pawn);acquired++;names.push(pawn.name);ids352.push(pawn.id);
  }
  if(acquired){
    state.episodes++;state.cases+=acquired;
    emit(world,`${MECHANITE_LABELS307[kind]} : ${names.join(', ')} ${acquired===1?'est atteint':'sont atteints'}. Elles disparaissent seules en 15 à 30 jours ; des soins freinent leur progression.`);
    journalLetter352(world,'negative',MECHANITE_LABELS307[kind],sick(world,ids352));illnessTales659(world,ids352,MECHANITE_LABELS307[kind].toLocaleLowerCase('fr-FR'));
  }
  return acquired;
}

/** O(1) on 99/100 ticks and O(n) only when a disease opportunity is drawn.
 * Remaining unimplemented disease selections keep their original silent share.
 * The historical exponential category chance is a documented local adaptation. */
export function resolveOrganDecayIncident457(world:World,state=world.fluIncidents?.immuneDiseases):number {
  if(Number(world.schemaVersion)<457||!state)return 0;
  const candidates=fluCandidates(world).filter(p=>(!p.age||p.age.biologicalTicks>=3*HUMAN_YEAR_TICKS)&&eligibleOrganDecayParts457(p.health??createMedicalRecord(world.tick)).length);
  if(!candidates.length)return 0;
  const pawn=candidates[Math.floor(random(state)*candidates.length)]!;
  refresh(world,pawn);
  if(pawn.state==='dead')return 0;
  const record=pawn.health??=createMedicalRecord(world.tick);
  if(!acquireOrganDecay457(record,()=>random(state)))return 0;
  settle(world,pawn);state.episodes++;state.cases++;
  emit(world,`${pawn.name} souffre de dégénérescence d’un organe. Cette maladie ne se soigne pas : prévoyez un organe de remplacement.`);
  journalLetter352(world,'negative',`Dégénérescence d’un organe : ${pawn.name}`,sick(world,[pawn.id]));return 1;
}

/** Core DiseaseAnimal: flu or plague by the biome's commonality. */
export function resolveAnimalDisease657(world:World,habitat:string,stream:{rng:number}):void {
  const plagueWeight=habitat==='tundra'||habitat==='cold-bog'||habitat==='ice-sheet'||habitat==='sea-ice'||habitat==='desert'||habitat==='extreme-desert'?80:100;
  const picked=random(stream)*(100+plagueWeight)<100?'animal-flu' as const:'animal-plague' as const,other=picked==='animal-flu'?'animal-plague' as const:'animal-flu' as const;
  // Schema 655: a disease the scenario removed leaves its place to the other.
  const kind=!rowDisabled655(world,picked)?picked:!rowDisabled655(world,other)?other:undefined;
  if(kind)resolveAnimalImmuneDisease420(world,kind,()=>random(stream));
}
/** The disease a biome offers, minus those the scenario removed. */
export function drawBiomeDisease657(world:World,biome:WorldLandBiome,roll:number):string|undefined {
  const removed=scenarioRules655(world)?.incidents;
  return removed?.size?biomeDiseaseChoice655(biome,roll,id=>removed.has(id as ScenarioIncident655)):biomeDiseaseChoice256(biome,roll);
}
/** One disease of the biome's table, drawn on the calendar's own stream. */
export function resolveBiomeDisease657(world:World,selected:string|undefined,state:FluIncidentCalendar):void {
  if(selected==='Disease_Flu'){state.fluDraws++;resolveFluIncident(world,state);}
  else if(state.immuneDiseases&&(selected==='Disease_Plague'||selected==='Disease_Malaria')){state.immuneDiseases.draws++;resolveImmuneDiseaseIncident(world,selected==='Disease_Plague'?'plague':'malaria',state.immuneDiseases);}
  else if(state.immuneDiseases&&Number(world.schemaVersion)>=309&&selected==='Disease_SleepingSickness'){state.immuneDiseases.draws++;resolveImmuneDiseaseIncident(world,'sleeping-sickness',state.immuneDiseases);}
  else if(state.immuneDiseases&&isParasites306(Number(world.schemaVersion))&&(selected==='Disease_GutWorms'||selected==='Disease_MuscleParasites')){state.immuneDiseases.draws++;resolveParasiteIncident306(world,selected==='Disease_GutWorms'?'gut-worms':'muscle-parasites',state.immuneDiseases);}
  else if(state.immuneDiseases&&isMechanites307(Number(world.schemaVersion))&&(selected==='Disease_FibrousMechanites'||selected==='Disease_SensoryMechanites')){state.immuneDiseases.draws++;resolveMechaniteIncident307(world,selected==='Disease_FibrousMechanites'?'fibrous-mechanites':'sensory-mechanites',state.immuneDiseases);}
  else if(state.immuneDiseases&&Number(world.schemaVersion)>=457&&selected==='Disease_OrganDecay'){state.immuneDiseases.draws++;resolveOrganDecayIncident457(world,state.immuneDiseases);}
  // Another selected disease consumes its opportunity, as in the existing bounded implementation.
}

export function advanceFluIncidents(world:World):void {
  adoptImmuneDiseaseIncidents(world);
  const state=world.fluIncidents;if(!state||world.tick<state.nextCheck)return;
  // A calendar adopted before schema 629 may still wait for day 9 itself, which Core skips (DaysPassed <= 9).
  const first=fluFirstCheck382(world);
  if(world.tick<first){state.nextCheck=Math.max(state.nextCheck,first);return;}
  state.nextCheck=world.tick+FLU_CHECK_INTERVAL;
  // Schema 646: StorytellerComp_Disease draws nothing at diseaseIntervalFactor >= 100 (Custom).
  if(diseasesDisabled646(world))return;
  state.checks++;
  const site=world.site;
  const biome=site?.revision===3?BIOME_DISEASE_FACTS_256[site.biome]:BIOMES[site?.biome??'temperate-forest'];
  const mtbTicks=biome.mtbDays*diseaseIntervalFactor382(world)*TICKS_PER_DAY;
  const probability=-Math.expm1(-FLU_CHECK_INTERVAL/mtbTicks);
  if(world.schemaVersion>=420&&world.wildlife?.animals.length){
    const animalStream={rng:state.animalRng420??((world.seed^0x420ad5ea)>>>0||1)};
    if(random(animalStream)<probability){
      resolveAnimalDisease657(world,site?.biome??'temperate-forest',animalStream);
    }
    state.animalRng420=animalStream.rng;
  }
  if(random(state)>=probability)return;
  if(site?.revision===3){
    resolveBiomeDisease657(world,drawBiomeDisease657(world,site.biome,random(state)),state);
    // Other selected diseases consume their opportunity, as in the existing
    // bounded implementation. This does not claim a complete storyteller.
    return;
  }
  // Core chooses a weighted, currently usable disease after the category
  // event. These static human weights preserve category frequency; other
  // diseases have not yet been implemented or dynamically filtered here.
  const ticket=random(state)*biome.humanWeight,plagueCeiling=FLU_WEIGHT+((world.site?.biome==='tundra')?80:100);
  if(ticket>=FLU_WEIGHT){
    const extension=state.immuneDiseases;
    if(Number(world.schemaVersion)>=457&&extension&&ticket>=biome.humanWeight-10){extension.draws++;resolveOrganDecayIncident457(world,extension);return;}
    if(world.schemaVersion>=207&&extension&&(ticket<plagueCeiling||ticket<300&&(world.site?.biome??'temperate-forest')==='temperate-forest')){
      extension.draws++;
      resolveImmuneDiseaseIncident(world,ticket<plagueCeiling?'plague':'malaria',extension);
    }
    return;
  }
  state.fluDraws++;
  resolveFluIncident(world,state);
}
