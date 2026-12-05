import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {NEW_METAL_KNIFE_ITEMS_502,metalKnifeFacts502} from '../src/sim/metal-knife-content-502.ts';
import {itemGeometry,itemCargoKind} from '../src/render/item-presentation.ts';
import {weaponVisual,RESIDENT_WEAPON_VISUALS269} from '../src/render/weapon-shape.ts';
import {itemPortraitSvg} from '../src/render/item-portrait.ts';
import {origamiWeaponVisualSignal,encodeOrigamiEquipment} from '../src/render/origami/equipment-pose.ts';
import {pictoSvg} from '../src/ui/picto-artwork.ts';

test('both pawn styles use the unchanged resident knife family; ground and original SVG retain material',()=>{
 const resident=RESIDENT_WEAPON_VISUALS269.find(row=>row.item==='plasteel-knife')!;
 expect(RESIDENT_WEAPON_VISUALS269.filter(row=>String(row.item).endsWith('-knife'))).toHaveLength(1);
 const shape=resident.parts.map(part=>[part.size,part.center]);
 for(const [index,item] of NEW_METAL_KNIFE_ITEMS_502.entries()){
  const visual=weaponVisual(item)!;
  expect(visual.parts.map(part=>[part.size,part.center])).toEqual(shape);
  expect(visual.equipment).toBe(3+(index+1)/8);expect(visual.dye).toBe(resident.dye);
  expect(Math.floor(encodeOrigamiEquipment(visual.equipment,true,true))).toBe(3);
  expect(itemCargoKind(item)).toBe(itemCargoKind('plasteel-knife'));
  expect(itemGeometry(item,1).map(part=>part.color)).toContain(metalKnifeFacts502(item).color);
  const svg=pictoSvg('item-'+item)!;expect(svg).toContain('<path');expect(svg).not.toContain('NaN');
  expect(readFileSync(`public/assets/ui/elsewhere/pictograms-20261107/item-${item}.svg`,'utf8')).toBe(svg+'\n');
  expect(itemPortraitSvg(item)).toContain('<path');
  expect(origamiWeaponVisualSignal({state:'working',melee:{order:null,strike:{tool:`${item}-blade`,atCore:0,untilCore:90,targetId:2,outcome:'hit'}}},item)).toEqual({ready:true,strike:true});
 }
 expect(new Set(NEW_METAL_KNIFE_ITEMS_502.map(item=>pictoSvg('item-'+item))).size).toBe(4);
});
