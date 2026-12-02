import {expect,test} from 'vitest';
import {VerseRand} from '../src/sim/verse-rand.ts';
import {chooseNaturalQuest446,naturalQuestHit446,naturalQuestOpportunity446,type NaturalQuestInput446} from '../src/sim/natural-quests-446.ts';
import {newQuestCalendar263} from '../src/sim/world-quest-calendar-263.ts';

class Draws extends VerseRand {
 constructor(readonly draws:number[]){super(0);}
 override get value():number {const result=this.draws.shift();if(result===undefined)throw Error('Unexpected random draw');return result;}
}
const input:NaturalQuestInput446={points:500,progress:20,daysPassed:30,adjustedPopulation:0,adaptationDays:8,recent:[],canRun:()=>true};

test('population tickets include both unsupported Core rescue roots and pursued joiner at .6',()=>{
 expect(chooseNaturalQuest446(new Draws([.1,.2,.2]),input)).toBe('downed-refugee');
 expect(chooseNaturalQuest446(new Draws([.1,.9,.2]),input)).toBe('prisoner-joiner');
 expect(chooseNaturalQuest446(new Draws([.1,.2,.9]),input)).toBe('pursued-joiner');
});
test('failed population CanRun falls back once; failed nonpopulation does not invent a population ticket',()=>{
 expect(chooseNaturalQuest446(new Draws([.1,.5]),{...input,canRun:key=>key==='item-stash'})).toBe('item-stash');
 expect(chooseNaturalQuest446(new Draws([.9]),{...input,canRun:key=>key==='pursued-joiner'})).toBeNull();
});
test('minimum points/progress, CanRun and every occurrence in recent history change weights',()=>{
 expect(chooseNaturalQuest446(new Draws([.9,.2,.2]),{...input,points:0,progress:0})).toBe('item-stash');
 expect(chooseNaturalQuest446(new Draws([.1,.9,.9]),{...input,recent:['pursued-joiner']})).toBe('prisoner-joiner');
 expect(chooseNaturalQuest446(new Draws([.1,.9]),{...input,canRun:key=>key!=='prisoner-joiner'})).toBe('pursued-joiner');
});
test('seeded ten-day opportunities retain three-day spacing and do not consume the chooser stream',()=>{
 const seed=318777,hits=Array.from({length:40},(_,cycle)=>naturalQuestHit446(seed,cycle,1)!);
 expect(hits.slice(0,8)).toEqual([157000,909000,1259000,2202000,2612000,3299000,4117000,4600000]);
 expect(hits.every((hit,index)=>hit>=index*600000&&hit<(index+1)*600000)).toBe(true);
 expect(hits.every((hit,index)=>index===0||hit-hits[index-1]!>=180000)).toBe(true);
 expect(naturalQuestHit446(seed,0,0)).toBeNull();
 const calendar=newQuestCalendar263(1200000,seed,[1]);
 naturalQuestOpportunity446(calendar,1800000);
 const saved=JSON.stringify(calendar),restored=JSON.parse(saved) as typeof calendar;
 const hit=naturalQuestHit446(calendar.natural446!.seed,3,1)!;
 for(let core=1801000;core<=hit;core+=1000)expect(naturalQuestOpportunity446(calendar,core)).toBe(core===hit);
 expect(naturalQuestOpportunity446(calendar,hit)).toBe(false);
 expect(calendar.natural446!.iterations).toBe(0);
 naturalQuestOpportunity446(restored,hit);
 expect(restored).toEqual(calendar);
});
