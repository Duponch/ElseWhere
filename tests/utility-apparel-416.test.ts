import {draftTradeRequestRewards284} from '../src/sim/trade-request-rewards-284.ts';
import {drawPulserStock405} from '../src/sim/psychic-pulser-content-405.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {readThing} from '../src/import/rimworld/rws-save.ts';
import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {addGroundMaterial,addMaterial} from '../src/sim/materials.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {newCookingBill,validBillSettings} from '../src/sim/cooking-bills.ts';
import {productionResearchUnlocked,validFlakIngredients} from '../src/sim/machining.ts';
import {projectProgress,researchCost,selectResearch} from '../src/sim/research.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {SCHEMA_VERSION,type Structure,type World} from '../src/sim/types.ts';
import {ORBITAL_POWER_BEAM_421,isUtilityApparel416,UTILITY_APPAREL_SCHEMA_416,type UtilityApparel416} from '../src/sim/utility-apparel-content-416.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {medicalCamp} from './scenarios/health.ts';
import {createMachiningFixture} from './scenarios/machining-v101.ts';

function map():World {
  const w=medicalCamp(3);
  w.resources=[];w.structures=[];w.jobs=[];
  w.pawns[0]!.x=6;w.pawns[0]!.z=6;
  w.pawns[1]!.x=10;w.pawns[1]!.z=6;
  w.pawns[2]!.x=11;w.pawns[2]!.z=8;
  return w;
}
function wear(w:World,item:UtilityApparel416):number {
  addMaterial(w,'apparel',1,{type:'apparel',pawnId:w.pawns[0]!.id},item);
  return w.piles.find(p=>p.item===item)!.id;
}
function draft(w:World):void {
  expect(applyCommand(w,{type:'draft',pawnIds:[w.pawns[0]!.id],enabled:true}).ok).toBe(true);
}
function checked(w:World):World {
  expect(validateWorld(w)).toEqual([]);
  return deserializeWorld(serializeWorld(w));
}

describe('Core utility apparel',()=>{
  it('deploys an undrafted foam burst and reloads at material contact',()=>{
    let w=map();
    const itemId=wear(w,'firefoam-pack'),pawnId=w.pawns[0]!.id;
    expect(applyCommand(w,{type:'utility-use',pawnId,itemId}).ok).toBe(true);
    expect(w.piles.find(p=>p.id===itemId)?.apparel?.charges416).toBe(0);
    expect(w.pawns[0]!.health?.coveredInFirefoam290).toBeDefined();
    addGroundMaterial(w,'chemfuel',40,{x:9,z:7},'chemfuel');
    expect(applyCommand(w,{type:'utility-reload',pawnId,itemId}).ok).toBe(true);
    w=checked(w);
    for(let i=0;i<80&&w.pawns[0]!.utilityApparelJob416;i++)stepWorld(w);
    expect(w.piles.find(p=>p.id===itemId)?.apparel?.charges416).toBe(1);
    expect(w.piles.find(p=>p.item==='chemfuel')?.quantity).toBe(10);
    expect(w.pawns[0]!.utilityApparelJob416).toBeUndefined();
    checked(w);
  });
  it('spends one out of three smoke charges only when the wearer is drafted',()=>{
    const w=map(),itemId=wear(w,'smokepop-belt'),pawnId=w.pawns[0]!.id;
    expect(applyCommand(w,{type:'utility-use',pawnId,itemId}).ok).toBe(false);
    draft(w);
    expect(applyCommand(w,{type:'utility-use',pawnId,itemId}).ok).toBe(true);
    expect(w.blindSmoke402?.[6*w.width+6]).toBe(255);
    expect(w.piles.find(p=>p.id===itemId)?.apparel?.charges416).toBe(2);
    checked(w);
  });
  it('resumes lance aim and destroys the two-shot device after its second cast',()=>{
    let w=map();
    const itemId=wear(w,'psychic-shock-lance'),pawnId=w.pawns[0]!.id;
    draft(w);
    for(let index=1;index<3;index++){
      const targetId=w.pawns[index]!.id;
      expect(applyCommand(w,{type:'utility-use',pawnId,itemId,targetId}).ok).toBe(true);
      expect(w.pawns[index]!.health?.psychicShockUntil416).toBeUndefined();
      w=checked(w);
      for(let ticks=0;ticks<15;ticks++)stepWorld(w);
      expect(w.pawns[index]!.state).toBe('downed');
      expect(w.pawns[index]!.health!.psychicShockUntil416).toBeGreaterThan(w.tick);
      w=checked(w);
    }
    expect(w.piles.some(p=>p.id===itemId)).toBe(false);
  });
  it('forces the actual mental state rather than treating insanity as a wound',()=>{
    const w=map(),itemId=wear(w,'psychic-insanity-lance'),pawnId=w.pawns[0]!.id;
    draft(w);
    expect(applyCommand(w,{type:'utility-use',pawnId,itemId,targetId:w.pawns[1]!.id}).ok).toBe(true);
    for(let i=0;i<15;i++)stepWorld(w);
    expect(w.pawns[1]!.mental?.crisis?.kind).toBe('berserk');
    checked(w);
  });
  it('requires actual research, checks ingredients and strips new catalogue content from 415',()=>{
    const w=map();
    const bill=newCookingBill(55,'make-firefoam-pack');
    expect(validBillSettings(bill,'make-firefoam-pack',UTILITY_APPAREL_SCHEMA_416-1)).toBe(false);
    expect(productionResearchUnlocked(w,'make-firefoam-pack')).toBe(false);
    expect(selectResearch(w,'smokepop-belt').ok).toBe(false);
    expect(validFlakIngredients('make-firefoam-pack',[{item:'steel',quantity:20},{item:'component',quantity:1},{item:'chemfuel',quantity:30}])).toBe(true);
    w.research={project:null,points:0,electricity:{points:researchCost('electricity'),completedAt:w.tick}};
    const progress=projectProgress(w.research,'firefoam');
    progress.points=researchCost('firefoam');progress.completedAt=w.tick;
    expect(productionResearchUnlocked(w,'make-firefoam-pack')).toBe(true);
    delete w.research;
    const itemId=wear(w,'firefoam-pack');
    const old=asOldSchema(serializeWorld(w),UTILITY_APPAREL_SCHEMA_416-1),loaded=deserializeWorld(old);
    expect(loaded.piles.some(p=>isUtilityApparel416(p.item))).toBe(false);
    const forged=JSON.parse(old);forged.piles.push(structuredClone(w.piles.find(p=>p.id===itemId)!));
    expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow(/Invalid version415 save: Future armor catalogue content/);
  });
  it('imports spent packs, partly used lances and the Core full-charge default',()=>{
    const base=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
    const defs=[['Apparel_FirefoampopPack',0,13],['Apparel_SmokepopBelt',undefined,14],['Apparel_PsychicInsanityLance',1,15]] as const;
    const xml=defs.map(([def,charges,x])=>`<thing Class="Apparel"><def>${def}</def><id>Utility${x}</id><map>0</map><pos>(${x},0,5)</pos><health>70</health>${charges===undefined?'':`<remainingCharges>${charges}</remainingCharges>`}</thing>`).join('');
    const {world}=convertRwsSave(readRwsSave(base.replace('</things>',xml+'</things>')),{planet:false});
    expect(world.piles.filter(p=>isUtilityApparel416(p.item)).map(p=>[p.item,p.apparel?.hitPoints,p.apparel?.charges416])).toEqual([
      ['firefoam-pack',70,0],['smokepop-belt',70,3],['psychic-insanity-lance',70,1],
    ]);
    checked(world);
  });
  it('crafts a full belt at a machining table from the Core ingredients',()=>{
    const {world:w,pawn}=createMachiningFixture();
    pawn.schedule.fill('work');pawn.skills.crafting!.level=8;
    const r=w.research!;
    const completed={completedAt:w.tick};
    Object.assign(r,{...completed,points:researchCost('complex-clothing'),
      electricity:{...completed,points:researchCost('electricity')},passiveCooler:{points:0},
      smithing:{...completed,points:researchCost('smithing')},
      machining:{...completed,points:researchCost('machining')}});
    const bench:Structure={id:w.nextId++,kind:'machining-table',x:15,z:8,orientation:0,footprint:'standard',material:'steel',power:newPowerState('machining-table'),bills:[]};
    w.structures.push(bench);
    expect(applyCommand(w,{type:'bill-add',structureId:bench.id,recipe:'make-smokepop-belt'}).ok).toBe(false);
    expect(selectResearch(w,'smokepop-belt').ok).toBe(true);
    r.project=null;r.smokepopBelt={...completed,points:researchCost('smokepop-belt')};
    expect(applyCommand(w,{type:'bill-add',structureId:bench.id,recipe:'make-smokepop-belt'}).ok).toBe(true);
    addGroundMaterial(w,'steel',20,{x:9,z:12});
    addGroundMaterial(w,'chemfuel',40,{x:8,z:13},'chemfuel');
    addGroundMaterial(w,'component',1,{x:9,z:13},'component');
    const product=()=>w.piles.find(p=>p.item==='smokepop-belt');
    for(let i=0;i<2000&&!product();i++)stepWorld(w);
    expect(product()?.apparel).toMatchObject({charges416:3,hitPoints:100});
    checked(w);
  });
});

it('casts a Core orbital power beam on a cell and saves both the warmup and the active strike',()=>{
 let w=map();
 const itemId=wear(w,ORBITAL_POWER_BEAM_421),pawnId=w.pawns[0]!.id,targetCell={x:22,z:22};
 addGroundMaterial(w,'wood',50,targetCell,'wood');
 const wood=w.piles.find(p=>p.item==='wood'&&p.owner.type==='ground'&&p.owner.x===targetCell.x&&p.owner.z===targetCell.z)!;
 const command={type:'utility-use',pawnId,itemId,targetCell} as const;
 expect(applyCommand(w,command).ok).toBe(false);
 draft(w);
 expect(applyCommand(w,command).ok).toBe(true);
 w=checked(w);
 expect(w.pawns[0]!.utilityApparelJob416).toMatchObject({kind:'orbital-target-421',target:targetCell});
 stepWorld(w,19);
 expect(w.piles.find(p=>p.id===itemId)).toBeUndefined();
 expect(w.fires?.orbitalBeams421?.[0]).toMatchObject({...targetCell,instigatorKey:`pawn:${pawnId}`});
 const restored=checked(w);
 stepWorld(restored,10);stepWorld(w,10);
 expect(serializeWorld(restored)).toBe(serializeWorld(w));
 stepWorld(w,60);
 expect(w.piles.find(p=>p.id===wood.id)).toBeUndefined();
 expect(w.fires?.orbitalBeams421).toBeUndefined();
 expect(validateWorld(w)).toEqual([]);
});

it('resumes a single-use bombardment through its timed waves',()=>{
 let w=map();
 const itemId=wear(w,'orbital-bombardment-targeter'),pawnId=w.pawns[0]!.id,targetCell={x:22,z:22};
 draft(w);
 expect(applyCommand(w,{type:'utility-use',pawnId,itemId,targetCell}).ok).toBe(true);
 stepWorld(w,18);
 expect(w.piles.some(p=>p.id===itemId)).toBe(false);
 const attack=w.fires?.orbitalBombardments421?.[0];
 expect(attack?.impactCells.length).toBe(27);
 expect(attack?.ignitionCells.length).toBe(27);
 w=checked(w);
 const before=w.nextId;
 stepWorld(w,12);
 expect(w.nextId).toBeGreaterThan(before);
 const wave=w.bombWaves?.find(b=>b.orbitalRadius421!==undefined);
 expect(wave?.startedAtCore).toBe(attack!.firedAtCore+119);
 expect(wave!.orbitalRadius421).toBeGreaterThanOrEqual(6);
 expect(wave!.orbitalRadius421).toBeLessThan(8);
 w=checked(w);
 stepWorld(w,60);
 expect(w.fires?.orbitalBombardments421).toBeUndefined();
 expect(w.bombWaves).toBeUndefined();
 checked(w);
});

it('replays a moving tornado with real damage and its original Core tale',()=>{
 let w=map();
 const itemId=wear(w,'tornado-generator'),pawnId=w.pawns[0]!.id,targetCell={x:22,z:22};
 addGroundMaterial(w,'wood',40,targetCell,'wood');
 const stack=w.piles.find(p=>p.item==='wood'&&p.owner.type==='ground'&&p.owner.x===22&&p.owner.z===22)!;
 draft(w);
 expect(applyCommand(w,{type:'utility-use',pawnId,itemId,targetCell}).ok).toBe(true);
 stepWorld(w,18);
 expect(w.piles.some(p=>p.id===itemId)).toBe(false);
 expect(w.history407?.tales.at(-1)?.def).toBe('TornadoFromItem');
 const tornado=w.fires!.tornadoes421![0]!;
 expect(tornado).toMatchObject({x:22.5,z:22.5});
 const replay=checked(w);
 stepWorld(w,8);stepWorld(replay,8);
 expect(serializeWorld(replay)).toBe(serializeWorld(w));
 expect(w.fires?.tornadoes421?.[0]).not.toMatchObject({x:22.5,z:22.5});
 expect(w.piles.find(p=>p.id===stack.id)?.damage??100).toBeGreaterThan(0);
 const restored=checked(w);
 stepWorld(restored,120);
 expect(validateWorld(restored)).toEqual([]);
});

it('imports Core orbital apparel and accepts an old destroy bill without the new item',()=>{
 const source=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),map=source.maps[0]!;
 map.things.push(readThing(parseXml('<thing Class="Apparel"><def>OrbitalTargeterPowerBeam</def><id>Beam10</id><pos>(3,0,3)</pos><remainingCharges>1</remainingCharges></thing>')));
 const converted=convertRwsSave(source,{planet:false}),world=checked(converted.world);
 expect(world.piles.find(p=>p.id===converted.thingIds.get('Beam10'))).toMatchObject({item:ORBITAL_POWER_BEAM_421,quantity:1,apparel:{charges416:1}});
 const oldVersion=420;
 for(const recipe of ['burn-apparel','destroy-apparel','smelt-apparel'] as const){
  const old=newCookingBill(1,recipe,oldVersion);
  expect(old.filters).not.toHaveProperty(ORBITAL_POWER_BEAM_421);
  expect(old.filters).not.toHaveProperty('orbital-bombardment-targeter');
  expect(old.filters).not.toHaveProperty('tornado-generator');
  expect(validBillSettings(old,recipe,SCHEMA_VERSION)).toBe(true);
 }
 const clean=serializeWorld(world);
 expect(()=>deserializeWorld(clean.replace(`"schemaVersion":${SCHEMA_VERSION}`,`"schemaVersion":${oldVersion}`))).toThrow();
});

it('sources the Sellable orbital utilities from standard rewards with their original charge',()=>{
 const devices=[ORBITAL_POWER_BEAM_421,'orbital-bombardment-targeter','tornado-generator'];
 const rewards=(version:number)=>Array.from({length:80},(_,i)=>draftTradeRequestRewards284({
  requestId:1,family:'shirt',budget:1200,goodwill:80,allowGoodwill:false,nextId:1,tick:0,
  rng:Math.imul(i+1,0x9e3779b1)>>>0,schemaVersion:version,
 })?.options.flatMap(o=>o.items)??[]).flat();
 const current=rewards(SCHEMA_VERSION),historical=rewards(420),stock=drawPulserStock405(()=>.5,20,20,SCHEMA_VERSION);
 for(const item of devices){
  expect(current.find(p=>p.item===item)?.apparel?.charges416).toBe(1);
  expect(historical.some(p=>p.item===item)).toBe(false);
  expect(stock).not.toContain(item);
 }
});
