import {expect,test} from 'vitest';
import {visitorTradeFixture} from './scenarios/visitors';
import {asOldSchema,asNumberOnly} from './scenarios/old-schema';
import {deserializeWorld,serializeWorld,validateCampaignSchema383,validateWorld} from '../src/sim/serialization';

test('383 to 384 migrates by number alone, without arresting or changing the relationship of a visitor',()=>{
 // Projected to 383: a visit born as schema 574 made it (its 575 gear is unknown there).
 const {world}=visitorTradeFixture(2,574),current=serializeWorld(world),old=asOldSchema(current,383);
 expect(validateCampaignSchema383(JSON.parse(old))).toEqual([]);
 const migrated=deserializeWorld(old);expect(validateWorld(migrated)).toEqual([]);
 expect(serializeWorld(migrated)).toEqual(asNumberOnly(current,383));
 expect(migrated.pawns.filter(p=>p.visitor).map(p=>p.id)).toEqual(world.pawns.filter(p=>p.visitor).map(p=>p.id));
 expect(migrated.visitors).toEqual(world.visitors);
});
