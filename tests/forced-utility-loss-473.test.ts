import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {medicalCamp} from './scenarios/health';
import {asNumberOnly,asOldSchema,withoutForcedUtilityLoss473} from './scenarios/old-schema';
import {assessMedical,createMedicalRecord,medicalBleedUnits,medicalPain} from '../src/sim/injury-state';
import {validateMedicalRecord} from '../src/sim/injury-validation';
import {reconcilePawnHealth} from '../src/sim/health';
import {generalRemovalOptions459} from '../src/sim/general-removal-459';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {SCHEMA_VERSION} from '../src/sim/types';
import {ImportContext} from '../src/import/rimworld/convert';
import {ImportNotes} from '../src/import/rimworld/notes';
import {importHealth} from '../src/import/rimworld/convert-pawns';
import {readRwsSave} from '../src/import/rimworld/rws-save';
import {parseXml} from '../src/import/rimworld/xml';
import {HUMAN_PART_MAP} from '../src/import/rimworld/map-pawns';
import {ANIMAL_SPECIES_IDS} from '../src/sim/animal-species';
import {medicalModel} from '../src/sim/body-model';
import type {MedicalRecord} from '../src/sim/injury-types';

const valid=(record:MedicalRecord,version:number=SCHEMA_VERSION)=>validateMedicalRecord(record,true,true,true,true,false,false,true,true,true,true,true,version);

test('473 admits only the forced existing utility loss and preserves strict historical admission',()=>{
  const record=createMedicalRecord(100),healthy=assessMedical(record);
  record.missing.push({part:'waist',bornAt:100});
  expect(valid(record)).toBeNull();
  expect(valid(record,472)).toBe('Invalid medical record');
  expect(medicalPain(record)).toBe(.125);
  expect(medicalBleedUnits(record)).toBe(360000);
  const healed={...record,missing:[{part:'waist' as const,bornAt:100,tended:true as const}]};
  expect(medicalPain(healed)).toBe(0);expect(medicalBleedUnits(healed)).toBe(0);
  expect(assessMedical(healed)).toEqual(healthy);
  expect(generalRemovalOptions459(createMedicalRecord(100),SCHEMA_VERSION).some(option=>option.part==='waist')).toBe(false);
  for(const mutation of [
    (r:MedicalRecord)=>r.missing.push({...r.missing[0]!}),
    (r:MedicalRecord)=>r.missing[0]!.bornAt=101,
    (r:MedicalRecord)=>r.missing[0]!.part='torso',
    (r:MedicalRecord)=>r.injuries.push({id:r.nextInjuryId++,part:'waist',kind:'surgical-cut',severity:1,bornAt:100}),
  ]){
    const changed=structuredClone(record);mutation(changed);expect(valid(changed)).toBe('Invalid medical record');
  }
});

test('473 keeps a forced RWS MissingBodyPart at its real human index without producing an ordinary operation',()=>{
  const world=medicalCamp(),pawn=world.pawns[0]!,save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
  const ctx=new ImportContext({...save,ticksGame:world.tick*10},save.maps[0]!,world,new ImportNotes(),false);
  const before={rng:world.rng,id:world.nextId,piles:structuredClone(world.piles)},index=HUMAN_PART_MAP.indexOf('waist');
  const node=parseXml(`<thing><healthTracker><hediffSet><hediffs><li Class="Hediff_MissingPart"><def>MissingBodyPart</def><part><body>Human</body><index>${index}</index></part><tickAdded>${world.tick*10-100}</tickAdded><isFresh>False</isFresh><lastInjury>SurgicalCut</lastInjury></li></hediffs></hediffSet></healthTracker></thing>`);
  importHealth(ctx,pawn,node,false);reconcilePawnHealth(world,pawn);
  expect(pawn.health!.missing).toEqual([{part:'waist',bornAt:world.tick-10,tended:true}]);
  expect(ctx.notes.summary('health').dropped).toBe(0);
  expect({rng:world.rng,id:world.nextId,piles:world.piles}).toEqual(before);
  expect(validateWorld(world)).toEqual([]);
  const json=serializeWorld(world);expect(serializeWorld(deserializeWorld(json))).toBe(json);
  expect(()=>deserializeWorld(asOldSchema(json,472))).toThrow(/Invalid version472 save/);
  const historical=withoutForcedUtilityLoss473(json),old=asOldSchema(historical,472);
  expect(serializeWorld(deserializeWorld(old))).toBe(asNumberOnly(historical,472));
});

test('473 utility permission follows the actual native model and cannot invent a site on any animal',()=>{
  // The Core animal catalogue includes the Monkey body. Its exact anatomy,
  // like the quadrupeds, has no utility slot to lose.
  for(const body of ANIMAL_SPECIES_IDS){
    const model=medicalModel({body,tick:100,animalBirthTick:0,animalGrowth:1});
    expect(model.byId.waist,body).toBeUndefined();
  }
});
