import {expect,test} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {addGroundMaterial} from '../src/sim/materials.ts';
import {researchCost} from '../src/sim/research.ts';
import {rangedWeaponProfile} from '../src/sim/ranged-statistics.ts';
import {wornSocialImpactOffset353} from '../src/sim/social-state.ts';
import {validFilthFeet} from '../src/sim/filth-save.ts';
import {addFilth,advanceFilth,recordFilthMovement297} from '../src/sim/filth.ts';
import {ensureFilth,filthRandom} from '../src/sim/filth-rules.ts';
import {itemCargoKind} from '../src/render/item-presentation.ts';
import {deconstructionCamp,fixtureBuilding} from './scenarios/deconstruction.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';

test('crafts a true pila and hood and keeps their physical output',()=>{
  const w=deconstructionCamp(),pawn=w.pawns[0]!;
  pawn.schedule.fill('work');pawn.priorities.craft=1;
  pawn.skills.crafting={level:8,xp:0,dailyXp:0,passion:0};
  w.research={project:null,points:researchCost('complex-clothing'),completedAt:0};
  const spot=fixtureBuilding(w,'crafting-spot',12,13),tailor=fixtureBuilding(w,'tailor-bench',14,12);
  Object.assign(tailor,{material:'wood' as const});
  spot.bills=[];tailor.bills=[];
  addGroundMaterial(w,'wood',70,{x:11,z:13},'wood');
  addGroundMaterial(w,'textile',50,{x:12,z:12},'cloth');
  expect(applyCommand(w,{type:'bill-add',structureId:spot.id,recipe:'make-pila'}).ok).toBe(true);
  expect(applyCommand(w,{type:'bill-add',structureId:tailor.id,recipe:'hood'}).ok).toBe(true);
  for(let t=0;t<5400&&(!w.piles.some(p=>p.item==='cloth-hood')||!w.piles.some(p=>p.item==='pila'));t++)stepWorld(w);
  expect(w.piles.some(p=>p.item==='pila'),JSON.stringify({tick:w.tick,bills:spot.bills,stock:w.piles.map(p=>[p.item,p.quantity]),stage:pawn.cooking?.phase})).toBe(true);
  const hood=w.piles.find(p=>p.item==='cloth-hood')!;
  expect(hood.apparel?.material).toBe('cloth');
  expect(applyCommand(w,{type:'order-equipment',pawnId:pawn.id,itemId:hood.id,action:'wear',queue:false}).ok).toBe(true);
  for(let t=0;t<100&&hood.owner.type!=='apparel';t++)stepWorld(w);
  expect(wornSocialImpactOffset353(w,pawn.id)).toBe(.2);
  expect(rangedWeaponProfile('pila','normal')).toMatchObject({damage:25,range:18.9,warmupCoreTicks:240,cooldownCoreTicks:150});
  expect(itemCargoKind('pila')).toBe(itemCargoKind('wood-spear'));
  expect(itemCargoKind('cloth-hood')).toBe(itemCargoKind('cloth-tuque'));
  expect(validateWorld(w)).toEqual([]);
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
});

test('schema 398 replays with a number-only migration and rejects future items',()=>{
  const world=deconstructionCamp(),saved=serializeWorld(world);
  const legacy=asOldSchema(saved,398);
  expect(deserializeWorld(legacy)).toEqual(numberOnlyWorld(JSON.parse(legacy)));
  addGroundMaterial(world,'weapon',1,{x:6,z:6},'pila');
  const future=JSON.parse(serializeWorld(world));
  future.schemaVersion=398;
  expect(()=>deserializeWorld(JSON.stringify(future))).toThrow(/version398/);
});

test('soft sand is tracked as sand and its traces withstand rain',()=>{
  const w=deconstructionCamp(),p=w.pawns[0]!,t=w.tiles[p.z*w.width+p.x]!;
  t.terrain='soft-sand';
  const first=Array.from({length:200},(_,i)=>i+1).find(seed=>{
    const rng={rng:seed,items:[],cleaned:0};filthRandom(rng);return filthRandom(rng)<.1;
  })!;
  const state=ensureFilth(w);state.rng=first;
  recordFilthMovement297(w,p);
  expect(p.filthFeet).toEqual({lastTerrain:'sand',carried:[{kind:'sand',thickness:1}]});
  expect(validFilthFeet(p.filthFeet,398)).toBe(false);
  expect(addFilth(w,p,'sand',2,true)).toBe(false);
  t.floor='wood-planks';
  expect(addFilth(w,p,'sand',2)).toBe(true);
  const trace=state.items.find(f=>f.kind==='sand')!;
  w.tick=Math.ceil(trace.nextCheckCore/10);advanceFilth(w,1);
  expect(trace.thickness).toBe(2);
});
