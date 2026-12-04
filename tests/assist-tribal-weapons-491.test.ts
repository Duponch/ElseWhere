import {expect,test} from 'vitest';
import {drawClosedTribalWeapon491,hasClosedTribalWeaponSet491} from '../src/sim/assist-tribal-weapons-491.ts';
function stream(values:number[]){let index=0;return {next:()=>{const value=values[index++];if(value===undefined)throw Error('Unexpected weapon draw');return value;},get count(){return index;}};}
test('constant-budget singleton bows do not consume money or selection draws',()=>{
 for(const [kind,item] of [['tribal-archer','short-bow'],['tribal-hunter','recurve-bow']] as const){
  const rng=stream([]);expect(drawClosedTribalWeapon491(kind,rng.next)).toBe(item);expect(rng.count).toBe(0);
 }
 const rng=stream([.4]);expect(drawClosedTribalWeapon491('tribal-chief-ranged',rng.next)).toBe('greatbow');expect(rng.count).toBe(1);
});
test('heavy archer draws from Pila and greatbow in descending price order',()=>{
 const pila=stream([0]),bow=stream([.999]);
 expect(drawClosedTribalWeapon491('tribal-heavy-archer',pila.next)).toBe('pila');
 expect(drawClosedTribalWeapon491('tribal-heavy-archer',bow.next)).toBe('greatbow');
 expect(pila.count).toBe(1);expect(bow.count).toBe(1);
});
test('warrior and berserker use the exact weapon family and affordable material',()=>{
 expect(drawClosedTribalWeapon491('tribal-warrior',()=>0)).toBe('steel-ikwa');
 expect(drawClosedTribalWeapon491('tribal-warrior',()=>.999)).toBe('wood-ikwa');
 expect(drawClosedTribalWeapon491('tribal-berserker',()=>0)).toBe('steel-spear');
 expect(drawClosedTribalWeapon491('tribal-berserker',()=>.999)).toBe('wood-spear');
});
test('chief melee spends the actual budget before selecting the complete Spear/LongSword candidate pool',()=>{
 const low=stream([0,0]),high=stream([.999,0]);
 expect(drawClosedTribalWeapon491('tribal-chief-melee',low.next)).toBe('steel-longsword');
 expect(drawClosedTribalWeapon491('tribal-chief-melee',high.next)).toBe('silver-spear');
 expect(low.count).toBe(2);expect(high.count).toBe(2);
});
test('the Mono float budget reaches the silver spear price with a rounded intermediate product',()=>{
 const justBelow=stream([0.5899998545646667,0]),atPrice=stream([0.5899999141693115,0]);
 expect(drawClosedTribalWeapon491('tribal-chief-melee',justBelow.next)).toBe('plasteel-spear');
 expect(drawClosedTribalWeapon491('tribal-chief-melee',atPrice.next)).toBe('silver-spear');
});
test('shooting refusal removes ranged pairs without an unrelated fallback',()=>{
 const rng=stream([]);expect(drawClosedTribalWeapon491('tribal-heavy-archer',rng.next,false)).toBeUndefined();expect(rng.count).toBe(0);
 expect(hasClosedTribalWeaponSet491('tribal-penitent')).toBe(false);expect(hasClosedTribalWeaponSet491('villager')).toBe(false);
});
