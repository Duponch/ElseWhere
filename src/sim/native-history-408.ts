import {isColonist} from './affiliation.ts';
import {isConstruction} from './construction-rules.ts';
import {groupPawnInterval256} from './group-core-cadence-256.ts';
import {HISTORY_SERIES_407,type HistorySeriesKind407} from './history-core-defs-407.ts';
import {emptyHistory407,HISTORY_SAMPLE_LIMIT_407,type HistorySeries407} from './history-407.ts';
import {countersFor652,recordIndex652,type RecordDef652} from './pawn-records-652.ts';
import {populationAdaptDays320,populationIntent320} from './population-intent-320.ts';
import {isRoofed} from './roof-rules.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import type {Pawn,World} from './types.ts';

/** Pawn_RecordsTracker's confirmed 80-Core-tick sample, via the existing
 * local human lifecycle. A removed actor's actual counters remain archived. */
export function advancePawnRecords408(world:World,pawn:Pawn):void {
  if(world.schemaVersion<408||pawn.state==='dead'||pawn.cryptosleepHeldAt271!==undefined
    ||pawn.shipCryptosleepHeldAt277!==undefined||!groupPawnInterval256(pawn.id,world.tick*10,80,10))return;
  const root=campaignAuthority(world),history=root.history407??=emptyHistory407(0),values=countersFor652(history,pawn.id);
  if(!values)return;
  const time=(def:RecordDef652)=>{const i=recordIndex652(def);values[i]=Math.fround(values[i]!+80);};
  if(isColonist(pawn)&&!pawn.prisoner)time(pawn.assist482===undefined?'TimeAsColonistOrColonyAnimal':'TimeAsQuestLodger');
  if(pawn.prisoner)time('TimeAsPrisoner');
  if(pawn.need?.kind==='sleep'&&pawn.need.bedId!==undefined&&(pawn.state==='sleeping'||pawn.medicalSleep)){
    time('TimeInBed');if(pawn.need.medical)time('TimeInBedForMedicalReasons');
  }
  if(pawn.state==='downed')time('TimeDowned');
  if(pawn.need?.kind==='eat')time('TimeGettingFood');
  if(pawn.recreation.task)time('TimeGettingJoy');
  if(isRoofed(world,pawn.x+pawn.z*world.width))time('TimeUnderRoof');
  if(pawn.draft)time('TimeDrafted');
  if(pawn.burning)time('TimeOnFire');
  if(pawn.mental?.crisis||pawn.social?.fight)time('TimeInMentalState');
  // RecordWorker_TimeHauling: something in the hands (Pawn_CarryTracker).
  if(pawn.haul?.phase==='deliver'||pawn.burial?.phase==='carry'||pawn.rescue?.phase==='carry')time('TimeHauling');
  // measuredTimeJobs: Slaughter, Milk, Shear, Tame, Train.
  if(pawn.animalHandling&&!['lead','release','unrope643'].includes(pawn.animalHandling.kind))time('TimeHandlingAnimals');
  if(pawn.firefighting||pawn.burning?.phase==='extinguish')time('TimeFirefighting');
  // PrisonerAttemptRecruit, PrisonerExecution, the two walks to a bed, ReleasePrisoner.
  if(pawn.ward&&pawn.ward.kind!=='food'||pawn.rescue&&(pawn.rescue.release||world.pawns.find(p=>p.id===pawn.rescue!.patientId)?.prisoner))time('TimeWardening');
  if(pawn.hunting)time('TimeHunting');
  if(pawn.tend||pawn.feed||pawn.animalCare||pawn.animalFeed)time('TimeTreatingAndFeeding');
  if(pawn.research)time('TimeResearching');
  if(pawn.cleaning)time('TimeCleaning');
  const job=pawn.jobId===null?undefined:world.jobs.find(j=>j.id===pawn.jobId);
  if(!job)return;
  if(job.kind==='mine')time('TimeMining');
  else if(job.kind==='sow'||job.kind==='harvest'||job.kind==='cut'||job.kind==='chop')time('TimeSowingAndHarvesting');
  else if(job.kind==='repair')time('TimeRepairing');
  else if(job.kind==='deconstruct'||job.kind==='uninstall'||isConstruction(job)&&job.kind!=='install')time('TimeConstructing');
}

export function seriesTick408(series:HistorySeries407,index:number):number {
  const first=series.firstCore408??0,interval=HISTORY_SERIES_407[series.def].interval;
  return index===0?first:(Math.floor(first/interval)+index)*interval;
}

/** Reuse the already sampled wealth and adaptation. Only a real home map
 * supplies new values, so no fictitious points are filled in during load. */
export function advanceHistoryGraphs408(world:World):void {
  if(world.schemaVersion<408||!world.economy)return;
  const core=world.tick*10,existing=world.history407;
  if(existing?.series.length&&core%30000!==0)return;
  if(campaignAuthority(world)!==world)return;
  const history=existing??(world.history407=emptyHistory407(0));
  const {wealth,adaptationDays}=world.economy;
  const free=world.pawns.filter(p=>isColonist(p)&&!p.prisoner&&!p.visitor&&p.state!=='dead');
  const next=history.series.slice();
  const sample=(def:HistorySeriesKind407,raw:number|undefined)=>{
    if(raw===undefined||!Number.isFinite(raw))return;
    const at=next.findIndex(s=>s.def===def),old=next[at],interval=HISTORY_SERIES_407[def].interval;
    if(old&&core%interval!==0)return;
    const value=Math.fround(raw);
    if(!Number.isFinite(value))return;
    if(!old){next.push({def,values:[value],firstCore408:core});return;}
    const cut=Math.max(0,old.values.length+1-HISTORY_SAMPLE_LIMIT_407);
    next[at]={...old,values:[...old.values.slice(cut),value],...cut?{firstCore408:seriesTick408(old,cut)}:{}};
  };
  if(wealth.complete){
    sample('Wealth_Total',wealth.knownTotal);sample('Wealth_Items',wealth.items);
    sample('Wealth_Buildings',wealth.structures+wealth.floors);sample('Wealth_Pawns',wealth.pawnsKnown);
  }
  sample('FreeColonists',free.length);
  sample('Prisoners',world.pawns.filter(p=>p.prisoner&&p.state!=='dead').length);
  sample('ColonistMood',free.length?free.reduce((n,p)=>n+p.mood,0)/(free.length*100):0);
  sample('Adaptation',adaptationDays);
  sample('PopAdaptation',populationAdaptDays320(world));
  sample('PopIntent',populationIntent320(world));
  history.series=next;
}
