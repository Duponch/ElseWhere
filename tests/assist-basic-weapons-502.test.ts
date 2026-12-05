import {expect,test,vi} from 'vitest';
import {drawClosedBasicWeapon502,METAL_KNIFE_GENERATION_PAIRS_502} from '../src/sim/assist-basic-weapons-502.ts';

test('knife commonality normalizes the entire five-metal family before either request filters its money',()=>{
 expect(METAL_KNIFE_GENERATION_PAIRS_502.map(row=>row.item).sort()).toEqual(['gold-knife','plasteel-knife','silver-knife','steel-knife','uranium-knife']);
 const prices=Object.fromEntries(METAL_KNIFE_GENERATION_PAIRS_502.map(row=>[row.item,row.price]));
 expect(prices['steel-knife']).toBeCloseTo(63.48,4);expect(prices['uranium-knife']).toBeCloseTo(192.312,4);
 expect(prices['plasteel-knife']).toBe(285);expect(prices['silver-knife']).toBe(305);expect(prices['gold-knife']).toBe(3005);
 const common=(item:string)=>METAL_KNIFE_GENERATION_PAIRS_502.find(row=>row.item===item)!.commonality;
 expect(common('uranium-knife')/common('steel-knife')).toBeCloseTo(.05,6);
 expect(METAL_KNIFE_GENERATION_PAIRS_502.reduce((sum,row)=>sum+row.commonality,0)).toBeCloseTo(1,6);
});

test('Villager and penitent draw their money before selection, with only genuinely affordable knives',()=>{
 const low=vi.fn(()=>0);
 expect(drawClosedBasicWeapon502('villager',low)).toBe('steel-knife');expect(low).toHaveBeenCalledOnce();
 let index=0;const top=vi.fn(()=>[1,0][index++]!);
 expect(drawClosedBasicWeapon502('villager',top)).toBe('machine-pistol');expect(top).toHaveBeenCalledTimes(2);
 index=0;expect(drawClosedBasicWeapon502('villager',()=>[1,0][index++]!,false)).toBe('uranium-knife');
 for(const kind of ['villager','tribal-penitent'] as const)for(let money=0;money<=10;money++)for(let roll=0;roll<100;roll++){
  let at=0;const result=drawClosedBasicWeapon502(kind,()=>at++===0?money/10:(roll+.5)/100);
  expect(result).not.toBe('jade-knife');expect(result).not.toBe('plasteel-knife');expect(result).not.toBe('silver-knife');expect(result).not.toBe('gold-knife');
  if(kind==='tribal-penitent')expect(result).not.toBe('uranium-knife');
 }
});
