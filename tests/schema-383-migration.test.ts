import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction';
import {asOldSchema} from './scenarios/old-schema';
import {deserializeWorld,serializeWorld,validateCampaignSchema382,validateWorld} from '../src/sim/serialization';

test('the 382 to 383 migration preserves existing explicit policies and the exact old physical state',()=>{
 const world=deconstructionCamp(1,32);
 const old=asOldSchema(serializeWorld(world),382),source=JSON.parse(old);
 expect(validateCampaignSchema382(source)).toEqual([]);
 const migrated=deserializeWorld(old);
 expect(migrated.schemaVersion).toBe(383);expect(validateWorld(migrated)).toEqual([]);
 const comparison=JSON.parse(old);comparison.schemaVersion=383;
 expect(JSON.parse(serializeWorld(migrated))).toEqual(comparison);
});
