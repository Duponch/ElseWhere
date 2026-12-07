import { describe, expect, it } from 'vitest';
import { applyCommand, deserializeWorld, serializeWorld, stepWorld, validateWorld } from '../src/sim/index';
import { addGroundMaterial, addMaterial, refreshStock } from '../src/sim/materials';
import { PRODUCTION_RECIPES, stationAccepts } from '../src/sim/production-recipes';
import { PACKAGED_SURVIVAL_MEALS_RESEARCH_COST, PEMMICAN_RESEARCH_COST } from '../src/sim/research';
import { coreRecipe } from '../src/import/rimworld/convert-production';
import { SCHEMA_VERSION, type World } from '../src/sim/types';
import { asNumberOnly } from './scenarios/old-schema';
import { foodWorkstationCamp, fixtureFoodStation } from './scenarios/food-workstations';
import { pemmicanWorkshopV389 } from './scenarios/pemmican-v389';

const count=(w:World,item:string)=>w.piles.reduce((n,p)=>n+(p.item===item?p.quantity:0),0);
const accept=(w:World,command:Parameters<typeof applyCommand>[1])=>expect(applyCommand(w,command),JSON.stringify(command)).toMatchObject({ok:true});
function until(w:World,done:()=>boolean,max=3000):void {
  for(let i=0;i<max&&!done();i++)stepWorld(w);
  expect(done(),JSON.stringify({tick:w.tick,task:w.pawns[0]!.cooking})).toBe(true);
  expect(validateWorld(w)).toEqual([]);
}
/** Cooks one run, reloads in the middle of the work and checks the same end. */
function cook(w:World,product:string,quantity:number,units:number):void {
  const p=w.pawns[0]!;
  until(w,()=>p.cooking?.phase==='work'&&p.cooking.progress>0);
  expect(p.cooking!.ingredients.reduce((n,i)=>n+i.quantity,0)).toBe(units);
  const copy=deserializeWorld(serializeWorld(w)),at=w.tick;
  until(w,()=>!p.cooking&&count(w,product)===quantity);
  stepWorld(copy,w.tick-at);expect(serializeWorld(copy)).toBe(serializeWorld(w));
}
function survivalScene():World {
  const w=foodWorkstationCamp(),stove=fixtureFoodStation(w,'fueled-stove');
  w.pawns[0]!.priorities.cook=1;stove.fuel!.ticks=12000;
  w.research={project:null,points:0,packagedSurvivalMeals:{points:PACKAGED_SURVIVAL_MEALS_RESEARCH_COST,completedAt:0}};
  accept(w,{type:'bill-add',structureId:stove.id,recipe:'cook-survival-meal-bulk'});
  addGroundMaterial(w,'food',24,{x:6,z:6},'milk');addGroundMaterial(w,'food',24,{x:7,z:6},'rice');refreshStock(w);
  return w;
}

describe('schema 551: the Core x4 pemmican and survival meal recipes', () => {
  it('takes the numbers of RecipeDefs', () => {
    expect(PRODUCTION_RECIPES['make-pemmican-bulk']).toMatchObject({units:40,workTicks:280,outputUnits:64,work:'cook'});
    expect(PRODUCTION_RECIPES['cook-survival-meal-bulk']).toMatchObject({units:48,workTicks:144,outputUnits:4,work:'cook'});
    for(const kind of ['campfire','fueled-stove','electric-stove'] as const)expect(stationAccepts({kind},'make-pemmican-bulk')).toBe(true);
    expect(stationAccepts({kind:'campfire'},'cook-survival-meal-bulk')).toBe(false);
    for(const kind of ['fueled-stove','electric-stove'] as const)expect(stationAccepts({kind},'cook-survival-meal-bulk')).toBe(true);
  });

  it('imports both Core defs as themselves', () => {
    expect(coreRecipe('Make_PemmicanBulk')).toBe('make-pemmican-bulk');
    expect(coreRecipe('CookMealSurvivalBulk')).toBe('cook-survival-meal-bulk');
  });

  it('cooks 4 survival meals from 24 protein and 24 plant units', () => {
    const w=survivalScene(),p=w.pawns[0]!;
    p.skills.cooking!.level=7;stepWorld(w,80);expect(p.cooking).toBeNull();
    p.skills.cooking!.level=8;
    cook(w,'survival-meal',4,48);
    expect(count(w,'milk')).toBe(0);expect(count(w,'rice')).toBe(0);
  }, 60000);

  it('makes 64 pemmican from 20 meat and 20 plant units', () => {
    const f=pemmicanWorkshopV389(),w=f.world,p=w.pawns[0]!;
    w.research={project:null,points:0,pemmican:{points:PEMMICAN_RESEARCH_COST,completedAt:0}};p.priorities.research=0;
    addMaterial(w,'food',15,{type:'ground',x:4,z:4},'hare-meat');addMaterial(w,'food',15,{type:'ground',x:4,z:6},'rice');refreshStock(w);
    accept(w,{type:'bill-add',structureId:f.stationId,recipe:'make-pemmican-bulk'});
    cook(w,'pemmican',64,40);
    expect(count(w,'hare-meat')).toBe(0);expect(count(w,'rice')).toBe(0);
  }, 60000);

  it('migrates 550 by the number only and refuses the x4 recipes there', () => {
    const w=survivalScene();
    const plain=survivalScene();plain.structures[0]!.bills=[];
    expect(deserializeWorld(asNumberOnly(serializeWorld(plain),550)).schemaVersion).toBe(SCHEMA_VERSION);
    const raw=JSON.parse(serializeWorld(w)) as {schemaVersion:number};raw.schemaVersion=550;
    expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
    (w as {schemaVersion:number}).schemaVersion=550;
    expect(applyCommand(w,{type:'bill-add',structureId:w.structures[0]!.id,recipe:'cook-survival-meal-bulk'}).ok).toBe(false);
  });
});
