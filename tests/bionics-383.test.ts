import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {createMedicalRecord,assessMedical,partMissing} from '../src/sim/injury-state.ts';
import {installArtificialPart} from '../src/sim/artificial-parts.ts';
import {validArtificialParts} from '../src/sim/artificial-parts-save.ts';
import {addMaterial,addGroundMaterial,refreshStock} from '../src/sim/materials.ts';
import {BIONIC_ITEMS_383,BIONIC_RECIPES_383,prostheticRequirements383} from '../src/sim/prosthetic-content-273.ts';
import {bionicFoodPoisonFactor383} from '../src/sim/artificial-parts-rules.ts';
import {acquireParasite306} from '../src/sim/parasites-306.ts';
import {ingestionFoodPoison} from '../src/sim/food-poisoning.ts';
import {meleeTools} from '../src/sim/melee-statistics.ts';
import {orbitalTechHediff338} from '../src/sim/orbital-trade-338.ts';
import {tradeCatalogueEntry} from '../src/sim/trade-catalogue.ts';
import {itemGeometry,itemCargoKind} from '../src/render/item-presentation.ts';
import {cargoGeometry,type CargoGeometryRange} from '../src/render/pawn-geometry.ts';
import {modelIconUrl} from '../src/ui/pictograms.ts';
import {productionResearchUnlocked,productionWorkerQualified,validProstheticIngredients273} from '../src/sim/machining.ts';
import {productionWorkTotal,stationAccepts} from '../src/sim/production-recipes.ts';
import {newCookingBill,validBillSettings} from '../src/sim/cooking-bills.ts';
import {beginProstheticWork273,cancelProstheticWork273} from '../src/sim/prosthetic-work-273.ts';
import {validProstheticWorkShape273} from '../src/sim/prosthetic-work-save-273.ts';
import {researchParentProjects} from '../src/sim/research-prerequisites.ts';
import {projectProgress,researchCost,selectResearch,needsHighTechBench,needsResearchAnalyzer,type ResearchProject} from '../src/sim/research.ts';
import {coreResearchNodePosition} from '../src/ui3d/native-research-geometry.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {validSurgeryTaskShape} from '../src/sim/surgery-save.ts';
import {lyingPatient} from '../src/sim/care-access.ts';
import {surgeryCamp} from './helpers/surgery-v192.ts';
import {medicalCamp} from './scenarios/health.ts';
import {fixturePower} from './scenarios/power.ts';
import {initializeDeclaredFixtureTick297} from './scenarios/initial-core-clock-v492.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {at,parseXml} from '../src/import/rimworld/xml.ts';
import {HUMAN_PART_MAP} from '../src/import/rimworld/map-pawns.ts';
import {convertRwsSave,ImportContext} from '../src/import/rimworld/convert.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {placeRwsMaterial} from '../src/import/rimworld/convert-items.ts';
import {importTerminalHumanMedical} from '../src/import/rimworld/import-terminal-human.ts';
import {commercialItemMassGrams} from '../src/sim/commercial-mass.ts';
import type {Command,Structure,World} from '../src/sim/types.ts';

function grant(w:World,project:ResearchProject){
 w.research??={project:null,points:0};
 for(const parent of researchParentProjects(project,w.schemaVersion))grant(w,parent);
 Object.assign(projectProgress(w.research,project),{points:researchCost(project),completedAt:w.tick});
}
const cmd=(w:World,command:Command)=>{const result=applyCommand(w,command);expect(result.ok,result.reason).toBe(true);};
const quantity=(w:World,item:string)=>w.piles.filter(p=>p.item===item).reduce((sum,p)=>sum+p.quantity,0);
function roundTrip(w:World){const raw=serializeWorld(w),copy=deserializeWorld(raw);expect(serializeWorld(copy)).toBe(raw);return copy;}
function until(w:World,done:()=>boolean,limit=6000){for(let i=0;i<limit&&!done();i++)stepWorld(w);expect(done(),`tick ${w.tick}`).toBe(true);expect(validateWorld(w)).toEqual([]);}

it('keeps each actual Core bionic added root, capacity and physical mass distinct from simple prostheses',()=>{
 const body=createMedicalRecord(500);
 expect(installArtificialPart(body,'left-leg','bionic-leg')).toBe(true);
 expect(assessMedical(body).capacities.moving).toBeCloseTo(1.12,2);
 expect(partMissing(body,'left-foot')).toBe(true);
 expect(installArtificialPart(body,'left-eye','bionic-eye')).toBe(true);
 expect(assessMedical(body).capacities.sight).toBe(1.19);
 expect(installArtificialPart(body,'heart','bionic-heart')).toBe(true);
 expect(assessMedical(body).capacities.bloodPumping).toBe(1.25);
 expect(body.death).toBeUndefined();
 expect(validArtificialParts(body,383)).toBe(true);expect(validArtificialParts(body,382)).toBe(false);
 expect(BIONIC_ITEMS_383.map(item=>commercialItemMassGrams(item,383))).toEqual([8000,300,1000,5000,2000,2000,1000,1000,1500]);
 expect(BIONIC_ITEMS_383.map(item=>commercialItemMassGrams(item,382))).toEqual(Array(9).fill(undefined));
 expect(BIONIC_ITEMS_383.map(item=>tradeCatalogueEntry(item)?.baseMarketValue)).toEqual([1028.6,1028.6,1028.6,1028.6,1028.6,783.6,783.6,565.6,783.6]);
});

it('supports the other actual bionic organ effects and an independent artificial arm melee tool',()=>{
 const w=medicalCamp(),p=w.pawns[0]!,body=createMedicalRecord(w.tick);p.health=body;
 expect(installArtificialPart(body,'left-shoulder','bionic-arm')).toBe(true);expect(assessMedical(body).capacities.manipulation).toBeCloseTo(1.12,2);
 const tools=meleeTools(w,p);expect(tools).toContainEqual(expect.objectContaining({id:'left-bionic-fist',damage:12,cooldownCore:120}));expect(tools.some(tool=>tool.id==='left-fist')).toBe(false);
 expect(installArtificialPart(body,'left-ear','bionic-ear')).toBe(true);expect(assessMedical(body).capacities.hearing).toBe(1.19);
 body.ageAilments=['bad-back'];expect(installArtificialPart(body,'spine','bionic-spine')).toBe(true);expect(body.ageAilments).toBeUndefined();
 expect(acquireParasite306(body,'gut-worms')).toBe(true);expect(installArtificialPart(body,'stomach','bionic-stomach')).toBe(true);expect(body.parasites306).toBeUndefined();expect(acquireParasite306(body,'gut-worms')).toBe(false);expect(acquireParasite306(body,'muscle-parasites')).toBe(true);
 expect(bionicFoodPoisonFactor383(body)).toBe(.5);expect(ingestionFoodPoison({item:'rice'},true,bionicFoodPoisonFactor383(body),()=>.015)).toBeUndefined();expect(ingestionFoodPoison({item:'rice'},true,1,()=>.015)).toBe('dangerous-food');
 expect(installArtificialPart(body,'tongue','bionic-tongue')).toBe(true);expect(installArtificialPart(body,'jaw','bionic-jaw')).toBe(true);expect(body.artificialParts?.some(p=>p.kind==='bionic-tongue')).toBe(false);expect(partMissing(body,'tongue')).toBe(true);
 expect(validArtificialParts(body,383)).toBe(true);
});

it('research and fabrication use the genuine Core project, station, skill, material quotas and work amount',()=>{
 const w=medicalCamp(),p=w.pawns[0]!;w.research={project:null,points:0,electricity:{points:0},passiveCooler:{points:0}};
 expect(researchCost('bionics')).toBe(2_000_000_000);
 expect(researchParentProjects('bionics',383)).toEqual(['fabrication','prosthetics']);
 expect(needsHighTechBench('bionics')).toBe(true);expect(needsResearchAnalyzer('bionics')).toBe(true);
 expect(coreResearchNodePosition('bionics')).toEqual({x:3250,y:380});
 expect(selectResearch(w,'bionics').ok).toBe(false);
 grant(w,'fabrication');expect(selectResearch(w,'bionics').ok).toBe(false);grant(w,'prosthetics');expect(selectResearch(w,'bionics').ok).toBe(true);
 expect(productionResearchUnlocked(w,'make-bionic-leg')).toBe(false);grant(w,'bionics');w.research.project=null;
 for(const recipe of BIONIC_RECIPES_383){
  expect(productionResearchUnlocked(w,recipe)).toBe(true);expect(stationAccepts({kind:'fabrication-bench'},recipe)).toBe(true);expect(stationAccepts({kind:'machining-table'},recipe)).toBe(false);
  p.skills.crafting={level:7,xp:0,dailyXp:0,passion:0};expect(productionWorkerQualified(p,recipe)).toBe(false);p.skills.crafting.level=8;expect(productionWorkerQualified(p,recipe)).toBe(true);
  const [plasteel,advanced]=recipe==='make-bionic-tongue'?[8,2]:['make-bionic-ear','make-bionic-jaw','make-bionic-stomach'].includes(recipe)?[10,3]:[15,4];
  expect(prostheticRequirements383(recipe)).toMatchObject({plasteel,'advanced-component':advanced});
  expect(validProstheticIngredients273(recipe,[{item:'plasteel',quantity:plasteel!},{item:'advanced-component',quantity:advanced!}])).toBe(true);
  expect(validProstheticIngredients273(recipe,[{item:'steel',quantity:15},{item:'component',quantity:4}])).toBe(false);
  expect(productionWorkTotal(recipe)).toBe(26_000_000);
  const bill=newCookingBill(9000,recipe);expect(validBillSettings(bill,recipe,383)).toBe(true);expect(validBillSettings(bill,recipe,382)).toBe(false);
 }
});

it('new bionic work is an owned physical workpiece made from two actual materials, resumed after reload and delivered',()=>{
 const w=medicalCamp(1),p=w.pawns[0]!;
 // Prepared research, materials and power are explicit; the colony then
 // carries, fabricates, stores and completes the ordinary bill in simulation.
 delete p.background;delete p.traits;p.priorities.craft=1;p.skills.crafting={level:10,xp:0,dailyXp:0,passion:0};
 w.research={project:null,points:0,electricity:{points:0},passiveCooler:{points:0}};grant(w,'bionics');
 const station:Structure={id:w.nextId++,kind:'fabrication-bench',x:10,z:7,orientation:0,footprint:'standard',material:'steel',bills:[],power:newPowerState('fabrication-bench')};
 w.structures.push(station);fixturePower(w,'wood-generator',7,10);
 addGroundMaterial(w,'plasteel',15,{x:16,z:7},'plasteel');addGroundMaterial(w,'advanced-component',4,{x:17,z:7},'advanced-component');addGroundMaterial(w,'food',12,{x:3,z:5},'survival-meal');refreshStock(w);
 cmd(w,{type:'stockpile',enabled:true,x:23,z:6,filters:{wood:false,food:false,prosthesis:true}});
 cmd(w,{type:'bill-add',structureId:station.id,recipe:'make-bionic-eye'});
 until(w,()=>w.piles.some(q=>q.prostheticWork273&&q.prostheticWork273.progress>0));
 const piece=w.piles.find(q=>q.item==='unfinished-prosthetic')!,state=piece.prostheticWork273!;
 expect(state.recipe).toBe('make-bionic-eye');expect(state.parts.reduce((n,r)=>n+(r.item==='plasteel'?r.quantity:0),0)).toBe(15);expect(state.parts.reduce((n,r)=>n+(r.item==='advanced-component'?r.quantity:0),0)).toBe(4);
 expect(validProstheticWorkShape273(piece as unknown as Record<string,unknown>,382)).toBe(false);
 expect(validProstheticWorkShape273(piece as unknown as Record<string,unknown>,383)).toBe(true);
 const cancelled=roundTrip(w);expect(cancelProstheticWork273(cancelled,piece.id).ok).toBe(true);roundTrip(cancelled);
 expect(quantity(cancelled,'plasteel')).toBeGreaterThan(0);expect(quantity(cancelled,'advanced-component')).toBe(3);
 const replay=roundTrip(w),at=w.tick;
 until(w,()=>station.bills![0]!.target===0&&!p.cooking&&w.piles.some(q=>q.item==='bionic-eye'&&q.owner.type==='ground'&&q.owner.x===23&&q.owner.z===6));
 stepWorld(replay,w.tick-at);expect(serializeWorld(replay)).toBe(serializeWorld(w));
 expect(quantity(w,'plasteel')).toBe(0);expect(quantity(w,'advanced-component')).toBe(0);expect(quantity(w,'bionic-eye')).toBe(1);roundTrip(w);
},30000);

it('ordinary surgery retains the bionic piece and final dose through anesthesia and commits one new clinical root',()=>{
 const f=surgeryCamp('glitterworld-medicine'),w=f.world,p=w.pawns.find(q=>q.id===f.patientId)!,d=w.pawns.find(q=>q.id===f.doctorId)!;
 w.rng=17;w.structures.find(s=>s.id===f.bedId)!.quality='legendary';
 p.health=createMedicalRecord(w.tick);d.skills.medicine.level=20;
 addMaterial(w,'prosthesis',1,{type:'ground',x:13,z:5},'bionic-eye');refreshStock(w);
 cmd(w,{type:'surgery-install',pawnId:p.id,part:'left-eye',implant:'bionic-eye'});
 until(w,()=>lyingPatient(p));cmd(w,{type:'priority',pawnId:d.id,work:'doctor',value:1});until(w,()=>d.surgery?.phase==='work');
 expect(quantity(w,'glitterworld-medicine')).toBe(2);expect(quantity(w,'bionic-eye')).toBe(1);
 expect(validSurgeryTaskShape(d.surgery,382,w)).toBe(false);expect(validSurgeryTaskShape(d.surgery,383,w)).toBe(true);
 const replay=roundTrip(w),at=w.tick;until(w,()=>!d.surgery);
 stepWorld(replay,w.tick-at);expect(serializeWorld(replay)).toBe(serializeWorld(w));
 expect(p.health?.artificialParts?.[0],JSON.stringify(w.events.slice(-8))).toMatchObject({part:'left-eye',kind:'bionic-eye'});expect(quantity(w,'glitterworld-medicine')).toBe(1);expect(quantity(w,'bionic-eye')).toBe(0);roundTrip(w);
},20000);

it('imports each real loose bionic part with independent condition and identity through the actual importer',()=>{
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),converted=convertRwsSave(save,{planet:false});
 const ctx=new ImportContext(save,save.maps[0]!,converted.world,new ImportNotes(),false),w=ctx.w,owner={type:'inventory' as const,pawnId:w.pawns[0]!.id};
 for(const item of BIONIC_ITEMS_383){const def='Bionic'+item.slice(7,8).toUpperCase()+item.slice(8);
  const pile=placeRwsMaterial(ctx,readThing(parseXml(`<thing><def>${def}</def><id>probe${def}</id><health>47</health></thing>`)),owner)!;
  expect(pile).toMatchObject({item,kind:'prosthesis',quantity:1,damage:3,owner});expect(ctx.thingIds.get('probe'+def)).toBe(pile.id);
 }
 refreshStock(w);expect(validateWorld(w)).toEqual([]);roundTrip(w);
});

it('imports installed bionic anatomy with its historical root, including the vital heart without an artificial missing-organ death',()=>{
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),pawnNode=save.maps[0]!.things.find(t=>t.id==='Human1')!.node;
 const hediffs=at(pawnNode,'healthTracker/hediffSet/hediffs')!;
 for(const [def,part] of [['BionicLeg','left-leg'],['BionicEye','left-eye'],['BionicHeart','heart']] as const){
  hediffs.children.push(parseXml(`<li Class="Hediff_AddedPart"><def>${def}</def><part><body>Human</body><index>${HUMAN_PART_MAP.indexOf(part)}</index></part><tickAdded>${save.ticksGame-100}</tickAdded><severity>1</severity></li>`));
 }
 const c=convertRwsSave(save,{planet:false}),w=c.world,p=w.pawns.find(q=>q.id===c.thingIds.get('Human1'))!;
 expect(p.health?.artificialParts?.map(part=>part.kind).sort()).toEqual([...BIONIC_ITEMS_383.slice(0,3)].sort());
 expect(p.health?.artificialParts?.every(part=>part.installedAt===w.tick-10)).toBe(true);
 expect(p.health?.death).toBeUndefined();expect(validateWorld(w)).toEqual([]);roundTrip(w);
});

it('preserves historical implants on a terminal human despite an independently lethal missing part',()=>{
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),c=convertRwsSave(save,{planet:false});
 const ctx=new ImportContext(save,save.maps[0]!,c.world,new ImportNotes(),false),p=c.world.pawns[0]!,deathTick=c.world.tick-20;
 const node=parseXml(`<thing><healthTracker><healthState>Dead</healthState><hediffSet><hediffs><li Class="Hediff_AddedPart"><def>BionicHeart</def><part><body>Human</body><index>${HUMAN_PART_MAP.indexOf('heart')}</index></part><tickAdded>${(deathTick-10)*10}</tickAdded></li><li Class="Hediff_MissingPart"><def>MissingBodyPart</def><part><body>Human</body><index>${HUMAN_PART_MAP.indexOf('brain')}</index></part><tickAdded>${deathTick*10}</tickAdded></li></hediffs></hediffSet></healthTracker></thing>`);
 expect(importTerminalHumanMedical(ctx,p,node,deathTick)).toBe(true);
 expect(p.health?.artificialParts).toContainEqual({kind:'bionic-heart',part:'heart',installedAt:deathTick-10});expect(p.health?.death).toBeDefined();
});

it('preserves terminal addictions without chemical needs and reads severity only from the owning hediff',()=>{
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),c=convertRwsSave(save,{planet:false});
 const ctx=new ImportContext(save,save.maps[0]!,c.world,new ImportNotes(),false),p=c.world.pawns[0]!,deathTick=c.world.tick-20,atCore=deathTick*10;
 const node=parseXml(`<thing><healthTracker><healthState>Dead</healthState><hediffSet><hediffs>
  <li Class="Hediff_Addiction"><def>LuciferiumAddiction</def><tickAdded>${atCore}</tickAdded><severity>1</severity></li>
  <li Class="Hediff_Addiction"><def>WakeUpAddiction</def><tickAdded>${atCore}</tickAdded><severity>0.63</severity></li>
  <li Class="Hediff_Injury"><def>Gunshot</def><part><body>Human</body><index>${HUMAN_PART_MAP.indexOf('torso')}</index></part><tickAdded>${atCore}</tickAdded><severity>11</severity></li>
 </hediffs></hediffSet></healthTracker></thing>`);
 expect(importTerminalHumanMedical(ctx,p,node,deathTick)).toBe(true);
 expect(p.health?.drugs395?.addictions).toEqual({luciferium:{severity:1,need:null},'wake-up':{severity:Math.fround(.63),need:null}});
 expect(p.health?.injuries[0]?.severity).toBe(11000);
 expect(p.health?.death?.cause).toBe('unrecorded');
});

it('admits all nine bionics in the real orbital TechHediff slots without changing the old draw stream',()=>{
 const before=new Set<string>(),after=new Set<string>();for(let seed=1;seed<=300;seed++){const a={rng:seed},b={rng:seed};orbitalTechHediff338(a,382).forEach(item=>before.add(item));orbitalTechHediff338(b,383).forEach(item=>after.add(item));expect(a.rng).toBe(b.rng);}
 expect([...before].sort()).toEqual(['prosthetic-arm','prosthetic-leg']);for(const item of BIONIC_ITEMS_383)expect(after).toContain(item);
});

it('constructs real ground/icon models using the existing resident cargo atlas, no extra cargo shapes',()=>{
 const cargo=cargoGeometry();
 try{const ranges=cargo.userData.cargoRangesByKind as Record<number,CargoGeometryRange>;
  for(const item of BIONIC_ITEMS_383){
   expect(itemGeometry(item).length).toBeGreaterThan(0);
   expect(ranges[itemCargoKind(item)]?.count).toBeGreaterThan(0);
   expect(itemCargoKind(item)).toBe(itemCargoKind(item==='bionic-leg'?'prosthetic-leg':'prosthetic-arm'));
   const icon=modelIconUrl('item-'+item);expect(icon).toMatch(/^data:image\/svg\+xml/);expect(decodeURIComponent(icon)).not.toMatch(/NaN|Infinity/);
  }
 }finally{cargo.dispose();}
});
