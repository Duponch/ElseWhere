import type {History407,HistorySeries407,PlayLog407,Tale407} from '../sim/history-407.ts';
import type {CoreInteraction407,CoreTale407} from '../sim/history-core-defs-407.ts';
import {seriesTick408} from '../sim/native-history-408.ts';
import type {NativeRow} from './native-contract.ts';

type Plot407=NonNullable<NonNullable<NativeRow['historyGraph']>['plot']>;
const plots407=new WeakMap<HistorySeries407,Plot407>();
export function recordedPlot407(series:HistorySeries407):Plot407 {
  const cached=plots407.get(series);
  if(cached)return cached;
  const values=series.values,last=values.length-1,points:Plot407['points'][number][]=[];
  const start=seriesTick408(series,0),end=seriesTick408(series,last);
  const span=Math.max(1,end-start),bucketSize=Math.max(1,Math.ceil(values.length/240));
  let low=0,high=0;
  const push=(i:number)=>points.push({t:(seriesTick408(series,i)-start)/span,value:values[i]!});
  push(0);
  for(let first=0;first<=last;first+=bucketSize){
    let min=first,max=first;
    for(let i=first+1;i<Math.min(first+bucketSize,values.length);i++){
      if(values[i]!<values[min]!)min=i;
      if(values[i]!>values[max]!)max=i;
    }
    low=Math.min(low,values[min]!);high=Math.max(high,values[max]!);
    for(const i of min===max?[min]:min<max?[min,max]:[max,min])if(i>0&&i<last)push(i);
  }
  if(last>0)push(last);
  const plot={low,high,points,firstDay:1+start/60000,lastDay:1+end/60000};
  plots407.set(series,plot);
  return plot;
}

const tales:Partial<Record<CoreTale407,string>>={
  PlayedGame:'Partie jouée',ReadBook:'Lecture',CaravanRemoteMining:'Extraction en caravane',
  GaveBirth:'Naissance',CompletedLongCraftingProject:'Fabrication terminée',TrainedAnimal:'Animal dressé',
  MajorThreat:'Menace majeure',Stripped:'Dépouillement',AttendedParty:'Fête',VisitedGrave:'Visite d’une tombe',
  FinishedResearchProject:'Recherche achevée',Downed:'Mis à terre',CompletedLongConstructionProject:'Construction terminée',
  GainedMasterSkillWithPassion:'Compétence maîtrisée',TileSettled:'Colonie fondée',LandedInPod:'Atterrissage en capsule',
  CaravanFormed:'Caravane formée',Wounded:'Blessure',
};
const interactions:Partial<Record<CoreInteraction407,string>>={
  Chitchat:'Bavardage',AnimalChat:'Parole à un animal',DeepTalk:'Conversation profonde',
  TrainAttempt:'Tentative de dressage',Nuzzle:'Marque d’affection',Slight:'Remarque désobligeante',Insult:'Insulte',
};
const words=(s:string)=>s.replace(/([a-z])([A-Z])/g,'$1 $2');
export interface Narrative407 {id:string;date:number;title:string;body:string}
function renderTale(t:Tale407):Narrative407 {
  const names=t.actors.map(p=>p.name??p.kind??p.reference).filter(Boolean);
  return {id:`tale-${t.id}`,date:t.date,title:t.label??tales[t.def]??words(t.def),
    body:[names.join(' · '),t.thing?.title??(t.thing?.def&&words(t.thing.def)),t.subject?.def&&words(t.subject.def)].filter(Boolean).join(' · ')};
}
function renderInteraction(l:PlayLog407):Narrative407 {
  return {id:`playlog-${l.id}`,date:l.date,title:interactions[l.def]??words(l.def),
    body:`${l.initiatorName??l.initiator} → ${l.recipientName??l.recipient}`};
}
const cache=new WeakMap<History407,readonly Narrative407[]>();
export function narrativeEntries407(history:History407):readonly Narrative407[] {
  const found=cache.get(history);if(found)return found;
  const entries=[...history.tales.map(renderTale),...history.playLog.map(renderInteraction)].sort((a,b)=>b.date-a.date);
  cache.set(history,entries);return entries;
}
