import {expect,test} from 'vitest';
import {navigationSearchCosts379} from '../src/sim/furniture-travel.ts';
import {newMiniTurretState} from '../src/sim/mini-turret-state.ts';
import {PRISON_BREAK_AVOIDANCE_SCHEMA_544} from '../src/sim/prison-break-avoidance-544.ts';
import {startPrisonBreak} from '../src/sim/prison-break.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import type {Structure,World} from '../src/sim/types.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';
import {recruitmentUiFixture} from './scenarios/prison-camp.ts';

test('the hostile escape Lord charges the live turret grid only during its mandate',()=>{
 const {world,patientId}=recruitmentUiFixture(),prisoner=world.pawns.find(p=>p.id===patientId)!;
 const turret:Structure=fixtureBuilding(world,'mini-turret',18,22);
 turret.material='steel';turret.power={on:false,parentId:null};turret.turret=newMiniTurretState();
 const exposed=22*world.width+19;
 const base=serializeWorld(world),historical=asOldSchema(base,PRISON_BREAK_AVOIDANCE_SCHEMA_544-1);
 expect(deserializeWorld(historical)).toEqual(numberOnlyWorld(JSON.parse(historical)));
 const old=deserializeWorld(historical),oldPrisoner=old.pawns.find(p=>p.id===patientId)!;
 old.schemaVersion=(PRISON_BREAK_AVOIDANCE_SCHEMA_544-1) as World['schemaVersion'];
 expect(startPrisonBreak(old,oldPrisoner)).toBe(true);

 const ordinaryCost=navigationSearchCosts379(world,prisoner).costs?.get(exposed)??0;
 expect(navigationSearchCosts379(old,oldPrisoner).costs?.get(exposed)??0).toBe(ordinaryCost);
 expect(startPrisonBreak(world,prisoner)).toBe(true);
 const saved=serializeWorld(world),next=deserializeWorld(saved),runner=next.pawns.find(p=>p.id===patientId)!;
 expect(navigationSearchCosts379(world,prisoner).costs?.get(exposed)).toBe(ordinaryCost+45*8);
 expect(navigationSearchCosts379(next,runner).costs?.get(exposed)).toBe(ordinaryCost+45*8);
 expect(serializeWorld(next)).toBe(saved);
 prisoner.faction='outlanders';
 expect(navigationSearchCosts379(world,prisoner).costs?.get(exposed)??0).toBe(ordinaryCost);
});
