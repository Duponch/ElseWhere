import {expect,test} from 'vitest';
import {generateDrifterAuthor518} from '../src/sim/drifter-author-518.ts';
import {selectStartingBookAuthor521,STARTING_BOOK_REDRESS_SCHEMA_521,type FreeBookHuman521} from '../src/sim/starting-book-redress-521.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import type {RelationshipLink} from '../src/sim/relationship-state.ts';

function freeHuman(id:number,factionId:number):FreeBookHuman521 {
 const actor=startingPawn(id,'Alma Rivage',0,0,0,50,12);
 actor.age={biologicalTicks:35*HUMAN_YEAR_TICKS,chronologicalTicks:53*HUMAN_YEAR_TICKS};
 actor.background={childhood:'settlement-child',adulthood:'merchant'};
 delete actor.health;
 return {kind:'human',actor,factionId,originMapId:null,context:{seed:0,width:200,height:200},clockCore:0,enteredAtAbsCore:0,mode:'active',free:true,items:[],packed:[]};
}

test('Drifter redress uses actual Free owners, their enumeration and the relation weight',()=>{
 const first=freeHuman(7,2),later=freeHuman(3,2),ill=freeHuman(9,2),other=freeHuman(8,3),reserve=freeHuman(10,2);
 ill.actor.state='downed';reserve.startingPawnLeftBehind=true;reserve.keepForever=true;
 const links:RelationshipLink[]=[{aId:5,bId:7,kind:'spouse',recordedAt:0}];
 const calls:number[][]=[];
 const rows=[other,first,ill,reserve,later];
 expect(selectStartingBookAuthor521(rows,links,2,{value:()=>.0239,float:(a,b)=>{calls.push([a,b]);return Math.fround(.1);}})).toBe(later);
 expect(calls).toEqual([[0,Math.fround(Math.fround(.1)+1)]]);
 expect(selectStartingBookAuthor521(rows,links,2,{value:()=>.0241,float:()=>{throw Error('The gate failed');}})).toBeUndefined();
});

test('redressing the exact original generates gear without a new Pawn or an initial illness draw',()=>{
 const original=freeHuman(7,2),keep=freeHuman(8,3),rows=[original,keep];
 const identity=original.actor,background=identity.background,age=identity.age;
 let next=100,departures=0;
 const context={factions:[{id:2,def:'Pirate',tech:5}],freeWorldPawnCount:2,allocate:()=>next++,twelfthTemperatures:[-20,-18] as const,
  redress521:{select(id:number|null,random:WorldGenerationRandom){random.value();return selectStartingBookAuthor521(rows,[],id,{value:()=>0,float:(a,b)=>random.float(a,b)});},
   depart(row:FreeBookHuman521){expect(row).toBe(original);rows.splice(rows.indexOf(row),1);departures++;}},
 };
 const previous=generateDrifterAuthor518(23,new WorldGenerationRandom(9321),undefined,{...context,allocate:undefined},STARTING_BOOK_REDRESS_SCHEMA_521-1);
 expect(previous.pawn).not.toBe(identity);expect(departures).toBe(0);
 const author=generateDrifterAuthor518(23,new WorldGenerationRandom(9321),undefined,context,STARTING_BOOK_REDRESS_SCHEMA_521);
 expect(author.pawn).toBe(identity);expect(author.pawn.background).toBe(background);expect(author.pawn.age).toBe(age);
 expect(author.credit).toMatchObject({name:'Alma Rivage',years:35});expect(author.pawn.health).toBeUndefined();
 expect(author.things.length).toBeGreaterThan(0);
 expect(author.things.map(thing=>thing.id)).toEqual(Array.from({length:author.things.length},(_,i)=>100+i));
 expect(next).toBe(100+author.things.length);expect(rows).toEqual([keep]);expect(departures).toBe(1);
});
