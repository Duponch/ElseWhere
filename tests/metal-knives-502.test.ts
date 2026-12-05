import {expect,test} from 'vitest';
import {NEW_METAL_KNIFE_ITEMS_502,metalKnifeBaseValue502,metalKnifeFacts502} from '../src/sim/metal-knife-content-502.ts';
import {newWeaponState,weaponMaxHitPoints} from '../src/sim/equipment-rules.ts';
import {meleeTools} from '../src/sim/melee-statistics.ts';
import {validMeleeShape} from '../src/sim/melee-save.ts';
import {validWeaponShape} from '../src/sim/equipment-save.ts';
import {metalKnifeTool502} from '../src/sim/metal-knife-combat-502.ts';
import {pileFlammability} from '../src/sim/thing-damage-rules.ts';
import {commercialItemMassGrams} from '../src/sim/commercial-mass.ts';
import {pileMarketValue} from '../src/sim/trade-prices.ts';
import {validStorageItems} from '../src/sim/storage-filters.ts';
import {newCookingBill,validBillSettings} from '../src/sim/cooking-bills.ts';
import {unavailableEcologyItem} from '../src/sim/cave-products-256.ts';
import {smeltingProduct} from '../src/sim/smelting-content.ts';
import {smeltingYield} from '../src/sim/smelting-rules.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {medicalCamp} from './scenarios/health.ts';

const cases=[
 ['steel-knife',100,63.48,9,12,13,90,120,.4,63.48],
 ['uranium-knife',250,192.312,13.5,13.2,14.3,99,132,0,192.312],
 ['silver-knife',70,306.48,9,10.2,11.05,90,120,.4,305],
 ['gold-knife',60,3005.832,9,9,9.75,90,120,.4,3005],
] as const;
test.each(cases)('%s retains its actual stuff, tools, condition, mass, value and salvage',(item,hp,value,handle,blade,point,bladeCore,otherCore,flammability,market)=>{
 const w=medicalCamp(2),pawn=w.pawns[0]!;
 addMaterial(w,'weapon',1,{type:'equipment',pawnId:pawn.id},item);
 const pile=w.piles.find(row=>row.item===item)!;
 expect(weaponMaxHitPoints(item)).toBe(hp);expect(pile.weapon).toEqual({quality:'normal',hitPoints:hp});
 expect(metalKnifeBaseValue502(item)).toBeCloseTo(value,8);expect(pileMarketValue(pile)).toBeCloseTo(market,8);
 expect(commercialItemMassGrams(item,502)).toBe(500);expect(commercialItemMassGrams(item,501)).toBeUndefined();
 expect(pileFlammability(pile)).toBe(flammability);expect(metalKnifeFacts502(item).hitPoints).toBe(hp);
 const tools=meleeTools(w,pawn);
 for(const [part,damage,recovery] of [['handle',handle,otherCore],['blade',blade,bladeCore],['point',point,otherCore]] as const){
  const tool=tools.find(t=>t.id===`${item}-${part}`)!;expect(tool.damage).toBeCloseTo(damage,8);expect(tool.cooldownCore).toBe(recovery);
  expect(tool.penetration).toBeCloseTo(damage*.015,8);
 }
 pile.weapon!.quality='poor';expect(meleeTools(w,pawn).find(t=>t.id===`${item}-blade`)!.damage).toBeCloseTo(blade*.9,8);
 expect(smeltingProduct(item)).toBe(item.slice(0,-6));
 expect(smeltingYield(item,()=>0)).toBe(item==='silver-knife'||item==='gold-knife'?75:8);
});

test('future knives and their captured recovery tools are refused by every existing prospective fence',()=>{
 for(const item of NEW_METAL_KNIFE_ITEMS_502){
  const pile={id:3,kind:'weapon',item,quantity:1,owner:{type:'ground',x:2,z:2},weapon:newWeaponState(item)};
  expect(validWeaponShape(pile,501)).toBe(false);expect(validWeaponShape(pile,502)).toBe(true);
  expect(unavailableEcologyItem(item,501)).toBe(true);expect(unavailableEcologyItem(item,502)).toBe(false);
  expect(validStorageItems({[item]:false},501)).toBe(false);expect(validStorageItems({[item]:false},502)).toBe(true);
  const tool=metalKnifeTool502(`${item}-blade`),stance={order:null,strike:{targetId:2,atCore:0,untilCore:tool.cooldownCore,tool:tool.id,outcome:'hit'}};
  expect(validMeleeShape(stance,501,0,0)).toBe(false);expect(validMeleeShape(stance,502,0,0)).toBe(true);
  expect(validMeleeShape({...stance,strike:{...stance.strike,untilCore:tool.cooldownCore+1}},502,0,0)).toBe(false);
 }
});

test('historical disposal bills keep their exact permissions while new bills expose the four new physical inputs',()=>{
 for(const recipe of ['smelt-weapon','smelt-or-destroy','destroy-weapon'] as const){
  const old=newCookingBill(100,recipe,501),copy=structuredClone(old),fresh=newCookingBill(101,recipe,502);
  expect(validBillSettings(old,recipe,501)).toBe(true);expect(validBillSettings(old,recipe,502)).toBe(true);expect(old).toEqual(copy);
  for(const item of NEW_METAL_KNIFE_ITEMS_502){
   expect(Object.hasOwn(old.filters,item)).toBe(false);expect(typeof fresh.filters[item]).toBe('boolean');
   expect(validBillSettings({...old,filters:{...old.filters,[item]:false}},recipe,501)).toBe(false);
  }
 }
 expect(newWeaponState('plasteel-knife')).toEqual({quality:'normal',hitPoints:280});
 expect(newWeaponState('jade-knife')).toEqual({quality:'normal',hitPoints:50});
});
