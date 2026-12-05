import {expect,test} from 'vitest';
import {drawStartingBookRelations522,STARTING_BOOK_RELATIONS_SCHEMA_522} from '../src/sim/starting-book-relations-522.ts';
import {ORIGIN_BLOOD_RELATIONS_496,ORIGIN_PARTNER_RELATIONS_496,type OriginPerson496} from '../src/sim/starting-origin-relations-496.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';

function person(id:number,sex:'male'|'female',years:number):OriginPerson496 {
 const pawn=startingPawn(id,'Alma Rivage',0,0,0,50,12);
 pawn.appearance!.sex=sex;pawn.age={biologicalTicks:years*HUMAN_YEAR_TICKS,chronologicalTicks:years*HUMAN_YEAR_TICKS};
 return {pawn,factionId:2,tech:4,player:false};
}

test('the partner draw uses the same discovery array after two real parents are created',()=>{
 const existing=person(7,'female',26),author=person(8,'male',28),discovery=[existing];
 const sampled:Array<{min:number;max:number}>=[],created:OriginPerson496[]=[];
 const effects=drawStartingBookRelations522(author,discovery,[],[],{version:STARTING_BOOK_RELATIONS_SCHEMA_522,
  factionId:author.factionId,tech:4,player:false,allowGay:true,generateNonFamily:true,colonistFactor:1,hostile:()=>false},
  {value:()=>1,float:(a,b)=>(a+b)/2,integer(min,max){
    sampled.push({min,max});
    if(max===ORIGIN_BLOOD_RELATIONS_496.length)return ORIGIN_BLOOD_RELATIONS_496.indexOf('sibling');
    if(max===ORIGIN_PARTNER_RELATIONS_496.length)return ORIGIN_PARTNER_RELATIONS_496.indexOf('ex-lover');
    return min;
   }},
  {generateParent(request){const row=person(9+created.length,request.sex,request.biologicalYears);created.push(row);return row;},birthName:()=>undefined},()=>true);
 expect(effects.parents).toEqual(created);
 expect(effects.parents.map(row=>row.pawn.appearance?.sex)).toEqual(['female','male']);
 expect(effects.links.filter(link=>link.kind==='parent').map(({aId,bId})=>[aId,bId])).toEqual([[7,9],[8,9],[7,10],[8,10]]);
 expect(sampled.filter(({max})=>max===1)).toHaveLength(80);
 expect(discovery).toEqual([existing]);
 expect(effects.adaptations).toEqual([]);
});
