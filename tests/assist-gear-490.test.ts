import {expect,test} from 'vitest';
import {drawAssistGearState490} from '../src/sim/assist-gear-490.ts';
import type {RaidKind331} from '../src/sim/raid-factions-331.ts';
function stream(values:number[]){let calls=0;return {draw:()=>{const value=values[calls++];if(value===undefined)throw Error('Unexpected generated gear draw');return value;},get calls(){return calls;}};}
test('quality uses the Core down/up/base branch at 0.1 and 0.2',()=>{
 for(const [roll,quality] of [[.099,'normal'],[.1,'excellent'],[.199,'excellent'],[.2,'good'],[1,'good']] as const){
  const s=stream([roll]);expect(drawAssistGearState490('town-councilman',100,s.draw)).toEqual({quality,hitPoints:100});expect(s.calls).toBe(1);
 }
});
test('inherited poor, normal and good bases apply to both weapon and apparel postprocessing',()=>{
 for(const [kind,quality] of [['tribal-archer','poor'],['tribal-warrior','poor'],['tribal-hunter','normal'],['tribal-heavy-archer','normal'],['mercenary-gunner','normal'],['town-councilman','good']] as const){
  const s=stream([.5,1]);expect(drawAssistGearState490(kind,100,s.draw)).toEqual({quality,hitPoints:100});
 }
});
test('flat default HP ranges take no HP draw; nonzero ranges still draw above full HP',()=>{
 for(const kind of ['tribal-heavy-archer','tribal-berserker','tribal-chief-ranged','tribal-chief-melee','town-councilman'] as RaidKind331[]){
  const s=stream([.5]);expect(drawAssistGearState490(kind,80,s.draw).hitPoints).toBe(80);expect(s.calls).toBe(1);
 }
 const s=stream([.5,1]);expect(drawAssistGearState490('mercenary-gunner',100,s.draw).hitPoints).toBe(100);expect(s.calls).toBe(2);
});
test('postprocessed wear uses Core tie-to-even rounding, minimum one, and never grants HP above maximum',()=>{
 expect(drawAssistGearState490('tribal-archer',5,stream([.5,0]).draw).hitPoints).toBe(2);
 expect(drawAssistGearState490('tribal-archer',7,stream([.5,0]).draw).hitPoints).toBe(4);
 expect(drawAssistGearState490('tribal-penitent',1,stream([.5,0]).draw).hitPoints).toBe(1);
 expect(drawAssistGearState490('tribal-penitent',80,stream([.5,1]).draw).hitPoints).toBe(80);
});
test('a worn low-tier item keeps its independent poor-quality result and the Core HP fraction',()=>{
 const s=stream([.5,0]);expect(drawAssistGearState490('tribal-penitent',80,s.draw)).toEqual({quality:'poor',hitPoints:16});expect(s.calls).toBe(2);
});
