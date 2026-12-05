import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {advanceMedical} from '../src/sim/injury-evolution.ts';
import {addResolvedInjury,createMedicalRecord,injuryBleed,medicalPain,tendInjury} from '../src/sim/injury-state.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {asOldSchema} from './scenarios/old-schema';

it('retains the Core beam burn and its attached body part through a strict reload',()=>{
  const base=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
  // The beam fixture predates sheep wool (454); use an already admitted wool.
  const source=base.replace('<stuff>WoolSheep</stuff>','<stuff>WoolMuffalo</stuff>')
    .replace('<def>Cut</def><severity>2</severity>','<def>BeamWound</def><severity>2</severity>');
  const w=convertRwsSave(readRwsSave(source),{planet:false}).world;
  expect(w.piles.filter(p=>p.item==='muffalo-wool-pants')).toHaveLength(1);
  const wounds=(world:typeof w)=>world.pawns.flatMap(p=>p.health?.injuries??[]).filter(i=>i.kind==='beam-wound');
  expect(wounds(w)).toEqual([expect.objectContaining({part:expect.any(String),severity:2000})]);
  const save=serializeWorld(w);
  expect(wounds(deserializeWorld(save))).toEqual(wounds(w));
  for(const old of [409,410,411])expect(wounds(deserializeWorld(asOldSchema(save,old)))).toEqual([]);
});

it('bleeds with the Core beam coefficient, keeps separate burns and heals when tended',()=>{
  const h=createMedicalRecord();
  const first=addResolvedInjury(h,'left-arm','beam-wound',2000,()=>.99)!;
  const second=addResolvedInjury(h,'left-arm','beam-wound',1000,()=>.99)!;
  expect(h.injuries).toHaveLength(2);
  expect(medicalPain(h)).toBeCloseTo(.0375);
  const reference=createMedicalRecord();
  const gunshot=addResolvedInjury(reference,'left-arm','gunshot',2000,()=>.99)!;
  expect(injuryBleed(h,first)).toBe(injuryBleed(reference,gunshot));
  expect(injuryBleed(h,first)).toBeGreaterThan(0);
  tendInjury(h,first.id,800);
  tendInjury(h,second.id,800);
  expect(injuryBleed(h,first)).toBe(0);
  advanceMedical(h,6000,{phase:0,posture:'bed',starving:false,restingBonus:true},()=>.5);
  expect(h.injuries).toEqual([]);
});
