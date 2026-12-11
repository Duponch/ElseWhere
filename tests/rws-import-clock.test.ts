import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave,ImportContext} from '../src/import/rimworld/convert.ts';
import {adoptRwsClock} from '../src/import/rimworld/import-clock.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {validateWorld,serializeWorld,deserializeWorld} from '../src/sim/serialization.ts';
import {backgroundWorkRefusal} from '../src/sim/colonist-backgrounds.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {gapOrigin} from '../src/import/rimworld/gap-origin.ts';
import {adoptMiscIncidents} from '../src/sim/cassandra-misc.ts';
import {validMiscIncidents} from '../src/sim/cassandra-misc-save.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';

describe('RWS cold clock adoption',()=>{
 const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
 it('keeps the played Core tick and its sub-macro phase, without aging an artificial map',()=>{
  const source=fixture.replace(/<ticksGame>\d+<\/ticksGame>/,'<ticksGame>360006</ticksGame>')
   .replace('</tickManager>','</tickManager><history><archive><archivables><li Class="Message"><ID>42</ID><text>Ancien message</text><startingTick>123450</startingTick></li></archivables></archive></history>');
  const c=convertRwsSave(readRwsSave(source),{planet:false}),w=c.world;
  expect(w.tick).toBe(36000);expect(w.phaseCore297).toBe(6);expect(effectiveCore297(w)).toBe(360006);
  expect(w.corePathBudget297?.tick).toBe(w.tick);
  expect(w.letters352?.archive).toEqual(expect.arrayContaining([expect.objectContaining({tick:12345,message:'Ancien message'})]));
  expect(w.pawns.every(p=>p.skills.lastResetTick===35000)).toBe(true);
  expect(w.startingArrival).toBeUndefined();expect(validateWorld(w)).toEqual([]);
  const raw=serializeWorld(w),loaded=deserializeWorld(raw);expect(serializeWorld(loaded)).toBe(raw);
  stepWorld(loaded,2);expect(effectiveCore297(loaded)).toBe(360026);expect(validateWorld(loaded)).toEqual([]);
 });
 it('does not generate disabled-work prohibitions for the two named source backstories without one',()=>{
  // The two original non-shuffled stories are not in the current native
  // catalogue; the replacement must not disable a work they could perform.
  const source=fixture.replace('<childhood>MedicalAssistant12</childhood>','<childhood>VatgrownScientist91</childhood>')
   .replace('<adulthood>Gardener99</adulthood>','<adulthood>RunawayDancer35</adulthood>');
  const w=convertRwsSave(readRwsSave(source),{planet:false}).world;
  // verify the imported real hauling priority survives the model adaptation
  expect(backgroundWorkRefusal(w.pawns.find(p=>p.name.startsWith('Alma'))!,'haul')).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
 });
 it('keeps a native wildlife exit deadline and the map history of mass animal rage',()=>{
  const source=fixture.replace(/(<def>Hare<\/def>.*?)(<\/thing>)/,'$1<mindState><exitMapAfterTick>432001</exitMapAfterTick></mindState>$2')
   .replace('</things>','</things><storyState><lastFireTicks><keys><li>AnimalInsanitySingle</li><li>AnimalInsanityMass</li></keys><values><li>359900</li><li>350001</li></values></lastFireTicks></storyState>');
  const save=readRwsSave(source),{world,thingIds}=convertRwsSave(save,{planet:false});
  const hare=world.wildlife!.animals.find(animal=>animal.id===thingIds.get('Hare1'));
  expect(hare?.exitAtCore382).toBe(432001);
  expect(serializeWorld(deserializeWorld(serializeWorld(world)))).toBe(serializeWorld(world));
  // The XML fixture only supplies a local map. Give the clock importer the
  // same existing calendar owner that a geographic colony already supplies.
  world.gameProfile=crashlandedProfile();adoptMiscIncidents(world);
  const notes=new ImportNotes();adoptRwsClock(new ImportContext(save,save.maps[0]!,world,notes,false));
  expect(world.miscIncidents?.lastMassAnimalInsanityCore452).toBe(350001);
  expect(validMiscIncidents(world.miscIncidents,world.schemaVersion,world)).toBe(true);
 });
 it('keeps the permanent Core roof areas in the current persistent roof policy',()=>{
  const grid=(indices:number[])=>{const bits=Buffer.alloc(50);for(const i of indices)bits[i>>3]!|=1<<(i&7);return `<innerGrid><arr>${bits.toString('base64')}</arr></innerGrid>`;};
  const source=fixture.replace('<li Class="Area_BuildRoof"><ID>1</ID></li>',`<li Class="Area_BuildRoof"><ID>1</ID>${grid([21,22])}</li><li Class="Area_NoRoof"><ID>2</ID>${grid([42])}</li>`);
  const w=convertRwsSave(readRwsSave(source),{planet:false}).world;
  expect(w.roofing?.build).toEqual([18*20+1,18*20+2]);expect(w.roofing?.remove).toEqual([17*20+2]);
  expect(validateWorld(w)).toEqual([]);
 });
 it('keeps the automatic home area play setting (saved by Core only when on)',()=>{
  const off=convertRwsSave(readRwsSave(fixture),{planet:false}).world;
  expect(off.autoHomeOff578).toBe(true);expect(validateWorld(off)).toEqual([]);
  const on=convertRwsSave(readRwsSave(fixture.replace('<playSettings>','<playSettings><autoHomeArea>True</autoHomeArea>')),{planet:false}).world;
  expect(Object.hasOwn(on,'autoHomeOff578')).toBe(false);expect(validateWorld(on)).toEqual([]);
 });
 it('does not merge two different proven reasons for the same missing definition',()=>{
  const n=new ImportNotes();n.def('items','Test','dropped',undefined,'Propriétaire absent.',1,'source');n.def('items','Test','dropped',undefined,'Modèle absent.',2,'model');
  const rows=[...n.tallies.get('items')!.values()];expect(rows.map(r=>[gapOrigin('items',r),r.count])).toEqual([['source',1],['model',2]]);
  expect(gapOrigin('items',{def:'Mystère',status:'unknown',count:1})).toBe('unresolved');
 });
});
