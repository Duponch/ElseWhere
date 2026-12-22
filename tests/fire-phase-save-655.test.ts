import {expect,test} from 'vitest';
import {advanceWorldCore297,stepWorld} from '../src/sim/engine';
import {startFire} from '../src/sim/fire';
import {effectiveCore297} from '../src/sim/core-phase-297';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {deconstructionCamp} from './scenarios/deconstruction';

test('a fire lit between two ticks can be saved at once, and only up to the present Core tick',()=>{
 const w=deconstructionCamp(2,48);const tree={id:w.nextId++,kind:'tree' as const,x:3,z:3,amount:20};
 if(!w.resources.some(r=>r.kind==='tree'))w.resources.push(tree as never);
 const target=w.resources.find(r=>r.kind==='tree')!;stepWorld(w,1);
 for(let i=0;i<7;i++)advanceWorldCore297(w);
 const now=effectiveCore297(w);expect(now%10).toBe(7);
 expect(startFire(w,{x:target.x,z:target.z},.5,now)).toBe(true);
 expect(validateWorld(w)).toEqual([]);const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
 const future=JSON.parse(raw) as typeof w;future.fires!.items[0]!.bornCore=now+1;future.fires!.items[0]!.nextPulseCore=now+16;
 expect(()=>deserializeWorld(JSON.stringify(future))).toThrow();
 stepWorld(w,3);expect(validateWorld(w)).toEqual([]);
});
