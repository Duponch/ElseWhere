/** Schema 634: the situational social thoughts that Core reads from its tales
 * (ThoughtWorker_Tale and Thought_Tale). Nothing is stored for them: the tales
 * of the campaign history (field since schema 407) are the only source.
 *
 * Core facts (Thoughts_Situation_Social, TaleDefs): the latest tale whose
 * dominant pawn is the other person gives the opinion, which holds for 70 % of
 * the tale's life and then falls to zero (lerpOpinionToZeroAfterDurationPct).
 * The observer is a colonist who knows the other person. Selling a prisoner
 * leaves a psychopath indifferent. The same tales exempt their own doer from
 * judging raw human flesh (AteRawHumanlikeMeat nullifyingOwnTales). */
import {factionOf,isColonist} from './affiliation.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {coreAlzheimerNullifies382} from './human-alzheimer-382.ts';
import {coreSocialSituationIndex382} from './core-thought-indices-382.ts';
import {pawnById361} from './trait-opinions-361.ts';
import type {Tale407} from './history-407.ts';
import type {Pawn,World} from './types.ts';

export type TrackedTale634='ExecutedPrisoner'|'KilledColonist'|'KilledColonyAnimal'|'SoldPrisoner'|'ButcheredHumanlikeCorpse'|'AteRawHumanlikeMeat';
/** TaleDef expireDays; one day is 60 000 Core ticks. */
export const TALE_DAYS_634:Readonly<Record<TrackedTale634,number>>=Object.freeze({
 ExecutedPrisoner:20,KilledColonist:50,KilledColonyAnimal:25,SoldPrisoner:30,ButcheredHumanlikeCorpse:20,AteRawHumanlikeMeat:20,
});
export type TaleCauseKind634='tale-executed-prisoner'|'tale-killed-colonist'|'tale-killed-colony-animal'|'tale-sold-prisoner';
export interface TaleOpinion634 {def:TrackedTale634;kind:TaleCauseKind634;offset:number;label:string;description:string}
export const TALE_OPINIONS_634:readonly TaleOpinion634[]=Object.freeze([
 Object.freeze({def:'ExecutedPrisoner',kind:'tale-executed-prisoner',offset:-8,label:'A exécuté un prisonnier',description:'Cette personne a exécuté un prisonnier dans les vingt derniers jours.'}),
 Object.freeze({def:'KilledColonist',kind:'tale-killed-colonist',offset:-10,label:'A tué un colon',description:'Cette personne a tué un membre de la colonie dans les cinquante derniers jours.'}),
 Object.freeze({def:'KilledColonyAnimal',kind:'tale-killed-colony-animal',offset:-5,label:'A tué un animal de la colonie',description:'Cette personne a tué un animal de la colonie, hors abattage, dans les vingt-cinq derniers jours.'}),
 Object.freeze({def:'SoldPrisoner',kind:'tale-sold-prisoner',offset:-15,label:'A vendu un prisonnier',description:'Cette personne a vendu un prisonnier comme esclave dans les trente derniers jours.'}),
] as const);
/** AteRawHumanlikeMeat (a social memory, not a tale thought): -5 of opinion
 * about the eater for five days, one per person. */
export const RAW_HUMAN_OPINION_634=-5,RAW_HUMAN_DAYS_634=5;
const CORE_DAY_634=60000,HOLD_634=Math.fround(.7);
const TRACKED=new Set<string>(Object.keys(TALE_DAYS_634));

type Latest=Map<string,Tale407>;
interface TaleIndex634 {byPawn:Map<number,Latest>;bySource:Map<number,Latest>}
/* The tales array is replaced on every append, so its identity is the key. */
const indexes=new WeakMap<readonly Tale407[],TaleIndex634>();
function taleIndex(tales:readonly Tale407[]):TaleIndex634 {
 let index=indexes.get(tales);if(index)return index;
 index={byPawn:new Map(),bySource:new Map()};
 for(const tale of tales){
  if(!TRACKED.has(tale.def))continue;
  // The dominant pawn is the first actor: `Pawn_<id>` here, a Core thing
  // reference for an imported tale.
  const reference=tale.actors[0]?.reference;if(!reference)continue;
  const own=/^Pawn_(\d+)$/.exec(reference),source=own?null:/^Thing_[A-Za-z_]*?(\d+)$/.exec(reference);
  if(!own&&!source)continue;
  const map=own?index.byPawn:index.bySource,id=Number((own??source)![1]);
  let latest=map.get(id);if(!latest)map.set(id,latest=new Map());
  const prior=latest.get(tale.def);if(!prior||tale.date>=prior.date)latest.set(tale.def,tale);
 }
 indexes.set(tales,index);return index;
}
function latestOf(index:TaleIndex634,pawn:Pick<Pawn,'id'|'nativeHuman'>,def:TrackedTale634):Tale407|undefined {
 const local=index.byPawn.get(pawn.id)?.get(def),sourceId=pawn.nativeHuman?.sourceThingId382;
 const imported=sourceId===undefined?undefined:index.bySource.get(sourceId)?.get(def);
 return !local?imported:!imported||local.date>=imported.date?local:imported;
}
/** TaleManager.GetLatestTale, with the age in Core ticks. */
export function latestTale634(world:World,pawn:Pick<Pawn,'id'|'nativeHuman'>,def:TrackedTale634):{tale:Tale407;ageCore:number}|undefined {
 const root=campaignAuthority(world),history=root.history407;if(!history?.tales.length)return;
 const tale=latestOf(taleIndex(history.tales),pawn,def);if(!tale)return;
 return {tale,ageCore:Math.max(0,history.startAbsCore+effectiveCore297(root)-tale.date)};
}
/** A tale that Core would still hold (Tale.Expired past expireDays). */
export function hasOwnTale634(world:World,pawn:Pick<Pawn,'id'|'nativeHuman'>,def:TrackedTale634):boolean {
 const found=latestTale634(world,pawn,def);return !!found&&found.ageCore<=TALE_DAYS_634[def]*CORE_DAY_634;
}
/** InverseLerp(1, 0.7, age / life): 1 for 70 % of the life, then down to 0. */
export function taleOpinionFactor634(def:TrackedTale634,ageCore:number):number {
 const ratio=Math.fround(ageCore/(TALE_DAYS_634[def]*CORE_DAY_634));
 return Math.max(0,Math.min(1,Math.fround(Math.fround(ratio-1)/Math.fround(HOLD_634-1))));
}

export interface TaleCause634 {kind:TaleCauseKind634;count:number;value:number;nextChange:number;label:string;description:string}
/** RelationsUtility.PawnsKnowEachOther: same faction, a direct relation or a
 * social memory on either side. `known` says an earlier cause already did. */
function knowEachOther(world:World,pawn:Pawn,other:Pawn,known:boolean):boolean {
 return known||factionOf(pawn)===factionOf(other)
  ||!!pawn.social?.memories.some(m=>m.otherId===other.id)||!!other.social?.memories.some(m=>m.otherId===pawn.id)
  ||!!world.relationships?.links.some(l=>l.aId===pawn.id&&l.bId===other.id||l.bId===pawn.id&&l.aId===other.id);
}
export function taleOpinionCauses634(world:World,pawn:Pawn,otherId:number,tick:number,known:boolean):TaleCause634[] {
 const root=campaignAuthority(world),history=root.history407;
 // opinionOf is read for every pair: leave at once without a tale about them.
 if(!history?.tales.length||pawn.id===otherId||!isColonist(pawn)||pawn.prisoner||pawn.visitor)return [];
 const index=taleIndex(history.tales);
 if(!index.byPawn.has(otherId)&&!index.bySource.size)return [];
 const other=pawnById361(world,otherId);if(!other)return [];
 let now:number|undefined,acquainted:boolean|undefined;
 const out:TaleCause634[]=[];
 for(const rule of TALE_OPINIONS_634){
  const tale=latestOf(index,other,rule.def);if(!tale)continue;
  now??=history.startAbsCore+effectiveCore297(root);
  const age=Math.max(0,now-tale.date),factor=taleOpinionFactor634(rule.def,age);if(factor<=0)continue;
  if(!(acquainted??=knowEachOther(world,pawn,other,known)))return [];
  if(rule.def==='SoldPrisoner'&&pawn.traits?.includes('psychopath'))continue;
  const cause:TaleCause634={kind:rule.kind,count:1,value:Math.fround(rule.offset*factor),nextChange:tick+Math.max(1,Math.ceil((TALE_DAYS_634[rule.def]*CORE_DAY_634-age)/10)),
   label:rule.label,description:rule.description};
  // A nullifying hediff leaves the thought listed with no weight.
  const position=coreSocialSituationIndex382(rule.kind);
  if(position!==undefined&&pawn.health?.animalAgeConditions&&coreAlzheimerNullifies382(pawn,position)){cause.value=0;cause.description+=' (Annulé par la maladie d’Alzheimer.)';}
  out.push(cause);
 }
 return out;
}
