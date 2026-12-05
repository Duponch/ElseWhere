import {expect,test} from 'vitest';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {WEAPON_QUALITIES} from '../src/sim/equipment-rules.ts';
import {validBookState391} from '../src/sim/book-state-295.ts';
import {materializeStartingLooseItems501,newStartingLoosePile501,validStartingLooseItemReceipts501} from '../src/sim/starting-loose-items-501.ts';
import {drawCoreTextbookLessons513,generateStartingBook513,STARTING_BOOK_SCHEMA_513} from '../src/sim/starting-books-513.ts';
import {CORE_STARTING_POSSESSION_DEFS_512,CORE_STARTING_POSSESSION_DEFS_513} from '../src/sim/starting-possession-defs-501.ts';
import {projectProgress,researchCost,researchUnlocked} from '../src/sim/research.ts';
import {schematicParents} from '../src/sim/schematic-subjects.ts';

const schema=STARTING_BOOK_SCHEMA_513,pawn=startingPawn(8,'Camille',0,0,0,0);
function birth(def:string,quality=2){
 const world={schemaVersion:schema,nextId:23},calls:number[][]=[];
 const selected=[{pawn,descriptor:{serial:1,generation:0,possessions501:[{def,count:1}]}}];
 const [entry]=materializeStartingLooseItems501(world,{selected},{integer(min,max){calls.push([min,max]);return quality;}},{type:'starting-pod',podId:31});
 if(!entry||!('pile'in entry))throw Error('La possession doit être un livre physique.');
 return {world,entry,calls,selected};
}

test('all Core starting books become individual real books with equal-chance quality, author and retained subjects',()=>{
 for(const [def,item] of [['Novel','novel'],['TextBook','textbook'],['Schematic','schematic']] as const){
  for(const [qualityIndex,quality] of WEAPON_QUALITIES.entries()){
   const {world,entry,calls}=birth(def,qualityIndex);
   expect(calls).toEqual([[0,7]]);expect(world.nextId).toBe(24);
   expect(entry.receipt).toMatchObject({id:23,pawnId:8,def,count:1,book513:{quality}});
   expect(entry.pile).toMatchObject({id:23,item,kind:'book',quantity:1,owner:{type:'starting-pod',podId:31},forbidden:true});
   expect(entry.pile.book?.author).toBeTruthy();expect(entry.pile.book?.description).toContain(entry.pile.book!.author);
   expect(validBookState391(entry.pile.book,item,schema)).toBe(true);
   expect(validStartingLooseItemReceipts501([entry.receipt],2,schema)).toBe(true);
   const loaded=JSON.parse(JSON.stringify(entry.receipt));
   expect(newStartingLoosePile501(loaded,entry.pile.owner,schema)).toEqual(entry.pile);
   expect(entry.pile.book).not.toBe(entry.receipt.book513);
   if(entry.pile.book?.revision===2){
    const subjects=(entry.pile.book.lessons?.map(row=>row.skill)??entry.pile.book.topics?.map(row=>row.coreDef))!;
    expect([1,2]).toContain(subjects.length);expect(new Set(subjects).size).toBe(subjects.length);
    expect(subjects.every(subject=>typeof subject==='string'&&subject.length>0)).toBe(true);
    const restored=newStartingLoosePile501(loaded,entry.pile.owner,schema)!.book!;
    if(restored.revision===2)expect(restored.lessons??restored.topics).not.toBe(loaded.book513.lessons??loaded.book513.topics);
   }
  }
 }
});

test('textbooks use XML skill order and Core distinct draws, including the 1.25 shared reward in float arithmetic',()=>{
 const calls:unknown[][]=[];
 const lessons=drawCoreTextbookLessons513('normal',{chance(value){calls.push(['chance',value]);return true;},range(min,max){calls.push(['range',min,max]);return 0;}});
 expect(calls).toEqual([['chance',.25],['range',0,12],['range',0,11]]);
 const gain=Math.fround(Math.fround(Math.fround(.1)*1.25)/2);
 expect(lessons).toEqual([{skill:'shooting',gain},{skill:'intellectual',gain}]);
 expect(drawCoreTextbookLessons513('legendary',{chance:()=>false,range:()=>11})).toEqual([{skill:'intellectual',gain:Math.fround(.2)}]);
});

test('installed author names are bounded by the saved book text contract',()=>{
 const first='É'.repeat(80),last='L'.repeat(80),nick='N'.repeat(80);
 const context={bank:{firstMale:[first],firstFemale:[first],nickMale:[nick],nickFemale:[nick],nickUnisex:[nick],last:[last]},usedWords:[],usedNicknames:[]};
 const book=generateStartingBook513('novel',23,'normal',{schemaVersion:SCHEMA_VERSION},context);
 expect(book.author).toHaveLength(96);expect(book.description).toContain(book.author);
 expect(validBookState391(book,'novel',schema)).toBe(true);
});

test('schematics choose unfinished eligible projects from the actual initial research state',()=>{
 const world={schemaVersion:SCHEMA_VERSION,research:{project:null,points:0}};
 const book=generateStartingBook513('schematic',42,'excellent',world);
 expect(book.revision).toBe(2);
 if(book.revision===2&&book.topics)for(const topic of book.topics){
  expect(schematicParents(topic.project!).every(parent=>researchUnlocked(world,parent))).toBe(true);
  expect(researchUnlocked(world,topic.project!)).toBe(false);
 }
 if(book.revision===2&&book.topics)for(const topic of book.topics){
  const state=projectProgress(world.research,topic.project!);state.points=researchCost(topic.project!);state.completedAt=0;
 }
 const next=generateStartingBook513('schematic',42,'excellent',world);
 if(book.revision===2&&book.topics&&next.revision===2&&next.topics)expect(next.topics.every(topic=>!book.topics!.some(old=>old.coreDef===topic.coreDef))).toBe(true);
});

test('book metadata has strict future admission, rejects foreign matter and getters, and is never regenerated by reload',()=>{
 const {entry,selected}=birth('TextBook');
 const old={schemaVersion:schema-1,nextId:23};
 expect(materializeStartingLooseItems501(old,{selected},{integer(){throw Error('Historical omission must consume no draw');}},{type:'ground',x:0,z:0})).toEqual([undefined]);
 expect(old.nextId).toBe(23);expect(validStartingLooseItemReceipts501([entry.receipt],2,schema-1)).toBe(false);
 expect(newStartingLoosePile501(entry.receipt,entry.pile.owner,schema-1)).toBeUndefined();
 expect(newStartingLoosePile501(entry.receipt,entry.pile.owner,schema,'awful')).toBeUndefined();
 const missing={...entry.receipt};delete missing.book513;
 const bad=[missing,{...entry.receipt,book513:undefined},{...entry.receipt,def:'Novel'},{...entry.receipt,def:'Beer'},
  {...entry.receipt,stuff507:'steel'},{...entry.receipt,stuff512:'cloth'},{...entry.receipt,color512:{r:1,g:1,b:1,a:1}},
  {...entry.receipt,book513:{...entry.receipt.book513!,author:undefined}},{...entry.receipt,unknown:1}];
 for(const row of bad)expect(validStartingLooseItemReceipts501([row],2,schema)).toBe(false);
 let reads=0;const accessor={...entry.receipt};Object.defineProperty(accessor,'book513',{enumerable:true,get(){reads++;throw Error('Must not execute');}});
 expect(validStartingLooseItemReceipts501([accessor],2,schema)).toBe(false);expect(reads).toBe(0);
 const literal=JSON.parse(JSON.stringify(entry.receipt));literal.book513.title='Le livre conservé';
 expect(newStartingLoosePile501(literal,entry.pile.owner,schema)!.book!.title).toBe('Le livre conservé');
});

test('only prospective catalogue representation changes; historical possession pools and ordering stay intact',()=>{
 expect(CORE_STARTING_POSSESSION_DEFS_513.map(row=>row.def)).toEqual(CORE_STARTING_POSSESSION_DEFS_512.map(row=>row.def));
 for(const def of ['Novel','TextBook','Schematic']){
  expect(CORE_STARTING_POSSESSION_DEFS_512.find(row=>row.def===def)?.represented).toBe(false);
  expect(CORE_STARTING_POSSESSION_DEFS_513.find(row=>row.def===def)?.represented).toBe(true);
 }
});
