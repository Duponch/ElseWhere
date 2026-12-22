import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {autoRebuildActive656,rebuildDestroyed656} from '../src/sim/auto-rebuild-656.ts';
import {billStoreGroups656} from '../src/sim/bill-stores-656.ts';
import {countedProducts,newCookingBill} from '../src/sim/cooking-bills.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {addMaterial,refreshStock} from '../src/sim/materials.ts';
import {appendPileEntries} from '../src/sim/pile-identity-directory.ts';
import {playerTechLevel656,researchCostFactor656,researchTechLevel656} from '../src/sim/research-tech-656.ts';
import {researchCost} from '../src/sim/research.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {damageStructure,structureMaxHp} from '../src/sim/thing-damage.ts';
import {stockpileZoneId} from '../src/sim/stockpile-zones.ts';
import type {Command,World} from '../src/sim/types.ts';

const valid=(w:World)=>expect(validateWorld(w).join(' | ')).toBe('');
const ok=(w:World,c:Command)=>{const r=applyCommand(w,c);expect(r.ok,JSON.stringify(r)).toBe(true);valid(w);};
const zone=(w:World,x0:number,z0:number,x1:number,z1:number)=>ok(w,{type:'area',action:'stockpile',from:{x:x0,z:z0},to:{x:x1,z:z1}});
const zoneAt=(w:World,x:number,z:number)=>stockpileZoneId(w.stockpiles.find(s=>s.x===x&&s.z===z)!);
const wood=(w:World)=>w.piles.filter(p=>p.item==='wood'&&p.owner.type==='ground').map(p=>p.quantity).sort((a,b)=>b-a);

// ---- WorkGiver_Merge -------------------------------------------------------
function woodCamp():World {
  const w=medicalCamp(1,32,2000);Object.assign(w.pawns[0]!,{x:8,z:10});w.pawns[0]!.priorities.haul=1;
  return w;
}
test('a hauler with nothing else to carry merges the partial stacks of one storage, the smaller onto the larger',()=>{
  const w=woodCamp();zone(w,10,10,13,10);
  for(const [x,n] of [[10,30],[11,50],[12,20]] as const)addMaterial(w,'wood',n,{type:'ground',x,z:10},'wood');
  refreshStock(w);valid(w);
  let hauls=0,busy=false;
  for(let i=0;i<1500;i++){stepWorld(w);const now=!!w.pawns[0]!.haul;if(now&&!busy)hauls++;busy=now;if(i%25===0)valid(w);}
  // 20 onto 30, then the two stacks of 50: a full one and the rest, for good.
  expect(wood(w)).toEqual([75,25]);expect(hauls).toBe(2);expect(w.pawns[0]!.haul).toBeNull();valid(w);
  expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
});
test('two storages never share a stack, a single partial stack and forbidden wood stay where they are',()=>{
  const w=woodCamp();zone(w,10,10,11,10);zone(w,16,16,17,16);
  addMaterial(w,'wood',30,{type:'ground',x:10,z:10},'wood');addMaterial(w,'wood',20,{type:'ground',x:16,z:16},'wood');refreshStock(w);
  for(let i=0;i<300;i++)stepWorld(w);
  expect(wood(w)).toEqual([30,20]);expect(w.pawns[0]!.haul).toBeNull();
  addMaterial(w,'wood',10,{type:'ground',x:11,z:10},'wood');refreshStock(w);
  const pile=w.piles.find(p=>p.quantity===10)!;ok(w,{type:'material-forbid',pileId:pile.id,forbidden:true} as Command);
  for(let i=0;i<300;i++)stepWorld(w);
  expect(wood(w)).toEqual([30,20,10]);valid(w);
});

// ---- Bills and one stockpile -----------------------------------------------
function butcherCamp():World {
  const w=deconstructionCamp(),p=w.pawns[0]!;Object.assign(p,{x:3,z:4});
  for(const work of Object.keys(p.priorities) as (keyof typeof p.priorities)[])p.priorities[work]=0;
  p.priorities.cook=1;p.skills.cooking={level:20,xp:0,dailyXp:0,passion:0};
  const id=w.nextId++,health={...createMedicalRecord(w.tick),body:'muffalo' as const,bloodLoss:BLOOD_UNIT,death:{tick:w.tick,cause:'blood-loss' as const}};
  appendPileEntries(w.piles,{id,item:'muffalo-corpse',kind:'corpse',quantity:1,owner:{type:'ground',x:5,z:4},
    corpse:{animalId:id,species:'muffalo',sex:'female',ageTicks:adultAgeTicks('muffalo'),health},rot:{progress:0,atTick:w.tick}});
  ok(w,{type:'designate',kind:'butcher-spot',x:8,z:8});
  ok(w,{type:'bill-add',structureId:w.structures.find(s=>s.kind==='butcher-spot')!.id});
  return w;
}
test('a bill delivers to its own stockpile, not to a closer one, and drops on the floor once that stockpile is gone',()=>{
  const w=butcherCamp(),station=w.structures.find(s=>s.kind==='butcher-spot')!,bill=station.bills![0]!;
  w.stockpiles=[];
  ok(w,{type:'stockpile',x:9,z:10,enabled:true,filters:{wood:false,food:true}});
  ok(w,{type:'stockpile',x:14,z:12,enabled:true,filters:{wood:false,food:true}});
  const {id:_id,recipe:_recipe,...settings}=bill,ref={kind:'zone' as const,id:zoneAt(w,14,12)};
  expect(billStoreGroups656(w).map(g=>g.ref)).toContainEqual(ref);
  ok(w,{type:'bill-update',structureId:station.id,billId:bill.id,settings:{...settings,filters:{...bill.filters,'muffalo-corpse':true},destination:'stockpile',store656:ref}});
  expect(bill.store656).toEqual(ref);
  for(let i=0;i<900&&!w.piles.some(p=>p.item==='muffalo-meat'&&p.owner.type==='ground'&&p.owner.x===14&&p.owner.z===12);i++)stepWorld(w);
  valid(w);
  expect(w.piles.some(p=>p.item==='muffalo-meat'&&p.owner.type==='ground'&&p.owner.x===14&&p.owner.z===12)).toBe(true);
  expect(w.piles.some(p=>p.item==='muffalo-meat'&&p.owner.type==='ground'&&p.owner.x===9&&p.owner.z===10)).toBe(false);
  const json=serializeWorld(w);expect(serializeWorld(deserializeWorld(json))).toBe(json);
  // An older save cannot hold it; the settings refuse a store with "drop".
  expect(JSON.parse(asOldSchema(json,655)).structures.some((s:{bills?:object[]})=>s.bills?.some(b=>'store656'in b))).toBe(false);
  expect(applyCommand(w,{type:'bill-update',structureId:station.id,billId:bill.id,settings:{...settings,destination:'drop',store656:ref}}).ok).toBe(false);
  ok(w,{type:'area',action:'remove-stockpile',from:{x:14,z:12},to:{x:14,z:12}} as Command);
  expect(bill.store656).toBeUndefined();expect(bill.destination).toBe('drop');expect(w.events.some(e=>e.message.includes('n’existe plus'))).toBe(true);valid(w);
});
test('a target count can read one stockpile alone',()=>{
  const w=medicalCamp(1,32,2000);zone(w,10,10,11,10);zone(w,16,16,17,16);
  addMaterial(w,'food',4,{type:'ground',x:10,z:10},'simple-meal');addMaterial(w,'food',3,{type:'ground',x:16,z:16},'simple-meal');refreshStock(w);
  const bill=newCookingBill(900,'simple-meal',w.schemaVersion);bill.mode='until';bill.target=5;
  expect(countedProducts(w,bill)).toBe(7);
  bill.count656={kind:'zone',id:zoneAt(w,16,16)};expect(countedProducts(w,bill)).toBe(3);
  bill.count656={kind:'zone',id:zoneAt(w,10,10)};expect(countedProducts(w,bill)).toBe(4);
});

// ---- PlaySettings.autoRebuild ----------------------------------------------
test('a building destroyed in the home area leaves its blueprint, only when the setting is on',()=>{
  const w=medicalCamp(1,32,2000);delete w.home;ok(w,{type:'auto-home-mode',enabled:false});
  const build=(x:number,z:number)=>{w.structures.push({id:w.nextId++,kind:'wall',material:'granite-blocks',x,z,orientation:0,footprint:'standard'});return w.structures.at(-1)!;};
  const kill=(s:World['structures'][number])=>expect(damageStructure(w,s,structureMaxHp(s),'bullet')).toBe(true);
  ok(w,{type:'area',action:'home',from:{x:10,z:10},to:{x:12,z:12}});
  expect(autoRebuildActive656(w)).toBe(false);
  kill(build(10,10));expect(w.jobs).toHaveLength(0);
  ok(w,{type:'auto-rebuild-mode',enabled:true});expect(w.autoRebuild656).toBe(true);
  kill(build(11,11));
  expect(w.jobs).toHaveLength(1);expect(w.jobs[0]).toMatchObject({kind:'wall',material:'granite-blocks',x:11,z:11,construction:'blueprint',status:'pending'});valid(w);
  kill(build(20,20));expect(w.jobs).toHaveLength(1);
  const copy=deserializeWorld(serializeWorld(w));expect(copy.autoRebuild656).toBe(true);
  expect(validateWorld({...w,autoRebuild656:false as unknown as true}).length).toBeGreaterThan(0);
  expect(applyCommand(w,{type:'auto-rebuild-mode',enabled:'yes'} as never).ok).toBe(false);
  // The place is taken by its own plan: nothing is asked twice.
  expect(rebuildDestroyed656(w,{kind:'wall',material:'granite-blocks',x:11,z:11,orientation:0})).toBeUndefined();
  ok(w,{type:'auto-rebuild-mode',enabled:false});expect('autoRebuild656'in w).toBe(false);
  const old=medicalCamp(1,32,2000);(old as {schemaVersion:number}).schemaVersion=655;
  expect(applyCommand(old,{type:'auto-rebuild-mode',enabled:true}).ok).toBe(false);
});
test('a rebuilt shelf keeps its storage settings',()=>{
  const w=medicalCamp(1,32,2000);w.research={project:null,points:0,complexFurniture:{points:researchCost('complex-furniture'),completedAt:w.tick}};
  ok(w,{type:'area',action:'home',from:{x:8,z:8},to:{x:16,z:16}});ok(w,{type:'auto-rebuild-mode',enabled:true});
  ok(w,{type:'designate',kind:'shelf',material:'wood',x:12,z:12,orientation:0});
  addMaterial(w,'wood',40,{type:'ground',x:11,z:14},'wood');refreshStock(w);
  const p=w.pawns[0]!;Object.assign(p,{x:11,z:13});p.priorities.build=1;
  for(let i=0;i<3000&&!w.structures.some(s=>s.kind==='shelf');i++)stepWorld(w);
  const shelf=w.structures.find(s=>s.kind==='shelf')!;ok(w,{type:'shelf-policy',structureId:shelf.id,settings:{priority:5}});
  expect(damageStructure(w,shelf,structureMaxHp(shelf),'fire')).toBe(true);
  const job=w.jobs.find(j=>j.kind==='shelf')!;expect(job.storage380?.priority).toBe(5);valid(w);
});

// ---- ResearchProjectDef.CostFactor -----------------------------------------
test('a tribe pays half more for each level of delay, an industrial colony the base cost',()=>{
  const player=(def:string)=>({worldFactions:{playerFactionId:1,factions:[{id:1,def}]}}) as unknown as World;
  const tribe=player('PlayerTribe'),colony=player('PlayerColony');
  expect([playerTechLevel656(tribe),playerTechLevel656(colony)]).toEqual([2,4]);
  expect([researchTechLevel656('brewing'),researchTechLevel656('smithing'),researchTechLevel656('electricity'),researchTechLevel656('ship-reactor')]).toEqual([2,3,4,5]);
  expect((['brewing','smithing','electricity','ship-reactor'] as const).map(p=>researchCostFactor656(tribe,p))).toEqual([1,1.5,2,2]);
  expect((['brewing','smithing','electricity','ship-reactor'] as const).map(p=>researchCostFactor656(colony,p))).toEqual([1,1,1,1]);
});
