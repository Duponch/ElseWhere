import {expect,test} from 'vitest';
import {footprintCells} from '../src/sim/definitions.ts';
import {FireContent,type FireTarget} from '../src/sim/fire-content.ts';
import {addFilth} from '../src/sim/filth.ts';
import {captureWorldProjectileTargets,projectileThingsAt} from '../src/sim/projectile-world.ts';
import type {Cell,World} from '../src/sim/types.ts';
import {withJournalTerrainReadScope} from '../src/sim/terrain-read-scope.ts';
import {withPileIndexScope} from '../src/sim/pile-index.ts';
import {domesticColony} from './scenarios/domestic-colony.ts';
import {energyLoad} from './scenarios/energy-load.ts';

// An explosion reads its cells one by one (docs/development/gel-simulation-20261209.md):
// the one-cell readers must give exactly what the whole-map captures give for that cell.
function cellsToCheck(w:World):Cell[] {
  const keys=new Set<number>(),add=(c:Cell)=>{if(Number.isInteger(c.x)&&Number.isInteger(c.z)&&c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height)keys.add(c.z*w.width+c.x);};
  for(const s of w.structures)for(const c of footprintCells(s))add(c);
  for(const j of w.jobs)for(const c of footprintCells(j))add(c);
  for(const r of w.resources)add(r);
  for(const p of w.piles)if(p.owner.type==='ground')add(p.owner);
  for(const p of w.packed)if(p.owner.type==='ground')add(p.owner);
  for(const p of w.pawns)add(p);
  for(const a of w.wildlife?.animals??[])add(a);
  for(const f of w.filth?.items??[])add(f);
  for(let i=0;i<w.width*w.height;i+=37)keys.add(i);
  const cells=[...keys].map(i=>({x:i%w.width,z:Math.floor(i/w.width)}));
  // A wave samples at most a few thousand cells; keep the check bounded and spread.
  const step=Math.max(1,Math.ceil(cells.length/2500));
  return cells.filter((_,i)=>i%step===0);
}
// Public readers scan; the Worker's owned simulation scope reads the resource and pile cell indexes.
const scopes:[string,<T>(run:()=>T)=>T][]=[['scan',run=>run()],['indexed',run=>withJournalTerrainReadScope({},()=>withPileIndexScope(run))]];
const sameTargets=(a:readonly FireTarget[],b:readonly FireTarget[])=>a.length===b.length&&a.every((t,i)=>t.kind===b[i]!.kind&&t.value===b[i]!.value);

// The small colony covers people, animals, buildings and firefoam; the natural map covers plants, rock and volume.
const worlds:[string,()=>World,number][]=[
  ['domestic colony',()=>{const w=domesticColony();const p=w.pawns[0]!;addFilth(w,{x:p.x,z:p.z},'firefoam',3);return w;},3],
  ['natural 250² map',()=>energyLoad(1),50],
];

for(const [name,make,least] of worlds)for(const [mode,scope] of scopes)test(`one-cell fire content equals the whole-map batch (${name}, ${mode})`,()=>scope(()=>{
  const w=make(),full=new FireContent(w);let occupied=0;
  for(const c of cellsToCheck(w)){
    const one=new FireContent(w,c);
    expect(sameTargets(one.allTargets(c),full.allTargets(c))).toBe(true);
    expect(sameTargets(one.targets(c),full.targets(c))).toBe(true);
    expect(one.solid(c)).toBe(full.solid(c));
    expect(one.floorFuel(c)).toBe(full.floorFuel(c));
    expect(one.fuel(c)).toBe(full.fuel(c));
    expect(one.chance(c)).toBe(full.chance(c));
    if(full.allTargets(c).length)occupied++;
  }
  expect(occupied).toBeGreaterThan(least);
  const c={x:3,z:4},one=new FireContent(w,c);
  expect(()=>one.allTargets({x:4,z:4})).toThrow(/another cell/);
  expect(()=>one.line(c,{x:9,z:4})).toThrow(/another cell/);
}),120_000);

for(const [name,make,least] of worlds)for(const [mode,scope] of scopes)test(`one-cell projectile things equal the whole-map capture (${name}, ${mode})`,()=>scope(()=>{
  const w=make(),scene=captureWorldProjectileTargets(w).scene(new Set(),1);let occupied=0;
  for(const c of cellsToCheck(w)){
    const expected=scene.at(c).map(t=>({key:t.key,fill:t.fill}));
    expect(projectileThingsAt(w,c)).toEqual(expected);
    if(expected.length)occupied++;
  }
  expect(occupied).toBeGreaterThan(least);
  expect(projectileThingsAt(w,{x:-1,z:0})).toEqual([]);
  expect(projectileThingsAt(w,{x:0,z:w.height})).toEqual([]);
}),120_000);
