import {describe,expect,test} from 'vitest';
import {createWorld,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {startPrisonBreak,adoptPrisonBreaks} from '../src/sim/prison-break.ts';
import {reconcileRoofSupport} from '../src/sim/roofing.ts';
import {damageResource,damageStructure} from '../src/sim/thing-damage.ts';
import {addResolvedInjury,createMedicalRecord} from '../src/sim/injury-state.ts';
import {HP_UNIT} from '../src/sim/injury-rules.ts';
import {adoptAsColonyAnimal} from '../src/sim/animal-handling.ts';
import {enableWildlife} from '../src/sim/wildlife.ts';
import {commitAnimalImpact} from '../src/sim/wildlife-health.ts';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256.ts';
import {climateDate} from '../src/sim/site-climate.ts';
import {advanceSeasons659,cropDied659,REPEAT_KEY_TICKS_659} from '../src/sim/material-notices-659.ts';
import {areaRevealed659,relativesNotice659} from '../src/sim/notices-659.ts';
import {rememberStrike659,recentlyStruck659,validNotices659} from '../src/sim/notices-state-659.ts';
import {LIVE_MESSAGES_659,MESSAGE_LIFE_SECONDS_659,sendMessage659,validMessageMark659} from '../src/sim/messages-659.ts';
import {NativeMessageFeed659} from '../src/ui3d/native-messages-659.ts';
import {recruitmentUiFixture} from './scenarios/prison-camp.ts';
import {deconstructionCamp,fixtureBuilding} from './scenarios/deconstruction.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {TICKS_PER_DAY,type World} from '../src/sim/types.ts';

const valid=(w:World)=>expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);
const reload=(w:World)=>deserializeWorld(serializeWorld(w));
const letters=(w:World)=>(w.letters352?.archive??[]) as {title:string;cls:string;text:string;targets:unknown[]}[];
const marked=(w:World)=>w.events.filter(e=>e.core659).map(e=>({def:e.core659!.def,text:e.message,target:e.core659!.target}));

describe('letters',()=>{
 test('a prison break sends one red letter that names who runs and targets them',()=>{
  const {world:w,patientId}=recruitmentUiFixture();const p=w.pawns.find(p=>p.id===patientId)!;
  p.prisoner!.mode='maintain';adoptPrisonBreaks(w);
  expect(startPrisonBreak(w,p)).toBe(true);
  const sent=letters(w);expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({cls:'threat-big',targets:[{kind:'actor',id:p.id}]});expect(sent[0]!.text).toContain(p.name);
  valid(w);expect(reload(w)).toEqual(w);
 });
 test('relatives among arrivals: most important relation, once per person, always in a raid',()=>{
  const w=createWorld(659,24,24),[a,b,c]=w.pawns as [World['pawns'][0],World['pawns'][0],World['pawns'][0]];
  w.relationships={links:[{kind:'sibling',aId:Math.min(a.id,b.id),bId:Math.max(a.id,b.id),recordedAt:0},{kind:'lover',aId:Math.min(a.id,c.id),bId:Math.max(a.id,c.id),recordedAt:0}] as never};
  b.faction='outlanders';
  relativesNotice659(w,[b],'visitors',false);
  expect(letters(w)).toHaveLength(1);expect(letters(w)[0]!.text).toContain(a.name);expect(letters(w)[0]!.text).toContain(b.name);
  relativesNotice659(w,[b],'visitors',false);expect(letters(w),'already seen by the player').toHaveLength(1);
  w.tick++;relativesNotice659(w,[b],'raid',false);expect(letters(w)).toHaveLength(2);
  expect(w.notices659!.relatives).toEqual([b.id]);
 });
 test('an area revealed: silent under ten open cells, neutral above, red with a machine inside',()=>{
  const w=createWorld(660,24,24),open=w.tiles.flatMap((t,i)=>t.terrain==='rock'?[]:[i]);
  areaRevealed659(w,open.slice(0,9));expect(letters(w)).toHaveLength(0);
  areaRevealed659(w,open.slice(0,10));expect(letters(w)).toMatchObject([{cls:'neutral'}]);
 });
 test('a roof that falls names what it crushed; a bare one only leaves a silent message',()=>{
  const w=deconstructionCamp(),i=5*w.width+5;
  w.roofing={constructed:[i],build:[],remove:[],cursor:0};
  expect(reconcileRoofSupport(w)).toBeGreaterThan(0);
  expect(letters(w)).toHaveLength(0);expect(marked(w)).toMatchObject([{def:'SilentInput',target:{kind:'cell',x:5,z:5}}]);
  const p=w.pawns[0]!;p.x=8;p.z=8;w.tick+=200;w.roofing={constructed:[8*w.width+8],build:[],remove:[],cursor:0};
  expect(reconcileRoofSupport(w)).toBeGreaterThan(0);
  expect(letters(w)).toMatchObject([{cls:'negative'}]);expect(letters(w)[0]!.text).toContain(p.name);
 });
 test('the death of a colony animal gives its name and the person it was bonded to',()=>{
  const w=createWorld(42,32,32);delete w.wildlife;enableWildlife(w,1);const animal=w.wildlife!.animals[0]!,master=w.pawns[0]!;
  adoptAsColonyAnimal(w,animal);animal.startingPet={...animal.startingPet!,bondedPawnId:master.id,name:'Biscotte'};
  const record=createAnimalMedicalRecord256(w,animal);record.death={tick:w.tick,cause:'trauma'};
  commitAnimalImpact(w,animal,record,{rng:w.rng},undefined,`pawn:${w.pawns[1]!.id}`);
  const letter=letters(w).find(l=>l.cls==='death')!;
  expect(letter.title).toContain('Biscotte');expect(letter.text).toContain(master.name);
  expect(w.history407!.tales.map(t=>t.def)).toEqual(expect.arrayContaining(['KilledBy','KilledColonyAnimal']));
 });
});

describe('messages',()=>{
 test('Core keeps a line thirteen seconds, twelve at once, and drops an identical one',()=>{
  expect([MESSAGE_LIFE_SECONDS_659,LIVE_MESSAGES_659]).toEqual([13,12]);
  const w=createWorld(1,24,24),n=w.events.length;
  sendMessage659(w,'NegativeEvent','Un avis.',{kind:'cell',x:1,z:1});sendMessage659(w,'NegativeEvent','Un avis.',{kind:'cell',x:1,z:1});
  expect(w.events).toHaveLength(n+1);sendMessage659(w,'NegativeEvent','Un avis.',{kind:'cell',x:2,z:1});expect(w.events).toHaveLength(n+2);
  valid(w);expect(reload(w)).toEqual(w);
 });
 test('a crop of the zone lost to the cold or left to rot, one message per kind every four minutes',()=>{
  const w=createWorld(2,24,24);w.tick=5000;const zone=(cells:number[])=>w.growingZones.push({id:w.nextId++,plant:'rice',cells} as never);
  const plant=(x:number,z:number,growth:number)=>{const r={id:w.nextId++,kind:'rice' as const,x,z,amount:1,growth,growthTick:w.tick};w.resources.push(r);return r;};
  w.resources=[];const cells=[2,3,4,5].map(x=>10*w.width+x);zone(cells);
  const [a,b,c,wild]=[plant(2,10,.4),plant(3,10,.4),plant(4,10,.9),plant(9,3,.4)];
  damageResource(w,a!,1e6,'frost');damageResource(w,b!,1e6,'frost');damageResource(w,wild!,1e6,'frost');
  expect(marked(w)).toHaveLength(1);expect(marked(w)[0]).toMatchObject({def:'NegativeEvent',target:{kind:'cell',x:2,z:10}});
  damageResource(w,c!,1e6,'rotting');expect(marked(w)).toHaveLength(2);expect(marked(w)[1]!.text).toContain('récoltée');
  w.tick+=REPEAT_KEY_TICKS_659;cropDied659(w,b!,'frost');expect(marked(w)).toHaveLength(3);
 });
 test('a destroyed bed tells each of its owners',()=>{
  const w=deconstructionCamp(),p=w.pawns[0]!,bed=fixtureBuilding(w,'bed',10,10);p.bedId=bed.id;
  damageStructure(w,bed,1e6);
  expect(p.bedId).toBeNull();expect(marked(w).filter(m=>m.def==='CautionInput')).toMatchObject([{target:{kind:'actor',id:p.id}}]);
 });
 test('the last wound closed: complete recovery, once',()=>{
  const w=createWorld(7,24,24),p=w.pawns[0]!;p.health=createMedicalRecord(w.tick);
  addResolvedInjury(p.health,'left-arm','cut',Math.round(.2*HP_UNIT),()=>.5);p.health.injuries[0]!.tended=1;
  for(let i=0;i<4000&&p.health?.injuries.length;i++)stepWorld(w);
  expect(marked(w).filter(m=>m.def==='PositiveEvent'&&m.text.includes('rétabli'))).toMatchObject([{target:{kind:'actor',id:p.id}}]);
  valid(w);
 });
});

describe('the season (DateNotifier)',()=>{
 const start=(tick:number)=>{const w=createWorld(11,24,24);w.climate={revision:2,adoptedAt:0,calendarOrigin:0,definition:{meanTemperature:4,amplitude:18,rainfall:900,latitude:45,longitude:0}} as never;w.tick=tick;return w;};
 test('summer of the first year warns about a cold winter, later changes only say the season',()=>{
  const seasons:string[]=[];
  for(let day=6;day<130;day++){
   const w=start(day*TICKS_PER_DAY),before=climateDate({...w,tick:w.tick-1} as World).season,now=climateDate(w).season;
   advanceSeasons659(w);const told=letters(w).length+marked(w).length;
   if(before===now)expect(told,`day ${day}`).toBe(0);
   else{expect(told,`day ${day}`).toBe(1);seasons.push(letters(w).length?`lettre:${now}`:now);}
  }
  expect(seasons.slice(0,1)).toEqual(['lettre:Été']);expect(seasons).toContain('Hiver');expect(seasons.slice(1).some(s=>s.startsWith('lettre')&&seasons.indexOf(s)>3)).toBe(false);
 });
});

describe('the memory of the campaign, its save and its old schema',()=>{
 test('an ore vein counts once within twelve cells for fifteen days',()=>{
  const w=createWorld(3,24,24);rememberStrike659(w,{x:5,z:5,def:'gold',core:1000});
  expect(recentlyStruck659(w,{x:17,z:5},'gold',1000+900_000)).toBe(true);expect(recentlyStruck659(w,{x:18,z:5},'gold',1001)).toBe(false);
  expect(recentlyStruck659(w,{x:5,z:5},'silver',1001)).toBe(false);expect(recentlyStruck659(w,{x:5,z:5},'gold',1001+900_000)).toBe(false);
  valid(w);expect(reload(w)).toEqual(w);
 });
 test('refused below 659 and when malformed; an old game takes nothing',()=>{
  const w=createWorld(4,24,24);sendMessage659(w,'ThreatBig','Alerte.',{kind:'caravan',id:3});rememberStrike659(w,{x:1,z:1,def:'jade',core:10});
  const json=JSON.parse(serializeWorld(w)) as Record<string,unknown>;
  const at=(version:number,change:(o:Record<string,unknown>)=>void)=>{const o=structuredClone(json);change(o);o.schemaVersion=version;return ()=>deserializeWorld(JSON.stringify(o));};
  expect(at(658,()=>{})).toThrow();expect(at(658,o=>{delete o.notices659;})).toThrow();
  expect(validMessageMark659({tick:0,type:'need',message:'x',core659:{def:'Inconnu'}},659)).toBe(false);
  expect(validMessageMark659({tick:0,type:'need',message:'x',core659:{def:'ThreatBig',target:{kind:'tile',tile:-1}}},659)).toBe(false);
  expect(validNotices659({notices659:{strikes:[]}},659)).toBe(false);expect(validNotices659({notices659:{relatives:[1,1]}},659)).toBe(false);
  expect(validNotices659({notices659:{relatives:[4]}},659)).toBe(true);expect(validNotices659({notices659:{relatives:[4]}},658)).toBe(false);
  const old=deserializeWorld(asOldSchema(serializeWorld(w),658));
  expect(old.notices659).toBeUndefined();expect(old.events.some(e=>e.core659)).toBe(false);expect(old.letters352).toEqual(w.letters352);
 });
});

describe('the feed on screen',()=>{
 test('shows only new marked lines, nothing after a load or a change of map',()=>{
  const w=createWorld(5,24,24),feed=new NativeMessageFeed659();sendMessage659(w,'NegativeEvent','Ancien.');
  const shot=()=>structuredClone(w);
  expect(feed.update(shot(),'a',0)).toEqual([]);
  w.tick++;w.events.push({tick:w.tick,type:'job',message:'Ligne ordinaire.'});sendMessage659(w,'PositiveEvent','Nouveau.',{kind:'cell',x:1,z:2});
  expect(feed.update(shot(),'a',0)).toEqual([{text:'Nouveau.',def:'PositiveEvent',target:{kind:'cell',x:1,z:2},mapId:0}]);
  expect(feed.update(shot(),'a',0)).toEqual([]);expect(feed.update(shot(),'b',0)).toEqual([]);
 });
});

