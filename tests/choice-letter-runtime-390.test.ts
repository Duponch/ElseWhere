import {expect,test} from 'vitest';
import {dueChoiceLetter390,resolveDecisionLetter352,sendLetter352} from '../src/sim/letters-352';
import {serializeCampaign} from '../src/sim/serialization';
import {effectiveCore297} from '../src/sim/core-phase-297';
import {frontierHarness} from './frontier-runtime-harness';

test('the Worker publishes the last Core tick and executes ordered commands while its choice holds time',()=>{
  const h=frontierHarness();
  const world=h.oracle as Parameters<typeof sendLetter352>[0];
  const a=sendLetter352(world,{cls:'neutral',title:'Premier choix',text:'Choisir',offer:{kind:'arrival',id:701,expiresAt:2}})!;
  const b=sendLetter352(world,{cls:'neutral',title:'Second choix',text:'Choisir',offer:{kind:'arrival',id:702,expiresAt:2}})!;
  expect(h.request({type:'load',data:serializeCampaign(world),threatPauseMode:'never'}).reply.ok).toBe(true);
  expect(h.request({type:'speed',speed:6}).reply.ok).toBe(true);
  for(let i=1;i<=7;i++){h.at(1000+i*40);h.wake();h.drain();}
  const held=h.rows.at(-1)!;
  expect(held.packet.speed).toBe(0);
  expect(effectiveCore297(held.world)).toBe(19);
  expect(dueChoiceLetter390(held.world)?.id).toBe(a);
  expect(h.request({type:'speed',speed:6}).rows.at(-1)!.packet.speed).toBe(0);
  expect(h.request({type:'command',command:{type:'letter-open',id:a}}).reply.ok).toBe(true);
  expect(h.request({type:'command',command:{type:'letter-open',id:b}}).reply.ok).toBe(true);
  expect(effectiveCore297(h.rows.at(-1)!.world)).toBe(19);
  const adopted=h.rows.at(-1)!.world;
  expect(adopted.letters352!.archive).toEqual(expect.arrayContaining([expect.objectContaining({id:a,read:true}),expect.objectContaining({id:b,read:true})]));
  resolveDecisionLetter352(adopted,'arrival',701,'rejected');
  expect(dueChoiceLetter390(adopted)?.id).toBe(b);
  h.assertFullDecoder();
});
