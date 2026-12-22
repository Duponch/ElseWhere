import {expect,test} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {newMiniTurretState} from '../src/sim/mini-turret-state.ts';
import {newFoamTurret406} from '../src/sim/foam-turret-406.ts';
import {newMortar404} from '../src/sim/mortar-404.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {newBuildingFuel} from '../src/sim/fuel.ts';
import {groupPackedMassGrams258} from '../src/sim/group-freight-mass-258.ts';
import {minifiable} from '../src/sim/furniture-rules.ts';
import {validPackedTurret654} from '../src/sim/turret-pack-654.ts';
import type {Structure,World} from '../src/sim/types.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

function camp(){
  const w=deconstructionCamp(2,32);
  for(const p of w.pawns){p.hunger=100;p.rest=100;p.priorities.build=1;}
  const add=(fields:Partial<Structure>&Pick<Structure,'kind'|'x'|'z'>)=>{const s={id:w.nextId++,orientation:0,footprint:'standard',material:'steel',...fields} as Structure;w.structures.push(s);return s;};
  const gun=add({kind:'mini-turret',x:14,z:16,power:{on:false,parentId:null},turret:{...newMiniTurretState(),ammoQ:101,holdFire:true}} as never);
  const foam=add({kind:'foam-turret',x:18,z:16,power:{on:false,parentId:null},foamTurret406:{...newFoamTurret406(),cooldown:3600},fuel:newBuildingFuel('foam-turret')} as never);
  const mortar=add({kind:'mortar',x:14,z:20,mortar404:{...newMortar404(),barrelShots:7,shell:'shell-high-explosive',cooldownUntilCore:effectiveCore297(w)+1680}} as never);
  return {w,gun,foam,mortar};
}
const pack=(w:World,s:Structure)=>w.packed.find(p=>p.building.id===s.id);
function until(w:World,done:()=>boolean,limit=2500):void {for(let i=0;i<limit&&!done();i++)stepWorld(w);if(!done())throw Error(`Travail non terminé : ${JSON.stringify(w.jobs)} ${JSON.stringify(w.pawns.map(p=>[p.state,p.jobId,p.x,p.z]))}`);}

test('the small turret, the foam turret and the mortar are packed, travel and are installed again with their load',()=>{
  const {w,gun,foam,mortar}=camp();
  expect(validateWorld(w)).toEqual([]);
  expect(minifiable('autocannon-turret')||minifiable('uranium-slug-turret')||minifiable('rocket-swarm-turret')).toBe(false);
  for(const s of [gun,foam,mortar])expect(applyCommand(w,{type:'designate',kind:'uninstall',x:s.x,z:s.z} as never)).toMatchObject({ok:true});
  expect(validateWorld(w)).toEqual([]);
  until(w,()=>!!pack(w,mortar));const left=pack(w,mortar)!.building.mortar404!.cooldownUntilCore;
  until(w,()=>[gun,foam,mortar].every(s=>pack(w,s)));
  expect(w.structures.some(s=>s===gun||s===foam||s===mortar)).toBe(false);
  expect(pack(w,gun)!.building.turret).toEqual({ammoQ:101,autoReload:true,holdFire:true,targetKey:null,warmup:null,burst:null,cooldownCore:0});
  expect(pack(w,mortar)!.building.mortar404).toEqual({barrelShots:7,shell:'shell-high-explosive',cooldownUntilCore:left});
  // Building_TurretGun keeps burstCooldownTicksLeft: the ticks left (they do not run without an operator) wait in the package.
  expect(Math.abs(left-1680)).toBeLessThanOrEqual(20);
  expect(pack(w,foam)!.building.foamTurret406).toEqual({cooldown:3600});
  expect([gun,foam,mortar].map(s=>groupPackedMassGrams258(pack(w,s)!,w.schemaVersion))).toEqual([8000,8000,30000]);
  expect(groupPackedMassGrams258(pack(w,gun)!,653)).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
  const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
  const published=new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,1)));
  if(published.status!=='applied')throw Error(JSON.stringify(published).slice(0,300));expect(published.world.packed).toEqual(w.packed);
  // Below 654 such a package is refused; the projection drops it.
  const raw=JSON.parse(saved);raw.schemaVersion=653;expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  expect(deserializeWorld(asOldSchema(saved,653)).packed).toEqual([]);
  for(const [s,x,z] of [[gun,22,10],[foam,24,10],[mortar,22,14]] as const)expect(applyCommand(w,{type:'install',structureId:s.id,x,z,orientation:0} as never)).toMatchObject({ok:true});
  expect(validateWorld(w)).toEqual([]);
  until(w,()=>[gun,foam,mortar].every(s=>w.structures.some(o=>o.id===s.id)));
  expect(w.structures.find(s=>s.id===gun.id)).toMatchObject({kind:'mini-turret',x:22,z:10,turret:{ammoQ:101,holdFire:true}});
  expect(w.structures.find(s=>s.id===mortar.id)).toMatchObject({kind:'mortar',x:22,z:14,mortar404:{barrelShots:7,shell:'shell-high-explosive'}});
  expect(w.structures.find(s=>s.id===mortar.id)!.mortar404!.cooldownUntilCore).toBeGreaterThan(effectiveCore297(w)+1600);
  expect(w.packed).toEqual([]);expect(validateWorld(w)).toEqual([]);
  for(let i=0;i<120;i++)stepWorld(w);expect(validateWorld(w)).toEqual([]);
},120_000);

test('a package never carries the live state of a turret, nor another building a turret’s',()=>{
  const {w,gun}=camp(),b=(over:object)=>({...structuredClone(gun),...over}) as unknown as Record<string,unknown>,ok=(v:Record<string,unknown>)=>validPackedTurret654(v,654,w.tick,w.nextId);
  expect(ok(b({}))).toBe(true);
  expect(ok(b({turret:{...gun.turret!,cooldownCore:12}}))).toBe(true);
  expect(ok(b({turret:{...gun.turret!,cooldownCore:289}}))).toBe(false);
  expect(ok(b({turret:{...gun.turret!,targetKey:'pawn:1'}}))).toBe(false);
  expect(ok(b({kind:'bed'}))).toBe(false);
  expect(validPackedTurret654(b({}),653,w.tick,w.nextId)).toBe(false);
});
