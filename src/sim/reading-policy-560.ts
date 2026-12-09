import {BACKGROUND_SKILL_IDS,type BackgroundSkillId} from './colonist-backgrounds.ts';
import {WEAPON_QUALITIES,type WeaponQuality} from './equipment-rules.ts';
import {NOVEL_MAX_HIT_POINTS_295,isStudyBookItem391,textbookMaxSkillLevel295,type BookState} from './book-state-295.ts';
import {projectProgress} from './research.ts';
import {isColonist} from './affiliation.ts';
import {campaignPhysicalCaptures} from './campaign-people.ts';
import type {CommandResult,MaterialPile,Pawn,World} from './types.ts';

/** Schema 560: Core's reading policies (ReadingPolicyDatabase,
 * ReadingPolicy, Dialog_ManageReadingPolicies). A policy is a shared filter
 * of the book kinds (TextBook, Schematic, Novel), their quality and hit
 * points, plus the BookEffects special filters (AllowMainResearch and the
 * twelve AllowBook<Skill> filters). A pawn without an assignment uses the
 * first policy (DefaultReadingPolicy). Automatic reading draws a random
 * valid book, preferring one that still provides an outcome
 * (BookUtility.TryGetRandomBookToRead). Ordered reading ignores the policy. */
export const READING_POLICY_SCHEMA_560=560;
export const isReadingPolicySchema560=(version:number):boolean=>Number(version)>=READING_POLICY_SCHEMA_560;
export const BOOK_KINDS_560=Object.freeze(['textbook','schematic','novel'] as const);
export type BookKind560=typeof BOOK_KINDS_560[number];
export const BOOK_KIND_LABELS_560:Readonly<Record<BookKind560,string>>=Object.freeze({textbook:'Manuels',schematic:'Schémas',novel:'Romans'});
export const BOOK_EFFECTS_560=Object.freeze(['research',...BACKGROUND_SKILL_IDS] as const);
export type BookEffect560='research'|BackgroundSkillId;
export const MAX_READING_POLICIES_560=32;
export const READING_POLICY_LABEL_MAX_560=60;
export interface ReadingPolicy560 {
 id:number;label:string;kinds:BookKind560[];
 minQuality:WeaponQuality;maxQuality:WeaponQuality;
 /** Core keeps this range in the filter but hides it in the dialog. */
 minHitPointsPercent:number;maxHitPointsPercent:number;
 deniedEffects:BookEffect560[];
}
const policy=(id:number,label:string,kinds:BookKind560[]):ReadingPolicy560=>({id,label,kinds,minQuality:'awful',maxQuality:'legendary',minHitPointsPercent:0,maxHitPointsPercent:1,deniedEffects:[]});
/** GenerateStartingPolicies without DLC: Tout, Manuels, Schémas, Romans, Aucun. */
export const initialReadingPolicies560=():ReadingPolicy560[]=>[
 policy(1,'Tout',[...BOOK_KINDS_560]),policy(2,'Manuels',['textbook']),policy(3,'Schémas',['schematic']),policy(4,'Romans',['novel']),policy(5,'Aucun',[]),
];
const DEFAULT_POLICIES_560:readonly ReadingPolicy560[]=Object.freeze(initialReadingPolicies560().map(p=>Object.freeze({...p,kinds:Object.freeze(p.kinds) as BookKind560[],deniedEffects:Object.freeze(p.deniedEffects) as BookEffect560[]})));
/** An absent registry is the starting database: migration and old saves never
 * materialise it; the first edit does. */
export const effectiveReadingPolicies560=(world:Pick<World,'readingPolicies560'>):readonly ReadingPolicy560[]=>world.readingPolicies560??DEFAULT_POLICIES_560;
export const effectiveNextReadingPolicyId560=(world:Pick<World,'nextReadingPolicyId560'>):number=>world.nextReadingPolicyId560??6;
/** Pawn_ReadingTracker.CurrentPolicy: the assignment, else the default (first). */
export function pawnReadingPolicy560(world:Pick<World,'readingPolicies560'>,pawn:Pick<Pawn,'readingPolicy560'>):ReadingPolicy560|undefined {
 const policies=effectiveReadingPolicies560(world);
 return pawn.readingPolicy560===undefined?policies[0]:policies.find(p=>p.id===pawn.readingPolicy560)??policies[0];
}
export const bookKind560=(pile:Pick<MaterialPile,'item'>):BookKind560|undefined=>pile.item==='novel'||isStudyBookItem391(pile.item)?pile.item as BookKind560:undefined;
/** GenMath.RoundedHundredth of HitPoints/MaxHitPoints, as ThingFilter reads it. */
export const bookHitPointsPercent560=(pile:Pick<MaterialPile,'damage'>):number=>Math.round(Math.max(0,Math.min(1,(NOVEL_MAX_HIT_POINTS_295-(pile.damage??0))/NOVEL_MAX_HIT_POINTS_295))*100)/100;
const effectMatches=(book:BookState|undefined,effect:BookEffect560):boolean=>{
 if(!book||book.revision!==2)return false;
 return effect==='research'?!!book.topics?.length:!!book.lessons?.some(l=>l.skill===effect);
};
/** ThingFilter.Allows for defFilter then effectFilter (onlySpecialFilters). */
export function readingPolicyAllows560(policy:ReadingPolicy560,pile:Pick<MaterialPile,'item'|'damage'|'book'>):boolean {
 const kind=bookKind560(pile);if(!kind||!policy.kinds.includes(kind))return false;
 if(policy.minHitPointsPercent>0||policy.maxHitPointsPercent<1){
  const f=bookHitPointsPercent560(pile);if(f<policy.minHitPointsPercent-1e-5||f>policy.maxHitPointsPercent+1e-5)return false;
 }
 const quality=pile.book?.quality;
 if(quality&&(policy.minQuality!=='awful'||policy.maxQuality!=='legendary')){
  const q=WEAPON_QUALITIES.indexOf(quality);if(q<WEAPON_QUALITIES.indexOf(policy.minQuality)||q>WEAPON_QUALITIES.indexOf(policy.maxQuality))return false;
 }
 for(const effect of policy.deniedEffects)if(effectMatches(pile.book,effect))return false;
 return true;
}
/** Book.ProvidesOutcome: novels always (ReadingOutcomeDoerJoyFactorModifier),
 * a textbook while one of its skills can still progress for its quality (the
 * same cap processReading295 applies; no skill is totally disabled here), a
 * schematic while one of its projects is unfinished. */
export function bookProvidesOutcome560(world:Pick<World,'research'>,pawn:Pawn,pile:Pick<MaterialPile,'item'|'book'>):boolean {
 const book=pile.book;if(!book)return false;
 if(pile.item==='novel')return true;
 if(book.revision!==2)return false;
 if(book.lessons){const max=textbookMaxSkillLevel295(book.quality);return book.lessons.some(l=>(pawn.skills[l.skill]?.level??0)<max);}
 return !!book.topics?.some(t=>t.project!==undefined&&!!world.research&&projectProgress(world.research,t.project).completedAt===undefined);
}
const label=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=READING_POLICY_LABEL_MAX_560&&!/[\u0000-\u001f\u007f]/.test(v);
const unit=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1;
function dataRecord(value:unknown,keys:readonly string[]):value is Record<string,unknown> {
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const proto=Object.getPrototypeOf(value);if(proto!==Object.prototype&&proto!==null)return false;
 const own=Reflect.ownKeys(value);
 return own.length===keys.length&&own.every(k=>{const d=Object.getOwnPropertyDescriptor(value,k)!;return typeof k==='string'&&keys.includes(k)&&d.enumerable&&Object.hasOwn(d,'value');});
}
const uniqueOf=<T extends string>(v:unknown,allowed:readonly T[]):v is T[]=>Array.isArray(v)&&Reflect.ownKeys(v).length===v.length+1&&v.every(x=>(allowed as readonly unknown[]).includes(x))&&new Set(v).size===v.length;
const POLICY_KEYS=['id','label','kinds','minQuality','maxQuality','minHitPointsPercent','maxHitPointsPercent','deniedEffects'];
export function validReadingPolicy560(value:unknown):value is ReadingPolicy560 {
 try{
  if(!dataRecord(value,POLICY_KEYS)||!Number.isSafeInteger(value.id)||(value.id as number)<1||!label(value.label))return false;
  if(!uniqueOf(value.kinds,BOOK_KINDS_560)||!uniqueOf(value.deniedEffects,BOOK_EFFECTS_560))return false;
  const lo=WEAPON_QUALITIES.indexOf(value.minQuality as WeaponQuality),hi=WEAPON_QUALITIES.indexOf(value.maxQuality as WeaponQuality);
  return lo>=0&&hi>=lo&&unit(value.minHitPointsPercent)&&unit(value.maxHitPointsPercent)&&(value.minHitPointsPercent as number)<=(value.maxHitPointsPercent as number);
 }catch{return false;}
}
/** Both fields together, from 560 only; ids unique and below the counter.
 * Map views forward the campaign's fields through accessors, so the values
 * are read, not their descriptors (an unset registry reads as undefined). */
export function validReadingPolicyRegistry560(world:object,version:number):boolean {
 try{
  const w=world as Partial<Pick<World,'readingPolicies560'|'nextReadingPolicyId560'>>,policies=w.readingPolicies560,n=w.nextReadingPolicyId560;
  if(!isReadingPolicySchema560(version))return policies===undefined&&n===undefined;
  if((policies===undefined)!==(n===undefined))return false;if(policies===undefined)return true;
  if(!Number.isSafeInteger(n)||n!<2||!Array.isArray(policies)||!policies.length||policies.length>MAX_READING_POLICIES_560||Reflect.ownKeys(policies).length!==policies.length+1)return false;
  const ids=new Set<number>();
  for(const p of policies){if(!validReadingPolicy560(p)||ids.has(p.id)||p.id>=n!)return false;ids.add(p.id);}
  return true;
 }catch{return false;}
}
/** A pawn's assignment names a policy of the effective registry (frozen
 * archives may keep an id below the counter). */
export function validPawnReadingPolicy560(pawn:object,world:Pick<World,'readingPolicies560'|'nextReadingPolicyId560'>,version:number,frozen=false):boolean {
 if(!Object.hasOwn(pawn,'readingPolicy560'))return !('readingPolicy560'in pawn);
 const d=Object.getOwnPropertyDescriptor(pawn,'readingPolicy560')!;
 if(!isReadingPolicySchema560(version)||!d.enumerable||!Object.hasOwn(d,'value')||!Number.isSafeInteger(d.value)||d.value<1||d.value>=effectiveNextReadingPolicyId560(world))return false;
 return frozen||effectiveReadingPolicies560(world).some(p=>p.id===d.value);
}
export const copyReadingPolicy560=(p:ReadingPolicy560):ReadingPolicy560=>({...p,kinds:[...p.kinds],deniedEffects:[...p.deniedEffects]});
/** Migration 559 → 560. The two legacy values (1: every book read
 * automatically, 2: no automatic reading) become Core's starting policies
 * Tout (the default, so the field is dropped) and Aucun (5), wherever the
 * person is held (maps, caravans, departures, archives). Nothing else changes;
 * the registry stays absent, i.e. the five starting policies. */
export function migrateReadingPolicies560(input:unknown):void {
 const stack:unknown[]=[input];
 while(stack.length){
  const node=stack.pop();
  if(node===null||typeof node!=='object')continue;
  if(Array.isArray(node)){for(const v of node)if(v!==null&&typeof v==='object')stack.push(v);continue;}
  const o=node as Record<string,unknown>;
  for(const k in o){const v=o[k];if(v!==null&&typeof v==='object')stack.push(v);}
  if(!Object.hasOwn(o,'readingPolicy295'))continue;
  const legacy=o.readingPolicy295;delete o.readingPolicy295;
  if(legacy===2)o.readingPolicy560=5;
 }
}

export type ReadingPolicyCommand560=
 |{type:'reading-policy-assign-560';pawnId:number;policyId:number}
 |{type:'reading-policy-create-560';copyFromId?:number;label?:string}
 |{type:'reading-policy-update-560';policyId:number;label:string;kinds:BookKind560[];minQuality:WeaponQuality;maxQuality:WeaponQuality;deniedEffects:BookEffect560[]}
 |{type:'reading-policy-delete-560';policyId:number}
 |{type:'reading-policy-default-560';policyId:number};
export const isReadingPolicyCommand560=(command:unknown):command is ReadingPolicyCommand560=>!!command&&typeof command==='object'&&typeof (command as {type?:unknown}).type==='string'
 &&['reading-policy-assign-560','reading-policy-create-560','reading-policy-update-560','reading-policy-delete-560','reading-policy-default-560'].includes((command as {type:string}).type);
/** Every person whose tracker can name a policy: local, away and frozen
 * owners of the campaign (PawnsFinder.AllMapsWorldAndTemporary_AliveOrDead). */
function policyHolders(world:World):Pawn[] {
 const seen=new Set<Pawn>(),out:Pawn[]=[];
 for(const capture of campaignPhysicalCaptures(world))for(const slot of capture.owners.pawnOwners){const p=slot.pawn!;if(!seen.has(p)){seen.add(p);out.push(p);}}
 return out;
}
/** The registry is materialised on the first edit; the map views forward it
 * to the campaign. */
function ownedRegistry(world:World):ReadingPolicy560[] {
 if(!world.readingPolicies560){world.readingPolicies560=initialReadingPolicies560();world.nextReadingPolicyId560=6;}
 return world.readingPolicies560;
}
const invalid=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
export function applyReadingPolicyCommand560(world:World,command:ReadingPolicyCommand560):CommandResult {
 if(!isReadingPolicySchema560(world.schemaVersion))return invalid('Politiques de lecture indisponibles.');
 const policies=effectiveReadingPolicies560(world);
 if(command.type==='reading-policy-assign-560'){
  const pawn=world.pawns.find(p=>p.id===command.pawnId);
  if(!pawn||!isColonist(pawn)||pawn.prisoner||pawn.visitor||pawn.state==='dead')return invalid('Lecteur indisponible.');
  if(!policies.some(p=>p.id===command.policyId))return invalid('Politique de lecture introuvable.');
  // JobDriver_Reading does not check the policy: a reading under way goes on.
  pawn.readingPolicy560=command.policyId;return {ok:true};
 }
 if(command.type==='reading-policy-create-560'){
  const source=command.copyFromId===undefined?undefined:policies.find(p=>p.id===command.copyFromId);
  if(command.copyFromId!==undefined&&!source)return invalid('Politique à copier introuvable.');
  if(command.label!==undefined&&!label(command.label))return invalid('Nom de politique invalide.');
  if(policies.length>=MAX_READING_POLICIES_560)return invalid('Limite de politiques atteinte.');
  const registry=ownedRegistry(world),id=world.nextReadingPolicyId560!;
  if(!Number.isSafeInteger(id+1))return invalid('Limite de politiques atteinte.');
  // MakeNewReadingPolicy: every book allowed; Duplicate copies the filters.
  const made=source?{...copyReadingPolicy560(source),id}:policy(id,'',[...BOOK_KINDS_560]);
  made.label=command.label?.trim()||`Politique de lecture ${id}`;
  registry.push(made);world.nextReadingPolicyId560=id+1;return {ok:true};
 }
 const index=policies.findIndex(p=>p.id===command.policyId);
 if(index<0)return invalid('Politique de lecture introuvable.');
 if(command.type==='reading-policy-update-560'){
  const next={id:command.policyId,label:command.label,kinds:BOOK_KINDS_560.filter(k=>command.kinds?.includes(k)),minQuality:command.minQuality,maxQuality:command.maxQuality,
   minHitPointsPercent:policies[index]!.minHitPointsPercent,maxHitPointsPercent:policies[index]!.maxHitPointsPercent,deniedEffects:BOOK_EFFECTS_560.filter(e=>command.deniedEffects?.includes(e))};
  if(!label(command.label)||!uniqueOf(command.kinds,BOOK_KINDS_560)||!uniqueOf(command.deniedEffects,BOOK_EFFECTS_560)||!validReadingPolicy560({...next,label:command.label.trim()}))return invalid('Politique de lecture invalide.');
  ownedRegistry(world)[index]={...next,label:command.label.trim()};return {ok:true};
 }
 const holders=policyHolders(world),first=policies[0]!.id;
 if(command.type==='reading-policy-default-560'){
  if(index===0)return {ok:true};
  // SetDefault swaps the first entry. People without an assignment keep the
  // policy they were using (Core materialises CurrentPolicy on first read).
  for(const p of holders)if(isColonist(p)&&p.readingPolicy560===undefined)p.readingPolicy560=first;
  const registry=ownedRegistry(world),a=registry[0]!;registry[0]=registry[index]!;registry[index]=a;return {ok:true};
 }
 // TryDelete: refused while a living person uses it; others forget it.
 if(policies.length===1)return invalid('Conservez au moins une politique de lecture.');
 const uses=(p:Pawn)=>p.readingPolicy560===command.policyId||p.readingPolicy560===undefined&&command.policyId===first;
 const user=holders.find(p=>isColonist(p)&&p.state!=='dead'&&uses(p));
 if(user)return invalid(`Politique utilisée par ${user.name}.`);
 for(const p of holders)if(p.readingPolicy560===command.policyId)delete p.readingPolicy560;
 ownedRegistry(world).splice(index,1);return {ok:true};
}
