/** Schema 649: a colonist mans the player's mortar as in Core 1.6
 * (CompMannable, JobDriver_ManTurret, Building_TurretGun, CompChangeableProjectile,
 * CompRefuelable of Turret_Mortar). */
import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {newMortar404,mortarContact404} from '../src/sim/mortar-404.ts';
import {MORTAR_DEFAULT_SHELLS_649,MORTAR_MAN_CORE_649,mannedBy649,mortarManLabel649} from '../src/sim/mortar-man-649.ts';
import {MORTAR_COOLDOWN_404,MORTAR_WARMUP_404} from '../src/sim/mortar-shells-404.ts';
import {queryOrderOptions} from '../src/sim/player-orders.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema,withHistoricalVersion} from './scenarios/old-schema.ts';
import type {Pawn,Structure,World} from '../src/sim/types.ts';

function camp(enemy=true){
  const w=medicalCamp(2,80),[p,foe]=w.pawns as [Pawn,Pawn];
  w.piles=[];w.jobs=[];w.structures=[];w.resources=[];
  if(w.wildlife)w.wildlife.animals=[];
  if(w.fires)w.fires.clockCore=w.tick*10;
  const mortar:Structure={id:w.nextId++,kind:'mortar',x:10,z:10,orientation:0,material:'steel',footprint:'standard',mortar404:newMortar404()};
  w.structures.push(mortar);
  Object.assign(p,{x:4,z:4,path:[],state:'idle'});delete p.motion;
  if(enemy)Object.assign(foe,{x:10,z:50,path:[],state:'idle',faction:'outlaws'});
  else Object.assign(foe,{x:70,z:70,path:[],state:'idle'});
  delete foe.motion;
  return {w,p,foe,mortar,m:mortar.mortar404!};
}
function until(w:World,done:()=>boolean,limit=3000,hold?:()=>void):void {
  for(let n=0;n<limit&&!done();n++){hold?.();stepWorld(w,1);}
  if(!done())throw new Error(`condition not met at ${w.tick}: ${JSON.stringify(w.structures.find(s=>s.kind==='mortar')?.mortar404)} ${JSON.stringify(w.pawns.map(p=>({id:p.id,x:p.x,z:p.z,state:p.state})))} ${JSON.stringify((w.events??[]).slice(-3))}`);
}
const ok=(w:World,c:Parameters<typeof applyCommand>[1])=>{const r=applyCommand(w,c);if(!r.ok)throw new Error(JSON.stringify(r));};
/** The enemy stands still, without hunger, so the scene stays on the mortar. */
const holdFoe=(foe:Pawn)=>()=>{foe.path=[];delete foe.motion;Object.assign(foe,{x:10,z:50,hunger:100,rest:100});};

test('Servir le mortier: the operator fetches the closest allowed shell, loads it, mans the mortar and shoots an enemy',()=>{
  const {w,p,foe,mortar,m}=camp();
  expect(MORTAR_MAN_CORE_649).toMatchObject({searchRadius:40,refuelTicks:240,minRange:29.9,range:500});
  expect(MORTAR_DEFAULT_SHELLS_649).toEqual(['shell-high-explosive','shell-incendiary','shell-emp','shell-smoke']);
  // Firefoam is closer but not allowed by default; the explosive shell is taken.
  addMaterial(w,'shell',2,{type:'ground',x:12,z:13},'shell-firefoam');
  addMaterial(w,'shell',3,{type:'ground',x:20,z:20},'shell-high-explosive');
  addMaterial(w,'shell',1,{type:'ground',x:60,z:60},'shell-incendiary');
  const option=queryOrderOptions(w,p.id,{x:10,z:10}).find(o=>o.gesture633?.type==='mortar-man');
  expect(option).toMatchObject({label:'Servir le mortier',enabled:true,gesture633:{type:'mortar-man',pawnId:p.id,structureId:mortar.id}});
  ok(w,option!.gesture633!);
  expect(m.man649).toEqual({pawnId:p.id,phase:'go'});
  until(w,()=>m.man649?.phase==='carry',800,holdFoe(foe));
  const held=w.piles.find(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id)!;
  expect(held).toMatchObject({item:'shell-high-explosive',quantity:1});
  expect(w.piles.find(q=>q.item==='shell-high-explosive'&&q.owner.type==='ground')?.quantity).toBe(2);
  expect(mortarManLabel649(mortar)).toBe('Apporte de quoi charger le mortier');
  expect(validateWorld(w)).toEqual([]);
  // Save and reload while carrying: the same continuation.
  const restored=deserializeWorld(serializeWorld(w));
  for(const world of [w,restored]){const f=world.pawns[1]!;for(let n=0;n<20;n++){holdFoe(f)();stepWorld(world,1);}}
  expect(serializeWorld(restored)).toBe(serializeWorld(w));
  until(w,()=>!!m.order,800,holdFoe(foe));
  expect(m.shell).toBe('shell-high-explosive');
  expect(mannedBy649(w,mortar)?.id).toBe(p.id);
  expect({x:p.x,z:p.z}).toEqual(mortarContact404(mortar));
  expect(m.order).toMatchObject({pawnId:p.id,target:{x:10,z:50}});
  expect(m.order!.readyCore-effectiveCore297(w)).toBeLessThanOrEqual(MORTAR_WARMUP_404);
  expect(p.draft).toBeUndefined();
  until(w,()=>(w.projectiles?.length??0)>0,40,holdFoe(foe));
  expect(m).toMatchObject({barrelShots:19,shell:null});
  expect(m.cooldownUntilCore-effectiveCore297(w)).toBeGreaterThan(MORTAR_COOLDOWN_404-20);
  // The man toil goes back to loading at once: the next shell is fetched during the cooldown.
  until(w,()=>m.man649?.phase==='carry',600,holdFoe(foe));
  expect(validateWorld(w)).toEqual([]);
});

test('the burst cooldown runs only while the mortar is manned, and the barrel is replaced by the operator',()=>{
  const {w,p,mortar,m}=camp(false);
  m.shell='shell-high-explosive';m.barrelShots=0;
  const core=effectiveCore297(w);m.cooldownUntilCore=core+1000;
  stepWorld(w,30);
  expect(m.cooldownUntilCore-effectiveCore297(w)).toBe(1000);
  addMaterial(w,'component',1,{type:'ground',x:14,z:14},'reinforced-barrel');
  ok(w,{type:'mortar-man',structureId:mortar.id,pawnId:p.id});
  until(w,()=>m.man649?.phase==='refuel',800);
  const end=m.man649!.untilCore!;
  expect(end-effectiveCore297(w)).toBe(240);
  expect(validateWorld(w)).toEqual([]);
  until(w,()=>m.barrelShots===20,40);
  expect(effectiveCore297(w)).toBeGreaterThanOrEqual(end);
  expect(w.piles.some(q=>q.item==='reinforced-barrel')).toBe(false);
  until(w,()=>!!mannedBy649(w,mortar),40);
  const before=m.cooldownUntilCore-effectiveCore297(w);
  stepWorld(w,10);
  expect(m.cooldownUntilCore-effectiveCore297(w)).toBe(before-100);
  // No enemy: the operator keeps manning without firing.
  expect(m.order).toBeUndefined();expect(mortarManLabel649(mortar)).toBe('Sert le mortier');
  expect(validateWorld(w)).toEqual([]);
});

test('a forced target is kept without an operator, checked against the range, and hold fire stops the shooting',()=>{
  const {w,p,mortar,m}=camp(false);
  expect(applyCommand(w,{type:'mortar-fire',structureId:mortar.id,target:{x:12,z:12}}).ok).toBe(false);
  ok(w,{type:'mortar-fire',structureId:mortar.id,target:{x:50,z:60}});
  expect(m.forced649).toEqual({x:50,z:60});
  expect(m.order).toBeUndefined();
  m.shell='shell-smoke';
  // Building_TurretGun: holding fire forgets the forced target (ResetForcedTarget).
  ok(w,{type:'mortar-hold-fire',structureId:mortar.id,enabled:true});
  expect(m.forced649).toBeUndefined();
  ok(w,{type:'mortar-man',structureId:mortar.id,pawnId:p.id});
  until(w,()=>!!mannedBy649(w,mortar),800);
  stepWorld(w,5);
  expect(m.order).toBeUndefined();
  ok(w,{type:'mortar-hold-fire',structureId:mortar.id,enabled:false});
  ok(w,{type:'mortar-fire',structureId:mortar.id,target:{x:50,z:60}});
  stepWorld(w,1);
  expect(m.order).toMatchObject({pawnId:p.id,target:{x:50,z:60}});
  const save=serializeWorld(w);
  expect(deserializeWorld(save)).toBeDefined();
  ok(w,{type:'mortar-cancel',structureId:mortar.id});
  expect(m.forced649).toBeUndefined();expect(m.order).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
});

test('a drafted colonist mans the mortar; undrafting ends the job; without ammo the job ends',()=>{
  const {w,p,mortar,m}=camp(false);
  ok(w,{type:'draft',pawnIds:[p.id],enabled:true});
  const option=queryOrderOptions(w,p.id,{x:11,z:11}).find(o=>o.gesture633?.type==='mortar-man');
  expect(option?.enabled).toBe(true);
  ok(w,option!.gesture633!);
  expect(m.man649).toEqual({pawnId:p.id,phase:'go',drafted:true});
  // At the mortar, no shell within 40 cells: the job ends (MessageOutOfNearbyShellsFor).
  until(w,()=>!m.man649,800);
  expect({x:p.x,z:p.z}).toEqual(mortarContact404(mortar));
  expect(p.draft).toBeDefined();
  addMaterial(w,'shell',1,{type:'ground',x:9,z:9},'shell-high-explosive');
  ok(w,{type:'mortar-man',structureId:mortar.id,pawnId:p.id});
  until(w,()=>m.man649?.phase==='carry',800);
  expect(validateWorld(w)).toEqual([]);
  ok(w,{type:'draft',pawnIds:[p.id],enabled:false});
  stepWorld(w,1);
  expect(m.man649).toBeUndefined();
  expect(w.piles.find(q=>q.item==='shell-high-explosive')?.owner.type).toBe('ground');
  expect(validateWorld(w)).toEqual([]);
});

test('the shell filter extracts a loaded shell it no longer allows; old schemas refuse the fields',()=>{
  const {w,p,mortar,m}=camp(false);
  m.shell='shell-emp';
  ok(w,{type:'mortar-shells',structureId:mortar.id,shells:['shell-high-explosive']});
  expect(m.shells649).toEqual(['shell-high-explosive']);
  // CanExtractShell && MannedByColonist: it stays loaded until somebody serves.
  stepWorld(w,1);
  expect(m.shell).toBe('shell-emp');
  ok(w,{type:'mortar-man',structureId:mortar.id,pawnId:p.id});
  until(w,()=>!m.shell,800);
  expect(w.piles.find(q=>q.item==='shell-emp')?.owner.type).toBe('ground');
  ok(w,{type:'mortar-shells',structureId:mortar.id,shells:[...MORTAR_DEFAULT_SHELLS_649]});
  expect(m.shells649).toBeUndefined();
  ok(w,{type:'mortar-fire',structureId:mortar.id,target:{x:50,z:60}});
  ok(w,{type:'mortar-man',structureId:mortar.id,pawnId:p.id});
  const save=serializeWorld(w);
  let refusal='';
  try{deserializeWorld(withHistoricalVersion(JSON.parse(save) as Record<string,unknown>,648));}catch(error){refusal=String(error);}
  expect(refusal).toContain('648');
  const old=asOldSchema(save,648);
  expect(old).not.toContain('forced649');expect(old).not.toContain('man649');
  expect(()=>deserializeWorld(old)).not.toThrow();
  // Same commands, same world: identical replay.
  const a=deserializeWorld(save),b=deserializeWorld(save);
  stepWorld(a,200);stepWorld(b,200);
  expect(serializeWorld(a)).toBe(serializeWorld(b));
});
