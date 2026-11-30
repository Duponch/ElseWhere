import {expect,it} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {newMiniTurretState} from '../src/sim/mini-turret-state.ts';
import {turretReloadCapacity} from '../src/sim/mini-turret-reload.ts';
import {projectileProfile} from '../src/sim/ranged-statistics.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {campTurret,miniTurretCamp} from './scenarios/mini-turret-v212.ts';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';

it('has a two-cell-wide emplacement, a blind close range and an intrinsic three-round burst',()=>{
  const w=miniTurretCamp(),s=campTurret(w),enemy=w.pawns[1]!;
  s.kind='autocannon-turret';s.turret=newMiniTurretState(s.kind);
  enemy.x=s.x+5;
  expect(footprintCells(s)).toHaveLength(4);
  expect(projectileProfile('autocannon-turret-gun','normal')).toMatchObject({damage:27,armorPenetration:.405,range:32.9});
  for(let i=0;i<10;i++)stepWorld(w);
  expect(s.turret.ammoQ).toBe(360);
  enemy.x=44;
  for(let i=0;i<15&&!s.turret.burst;i++)stepWorld(w);
  expect(s.turret.burst?.shotsLeft).toBe(2);
  expect(s.turret.ammoQ).toBe(356);
  expect(validateWorld(w)).toEqual([]);
  const packet=new SnapshotEncoder().encode(w,0,0,true),adoption=new SnapshotDecoder().adopt(structuredClone(packet));
  expect(adoption.status).toBe('applied');
  const copy=deserializeWorld(serializeWorld(w)),rounds=new Map<number,number>();
  const observe=()=>{for(const p of w.projectiles??[])if(p.weaponItem==='autocannon-turret-gun')rounds.set(p.id,p.emittedAtCore);};
  observe();for(let i=0;i<4;i++){stepWorld(w);stepWorld(copy);observe();}
  expect(serializeWorld(copy)).toBe(serializeWorld(w));
  expect(s.turret.ammoQ).toBe(348);
  expect(turretReloadCapacity(w,s.id,undefined,true)).toBe(6);
  const emissions=[...rounds.values()];
  expect(emissions.map(core=>core-emissions[0]!)).toEqual([0,17,34]);
  expect(applyCommand(w,{type:'turret-hold-fire',structureId:s.id,enabled:true}).ok).toBe(true);
});
