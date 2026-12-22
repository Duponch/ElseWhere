import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {ImportContext,convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {prepareRwsHumanCorpseOwner,importWorldPeople} from '../src/import/rimworld/import-world-people.ts';
import {validateAncientCasketRecord256} from '../src/sim/ancient-casket-save-256.ts';
import {isAncientCasket256} from '../src/sim/ancient-casket-state-256.ts';
import {prepareAncientResumeClock256} from '../src/sim/ancient-casket-clock-256.ts';
import {planAncientCasketRelease256} from '../src/sim/ancient-casket-release-256.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {importTerminalHumanMedical} from '../src/import/rimworld/import-terminal-human.ts';
import {importTransportPods410} from '../src/import/rimworld/import-transport-pods-410.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/index.ts';

const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
const human=(id:number,health:string,goods='')=>`<li Class="Pawn"><def>Human</def><id>Human${id}</id><faction>Faction_1</faction>
<name Class="NameTriple"><first>Anne</first><nick>Anne</nick><last>Test</last></name>
<ageTracker><ageBiologicalTicks>90000007</ageBiologicalTicks><birthAbsTicks>-90000000</birthAbsTicks></ageTracker>
<story><headType>Female_AverageNormal</headType><bodyType>Female</bodyType><hairDef>Mohawk</hairDef><childhood>CaveChild30</childhood><adulthood>Hunter74</adulthood></story><gender>Female</gender>
<healthTracker>${health}</healthTracker>${goods}</li>`;
const inventory=`<inventory><innerContainer><innerList><li><def>Gold</def><id>Gold900</id><stackCount>23</stackCount></li></innerList></innerContainer></inventory>`;
function context(){const save=readRwsSave(fixture),{world,thingIds}=convertRwsSave(save,{planet:false});const ctx=new ImportContext(save,save.maps[0]!,world,new ImportNotes(),false);for(const [ref,id] of thingIds)ctx.thingIds.set(ref,id);return ctx;}

it('imports a loaded CompTransporter with a colonist, livestock and the original piles',()=>{
 const ctx=context(),w=ctx.w,id=w.nextId++;
 const source=readThing(parseXml(`<li Class="Building"><def>TransportPod</def><id>Pod900</id><pos>(6,0,6)</pos>
 <groupID>2</groupID><innerContainer><innerList>
 ${human(910,'<hediffSet><hediffs/></hediffSet>',inventory)}
 <li Class="Pawn"><def>Chicken</def><id>Chicken909</id><faction>Faction_1</faction><gender>Female</gender><ageTracker><ageBiologicalTicks>900000</ageBiologicalTicks></ageTracker></li>
 <li Class="ThingWithComps"><def>Steel</def><id>Steel901</id><stackCount>17</stackCount></li>
 <li Class="Apparel"><def>Apparel_Tuque</def><id>Hat901</id><stuff>Cloth</stuff><quality>Good</quality><health>55</health></li>
 </innerList></innerContainer></li>`));
 ctx.map.things.push(source);ctx.thingIds.set(source.id,id);
 w.structures.push({id,kind:'transport-pod',material:'steel',x:4,z:4,orientation:0,footprint:'standard'});
 importTransportPods410(ctx);
 const payload=w.structures.find(s=>s.id===id)!.podContents409!;
 expect(payload.people.map(p=>p.name)).toEqual(['Anne Test']);
 expect(payload.animals.map(a=>a.species)).toEqual(['chicken']);expect(w.structures.find(s=>s.id===id)!.podGroup658).toBe(id);
 expect(payload.piles).toMatchObject([
  {item:'gold',quantity:23,owner:{type:'inventory',pawnId:payload.people[0]!.id}},
  {item:'steel',quantity:17,owner:{type:'ground',x:4,z:4}},
  {item:'cloth-tuque',quantity:1,apparel:{quality:'good',hitPoints:55}},
 ]);
 expect(w.pawns.some(p=>p.id===ctx.thingIds.get('Human910'))).toBe(false);
 expect(w.piles.some(p=>p.id===ctx.thingIds.get('Steel901'))).toBe(false);
 expect(validateWorld(w)).toEqual([]);
 expect(deserializeWorld(serializeWorld(w)).structures.find(s=>s.id===id)?.podContents409).toEqual(payload);
});

it('keeps a frozen animal under the ancient casket and releases the same original onto the map',()=>{
 const ctx=context(),w=ctx.w,id=w.nextId++;
 const source=readThing(parseXml(`<thing Class="Building_AncientCryptosleepCasket"><def>AncientCryptosleepCasket</def><id>Casket905</id><pos>(6,0,6)</pos>
 <innerContainer><innerList><li Class="Pawn"><def>Megascarab</def><id>Megascarab905</id><ageTracker><ageBiologicalTicks>120003</ageBiologicalTicks></ageTracker></li></innerList></innerContainer></thing>`));
 ctx.map.things.push(source);ctx.thingIds.set(source.id,id);
 w.structures.push({id,kind:'ancient-cryptosleep-casket',x:6,z:13,orientation:0,footprint:'standard',factionId:null,
  casket:{revision:1,groupId:-1,contentsKnown:false,heldAt:w.tick,humans:[],animals:[],items:[]}});
 importWorldPeople(ctx);
 const holder=w.structures.find(s=>s.id===id);if(!isAncientCasket256(holder))throw Error([...ctx.notes.tallies.get('world')?.values()??[]].find(r=>r.status==='dropped')?.note??'Missing original holder');
 const animal=holder.casket.animals[0]!;
 expect(animal).toMatchObject({id:ctx.thingIds.get('Megascarab905'),species:'megascarab',ageTicks:12000,ageCoreRemainder:3});
 expect(w.wildlife!.animals).not.toContain(animal);
 expect(validateAncientCasketRecord256(holder,w)).toEqual([]);
 expect(validateAncientCasketRecord256(holder,{...w,schemaVersion:418} as unknown as typeof w)).toContain('Invalid or future suspended ancient casket animal.');
 const state=structuredClone(holder.casket),awake=state.animals[0]!,decision=awake.nextDecision;
 expect(prepareAncientResumeClock256(state,w.tick+600,SCHEMA_VERSION).commit()).toBe(true);
 expect(awake).toMatchObject({ageTicks:12000,nextDecision:decision+600});
 const release=planAncientCasketRelease256(w,holder);
 if(!release.ok)throw Error(release.reason);
 expect(release.commit()).toMatchObject({ok:true,moved:1,retained:0});
 expect(w.wildlife!.animals).toContain(animal);
 expect(animal.health?.cryptosleepSickness?.remainingCore).toBeGreaterThan(0);
 expect(animal.filthFeet?.carried).toContainEqual({kind:'slime',thickness:1});
 expect(holder.casket.animals).toEqual([]);
});

it('constructs a true frozen ancient occupant with source identity and nested and direct items, never a map pawn',()=>{
 const ctx=context(),w=ctx.w,id=w.nextId++;
 const source=readThing(parseXml(`<thing Class="Building_AncientCryptosleepCasket"><def>AncientCryptosleepCasket</def><id>Casket900</id><pos>(6,0,6)</pos><innerContainer><innerList>${human(900,'<hediffSet><hediffs/></hediffSet>',inventory)}<li><def>Steel</def><id>Steel901</id><stackCount>5</stackCount></li></innerList></innerContainer></thing>`));
 ctx.map.things.push(source);ctx.thingIds.set(source.id,id);
 w.structures.push({id,kind:'ancient-cryptosleep-casket',x:6,z:13,orientation:0,footprint:'standard',factionId:null,casket:{revision:1,groupId:-1,contentsKnown:false,heldAt:w.tick,humans:[],animals:[],items:[]}});
 const oldCount=w.pawns.length;importWorldPeople(ctx);
 const holder=w.structures.find(s=>s.id===id);if(!isAncientCasket256(holder))throw Error('Missing real holder');
 const p=holder.casket.humans[0];expect(p?.name).toBe('Anne Test');expect(p?.nativeHuman?.name.first).toBe('Anne');
 expect(p?.x).toBe(-1000);expect(w.pawns.length).toBe(oldCount);
 expect(holder.casket.items).toEqual(expect.arrayContaining([expect.objectContaining({item:'gold',quantity:23,owner:{type:'inventory',pawnId:p!.id}}),expect.objectContaining({item:'steel',quantity:5,owner:{type:'ancient-casket',casketId:id}})]));
 expect(ctx.thingIds.get('Human900')).toBe(p!.id);expect(validateAncientCasketRecord256(holder,w)).toEqual([]);
});

it('admits a true blood-loss death at its source time without deriving a cause from postmortem injury',()=>{
 const ctx=context();ctx.w.tick=Math.max(ctx.w.tick,6000);
 const death=3000,heddiffs=`<healthState>Dead</healthState><hediffSet><hediffs><li><def>BloodLoss</def><severity>1</severity><tickAdded>29000</tickAdded></li><li Class="Hediff_MissingPart"><def>MissingBodyPart</def><tickAdded>30004</tickAdded><part><body>Human</body><index>15</index></part></li></hediffs></hediffSet>`;
 const source=readThing(parseXml(human(901,heddiffs,inventory))),id=ctx.w.nextId;
 const staged=prepareRwsHumanCorpseOwner(ctx,source,{x:6,z:6},death,30003);
 expect(staged?.pawn.health?.death).toEqual({tick:death,cause:'blood-loss'});expect(staged?.pawn.health?.missing).toEqual([]);
 expect(staged?.pawn.state).toBe('dead');expect(staged?.items[0]).toMatchObject({item:'gold',quantity:23,owner:{type:'inventory',pawnId:staged?.pawn.id}});
 expect(staged?.thingIds.get(source.id)).toBe(staged?.pawn.id);expect(ctx.thingIds.has(source.id)).toBe(false);expect(ctx.w.nextId).toBe(id);
 const unknown=readThing(parseXml(human(902,'<healthState>Dead</healthState><hediffSet><hediffs/></hediffSet>')));
 expect(prepareRwsHumanCorpseOwner(ctx,unknown,{x:6,z:6},death)?.pawn.health?.death).toEqual({tick:death,cause:'unrecorded'});
});

it('does not invent an empty casket when its actual original occupant cannot be represented',()=>{
 const ctx=context(),w=ctx.w,id=w.nextId++;
 const source=readThing(parseXml(`<thing Class="Building_AncientCryptosleepCasket"><def>AncientCryptosleepCasket</def><id>Casket903</id><pos>(6,0,6)</pos><innerContainer><innerList>${human(903,'<healthState>Dead</healthState><hediffSet><hediffs/></hediffSet>')}</innerList></innerContainer></thing>`));
 ctx.map.things.push(source);ctx.thingIds.set(source.id,id);ctx.notes.countBefore('buildings');ctx.notes.countAfter('buildings');ctx.notes.def('buildings',source.def,'exact','ancient-cryptosleep-casket');
 w.structures.push({id,kind:'ancient-cryptosleep-casket',x:6,z:13,orientation:0,footprint:'standard',factionId:null,casket:{revision:1,groupId:-1,contentsKnown:false,heldAt:w.tick,humans:[],animals:[],items:[]}});
 importWorldPeople(ctx);expect(w.structures.some(s=>s.id===id)).toBe(false);expect(ctx.thingIds.has(source.id)).toBe(false);expect(ctx.thingIds.has('Human903')).toBe(false);expect(ctx.notes.after.get('buildings')).toBe(0);expect(ctx.notes.summary('buildings')).toEqual({exact:0,adapted:0,dropped:1,unknown:0});
});

it('keeps the observed anatomy and blood loss of an undated dead world pawn without deriving a cause',()=>{
 const ctx=context(),w=ctx.w,p=structuredClone(w.pawns[0]!);
 const source=parseXml(human(904,`<healthState>Dead</healthState><hediffSet><hediffs>
 <li Class="Hediff_Injury"><def>Cut</def><part><body>Human</body><index>0</index></part><severity>3</severity></li>
 <li><def>BloodLoss</def><severity>1</severity></li></hediffs></hediffSet>`));
 expect(importTerminalHumanMedical(ctx,p,source,w.tick,false,w.tick*10+9,false,true)).toBe(true);
 expect(p.health?.injuries).toContainEqual(expect.objectContaining({kind:'cut',part:'torso',severity:3000}));
 expect(p.health?.bloodLoss).toBeGreaterThan(0);
 expect(p.health?.death).toEqual({tick:w.tick,cause:'unrecorded',dateUnrecorded391:true});
});
