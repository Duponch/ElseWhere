import {expect,test} from 'vitest';
import {VerseRand} from '../src/sim/verse-rand.ts';
import {enemiesAreNearby581,inertTrashChance581,isDoorBuilding581,isInertBuilding581,trashJob581,trashableBuilding581} from '../src/sim/raid-trash-581.ts';
import {blockedCells} from '../src/sim/pathfinding.ts';
import type {Structure,World} from '../src/sim/types.ts';

const w={schemaVersion:581,worldFactions:{playerFactionId:7}} as unknown as World;
const s=(kind:string,extra:Record<string,unknown>={})=>({id:1,kind,x:0,z:0,material:'wood',...extra}) as unknown as Structure;

test('ShouldTrashBuilding, building level: player buildings with hit points, never pen markers, hidden conduits, fences or traps',()=>{
 for(const kind of ['wall','door','bed','table','wind-turbine','battery','power-conduit','ship-beam','ship-engine','ship-reactor','ship-computer','ship-sensors','ship-cryptosleep-casket'])
  expect(trashableBuilding581(w,s(kind,kind.startsWith('ship-')?{material:'steel'}:{})),kind).toBe(true);
 for(const kind of ['pen-marker','hidden-conduit','fence','spike-trap','ied-high-explosive','ied-incendiary','sleeping-spot','crafting-spot','grave'])
  expect(trashableBuilding581(w,s(kind)),kind).toBe(false);
 expect(trashableBuilding581(w,s('bed',{factionId:7}))).toBe(true);
 expect(trashableBuilding581(w,s('bed',{factionId:3}))).toBe(false);
 expect(isInertBuilding581(s('wall'))).toBe(true);expect(isInertBuilding581(s('waterproof-conduit'))).toBe(true);expect(isInertBuilding581(s('bed'))).toBe(false);
 expect(isDoorBuilding581(s('fence-gate'))).toBe(true);expect(isDoorBuilding581(s('wall'))).toBe(false);
});

test('the inert chance is Rand.ChanceSeeded(0.008) on the int32 mix of building, pawn and three-hour slot',()=>{
 let hits=0;
 for(let b=1;b<=5000;b++){
  const seed=(Math.imul(b,612361)^Math.imul(42,391)^Math.imul(4,73427324))|0;
  const expected=new VerseRand().chanceSeeded(.008,seed);
  expect(inertTrashChance581(b,42,13)).toBe(expected);
  expect(inertTrashChance581(b,42,14)).toBe(expected);
  if(expected)hits++;
 }
 expect(hits).toBeGreaterThan(15);expect(hits).toBeLessThan(70);
});

test('TrashJob draws v1, v2 then the 450..500 interval in Core order',()=>{
 const draws=(values:number[])=>{let i=0;return {next:()=>values[i++]!,used:()=>i};};
 const human={equipmentTracker:true,destroyerVerb:false as const,canIgnite:true};
 const furniture={plant:false,flammableNow:true,burning:false,door:false,inert:false};
 let d=draws([.1,.2,0]);
 expect(trashJob581(d.next,furniture,human,false)).toEqual({act:'ignite',interval:450});expect(d.used()).toBe(3);
 d=draws([.1,.5,.999]);
 expect(trashJob581(d.next,furniture,human,false)).toEqual({act:'melee',interval:500});
 d=draws([.6,.5]);
 expect(trashJob581(d.next,furniture,{...human,destroyerVerb:'demolish' as const},false)).toEqual({act:'demolish',interval:475});expect(d.used()).toBe(2);
 d=draws([.9,.9]);
 expect(trashJob581(d.next,{...furniture,inert:true},human,false)).toBeNull();expect(d.used()).toBe(2);
 d=draws([.9,.9,0]);
 expect(trashJob581(d.next,{...furniture,inert:true},human,true)).toEqual({act:'melee',interval:450});
 d=draws([.9,.1,0]);
 expect(trashJob581(d.next,{...furniture,door:true},human,true)?.act).toBe('melee');
 d=draws([.9,.1,0]);
 expect(trashJob581(d.next,{...furniture,flammableNow:false},human,false)?.act).toBe('melee');
 d=draws([.1,0]);
 expect(trashJob581(d.next,furniture,{equipmentTracker:false,destroyerVerb:false as const,canIgnite:true},false)?.act).toBe('ignite');expect(d.used()).toBe(2);
 d=draws([0]);
 expect(trashJob581(d.next,{plant:true,flammableNow:true,burning:false,door:false,inert:false},human,false)).toEqual({act:'ignite',interval:450});expect(d.used()).toBe(1);
});

// ---- Raiders trashing in an actual world: a new crash-landed game (64 x 64),
// the colonists sealed in a steel room (neither visible nor reachable), one
// building of the colony outside it and an ordinary drawn raid of one raider
// entering on the far edge (a staged group is skipped, as raid-staging-330).
import {createScenarioWorld} from '../src/sim/new-game.ts';
import {createRaidGroup} from '../src/sim/raid-spawn.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type StructureKind} from '../src/sim/types.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

const setVersion=(x:World,v:number)=>{(x as {schemaVersion:number}).schemaVersion=v;};
function clearCell(w:World,x:number,z:number):void {
 w.tiles[z*w.width+x]={terrain:'grass'};
 w.resources=w.resources.filter(r=>r.x!==x||r.z!==z);
 w.piles=w.piles.filter(p=>p.owner.type!=='ground'||p.owner.x!==x||p.owner.z!==z);
 w.structures=w.structures.filter(s=>s.x!==x||s.z!==z);
}
function sealedColony(version:number,outside:StructureKind,material:'wood'|'steel',extra:Record<string,unknown>={}){
 for(let seed=1;seed<=80;seed++){
  const w=createScenarioWorld(42,64,'crashlanded');setVersion(w,version);
  for(let x=6;x<=14;x++)for(let z=29;z<=35;z++)clearCell(w,x,z);
  w.pawns.filter(isColonist).forEach((p,i)=>{p.x=9+i;p.z=32;p.path=[];p.state='idle';delete p.motion;});
  // A sealed 5 x 3 steel room around the colonists.
  for(let x=7;x<=13;x++)for(const z of [30,34])Object.assign(fixtureBuilding(w,'wall',x,z),{material:'steel'});
  for(let z=31;z<=33;z++)for(const x of [7,13])Object.assign(fixtureBuilding(w,'wall',x,z),{material:'steel'});
  for(let x=34;x<=39;x++)for(let z=22;z<=27;z++)clearCell(w,x,z);
  const target:Structure=Object.assign(fixtureBuilding(w,outside,36,24),{material},extra);
  let group:ReturnType<typeof createRaidGroup>=null;
  for(let z=1;z<w.height-1&&!group;z++)group=createRaidGroup(w,{count:1,sites:[{x:w.width-1,z}],random:{rng:seed}});
  if(!group||group.stage330)continue;
  const raider=w.pawns.find(p=>p.id===group.members[0])!;
  if(version>=581)expect(validateWorld(w)).toEqual([]);
  return {w,raider,target};
 }
 throw Error('No immediate raid');
}

test('581: a raider with no enemy in sight trashes a colony building anywhere before walking to the colonists',()=>{
 const {w,raider,target}=sealedColony(SCHEMA_VERSION,'table-square','wood');
 const seen=new Set<string>();let firstJob:string|undefined,resumed=false;
 for(let i=0;i<1500&&raider.state!=='dead';i++){
  stepWorld(w);
  const job=raider.raid?.trash581;
  if(job){seen.add(`${job.giver}:${job.act}:${job.targetId===target.id?'target':'other'}`);firstJob??=`${job.giver}:${job.targetId===target.id?'target':'other'}`;
   // Save and reload in the middle of the job: the continuation is exact.
   if(!resumed&&i%7===0){resumed=true;const saved=serializeWorld(w),copy=deserializeWorld(saved);stepWorld(w,60);stepWorld(copy,60);expect(serializeWorld(copy)).toBe(serializeWorld(w));}
  }
  if(i%100===0)expect(validateWorld(w)).toEqual([]);
  if(!w.structures.includes(target)&&!w.packed.some(p=>p.building===target))break;
 }
 expect(firstJob).toBe('distant:target');
 expect(resumed).toBe(true);
 // Melee breaks it, or the fire a raider started burns it.
 const burnt=!w.structures.some(s=>s.id===target.id);
 expect(burnt||!!target.damage||(w.fires?.items.length??0)>0,JSON.stringify([...seen])).toBe(true);
 expect(validateWorld(w)).toEqual([]);
});

test('580: the same raider never trashes; it breaches the room from the outside',()=>{
 const {w,raider,target}=sealedColony(580,'table-square','wood');
 for(let i=0;i<600&&raider.state!=='dead';i++){stepWorld(w);expect(raider.raid?.trash581).toBeUndefined();}
 expect(target.damage).toBeUndefined();
 expect(w.structures.some(s=>s.id===target.id)).toBe(true);
});

test('581: a lone raider destroys the ship sensors of a besieged colony',()=>{
 const {w,raider,target}=sealedColony(SCHEMA_VERSION,'ship-sensors','steel',{power:{on:false,parentId:null}});
 let held=false;
 for(let i=0;i<3000&&raider.state!=='dead';i++){
  stepWorld(w);
  if(raider.raid?.trash581?.targetId===target.id){held=true;expect(raider.raid.trash581.act).not.toBe('ignite');}
  if(!w.structures.some(s=>s.id===target.id))break;
  if(i%250===0)expect(validateWorld(w)).toEqual([]);
 }
 expect(held).toBe(true);
 expect(w.structures.some(s=>s.id===target.id)).toBe(false);
 expect(validateWorld(w)).toEqual([]);
});

test('a trash job is refused at 580 and its shape is strict at 581',()=>{
 const {w,raider,target}=sealedColony(SCHEMA_VERSION,'table-square','wood');
 for(let i=0;i<400&&!raider.raid?.trash581;i++)stepWorld(w);
 expect(raider.raid?.trash581).toBeDefined();
 expect(validateWorld(w)).toEqual([]);
 // A 580 save holding a trash job is refused before its number-only migration.
 // Fields of later schemas are removed first, as a real 581 save would lack them.
 const old=JSON.parse(asOldSchema(serializeWorld(w),581)) as {schemaVersion:number};old.schemaVersion=580;
 expect(()=>deserializeWorld(JSON.stringify(old))).toThrow(/raider|melee/i);
 for(const bad of [{interval:449},{giver:'far'},{act:'shoot'},{plant:true},{startCore:w.tick*10+10},{targetId:target.id,cast:true}]){
  const copy=deserializeWorld(serializeWorld(w)),r=copy.pawns.find(p=>p.id===raider.id)!.raid!;
  Object.assign(r.trash581!,bad);
  expect(validateWorld(copy).length,JSON.stringify(bad)).toBeGreaterThan(0);
 }
});

test('EnemiesAreNearby(pawn, 25): walled-in colonists are never near; an opened room or a player turret within 25 regions is',()=>{
 const {w,raider}=sealedColony(SCHEMA_VERSION,'table-square','wood');
 const near=()=>enemiesAreNearby581(w,raider,blockedCells(w));
 // From the far edge, and right outside the sealed room: not near.
 expect(near()).toBe(false);
 const edge={x:raider.x,z:raider.z};
 Object.assign(raider,{x:15,z:32});raider.path=[];
 expect(near()).toBe(false);
 // A gap in the wall joins the room to the raider's regions.
 w.structures=w.structures.filter(s=>!(s.kind==='wall'&&s.x===13&&s.z===32));
 expect(near()).toBe(true);
 // Beyond 25 regions (Core RegionTraverser counts the regions that are not doors).
 Object.assign(raider,edge);
 expect(near()).toBe(false);
 // In the cleared yard by the table, the walled colonists are still not near;
 // a player mini-turret there is an attack target hostile to the raider.
 Object.assign(fixtureBuilding(w,'wall',13,32),{material:'steel'});
 Object.assign(raider,{x:34,z:22});
 expect(near()).toBe(false);
 fixtureBuilding(w,'mini-turret',38,26);
 expect(near()).toBe(true);
});

import {startTrash581} from '../src/sim/raid-trash-581.ts';
import {applyCommand} from '../src/sim/index.ts';
import {advanceFurniture} from '../src/sim/furniture-transfer.ts';
import {footprintCells} from '../src/sim/definitions.ts';

test('a raid withdrawal ends the trash job (Lord toil change): the save stays valid',()=>{
 const {w,raider}=sealedColony(SCHEMA_VERSION,'ship-sensors','steel',{power:{on:false,parentId:null}});
 for(let i=0;i<400&&!raider.raid?.trash581;i++)stepWorld(w);
 expect(raider.raid?.trash581).toBeDefined();
 const group=w.raids!.active!;expect(group.members).toContain(raider.id);
 // The give-up deadline comes at once (LordToil_AssaultColony timeout). The
 // shortened deadline itself is outside the valid range: only the raider's
 // own state is checked.
 group.deadline=w.tick;
 stepWorld(w);
 expect(raider.raid?.exiting).toBe(true);
 expect(raider.raid?.trash581).toBeUndefined();
 expect(raider.melee?.order?.auto).not.toBe('trash581');
 expect(validateWorld(w).filter(e=>!/raid group/.test(e))).toEqual([]);
});

test('a melee trash job in contact still reacts to damage and expires: the order drops, the duty is thought again after the recovery',()=>{
 const {w,raider,target}=sealedColony(SCHEMA_VERSION,'ship-sensors','steel',{power:{on:false,parentId:null}});
 let i=0;
 for(;i<2000&&!(raider.raid?.trash581?.targetId===target.id&&raider.melee?.strike);i++)stepWorld(w);
 expect(raider.melee?.strike).toBeTruthy();
 expect(raider.melee?.order?.auto).toBe('trash581');
 // A hit at least 180 ticks after the job started (Pawn_JobTracker.Notify_DamageTaken).
 const job=raider.raid!.trash581!;
 while(w.tick*10<job.startCore+200)stepWorld(w);
 raider.harmAt574=w.tick*10;
 let due=false,thought=false;
 for(let k=0;k<40&&!thought;k++){
  stepWorld(w);
  const j=raider.raid?.trash581;
  if(j?.due){due=true;expect(raider.melee?.order?.auto).not.toBe('trash581');
   // Save and reload while the think is due: exact continuation.
   const copy=deserializeWorld(serializeWorld(w));stepWorld(w,30);stepWorld(copy,30);expect(serializeWorld(copy)).toBe(serializeWorld(w));}
  if(due&&!j?.due)thought=true;
  expect(validateWorld(w)).toEqual([]);
 }
 expect(due).toBe(true);
 expect(thought).toBe(true);
 // The think kept the same job or chose another; the next one is not due.
 expect(raider.raid?.trash581?.due).toBeUndefined();
});

test('uninstalling the building a raider is hitting ends the trash job at once (DeSpawn)',()=>{
 const {w,raider,target}=sealedColony(SCHEMA_VERSION,'table-square','steel');
 startTrash581(w,raider,{targetId:target.id,giver:'distant',act:'melee',interval:475});
 expect(raider.melee?.order?.auto).toBe('trash581');
 expect(applyCommand(w,{type:'designate',kind:'uninstall',x:target.x,z:target.z}).ok).toBe(true);
 const job=w.jobs.find(j=>j.furniture?.structureId===target.id)!;expect(job).toBeDefined();
 const colonist=w.pawns.find(isColonist)!,cells=footprintCells(target);
 const spot=[...cells.flatMap(c=>[{x:c.x-1,z:c.z},{x:c.x+1,z:c.z},{x:c.x,z:c.z-1},{x:c.x,z:c.z+1}])].find(c=>!cells.some(f=>f.x===c.x&&f.z===c.z))!;
 Object.assign(colonist,spot);colonist.path=[];delete colonist.motion;
 for(let k=0;k<20&&w.structures.includes(target);k++)advanceFurniture(w,colonist,job,()=>{},()=>true,()=>1e6);
 expect(w.structures.includes(target)).toBe(false);
 expect(raider.raid?.trash581).toBeUndefined();
 expect(raider.melee?.order?.auto).not.toBe('trash581');
});
