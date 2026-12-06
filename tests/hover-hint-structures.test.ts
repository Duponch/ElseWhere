import {expect,test} from 'vitest';
import type {Structure} from '../src/sim/types';
import {HOVER_HINT_KINDS,HoverHintStructures} from '../src/render/hover-hint-structures';
import {structure} from './furniture-resident-fixtures';

const KINDS=['wall','vent','bed','cooler','sun-lamp','horseshoes','table','tube-television','wind-turbine','vent','cooler','door','sun-lamp','horseshoes'] as const;
const town=():Structure[]=>KINDS.map((kind,index)=>structure(kind,100+index,3+index%5,4+index%3));

test('a search limited to a hinted kind finds the same structure in the list as among all structures',()=>{
  const all=town(),hints=new HoverHintStructures(),list=hints.read(all);
  expect(list).toEqual(all.filter(s=>HOVER_HINT_KINDS.has(s.kind)));
  for(const kind of HOVER_HINT_KINDS)for(let x=0;x<10;x++)for(let z=0;z<8;z++){
    const here=(s:Structure)=>s.kind===kind&&s.x===x&&s.z===z;
    expect(list.find(here)).toBe(all.find(here));expect(list.some(here)).toBe(all.some(here));
  }
});

test('the list is kept for a frozen array only, and follows a new array',()=>{
  const hints=new HoverHintStructures(),open=town();
  // An open array may gain members: read again each time.
  const first=hints.read(open);open.push(structure('vent',900,9,9));
  expect(hints.read(open)).not.toBe(first);expect(hints.read(open).at(-1)!.id).toBe(900);
  const frozen=Object.freeze(town()),kept=hints.read(frozen);
  expect(hints.read(frozen)).toBe(kept);
  const next=Object.freeze([...frozen,structure('cooler',901,1,1)]);
  expect(hints.read(next)).toEqual(next.filter(s=>HOVER_HINT_KINDS.has(s.kind)));expect(hints.read(next).at(-1)!.id).toBe(901);
  expect(hints.read(frozen)).toEqual(kept);
});
