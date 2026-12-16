import {expect,test} from 'vitest';
import {VerseRand} from '../src/sim/verse-rand.ts';
import {chooseNaturalQuest446,naturalQuestHit446,naturalQuestOpportunity446,coreQuestCycleSeed446,validCoreQuestCycle446,canAdoptNaturalQuest446,type NaturalQuestInput446} from '../src/sim/natural-quests-446.ts';
import {newQuestCalendar263} from '../src/sim/world-quest-calendar-263.ts';
import {readCoreQuestCycle446} from '../src/import/rimworld/import-quest-cycle-446.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';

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

test('Core world target uses the four-argument hash, signed identity and active component 20',()=>{
 const source={worldRandom:-123456789,settledAtCore:0};
 expect([0,1,2].map(cycle=>coreQuestCycleSeed446(source.worldRandom,cycle))).toEqual([-2057270,-1568141211,-1164856684]);
 expect([0,1,2,3].map(cycle=>naturalQuestHit446(1,cycle,1,source))).toEqual([70000,681000,1571000,1921000]);
 expect(naturalQuestHit446(999,1,1,source)).toBe(naturalQuestHit446(1,1,1,source));
 expect(naturalQuestHit446(1,1,1,{...source,settledAtCore:1234})).toBe(683000);
 const calendar=newQuestCalendar263(1200000,318777,[1]);calendar.coreCycle446=source;
 naturalQuestOpportunity446(calendar,1800000);
 const stream={...calendar.natural446!};
 expect(naturalQuestOpportunity446(calendar,1921000)).toBe(true);
 expect(calendar.natural446).toEqual(stream);
 expect(naturalQuestOpportunity446(calendar,1921000)).toBe(false);
});

test('a shifted Core settlement cycle never drops an already recorded legacy opportunity',()=>{
 const calendar=newQuestCalendar263(360000,318777,[1]);calendar.coreCycle446={worldRandom:-123456789,settledAtCore:1234};
 calendar.pendingCore=623000;
 const original=JSON.stringify(calendar);
 expect(canAdoptNaturalQuest446(calendar,602000)).toBe(false);
 expect(naturalQuestOpportunity446(calendar,602000)).toBe(false);expect(JSON.stringify(calendar)).toBe(original);
 calendar.pendingCore=null;
 expect(canAdoptNaturalQuest446(calendar,624000)).toBe(true);
 expect(naturalQuestOpportunity446(calendar,624000)).toBe(false);
 expect(calendar.natural446?.firstCycle).toBe(2);
});

test('cycle source import reads only actual Core-only identity and validates signed bounds',()=>{
 const save={game:parseXml('<game><tickManager><lastSettleTicks>1234</lastSettleTicks></tickManager></game>'),world:{node:parseXml('<world><info><persistentRandomValue>-123456789</persistentRandomValue></info></world>'),grid:null},meta:{gameVersion:'1.6.4871',modIds:['ludeon.rimworld'],modNames:['Core']},storyteller:'Cassandra'};
 expect(readCoreQuestCycle446(save,360000)).toEqual({worldRandom:-123456789,settledAtCore:1234});
 expect(readCoreQuestCycle446({...save,storyteller:'Phoebe'},360000)).toEqual({worldRandom:-123456789,settledAtCore:1234});
 // Schema 629: Randy's RandomQuest comp index is known (13), so his saves are read like the others'.
 expect(readCoreQuestCycle446({...save,storyteller:'Randy'},360000)).toEqual({worldRandom:-123456789,settledAtCore:1234});
 expect(readCoreQuestCycle446({...save,storyteller:'Tutor'},360000)).toBeUndefined();
 expect(readCoreQuestCycle446({...save,meta:{...save.meta,modIds:['ludeon.rimworld','ludeon.rimworld.royalty']}},360000)).toBeUndefined();
 expect(readCoreQuestCycle446({...save,world:{node:parseXml('<world><info/></world>'),grid:null}},360000)).toBeUndefined();
 expect(validCoreQuestCycle446({worldRandom:-2147483648,settledAtCore:0},360000)).toBe(true);
 expect(validCoreQuestCycle446({worldRandom:2147483648,settledAtCore:0},360000)).toBe(false);
 expect(validCoreQuestCycle446({worldRandom:1,settledAtCore:360001},360000)).toBe(false);
 expect(validCoreQuestCycle446({worldRandom:1,settledAtCore:0,seed:1},360000)).toBe(false);
});
