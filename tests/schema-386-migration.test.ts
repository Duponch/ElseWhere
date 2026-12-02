import {expect,test} from 'vitest';
import {medicalCamp} from './scenarios/health';
import {deserializeWorld,serializeWorld,validateCampaignSchema385} from '../src/sim/serialization';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema';

test('385 migrates by number only, without creating a queue or granting resources',()=>{
 const current=serializeWorld(medicalCamp(1));
 const old=JSON.parse(asOldSchema(current,385));
 expect(validateCampaignSchema385(old)).toEqual([]);
 expect(deserializeWorld(JSON.stringify(old))).toEqual(numberOnlyWorld(old));
 old.pawns[0].orderedQueue378=[{type:'order-job',pawnId:old.pawns[0].id+1,jobId:1,queue:false}];
 expect(validateCampaignSchema385(old)).not.toEqual([]);
 expect(()=>deserializeWorld(JSON.stringify(old))).toThrow('Invalid version385 save');
});

test('both import floor layers and an existing queue survive the schema 385 migration',()=>{
 const world=medicalCamp(1),pawn=world.pawns[0]!;
 world.tiles[0]={terrain:'soft-sand',floor:'ancient-concrete'};
 pawn.orderedQueue378=[{type:'clean-room',pawnId:pawn.id,x:pawn.x,z:pawn.z}];
 const current=serializeWorld(world);
 const old=JSON.parse(asOldSchema(current,385));
 expect(validateCampaignSchema385(old)).toEqual([]);
 expect(deserializeWorld(JSON.stringify(old))).toEqual(numberOnlyWorld(old));
 expect(()=>deserializeWorld(asOldSchema(current,384))).toThrow('Invalid version384 save');
});
