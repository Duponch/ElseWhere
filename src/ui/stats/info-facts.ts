import type {NativeInfoFact} from '../../ui3d/native-info-card.ts';
import {STAT_CATEGORIES,type StatEntry} from './stat-model.ts';

export const statFactId=(id:string):string=>`stat-${id}`;
export const statFacts=(entries:readonly StatEntry[]):NativeInfoFact[]=>entries.map(entry=>({id:statFactId(entry.id),category:STAT_CATEGORIES[entry.category].label,label:entry.label,value:entry.value,explanation:entry.explanation}));
const fold=(text:string):string=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
/** The statistics, then the facts of the dossier that no statistic already
 * gives: same label, or an identifier named by the caller. */
export function factsWithStats(entries:readonly StatEntry[],dossier:readonly NativeInfoFact[],replaced?:RegExp):NativeInfoFact[] {
  const stats=statFacts(entries),labels=new Set(stats.map(fact=>fold(fact.label))),ids=new Set(stats.map(fact=>fact.id));
  return [...stats,...dossier.filter(fact=>!ids.has(fact.id)&&!labels.has(fold(fact.label))&&!replaced?.test(fact.id))];
}
