import {expect,test,vi} from 'vitest';
import {generateDrifterAuthor518,DRIFTER_MOBILE_AUTHOR_SCHEMA_524} from '../src/sim/drifter-author-518.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';

const clinical=vi.hoisted(()=>({births:[] as number[]}));
vi.mock('../src/sim/starting-initial-health-496.ts',async importOriginal=>{
 const core=await importOriginal<typeof import('../src/sim/starting-initial-health-496.ts')>();
 return {...core,generateStartingInitialHealth496:(...args:Parameters<typeof core.generateStartingInitialHealth496>)=>{
  const [pawn,,,options]=args;
  const result=core.generateStartingInitialHealth496(...args);
  if(options?.pawnKind==='Drifter'&&(options.version??0)>=DRIFTER_MOBILE_AUTHOR_SCHEMA_524){
   clinical.births.push(pawn.id);
   if(clinical.births.length===1)pawn.health!.death={tick:0,cause:'vital-failure'};
  }
  return result;
 }};
});

test('a late clinical refusal advances the book stream without giving the rejected birth equipment or parents',()=>{
 let next=100;
 const prepared:number[]=[],committed:number[]=[];
 const random=new WorldGenerationRandom(9321);
 const author=generateDrifterAuthor518(23,random,undefined,{
  factions:[{id:2,def:'Pirate',tech:5}],freeWorldPawnCount:0,allocate:()=>next++,discovery:{people:[],links:[]},
  relate522(person){prepared.push(person.pawn.id);return {adaptations:[],commit:()=>{committed.push(person.pawn.id);}};},
 },DRIFTER_MOBILE_AUTHOR_SCHEMA_524);
 expect(clinical.births).toEqual([100,101]);
 expect(prepared).toEqual([100,101]);expect(committed).toEqual([101]);
 expect(author.pawn.id).toBe(101);
 expect(author.pawn.health!.death).toBeUndefined();
 expect(author.things.map(thing=>thing.id)).toEqual(Array.from({length:author.things.length},(_,i)=>102+i));
 expect(author.things.length).toBeGreaterThan(0);
});
