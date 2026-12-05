import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {importPeople} from '../src/import/rimworld/convert-pawns.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {captureStandability} from '../src/sim/furniture-travel.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createStartingCandidateRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';
import {rwsAssaultTimeout480} from '../src/sim/raid-rws-assault-480.ts';
import {smartRaid477} from '../src/sim/raid-smart-477.ts';
import {validateTempRaidCollections261} from '../src/sim/temp-map-raids-save-261.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import type {World} from '../src/sim/types.ts';

const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
const drain=<T,>(iter:Generator<unknown,T,void>):T=>{let s=iter.next();while(!s.done)s=iter.next();return s.value;};

function source(w:World):ImportContext {
  const save=readRwsSave(fixture),original=save.maps[0]!;
  const map={...original,width:w.width,height:w.height,things:[],node:{...original.node,children:original.node.children.filter(n=>n.name!=='lordManager')}};
  const factions=w.worldFactions!,pirate=factions.factions.find(f=>f.def==='Pirate')!;
  return new ImportContext(save,map,w,new ImportNotes(),true,new Map([['Faction_0',pirate.id],['Faction_1',factions.playerFactionId]]));
}

function person(ctx:ImportContext,id:number,x:number,z:number){
  ctx.map.things.push(readThing(parseXml(`<thing Class="Pawn"><def>Human</def><kindDef>Pirate</kindDef><id>Human${id}</id><faction>Faction_0</faction><pos>(${x},0,${ctx.w.height-1-z})</pos><gender>Male</gender>
    <name Class="NameTriple"><first>Raoul</first><nick>Raoul</nick><last>Témoin</last></name>
    <ageTracker><ageBiologicalTicks>90000007</ageBiologicalTicks></ageTracker>
    <story><childhood>CaveChild30</childhood><adulthood>Hunter74</adulthood></story>
    <skills><skills><li><def>Melee</def><level>10</level><passion>Major</passion></li></skills></skills>
    <healthTracker><hediffSet><hediffs/></hediffSet></healthTracker>
    <equipment><equipment><innerList><li><def>MeleeWeapon_Knife</def><id>MeleeWeapon_Knife${id}</id><stuff>Steel</stuff></li></innerList></equipment></equipment>
    <apparel><wornApparel><innerList><li><def>Apparel_Pants</def><id>Apparel_Pants${id}</id><stuff>WoolSheep</stuff><quality>Good</quality><health>50</health></li></innerList></wornApparel></apparel>
  </thing>`)));
}

test('continues independent RWS human Lords and transfers an original with his possessions at the map edge',()=>{
  const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
  const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'QA480'}));
  const geography=captureGeneratedGeography256(draft),scenario='naked-brutality';
  const startingParty=startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017),scenario);
  const w=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario,startingParty},{shrines750:ACTUAL_SHRINES_750_256}));
  stepWorld(w,35);
  const unaltered=asOldSchema(serializeWorld(w),479);
  expect(deserializeWorld(unaltered)).toEqual(numberOnlyWorld(JSON.parse(unaltered)));
  const ctx=source(w),stand=captureStandability(w),colonist=w.pawns[0]!;
  const close=[{x:colonist.x-2,z:colonist.z},{x:colonist.x+2,z:colonist.z},{x:colonist.x,z:colonist.z+2}].filter(stand);
  const edge=Array.from({length:w.height},(_,z)=>({x:0,z})).find(stand)!;
  const stage=Array.from({length:w.height},(_,z)=>({x:w.width-1,z})).find(stand)!;
  expect(close.length).toBeGreaterThanOrEqual(2);expect(edge).toBeDefined();
  person(ctx,9001,close[0]!.x,close[0]!.z);person(ctx,9002,close[1]!.x,close[1]!.z);person(ctx,9003,edge.x,edge.z);person(ctx,9004,stage.x,stage.z);
  ctx.map.node.children.push(parseXml(`<lordManager><lords>
    <li><loadID>601</loadID><faction>Faction_0</faction><ownedPawns><li>Thing_Human9002</li><li>Thing_Human9001</li></ownedPawns>
      <lordJob Class="LordJob_AssaultColony"><assaulterFaction>Faction_0</assaulterFaction><canSteal>False</canSteal><canKidnap>False</canKidnap><useAvoidGridSmart>True</useAvoidGridSmart></lordJob>
      <curLordToilIdx>0</curLordToilIdx><ticksInToil>200</ticksInToil><numPawnsEverGained>2</numPawnsEverGained>
      <triggerData><keys><li>0</li></keys><values><li Class="TriggerData_TicksPassed"><ticksPassed>190</ticksPassed></li></values></triggerData></li>
    <li><loadID>602</loadID><faction>Faction_0</faction><ownedPawns><li>Thing_Human9003</li></ownedPawns>
      <lordJob Class="LordJob_AssaultColony"><assaulterFaction>Faction_0</assaulterFaction></lordJob>
      <curLordToilIdx>1</curLordToilIdx><ticksInToil>100</ticksInToil><numPawnsEverGained>1</numPawnsEverGained></li>
    <li><loadID>603</loadID><faction>Faction_0</faction><ownedPawns><li>Thing_Human9004</li></ownedPawns>
      <lordJob Class="LordJob_StageThenAttack"><faction>Faction_0</faction><delay>125~126</delay><raidSeed>-1234</raidSeed>
        <stageLoc>(${stage.x},0,${w.height-1-stage.z})</stageLoc><canTimeoutFlee>True</canTimeoutFlee></lordJob>
      <curLordToilIdx>0</curLordToilIdx><ticksInToil>124</ticksInToil><numPawnsEverGained>1</numPawnsEverGained>
      <triggerData><keys><li>0</li><li>3</li></keys><values><li Class="TriggerData_TicksPassed"/><li Class="TriggerData_TicksPassed"><ticksPassed>124</ticksPassed></li></values></triggerData></li>
  </lords></lordManager>`));
  const agenda=structuredClone(w.raids!.cassandra);
  importPeople(ctx);refreshStock(w);
  const [a,b,c]=w.raids!.extraActive261!,recruit=ctx.thingIds.get('Human9001')!,other=ctx.thingIds.get('Human9002')!,departing=ctx.thingIds.get('Human9003')!;
  expect(a).toMatchObject({phase:'assault',members:[other,recruit],deadline:null,lossPermille:null,rwsAssault480:{lordId:601,smart:true,timeoutDueCore:rwsAssaultTimeout480(601,350,190)}});
  expect(b).toMatchObject({phase:'withdraw',reason:'source-exit',members:[departing]});
  expect(c).toMatchObject({phase:'assault',members:[ctx.thingIds.get('Human9004')],stage330:{point:stage,untilCore:352},rwsAssault480:{sourceJob:'stage-then-attack',afterStageTimeoutCore:rwsAssaultTimeout480(603,0,0)}});
  expect(w.raids?.cassandra).toEqual(agenda);expect(w.raids?.active).toBeUndefined();
  const raider=w.pawns.find(p=>p.id===recruit)!;
  expect(raider).toMatchObject({...close[0],name:'Raoul Témoin',skills:{melee:{level:10,passion:2}},nativeHuman:{sourceThingId382:9001}});
  expect(smartRaid477(w,raider)).toBe(a);
  expect(w.piles.find(p=>p.id===ctx.thingIds.get('Apparel_Pants9001'))).toMatchObject({item:'sheep-wool-pants',owner:{type:'apparel',pawnId:recruit},apparel:{quality:'good',hitPoints:50}});
  for(const id of [9001,9002,9003,9004]){
    expect(w.piles.find(p=>p.id===ctx.thingIds.get(`MeleeWeapon_Knife${id}`))).toMatchObject({item:'steel-knife',owner:{type:'equipment',pawnId:ctx.thingIds.get(`Human${id}`)}});
  }
  expect(validateWorld(w)).toEqual([]);
  const saved=serializeWorld(w);
  const historical=asOldSchema(saved,479);
  // The original Steel knives are now exact. Their earlier pile-shape
  // refusal prevents whole-save validation from reaching the Lord guard.
  expect(()=>deserializeWorld(historical)).toThrow(/^Invalid version479 save: (Future metallic knife\. ){3}Future metallic knife\.$/);
  expect(validateTempRaidCollections261(JSON.parse(historical),479)).toEqual(['Invalid prospective multi-raid owner.']);
  // Prepare a second old-schema input without the four synthetic future
  // weapons, preserving the original people, Lords and apparel owners.
  const historicalOwner=JSON.parse(historical) as World;
  const importedKnives=new Set([9001,9002,9003,9004].map(id=>ctx.thingIds.get(`MeleeWeapon_Knife${id}`)));
  historicalOwner.piles=historicalOwner.piles.filter(p=>!importedKnives.has(p.id));
  expect(historicalOwner.piles.length).toBe(w.piles.length-4);
  expect(()=>deserializeWorld(JSON.stringify(historicalOwner))).toThrow(/Invalid version479 save: .*multi-raid owner/);
  const copy=deserializeWorld(saved);expect(serializeWorld(copy)).toBe(saved);
  const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
  expect(decoder.adopt(structuredClone(encoder.encode(w,0,0))).status).toBe('applied');
  let ticks=0;
  while(ticks<150&&!colonist.health?.injuries.length){stepWorld(w);ticks++;}
  expect(colonist.health?.injuries.length).toBeGreaterThan(0);
  stepWorld(copy,ticks);
  expect(serializeWorld(w)).toBe(serializeWorld(copy));
  const moved=w.worldPawns!.owners.find(row=>row.actor.id===departing);
  expect(moved).toMatchObject({entryKind261:'map-exit',actor:{name:'Raoul Témoin'}});
  expect(moved?.items.find(p=>p.item==='sheep-wool-pants')).toMatchObject({id:ctx.thingIds.get('Apparel_Pants9003'),owner:{type:'apparel',pawnId:departing},apparel:{quality:'good',hitPoints:50}});
  expect(w.raids!.extraResults261).toContainEqual(expect.objectContaining({id:b!.id,reason:'withdrawn',escaped:1}));
  expect(c!.stage330?.endedAtCore).toBe(360);
  expect(decoder.adopt(structuredClone(encoder.encode(w,0,0))).status).toBe('applied');
  const after=serializeWorld(w);expect(serializeWorld(deserializeWorld(after))).toBe(after);
},120000);
