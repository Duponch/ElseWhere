import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {prepareSocialTraitsDemo} from '../scripts/generate-social-traits-demo-v134.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {kindWordsMoodMemories,opinionOf} from '../src/sim/social-state.ts';
import {TICKS_PER_DAY} from '../src/sim/types.ts';
import {parseTestColonies} from '../src/ui/test-colonies.ts';

test('V134 catalog scene retains the authored personalities and a real directed exchange through replay',()=>{
  const raw=readFileSync('public/test-saves/v134/mots-gentils.json','utf8');
  const entries=parseTestColonies(JSON.parse(readFileSync('public/test-saves/manifest.json','utf8')));
  const entry=entries.find(save=>save.id==='mots-gentils-v134');
  expect(entry).toMatchObject({release:'v134',filename:'mots-gentils.json',prepared:true,pawns:2,colonists:2});
  expect(entry!.sha256).toBe(createHash('sha256').update(raw).digest('hex'));
  const world=deserializeWorld(raw),[ada,basile]=world.pawns;
  const prepared=prepareSocialTraitsDemo();
  // Schema 383 separates the recipient's opinion and mood. The V134
  // conversation stored the old bidirectional opinion with an implicit mood.
  expect(prepared.pawns[0]!.social!.memories).toEqual([]);
  expect(prepared.pawns[1]!.social!.memories).toMatchObject([
    {kind:'kind-words',otherId:ada!.id,offset:Math.fround(12.3),at:world.tick},
    {kind:'kind-words-mood',otherId:ada!.id,offset:0,at:world.tick},
  ]);
  const archivedOpinion=(otherId:number)=>[{kind:'kind-words' as const,otherId,offset:12.299999999999999,at:world.tick}];
  prepared.pawns[0]!.social!.memories=archivedOpinion(basile!.id);
  prepared.pawns[1]!.social!.memories=archivedOpinion(ada!.id);
  const {history407,...preparedLegacy}=prepared;
  expect(history407?.playLog).toEqual([expect.objectContaining({def:'KindWords',initiatorName:'Ada',recipientName:'Basile'})]);
  expect(world).toEqual(preparedLegacy);
  expect(ada!.traits).toEqual(['kind']);expect(basile!.traits).toEqual(['abrasive','bloodlust']);
  expect(opinionOf(basile!,ada!.id,world.tick)).toBeGreaterThan(0);
  expect(kindWordsMoodMemories(basile!,world.tick)).toEqual([{otherId:ada!.id,count:1,offset:5,expiresAt:world.tick+2*TICKS_PER_DAY}]);
  expect(validateWorld(world)).toEqual([]);
  const resumed=deserializeWorld(serializeWorld(world));
  for(let i=0;i<80;i++){stepWorld(world);stepWorld(resumed);}
  expect(serializeWorld(resumed)).toBe(serializeWorld(world));
});
