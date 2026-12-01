import {expect,test} from 'vitest';
import {parseXml} from '../src/import/rimworld/xml';
import {importHumanNeeds} from '../src/import/rimworld/import-human-state';
import {ImportNotes} from '../src/import/rimworld/notes';
import type {ImportContext} from '../src/import/rimworld/convert';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots';
import {applyCommand,stepWorld} from '../src/sim/engine';
import {moodThoughts} from '../src/sim/mood';
import {beerAllowedForAddiction392} from '../src/sim/alcohol-ingestion-265';
import {createMedicalRecord} from '../src/sim/injury-state';
import {addMaterial} from '../src/sim/materials';
import {chemicalDesireLevel392,chemicalDesireThought392,advanceChemicalDesire392} from '../src/sim/chemical-desire-392';
import {COLONY_OPTIMISM_DURATION_CORE,renewColonyOptimism392} from '../src/sim/colony-optimism-392';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {medicalCamp} from './scenarios/health';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema';

test('validates the source schema before a number-only migration and rejects malformed Core need and memory',()=>{
  const w=medicalCamp(),pawn=w.pawns[0]!;
  pawn.traits=['chemical-interest'];
  const old=JSON.parse(asOldSchema(serializeWorld(w),391));
  expect(serializeWorld(deserializeWorld(JSON.stringify(old)))).toBe(serializeWorld(numberOnlyWorld(old)));
  old.pawns[0].chemicalDesire392=.25;
  expect(()=>deserializeWorld(JSON.stringify(old))).toThrow('Invalid version391 save');
  delete old.pawns[0].chemicalDesire392;
  old.pawns[0].colonyOptimism392={stage:'hope',ageCore:150};
  expect(()=>deserializeWorld(JSON.stringify(old))).toThrow('Invalid version391 save');
  pawn.chemicalDesire392=.25;pawn.colonyOptimism392={stage:'optimism',ageCore:450};
  expect(validateWorld(w)).toEqual([]);
  const text=serializeWorld(w);
  expect(serializeWorld(deserializeWorld(text))).toBe(text);
  expect(serializeWorld(deserializeWorld(asOldSchema(text,391)))).toBe(serializeWorld(numberOnlyWorld(JSON.parse(asOldSchema(text,391)))));
  pawn.chemicalDesire392=.1;
  expect(validateWorld(w)).toContain('Invalid or future chemical desire need.');
  pawn.chemicalDesire392=.25;pawn.colonyOptimism392.ageCore=COLONY_OPTIMISM_DURATION_CORE+1;
  expect(validateWorld(w)).toContain('Invalid or future colony optimism memory.');
});

test('keeps a Core desire meter and applies the distinct trait stages, sleep pause and release eligibility',()=>{
  const w=medicalCamp(),pawn=w.pawns[0]!,notes=new ImportNotes();
  const ctx={w,notes} as ImportContext;
  pawn.traits=['chemical-fascination'];
  const row=parseXml('<pawn><needs><needs><li><def>DrugDesire</def><curLevel>0.1</curLevel></li></needs></needs></pawn>');
  importHumanNeeds(ctx,pawn,row);
  expect(chemicalDesireLevel392(pawn)).toBe(Math.fround(.1));
  expect(notes.summary('pawn-state')).toMatchObject({exact:1,dropped:0});
  expect(chemicalDesireThought392(pawn)?.offset).toBe(-12);
  pawn.state='sleeping';advanceChemicalDesire392(pawn,undefined);
  expect(chemicalDesireLevel392(pawn)).toBe(Math.fround(.1));
  pawn.state='idle';advanceChemicalDesire392(pawn,undefined);
  expect(chemicalDesireLevel392(pawn)).toBeCloseTo(.0997748,6);
  pawn.traits=['chemical-interest'];pawn.chemicalDesire392=Math.fround(.75);
  expect(chemicalDesireThought392(pawn)?.offset).toBe(1);
  pawn.faction='outlanders';advanceChemicalDesire392(pawn,undefined);
  expect(pawn.chemicalDesire392).toBeUndefined();
  pawn.faction='colony';
  importHumanNeeds(ctx,pawn,parseXml('<pawn><needs><needs><li><def>DrugDesire</def></li><li><def>Food</def></li></needs></needs></pawn>'));
  expect(chemicalDesireLevel392(pawn)).toBe(0);
  expect(pawn.hunger).toBe(0);
});

test.each(['beer','ambrosia'] as const)('the real %s order satisfies chemical desire only after ingestion',item=>{
  const w=medicalCamp(),pawn=w.pawns[0]!;
  pawn.traits=['chemical-fascination'];pawn.chemicalDesire392=.75;
  w.piles=[];
  addMaterial(w,item==='beer'?'beer':'drug',1,{type:'ground',x:pawn.x,z:pawn.z},item);
  const pile=w.piles[0]!;
  expect(applyCommand(w,{type:'order-consume',pawnId:pawn.id,pileId:pile.id,queue:false}).ok).toBe(true);
  expect(chemicalDesireLevel392(pawn)).toBe(.75);
  let ticks=0;
  while(!pawn.health?.alcohol&&!pawn.health?.ambrosia382&&ticks++<180)stepWorld(w);
  expect(chemicalDesireLevel392(pawn)).toBeGreaterThan(.94);
  expect(chemicalDesireThought392(pawn)?.offset).toBe(6);
  expect(w.piles.some(p=>p.id===pile.id)).toBe(false);
});

test('positive degree can override the beer addiction policy starting in 392',()=>{
  const pawn=medicalCamp().pawns[0]!,entry={allowedForAddiction:false} as Parameters<typeof beerAllowedForAddiction392>[1];
  pawn.traits=['chemical-interest'];
  expect(beerAllowedForAddiction392(pawn,entry,391)).toBe(false);
  expect(beerAllowedForAddiction392(pawn,entry,392)).toBe(true);
  pawn.traits=['teetotaler'];
  expect(beerAllowedForAddiction392(pawn,entry,392)).toBe(false);
});

test('optimism persists on the real mood interval, then becomes hope and expires across checkpoint and delta',()=>{
  const w=medicalCamp(),pawn=w.pawns[0]!;
  pawn.health=createMedicalRecord(w.tick);renewColonyOptimism392(pawn);
  pawn.colonyOptimism392!.ageCore=COLONY_OPTIMISM_DURATION_CORE-150;
  const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
  expect(decoder.adopt(structuredClone(encoder.encode(w,0,1,true))).status).toBe('applied');
  stepWorld(w,15);
  expect(pawn.colonyOptimism392).toEqual({stage:'optimism',ageCore:COLONY_OPTIMISM_DURATION_CORE});
  expect(moodThoughts(w,pawn).find(t=>t.id==='colony-optimism')?.offset).toBe(10);
  stepWorld(w,15);
  expect(pawn.colonyOptimism392).toEqual({stage:'hope',ageCore:0});
  const delta=decoder.adopt(structuredClone(encoder.encode(w,0,2)));
  expect(delta.status).toBe('applied');
  if(delta.status==='applied')expect(delta.world.pawns[0]?.colonyOptimism392).toEqual(pawn.colonyOptimism392);
  expect(moodThoughts(w,pawn).find(t=>t.id==='colony-hope')?.offset).toBe(5);
  pawn.colonyOptimism392!.ageCore=COLONY_OPTIMISM_DURATION_CORE;
  stepWorld(w,15);
  expect(pawn.colonyOptimism392).toBeUndefined();
});
