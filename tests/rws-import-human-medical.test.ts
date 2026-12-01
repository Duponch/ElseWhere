import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {at,parseXml} from '../src/import/rimworld/xml.ts';
import {validateWorld,serializeWorld,deserializeWorld} from '../src/sim/serialization.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {advanceHumanAgeAt,HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {syncNativeHumanClinicalScale256} from '../src/sim/native-human-clinical-scale-256.ts';
import {nativeHumanBiologicalCore256} from '../src/sim/native-human-identity-256.ts';
import {forgetHumanMemory382,alzheimerMoodThoughts382} from '../src/sim/human-alzheimer-382.ts';
import {animalClinicalRandom256} from '../src/sim/animal-condition-medical-frontier-256.ts';
import {assessMedical,createMedicalRecord} from '../src/sim/injury-state.ts';
import {validAnimalAgeConditions256} from '../src/sim/animal-age-condition-state-256.ts';
import {HUMAN_MODEL} from '../src/sim/body-model.ts';
import {ingestAlcoholDose265} from '../src/sim/alcohol-clinical-265.ts';
import {validAlcoholHeader265} from '../src/sim/alcohol-state-265.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';

const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
const part=(index:number)=>`<part><body>Human</body><index>${index}</index></part>`;
const condition=(def:string,extra:string)=>`<li Class="HediffWithComps"><def>${def}</def>${extra}</li>`;
it('validates an actual bilateral fixed loss on a historical human anatomy independently of the age-scale owner',()=>{
 const h=createMedicalRecord(1000);
 h.animalAgeConditions={revision:1,nextId:3,cases:['left-ear','right-ear'].map((part,i)=>({
  id:i+1,kind:'HearingLoss',part:part as 'left-ear'|'right-ear',bornAt:800,ageCore:1374,severity:Math.fround(.001),noPain:false,
 }))};
 expect(validAnimalAgeConditions256(h,405,false,h.tick,HUMAN_MODEL,h.missing)).toBe(false);
 expect(validAnimalAgeConditions256(h,406,false,h.tick,HUMAN_MODEL,h.missing)).toBe(true);
 expect(assessMedical(h).capacities.hearing).toBe(.5);
});
it('retains the Core alcohol need and conditions when the original has no Beer receipt',()=>{
 const save=readRwsSave(fixture),node=save.maps[0]!.things.find(t=>t.id==='Human2')!.node;
 const effects=at(node,'healthTracker/hediffSet/hediffs')!;
 effects.children.push(parseXml(condition('AlcoholAddiction','<severity>0.26</severity>')));
 effects.children.push(parseXml(condition('AlcoholTolerance','<severity>0.15</severity>')));
 let need=at(node,'needs/needs');
 if(!need){node.children.push(parseXml('<needs><needs/></needs>'));need=at(node,'needs/needs')!;}
 need.children.push(parseXml('<li Class="Need_Chemical"><def>Chemical_Alcohol</def><curLevel>0.4</curLevel></li>'));
 const result=convertRwsSave(save,{planet:false}),id=result.thingIds.get('Human2');
 const world=deserializeWorld(serializeWorld(result.world)),p=world.pawns.find(q=>q.id===id)!;
 expect(p.health?.alcohol).toMatchObject({lastDoseTick:null,dosesToday:0,tolerance:Math.fround(.15),addiction:{need:Math.fround(.4),severity:Math.fround(.26)}});
 expect(validAlcoholHeader265(p.health,418)).toBe(false);
 expect([...result.notes.tallies.get('pawn-state')!.values()]).toContainEqual(expect.objectContaining({def:'Besoin : Chemical_Alcohol',status:'exact'}));
 const dose=ingestAlcoholDose265(p.health!,1,world.tick,()=>.99);
 expect(dose).toMatchObject({lastDoseTick:world.tick,dosesToday:1});
 expect(dose.addiction?.need).toBeGreaterThan(Math.fround(.4));
});

it('runs an explicitly whole-body Core infection without assigning it to an organ',()=>{
 const save=readRwsSave(fixture),node=save.maps[0]!.things.find(t=>t.id==='Human2')!.node;
 at(node,'healthTracker/hediffSet/hediffs')!.children.push(parseXml(condition('WoundInfection','<part IsNull="True"/><severity>0.35</severity><ageTicks>120</ageTicks>')));
 const converted=convertRwsSave(save,{planet:false}),id=converted.thingIds.get('Human2');
 const world=deserializeWorld(serializeWorld(converted.world)),p=world.pawns.find(q=>q.id===id)!;
 expect(p.health?.infections?.cases[0]).toMatchObject({part:null,severity:350000000});
 stepWorld(world,120);
 expect(p.health?.infections?.cases[0]?.severity).toBeGreaterThan(350000000);
 expect(p.health?.infections?.cases[0]?.part).toBeNull();
 expect(validateWorld(world)).toEqual([]);
});
it('preserves actual native human hediffs, Core comp random factors and anatomical parts',()=>{
 const save=readRwsSave(fixture),node=save.maps[0]!.things.find(t=>t.id==='Human1')!.node,list=at(node,'healthTracker/hediffSet/hediffs')!;
 for(const r of [condition('HeartArteryBlockage',`${part(6)}<severity>0.0200146399</severity><tickAdded>300000</tickAdded><ageTicks>60000</ageTicks><severityPerDayNotImmuneRandomFactor>2.67916346</severityPerDayNotImmuneRandomFactor>`),condition('Asthma',`${part(8)}<severity>0.0132674491</severity><tickAdded>326000</tickAdded><ageTicks>33995</ageTicks><tendTicksLeft>393499</tendTicksLeft><tendQuality>0.285439491</tendQuality><totalTendQuality>0.285439491</totalTendQuality>`),condition('HearingLoss',`${part(19)}<severity>0.00100000005</severity>`),condition('BadBack',`${part(4)}<severity>0.00100000005</severity>`),condition('Carcinoma',`${part(47)}<severity>0.431401163</severity><ageTicks>1364</ageTicks><severityPerDayGrowingRandomFactor>0.943916321</severityPerDayGrowingRandomFactor><severityPerDayRemissionRandomFactor>1.49086118</severityPerDayRemissionRandomFactor>`)])list.children.push(parseXml(r));
 const c=convertRwsSave(save,{planet:false}),p=c.world.pawns.find(q=>q.id===c.thingIds.get('Human1'))!;
 expect(p.nativeHuman?.sourceThingId382).toBe(1);expect(p.health?.ageAilments).toBeUndefined();
 const cases=p.health?.animalAgeConditions?.cases??[];
 expect(cases.find(x=>x.kind==='HeartArteryBlockage')).toMatchObject({part:'heart',bornAt:30000,ageCore:60000,severity:Math.fround(.0200146399),severityFactor:Math.fround(2.67916346)});
 expect(cases.find(x=>x.kind==='Asthma')).toMatchObject({bornAt:32600,ageCore:33995,tend:{ticksLeft:393499,quality:Math.fround(.285439491),totalQuality:Math.fround(.285439491)}});
 expect(cases.find(x=>x.kind==='BadBack')?.part).toBe('spine');expect(cases.find(x=>x.kind==='HearingLoss')).toBeDefined();
 expect(cases.find(x=>x.kind==='Carcinoma')?.growth).toEqual({mode:0,growingFactor:Math.fround(.943916321),remissionFactor:Math.fround(1.49086118)});
 expect(validateWorld(c.world)).toEqual([]);
});

it('imports wound infection, immunity, anesthesia and a systemic Alzheimer condition',()=>{
 const save=readRwsSave(fixture),node=save.maps[0]!.things.find(t=>t.id==='Human2')!.node,list=at(node,'healthTracker/hediffSet/hediffs')!;
 at(node,'healthTracker')!.children.push(parseXml('<immunity><imList><li><hediffDef>WoundInfection</hediffDef><source>WoundInfection</source><immunity>0.12997891</immunity></li></imList></immunity>'));
 for(const r of [condition('WoundInfection',`${part(0)}<severity>0.14374347</severity><tickAdded>348000</tickAdded><ageTicks>12000</ageTicks><tendTicksLeft>34501</tendTicksLeft><tendQuality>0.992565989</tendQuality>`),condition('Anesthetic','<severity>0.73333335</severity><tickAdded>340000</tickAdded><ageTicks>20000</ageTicks><ticksToDisappear>70000</ticksToDisappear>'),condition('Alzheimers','<severity>0.00159999763</severity><tickAdded>345000</tickAdded>'),condition('FoodPoisoning','<severity>0.2</severity><tickAdded>359000</tickAdded>')])list.children.push(parseXml(r));
 const c=convertRwsSave(save,{planet:false}),p=c.world.pawns.find(q=>q.id===c.thingIds.get('Human2'))!;
 expect(p.health?.infections).toMatchObject({immunity:129978910,cases:[{part:'torso',bornAt:34800,severity:143743470,tend:{quality:993,expiresAtCore:394501}}]});
 expect(p.health?.anesthetic).toEqual({bornAt:34000/10*10,expiresAtCore:430000,severity:733333334,remainder:2});
 // Core Hediff.ExposeData leaves Part null when the source has no body site.
 expect(p.health?.animalAgeConditions?.cases).toContainEqual(expect.objectContaining({kind:'Alzheimers',part:null}));expect(p.health?.foodPoisoning).toBeUndefined();
 const notes=[...(c.notes.tallies.get('health')?.values()??[])];expect(notes.some(x=>x.def==='Alzheimers'&&x.status!=='dropped')).toBe(true);expect(notes.some(x=>x.def==='FoodPoisoning'&&x.status==='dropped')).toBe(true);
 expect(validateWorld(c.world)).toEqual([]);
});

it('preserves a living Alzheimer condition and simulates it with an explicit remaining deterministic model gap',()=>{
 const save=readRwsSave(fixture),node=save.maps[0]!.things.find(t=>t.id==='Human1')!.node;
 at(node,'healthTracker/hediffSet/hediffs')!.children.push(parseXml(condition('Alzheimers',`${part(15)}<severity>0.66809994</severity><ageTicks>1372</ageTicks>`)));
 const c=convertRwsSave(save,{planet:false}),p=c.world.pawns.find(q=>q.id===c.thingIds.get('Human1'))!;
 expect(p.nativeHuman).toBeDefined();expect(p.health?.animalAgeConditions?.cases.some(x=>x.kind==='Alzheimers')??false).toBe(true);
 expect([...(c.notes.tallies.get('health')?.values()??[])]).toContainEqual(expect.objectContaining({def:'Alzheimers',status:'adapted'}));
 expect(validateWorld(c.world)).toEqual([]);
 for(let i=0;i<3;i++)stepWorld(c.world);
 expect(validateWorld(c.world)).toEqual([]);
});

it('crosses a native human biological birthday without legacy ailments or a second roll',()=>{
 const c=convertRwsSave(readRwsSave(fixture),{planet:false}),p=c.world.pawns.find(q=>q.id===c.thingIds.get('Human1'))!;
 p.age!.biologicalTicks=90*HUMAN_YEAR_TICKS-1;p.age!.chronologicalTicks=Math.max(p.age!.chronologicalTicks,p.age!.biologicalTicks);
 syncNativeHumanClinicalScale256(p,nativeHumanBiologicalCore256(p));
 let draws=0;const notices:string[]=[];
 advanceHumanAgeAt(p,{tick:c.world.tick,schemaVersion:c.world.schemaVersion,random:()=>{draws++;return .99;},notice:()=>{},birthdayNotice:m=>notices.push(m)});
 expect(p.age!.biologicalTicks).toBe(90*HUMAN_YEAR_TICKS);expect(draws).toBe(9);expect(notices).toEqual([]);expect(p.health?.ageAilments).toBeUndefined();
 advanceHumanAgeAt(p,{tick:c.world.tick,schemaVersion:c.world.schemaVersion,random:()=>{draws++;return .99;},notice:()=>{}});expect(draws).toBe(9);
});

it('acquires a native birthday condition on the actual engine clinical boundary and reloads',()=>{
 const c=convertRwsSave(readRwsSave(fixture),{planet:false}),w=c.world,p=w.pawns.find(q=>q.id===c.thingIds.get('Human1'))!;
 p.age!.biologicalTicks=90*HUMAN_YEAR_TICKS-1;p.age!.chronologicalTicks=Math.max(p.age!.chronologicalTicks,p.age!.biologicalTicks);
 syncNativeHumanClinicalScale256(p,nativeHumanBiologicalCore256(p));
 const before=w.tick;let calls=0;
 // Advance through the same local birthday frontier and then the real
 // medical owner. Fixed draws select the back giver only, without rolling
 // health for any already-played year.
 advanceHumanAgeAt(p,{tick:before,schemaVersion:w.schemaVersion,random:()=>[.99,0,.99,.99,.99,.99,.99,.99,.99,.99][calls++]??.99,notice:()=>{},world:w});
 expect(p.health?.animalAgeConditions?.cases).toEqual([expect.objectContaining({kind:'BadBack',bornAt:before,part:'spine',ageCore:0})]);
 expect(p.health?.ageAilments).toBeUndefined();expect(validateWorld(w)).toEqual([]);
 stepWorld(w,1);expect(p.health?.animalAgeConditions?.cases[0]?.ageCore).toBe(10);
 expect(validateWorld(w)).toEqual([]);const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
});

it('forgets an actual individual memory and filters only situational thoughts deterministically',()=>{
 const save=readRwsSave(fixture),node=save.maps[0]!.things.find(t=>t.id==='Human1')!.node;
 at(node,'healthTracker/hediffSet/hediffs')!.children.push(parseXml(condition('Alzheimers',`${part(15)}<severity>0.9</severity><ageTicks>1372</ageTicks>`)));
 const c=convertRwsSave(save,{planet:false}),p=c.world.pawns.find(q=>q.id===c.thingIds.get('Human1'))!;
 p.deniedJoining=[c.world.tick+100,c.world.tick+200];
 p.memories=[];p.roomMemories=[];p.social=undefined;p.bereavement=[];p.deathThoughts=[];p.familyBereavement=[];p.romanceMemories=[];p.partyMemories292=[];p.coupleMemories285=[];p.hiveDefeats=[];if(p.mental)p.mental.catharsis=[];
 expect(forgetHumanMemory382(p,animalClinicalRandom256(()=>.9))).toBe(true);expect(p.deniedJoining).toEqual([c.world.tick+100]);
 expect(forgetHumanMemory382(p,animalClinicalRandom256(()=>0))).toBe(true);expect(p.deniedJoining).toBeUndefined();
 const thoughts=['memory-test','hungry','tired','uncomfortable','luxurious','ugly-environment','recreation-starved','minor-pain','environment-dark','sick','psychic-soothe','aurora','passionate-work','toxic-fallout','camp-expectations','difficulty-mood'].map((id,i)=>({id,kind:i===0?'memory' as const:'situation' as const,label:'test',description:'test',offset:1}));
 const selected=alzheimerMoodThoughts382(p,thoughts);expect(selected).toContain(thoughts[0]);expect(selected.some(t=>t.offset===0)).toBe(true);expect(selected.find(t=>t.id==='difficulty-mood')?.offset).toBe(1);expect(alzheimerMoodThoughts382(p,thoughts)).toEqual(selected);
});

it('keeps the actual Core animal variant and its immunity component on the saved patient',()=>{
 const save=readRwsSave(fixture),node=save.maps[0]!.things.find(t=>t.id==='Human2')!.node;
 const effects=at(node,'healthTracker/hediffSet/hediffs')!;
 effects.children.push(parseXml(condition('Animal_Flu','<severity>0.0472</severity>')));
 effects.children.push(parseXml(condition('Animal_Plague','<severity>0.107</severity>')));
 at(node,'healthTracker')!.children.push(parseXml('<immunity><imList><li><hediffDef>Animal_Flu</hediffDef><immunity>0.15</immunity></li></imList></immunity>'));
 const converted=convertRwsSave(save,{planet:false});
 const world=deserializeWorld(serializeWorld(converted.world)),p=world.pawns.find(q=>q.id===converted.thingIds.get('Human2'))!;
 expect(p.health?.immuneDiseases).toMatchObject({
  'animal-flu':{severity:47_200_000,immunity:150_000_000},
  'animal-plague':{severity:107_000_000,immunity:0},
 });
 expect(p.health?.immuneDiseases?.plague).toBeUndefined();
 expect(p.health?.flu).toBeUndefined();
});
