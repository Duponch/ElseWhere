import {expect,test} from 'vitest';
import {damageUnarmoredPawnWithBullet} from '../src/sim/bullet-damage.ts';
import {damagePawnWithBomb} from '../src/sim/bomb-medical.ts';
import {prepareColonistExternalHarm486,recentColonistExternalHarm486} from '../src/sim/colonist-harm-486.ts';
import {combatTargetKey} from '../src/sim/combat-target.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {burnPawn} from '../src/sim/fire-damage.ts';
import {advanceWorldCore297} from '../src/sim/engine.ts';
import {reconcilePawnHealth} from '../src/sim/health.ts';
import {strikeLivingTarget} from '../src/sim/living-melee.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {damageFromRoofCollapse} from '../src/sim/roof-damage.ts';
import {damageNaturalRoofCell256} from '../src/sim/roof-natural-damage-256.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {receiveShieldHit396} from '../src/sim/shield-belt-396.ts';
import {planSpikeTrapImpact,commitSpikeTrapImpact} from '../src/sim/spike-trap-impact.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import {controlledInjury,medicalCamp} from './scenarios/health.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';

test('a shield-absorbed real bullet records the physical Core phase and reloads exactly',()=>{
  const w=medicalCamp(),p=w.pawns[0]!;
  advanceWorldCore297(w);const core=effectiveCore297(w);expect(core%10).not.toBe(0);
  addMaterial(w,'apparel',1,{type:'apparel',pawnId:p.id},'shield-belt');
  const neutral=serializeWorld(w);
  expect(serializeWorld(deserializeWorld(asOldSchema(neutral,485)))).toBe(asNumberOnly(neutral,485));
  const before=p.health;
  expect(damageUnarmoredPawnWithBullet(w,p,{damage:5})).toBeNull();
  expect(p.health).toBe(before);expect(w.lastColonistHarmCore486).toBe(core);
  expect(recentColonistExternalHarm486(w)).toBe(true);
  expect(validateWorld(w)).toEqual([]);
  const saved=serializeWorld(w);
  expect(deserializeWorld(saved)).toEqual(w);
  expect(()=>deserializeWorld(asOldSchema(saved,485))).toThrow(/Invalid version485 save.*colonist harm/);
  expect(()=>deserializeWorld(JSON.stringify({...JSON.parse(saved),lastColonistHarmCore486:core+1}))).toThrow(/colonist harm/);
});

test('the 900-Core recent-harm boundary includes the current physical subphase',()=>{
  const w={schemaVersion:SCHEMA_VERSION,tick:100,phaseCore297:4,lastColonistHarmCore486:105} as unknown as World;
  expect(recentColonistExternalHarm486(w)).toBe(true);
  w.phaseCore297=5;expect(recentColonistExternalHarm486(w)).toBe(false);
});

test('producer validation, zero damage, foreign patients, generic health and EMP do not report player external harm',()=>{
  const w=medicalCamp(2),p=w.pawns[0]!,foreign=w.pawns[1]!;
  expect(()=>damageUnarmoredPawnWithBullet(w,p,{damage:-1})).toThrow();
  expect(()=>damagePawnWithBomb(w,p,effectiveCore297(w)+1,5)).toThrow();
  expect(damageUnarmoredPawnWithBullet(w,p,{damage:0})).toBeNull();
  foreign.faction='outlanders';
  delete foreign.worldAffiliation259;
  damageUnarmoredPawnWithBullet(w,foreign,{damage:1,part:'torso'});
  controlledInjury(w,p,'torso',100);reconcilePawnHealth(w,p,undefined,true);
  addMaterial(w,'apparel',1,{type:'apparel',pawnId:p.id},'shield-belt');
  expect(receiveShieldHit396(w,p,10,'emp')).toBe('emp-break');
  expect(w.lastColonistHarmCore486).toBeUndefined();
});

test('Flame, Bomb, melee and both roof Crush producers record accepted player impacts',()=>{
  for(const damage of [
    (w:World)=>burnPawn(w,w.pawns[0]!,1),
    (w:World)=>damagePawnWithBomb(w,w.pawns[0]!,effectiveCore297(w),1),
    (w:World)=>damageFromRoofCollapse(w,new Set([w.pawns[0]!.z*w.width+w.pawns[0]!.x])),
    (w:World)=>damageNaturalRoofCell256(w,w.pawns[0]!.z*w.width+w.pawns[0]!.x,false),
  ]){
    const w=medicalCamp();damage(w);
    expect(w.lastColonistHarmCore486).toBe(effectiveCore297(w));
  }
  const w=medicalCamp(2),[target,attacker]=w.pawns;
  attacker!.melee={order:null,strike:null};
  strikeLivingTarget(w,attacker!,target!,{id:'left-fist',damage:1,penetration:0,kind:'blunt',cooldownCore:120,weight:1},effectiveCore297(w),{rng:w.rng},undefined,{surprise:true});
  expect(w.lastColonistHarmCore486).toBe(effectiveCore297(w));
});

test('trap preparation and stale adoption remain atomic, and accepted Stabs publish the marker',()=>{
  const w=medicalCamp(),p=w.pawns[0]!,key=combatTargetKey(p),core=effectiveCore297(w);
  const stale=planSpikeTrapImpact(w,key,'wood',core)!;expect(stale).toBeDefined();
  expect(w.lastColonistHarmCore486).toBeUndefined();
  w.rng=(w.rng+1)>>>0;
  expect(commitSpikeTrapImpact(w,stale)).toBe(false);expect(w.lastColonistHarmCore486).toBeUndefined();
  const accepted=planSpikeTrapImpact(w,key,'wood',core)!;expect(accepted).toBeDefined();
  expect(commitSpikeTrapImpact(w,accepted)).toBe(true);expect(w.lastColonistHarmCore486).toBe(core);
  expect(validateWorld(w)).toEqual([]);expect(deserializeWorld(serializeWorld(w))).toEqual(w);
});

test('old worlds remain untouched and discarded prepared impacts grant no recent harm',()=>{
  const old={schemaVersion:485} as unknown as World;
  prepareColonistExternalHarm486(old,{} as World['pawns'][number])();expect(old).toEqual({schemaVersion:485});
  const w=medicalCamp(),p=w.pawns[0]!,before=serializeWorld(w);
  prepareColonistExternalHarm486(w,p);
  expect(serializeWorld(w)).toBe(before);
});
