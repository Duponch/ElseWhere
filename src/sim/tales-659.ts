import {biologicalYears} from './human-age.ts';
import {ART_TALE_FACTS_408} from './art-tale-facts-408.ts';
import {emptyHistory407,HISTORIC_TALE_LIMIT_407,type Tale407,type TaleActor407} from './history-407.ts';
import type {CoreTale407} from './history-core-defs-407.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import {ANIMAL_SPECIES} from './animal-species.ts';
import {actualAnimalName256} from './starting-pet-state-256.ts';
import {VerseRand,hashCombineInt,stableStringHash} from './verse-rand.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {Pawn,World} from './types.ts';

/* The colony's tales, recorded as Core does (RimWorld.TaleRecorder and
 * RimWorld.TaleManager), schema 659.
 *
 * The list lives in `history407.tales`, a field of schema 407: this lot adds
 * producers and Core's housekeeping, no field. A tale becomes the subject of a
 * work of art or a tomb plate (art-tales-408.ts) and stays readable in the
 * History tab. */
export const TALES_SCHEMA_659=659;
export type TaleKind659='volatile'|'historical'|'expirable';
interface TaleRule659 {readonly kind:TaleKind659;readonly days?:number;readonly ignore?:number;readonly anyone?:true;readonly adult?:true}
/** TaleDef fields other than the defaults (Volatile, colonistOnly, no ignore
 * chance, no limit). The expirable ones all have maxPerPawn 1. */
const RULES:Readonly<Partial<Record<CoreTale407,TaleRule659>>>=Object.freeze({
  ExecutedPrisoner:{kind:'expirable',days:20},SoldPrisoner:{kind:'expirable',days:30},KilledColonist:{kind:'expirable',days:50},
  KilledColonyAnimal:{kind:'expirable',days:25},DefeatedHostileFactionLeader:{kind:'expirable',days:10},
  AteRawHumanlikeMeat:{kind:'expirable',days:20},ButcheredHumanlikeCorpse:{kind:'expirable',days:20},
  Marriage:{kind:'historical'},MajorThreat:{kind:'historical'},TileSettled:{kind:'historical'},
  Hunted:{kind:'volatile',ignore:.5},Vomited:{kind:'volatile',ignore:.5},
  WasOnFire:{kind:'volatile',ignore:.5,anyone:true},WalkedNaked:{kind:'volatile',ignore:.5,adult:true},Stripped:{kind:'volatile',adult:true},
});
const VOLATILE:TaleRule659={kind:'volatile'};
export const taleRule659=(def:CoreTale407):TaleRule659=>RULES[def]??VOLATILE;
/** TaleManager.MaxUnusedVolatileTales. */
export const UNUSED_VOLATILE_LIMIT_659=350;
export const TALE_DAY_CORE_659=60_000;

/** Tale.Unused: no work of art was made from it, here or in the source save. */
export const taleUnused659=(t:Tale407):boolean=>!t.artUses408&&!t.uses?.length;
/** Tale.InterestLevel: base interest, divided by the works already made from
 * it, fading with whole days of age, never under 0.01. */
export function taleInterest659(t:Tale407,nowCore:number):number {
  const facts=ART_TALE_FACTS_408[t.def],base=facts?.[0]??0,days=Math.floor(Math.max(0,nowCore-t.date)/TALE_DAY_CORE_659);
  return Math.max(.01,base/(1+(t.artUses408??0)*3)*Math.max(0,1-days/(taleRule659(t.def).days??50)));
}

export type TaleParty659=Pawn|WildAnimal|TaleActor407;
export interface TaleExtra659 {
  /** The def of a Tale_*AndDef: `def` is its French name, `type` says so. */
  readonly detail?:string;
  readonly subject?:NonNullable<Tale407['subject']>;
  readonly thing?:NonNullable<Tale407['thing']>;
  readonly label?:string;
}
/** `subject.type` of a detail recorded here: `subject.def` is already text. */
export const TALE_LABEL_TYPE_659='Label';
const isAnimal=(p:object):p is WildAnimal=>'species'in p;
const isPerson=(p:object):p is Pawn=>'skills'in p;
export function taleActor659(p:TaleParty659):TaleActor407 {
  if(isAnimal(p))return {name:actualAnimalName256(p)??ANIMAL_SPECIES[p.species].label,reference:`Pawn_${p.id}`,kind:'Animal'};
  if(isPerson(p))return {name:p.name.slice(0,256),reference:`Pawn_${p.id}`,kind:'Human'};
  return p;
}
/** Thing.Faction == Faction.OfPlayer: a colonist or a colony animal. A
 * prisoner keeps his own faction, a guest too. */
export const playerParty659=(p:TaleParty659):boolean=>isAnimal(p)?!!p.domestic&&!p.traderCarrier390
  :isPerson(p)?(p.faction??'colony')==='colony'&&!p.prisoner&&!p.visitor:false;
const child=(p:TaleParty659):boolean=>isPerson(p)&&!!p.age&&biologicalYears(p.age)<13;

/** TaleRecorder.RecordTale. `parties` in Core's argument order: the first one
 * is the dominant pawn. Chances use a private stream, so that a tale never
 * moves the draws of the simulation. */
export function recordTale659(world:World,def:CoreTale407,parties:readonly TaleParty659[],extra:TaleExtra659={}):boolean {
  if(Number(world.schemaVersion)<TALES_SCHEMA_659)return false;
  const rule=taleRule659(def),root=campaignAuthority(world),core=effectiveCore297(root);
  if(!rule.anyone&&parties.length&&!parties.some(playerParty659))return false;
  if(rule.adult&&parties.some(child))return false;
  if(rule.ignore!==undefined){
    const first=parties[0] as {id?:number}|undefined;
    const random=new VerseRand(hashCombineInt(hashCombineInt(root.seed|0,core|0),stableStringHash(`${def}:${first?.id??0}`)));
    // Core reads the chance twice: once for its debug log, once to skip.
    if(random.value<rule.ignore||random.value<rule.ignore)return false;
  }
  return appendTale659(world,def,parties.slice(0,2).map(taleActor659),extra);
}
export function appendTale659(world:World,def:CoreTale407,actors:TaleActor407[],extra:TaleExtra659={}):boolean {
  const root=campaignAuthority(world),history=root.history407??emptyHistory407(0),last=history.tales.at(-1);
  const date=history.startAbsCore+effectiveCore297(root),id=(last?.id??0)+1;
  if(!Number.isSafeInteger(id)||!Number.isSafeInteger(date)||date<(last?.date??0))return false;
  const subject=extra.subject??(extra.detail?{def:extra.detail.slice(0,256),type:TALE_LABEL_TYPE_659}:undefined);
  const tale:Tale407={id,date,def,...extra.label?{label:extra.label.slice(0,1200)}:{},actors,...subject?{subject}:{},...extra.thing?{thing:extra.thing}:{}};
  root.history407={...history,tales:cullTales659([...history.tales.slice(1-HISTORIC_TALE_LIMIT_407),tale],tale)};
  return true;
}
/** TaleManager.CheckCullTales, and RemoveExpiredTales at the same moment: an
 * expired tale has no effect left (each reader already checks its age), so
 * nothing scans the list between two tales. */
export function cullTales659(tales:Tale407[],added:Tale407):Tale407[] {
  const now=added.date,rule=taleRule659(added.def);
  const dominant=added.actors[0]?.reference;
  let volatile=0;
  const kept=tales.filter(t=>{
    const own=taleRule659(t.def);
    if(own.kind==='volatile'){if(taleUnused659(t))volatile++;return true;}
    if(own.kind==='historical'||!taleUnused659(t))return true;
    if(Math.floor((now-t.date)/TALE_DAY_CORE_659)>own.days!)return false;
    // maxPerPawn 1: the oldest one of the same person leaves.
    return !(rule.kind==='expirable'&&t!==added&&t.def===added.def&&dominant!==undefined&&t.actors[0]?.reference===dominant);
  });
  for(;volatile>UNUSED_VOLATILE_LIMIT_659;volatile--){
    let lowest=-1,interest=Infinity;
    for(let i=0;i<kept.length;i++){
      const t=kept[i]!;if(taleRule659(t.def).kind!=='volatile'||!taleUnused659(t))continue;
      const value=taleInterest659(t,now);if(value<interest){interest=value;lowest=i;}
    }
    if(lowest<0)break;
    kept.splice(lowest,1);
  }
  return kept;
}

/** Free colonists on this map: living, player faction, neither held nor carried. */
export const talePresent659=(w:World):Pawn[]=>w.pawns.filter(p=>p.state!=='dead'&&playerParty659(p));
/** IncidentWorker.TryExecute: IncidentDef.tale about a free colonist drawn on
 * the map, with a private draw. */
export function recordIncidentTale659(world:World,def:CoreTale407,among:readonly Pawn[]=talePresent659(world)):void {
  if(Number(world.schemaVersion)<TALES_SCHEMA_659||!among.length)return;
  const root=campaignAuthority(world);
  const random=new VerseRand(hashCombineInt(hashCombineInt(root.seed|0,effectiveCore297(root)|0),stableStringHash(`incident:${def}`)));
  recordTale659(world,def,[among[Math.min(among.length-1,Math.floor(random.value*among.length))]!]);
}
/** The same worker's MajorThreat tale of a ThreatBig incident: no person, the
 * name of the incident. */
export const recordMajorThreat659=(world:World,label:string):boolean=>recordTale659(world,'MajorThreat',[],{label});
