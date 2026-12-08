import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {asOldSchema,numberOnlyWorld,withoutSleepClamor545} from './scenarios/old-schema.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {appendPileEntries,pileById} from '../src/sim/pile-identity-directory.ts';
import {BUTCHERY_STORAGE_CLAIM_SCHEMA_535} from '../src/sim/production-output.ts';
import {PRODUCTION_RECIPES} from '../src/sim/production-recipes.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {World} from '../src/sim/types.ts';

function play(w:World,done:()=>boolean):void {
  for(let i=0;i<500&&!done();i++){
    stepWorld(w);
    expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);
  }
  expect(done(),`tick ${w.tick}`).toBe(true);
}

test('a large earned meat stack has a valid storage claim in transit and is delivered whole when the stockpile has room',()=>{
  const w=deconstructionCamp(),p=w.pawns[0]!;
  Object.assign(p,{x:3,z:4});
  for(const work of Object.keys(p.priorities) as (keyof typeof p.priorities)[])p.priorities[work]=0;
  p.priorities.cook=1;p.skills.cooking={level:20,xp:0,dailyXp:0,passion:0};
  const id=w.nextId++,health={...createMedicalRecord(w.tick),body:'muffalo' as const,bloodLoss:BLOOD_UNIT,death:{tick:w.tick,cause:'blood-loss' as const}};
  appendPileEntries(w.piles,{id,item:'muffalo-corpse',kind:'corpse',quantity:1,owner:{type:'ground',x:5,z:4},
    corpse:{animalId:id,species:'muffalo',sex:'female',ageTicks:adultAgeTicks('muffalo'),health},rot:{progress:0,atTick:w.tick}});
  expect(applyCommand(w,{type:'designate',kind:'butcher-spot',x:8,z:8}).ok).toBe(true);
  const station=w.structures.find(s=>s.kind==='butcher-spot')!;
  expect(applyCommand(w,{type:'bill-add',structureId:station.id}).ok).toBe(true);
  const bill=station.bills![0]!,cell={x:12,z:10};
  expect(applyCommand(w,{type:'stockpile',...cell,enabled:true,filters:{wood:false,food:true}})).toEqual({ok:true});
  expect(applyCommand(w,{type:'bill-update',structureId:station.id,billId:bill.id,
    settings:{...bill,filters:{...bill.filters,'muffalo-corpse':true},destination:'stockpile'}}).ok).toBe(true);

  play(w,()=>p.cooking?.phase==='output');
  const limit=PRODUCTION_RECIPES['butcher-creature'].outputUnits;
  const held=pileById(w,p.cooking!.productId)!,earned=held.quantity;
  const totalYield=w.butchery!.meat;
  expect(earned).toBeGreaterThan(limit);
  const historical=BUTCHERY_STORAGE_CLAIM_SCHEMA_535-1;
  const old=asOldSchema(withoutSleepClamor545(serializeWorld(w)),historical);
  expect(deserializeWorld(old)).toEqual(numberOnlyWorld(JSON.parse(old)));

  play(w,()=>typeof p.cooking?.storageId==='number');
  expect(p.cooking!.storageQuantity).toBe(limit);
  expect(held).toMatchObject({quantity:earned,owner:{type:'pawn',pawnId:p.id}});
  const json=serializeWorld(w),reloaded=deserializeWorld(json);
  expect(serializeWorld(reloaded)).toBe(json);
  const corrupt=JSON.parse(json) as World;
  corrupt.pawns[0]!.cooking!.storageQuantity=earned;
  expect(()=>deserializeWorld(asOldSchema(withoutSleepClamor545(JSON.stringify(corrupt)),historical))).toThrow(/Invalid version534 save.*Invalid production output quantity/);
  expect(()=>serializeWorld(corrupt)).toThrow(/Invalid production output quantity/);

  play(w,()=>!p.cooking);
  stepWorld(reloaded,w.tick-reloaded.tick);
  expect(serializeWorld(reloaded)).toBe(serializeWorld(w));
  expect(held).toMatchObject({quantity:earned,owner:{type:'ground',...cell}});
  expect(w.piles.filter(q=>q.item==='muffalo-meat').reduce((n,q)=>n+q.quantity,0)).toBe(totalYield);
});
