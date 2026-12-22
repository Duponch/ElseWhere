import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {child,parseXml} from '../src/import/rimworld/xml.ts';
import {createWorld,deserializeWorld,serializeWorld} from '../src/sim/index.ts';
import {appendInteraction407,appendResearchTale407,validHistory407} from '../src/sim/history-407.ts';
import {CORE_RECORD_DEFS_407} from '../src/sim/history-core-defs-407.ts';
import {validLetters352} from '../src/sim/letters-352.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

it('reads Core story participants, play-log links, archives and float graph samples',()=>{
  const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
  const samples=Buffer.alloc(8);
  samples.writeFloatLE(32.75,0);
  samples.writeFloatLE(44.125,4);
  const source=parseXml(`<game>
    <taleManager><tales><li Class="Tale_SinglePawn"><def>PlayedGame</def><date>5500150</date><id>4</id>
      <pawnData><pawn>Thing_SampleColonyPawn</pawn><name Class="NameTriple"><nick>Églantine</nick></name></pawnData></li></tales></taleManager>
    <playLog><entries><li Class="PlayLogEntry_Interaction"><intDef>Chitchat</intDef><ticksAbs>5500250</ticksAbs>
      <logID>6</logID><initiator>Thing_SampleColonyPawn</initiator><recipient>Thing_SampleVisitor</recipient>
      <extras><li>Sentence_Chitchat</li></extras></li></entries></playLog>
    <history><archive><archivables><li Class="Message"><def>TaskCompletion</def><startingTick>5</startingTick>
      <text>Travail synthétique achevé.</text><lookTargets><targets><li>Thing_SampleVisitor</li></targets></lookTargets>
    </li></archivables></archive><autoRecorderGroups><li><recorders>
      <li><def>Wealth_Total</def><records>${samples.toString('base64')}</records></li>
    </recorders></li></autoRecorderGroups></history>
  </game>`);
  const history=child(save.game,'history');
  if(history)history.children.splice(0,history.children.length,...child(source,'history')!.children);
  save.game.children.push(...source.children.filter(x=>x.name!=='history'||!history));
  const pawn=save.maps[0]!.things.find(t=>t.cls==='Pawn'&&t.def==='Human')!;
  const vals=CORE_RECORD_DEFS_407.map(def=>`<li>${def==='Kills'?2:def==='TimeResearching'?60000:0}</li>`).join('');
  pawn.node.children.push(parseXml(`<records><records><vals>${vals}</vals></records></records>`));
  const {world,thingIds}=convertRwsSave(save,{planet:false});
  expect(world.history407?.tales).toEqual([{
    id:1,sourceId:4,def:'PlayedGame',date:5500150,actors:[{name:'Églantine',reference:'Thing_SampleColonyPawn'}],
  }]);
  expect(world.history407?.playLog[0]).toMatchObject({
    id:1,sourceId:6,date:5500250,def:'Chitchat',initiator:'Thing_SampleColonyPawn',
    recipient:'Thing_SampleVisitor',extras:['Sentence_Chitchat'],
  });
  const records=world.history407?.pawnRecords?.find(record=>record.actorId===thingIds.get(pawn.id))?.values;
  expect(records?.[CORE_RECORD_DEFS_407.indexOf('TimeResearching')]).toBe(60000);
  expect(records?.[CORE_RECORD_DEFS_407.indexOf('Kills')]).toBe(2);
  expect(world.history407?.series).toEqual([{def:'Wealth_Total',values:[32.75,44.125]}]);
  expect(world.letters352?.archive[0]?.source407).toEqual({
    sourceId:0,coreTick:5,messageDef:'TaskCompletion',targetRefs:['Thing_SampleVisitor'],
  });
  expect(validLetters352(world as unknown as Record<string,unknown>,406)).toBe(false);
  const written=serializeWorld(world);
  expect(serializeWorld(deserializeWorld(written))).toBe(written);
});

it('keeps a bounded native interaction log and forbids its fields in schema 406',()=>{
  const world=createWorld(20117,16,16);
  const old=asOldSchema(serializeWorld(world),406);
  expect(serializeWorld(deserializeWorld(old))).toBe(old.replace('"schemaVersion":406',`"schemaVersion":${SCHEMA_VERSION}`));
  const [a,b]=world.pawns;
  for(let i=0;i<151;i++)appendInteraction407(world,'Chitchat',a!,b!);
  appendResearchTale407(world,a!,'microelectronics');
  expect(world.history407?.playLog).toHaveLength(150);
  expect(world.history407?.playLog[0]?.id).toBe(2);
  expect(world.history407?.tales[0]?.def).toBe('FinishedResearchProject');
  expect(validHistory407(world,SCHEMA_VERSION)).toBe(true);
  // Schema 653: what the sentences need of each party did not exist before.
  expect(validHistory407(world,407)).toBe(false);
  expect(validHistory407(JSON.parse(asOldSchema(serializeWorld(world),407)),407)).toBe(true);
  expect(validHistory407(world,406)).toBe(false);
  expect(()=>deserializeWorld(serializeWorld(world).replace(`"schemaVersion":${SCHEMA_VERSION}`,'"schemaVersion":406'))).toThrow();
});
