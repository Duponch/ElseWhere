import {expect,test} from 'vitest';
import {administerAnesthetic} from '../src/sim/anesthetic.ts';
import {advanceBeautyNeeds,BEAUTY_PERCEPTION_SCHEMA_548} from '../src/sim/beauty-need.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {pawnBody} from '../src/sim/health-rules.ts';
import {RoomTopologyCache} from '../src/sim/room-topology.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import type {World} from '../src/sim/types.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';

test('blind beauty tends to neutral and an unconscious pawn or free visitor does not sample the room',()=>{
 const w=medicalCamp(4),old=asOldSchema(serializeWorld(w),BEAUTY_PERCEPTION_SCHEMA_548-1);
 expect(deserializeWorld(old)).toEqual(numberOnlyWorld(JSON.parse(old)));
 const historical=deserializeWorld(old);historical.schemaVersion=(BEAUTY_PERCEPTION_SCHEMA_548-1) as World['schemaVersion'];
 for(const colony of [w,historical]){
  const [blind,patient,visitor,awake]=colony.pawns;
  blind!.beauty=49;blind!.health=createMedicalRecord(colony.tick);
  blind!.health.missing=[{part:'left-eye',bornAt:colony.tick},{part:'right-eye',bornAt:colony.tick}];
  expect(pawnBody(blind!).capacities.sight).toBe(0);
  patient!.beauty=55;patient!.health=createMedicalRecord(colony.tick);
  expect(administerAnesthetic(patient!.health,()=>.5)).toBe(true);
  expect(pawnBody(patient!).canBeAwake).toBe(false);
  visitor!.beauty=55;visitor!.faction='outlanders';
  awake!.beauty=55;
  advanceBeautyNeeds(colony,new RoomTopologyCache().read(colony));
 }
 expect(w.pawns.map(pawn=>pawn.beauty)).toEqual([50,55,55,54.36]);
 expect(historical.pawns.map(pawn=>pawn.beauty)).toEqual([48.36,54.36,54.36,54.36]);
});
