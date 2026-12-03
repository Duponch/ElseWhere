import {WEAPON_QUALITIES,type WeaponQuality} from './equipment-rules.ts';
import {BACKGROUND_SKILL_IDS,type BackgroundSkillId} from './colonist-backgrounds.ts';
import {RESEARCH_PARENT_LABELS} from './research-prerequisites.ts';
import {drawCoreSchematicTopics} from './schematic-subjects.ts';
import {VerseRand,hashCombineInt} from './verse-rand.ts';
import type {World} from './types.ts';
import type {ResearchProject} from './research.ts';

/** Core 1.6.4871 Novel facts. HP have one authority: MaterialPile.damage. */
export const NOVEL_ITEM_295='novel' as const;
export const NOVEL_MAX_HIT_POINTS_295=60;
export const NOVEL_TITLE_MAX_LENGTH_295=96;
export const NOVEL_DESCRIPTION_MAX_LENGTH_295=640;
export const NOVEL_JOY_FACTORS_295=Object.freeze([1.2,1.4,1.6,1.8,2,2.25,2.5] as const);
/** BookOutcomeDoerGainSkillExp caps its lesson, not the reading driver's
 * separate Intellectual experience. The cap is checked before each tick. */
export const TEXTBOOK_MAX_SKILL_LEVELS_295=Object.freeze([2,5,8,10,12,14,16] as const);
export const textbookMaxSkillLevel295=(quality:WeaponQuality):number=>TEXTBOOK_MAX_SKILL_LEVELS_295[WEAPON_QUALITIES.indexOf(quality)]!;
export interface NovelBook295 {revision:1;quality:WeaponQuality;title:string;description:string;author?:string}
export type StudyBookItem391='textbook'|'schematic';
export interface TextbookLesson391 {skill:BackgroundSkillId;gain:number}
export interface SchematicTopic391 {coreDef:string;project?:ResearchProject;gain:number}
type StudyBook391=Omit<NovelBook295,'revision'>&{revision:2}&(
 {lessons:TextbookLesson391[];topics?:never}|{topics:SchematicTopic391[];lessons?:never});
export type BookState=NovelBook295|StudyBook391;
export const isStudyBookItem391=(item:unknown):item is StudyBookItem391=>item==='textbook'||item==='schematic';
export const novelJoyFactor295=(quality:WeaponQuality):number=>NOVEL_JOY_FACTORS_295[WEAPON_QUALITIES.indexOf(quality)]!;

const text=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length>0&&v.length<=max&&v.trim()===v&&!/[\u0000-\u001f\u007f]/.test(v);
/** Strict data-only book state; inspecting a getter must never run its body. */
export function isNovelBook295(value:unknown,version=295):value is NovelBook295 {
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 try{
  const proto=Object.getPrototypeOf(value);if(proto!==Object.prototype&&proto!==null)return false;
  const keys=Reflect.ownKeys(value);if(keys.length!==4+Number(version>=391&&Object.hasOwn(value,'author'))||keys.some(k=>typeof k!=='string'||!['revision','quality','title','description',...version>=391?['author']:[]].includes(k)))return false;
  const fields=Object.getOwnPropertyDescriptors(value);
  if(keys.some(k=>!fields[k as string]?.enumerable||!Object.hasOwn(fields[k as string]!,'value')))return false;
  return fields.revision?.value===1&&(WEAPON_QUALITIES as readonly unknown[]).includes(fields.quality?.value)
   &&text(fields.title?.value,NOVEL_TITLE_MAX_LENGTH_295)&&text(fields.description?.value,NOVEL_DESCRIPTION_MAX_LENGTH_295)
   &&(!Object.hasOwn(fields,'author')||text(fields.author?.value,NOVEL_TITLE_MAX_LENGTH_295));
 }catch{return false;}
}
function dataRecord(value:unknown,required:readonly string[],optional:readonly string[]=[]):value is Record<string,unknown> {
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const proto=Object.getPrototypeOf(value);
 return (proto===Object.prototype||proto===null)&&required.every(k=>Object.hasOwn(value,k))
  &&Reflect.ownKeys(value).every(k=>{
   const d=Object.getOwnPropertyDescriptor(value,k)!;
   return typeof k==='string'&&(required.includes(k)||optional.includes(k))&&d.enumerable&&Object.hasOwn(d,'value');
  });
}
export function validBookState391(value:unknown,item:unknown,version:number):value is BookState {
 if(item==='novel')return isNovelBook295(value,version);
 if(version<391||!isStudyBookItem391(item))return false;
 const field=item==='textbook'?'lessons':'topics';
 if(!dataRecord(value,['revision','quality','title','description',field],['author'])||value.revision!==2
   ||!(WEAPON_QUALITIES as readonly unknown[]).includes(value.quality)||!text(value.title,NOVEL_TITLE_MAX_LENGTH_295)||!text(value.description,NOVEL_DESCRIPTION_MAX_LENGTH_295)
   ||Object.hasOwn(value,'author')&&!text(value.author,NOVEL_TITLE_MAX_LENGTH_295))return false;
 const rows=value[field],seen=new Set<unknown>();
 if(!Array.isArray(rows)||rows.length<1||rows.length>12||Reflect.ownKeys(rows).length!==rows.length+1)return false;
 for(let i=0;i<rows.length;i++){
  const slot=Object.getOwnPropertyDescriptor(rows,i),row=slot?.value;
  if(!slot?.enumerable||!dataRecord(row,item==='textbook'?['skill','gain']:['coreDef','gain'],item==='textbook'?[]:['project'])
    ||typeof row.gain!=='number'||!Number.isFinite(row.gain)||row.gain<=0||row.gain>1)return false;
  if(item==='textbook'&&!(BACKGROUND_SKILL_IDS as readonly unknown[]).includes(row.skill))return false;
  if(item==='schematic'&&(!text(row.coreDef,96)||!/^[A-Za-z0-9_]+$/.test(row.coreDef)
    ||Object.hasOwn(row,'project')&&(typeof row.project!=='string'||!Object.hasOwn(RESEARCH_PARENT_LABELS,row.project))))return false;
  const id=item==='textbook'?row.skill:row.coreDef;
  if(seen.has(id))return false;seen.add(id);
 }
 return true;
}
export function copyBookState(book:BookState):BookState {
 if(book.revision===1)return copyNovelBook295(book);
 if(book.lessons)return {...book,lessons:book.lessons.map(row=>({...row}))};
 return {...book,topics:book.topics.map(row=>({...row}))};
}
export const copyNovelBook295=(book:NovelBook295):NovelBook295=>({...book});

const TITLE_START=['Le chemin','Le dernier été','La maison','Les voix','Le jardin','La promesse','Le voyage','Les lumières'] as const;
const TITLE_END=['des lucioles','au bord du ciel','de la vallée oubliée','sous la pluie','des jours tranquilles','derrière les collines','de la petite gare','au-delà du fleuve'] as const;
const STORIES=[
 'Une voyageuse suit un ancien sentier et découvre les histoires des personnes qui vivent encore au bord du chemin.',
 'Deux amis se retrouvent après des années et tentent de terminer un ouvrage commencé durant leur enfance.',
 'Dans une maison isolée, une famille apprend à vivre ensemble au rythme des saisons et des visiteurs inattendus.',
 'Un jardin laissé à l’abandon devient le point de rencontre de voisins qui ne se connaissaient pas encore.',
 'Une lettre oubliée conduit une jeune personne de village en village, entre souvenirs et rencontres nouvelles.',
 'Au terme d’un long voyage, une petite communauté décide de construire un nouveau foyer au bord d’un fleuve.',
 'Le gardien d’une gare presque déserte recueille les récits des rares voyageurs et reprend goût au départ.',
 'Deux sœurs échangent leurs souvenirs d’un été et cherchent ce qui les a éloignées sans vraiment les séparer.',
] as const;
/** Read by the lore registry (src/lore); the lists are unchanged. */
export {TITLE_START as NOVEL_TITLE_STARTS_295,TITLE_END as NOVEL_TITLE_ENDS_295,STORIES as NOVEL_STORIES_295};
/** Only quality consumes the commercial stream (two draws, same bounded
 * Gaussian as visitor stock). Original fiction has an identity-local stream;
 * neither lookup nor copying regenerates the saved text. */
function drawBookQuality(identity:number,random:()=>number):WeaponQuality {
 if(!Number.isSafeInteger(identity)||identity<=0)throw RangeError('Invalid Novel identity.');
 const draw=()=>{const n=random();if(!Number.isFinite(n)||n<0||n>=1)throw RangeError('Invalid Novel commercial draw.');return n;};
 const gaussian=Math.sqrt(-2*Math.log(Math.max(1/4294967296,draw())))*Math.sin(2*Math.PI*draw());
 return WEAPON_QUALITIES[Math.max(2,Math.min(5,Math.floor(2.5+gaussian)))]!;
}
export function generateNovelBook295(identity:number,random:()=>number):NovelBook295 {
 const quality=drawBookQuality(identity,random);
 let seed=((identity>>>0)^Math.floor(identity/4294967296)^0xb00c4295)>>>0;if(!seed)seed=1;
 const select=<T>(values:readonly T[]):T=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;seed>>>=0;return values[seed%values.length]!;};
 return {revision:1,quality,title:`${select(TITLE_START)} ${select(TITLE_END)}`,description:select(STORIES)};
}

/** Original copy from the colony's book supplier. */
export function generateStudyBook391(item:StudyBookItem391,identity:number,random:()=>number,world:Pick<World,'research'|'schemaVersion'>):StudyBook391 {
 const quality=drawBookQuality(identity,random);
 if(item==='textbook'){
  const skill=BACKGROUND_SKILL_IDS[identity%BACKGROUND_SKILL_IDS.length]!;
  const label={construction:'construction',mining:'extraction',plants:'culture',animals:'élevage',
   crafting:'artisanat',artistic:'arts',cooking:'cuisine',medicine:'médecine',intellectual:'méthode scientifique',
   social:'vie sociale',shooting:'tir',melee:'combat rapproché'}[skill];
  return {revision:2,quality,title:`Manuel de ${label}`,description:`Des exercices et des exemples pratiques de ${label}.`,
   lessons:[{skill,gain:[.05,.075,.1,.125,.15,.175,.2][WEAPON_QUALITIES.indexOf(quality)]!}]};
 }
 // Subjects use the book's private stream. The complete Core author draw
 // remains adapted until the ordinary author generator is available.
 const local=new VerseRand(hashCombineInt(identity,0));
 local.rangeFloat(100,200); // The age draw precedes author and subjects.
 const topics=drawCoreSchematicTopics(world,quality,local);
 const subject=topics.map(topic=>RESEARCH_PARENT_LABELS[topic.project!]).join(' et ');
 return {revision:2,quality,title:(`Schéma · ${subject}`).slice(0,NOVEL_TITLE_MAX_LENGTH_295).trimEnd(),
  description:`Un dossier technique sur ${subject}.`,topics};
}
