import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {importPeople} from '../src/import/rimworld/convert-pawns.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {captureStandability} from '../src/sim/furniture-travel.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {PRISON_BREAK_RWS_SCHEMA_547} from '../src/sim/prison-break-rws-547.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createStartingCandidateRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';

const source=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
const phases=['gather','escape','exit'] as const;
const duties=['TravelOrLeave','PrisonerEscape','ExitMapBest'] as const;
const drain=<T,>(iter:Generator<unknown,T,void>):T=>{let result=iter.next();while(!result.done)result=iter.next();return result.value;};
let baseline:string|undefined;

function fixture(phase:0|1|2,missing=false){
 if(!baseline){
  const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
  const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Contrôle de la révolte'}));
  const geography=captureGeneratedGeography256(draft),scenario='naked-brutality';
  const startingParty=startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017),scenario);
  const created=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario,startingParty},{shrines750:ACTUAL_SHRINES_750_256}));
  stepWorld(created,40);baseline=serializeWorld(created);
 }
 const w=deserializeWorld(baseline),stand=captureStandability(w);
 const z=Array.from({length:w.height-16},(_,i)=>i+8).find(z=>[0,1,2,3].every(x=>stand({x,z})))!;
 expect(z).toBeDefined();
 const sourceZ=w.height-1-z;
 const save={...readRwsSave(source),ticksGame:400},original=save.maps[0]!;
 const map={...original,width:w.width,height:w.height,things:[],node:{...original.node,children:original.node.children.filter(node=>node.name!=='lordManager')}};
 const foreign=w.worldFactions!.factions.find(f=>f.def==='Pirate')!,player=w.worldFactions!.playerFactionId;
 const ctx=new ImportContext(save,map,w,new ImportNotes(),true,new Map([['Faction_0',foreign.id],[save.playerFaction!,player]]));
 for(const [id,x] of [[9001,2],[9002,3]] as const)ctx.map.things.push(readThing(parseXml(`<thing Class="Pawn">
  <def>Human</def><kindDef>Pirate</kindDef><id>Human${id}</id><faction>Faction_0</faction><pos>(${x},0,${sourceZ})</pos><gender>Male</gender>
  <name Class="NameTriple"><first>Raoul</first><nick>Raoul</nick><last>Témoin ${id}</last></name><ageTracker><ageBiologicalTicks>90000007</ageBiologicalTicks></ageTracker>
  <guest><guestStatus>Prisoner</guestStatus><hostFaction>${save.playerFaction}</hostFaction><interactionMode>MaintainOnly</interactionMode><resistance>12.75</resistance><lastPrisonBreakTicks>300</lastPrisonBreakTicks></guest>
  <mindState><duty><def>${duties[phase]}</def></duty></mindState><healthTracker><hediffSet><hediffs/></hediffSet></healthTracker>
  <apparel><wornApparel><innerList><li><def>Apparel_Pants</def><id>Apparel_Pants${id}</id><stuff>WoolSheep</stuff><quality>Good</quality><health>50</health></li></innerList></wornApparel></apparel>
 </thing>`)));
 ctx.map.node.children.push(parseXml(`<lordManager><lords><li><loadID>601</loadID><faction>Faction_0</faction>
  <ownedPawns><li>Thing_Human9002</li><li>Thing_Human${missing?9003:9001}</li></ownedPawns>
  <lordJob Class="LordJob_PrisonBreak"><groupUpLoc>(1,0,${sourceZ})</groupUpLoc><exitPoint>(0,0,${sourceZ})</exitPoint></lordJob>
  <curLordToilIdx>${phase}</curLordToilIdx><ticksInToil>${phase===0?100:43}</ticksInToil>
  ${phase<2?`<lordToilData><keys><li>${phase}</li></keys><values><li Class="LordToilData_Travel"><dest>(${phase===0?1:0},0,${sourceZ})</dest></li></values></lordToilData>`:''}
 </li></lords></lordManager>`));
 return {w,ctx,z};
}

test.each([0,1,2] as const)('imports the complete source Lord at toil %d and keeps both actual people through withdrawal',(phase)=>{
 const {w,ctx,z}=fixture(phase),neutral=asOldSchema(serializeWorld(w),PRISON_BREAK_RWS_SCHEMA_547-1);
 expect(deserializeWorld(neutral)).toEqual(numberOnlyWorld(JSON.parse(neutral)));
 importPeople(ctx);refreshStock(w);
 const memberIds=[ctx.thingIds.get('Human9002'),ctx.thingIds.get('Human9001')];
 expect(w.prisonBreakLords538).toEqual([expect.objectContaining({memberIds,phase:phases[phase],gathering:{x:1,z},exit:{x:0,z},
  initiatorId:null,sapperId:null,rwsSource547:{lordId:601,startedAtCore:300,phaseAtCore:phase===0?300:357}})]);
 const people=memberIds.map(id=>w.pawns.find(actor=>actor.id===id)!);
 for(const p of people)expect(p.prisoner).toMatchObject({capturedAt:-1,initialResistance:-1,resistance:12.75,rwsCapture547:true});
 const raw=serializeWorld(w),resumed=deserializeWorld(raw);
 expect(serializeWorld(resumed)).toBe(raw);
 expect(()=>deserializeWorld(asOldSchema(raw,PRISON_BREAK_RWS_SCHEMA_547-1))).toThrow(/Invalid.*prison/i);
 expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,0))).status).toBe('applied');
 for(let duration=0;duration<600&&w.prisonBreakLords538;duration++){stepWorld(w);stepWorld(resumed);}
 expect(w.prisonBreakLords538).toBeUndefined();
 expect(w.prisonDepartures).toBeUndefined();
 for(const person of people){
  const row=w.worldPawns!.owners.find(owner=>owner.actor.id===person.id)!;
  expect(row.actor).toBe(person);
  expect(person.prisonerHistory259).toMatchObject({capturedAt:-1,initialResistance:-1,rwsCapture547:true});
  expect(person.prisonerHistory259?.breakout?.active).toBeUndefined();
  expect(row.items.some(item=>item.item==='sheep-wool-pants')).toBe(true);
 }
 expect(serializeWorld(resumed)).toBe(serializeWorld(w));
},120_000);

test('one unresolved pawn prevents admission of the entire prison-break Lord',()=>{
 const {w,ctx}=fixture(0,true);
 importPeople(ctx);
 expect(ctx.thingIds.has('Human9002')).toBe(false);
 expect(w.prisonBreakLords538).toBeUndefined();
 expect(ctx.notes.messages.some(row=>row.kind==='lost'&&row.text.includes('groupe incomplet'))).toBe(true);
},120_000);
