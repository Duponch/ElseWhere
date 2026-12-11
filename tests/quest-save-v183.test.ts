import { expect, test } from 'vitest';
import { enableQuests } from '../src/sim/quests.ts';
import { validateQuests } from '../src/sim/quest-save.ts';
import { validateRaids } from '../src/sim/raid-save.ts';
import { crashlandedProfile } from '../src/sim/game-profile.ts';
import { enableCassandraRaids } from '../src/sim/cassandra-raids.ts';
import { adoptFluIncidents } from '../src/sim/flu-incidents.ts';
import { deserializeWorld, serializeWorld, validateWorld } from '../src/sim/serialization.ts';
import { applyCommand, stepWorld } from '../src/sim/engine.ts';
import { injurePawn } from '../src/sim/health.ts';
import { advanceRaids } from '../src/sim/raids.ts';
import type { JoinerQuest } from '../src/sim/quest-state.ts';
import type {World} from '../src/sim/types.ts';
import { deconstructionCamp } from './scenarios/deconstruction.ts';
import {numberOnlyWorld,readHistoricalSave} from './scenarios/old-schema.ts';

test('malformed JSON dates are rejected without coercing objects or throwing from validation',()=>{
  for(const field of ['offeredAt','acceptedAt','arrivedAt','raidAt','endedAt']){
    const w=pursued();
    w.tick=300;const q=w.quests!.entries[0]!;q.status='concluded';q.endedAt=q.raidAt!+60;
    (q as unknown as Record<string,unknown>)[field]={valueOf:0,toString:0};
    expect(()=>validateQuests(w,172)).not.toThrow();
    expect(validateQuests(w,172).length).toBeGreaterThan(0);
    expect(()=>deserializeWorld(JSON.stringify(w))).toThrow(/Invalid save/);
  }
});

test('quest delay and phase reject JSON strings, arrays and objects without coercion',()=>{
  const corruptions:[string,unknown][]=[
    ...['200',['200'],{valueOf:0,toString:0},true,null].map(value=>['raidDelay',value] as [string,unknown]),
    ...[['accepted'],{valueOf:0,toString:0},null,1].map(value=>['status',value] as [string,unknown]),
  ];
  for(const [field,value] of corruptions){
    const w=pursued();
    (w.quests!.entries[0] as unknown as Record<string,unknown>)[field]=value;
    expect(()=>validateQuests(w,172)).not.toThrow();
    expect(validateQuests(w,172).length).toBeGreaterThan(0);
    expect(()=>deserializeWorld(JSON.stringify(w))).toThrow(/Invalid save/);
  }
});

/** Prepare only the offer. Then play admissions on the real campaign clock. */
function offered(): World {
  const w = deconstructionCamp(3);
  w.scenario = { id: 'crashlanded', revision: 1, landing: { x: 16, z: 16 } };
  w.gameProfile = crashlandedProfile();
  enableCassandraRaids(w); adoptFluIncidents(w);
  enableQuests(w);
  w.quests!.serial = 1;
  w.quests!.entries = [{ id: 1, offeredAt: 0, expiresAt: 1800, name: 'Mira', profile: 0,
    joinDelay: 60, raidDelay: 200, status: 'offered' }];
  return w;
}

function accepted(): World {
  const w = offered(), q = w.quests!.entries[0]!;
  expect(applyCommand(w,{type:'answer-quest',questId:q.id,accept:true}).ok).toBe(true);
  expect(q).toMatchObject({status:'accepted',acceptedAt:0});
  return w;
}

function joined(): World {
  const w = accepted(), q = w.quests!.entries[0]!;
  stepWorld(w,q.joinDelay);
  expect(q.arrivedAt).toBe(60);
  const joiner=w.pawns.find(p=>p.id===q.pawnId);
  expect(joiner).toMatchObject({originQuestId:q.id,name:q.name,...q.entry});
  // Schema 576: the pursued joiner is a Core SpaceRefugee born with its gear.
  const worn=w.piles.filter(p=>p.owner.type==='apparel'&&p.owner.pawnId===q.pawnId);
  expect(worn.length).toBeGreaterThan(0);expect(worn.every(p=>p.kind==='apparel'&&p.quantity===1&&p.apparel?.quality==='normal')).toBe(true);
  return w;
}

function pursued(): World {
  const w = joined(), q = w.quests!.entries[0]!;
  stepWorld(w,q.raidDelay-w.tick);
  expect(q.raidAt).toBe(200);
  expect(w.raids!.active).toMatchObject({id:q.raidGroupId,originQuestId:q.id});
  return w;
}

test('schema 171 migrates without a quest and rejects either future quest field', () => {
  // Both archives were emitted by the V171 engine (0e61ada9).
  const raw=readHistoricalSave(new URL('./fixtures/legacy-asylum-171.json.gz',import.meta.url));
  const old=JSON.parse(raw);
  expect(old.schemaVersion).toBe(171);
  const migrated=deserializeWorld(raw);
  expect(migrated).toEqual(numberOnlyWorld(old));
  expect(migrated.quests).toBeUndefined();

  const injected = structuredClone(old);
  injected.quests = offered().quests;
  expect(() => deserializeWorld(JSON.stringify(injected))).toThrow(/version 171/);
  const futurePawn = structuredClone(old);
  futurePawn.pawns[0]!.originQuestId = 1;
  expect(() => deserializeWorld(JSON.stringify(futurePawn))).toThrow(/version 171/);

  const raidText=readHistoricalSave(new URL('./fixtures/legacy-asylum-raid-171.json.gz',import.meta.url));
  const oldRaid=JSON.parse(raidText);
  expect(oldRaid.schemaVersion).toBe(171);
  expect(deserializeWorld(raidText)).toEqual(numberOnlyWorld(oldRaid));
  expect(validateRaids(oldRaid,171,new Set())).toEqual([]);
  oldRaid.raids.active.originQuestId=1;
  expect(validateRaids(oldRaid,171,new Set())).toContain('Invalid active raid group.');
  expect(() => deserializeWorld(JSON.stringify(oldRaid))).toThrow(/version 171/);

  const linked=structuredClone(oldRaid);
  linked.quests=offered().quests;
  linked.raids.active.composition={budget:35,roster:['drifter']};
  expect(validateRaids(linked,172,new Set())).toEqual([]);
});

test('each prepared phase saves with one joined person and an independent physical pursuit', () => {
  const offer = offered();
  expect(validateWorld(offer)).toEqual([]);
  expect(deserializeWorld(serializeWorld(offer))).toEqual(offer);

  const response = accepted();
  expect(validateWorld(response)).toEqual([]);
  expect(deserializeWorld(serializeWorld(response))).toEqual(response);

  const arrival = joined();
  expect(validateWorld(arrival)).toEqual([]);
  expect(deserializeWorld(serializeWorld(arrival))).toEqual(arrival);

  const raid = pursued();
  expect(validateWorld(raid)).toEqual([]);
  expect(deserializeWorld(serializeWorld(raid))).toEqual(raid);
  expect(raid.raids!.active!.composition).toEqual({ budget: 35, roster: ['drifter'] });
  expect(raid.raids!.active!.members.every(id => raid.pawns.some(p => p.id === id))).toBe(true);
  expect(raid.raids!.cassandra!.pending).toEqual(offer.raids!.cassandra!.pending);
  expect(raid.raids!.rng).toBe(offer.raids!.rng);

  stepWorld(raid,60);
  expect(raid.quests!.entries[0]).toMatchObject({status:'concluded',endedAt:260});
  expect(validateWorld(raid)).toEqual([]);
  expect(deserializeWorld(serializeWorld(raid))).toEqual(raid);
});

test('quest calendar rejects malformed phases, actors, raid links and composition', () => {
  const base = pursued();
  const rejects = (change: (w: World) => void) => {
    const w = structuredClone(base);
    change(w);
    expect(validateWorld(w).length).toBeGreaterThan(0);
    expect(() => deserializeWorld(serializeWorld(w))).toThrow();
  };
  rejects(w => { w.quests!.entries[0]!.raidDelay = 180; });
  rejects(w => { delete w.pawns.find(p => p.id === w.quests!.entries[0]!.pawnId)!.originQuestId; });
  rejects(w => { w.pawns.find(p => p.id === w.quests!.entries[0]!.pawnId)!.originQuestId = 2; });
  rejects(w => { w.quests!.entries[0]!.pawnId = w.pawns[0]!.id; w.pawns[0]!.faction = 'outlaws'; });
  rejects(w => { w.quests!.entries[0]!.entry = { x: 16, z: 16 }; });
  rejects(w => { w.quests!.entries[0]!.raidGroupId!++; });
  rejects(w => { w.raids!.active!.originQuestId!++; });
  rejects(w => { w.raids!.active!.composition!.budget = 70; });
  rejects(w => { delete w.raids!.active!.originQuestId; });
  rejects(w => { w.quests!.entries[0]!.raidAt = 199; });
  rejects(w => { (w.quests!.entries[0] as JoinerQuest & { future?: true }).future = true; });
  rejects(w => { w.tick = 260; }); // The committed raid must conclude at +60.

  const malformed = structuredClone(base);
  (malformed.quests!.entries as unknown[])[0] = null;
  expect(() => validateQuests(malformed, 172)).not.toThrow();
  expect(validateQuests(malformed, 172).length).toBeGreaterThan(0);
});

test('completed pursuit retains its quest origin in the last physical raid result', () => {
  const w = pursued();
  const raider = w.pawns.find(p => p.raid?.group === w.raids!.active!.id)!;
  injurePawn(w, raider, 'brain', 'crush', 99000);
  advanceRaids(w);
  expect(w.raids!.active).toBeUndefined();
  expect(w.raids!.last!.originQuestId).toBe(1);
  expect(w.raids!.last!.composition).toEqual({ budget: 35, roster: ['drifter'] });
  expect(validateWorld(w)).toEqual([]);
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
  delete w.raids!.last!.originQuestId;
  expect(validateWorld(w).length).toBeGreaterThan(0);
  expect(validateQuests(w, 172)).toContain('Quest and raid origin do not agree.');
});

test('history preserves distinct joiner identities and terminal refusal or expiry creates no actor', () => {
  const empty = offered();
  empty.quests!.entries = []; empty.quests!.serial = 0;
  expect(validateWorld(empty)).toEqual([]);
  empty.quests!.serial = 1;
  expect(validateQuests(empty, 172)).toContain('Quest serial and history disagree.');

  const refused = offered(), q = refused.quests!.entries[0]!;
  expect(applyCommand(refused,{type:'answer-quest',questId:q.id,accept:false}).ok).toBe(true);
  expect(q).toMatchObject({status:'refused',endedAt:0});
  expect(validateWorld(refused)).toEqual([]);
  expect(refused.pawns).toHaveLength(3);
  const expired = offered(), e = expired.quests!.entries[0]!;
  stepWorld(expired,e.expiresAt);
  expect(e).toMatchObject({status:'expired',endedAt:1800});
  expect(validateWorld(expired)).toEqual([]);
  expect(expired.pawns).toHaveLength(3);

  const duplicate = pursued();
  duplicate.tick = 300;
  const old = duplicate.quests!.entries[0]!;
  old.status = 'concluded'; old.endedAt = 260;
  const later: JoinerQuest = { id: 2, offeredAt: 200, expiresAt: 2000, name: 'Sol', profile: 1,
    joinDelay: 60, raidDelay: 225, status: 'accepted', acceptedAt: 200,
    arrivedAt: 260, pawnId: old.pawnId, entry: { x: 0, z: 15 } };
  duplicate.quests!.serial = 2;
  duplicate.quests!.entries.push(later);
  expect(validateQuests(duplicate, 172)).toContain('Invalid quest joiner identity or entry.');
});
