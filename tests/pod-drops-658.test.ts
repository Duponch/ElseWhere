/** Schema 658: pods that fall on a foreign settlement at the edge or in the
 * middle (PawnsArrivalModeWorker_EdgeDrop, _CenterDrop), through the real
 * generation of the place, then its saving and its reload. */
import {beforeAll,expect,test} from 'vitest';
import type {World} from '../src/sim/types.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {deserializeCampaign,serializeCampaign,validateWorld} from '../src/sim/serialization.ts';
import {drop658,prepareCampaign658} from './scenarios/settlement-drop-658.ts';

beforeAll(prepareCampaign658,180000);
const border=(w:World,p:{x:number;z:number})=>Math.min(p.x,p.z,w.width-1-p.x,w.height-1-p.z);
const settled=(map:World,ids:number[])=>ids.map(id=>map.pawns.find(p=>p.id===id)!);

test('658: an edge drop puts each pod near the border of the settlement’s map, its goods on the ground beside it',()=>{
  const {home,map,ids,piles}=drop658('edge'),people=settled(map,ids);
  expect(people.every(Boolean)).toBe(true);
  expect(Math.min(...people.map(p=>border(map,p)))).toBeLessThan(40);
  expect(Math.hypot(people[0]!.x-people[1]!.x,people[0]!.z-people[1]!.z)).toBeLessThan(30);
  const steel=map.piles.filter(p=>p.item==='steel'&&p.owner.type==='ground'&&people.some(q=>Math.hypot(q.x-(p.owner as {x:number}).x,q.z-(p.owner as {z:number}).z)<8));
  expect(steel.reduce((n,p)=>n+p.quantity,0)).toBe(80);void piles;
  expect(validateWorld(home)).toEqual([]);
  const saved=serializeCampaign(home),again=deserializeCampaign(saved) as World;expect(serializeCampaign(again)).toBe(saved);
  stepWorld(home,40);stepWorld(again,40);expect(serializeCampaign(again)).toBe(serializeCampaign(home));
},300000);

test('658: a centre drop falls in the middle of the settlement',()=>{
  const {home,map,ids}=drop658('center'),people=settled(map,ids),centre={x:map.width/2,z:map.height/2};
  expect(Math.max(...people.map(p=>Math.hypot(p.x-centre.x,p.z-centre.z)))).toBeLessThan(45);
  expect(validateWorld(home)).toEqual([]);
},300000);
