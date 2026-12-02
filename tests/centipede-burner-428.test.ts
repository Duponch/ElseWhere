import {describe,expect,it} from 'vitest';
import {CENTIPEDE_BODY_428,CENTIPEDE_BURNER_428} from '../src/sim/centipede-burner-428.ts';
import {coreMechanoidPart} from '../src/import/rimworld/convert-mechanoids.ts';
import {mechaAssessment,createMechaMedicalRecord} from '../src/sim/mechanoid-health.ts';
import {mechanoidMeleeTools} from '../src/sim/mechanoid-combat.ts';
import {validMechanoidShape} from '../src/sim/mechanoid-save.ts';
import {projectileProfile,rangedWeaponProfile} from '../src/sim/ranged-statistics.ts';
import {createBulletFlight} from '../src/sim/bullet-flight.ts';
import {registerWorldProjectile} from '../src/sim/projectile-system.ts';
import {validBombWaveShape} from '../src/sim/bomb-state.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {validateWorld,serializeWorld,deserializeWorld} from '../src/sim/serialization.ts';
import {damageMechanoidWithBullet} from '../src/sim/mechanoid-impact.ts';
import {advanceMechanoidCorpses} from '../src/sim/mechanoid-corpse.ts';
import {validMechSalvageLedger} from '../src/sim/mechanoid-corpse-save.ts';
import {medicalCamp} from './scenarios/health.ts';
import {fixtureMechanoid} from './scenarios/mechanoid-combat-v213.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';

describe('Core centipede burner 428',()=>{
 it('resolves all sixteen actual body indexes and scaled ring HP',()=>{
  expect(CENTIPEDE_BODY_428).toHaveLength(16);
  expect(CENTIPEDE_BURNER_428).toMatchObject({bodySize:3,moveSpeed:1.9,combatPower:400,armor:{sharp:.72,blunt:.22,heat:2}});
  for(const [index,suffix] of [[0,'thorax'],[2,'brain'],[5,'left-hearing-sensor'],[8,'ring-2'],[9,'reactor'],[11,'left-fluid-reprocessor'],[13,'right-fluid-reprocessor'],[15,'ring-6']] as const)
   expect(coreMechanoidPart('centipede-burner','MechanicalCentipede',index)).toBe(`centipede-burner-${suffix}`);
  expect(CENTIPEDE_BODY_428.filter(p=>/(?:-thorax|-ring-[2-6])$/.test(p.id)).map(p=>p.hp)).toEqual([195,173,152,130,109,87]);
  expect(coreMechanoidPart('centipede-burner','Pikeman',0)).toBeUndefined();
 });
 it('averages the six independent ring limbs and preserves the actual nested missing subtree',()=>{
  const h=createMechaMedicalRecord(0,'centipede-burner'),owner={mechKind:'centipede-burner' as const,health:h};
  expect(mechaAssessment(owner).capacities).toMatchObject({moving:1,manipulation:1,breathing:1});
  h.missing.push({part:'centipede-burner-ring-6',bornAt:0});
  expect(mechaAssessment(owner).capacities).toMatchObject({moving:.83,manipulation:.83});
  h.missing=[{part:'centipede-burner-ring-4',bornAt:0}];
  expect(mechaAssessment(owner).capacities.bloodFiltration).toBe(.5);
  expect(mechaAssessment(owner).capacities.moving).toBeGreaterThan(0);
  h.missing=[{part:'centipede-burner-ring-3',bornAt:0}];
  expect(mechaAssessment(owner).vitalFailure).toBe(true);
 });
 it('keeps the head and barrel tools at 156 Core ticks without inventing fists or a poke capacity',()=>{
  const w=medicalCamp(),m=fixtureMechanoid(w,5,5);m.mechKind='centipede-burner';
  const tools=mechanoidMeleeTools(m);
  expect(tools.map(t=>t.id).sort()).toEqual(['barrel','head']);
  expect(tools.find(t=>t.id==='head')).toMatchObject({damage:17,cooldownCore:156});
  expect(tools.find(t=>t.id==='barrel')).toMatchObject({damage:11.7,cooldownCore:156});
  expect(validMechanoidShape(m,427,w.tick,undefined,w.tick*10)).toBe(false);expect(validMechanoidShape(m,428,w.tick,undefined,w.tick*10)).toBe(true);
 });
 it('requires its actual mechanical launcher and persists the intrinsic flame projectile and wave',()=>{
  const w=medicalCamp(),victim=w.pawns[0]!,m=fixtureMechanoid(w,5,12);m.mechKind='centipede-burner';
  Object.assign(victim,{x:14,z:12,hostilityResponse:'ignore'});w.resources=[];w.structures=[];w.jobs=[];
  const profile=projectileProfile('inferno-gun','normal')!;
  expect(profile).toMatchObject({damage:10,armorPenetration:0,range:26.9,warmupCoreTicks:75,cooldownCoreTicks:504,projectileTilesPerCoreTick:.75});
  expect(projectileProfile('inferno-gun','good')).toBeUndefined();expect(rangedWeaponProfile('inferno-gun','normal')).toBeUndefined();
  const flight=createBulletFlight({launcherKey:`mech:${m.id}`,equipmentKey:null,intendedKey:`pawn:${victim.id}`,usedKey:`pawn:${victim.id}`,flags:1,preventFriendlyFire:false,origin:{x:m.x+.5,z:m.z+.5},destination:{x:victim.x+.5,z:victim.z+.5},speedPerCoreTick:.75});
  const before=structuredClone(w);expect(()=>registerWorldProjectile(w,flight,'good',{friendlyPawnIds:[],friendlyFireFactor:1},w.rng,w.tick*10,'inferno-gun')).toThrow();expect(w).toEqual(before);
  registerWorldProjectile(w,flight,'normal',{friendlyPawnIds:[],friendlyFireFactor:1},w.rng,w.tick*10,'inferno-gun');
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
  for(let n=0;n<10&&!w.bombWaves?.some(b=>b.inferno428);n++)stepWorld(w);
  const wave=w.bombWaves?.find(b=>b.inferno428)!;expect(wave).toBeDefined();
  expect(validBombWaveShape(wave,427)).toBe(false);expect(validBombWaveShape(wave,428)).toBe(true);
  expect(wave.instigatorKey).toBe(`mech:${m.id}`);expect(validateWorld(w)).toEqual([]);
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
 });
 it('salvages real steel and plasteel from the retained original corpse through ordinary crafting',()=>{
  const w=medicalCamp(),p=w.pawns[0]!;p.x=12;p.z=15;delete p.background;
  p.priorities.craft=1;p.skills.crafting={level:10,xp:0,dailyXp:0,passion:1};
  const m=fixtureMechanoid(w,15,16);m.mechKind='centipede-burner';
  damageMechanoidWithBullet(w,m,{damage:100,part:'centipede-burner-brain'},w.tick*10,3);advanceMechanoidCorpses(w);
  expect(w.piles.find(q=>q.id===m.id)?.item).toBe('centipede-burner-corpse');
  expect(applyCommand(w,{type:'designate',kind:'crafting-spot',x:16,z:16}).ok).toBe(true);
  const station=w.structures.find(s=>s.kind==='crafting-spot')!;
  expect(applyCommand(w,{type:'bill-add',structureId:station.id,recipe:'smash-mechanoid'}).ok).toBe(true);
  station.bills![0]!.destination='drop';
  for(let n=0;n<800&&!w.mechSalvage;n++)stepWorld(w);
  expect(w.mechSalvage).toEqual({completed:1,steel:30,heavyCompleted428:1,plasteel428:10});
  expect(w.piles.filter(q=>q.item==='steel').reduce((n,q)=>n+q.quantity,0)).toBe(30);
  expect(w.piles.filter(q=>q.item==='plasteel').reduce((n,q)=>n+q.quantity,0)).toBe(10);
  expect(validMechSalvageLedger(w,427)).toBe(false);expect(validateWorld(w)).toEqual([]);
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
 });
 it('migrates a predecessor with no new actor by number alone and leaves its existing bill filters absent',()=>{
  const w=medicalCamp();
  const save=serializeWorld(w),old=asOldSchema(save,427);
  expect(serializeWorld(deserializeWorld(old))).toBe(asNumberOnly(save,427));
 });
});
