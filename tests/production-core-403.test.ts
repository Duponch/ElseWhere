import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {expect,it} from 'vitest';
import {applyCommand} from '../src/sim/engine.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {newCookingBill} from '../src/sim/cooking-bills.ts';
import {billWork,recipeHasProducts,stationAccepts} from '../src/sim/production-recipes.ts';
import {productionResearchUnlocked,productionWorkerQualified} from '../src/sim/machining.ts';
import {disposalIngredientAllowed} from '../src/sim/burn-apparel-rules.ts';
import {craftingSkill} from '../src/sim/crafting-quality.ts';
import {newWeaponState} from '../src/sim/equipment-rules.ts';
import {smithingProduct267,smithingUnits267,smithingWorkTicks267} from '../src/sim/smithing-content-267.ts';
import {APPAREL} from '../src/sim/apparel-definitions.ts';
import {neolithicWeapon403} from '../src/sim/neolithic-weapons-403.ts';
import {burnApparelWorkshopV395} from './scenarios/burn-apparel-v395.ts';
import {fixturePower} from './scenarios/power.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {advanceUntil} from './scenarios/machining-v101.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

it('transporte et brûle une pile entière de drogues avec une reprise pendant le trajet',()=>{
  const f=burnApparelWorkshopV395(),w=f.world,p=w.pawns[0]!;
  addMaterial(w,'drug',12,{type:'ground',x:5,z:6},'yayo');
  const pile=w.piles.at(-1)!;
  expect(applyCommand(w,{type:'bill-add',structureId:f.stationId,recipe:'burn-drugs'}).ok).toBe(true);
  expect(applyCommand(w,{type:'order-cook',pawnId:p.id,structureId:f.stationId,queue:false}).ok).toBe(true);
  advanceUntil(w,()=>p.cooking?.ingredients[0]?.stage==='held',80);
  expect(p.cooking?.ingredients[0]).toMatchObject({pileId:pile.id,quantity:12});
  const save=serializeWorld(w),copy=deserializeWorld(save);
  expect(serializeWorld(copy)).toBe(save);
  for(const world of [w,copy]){
    advanceUntil(world,()=>!world.piles.some(q=>q.id===pile.id),100);
    expect(world.destroyed?.items?.yayo).toBe(12);
    expect(world.structures.find(s=>s.id===f.stationId)?.bills?.[0]?.target).toBe(0);
    expect(validateWorld(world)).toEqual([]);
  }
});

it('distingue les catégories, les stations et les filtres Core des recettes sans sortie',()=>{
  const ground={type:'ground' as const,x:5,z:5};
  const gun={id:1,item:'revolver' as const,kind:'weapon' as const,quantity:1,owner:ground,weapon:newWeaponState('revolver')};
  expect(disposalIngredientAllowed(newCookingBill(2,'burn-weapon'),gun)).toBe(false);
  expect(disposalIngredientAllowed(newCookingBill(2,'destroy-weapon'),gun)).toBe(true);
  const club=(item:'wood-club'|'steel-club')=>({...gun,item,weapon:newWeaponState(item)});
  expect(disposalIngredientAllowed(newCookingBill(2,'burn-weapon'),club('wood-club'))).toBe(true);
  expect(disposalIngredientAllowed(newCookingBill(2,'burn-weapon'),club('steel-club'))).toBe(false);
  expect(stationAccepts({kind:'campfire'},'destroy-weapon')).toBe(false);
  expect(stationAccepts({kind:'electric-smelter'},'destroy-weapon')).toBe(true);
  expect(stationAccepts({kind:'electric-crematorium'},'burn-drugs')).toBe(true);
  const burnDrugs=newCookingBill(2,'burn-drugs');
  expect(burnDrugs.filters.penoxycyline).toBe(false);
  expect(burnDrugs.filters.luciferium).toBe(false);
  expect(burnDrugs.filters.ambrosia).toBe(true);
  expect(newCookingBill(2,'destroy-weapon').filters['doomsday-rocket-launcher']).toBe(false);
  expect(recipeHasProducts('destroy-apparel')).toBe(false);
});

it('détruit une arme au four avec Artisanat seul',()=>{
  const {world:w}=burnApparelWorkshopV395(),p=w.pawns[0]!;
  p.priorities.haul=0;p.priorities.craft=1;
  const generator=fixturePower(w,'wood-generator',11,11),power=newPowerState('electric-smelter');
  power.parentId=generator.id;power.on=true;
  const station=fixtureBuilding(w,'electric-smelter',14,13);
  Object.assign(station,{material:'steel',power,bills:[]});
  addMaterial(w,'weapon',1,{type:'ground',x:8,z:11},'revolver');
  const id=w.piles.at(-1)!.id;
  expect(applyCommand(w,{type:'bill-add',structureId:station.id,recipe:'destroy-weapon'}).ok).toBe(true);
  expect(applyCommand(w,{type:'order-cook',pawnId:p.id,structureId:station.id,queue:false}).ok).toBe(true);
  advanceUntil(w,()=>!w.piles.some(q=>q.id===id),450);
  expect(w.destroyed?.items?.revolver).toBe(1);
  expect(validateWorld(w)).toEqual([]);
});

it('assemble deux cuirs différents au métier sans créer un ouvrage homogène',()=>{
  const {world:w}=burnApparelWorkshopV395(),p=w.pawns[0]!;
  p.priorities.haul=0;p.priorities.tailor=1;
  const station=fixtureBuilding(w,'tailor-bench',9,13);
  Object.assign(station,{material:'wood',bills:[]});
  addMaterial(w,'textile',20,{type:'ground',x:7,z:10},'plainleather');
  addMaterial(w,'textile',30,{type:'ground',x:6,z:12},'light-leather');
  w.stockpiles.push({id:w.nextId++,x:9,z:9,capacity:75,priority:2,filters:{wood:false,food:false,textile:true}});
  expect(newCookingBill(1,'make-patchleather').filters.thrumbofur).toBeUndefined();
  expect(newCookingBill(1,'make-patchleather').filters.patchleather).toBeUndefined();
  expect(applyCommand(w,{type:'bill-add',structureId:station.id,recipe:'make-patchleather'}).ok).toBe(true);
  expect(applyCommand(w,{type:'order-cook',pawnId:p.id,structureId:station.id,queue:false}).ok).toBe(true);
  advanceUntil(w,()=>w.piles.some(q=>q.item==='patchleather'),700);
  expect(w.piles.find(q=>q.item==='patchleather')?.quantity).toBe(50);
  advanceUntil(w,()=>p.cooking?.storageId!==null&&p.cooking?.storageId!==undefined,50);
  expect(p.cooking?.storageQuantity).toBe(50);
  const save=serializeWorld(w);
  expect(serializeWorld(deserializeWorld(save))).toBe(save);
});

it('fabrique une massue depuis un ouvrage natif et valide les exigences du masque et des armes',()=>{
  const {world:w}=burnApparelWorkshopV395(),p=w.pawns[0]!;
  expect(stationAccepts({kind:'crafting-spot'},'make-club')).toBe(true);
  for(const kind of ['electric-smithy','fueled-smithy'] as const){
    expect(stationAccepts({kind},'make-club')).toBe(true);
    expect(billWork({recipe:'make-club'},{kind})).toBe('smith');
  }
  for(const kind of ['electric-tailor-bench','tailor-bench'] as const){
    expect(stationAccepts({kind},'make-war-mask')).toBe(true);
    expect(billWork({recipe:'make-war-mask'},{kind})).toBe('tailor');
  }
  expect(productionResearchUnlocked(w,'make-club')).toBe(true);
  expect(productionResearchUnlocked(w,'make-war-mask')).toBe(false);
  expect(productionResearchUnlocked(w,'make-gladius')).toBe(false);
  p.skills.crafting={...craftingSkill(p),level:2};
  expect(productionWorkerQualified(p,'make-ikwa')).toBe(false);
  expect(smithingProduct267('make-club','limestone-blocks')).toBe('limestone-blocks-club');
  expect(smithingUnits267('make-club','limestone-blocks')).toBe(40);
  expect(smithingWorkTicks267('make-club','limestone-blocks')).toBe(156);
  expect(neolithicWeapon403('limestone-blocks-club').tools[1]).toMatchObject({kind:'blunt',damage:14,cooldownCore:120});
  expect(smithingProduct267('make-war-mask','wood')).toBe('wood-war-mask');
  expect(APPAREL['wood-war-mask'].hitPoints).toBe(52);
  const old=asOldSchema(serializeWorld(w),402);
  expect(serializeWorld(deserializeWorld(old))).toBe(old.replace('"schemaVersion":402',`"schemaVersion":${SCHEMA_VERSION}`));
  addMaterial(w,'weapon',1,{type:'ground',x:6,z:8},'limestone-blocks-club');
  expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),402))).toThrow(/version402/);
  const station=fixtureBuilding(w,'crafting-spot',9,13);
  Object.assign(station,{bills:[]});
  p.priorities.craft=1;p.priorities.haul=0;
  addMaterial(w,'blocks',40,{type:'ground',x:6,z:12},'limestone-blocks');
  expect(applyCommand(w,{type:'bill-add',structureId:station.id,recipe:'make-club'}).ok).toBe(true);
  expect(applyCommand(w,{type:'order-cook',pawnId:p.id,structureId:station.id,queue:false}).ok).toBe(true);
  advanceUntil(w,()=>w.piles.some(q=>q.smithingWork?.recipe==='make-club'),130);
  expect(validateWorld(w)).toEqual([]);
  advanceUntil(w,()=>w.piles.filter(q=>q.item==='limestone-blocks-club').length===2,900);
  expect(w.piles.at(-1)?.weapon?.quality).toBe('normal');
  expect(validateWorld(w)).toEqual([]);
});
