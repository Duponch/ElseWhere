import {expect,test} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {addGroundMaterial} from '../src/sim/materials.ts';
import {addResolvedInjury,createMedicalRecord} from '../src/sim/injury-state.ts';
import {advanceCoreDrugs395,coreDrugModifiers395,ingestCoreDrug395,validDrugClinical395} from '../src/sim/drug-clinical-395.ts';
import {stationAccepts} from '../src/sim/production-recipes.ts';
import {validDrugIngredients395} from '../src/sim/core-drugs-395.ts';
import {researchCost} from '../src/sim/research.ts';
import {deconstructionCamp,fixtureBuilding} from './scenarios/deconstruction.ts';
import {asNumberOnly,asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';
import type {Structure,World} from '../src/sim/types.ts';
import {generateCaravanStock332} from '../src/sim/trader-caravans-332.ts';
import {groupPawnInterval256} from '../src/sim/group-core-cadence-256.ts';
import {updatePawnHealth} from '../src/sim/health.ts';
import {pawnBody} from '../src/sim/health-rules.ts';
import {humanRestGain398} from '../src/sim/human-need-rates.ts';
import {orbitalDrugStock398} from '../src/sim/orbital-stock.ts';
import {orbitalWillTrade338} from '../src/sim/orbital-trade-338.ts';
import {commitWithdrawalMental398,withdrawalMentalPlan398,updateMentalBreak} from '../src/sim/mental-break.ts';
import {validateMental} from '../src/sim/mental-save.ts';
import {mentalCrisisView} from '../src/sim/mental-presentation.ts';

function advance(w:World,done:()=>boolean,limit=600):void {
  for(let i=0;i<limit&&!done();i++)stepWorld(w);
  expect(done(),`tick ${w.tick}`).toBe(true);
}

function nextClinicalInterval(interval:number):number {
  let core=11;
  while(!groupPawnInterval256(1,core,interval,1))core++;
  return core;
}

test('migrates schema 397 by number alone and rejects a future absent chemical need',()=>{
  const w=deconstructionCamp();
  const saved=serializeWorld(w);
  expect(deserializeWorld(asOldSchema(saved,397))).toEqual(deserializeWorld(asNumberOnly(saved,397)));
  const dormant={addictions:{luciferium:{severity:1,need:null}}};
  expect(validDrugClinical395(dormant,397,0)).toBe(false);
  expect(validDrugClinical395(dormant,398,0)).toBe(true);
  expect(coreDrugModifiers395(dormant).painOffset).toBe(0);
  w.pawns[0]!.health??=createMedicalRecord(w.tick);
  w.pawns[0]!.health!.drugs395=dormant;
  expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),397))).toThrow(/version397/);
});

test('luciferium increases the metabolism capacity separately and improves sleep recovery',()=>{
  const w=deconstructionCamp(),pawn=w.pawns[0]!;
  pawn.health=createMedicalRecord(w.tick);
  const normal=humanRestGain398(pawn);
  ingestCoreDrug395(pawn.health,'luciferium',0,1,()=>0);
  const c=pawnBody(pawn).capacities;
  expect(c.digestion).toBeCloseTo(1.2);
  expect(c.bloodFiltration).toBeCloseTo(1.7);
  expect(humanRestGain398(pawn)/normal).toBeCloseTo(1.045*1.06*1.03);
});

test('withdrawal starts a real medical crisis without awarding mood recovery',()=>{
  const w=deconstructionCamp(),pawn=w.pawns[0]!;
  const at=Array.from({length:40},(_,i)=>i+1).find(tick=>Array.from({length:10},(_,i)=>tick*10-i)
    .some(core=>groupPawnInterval256(pawn.id,core,60,1))&&
    !Array.from({length:10},(_,i)=>tick*10-i).some(core=>groupPawnInterval256(pawn.id,core,200,1)))!;
  w.tick=at;w.rng=1;
  pawn.health=createMedicalRecord(at-1);
  pawn.health.drugs395={addictions:{luciferium:{severity:1,need:0}}};
  updatePawnHealth(w,pawn);
  expect(pawn.mental?.crisis).toMatchObject({kind:'berserk',notMood362:true});
  expect(w.events.at(-1)?.message).toContain('Dépendance au luciférium');
});

test('a non-colonist on the map can develop and recover from withdrawal psychosis',()=>{
  const w=deconstructionCamp(),pawn=w.pawns[0]!;
  pawn.faction='outlanders';delete pawn.mental;
  const at=Array.from({length:20},(_,i)=>i+1).find(tick=>Array.from({length:10},(_,i)=>tick*10-i)
    .some(core=>groupPawnInterval256(pawn.id,core,60,1)))!;
  w.tick=at;w.rng=0;
  pawn.health=createMedicalRecord(at-1);
  pawn.health.drugs395={addictions:{psychite:{severity:.7,need:0}}};
  updatePawnHealth(w,pawn);
  const tracker=w.pawns[0]!.mental;
  expect(tracker?.crisis).toMatchObject({kind:'psychotic-wander',notMood362:true});
  expect(validateMental(w,401)).toEqual([]);
  expect(validateMental(w,400)).toContain('Invalid mental state.');
  w.tick+=((3-(w.tick+pawn.id)%3)%3);
  tracker!.crisis!.age=89_970;updateMentalBreak(w,pawn);
  expect(pawn.mental).toBeUndefined();
});

test('a withdrawal binge saves its selected chemical and ingests a real hard drug',()=>{
  const w=deconstructionCamp(),pawn=w.pawns[0]!;
  addGroundMaterial(w,'drug',2,{x:pawn.x+1,z:pawn.z},'wake-up');
  pawn.health=createMedicalRecord(w.tick);
  pawn.health.drugs395={addictions:{'wake-up':{severity:.5,need:.001}}};
  const crisis=withdrawalMentalPlan398(w,pawn,'drug-binge-hard',()=>0)!;
  expect(crisis).toMatchObject({kind:'drug-binge',withdrawalBinge398:{chemical:'wake-up',category:'any'},notMood362:true});
  commitWithdrawalMental398(w,pawn,crisis,'wake-up');
  expect(mentalCrisisView(w,pawn)?.label).toBe('Frénésie de wake-up');
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
  advance(w,()=>!!pawn.health?.drugs395?.highs?.['wake-up']);
  expect(validateWorld(w)).toEqual([]);
});

test('the Core orbital categories draw distinct drugs and charge the luciferium budget per selected def',()=>{
  for(const [kind,min,max] of [['bulk',14,29],['exotic',29,43]] as const){
    let found=false;
    for(let seed=1;seed<=120;seed++){
      const stock=orbitalDrugStock398(kind,{rng:Math.imul(seed,0x9e3779b1)>>>0});
      expect(new Set(stock.map(g=>g.item)).size).toBe(stock.length);
      expect(stock.length).toBeGreaterThanOrEqual(kind==='bulk'?2:3);
      expect(stock.length).toBeLessThanOrEqual(4);
      const luciferium=stock.find(g=>g.item==='luciferium');
      if(luciferium){
        found=true;expect(luciferium.quantity).toBeGreaterThanOrEqual(min);expect(luciferium.quantity).toBeLessThanOrEqual(max);
      }
    }
    expect(found).toBe(true);
    expect(orbitalWillTrade338(kind,'luciferium','buy',398)).toBe(true);
    expect(orbitalWillTrade338(kind,'luciferium','buy',397)).toBe(false);
  }
});

test('rolls a smokeleaf joint at a crafting spot and brews tea at the campfire',()=>{
  const w=deconstructionCamp(),pawn=w.pawns[0]!;
  pawn.schedule.fill('work');pawn.priorities.craft=1;pawn.priorities.cook=1;
  pawn.skills.cooking={level:8,xp:0,dailyXp:0,passion:0};
  const spot=fixtureBuilding(w,'crafting-spot',10,10),fire=fixtureBuilding(w,'campfire',10,12);
  spot.bills=[];
  fire.fuel!.ticks=10000;
  const tea={type:'bill-add' as const,structureId:fire.id,recipe:'make-psychite-tea' as const};
  expect(applyCommand(w,tea).ok).toBe(false);
  w.research={project:null,points:0,psychoidBrewing:{points:researchCost('psychoid-brewing'),completedAt:0}};
  addGroundMaterial(w,'food',4,{x:9,z:11},'smokeleaf-leaves');
  addGroundMaterial(w,'food',4,{x:12,z:11},'psychoid-leaves');
  expect(applyCommand(w,{type:'bill-add',structureId:spot.id,recipe:'make-smokeleaf-joint'})).toMatchObject({ok:true});
  expect(applyCommand(w,tea)).toMatchObject({ok:true});
  expect(stationAccepts({kind:'drug-lab'},'make-psychite-tea')).toBe(false);
  expect(validDrugIngredients395('make-psychite-tea',[{item:'psychoid-leaves',quantity:4}])).toBe(true);
  advance(w,()=>w.piles.some(p=>p.item==='smokeleaf-joint'&&p.owner.type==='ground')&&w.piles.some(p=>p.item==='psychite-tea'&&p.owner.type==='ground'));
  const joint=w.piles.find(p=>p.item==='smokeleaf-joint')!;
  expect(applyCommand(w,{type:'order-consume',pawnId:pawn.id,pileId:joint.id,queue:false}).ok).toBe(true);
  advance(w,()=>pawn.need?.kind==='eat'&&pawn.need.coreDrug395?.item==='smokeleaf-joint'&&pawn.need.progress>=55);
  const inProgress=serializeWorld(w);
  expect(serializeWorld(deserializeWorld(inProgress))).toBe(inProgress);
  advance(w,()=>!!pawn.health?.drugs395?.highs?.['smokeleaf-joint']);
  expect(pawn.health!.drugs395!.overdose).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
});

test('one Core bulk bill consumes sixteen leaves and produces four doses',()=>{
  const w=deconstructionCamp(),pawn=w.pawns[0]!;
  pawn.schedule.fill('work');pawn.priorities.craft=1;pawn.priorities.cook=1;
  pawn.skills.cooking={level:8,xp:0,dailyXp:0,passion:0};
  const spot=fixtureBuilding(w,'crafting-spot',10,10),fire=fixtureBuilding(w,'campfire',10,12);
  spot.bills=[];fire.fuel!.ticks=10000;
  w.research={project:null,points:0,psychoidBrewing:{points:researchCost('psychoid-brewing'),completedAt:0}};
  addGroundMaterial(w,'food',16,{x:9,z:11},'smokeleaf-leaves');
  addGroundMaterial(w,'food',16,{x:12,z:11},'psychoid-leaves');
  expect(applyCommand(w,{type:'bill-add',structureId:spot.id,recipe:'make-smokeleaf-joint-bulk'}).ok).toBe(true);
  expect(applyCommand(w,{type:'bill-add',structureId:fire.id,recipe:'make-psychite-tea-bulk'}).ok).toBe(true);
  expect(stationAccepts({kind:'drug-lab'},'make-psychite-tea-bulk')).toBe(false);
  advance(w,()=>w.piles.filter(p=>p.item==='smokeleaf-joint'||p.item==='psychite-tea').reduce((sum,p)=>sum+p.quantity,0)===8,2100);
  expect(w.piles.find(p=>p.item==='smokeleaf-joint')?.quantity).toBe(4);
  expect(w.piles.find(p=>p.item==='psychite-tea')?.quantity).toBe(4);
  expect(w.piles.some(p=>p.item==='psychoid-leaves'||p.item==='smokeleaf-leaves')).toBe(false);
  expect(validateWorld(w)).toEqual([]);
});

test('social drugs have their own highs and minimum tolerances without overdose',()=>{
  const h=createMedicalRecord(0);
  expect(ingestCoreDrug395(h,'smokeleaf-joint',0,.5,()=>0)).toBeCloseTo(-.1);
  expect(h.drugs395!.addictions).toBeUndefined();
  expect(h.drugs395!.tolerance!.smokeleaf).toBeCloseTo(.06);
  h.drugs395!.tolerance!.smokeleaf=Math.fround(.15);
  ingestCoreDrug395(h,'smokeleaf-joint',1,1,()=>0);
  expect(h.drugs395!.addictions!.smokeleaf!.severity).toBe(.5);
  expect(coreDrugModifiers395(h.drugs395)).toMatchObject({painOffset:-.2,consciousness:-.3,moving:-.1,hunger:1.3});
  ingestCoreDrug395(h,'psychite-tea',2,1,()=>0);
  expect(h.drugs395!.addictions!.psychite).toBeUndefined();
  expect(h.drugs395!.overdose).toBeUndefined();
  expect(coreDrugModifiers395(h.drugs395)).toMatchObject({pain:.9,rest:.8});
  expect(validDrugClinical395(h.drugs395,396,0)).toBe(false);
});

test('sows smokeleaf in the growing zone and harvests its own leaves',()=>{
  const w=deconstructionCamp(),p=w.pawns[0]!,patch={x:14,z:16};
  p.priorities.grow=1;p.priorities.gather=1;p.schedule.fill('work');
  p.skills.plants={level:8,xp:0,dailyXp:0,passion:0};
  expect(applyCommand(w,{type:'area',action:'growing',from:patch,to:patch}).ok).toBe(true);
  expect(applyCommand(w,{type:'growing-policy',zoneId:w.growingZones[0]!.id,plant:'smokeleaf',allowSow:true,allowCut:true}).ok).toBe(true);
  advance(w,()=>w.resources.some(r=>r.kind==='smokeleaf'));
  const plant=w.resources.find(r=>r.kind==='smokeleaf')!;
  plant.growth=1;plant.growthTick=w.tick;
  expect(applyCommand(w,{type:'designate',kind:'harvest',targetId:plant.id,...patch}).ok).toBe(true);
  advance(w,()=>w.piles.some(pile=>pile.item==='smokeleaf-leaves'));
  expect(validateWorld(w)).toEqual([]);
});

test('admits genuine schema 396 by changing only its number and refuses future piles',()=>{
  const w=deconstructionCamp(),old=asOldSchema(serializeWorld(w),396);
  expect(deserializeWorld(old)).toEqual(numberOnlyWorld(JSON.parse(old)));
  addGroundMaterial(w,'drug',1,{x:8,z:8},'psychite-tea');
  expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),396))).toThrow(/historical|version396/i);
});

test('luciferium is sold by exotic caravans, heals permanent wounds and carries a lethal lifelong need',()=>{
  const supply=generateCaravanStock332(43,4,100,0,'outlander-exotic',397).piles.filter(p=>p.item==='luciferium');
  expect(supply.reduce((n,p)=>n+p.quantity,0)).toBeGreaterThanOrEqual(7);
  const h=createMedicalRecord(0),scar=addResolvedInjury(h,'torso','cut',1000,()=>.99)!;
  scar.scar={threshold:1000,pain:0};
  ingestCoreDrug395(h,'luciferium',0,1,()=>.01);
  expect(h.drugs395!.addictions!.luciferium).toEqual({severity:.5,need:1});
  expect(h.drugs395!.luciferiumHealLeft397).toBe(15*60000);
  expect(coreDrugModifiers395(h.drugs395)).toMatchObject({bloodFiltration:.7,breathing:.1,pain:.8});
  h.drugs395!.luciferiumHealLeft397=1;
  h.tick=1;
  advanceCoreDrugs395(h,0,10,1,false,()=>.01);
  expect(h.injuries).toEqual([]);
  h.drugs395!.addictions!.luciferium!.need=0;
  const due=nextClinicalInterval(200);
  h.tick=Math.ceil(due/10);
  advanceCoreDrugs395(h,due-1,due,1,false,()=>0);
  expect(h.death).toMatchObject({cause:'vital-failure'});
  expect(h.missing).toContainEqual({part:'brain',bornAt:h.tick,nonFresh:true});
});

test('researches and produces wake-up from neutroamine and applies its stimulant and cardiac effects',()=>{
  const w=deconstructionCamp(),p=w.pawns[0]!;
  p.schedule.fill('work');p.priorities.craft=1;
  const lab:Structure=fixtureBuilding(w,'drug-lab',10,11);lab.bills=[];lab.material='steel';
  addGroundMaterial(w,'neutroamine',2,{x:10,z:13},'neutroamine');
  const bill={type:'bill-add' as const,structureId:lab.id,recipe:'make-wake-up' as const};
  expect(applyCommand(w,bill).ok).toBe(false);
  w.research={project:null,points:0,drugProduction:{points:researchCost('drug-production'),completedAt:0},wakeUpProduction:{points:researchCost('wake-up-production'),completedAt:0}};
  expect(applyCommand(w,bill).ok).toBe(true);
  advance(w,()=>w.piles.some(pile=>pile.item==='wake-up'&&pile.owner.type==='ground'));
  const h=createMedicalRecord(0);
  expect(ingestCoreDrug395(h,'wake-up',0,1,()=>.99)).toBe(1);
  expect(coreDrugModifiers395(h.drugs395)).toMatchObject({consciousness:.1,moving:.1,rest:.8});
  const due=nextClinicalInterval(60);
  h.tick=Math.ceil(due/10);
  advanceCoreDrugs395(h,due-1,due,1,false,()=>0);
  expect(h.animalAgeConditions?.cases.some(c=>c.kind==='HeartAttack')).toBe(true);
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
});
