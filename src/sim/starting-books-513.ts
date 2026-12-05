import {BACKGROUND_SKILL_IDS,type BackgroundSkillId} from './colonist-backgrounds.ts';
import {WEAPON_QUALITIES,type WeaponQuality} from './equipment-rules.ts';
import {copyBookState,validBookState391,NOVEL_TITLE_STARTS_295,NOVEL_TITLE_ENDS_295,NOVEL_STORIES_295,type BookState,type TextbookLesson391} from './book-state-295.ts';
import {drawBookAuthor513} from './book-author-513.ts';
import {RESEARCH_PARENT_LABELS} from './research-prerequisites.ts';
import {drawCoreSchematicTopics} from './schematic-subjects.ts';
import {hashCombineInt} from './verse-rand.ts';
import {WorldGenerationRandom} from './world-generation-random.ts';
import type {StartingNameContext} from './starting-name-bank.ts';
import type {World} from './types.ts';
import type {BookAuthorContext518} from './book-author-context-518.ts';

export const STARTING_BOOK_SCHEMA_513=513;
const ITEMS={TextBook:'textbook',Schematic:'schematic',Novel:'novel'} as const;
export function startingBookItem513(def:string):'textbook'|'schematic'|'novel'|undefined {
 return Object.hasOwn(ITEMS,def)?ITEMS[def as keyof typeof ITEMS]:undefined;
}
export interface BookSubjectRandom513 {chance(chance:number):boolean;range(min:number,max:number):number}
/** Book's Rand.Block is Verse's float-returning range. The existing private
 * counter stream shares its integer/value sequence; only the float range's
 * intermediate rounding differs from the older world-generation wrapper. */
class BookRandom513 extends WorldGenerationRandom {
 override float(min:number,max:number):number {
  min=Math.fround(min);max=Math.fround(max);
  if(!Number.isFinite(min)||!Number.isFinite(max))throw Error('Invalid book random float range');
  return max<=min?min:Math.fround(this.value()*(max-min)+min);
 }
}
const labels:Readonly<Record<BackgroundSkillId,string>>={shooting:'tir',melee:'combat rapproché',construction:'construction',mining:'extraction',cooking:'cuisine',
 plants:'culture',animals:'élevage',crafting:'artisanat',artistic:'arts',medicine:'médecine',social:'vie sociale',intellectual:'méthode scientifique'};

/** BookOutcomeDoerGainSkillExp: definition order, 25% two distinct skills,
 * partial random permutation, +25% shared reward, then float division. */
export function drawCoreTextbookLessons513(quality:WeaponQuality,random:BookSubjectRandom513):TextbookLesson391[] {
 const pool=[...BACKGROUND_SKILL_IDS],requested=random.chance(.25)?2:1,chosen:BackgroundSkillId[]=[];
 for(let remaining=pool.length;remaining>0&&chosen.length<requested;remaining--){
  const index=random.range(0,remaining);chosen.push(pool[index]!);pool[index]=pool[remaining-1]!;
 }
 const base=Math.fround([.05,.075,.1,.125,.15,.175,.2][WEAPON_QUALITIES.indexOf(quality)]!);
 const gain=Math.fround((chosen.length>1?Math.fround(base*1.25):base)/chosen.length);
 return chosen.map(skill=>({skill,gain}));
}

/** StartingPawnUtility uses equal-chance quality, not commercial Gaussian.
 * PostQualitySet invokes Book.GenerateBook in HashCombineInt(ThingID,0).
 * It reads age before a generated author and subjects. Original French prose
 * uses the same local stream; copying/loading never repeats these draws. */
export function generateStartingBook513(item:'textbook'|'schematic'|'novel',identity:number,quality:WeaponQuality,world:{readonly schemaVersion:number;readonly research?:World['research']},nameContext?:StartingNameContext,authorContext?:BookAuthorContext518):BookState {
 if(world.schemaVersion<STARTING_BOOK_SCHEMA_513||!Number.isSafeInteger(identity)||identity<1||identity>2147483647||!WEAPON_QUALITIES.includes(quality))throw Error('La naissance du livre ne correspond pas à sa version ou à son identité.');
 const random=new BookRandom513(hashCombineInt(identity,0));
 random.float(100,200); // CompProperties_Book.ageYearsRange, before author.
 const author=drawBookAuthor513(identity,random,nameContext,world.schemaVersion,authorContext);
 // Installed names are user data and can be longer than the saved book's
 // text contract. Preserve their full credit when it fits; bound the same
 // author string in both saved author and prose when it does not.
 author.name=author.name.slice(0,96).trimEnd();
 const subjects:BookSubjectRandom513={chance:p=>p>=1||p>0&&random.value()<Math.fround(p),range:(a,b)=>random.integer(a,b)};
 const credit=`${author.name} a rédigé cet ouvrage à ${author.years} ans.`;
 if(item==='novel'){
  const title=`${NOVEL_TITLE_STARTS_295[random.integer(0,NOVEL_TITLE_STARTS_295.length)]} ${NOVEL_TITLE_ENDS_295[random.integer(0,NOVEL_TITLE_ENDS_295.length)]}`;
  return {revision:1,quality,title,description:`${NOVEL_STORIES_295[random.integer(0,NOVEL_STORIES_295.length)]} ${credit}`,author:author.name};
 }
 if(item==='textbook'){
  const lessons=drawCoreTextbookLessons513(quality,subjects),subject=lessons.map(row=>labels[row.skill]).join(' et ');
  return {revision:2,quality,title:`Manuel de ${subject}`,description:`Des exercices et des exemples pratiques de ${subject}. ${credit}`,author:author.name,lessons};
 }
 // The reader takes the current World shape for research but compares the
 // supplied version at runtime, including for historical generation fixtures.
 const topics=drawCoreSchematicTopics(world as Pick<World,'research'|'schemaVersion'>,quality,subjects);
 const subject=topics.map(row=>RESEARCH_PARENT_LABELS[row.project!]).join(' et ');
 return {revision:2,quality,title:(`Schéma · ${subject}`).slice(0,96).trimEnd(),description:`Un dossier technique sur ${subject}. ${credit}`,author:author.name,topics};
}
export function validStartingBook513(value:unknown,def:string,version:number):value is BookState {
 const item=startingBookItem513(def);
 return version>=STARTING_BOOK_SCHEMA_513&&!!item&&validBookState391(value,item,version)&&Object.hasOwn(value as object,'author');
}
export const copyStartingBook513=(book:BookState):BookState=>copyBookState(book);
