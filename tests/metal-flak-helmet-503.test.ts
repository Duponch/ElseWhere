import {expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {METAL_FLAK_HELMET_DEFINITIONS_503 as definitions,NEW_METAL_FLAK_HELMET_ITEMS_503,CORE_FLAK_HELMET_PAIRS_503,metalFlakHelmetRecipe503,METAL_FLAK_HELMET_RENDER_ALIAS_503,isNewMetalFlakHelmet503,METAL_FLAK_HELMET_SCHEMA_503} from '../src/sim/metal-flak-helmet-503';
import {pictoSvg} from '../src/ui/picto-artwork';
import {convertRwsSave} from '../src/import/rimworld/convert';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save';
import {parseXml} from '../src/import/rimworld/xml';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization';
import {apparelAppearance} from '../src/render/character-apparel';
import {smeltCosts433} from '../src/sim/smelt-or-destroy-content-433';
import {asOldSchema} from './scenarios/old-schema';

test('three new normal helmets retain native HP rounding, armor and fixed head-only mass',()=>{
 const f=Math.fround;
 for(const [item,hp,sharp,blunt,heat] of [
  ['silver-flak-helmet',84,.72,.36,.36],['gold-flak-helmet',72,.72,.36,.36],['uranium-flak-helmet',300,1.08,.54,.65],
 ] as const){
  const d=definitions[item];expect(d.hitPoints).toBe(hp);expect(d.ratings).toEqual({sharp:f(f(sharp)*f(.7)),blunt:f(f(blunt)*f(.7)),heat:f(f(heat)*f(.7))});
  expect(d.coldInsulation).toBe(f(f(3)*f(.15)));expect(d.heatInsulation).toBe(0);expect(d.massGrams).toBe(1200);expect(d.equipTicks).toBe(9);
  expect(d.coverage.layers).toEqual(['headgear']);expect(d.coverage.parts).not.toContain('neck');expect(d.moveOffset).toBe(0);
 }
});
test('actual volumes, fixed components and stuff work modifiers determine normal prices',()=>{
 for(const [item,units,workCore,price] of [['silver-flak-helmet',400,8000,585],['gold-flak-helmet',400,7200,4180],['uranium-flak-helmet',40,15200,450]] as const){
  const d=definitions[item],recipe=metalFlakHelmetRecipe503(item);expect(d.units).toBe(units);expect(d.workCore).toBe(workCore);expect(d.price).toBe(price);
  expect(recipe.workTicks).toBe(workCore/10);expect(recipe.ingredients).toEqual([{item:d.stuff,quantity:units},{item:'component',quantity:2},{item:'plasteel',quantity:10}]);
  expect(recipe.crafting).toBe(5);expect(recipe.stuffAllowedByDefaultBill).toBe(false);
 }
});
test('all five metal pairs precede a budget filter without a rare-metal derp penalty',()=>{
 expect(CORE_FLAK_HELMET_PAIRS_503.map(pair=>pair.item)).toEqual(['gold-flak-helmet','silver-flak-helmet','plasteel-flak-helmet','uranium-flak-helmet','flak-helmet']);
 const steel=CORE_FLAK_HELMET_PAIRS_503.find(pair=>pair.item==='flak-helmet')!;
 expect(definitions['silver-flak-helmet'].commonality/steel.commonality).toBeCloseTo(.05,7);
 expect(definitions['gold-flak-helmet'].commonality/steel.commonality).toBeCloseTo(.02,7);
 expect(definitions['uranium-flak-helmet'].commonality).toBe(definitions['silver-flak-helmet'].commonality);
});
test('distinct SVG art and existing resident geometry require no new mesh identity',()=>{
 const svgs=NEW_METAL_FLAK_HELMET_ITEMS_503.map(item=>pictoSvg(`item-${item}`));expect(new Set(svgs).size).toBe(3);
 for(const [index,item] of NEW_METAL_FLAK_HELMET_ITEMS_503.entries()){
  expect(isNewMetalFlakHelmet503(item)).toBe(true);expect(METAL_FLAK_HELMET_RENDER_ALIAS_503[item]).toBe('flak-helmet');
  expect(svgs[index]).toContain('viewBox="0 0 64 64"');
  expect(readFileSync(`public/assets/ui/elsewhere/pictograms-20261107/item-${item}.svg`,'utf8')).toBe(svgs[index]+'\n');
 }
 expect(isNewMetalFlakHelmet503('flak-helmet')).toBe(false);expect(isNewMetalFlakHelmet503('copper-flak-helmet')).toBe(false);
});
test('the three imported metals retain their condition, helmet shape and future-schema fence',()=>{
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
 const rows=[['Silver','silver-flak-helmet',67],['Gold','gold-flak-helmet',59],['Uranium','uranium-flak-helmet',237]] as const;
 for(const [index,[stuff,,hp]] of rows.entries())save.maps[0]!.things.push(readThing(parseXml(`<thing Class="Apparel"><def>Apparel_AdvancedHelmet</def><id>Apparel_AdvancedHelmet${90001+index}</id><map>0</map><pos>(${10+index}, 0, 9)</pos><stackCount>1</stackCount><stuff>${stuff}</stuff><health>${hp}</health><quality>Good</quality></thing>`)));
 const {world}=convertRwsSave(save,{planet:false});
 for(const [stuff,item,hp] of rows){
  const pile=world.piles.find(p=>p.item===item)!;
  expect(pile).toMatchObject({quantity:1,apparel:{quality:'good',hitPoints:hp}});
  expect(apparelAppearance([pile])).toMatchObject({helmet:true,hatColor383:definitions[item].color});
  expect(smeltCosts433(item)).toEqual([{item:'plasteel',quantity:10},{item:stuff.toLowerCase(),quantity:definitions[item].units}]);
 }
 expect(validateWorld(world)).toEqual([]);
 const saveText=serializeWorld(world);
 expect(serializeWorld(deserializeWorld(saveText))).toBe(saveText);
 expect(()=>deserializeWorld(asOldSchema(saveText,METAL_FLAK_HELMET_SCHEMA_503-1))).toThrow(/Invalid version502 save/);
});
