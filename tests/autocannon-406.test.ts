import {expect,it} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {newMiniTurretState} from '../src/sim/mini-turret-state.ts';
import {planTurretReload,turretReloadCapacity} from '../src/sim/mini-turret-reload.ts';
import {projectileProfile} from '../src/sim/ranged-statistics.ts';
import {constructionRecipe,constructionSkillRequired} from '../src/sim/construction-materials.ts';
import {researchParentProjects} from '../src/sim/research-prerequisites.ts';
import {needsResearchAnalyzer} from '../src/sim/research.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {campTurret,miniTurretCamp} from './scenarios/mini-turret-v212.ts';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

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

it('fires Core uranium slugs only beyond the dead zone and reloads two uranium per shot',()=>{
  const w=miniTurretCamp(),s=campTurret(w),enemy=w.pawns[1]!,worker=w.pawns[0]!;
  s.kind='uranium-slug-turret';s.turret=newMiniTurretState(s.kind);
  expect(constructionRecipe(s)).toMatchObject({coreWork:15000,ingredients:[
    {item:'steel',quantity:300},{item:'plasteel',quantity:30},{item:'uranium',quantity:60},{item:'component',quantity:6},
  ]});
  expect(constructionSkillRequired(s.kind)).toBe(6);
  expect(researchParentProjects(s.kind,SCHEMA_VERSION)).toEqual(['multi-analyzer','autocannon-turret','precision-rifling']);
  expect(needsResearchAnalyzer(s.kind)).toBe(true);
  expect(footprintCells(s)).toHaveLength(4);
  expect(projectileProfile('uranium-slug-turret-gun','normal')).toMatchObject({
    damage:55,armorPenetration:.825,range:45.9,cooldownCoreTicks:192,accuracy:[.22,.33,.44,.95],
  });
  enemy.x=s.x+8;
  for(let i=0;i<10;i++)stepWorld(w);
  expect(s.turret.ammoQ).toBe(120);
  enemy.x=44;
  for(let i=0;i<25&&s.turret.ammoQ===120;i++)stepWorld(w);
  expect(s.turret.ammoQ).toBe(116);
  expect(s.turret.burst).toBeNull();
  expect(s.turret.cooldownCore).toBeGreaterThanOrEqual(183);
  expect(turretReloadCapacity(w,s.id,undefined,true)).toBe(2);
  worker.priorities.haul=1;
  addMaterial(w,'steel',5,{type:'ground',x:worker.x,z:worker.z},'steel');
  expect(planTurretReload(w,worker,s.id).task).toBeUndefined();
  addMaterial(w,'uranium',4,{type:'ground',x:worker.x+1,z:worker.z},'uranium');
  expect(planTurretReload(w,worker,s.id).task).toMatchObject({quantity:2,
    sourcePileId:w.piles.find(p=>p.item==='uranium')!.id});
  expect(validateWorld(w)).toEqual([]);
  const raw=serializeWorld(w);
  expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
  expect(()=>deserializeWorld(asOldSchema(raw,409))).toThrow(/version409/);
});
