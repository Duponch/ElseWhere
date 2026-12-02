import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {importedBackground426} from '../src/import/rimworld/import-background-426.ts';
import {closestBackgrounds,coreBackstoryEffect} from '../src/import/rimworld/map-pawns.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {at,parseXml} from '../src/import/rimworld/xml.ts';
import {CORE_BACKSTORIES_370} from '../src/sim/core-backstories-370.ts';
import {backstoryFilterMatches370,drawCoreBackground370,backstoryStream370,backstoryFiltersFor370} from '../src/sim/core-backstory-draw-370.ts';
import {validBackground} from '../src/sim/colonist-backgrounds.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {stepWorld} from '../src/sim/engine.ts';

const age=19*HUMAN_YEAR_TICKS,humanAge={biologicalTicks:age,chronologicalTicks:age};

it('retains the Core slot, shuffle category and mechanics of Colonist97',()=>{
  expect(coreBackstoryEffect('Colonist97')).toEqual({slot:'adulthood',gains:{},disables:[]});
  expect(CORE_BACKSTORIES_370.Colonist97).toMatchObject({slot:'adulthood',categories:['AdultColonist'],requiresCategory:true,
    gains:{},disables:[],requires:[],body:{m:'Male',f:'Female'}});
  expect(backstoryFilterMatches370({categories:['AdultColonist'],commonality:1},CORE_BACKSTORIES_370.Colonist97)).toBe(true);
  expect(backstoryFilterMatches370({categories:['Offworld'],commonality:1},CORE_BACKSTORIES_370.Colonist97)).toBe(false);
});

it('keeps only an existing recognized Core adulthood with a prospective import receipt',()=>{
  const {background}=importedBackground426('CaveChild30','Colonist97',age,426);
  expect(background).toEqual({childhood:'CaveChild30',adulthood:'Colonist97',importedAdulthood426:{def:'Colonist97',biologicalTicks:age}});
  expect(validBackground(background,426,humanAge)).toBe(true);
  expect(validBackground(background,425,humanAge)).toBe(false);
  expect(importedBackground426('CaveChild30','Colonist97',age,425).background).toEqual({childhood:'CaveChild30'});
  expect(closestBackgrounds('CaveChild30','Colonist97',false)).toEqual({childhood:'CaveChild30',childhoodDistance:0});
  for(const adult of [undefined,'UnknownAdult','CaveChild30'])
    expect(importedBackground426('CaveChild30',adult,age,426).background).toEqual({childhood:'CaveChild30'});
  expect(importedBackground426('CaveChild30','TribeMember57',age,426).background.adulthood).toBe('TribeMember57');
});

it('rejects young ordinary adult stories and forged or mismatched import receipts',()=>{
  const basic={childhood:'CaveChild30',adulthood:'Colonist97'};
  expect(validBackground(basic,426,humanAge)).toBe(false);
  for(const importedAdulthood426 of [undefined,null,{},
    {def:'TribeMember57',biologicalTicks:age},{def:'CaveChild30',biologicalTicks:age},
    {def:'Colonist97',biologicalTicks:20*HUMAN_YEAR_TICKS},{def:'Colonist97',biologicalTicks:age+1},
    {def:'Colonist97',biologicalTicks:age,extra:true}])
    expect(validBackground({...basic,importedAdulthood426},426,humanAge)).toBe(false);
  const background=importedBackground426('CaveChild30','Colonist97',age,426).background;
  expect(validBackground(background,426,{biologicalTicks:21*HUMAN_YEAR_TICKS,chronologicalTicks:21*HUMAN_YEAR_TICKS})).toBe(true);
});

it('does not give a new young pawn an adulthood or a receipt',()=>{
  // The actual generation function still uses its twenty-year gate.
  for(let seed=1;seed<=12;seed++){
    const b=drawCoreBackground370(backstoryStream370(seed,seed),age,backstoryFiltersFor370(undefined,'PlayerColony'));
    expect(b.adulthood).toBeUndefined();expect(b.importedAdulthood426).toBeUndefined();
  }
});

it.each([
  age*10,
  15*HUMAN_YEAR_TICKS*10+7,
  20*HUMAN_YEAR_TICKS*10-1,
])('imports the exact source-age receipt across native admission at Core age %i',coreAge=>{
  const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
  const source=save.maps[0]!.things.find(t=>t.def==='Human'&&t.faction===save.playerFaction)!;
  const story=at(source.node,'story')!,ageTracker=at(source.node,'ageTracker')!;
  for(const [key,value] of [['childhood','CaveChild30'],['adulthood','Colonist97']] as const){
    const existing=at(story,key);if(existing)existing.text=value;else story.children.push(parseXml(`<${key}>${value}</${key}>`));
  }
  at(ageTracker,'ageBiologicalTicks')!.text=String(coreAge);
  const {world,thingIds,notes}=convertRwsSave(save,{planet:false}),id=thingIds.get(source.id)!,pawn=world.pawns.find(p=>p.id===id)!;
  expect(pawn.nativeHuman).toBeDefined();
  expect(pawn.age!.biologicalTicks).toBe(Math.floor(coreAge/10));
  expect(pawn.background).toEqual({childhood:'CaveChild30',adulthood:'Colonist97',
    importedAdulthood426:{def:'Colonist97',biologicalTicks:Math.floor(coreAge/10)}});
  expect([...notes.tallies.get('backstories')!.values()].find(t=>t.def==='Colonist97')).toMatchObject({status:'exact'});
  expect(validateWorld(world)).toEqual([]);
  stepWorld(world,2);const text=serializeWorld(world),loaded=deserializeWorld(text);
  expect(serializeWorld(loaded)).toBe(text);
  expect(loaded.pawns.find(p=>p.id===id)!.background?.adulthood).toBe('Colonist97');
});
