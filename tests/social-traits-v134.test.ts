import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect,test } from 'vitest';
import { medicalCamp } from './scenarios/health.ts';
import { moodThoughts } from '../src/sim/mood.ts';
import { deserializeWorld,serializeWorld,validateWorld } from '../src/sim/serialization.ts';
import { exchangeSocial,negativeInteractionFactor,passiveSocialWeights,socialFightChance } from '../src/sim/social.ts';
import { addSocialMemory,kindWordsMoodMemories,opinionCauses,opinionOf,socialImpact } from '../src/sim/social-state.ts';
import { validateSocial } from '../src/sim/social-save.ts';
import { arrivalTraits,validTraits } from '../src/sim/traits.ts';
import { SCHEMA_VERSION,TICKS_PER_DAY,type World } from '../src/sim/types.ts';
import {socialCoreExpiry383} from '../src/sim/social-memory-core-383.ts';

test('Core social dispositions change only the eligible content and victim fight roll',()=>{
  const world=medicalCamp(2),[speaker,victim]=world.pawns;
  const base=passiveSocialWeights(world,speaker!,victim!);
  const fight=socialFightChance(world,victim!,speaker!,'insult');
  speaker!.traits=['kind'];
  expect(negativeInteractionFactor(world,speaker!,victim!)).toBe(0);
  expect(passiveSocialWeights(world,speaker!,victim!)).toMatchObject({'kind-words':.01,slight:0,insult:0,chitchat:1});
  expect(exchangeSocial(world,speaker!,victim!,'slight')).toBe(false);
  expect(exchangeSocial(world,speaker!,victim!,'insult')).toBe(false);
  speaker!.traits=['abrasive'];
  expect(passiveSocialWeights(world,speaker!,victim!).slight).toBeCloseTo(base.slight*2.3);
  expect(passiveSocialWeights(world,speaker!,victim!).insult).toBeCloseTo(base.insult*2.3);
  expect(exchangeSocial(world,speaker!,victim!,'kind-words')).toBe(false);
  victim!.traits=['bloodlust'];
  expect(socialFightChance(world,victim!,speaker!,'insult')).toBeCloseTo(fight*4);
  expect(validTraits(['kind','abrasive'],134)).toBe(false);
  expect(validTraits(['kind','bloodlust'],134)).toBe(true);
  expect(validTraits(['kind'],127)).toBe(false);
});

test('kind words are physical conversations with directed opinion and a separate two-day mood memory',()=>{
  const world=medicalCamp(2),[speaker,victim]=world.pawns;
  speaker!.traits=['kind'];
  const rng=world.rng,impact=socialImpact(speaker!);
  expect(exchangeSocial(world,speaker!,victim!,'kind-words')).toBe(true);
  expect(victim!.social!.memories).toMatchObject([{kind:'kind-words',otherId:speaker!.id,offset:Math.fround(15*Math.fround(impact))},{kind:'kind-words-mood',otherId:speaker!.id,offset:0}]);
  expect(opinionOf(victim!,speaker!.id,world.tick)).toBeGreaterThan(0);
  const expiry=socialCoreExpiry383(victim!.social!.memories[1]!.core383!,120000);
  expect(kindWordsMoodMemories(victim!,world.tick)).toEqual([{otherId:speaker!.id,count:1,offset:5,expiresAt:expiry}]);
  expect(moodThoughts(world,victim!).find(t=>t.id===`kind-words-${speaker!.id}`)?.offset).toBe(5);
  expect(speaker!.social!.last?.kind).toBe('kind-words');
  expect(speaker!.skills.social?.xp??0).toBe(0);
  expect(world.rng).toBe(rng);
  expect(validateSocial(world,127)).toContain('Invalid last interaction.');
  expect(validateWorld(world)).toEqual([]);
  expect(deserializeWorld(serializeWorld(world))).toEqual(world);
  world.tick+=12;
  expect(exchangeSocial(world,speaker!,victim!,'kind-words')).toBe(true);
  expect(kindWordsMoodMemories(victim!,world.tick)[0]?.offset).toBeCloseTo(9.5);
  world.tick=Math.max(...victim!.social!.memories.filter(m=>m.kind==='kind-words-mood').map(m=>socialCoreExpiry383(m.core383!,120000)));
  expect(kindWordsMoodMemories(victim!,world.tick)).toEqual([]);
  expect(opinionOf(victim!,speaker!.id,world.tick)).toBeGreaterThan(0);
});

test('kind words keep ten memories per speaker, decay, and reject forged old-schema data',()=>{
  const world=medicalCamp(2),[speaker,victim]=world.pawns;
  victim!.social={rng:1,memories:[]};
  for(let i=0;i<11;i++)addSocialMemory(victim!.social,speaker!.id,'kind-words',world.tick+i,1);
  world.tick+=10;
  expect(victim!.social.memories).toHaveLength(10);
  expect(opinionCauses(victim!,speaker!.id,world.tick).find(c=>c.kind==='kind-words')?.count).toBe(10);
  expect(kindWordsMoodMemories(victim!,world.tick)[0]?.offset).toBeCloseTo(5*(1-.9**10)/.1);
  expect(validateSocial(world,134)).toEqual([]);
  const raw=readFileSync(new URL('../public/test-saves/v127/grippe.json',import.meta.url),'utf8');
  const forged=JSON.parse(raw) as World;
  expect(forged.schemaVersion).toBe(127);
  const [oldSpeaker,oldVictim]=forged.pawns;
  delete oldSpeaker!.traits;
  oldVictim!.social={rng:1,memories:[]};
  addSocialMemory(oldVictim!.social,oldSpeaker!.id,'kind-words',forged.tick,1);
  expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow(/Invalid version 127 save/);
  oldVictim!.social.memories=[];oldSpeaker!.traits=['kind'];
  expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow(/Invalid version 127 save/);
  delete oldSpeaker!.traits;
  const migrated=deserializeWorld(JSON.stringify(forged));
  expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
  expect(migrated.pawns.map(p=>p.traits)).toEqual(forged.pawns.map(p=>p.traits));
  expect(migrated.pawns.every(p=>!p.social?.memories.some(m=>m.kind==='kind-words'))).toBe(true);
});

test('future arrival offers expose one authored social trait without changing existing offers or the world RNG',()=>{
  // The authored offer was acquired by playing d620b4de up to its real due tick.
  const fixture=JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/legacy-arrival-360.json.gz',import.meta.url))).toString());
  const parent=JSON.parse(fixture.world) as World,offer=parent.arrivals!.pending!;
  expect(parent.schemaVersion).toBe(360);
  expect(offer.traits).toEqual(arrivalTraits(offer.profile,offer.id));
  expect(offer.traits).toHaveLength(3);
  expect(['kind','abrasive','bloodlust']).toContain(offer.traits![2]);
  expect(parent.rng).toBe(fixture.rngBeforeOffer);
  const world=deserializeWorld(fixture.world);
  expect(world.rng).toBe(fixture.rngBeforeOffer);
  expect(world.arrivals?.pending).toMatchObject({name:offer.name,id:offer.id,traits:offer.traits});
  expect(validateWorld(world)).toEqual([]);
  expect(deserializeWorld(serializeWorld(world))).toEqual(world);
});
