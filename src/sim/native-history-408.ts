import {isColonist} from './affiliation.ts';
import {groupPawnInterval256} from './group-core-cadence-256.ts';
import {CORE_RECORD_DEFS_407,HISTORY_SERIES_407,type HistorySeriesKind407} from './history-core-defs-407.ts';
import {emptyHistory407,HISTORY_SAMPLE_LIMIT_407,type History407,type HistorySeries407} from './history-407.ts';
import {populationAdaptDays320,populationIntent320} from './population-intent-320.ts';
import {isRoofed} from './roof-rules.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import type {Pawn,World} from './types.ts';

type Counters408=NonNullable<History407['pawnRecords']>;
type RecordDef408=typeof CORE_RECORD_DEFS_407[number];
const indices=new WeakMap<Counters408,Map<number,number[]>>();
const recordIndex=(def:RecordDef408)=>CORE_RECORD_DEFS_407.indexOf(def);

function countersFor408(history:History407,actorId:number):number[]|undefined {
  const rows=history.pawnRecords??=[];
  let index=indices.get(rows);
  if(!index){index=new Map(rows.map(row=>[row.actorId,row.values]));indices.set(rows,index);}
  const found=index.get(actorId);
  if(found)return found;
  if(rows.length>=4096)return;
  const values=Array<number>(CORE_RECORD_DEFS_407.length).fill(0);
  const position=rows.findIndex(row=>row.actorId>actorId);
  rows.splice(position<0?rows.length:position,0,{actorId,values});
  index.set(actorId,values);
  return values;
}

/** Pawn_RecordsTracker's confirmed 80-Core-tick sample, via the existing
 * local human lifecycle. A removed actor's actual counters remain archived. */
export function advancePawnRecords408(world:World,pawn:Pawn):void {
  if(world.schemaVersion<408||pawn.state==='dead'||pawn.cryptosleepHeldAt271!==undefined
    ||pawn.shipCryptosleepHeldAt277!==undefined||!groupPawnInterval256(pawn.id,world.tick*10,80,10))return;
  const root=campaignAuthority(world),history=root.history407??=emptyHistory407(0),values=countersFor408(history,pawn.id);
  if(!values)return;
  const time=(def:RecordDef408)=>{const i=recordIndex(def);values[i]=Math.fround(values[i]!+80);};
  if(isColonist(pawn)&&!pawn.prisoner)time('TimeAsColonistOrColonyAnimal');
  if(pawn.prisoner)time('TimeAsPrisoner');
  if(pawn.need?.kind==='sleep'&&pawn.need.bedId!==undefined&&(pawn.state==='sleeping'||pawn.medicalSleep)){
    time('TimeInBed');if(pawn.need.medical)time('TimeInBedForMedicalReasons');
  }
  if(pawn.state==='downed')time('TimeDowned');
  if(pawn.need?.kind==='eat')time('TimeGettingFood');
  if(pawn.recreation.task)time('TimeGettingJoy');
  if(isRoofed(world,pawn.x+pawn.z*world.width))time('TimeUnderRoof');
  if(pawn.draft)time('TimeDrafted');
  if(pawn.mental?.crisis)time('TimeInMentalState');
  if(pawn.haul)time('TimeHauling');
  if(pawn.animalHandling||pawn.animalCare||pawn.animalFeed)time('TimeHandlingAnimals');
  if(pawn.hunting)time('TimeHunting');
  if(pawn.tend||pawn.surgery)time('TimeTreatingAndFeeding');
  if(pawn.research)time('TimeResearching');
  const job=pawn.jobId===null?undefined:world.jobs.find(j=>j.id===pawn.jobId);
  if(job?.kind==='mine')time('TimeMining');
  if(job?.kind==='sow'||job?.kind==='harvest'||job?.kind==='cut'||job?.kind==='chop')time('TimeSowingAndHarvesting');
  if(job?.kind==='repair'||job?.kind==='fix-breakdown')time('TimeRepairing');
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
