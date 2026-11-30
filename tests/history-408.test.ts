import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {createWorld,deserializeWorld,serializeWorld} from '../src/sim/index.ts';
import {adoptColonyEconomy} from '../src/sim/colony-economy.ts';
import {advanceHistoryGraphs408,advancePawnRecords408,seriesTick408} from '../src/sim/native-history-408.ts';
import {CORE_RECORD_DEFS_407} from '../src/sim/history-core-defs-407.ts';
import {groupPawnInterval256} from '../src/sim/group-core-cadence-256.ts';
import {artDescription408,createArtInscription408} from '../src/sim/art-tales-408.ts';
import {emptyHistory407} from '../src/sim/history-407.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';

it('retains the evidence of a cleared Core quest without an active site or issued reward',()=>{
  const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
  save.game.children.push(parseXml(`<questManager><quests><li>
    <name>La livraison du ruisseau</name><root>TradeRequest</root><description>La colonie a reçu une demande.</description>
    <appearanceTick>10</appearanceTick><acceptanceTick>18</acceptanceTick><cleanupTick>80</cleanupTick>
    <ended>True</ended><cleanedUp>True</cleanedUp><endOutcome>Success</endOutcome>
    <parts><li Class="QuestPart_QuestEnd"/></parts>
  </li></quests></questManager>`));
  const {world}=convertRwsSave(save,{planet:false});
  expect(world.history407?.quests408).toEqual([{id:0,root:'TradeRequest',title:'La livraison du ruisseau',outcome:'Success',
    appearanceCore:10,acceptanceCore:18,cleanupCore:80,body:'La colonie a reçu une demande.',parts:['QuestPart_QuestEnd']}]);
  expect(world.tradeRequests284?.entries??[]).toEqual([]);
  expect(deserializeWorld(serializeWorld(world)).history407?.quests408).toEqual(world.history407?.quests408);
});

it('records 80-Core-tick human counters and half-day samples from actual owned state',()=>{
  const world=createWorld(8321,16,16),pawn=world.pawns[0]!;
  adoptColonyEconomy(world);
  advanceHistoryGraphs408(world);
  const series=()=>world.history407!.series.find(s=>s.def==='FreeColonists')!;
  expect(series().values).toEqual([world.pawns.length]);
  world.tick=2999;advanceHistoryGraphs408(world);expect(series().values).toHaveLength(1);
  world.tick=3000;advanceHistoryGraphs408(world);expect(series().values).toHaveLength(2);
  expect(seriesTick408(series(),1)).toBe(30000);
  while(!groupPawnInterval256(pawn.id,world.tick*10,80,10))world.tick++;
  advancePawnRecords408(world,pawn);
  const values=world.history407?.pawnRecords?.find(r=>r.actorId===pawn.id)?.values;
  expect(values?.[CORE_RECORD_DEFS_407.indexOf('TimeAsColonistOrColonyAnimal')]).toBe(80);
});

it('resolves a saved scene and its seed into a stable original French description',()=>{
  const world=createWorld(4897,16,16),pawn=world.pawns[0]!;
  const history=world.history407=emptyHistory407(5000000);
  history.tales.push({id:1,date:4999010,def:'GaveBirth',sourceId:3,actors:[{name:'Clémentine'}],artUses408:2});
  const imported={taleRef:{seed:423,tale:'Tale_3'}};
  const description=artDescription408(history,imported);
  expect(description).toContain('une naissance');
  expect(description).toContain('Clémentine');
  expect(artDescription408(history,imported)).toBe(description);
  const ink=Array.from({length:10},(_,i)=>createArtInscription408(world,pawn,52+i)).find(ink=>ink.taleRef?.nativeTale408===1);
  expect(ink).toBeDefined();
  expect(artDescription408(history,ink)).toContain('Clémentine');
  expect(history.tales[0]?.artUses408).toBeGreaterThan(2);
});
