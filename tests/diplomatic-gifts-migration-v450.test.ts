import {expect,test} from 'vitest';
import {readFileSync,existsSync} from 'node:fs';
import {preparedGiftCamp274,GIFT_CAMP_SOURCE274} from './helpers/diplomatic-gifts-v450.ts';
import {serializeCampaign,deserializeCampaign,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {isSchema273OrLater,isSchema272OrLater} from '../src/sim/schema-compatibility-257.ts';
import {validGroupCommand} from '../src/sim/group-command-shape.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
// A number-only step is compared with the same content saved at 274 then
// migrated: later steps (297 path budget, leather apparel in policies) apply
// to both alike.
import {withHistoricalVersion} from './scenarios/old-schema.ts';
import {validCivilianPostShape} from '../src/sim/commercial-post.ts';

test.skipIf(!existsSync('tmp/prosthetics-v449/native-ui/2026-10-21T19-18-40-181Z/result.json'))('optional actual earned V449 surgical result advances strict273 by number alone',()=>{
 const text=readFileSync('tmp/prosthetics-v449/native-ui/2026-10-21T19-18-40-181Z/result.json','utf8'),before=JSON.parse(text);
 expect(before.schemaVersion).toBe(273);expect(before.pawns.find((p:{id:number})=>p.id===197).health.artificialParts[0].kind).toBe('prosthetic-leg');
 const copy=deserializeCampaign(text);expect(copy.schemaVersion).toBe(SCHEMA_VERSION);expect(validateWorld(copy)).toEqual([]);expect(JSON.parse(serializeCampaign(copy))).toEqual(JSON.parse(serializeCampaign(deserializeCampaign(withHistoricalVersion(before,274)))));expect(readFileSync('tmp/prosthetics-v449/native-ui/2026-10-21T19-18-40-181Z/result.json','utf8')).toBe(text);
});

test('closed capability and command families continue274 and reject future and old gift commands',()=>{
 for(const v of [273,274,278]){expect(isSchema273OrLater(v)).toBe(true);expect(isSchema272OrLater(v)).toBe(true);}
 for(const v of [272,SCHEMA_VERSION+1,'274',NaN])expect(isSchema273OrLater(v)).toBe(false);
 const c={type:'group-gift274',groupId:5,lines:[{pileId:17,quantity:2}],quote:'correlated'};
 expect(validGroupCommand(c,274)).toBe(true);expect(validGroupCommand(c,278)).toBe(true);
 for(const v of [254,256,273,SCHEMA_VERSION+1])expect(validGroupCommand(c,v)).toBe(false);
 for(const lines of [[],[{pileId:17,quantity:0}],[{pileId:17,quantity:1},{pileId:17,quantity:2}]])expect(validGroupCommand({...c,lines},274)).toBe(false);
});

test.skipIf(!existsSync(GIFT_CAMP_SOURCE274))('optional strict273 refuses a future gift marker on its real geographic post',()=>{
 const f=preparedGiftCamp274(),old=deserializeCampaign(serializeCampaign(f.w));if(!('pawns'in old))throw Error('Expected actual loaded campaign');
 // A whole current save can no longer be projected back to 273 (the physical
 // phase of 297 and every later field), so strict273 is checked on the real
 // post's own state: valid without the gift marker, refused with it.
 const state=structuredClone(old.worldGroups!.posts.find(p=>p.id===f.postId)!.state) as unknown as Record<string,unknown>;delete state.gifts274;
 expect(validCivilianPostShape(state,old.tick,old.nextId,273)).toBe(true);
 expect(validCivilianPostShape(state,old.tick,old.nextId,274)).toBe(true);
 expect(validCivilianPostShape({...state,gifts274:false},old.tick,old.nextId,273)).toBe(false);
 // The same-tick projection check of this test needed a valid 273 campaign,
 // which can no longer be produced from a current one: it is retired.
},600_000);
