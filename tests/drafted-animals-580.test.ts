import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {attachPawnFire} from '../src/sim/fire.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {World} from '../src/sim/types.ts';
import {animalHaulingCamp459} from './scenarios/animal-hauling-v459.ts';

function trainedCamp(){
  const f=animalHaulingCamp459(),{animal,handler}=f;
  animal.training={revision:1,sinceCore:0,lastLocalCore:0,nextDecayCore:720000,tamenessWanted:true,masterId:handler.id,
    followDrafted407:true,obedience:{steps:3,learned:true,wanted:true},release:{steps:2,learned:true,wanted:true},
    rescue:{steps:2,learned:true,wanted:true}};
  handler.priorities.handle=0;
  return f;
}
// A 579 replay of the same state: loading would migrate it to 580, so the
// behaviour gate is exercised on an in-memory copy numbered 579.
const at579=(w:World)=>{const old=deserializeWorld(serializeWorld(w));old.schemaVersion=579 as World['schemaVersion'];return old;};

test('schema 580: undrafting clears the release, as Pawn_DraftController.Drafted; 579 keeps the flag',()=>{
  const {world:w,handler:p}=trainedCamp();
  expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:true}).ok).toBe(true);
  expect(applyCommand(w,{type:'release-trained-animals',pawnId:p.id,enabled:true}).ok).toBe(true);
  expect(p.animalsReleased415).toBe(true);
  const old=at579(w),oldMaster=old.pawns.find(x=>x.id===p.id)!;
  expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:false}).ok).toBe(true);
  expect(p.animalsReleased415).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
  // Redrafted: animals are not released (Core resets the flag on undraft).
  expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:true}).ok).toBe(true);
  expect(p.animalsReleased415).toBeUndefined();
  expect(applyCommand(old,{type:'draft',pawnIds:[oldMaster.id],enabled:false}).ok).toBe(true);
  expect(oldMaster.animalsReleased415).toBe(true);
});

test('schema 580: drafting the master wakes a sleeping trained follower, which joins him (Notify_MasterDraftedOrUndrafted); 579 sleeps on',()=>{
  const {world:w,animal:a,handler:p}=trainedCamp();
  a.state='sleeping';a.path=[];a.x=p.x+12;a.z=p.z;
  const old=at579(w),oldAnimal=old.wildlife!.animals.find(x=>x.id===a.id)!,oldMaster=old.pawns.find(x=>x.id===p.id)!;
  expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:true}).ok).toBe(true);
  expect(a.state).not.toBe('sleeping');
  for(let i=0;i<60&&(a.x-p.x)**2+(a.z-p.z)**2>9;i++)stepWorld(w);
  expect((a.x-p.x)**2+(a.z-p.z)**2).toBeLessThanOrEqual(9);
  expect(validateWorld(w)).toEqual([]);
  const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
  expect(applyCommand(old,{type:'draft',pawnIds:[oldMaster.id],enabled:true}).ok).toBe(true);
  expect(oldAnimal.state).toBe('sleeping');
});

test('schema 580: a drafted colonist set on fire stays drafted without destination (TryAttachFire only StopAll); 579 undrafts',()=>{
  const {world:w,handler:p}=trainedCamp();
  expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:true}).ok).toBe(true);
  const old=at579(w),oldMaster=old.pawns.find(x=>x.id===p.id)!;
  expect(attachPawnFire(w,p.id)).toBe(true);
  expect(p.draft).toBeDefined();expect(p.draft!.target).toBeNull();expect(p.draft!.queue).toEqual([]);expect(p.burning).toBeDefined();
  for(let i=0;i<200&&w.fires?.items.some(f=>f.attachedPawnId===p.id);i++)stepWorld(w);
  expect(w.fires?.items.some(f=>f.attachedPawnId===p.id)).toBe(false);
  expect(p.draft).toBeDefined();
  expect(validateWorld(w)).toEqual([]);
  expect(attachPawnFire(old,oldMaster.id)).toBe(true);
  expect(oldMaster.draft).toBeUndefined();
});
