import {expect,test} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {SCHEMA_VERSION,type Pawn,type World} from '../src/sim/types.ts';
import {addBattleEntry653,BATTLE_ENTRY_LIMIT_653,BATTLE_EXIT_CORE_653,BATTLE_KEEP_CORE_653,BATTLE_LIMIT_653,readBattleLog653,validBattleLog653,type BattleEntry653} from '../src/sim/battle-log-653.ts';
import {injurePawn} from '../src/sim/health.ts';
import {attachPawnFire} from '../src/sim/fire.ts';
import {damageFromRoofCollapse} from '../src/sim/roof-damage.ts';
import {commitSpikeTrapImpact,planSpikeTrapImpact} from '../src/sim/spike-trap-impact.ts';
import {combatTargetKey} from '../src/sim/combat-target.ts';
import {startIedWick357} from '../src/sim/ied-traps-357.ts';
import {initialSpikeTrapState} from '../src/sim/spike-trap-state.ts';
import {legacyHumanAge} from '../src/sim/human-age.ts';
import {createWorld} from '../src/sim/engine.ts';
import {meleeCamp} from './scenarios/melee.ts';
import {firingCamp} from './scenarios/shooting.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {setDeclaredSubsystemTick297} from './scenarios/initial-core-clock-v492.ts';

const all=(w:World):BattleEntry653[]=>(readBattleLog653(w)?.battles??[]).flatMap(b=>b.e).sort((a,b)=>a.i-b.i);
const key=(p:Pawn)=>`pawn:${p.id}`;

test('a fist fight is told blow by blow, to the fall or the death, and goes on the same after a reload',()=>{
  const w=meleeCamp(),p=w.pawns[0]!,enemy=w.pawns[3]!;
  expect(applyCommand(w,{type:'melee',pawnIds:[p.id],targetId:enemy.id}).ok).toBe(true);
  for(let i=0;i<60;i++)stepWorld(w);
  const text=serializeWorld(w),copy=deserializeWorld(text);
  expect(serializeWorld(copy)).toBe(text);
  expect(all(w).length).toBeGreaterThan(3);
  for(let i=0;i<1500&&![p,enemy].some(q=>q.state==='downed'||q.state==='dead');i++){stepWorld(w);stepWorld(copy);}
  expect(serializeWorld(copy)).toBe(serializeWorld(w));expect(validateWorld(w)).toEqual([]);
  const log=readBattleLog653(w)!,entries=all(w),blows=entries.filter(e=>e.k==='melee');
  expect(log.battles).toHaveLength(1);
  // Both strike; a hit names the parts, a miss or a dodge names none.
  expect(new Set(blows.map(e=>e.a))).toEqual(new Set([key(p),key(enemy)]));
  for(const blow of blows)if(blow.y==='miss'||blow.y==='dodge')expect(blow.d).toBeUndefined();else expect(blow.d!.length).toBeGreaterThan(0);
  expect(blows.some(e=>e.y==='miss'||e.y==='dodge')).toBe(true);expect(blows.some(e=>!e.y)).toBe(true);
  const fallen=[p,enemy].find(q=>q.state==='downed'||q.state==='dead')!,end=entries.find(e=>e.k==='state'&&e.b===key(fallen))!;
  expect(end).toMatchObject({x:fallen.state==='dead'?'died':'downed',a:key(fallen===p?enemy:p)});
  const actor=log.actors.find(a=>a.k===key(p))!;
  expect(actor).toMatchObject({n:p.name,m:p.skills.melee!.level});
});

test('a shot is told when the weapon fires and again when the bullet lands',()=>{
  const w=firingCamp(),[shooter,target]=w.pawns as [Pawn,Pawn];
  shooter.skills.shooting!.level=14;
  expect(applyCommand(w,{type:'shoot',pawnIds:[shooter.id],targetId:target.id}).ok).toBe(true);
  for(let i=0;i<400&&target.state!=='downed'&&target.state!=='dead';i++)stepWorld(w);
  const entries=all(w),fired=entries.filter(e=>e.k==='fire'),landed=entries.filter(e=>e.k==='hit');
  expect(fired.length).toBeGreaterThan(1);
  for(const e of fired)expect(e).toMatchObject({a:key(shooter),b:key(target),w:'revolver'});
  expect(landed.length).toBeGreaterThan(0);expect(landed.length).toBeLessThanOrEqual(fired.length);
  const hits=landed.filter(e=>e.b===key(target));
  expect(hits.length).toBeGreaterThan(0);
  for(const e of hits)expect(e.d!.length).toBeGreaterThan(0);
  for(const e of landed)if(e.b!==key(target))expect(e.o).toBe(key(target));
  // The bullet lands after the shot that sent it.
  expect(landed[0]!.t).toBeGreaterThan(fired[0]!.t);expect(validateWorld(w)).toEqual([]);
});

function field(){
  const w=medicalCamp(2);w.structures=[];w.jobs=[];w.resources=[];w.piles=[];w.packed=[];delete w.home;w.tiles=w.tiles.map(()=>({terrain:'soil'}));
  for(const [i,p] of w.pawns.entries()){p.age=legacyHumanAge();delete p.health;Object.assign(p,{x:4+i,z:4,hunger:100,rest:100,state:'idle',path:[],motion:null,moveCooldown:0});}
  return w;
}
test('fire, falling roofs, traps and explosions tell what they did, a death without a fight tells its cause',()=>{
  const burnt=field();expect(attachPawnFire(burnt,burnt.pawns[0]!.id,1)).toBe(true);
  for(let i=0;i<60&&!all(burnt).length;i++)stepWorld(burnt);
  expect(all(burnt)[0]).toMatchObject({k:'harm',x:'fire',b:key(burnt.pawns[0]!)});expect(all(burnt)[0]!.d!.length).toBeGreaterThan(0);
  const roof=field(),under=roof.pawns[0]!;roof.rng=5;
  damageFromRoofCollapse(roof,new Set([under.z*roof.width+under.x]));
  expect(all(roof)[0]).toMatchObject({k:'harm',x:'ceiling',b:key(under)});
  const spiked=field(),walker=spiked.pawns[0]!,plan=planSpikeTrapImpact(spiked,combatTargetKey(walker),'steel',spiked.tick*10)!;
  expect(readBattleLog653(spiked)).toBeUndefined();
  expect(commitSpikeTrapImpact(spiked,plan)).toBe(true);
  expect(all(spiked)[0]).toMatchObject({k:'harm',x:'spike-trap',b:key(walker)});
  const blast=field(),near=blast.pawns[0]!,ied={id:blast.nextId++,kind:'ied-high-explosive' as const,x:near.x,z:near.z+1,orientation:0 as const,footprint:'standard' as const,material:'steel' as const,spikeTrap:initialSpikeTrapState(blast,{x:near.x,z:near.z+1})};
  blast.structures.push(ied);expect(startIedWick357(ied,blast.tick*10)).toBe(true);
  for(let i=0;i<60&&!all(blast).length;i++)stepWorld(blast);
  expect(all(blast)[0]).toMatchObject({k:'blast',x:'bomb'});
  const killed=field();injurePawn(killed,killed.pawns[1]!,'brain','crush',99000);
  expect(all(killed).at(-1)).toMatchObject({k:'state',x:'died',b:key(killed.pawns[1]!)});
  for(const w of [burnt,roof,spiked,killed])expect(validateWorld(w)).toEqual([]);
});

const shot=(a:number,b:number)=>({k:'fire' as const,a:`pawn:${a}`,b:`pawn:${b}`,w:'revolver'});
test('BattleLog.Add: fights apart stay apart, meeting ones merge, a quiet spell of 5 000 ticks ends one',()=>{
  const w=createWorld(6531,16,16),at=(core:number)=>setDeclaredSubsystemTick297(w,core/10);
  at(1000);addBattleEntry653(w,shot(1,2));addBattleEntry653(w,shot(1,2));
  at(1500);addBattleEntry653(w,shot(3,4));
  const log=()=>readBattleLog653(w)!;
  expect(log().battles.map(b=>[b.i,b.t,b.e.length])).toEqual([[2,1500,1],[1,1000,2]]);
  // Two joins four: the longer fight takes in the other and keeps the older date.
  at(2000);addBattleEntry653(w,shot(2,4));
  expect(log().battles.map(b=>[b.i,b.t,b.e.map(e=>e.i)])).toEqual([[1,1000,[1,2,3,4]]]);
  at(2000+BATTLE_EXIT_CORE_653);addBattleEntry653(w,shot(1,2));expect(log().battles).toHaveLength(1);
  // Three was last heard of long before: a fight of its own.
  addBattleEntry653(w,shot(3,5));expect(log().battles.map(b=>b.i)).toEqual([3,1]);
  // Nobody concerned: nothing.
  expect(addBattleEntry653(w,{k:'hit',b:'b:wall',a:'b:mini-turret',w:'mini-turret-gun'})).toBeUndefined();
  expect(validBattleLog653(w as never,SCHEMA_VERSION)).toBe(true);
});

test('past twenty battles, those older than 420 000 ticks go; the whole log stays bounded',()=>{
  expect([BATTLE_LIMIT_653,BATTLE_KEEP_CORE_653]).toEqual([20,420_000]);
  const w=createWorld(6532,16,16),at=(core:number)=>setDeclaredSubsystemTick297(w,core/10);
  for(let i=0;i<30;i++){at(10_000*(i+1));addBattleEntry653(w,shot(100+i*2,101+i*2));}
  expect(readBattleLog653(w)!.battles).toHaveLength(30);
  at(600_000);addBattleEntry653(w,shot(1,2));
  // Core tests the oldest one only while more than twenty remain.
  const log=readBattleLog653(w)!;
  expect(log.battles.length).toBe(20);expect(log.actors.some(a=>a.k==='pawn:100')).toBe(false);
  for(let i=0;i<BATTLE_ENTRY_LIMIT_653+50;i++)addBattleEntry653(w,shot(1,2));
  expect(readBattleLog653(w)!.battles.reduce((n,b)=>n+b.e.length,0)).toBeLessThanOrEqual(BATTLE_ENTRY_LIMIT_653);
  expect(validBattleLog653(w as never,SCHEMA_VERSION)).toBe(true);
});

test('the save guard refuses a damaged log, and any log below schema 653',()=>{
  const w=meleeCamp();expect(applyCommand(w,{type:'melee',pawnIds:[w.pawns[0]!.id],targetId:w.pawns[3]!.id}).ok).toBe(true);
  for(let i=0;i<60;i++)stepWorld(w);
  const text=serializeWorld(w);expect(readBattleLog653(w)).toBeDefined();
  const broken=(change:(log:any)=>void)=>{const data=JSON.parse(text);change(data.battleLog653);return ()=>deserializeWorld(JSON.stringify(data));};
  expect(broken(()=>{})).not.toThrow();
  for(const change of [(l:any)=>{l.extra=1;},(l:any)=>{l.next=1;},(l:any)=>{l.battles[0].e[0].k='rumour';},(l:any)=>{l.actors=[];},(l:any)=>{l.battles[0].e[0].a='pawn:999';},(l:any)=>{l.battles[0].e.reverse();},(l:any)=>{l.battles[0].e[0].d=['<b>'];}])
    expect(broken(change)).toThrow();
  const old=JSON.parse(asOldSchema(text,652));expect(old.battleLog653).toBeUndefined();
  old.battleLog653=JSON.parse(text).battleLog653;
  expect(()=>deserializeWorld(JSON.stringify(old))).toThrow('Invalid or future combat log.');
  delete old.battleLog653;
  // An older game opens with an empty log and fills it from then on.
  const opened=deserializeWorld(JSON.stringify(old));expect(readBattleLog653(opened)).toBeUndefined();
  for(let i=0;i<60;i++)stepWorld(opened);expect(all(opened).length).toBeGreaterThan(0);
});
