import {expect,test} from 'vitest';
import {drawClosedOutlanderWeapon492,hasClosedOutlanderWeaponSet492} from '../src/sim/assist-outlander-weapons-492.ts';
import {drawAssistGearState490} from '../src/sim/assist-gear-490.ts';

function stream(values:number[]){let index=0;return {next:()=>{const value=values[index++];if(value===undefined)throw Error('Unexpected weapon draw');return value;},get count(){return index;}};}
test('the councilman spends a fixed 200 budget and chooses only the two affordable pistols',()=>{
 const first=stream([0]),last=stream([1]);
 expect(drawClosedOutlanderWeapon492('town-councilman',first.next)).toBe('autopistol');
 expect(drawClosedOutlanderWeapon492('town-councilman',last.next)).toBe('revolver');
 expect(first.count).toBe(1);expect(last.count).toBe(1);
});
test('the guard draws the 250 to 400 money range before the affordable weighted choice',()=>{
 const cheap=stream([0,0]),expensive=stream([1,0]);
 expect(drawClosedOutlanderWeapon492('town-guard',cheap.next)).toBe('machine-pistol');
 expect(drawClosedOutlanderWeapon492('town-guard',expensive.next)).toBe('heavy-smg');
 expect(cheap.count).toBe(2);expect(expensive.count).toBe(2);
});
test('the 255 rifles enter together in original database order and incendiary uses its rounded 340 price',()=>{
 expect(drawClosedOutlanderWeapon492('town-guard',stream([.03,0]).next)).toBe('machine-pistol');
 expect(drawClosedOutlanderWeapon492('town-guard',stream([.04,0]).next)).toBe('bolt-action-rifle');
 expect(drawClosedOutlanderWeapon492('town-guard',stream([.599,0]).next)).toBe('bolt-action-rifle');
 expect(drawClosedOutlanderWeapon492('town-guard',stream([.6,0]).next)).toBe('incendiary-launcher');
});
test('shooting refusal leaves no fallback while preserving the original money draw',()=>{
 const guard=stream([.5]),council=stream([]);
 expect(drawClosedOutlanderWeapon492('town-guard',guard.next,false)).toBeUndefined();expect(guard.count).toBe(1);
 expect(drawClosedOutlanderWeapon492('town-councilman',council.next,false)).toBeUndefined();expect(council.count).toBe(0);
 expect(hasClosedOutlanderWeaponSet492('villager')).toBe(false);expect(hasClosedOutlanderWeaponSet492('mercenary-gunner')).toBe(false);
});
test('weapon postprocessing follows money and selection, then leaves the final biocoding draw to its caller',()=>{
 const rng=stream([0,0,.15,.25,.7]);
 expect(drawClosedOutlanderWeapon492('town-guard',rng.next)).toBe('machine-pistol');
 expect(drawAssistGearState490('town-guard',100,rng.next)).toEqual({quality:'good',hitPoints:95});
 expect(rng.count).toBe(4);expect(rng.next()).toBe(.7);expect(rng.count).toBe(5);
});
