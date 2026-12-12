import {describe,expect,test} from 'vitest';
import {medicalCamp} from './scenarios/health.ts';
import {stripFutureContent} from './scenarios/old-schema.ts';
import {validateWorld} from '../src/sim/serialization.ts';
import {tryAddRelationship} from '../src/sim/relationship-runtime.ts';
import {addSocialMemory,opinionCauses,opinionOf} from '../src/sim/social-state.ts';
import {addResolvedInjury} from '../src/sim/injury-state.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {reconcilePawnHealth} from '../src/sim/health.ts';
import {damageUnarmoredPawnWithBullet} from '../src/sim/bullet-damage.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {appearanceOf} from '../src/sim/pawn-appearance.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {killedMyOpinionFactor583,validKilledMyOffset583} from '../src/sim/killed-my-rules-583.ts';
import {visitorTradeFixture} from './scenarios/visitors.ts';
import {exitVisitor} from '../src/sim/visitors.ts';
import type {RelationshipKind} from '../src/sim/relationship-state.ts';
import type {Pawn,World} from '../src/sim/types.ts';

function camp(count=4):World {
 const w=medicalCamp(count);delete w.relationships;
 for(const [n,p] of w.pawns.entries()){
  p.x=12+n;p.z=12;delete p.background;
  p.age={biologicalTicks:30*HUMAN_YEAR_TICKS,chronologicalTicks:1000*HUMAN_YEAR_TICKS};
  p.social={rng:1,memories:[]};
 }
 return w;
}
function bond(w:World,kind:RelationshipKind,a:Pawn,b:Pawn):void {
 const aId=kind==='parent'?a.id:Math.min(a.id,b.id),bId=kind==='parent'?b.id:Math.max(a.id,b.id);
 expect(tryAddRelationship(w,{kind,aId,bId,recordedAt:w.tick})).toBe(true);
}
const female=(w:World,p:Pawn)=>(p.appearance?.sex??appearanceOf(p,w.seed).sex)==='female';
/** A killing blow whose instigator is `killer`, reconciled like a melee or ranged hit. */
function killBy(w:World,victim:Pawn,killer:Pawn|string|undefined):void {
 victim.health??=createMedicalRecord(w.tick);addResolvedInjury(victim.health,'heart','cut',20000,()=>.999999);
 reconcilePawnHealth(w,victim,undefined,true,false,undefined,typeof killer==='string'?killer:killer&&`pawn:${killer.id}`);
 expect(victim.state).toBe('dead');
}
const killed=(p:Pawn)=>p.social?.memories.filter(m=>m.kind.startsWith('killed-my-'))??[];

describe('Schema 583 — KilledMy* social thoughts about a human killer',()=>{
 test('the sibling remembers the killer: KilledMySister and, at opinion 20, KilledMyFriend ×0.15',()=>{
  const w=camp(),[observer,victim,killer]=w.pawns as [Pawn,Pawn,Pawn,Pawn];
  bond(w,'sibling',observer,victim);const sister=female(w,victim);
  const opinion=opinionOf(observer,victim.id,w.tick,w);expect(opinion).toBe(20);
  killBy(w,victim,killer);
  const f=Math.fround,friend=f(f(-35)*killedMyOpinionFactor583(20));
  expect(killed(observer).map(m=>({kind:m.kind,otherId:m.otherId,offset:m.offset,at:m.at}))).toEqual([
   {kind:sister?'killed-my-sister':'killed-my-brother',otherId:killer.id,offset:-80,at:w.tick},{kind:'killed-my-friend',otherId:killer.id,offset:friend,at:w.tick}]);
  expect(killedMyOpinionFactor583(20)).toBe(f(.15));
  const causes=opinionCauses(observer,killer.id,w.tick,w);
  expect(causes.find(c=>c.kind===(sister?'killed-my-sister':'killed-my-brother'))).toMatchObject({value:-80,label:sister?'A tué ma sœur':'A tué mon frère'});
  expect(causes.find(c=>c.kind==='killed-my-friend')).toMatchObject({value:-5,label:'A tué un ami'});
  expect(opinionOf(observer,killer.id,w.tick,w)).toBeLessThanOrEqual(-85);
  // Unrelated people and the killer receive nothing about the killer.
  expect(killed(w.pawns[3]!)).toEqual([]);expect(killed(killer)).toEqual([]);
  expect(validateWorld(w)).toEqual([]);
 });
 test('the gender of the victim picks the variant; distant blood is KilledMyKin; an ex-spouse has none',()=>{
  const w=camp(5),[child,father,killer,grandchild,ex]=w.pawns as [Pawn,Pawn,Pawn,Pawn,Pawn];
  bond(w,'parent',child,father);bond(w,'parent',grandchild,child);bond(w,'ex-spouse',ex,father);const mother=female(w,father);
  killBy(w,father,killer);
  expect(killed(child).map(m=>m.kind)).toContain(mother?'killed-my-mother':'killed-my-father');
  expect(killed(grandchild).map(m=>m.kind)).toContain('killed-my-kin');
  expect(killed(ex).filter(m=>m.kind!=='killed-my-rival'&&m.kind!=='killed-my-friend')).toEqual([]);
  expect(validateWorld(w)).toEqual([]);
 });
 test('a bloodlust killer gains KilledHumanlikeBloodlust; no instigator, a turret or the victim itself gives nothing',()=>{
  const w=camp(),[observer,victim,killer,other]=w.pawns as [Pawn,Pawn,Pawn,Pawn];
  bond(w,'spouse',observer,victim);killer.traits=['bloodlust'];
  killBy(w,victim,killer);
  expect(killer.deathThoughts).toContainEqual({kind:'killed-humanlike-bloodlust',otherId:victim.id,at:w.tick});
  expect(killed(observer).map(m=>m.kind)).toEqual(['killed-my-spouse','killed-my-friend']);
  const w2=camp(),[o2,v2]=w2.pawns as [Pawn,Pawn,Pawn,Pawn];bond(w2,'spouse',o2,v2);
  killBy(w2,v2,undefined);expect(killed(o2)).toEqual([]);
  const w3=camp(),[o3,v3]=w3.pawns as [Pawn,Pawn,Pawn,Pawn];bond(w3,'spouse',o3,v3);
  killBy(w3,v3,'structure:1');expect(killed(o3)).toEqual([]);
  expect(other.deathThoughts?.some(m=>m.kind==='killed-humanlike-bloodlust')).toBeFalsy();
 });
 test('a ranged kill passes its launcher; schema 582 keeps no memory and drops the butchery opinion',()=>{
  const w=camp(),[observer,victim,killer]=w.pawns as [Pawn,Pawn,Pawn,Pawn];
  bond(w,'lover',observer,victim);
  for(let i=0;i<20&&victim.state!=='dead';i++)damageUnarmoredPawnWithBullet(w,victim,{damage:60,part:'heart'},0,{launcherKey:`pawn:${killer.id}`,intendedKey:null,core:effectiveCore297(w)});
  expect(victim.state).toBe('dead');
  expect(killed(observer).map(m=>m.kind)[0]).toBe('killed-my-lover');
  const old=camp(),[o2,v2,k2,b2]=old.pawns as [Pawn,Pawn,Pawn,Pawn];old.schemaVersion=582 as World['schemaVersion'];
  bond(old,'lover',o2,v2);killBy(old,v2,k2);expect(killed(o2)).toEqual([]);
  addSocialMemory(o2.social!,b2.id,'butchered-human-opinion',old.tick,1,{pawn:o2,world:old});
  expect(opinionCauses(o2,b2.id,old.tick,old).some(c=>c.kind==='butchered-human-opinion')).toBe(false);
  addSocialMemory(observer.social!,killer.id,'butchered-human-opinion',w.tick,1,{pawn:observer,world:w});
  expect(opinionCauses(observer,killer.id,w.tick,w).find(c=>c.kind==='butchered-human-opinion')).toMatchObject({value:-10,count:1});
 });
 test('a related visitor remembers the killer; its frozen departure keeps no opinion memory',()=>{
  const {world:w,traderId,pawnId}=visitorTradeFixture(2);
  const trader=w.pawns.find(p=>p.id===traderId)!,victim=w.pawns.find(p=>p.id===pawnId)!;
  const killer=w.pawns.find(p=>!p.visitor&&p.id!==pawnId)!;
  bond(w,'sibling',trader,victim);
  killBy(w,victim,killer);
  expect(killed(trader).map(m=>m.otherId)).toContain(killer.id);
  expect(validateWorld(w)).toEqual([]);
  Object.assign(trader,{x:0,path:[],state:'idle',moveCooldown:0});delete trader.motion;trader.need=null;trader.visitor!.phase='leaving';
  expect(exitVisitor(w,trader)).toBe(true);
  const archived=w.visitors!.departed.find(d=>d.pawn.id===trader.id)!;
  expect(archived.pawn.social).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
 });
 test('save validation refuses forged occurrences and the old-schema projection removes them',()=>{
  const w=camp(),[observer,victim,killer]=w.pawns as [Pawn,Pawn,Pawn,Pawn];
  bond(w,'sibling',observer,victim);const brother=female(w,victim)?'killed-my-sister':'killed-my-brother';killBy(w,victim,killer);
  expect(validateWorld(w)).toEqual([]);
  const memory=killed(observer)[0]!;expect(memory.kind).toBe(brother);
  for(const forged of [{...memory,offset:-79},{...memory,kind:'killed-my-rival',offset:-80}]){
   const copy=structuredClone(w),p=copy.pawns.find(q=>q.id===observer.id)!;p.social!.memories=[...p.social!.memories.filter(m=>m.kind!==brother),forged as typeof memory];
   expect(validateWorld(copy),JSON.stringify(forged)).not.toEqual([]);
  }
  const legacy=structuredClone(w),p=legacy.pawns.find(q=>q.id===observer.id)!;delete p.social!.memories.find(m=>m.kind===brother)!.core383;
  expect(validateWorld(legacy)).not.toEqual([]);
  expect(validKilledMyOffset583('killed-my-friend',Math.fround(-35*Math.fround(.15)))).toBe(true);
  expect(validKilledMyOffset583('killed-my-friend',-5)).toBe(false);
  expect(validKilledMyOffset583('killed-my-rival',35)).toBe(true);
  const old=structuredClone(w);stripFutureContent(old,582);
  expect(old.pawns.flatMap(q=>killed(q))).toEqual([]);
 });
});
