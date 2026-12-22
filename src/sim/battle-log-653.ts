/** Schema 653: Core BattleLog, the combats told by the Journal tab.
 *
 * Verse.BattleLog / Battle / BattleLogEntry_*. One log for the campaign, on
 * its root (`battleLog653`), like Core's Find.BattleLog. An entry keeps only
 * who, with what, and which parts were hit: its sentence is worked out when a
 * tab shows it, from the entry's own number (log-phrases-653.ts), so nothing
 * here ever draws from the world's random stream.
 *
 * Core rules kept here:
 * - BattleLog.Add: among the active battles of the persons concerned, the one
 *   with the most entries receives the new entry (a tie goes to the later
 *   person); the others are absorbed by it; none: a new battle begins.
 * - Pawn_RecordsTracker.EnterBattle: a battle stays active for a person 5 000
 *   Core ticks after the last entry that concerns them.
 * - BattleLog.ReduceToCapacity: more than 20 battles, and the last one of the
 *   list begun more than 420 000 Core ticks ago (seven days): it goes.
 * A person's active battle is not stored: it is the battle of the last entry
 * that concerns them, found again from the log itself after a load.
 *
 * Adaptations: an entry that concerns nobody (a turret shooting at a wall) is
 * not kept, no tab of Core shows it; and because a very long siege has no
 * limit in Core, the log keeps 3 000 entries at most, the oldest going first. */
import {campaignAuthority} from './secondary-site-context.ts';
import {combatTarget,isAnimalTarget,isMechanoidTarget,type LivingTarget,type LivingTargetKey} from './combat-target.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {remainingPartHealth} from './injury-state.ts';
import type {MedicalRecord} from './injury-types.ts';
import {appearanceOf} from './pawn-appearance.ts';
import {actualAnimalName256} from './starting-pet-state-256.ts';
import type {Pawn,World} from './types.ts';

export const BATTLE_LOG_SCHEMA_653=653;
/** BattleLog.BattleHistoryLength. */
export const BATTLE_LIMIT_653=20;
/** BattleLog.ReduceToCapacity: Max(420000, 5000). */
export const BATTLE_KEEP_CORE_653=420_000;
/** Pawn_RecordsTracker.EnterBattle. */
export const BATTLE_EXIT_CORE_653=5_000;
/** Own safety limit, see above. */
export const BATTLE_ENTRY_LIMIT_653=3_000;

/** Someone or something of the log. Persons, animals and machines are
 * `pawn:12`, `animal:7`, `mech:3`; a thing is only its kind: `b:` building,
 * `i:` item, `r:` plant or rock, `x:` a named cause. */
export type LogKey653=string;
/** What the sentences need of a person, kept as it was at the last entry:
 * the dead and the departed keep their name and gender. */
export interface BattleActor653 {
  k:LogKey653;
  /** Name; absent for an animal without one and for a machine. */
  n?:string;
  /** Female. */
  g?:1;
  /** Species of an animal, kind of a machine. */
  s?:string;
  /** Faction identifier. */
  f?:number;
  /** Shooting and Melee levels of a person. */
  r?:number;
  m?:number;
}
export type BattleEntryKind653='fire'|'hit'|'melee'|'blast'|'harm'|'state'|'stun'|'item';
export const BATTLE_ENTRY_KINDS_653:readonly BattleEntryKind653[]=['fire','hit','melee','blast','harm','state','stun','item'];
export interface BattleEntry653 {
  /** Number of the entry: the seed of its sentence (Core LogEntry.logID). */
  i:number;
  /** Core tick. */
  t:number;
  k:BattleEntryKind653;
  /** Initiator (state: the author; stun, harm: absent). */
  a?:LogKey653;
  /** Recipient (state, stun, harm: the subject). */
  b?:LogKey653;
  /** Original target of a projectile, when it hit something else. */
  o?:LogKey653;
  /** Weapon: an item or `b:` a turret; for a used item, the item. */
  w?:string;
  /** Burst fire. */
  u?:1;
  /** Rule set: tool of a blow, kind of an explosion, cause of a harm, or the
   * transition (`downed`, `died`, `exploded`). */
  x?:string;
  /** Bullet: the cover it was drawn into (Core coverDef), and a target that
   * could not move aside (originalTargetMobile false). */
  c?:LogKey653;
  v?:1;
  /** Outcome of a blow or a bullet when it is not a hit. */
  y?:'miss'|'dodge'|'deflect';
  /** Damaged parts, in order; `!` in front of a destroyed one. */
  d?:string[];
  /** Culprit of a transition: the injury or the disease, and its part. For a
   * blow, `q` is the tool. */
  h?:string;
  q?:string;
}
export interface Battle653 {i:number;/** Creation, Core tick. */t:number;/** Oldest first. */e:BattleEntry653[]}
export interface BattleLog653 {
  /** Next entry and battle numbers. */
  next:number;
  nextBattle:number;
  actors:BattleActor653[];
  /** Newest battle first, as in Core. */
  battles:Battle653[];
}
declare module './types.ts' {
  /** Schema 653: Core BattleLog, on the campaign root. Never published: a tab
   * asks for its lines (bridge request `pawn-log`). */
  interface World {battleLog653?:BattleLog653}
}

export const isBattleActor653=(key:LogKey653|undefined):key is LivingTargetKey=>!!key&&/^(?:pawn|animal|mech):/.test(key);
/** LogEntry.GetConcerns. */
export function entryConcerns653(entry:BattleEntry653):LogKey653[] {
  const keys:LogKey653[]=[];
  for(const key of [entry.a,entry.b,entry.o])if(isBattleActor653(key)&&!keys.includes(key))keys.push(key);
  return keys;
}
export const entryConcerns653Has=(entry:BattleEntry653,key:LogKey653):boolean=>entry.a===key||entry.b===key||entry.o===key;

interface Index {
  readonly battles:readonly Battle653[];
  readonly actors:Map<LogKey653,BattleActor653>;
  /** The battle of the last entry about each person, and when. */
  readonly last:Map<LogKey653,{battle:Battle653;t:number}>;
  count:number;
}
/** Derived from the log alone, so that a reloaded game merges its battles
 * exactly like the one that went on. */
const indices=new WeakMap<BattleLog653,Index>();
function indexOf(log:BattleLog653):Index {
  const known=indices.get(log);
  if(known&&known.battles===log.battles)return known;
  const index:Index={battles:log.battles,actors:new Map(log.actors.map(a=>[a.k,a])),last:new Map(),count:0};
  for(const battle of log.battles)for(const entry of battle.e){
    index.count++;
    for(const key of entryConcerns653(entry)){const old=index.last.get(key);if(!old||entry.t>=old.t)index.last.set(key,{battle,t:entry.t});}
  }
  indices.set(log,index);
  return index;
}
export const battleLogActive653=(world:{schemaVersion:unknown}):boolean=>Number(world.schemaVersion)>=BATTLE_LOG_SCHEMA_653;
export const readBattleLog653=(world:World):BattleLog653|undefined=>campaignAuthority(world).battleLog653;

function factionId(world:World,target:LivingTarget):number|undefined {
  const registry=world.worldFactions;
  if(isMechanoidTarget(target))return target.worldFaction259?.factionId??registry?.factions.find(f=>f.def==='Mechanoid')?.id;
  if(isAnimalTarget(target))return target.domestic?registry?.playerFactionId:target.hive?registry?.factions.find(f=>f.def==='Insect')?.id:undefined;
  return target.worldAffiliation259?.factionId??((target.faction??'colony')==='colony'?registry?.playerFactionId:undefined);
}
export const pawnFemale653=(p:Pawn,seed:number):boolean=>(p.appearance?.sex??appearanceOf(p,seed).sex)==='female';
/** Tools of the body itself: everything else belongs to the weapon in hand. */
export const BODY_TOOL_653=/^(?:(?:left|right)-(?:power-claw|bionic-fist|fist|claw|blade-cut|blade-stab)|head|teeth|animal256-.*)$/;
/** What the log keeps of a person, an animal or a machine present on `world`. */
export function battleActorFacts653(world:World,key:LogKey653):BattleActor653|undefined {
  const target=combatTarget(world,Number(key.slice(key.indexOf(':')+1)));
  if(!target)return;
  const faction=factionId(world,target),f=faction===undefined?{}:{f:faction};
  if(isMechanoidTarget(target))return {k:key,s:target.mechKind,...f};
  if(isAnimalTarget(target)){const name=actualAnimalName256(target);return {k:key,...name?{n:name}:{},...target.sex==='female'?{g:1 as const}:{},s:target.species,...f};}
  return {k:key,n:target.name,...pawnFemale653(target,world.seed)?{g:1 as const}:{},...f,r:target.skills.shooting?.level??0,m:target.skills.melee?.level??0};
}
function registerActor(world:World,log:BattleLog653,index:Index,key:LogKey653):void {
  const facts=battleActorFacts653(world,key),known=index.actors.get(key);
  if(!facts){if(!known){const row:BattleActor653={k:key};log.actors.push(row);index.actors.set(key,row);}return;}
  if(!known){log.actors.push(facts);index.actors.set(key,facts);return;}
  for(const field of ['n','g','s','f','r','m'] as const)if(facts[field]===undefined)delete known[field];
  Object.assign(known,facts);
}
/** Rows of people that no entry names any more. */
function sweepActors(log:BattleLog653):void {
  const used=new Set<LogKey653>();
  for(const battle of log.battles)for(const entry of battle.e)for(const key of entryConcerns653(entry))used.add(key);
  if(log.actors.some(a=>!used.has(a.k)))log.actors=log.actors.filter(a=>used.has(a.k));
}
/** Core Battle.LastEntryTimestamp reads the end of a list kept newest first:
 * the oldest entry. */
const lastTick=(battle:Battle653):number=>battle.e[0]?.t??0;

function reduceToCapacity(log:BattleLog653,now:number):void {
  let removed=false;
  while(log.battles.length>BATTLE_LIMIT_653&&lastTick(log.battles.at(-1)!)+Math.max(BATTLE_KEEP_CORE_653,BATTLE_EXIT_CORE_653)<now){
    log.battles.pop();removed=true;
  }
  let count=removed?log.battles.reduce((sum,b)=>sum+b.e.length,0):indexOf(log).count;
  if(count>BATTLE_ENTRY_LIMIT_653){
    // A tenth more than needed, so that the next entries cost nothing.
    const wanted=Math.floor(BATTLE_ENTRY_LIMIT_653*.9);
    while(log.battles.length>1&&count>wanted)count-=log.battles.pop()!.e.length;
    if(count>wanted)log.battles[0]!.e.splice(0,count-wanted);
    removed=true;
  }
  if(removed){indices.delete(log);sweepActors(log);}
}

/** A trial copy of the world (spike trap plan) never writes in the log. */
const silent=new WeakSet<World>();
export const silenceBattleLog653=(world:World):void=>{silent.add(world);};

export type BattleEntryDraft653=Omit<BattleEntry653,'i'|'t'>;
/** BattleLog.Add. Undefined when nobody is concerned or before schema 653. */
export function addBattleEntry653(world:World,draft:BattleEntryDraft653):BattleEntry653|undefined {
  if(!battleLogActive653(world)||silent.has(world))return;
  const concerned=entryConcerns653(draft as BattleEntry653);
  if(!concerned.length)return;
  const root=campaignAuthority(world),now=effectiveCore297(root);
  const log=root.battleLog653??={next:1,nextBattle:1,actors:[],battles:[]};
  const index=indexOf(log),entry:BattleEntry653={i:log.next++,t:now,...draft};
  const active=(key:LogKey653):Battle653|undefined=>{const last=index.last.get(key);return last&&last.t+BATTLE_EXIT_CORE_653>=now?last.battle:undefined;};
  let battle:Battle653|undefined;
  for(const key of concerned){
    const own=active(key);
    if(!battle)battle=own;
    else if(own)battle=battle.e.length>own.e.length?battle:own;
  }
  if(!battle){battle={i:log.nextBattle++,t:now,e:[]};log.battles.unshift(battle);}
  for(const key of concerned){
    const own=active(key);
    if(own&&own!==battle){
      // Battle.Absorb: one list by age, the older creation date.
      battle.t=Math.min(battle.t,own.t);
      battle.e.push(...own.e);battle.e.sort((a,b)=>a.t-b.t||a.i-b.i);
      log.battles.splice(log.battles.indexOf(own),1);
      for(const row of index.last.values())if(row.battle===own)row.battle=battle;
    }
    registerActor(world,log,index,key);
    index.last.set(key,{battle,t:now});
  }
  battle.e.push(entry);index.count++;
  reduceToCapacity(log,now);
  return entry;
}
/** BattleLog.RemoveEntry. */
function removeEntry(world:World,entry:BattleEntry653):void {
  const log=readBattleLog653(world);if(!log)return;
  const battle=log.battles.find(b=>b.e.includes(entry));if(!battle)return;
  battle.e.splice(battle.e.indexOf(entry),1);
  if(!battle.e.length)log.battles.splice(log.battles.indexOf(battle),1);
  indices.delete(log);sweepActors(log);
}

/** The kind of a building, item, plant or rock behind a combat key. */
export function battleThing653(world:World,key:string|null|undefined):LogKey653|undefined {
  if(!key)return;
  if(isBattleActor653(key))return key;
  const at=key.indexOf(':'),family=key.slice(0,at),id=Number(key.slice(at+1));
  if(family==='structure'){const s=world.structures.find(s=>s.id===id);return s&&`b:${s.kind}`;}
  if(family==='packed'){const s=world.packed.find(p=>p.building.id===id);return s&&`b:${s.building.kind}`;}
  if(family==='pile'){const p=world.piles.find(p=>p.id===id);return p&&`i:${p.item}`;}
  if(family==='resource'){const r=world.resources.find(r=>r.id===id);return r&&`r:${r.kind}`;}
  if(family==='rock')return 'r:rock';
  if(family==='starting-pod')return 'x:pod';
  return;
}

interface Impact653 {
  readonly layers:readonly {readonly part:string;readonly kind?:string;readonly severity:number}[];
  readonly selected?:string|null|readonly string[];
}
interface Open653 {entry:BattleEntry653;target:LogKey653|undefined;parts:string[];deflected:boolean;kind?:string;part?:string}
/** The blow being applied: the impact code further down names the parts it
 * hits without knowing about the log (Core DamageResult.AssociateWithLog). */
let open:Open653|undefined;
/** DamageWorker.DamageResult.AddPart and deflected, for the blow being applied. */
export function noteParts653(impact:Impact653):void {
  if(!open)return;
  for(const layer of impact.layers){if(!open.parts.includes(layer.part))open.parts.push(layer.part);if(layer.kind)open.kind=layer.kind;open.part=layer.part;}
  if(impact.layers.length)return;
  const selected=typeof impact.selected==='string'?[impact.selected]:impact.selected??[];
  if(!selected.length)return;
  open.deflected=true;
  for(const part of selected)if(!open.parts.includes(part))open.parts.push(part);
}
const medicalRecord=(target:LivingTarget|undefined):MedicalRecord|undefined=>target?.health;
export interface Blow653 {
  /** Ends the blow: keeps the parts hit. `keep` false takes the entry back out
   * of the log (BattleLog.RemoveEntry). `after`: the body to read instead of
   * the present one. */
  close(keep?:boolean,after?:MedicalRecord):void;
  readonly parts:readonly string[];
}
/** The entry of one blow, added first as in Core; the damage that follows
 * names its parts, until `close`. */
export function openBlow653(world:World,draft:BattleEntryDraft653):Blow653|undefined {
  const entry=addBattleEntry653(world,draft);
  if(!entry)return;
  const previous=open,mine:Open653={entry,target:draft.b,parts:[],deflected:false};
  open=mine;
  return {parts:mine.parts,close(keep=true,after){
    open=previous;
    if(mine.parts.length&&isBattleActor653(mine.target)){
      const record=after??medicalRecord(combatTarget(world,Number(mine.target.slice(mine.target.indexOf(':')+1))));
      entry.d=mine.parts.map(part=>record&&remainingPartHealth(record,part as never)<=0?`!${part}`:part);
    }
    if(mine.deflected)entry.y='deflect';
    if(!keep)removeEntry(world,entry);
  }};
}
export function loggedDamage653<T>(world:World,draft:BattleEntryDraft653,run:()=>T):T {
  const blow=openBlow653(world,draft);
  try{return run();}finally{blow?.close();}
}
/** BattleLogEntry_RangedImpact of a bullet that has arrived. */
export function bulletImpact653(world:World,flight:{launcherKey:string|null;intendedKey:string|null;usedKey:string|null},targetKey:string|undefined,weapon:string):Blow653|undefined {
  if(!battleLogActive653(world))return;
  const a=battleThing653(world,flight.launcherKey),b=battleThing653(world,targetKey),intended=flight.intendedKey,o=intended&&intended!==targetKey?battleThing653(world,intended):undefined;
  const cover=flight.usedKey&&flight.usedKey!==intended?battleThing653(world,flight.usedKey):undefined;
  const aimed=isBattleActor653(o)?combatTarget(world,Number(o.slice(o.indexOf(':')+1))):undefined;
  return openBlow653(world,{k:'hit',...a?{a}:{},...b?{b}:{y:'miss' as const},...o?{o}:{},w:weapon,...cover&&!isBattleActor653(cover)?{c:cover}:{},
    ...o&&aimed&&['downed','dead','sleeping','resting'].includes(aimed.state)?{v:1 as const}:{}});
}
/** An explosion that harms nobody (smoke, foam, electromagnetic pulse). */
export function noteBlast653(world:World,key:string,kind:string,instigatorKey?:string,weapon?:string):void {
  const a=battleThing653(world,instigatorKey);
  addBattleEntry653(world,{k:'blast',x:kind,b:key,...a?{a}:{},...weapon?{w:weapon}:{}});
}
const actorKeyOf=(target:LivingTarget):LogKey653=>isAnimalTarget(target)?`animal:${target.id}`:isMechanoidTarget(target)?`mech:${target.id}`:`pawn:${target.id}`;

/** Non-violent end or collapse: what the medical record blames. */
function culprit(target:LivingTarget,dead:boolean):{h?:string} {
  const record=medicalRecord(target);if(!record)return {};
  if(dead){const cause=record.death?.cause;return cause&&!['trauma','downed','unrecorded','vital-failure'].includes(cause)?{h:cause}:{};}
  if(record.psychicShockUntil416!==undefined&&record.psychicShockUntil416>record.tick)return {h:'psychic-shock'};
  return record.anesthetic?{h:'anesthetic'}:(record.bloodLoss??0)>=.45?{h:'blood-loss'}:(record.malnutrition??0)>=.6?{h:'malnutrition'}:{};
}
/** BattleLogEntry_StateTransition: Pawn_HealthTracker.MakeDowned and
 * Pawn.Kill of someone on a map. The author is the instigator of the blow
 * (or the one of the entry being applied). */
export function noteTransition653(world:World,target:LivingTarget,transition:'downed'|'died'|'exploded',instigatorKey?:string):void {
  if(!battleLogActive653(world))return;
  const key=actorKeyOf(target),blow=open?.target===key?open:undefined,author=instigatorKey??blow?.entry.a;
  const cause=blow?.kind?{h:blow.kind,...blow.part?{q:blow.part}:{}}:culprit(target,transition!=='downed');
  addBattleEntry653(world,{k:'state',x:transition,b:key,...isBattleActor653(author)&&author!==key?{a:author}:{},...cause});
}
/** Core Event_Stun: StunHandler.StunFor with addBattleLog. */
export function noteStun653(world:World,target:LivingTarget,instigatorKey?:string):void {
  const key=actorKeyOf(target);
  addBattleEntry653(world,{k:'stun',b:key,...isBattleActor653(instigatorKey)&&instigatorKey!==key?{a:instigatorKey}:{}});
}
/** BattleLogEntry_ItemUsed: a psychic lance. */
export function noteItemUsed653(world:World,user:Pawn,target:LivingTarget,item:string):void {
  addBattleEntry653(world,{k:'item',a:`pawn:${user.id}`,b:actorKeyOf(target),w:item});
}

/* ----------------------------------------------------------- save guard */
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const whole=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const text=(v:unknown,max=64):v is string=>typeof v==='string'&&v.length>0&&v.length<=max;
const only=(v:Record<string,unknown>,required:readonly string[],optional:readonly string[]):boolean=>required.every(k=>Object.hasOwn(v,k))
  &&Reflect.ownKeys(v).every(k=>typeof k==='string'&&(required.includes(k)||optional.includes(k))&&Object.getOwnPropertyDescriptor(v,k)?.enumerable===true&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value'));
const list=(v:unknown,max:number):v is unknown[]=>Array.isArray(v)&&v.length<=max&&Reflect.ownKeys(v).length===v.length+1&&v.every((_,i)=>Object.hasOwn(v,i));
const actorKey=(v:unknown):v is string=>typeof v==='string'&&/^(?:pawn|animal|mech):[1-9]\d{0,15}$/.test(v);
const logKey=(v:unknown):v is string=>actorKey(v)||typeof v==='string'&&/^[birx]:[a-zA-Z0-9-]{1,60}$/.test(v);
const word=(v:unknown):v is string=>typeof v==='string'&&/^(?:b:)?[a-zA-Z0-9-]{1,60}$/.test(v);
function validActor(v:unknown):v is BattleActor653 {
  if(!plain(v)||!only(v,['k'],['n','g','s','f','r','m'])||!actorKey(v.k))return false;
  return (v.n===undefined||text(v.n,256))&&(v.g===undefined||v.g===1)&&(v.s===undefined||word(v.s))
    &&(v.f===undefined||whole(v.f))&&['r','m'].every(k=>v[k]===undefined||whole(v[k],0,20))
    &&Object.values(v).every(x=>x!==undefined);
}
function validEntry(v:unknown,actors:ReadonlySet<string>):v is BattleEntry653 {
  if(!plain(v)||!only(v,['i','t','k'],['a','b','o','w','u','x','c','v','y','d','h','q'])||Object.values(v).some(x=>x===undefined))return false;
  if(!whole(v.i,1)||!whole(v.t)||!BATTLE_ENTRY_KINDS_653.includes(v.k as BattleEntryKind653))return false;
  if(v.c!==undefined&&(!logKey(v.c)||isBattleActor653(v.c))||v.v!==undefined&&v.v!==1)return false;
  if([v.a,v.b,v.o].some(k=>k!==undefined&&(!logKey(k)||isBattleActor653(k)&&!actors.has(k))))return false;
  if(!entryConcerns653(v as unknown as BattleEntry653).length)return false;
  return ['w','x','h','q'].every(k=>v[k]===undefined||word(v[k]))&&(v.u===undefined||v.u===1)
    &&(v.y===undefined||['miss','dodge','deflect'].includes(v.y as string))
    &&(v.d===undefined||list(v.d,64)&&v.d.length>0&&v.d.every(p=>typeof p==='string'&&/^!?[a-zA-Z0-9-]{1,60}$/.test(p)));
}
/** Strict: absent, or a whole log from schema 653 as an own data property of
 * the campaign (a map view forwards it by an accessor). */
export function validBattleLog653(input:Record<string,unknown>,version:number):boolean {
  const descriptor=Object.getOwnPropertyDescriptor(input,'battleLog653');
  const value=descriptor&&'value'in descriptor?descriptor.value as unknown:input.battleLog653;
  if(value===undefined)return !descriptor||!('value'in descriptor);
  if(version<BATTLE_LOG_SCHEMA_653||descriptor&&'value'in descriptor&&!descriptor.enumerable)return false;
  if(!plain(value)||!only(value,['next','nextBattle','actors','battles'],[])||!whole(value.next,1)||!whole(value.nextBattle,1))return false;
  if(!list(value.actors,BATTLE_ENTRY_LIMIT_653*3)||!value.actors.every(validActor))return false;
  const actors=new Set(value.actors.map(a=>(a as BattleActor653).k));
  if(actors.size!==value.actors.length||!list(value.battles,BATTLE_ENTRY_LIMIT_653))return false;
  const numbers=new Set<number>(),ids=new Set<number>();let count=0;
  for(const battle of value.battles){
    if(!plain(battle)||!only(battle,['i','t','e'],[])||!whole(battle.i,1,value.nextBattle-1)||ids.has(battle.i)||!whole(battle.t))return false;
    ids.add(battle.i);
    if(!list(battle.e,BATTLE_ENTRY_LIMIT_653)||!battle.e.length)return false;
    let previous:BattleEntry653|undefined;
    for(const entry of battle.e){
      if(!validEntry(entry,actors)||entry.i>=value.next||numbers.has(entry.i)||previous&&entry.t<previous.t)return false;
      numbers.add(entry.i);previous=entry;count++;
    }
  }
  return count<=BATTLE_ENTRY_LIMIT_653;
}
