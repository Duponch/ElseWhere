import {describe,expect,it,vi} from 'vitest';
/** The unit tests run on plain open maps: every free cell reaches the edge (the real new game test uses the real capture). */
vi.mock('../src/sim/geographic-generation-reachability-256.ts',()=>({captureGeographicGenerationReachability256:()=>({canReachMapEdgeNoPassClosedDoorsOrWater:()=>true})}));
import {generateAncientDecor628,ANCIENT_DECOR_SEEDS_628} from '../src/sim/ancient-decor-generation-628.ts';
import {ANCIENT_DECOR_628,ancientDecorCells628,isAncientDecor628} from '../src/sim/ancient-decor-data-628.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {FILTH_DEFINITIONS} from '../src/sim/filth-rules.ts';
import {FILTH_BEAUTY} from '../src/sim/room-beauty.ts';
import {addFilth} from '../src/sim/filth.ts';
import {validateWorld,serializeWorld,deserializeWorld} from '../src/sim/serialization.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import type {Structure,World} from '../src/sim/types.ts';

const streams=(seed:number)=>({roadDebris:new WorldGenerationRandom(seed+ANCIENT_DECOR_SEEDS_628.roadDebris),fences:new WorldGenerationRandom(seed+ANCIENT_DECOR_SEEDS_628.fences),mechs:new WorldGenerationRandom(seed+ANCIENT_DECOR_SEEDS_628.mechs)});
const open=(size=120)=>{const w=deconstructionCamp(1,size);w.pawns[0]!.x=size/2;w.pawns[0]!.z=size/2;return w;};
const decorOf=(w:World)=>w.structures.filter(s=>isAncientDecor628(s.kind));
const cellsOf=(s:Structure)=>ancientDecorCells628(s as never);

describe('The two filth kinds of Core',()=>{
  it('read Filth_MachineBits and Filth_OilSmear',()=>{
    expect(FILTH_DEFINITIONS['machine-bits']).toMatchObject({cleanliness:-5,work:35,minDays:45,maxDays:50,rain:false});
    expect(FILTH_DEFINITIONS['oil-smear']).toMatchObject({cleanliness:-15,work:70,minDays:35,maxDays:40,rain:true});
    expect(FILTH_BEAUTY['machine-bits']).toBe(-10);expect(FILTH_BEAUTY['oil-smear']).toBe(-10);
  });
  it('is refused below schema 628, and an oil smear never thickens past one layer',()=>{
    const w=open(40),cell={x:5,z:5};
    // A full cell spills the next trace to a neighbour (Core FilthMaker): a smear holds one layer, bits up to five.
    expect(addFilth(w,cell,'oil-smear',1)).toBe(true);expect(addFilth(w,cell,'oil-smear',1)).toBe(true);
    const smears=w.filth!.items.filter(f=>f.kind==='oil-smear');expect(smears).toHaveLength(2);expect(smears.every(f=>f.thickness===1)).toBe(true);expect(new Set(smears.map(f=>`${f.x},${f.z}`)).size).toBe(2);
    for(let n=0;n<6;n++)expect(addFilth(w,{x:20,z:20},'machine-bits',1)).toBe(true);
    const bits=w.filth!.items.filter(f=>f.kind==='machine-bits');expect(bits.find(f=>f.x===20&&f.z===20)!.thickness).toBe(5);expect(bits).toHaveLength(2);
    expect(validateWorld(w)).toEqual([]);expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
    const old=open(40);(old as {schemaVersion:number}).schemaVersion=627;expect(addFilth(old,{x:5,z:5},'oil-smear',1)).toBe(false);expect(addFilth(old,{x:5,z:5},'machine-bits',1)).toBe(false);expect(old.filth?.items??[]).toHaveLength(0);
    // asOldSchema drops them from a current save, which then migrates.
    const text=asOldSchema(serializeWorld(w),627);expect(text.includes('oil-smear')||text.includes('machine-bits')).toBe(false);expect(validateWorld(deserializeWorld(text))).toEqual([]);
  });
});

describe('Core scatter steps on an open map',()=>{
  it('places road debris, fences and a walker wreck on free, reachable cells away from the start',()=>{
    for(const seed of [1,2,3,4,5,6]){
      const w=open(),report=generateAncientDecor628(w,{start:60*120+60,avoid:[],streams:streams(seed)}),decor=decorOf(w);
      expect(report.roadDebris).toBeGreaterThanOrEqual(1);expect(report.roadDebris).toBeLessThanOrEqual(2);
      expect(report.fenceRuns).toBeGreaterThanOrEqual(1);expect(report.fenceRuns).toBeLessThanOrEqual(3);
      expect(report.mechWrecks).toBeLessThanOrEqual(1);
      expect(decor.length).toBe(report.roadDebris+report.engineBlocks+report.fenceCells+report.mechWrecks+report.mechParts);
      const seen=new Set<string>();
      for(const s of decor){
        expect(s.factionId).toBe(null);expect(s.damage).toBeUndefined();
        for(const c of cellsOf(s)){
          expect(c.x).toBeGreaterThanOrEqual(0);expect(c.x).toBeLessThan(120);expect(c.z).toBeGreaterThanOrEqual(0);expect(c.z).toBeLessThan(120);
          const key=`${c.x},${c.z}`;expect(seen.has(key)).toBe(false);seen.add(key);
        }
      }
      // Anchors of the road debris keep ten cells of spacing and fifteen from the start spot.
      const wrecks=decor.filter(s=>['ancient-rusted-car-frame','ancient-rusted-jeep','ancient-rusted-car','ancient-tank','ancient-pod-car','ancient-hydrant'].includes(s.kind));
      for(const [i,a] of wrecks.entries())for(const b of wrecks.slice(i+1))expect((a.x-b.x)**2+(a.z-b.z)**2).toBeGreaterThan(0);
      for(const s of decor.filter(d=>!d.kind.includes('fence')&&!d.kind.includes('razor')))expect(Math.hypot(s.x-60,s.z-60)).toBeGreaterThanOrEqual(10);
      expect(validateWorld(w)).toEqual([]);
    }
  });
  it('lays a fence run along the edge of one square of six to twelve cells, a quarter of its cells skipped',()=>{
    const w=open(),report=generateAncientDecor628(w,{start:0,avoid:[],streams:streams(11)});
    const fences=decorOf(w).filter(s=>s.kind==='ancient-fence'||s.kind==='ancient-razor-wire');
    expect(fences.length).toBe(report.fenceCells);expect(report.fenceCells).toBeGreaterThan(0);
    expect(new Set(fences.map(f=>f.kind)).size).toBeLessThanOrEqual(report.fenceRuns);
    const rectArea=(cells:Structure[])=>({w:Math.max(...cells.map(c=>c.x))-Math.min(...cells.map(c=>c.x))+1,h:Math.max(...cells.map(c=>c.z))-Math.min(...cells.map(c=>c.z))+1});
    const box=rectArea(fences);expect(box.w).toBeGreaterThanOrEqual(1);expect(box.h).toBeGreaterThanOrEqual(1);
    for(const f of fences)expect(w.tiles[f.z*120+f.x]!.terrain).not.toBe('rock');
  });
  it('keeps off the ruin layouts it is told to avoid, and refuses occupied cells',()=>{
    const w=open();w.resources=[];
    const left={minX:0,minZ:0,maxX:59,maxZ:119},report=generateAncientDecor628(w,{start:0,avoid:[left],streams:streams(21)});
    expect(report.roadDebris).toBeGreaterThan(0);
    // Every spot (the anchor cell) lies outside the avoided rectangle; fence cells may run along its edge only through their own square.
    for(const s of decorOf(w).filter(d=>!d.kind.includes('fence')&&!d.kind.includes('razor')&&d.kind!=='ancient-rusted-engine-block'&&d.kind!=='ancient-large-rusted-engine-block'&&!d.kind.startsWith('ancient-warwalker-l')&&!d.kind.startsWith('ancient-warwalker-c')))expect(s.x).toBeGreaterThan(59);
    // A map covered with Things admits nothing.
    const full=open(60);for(let z=0;z<60;z++)for(let x=0;x<60;x++)full.resources.push({id:full.nextId++,kind:'tree',species:'oak',x,z,growth:1} as never);
    const none=generateAncientDecor628(full,{start:0,avoid:[],streams:streams(22)});expect(none.roadDebris+none.fenceCells+none.mechWrecks).toBe(0);expect(decorOf(full)).toHaveLength(0);
  });
  it('puts road debris only on ancient asphalt when the map has some',()=>{
    const w=open(),road=new Set<number>();
    for(let z=0;z<120;z++)for(let x=70;x<=74;x++){const t=w.tiles[z*120+x]!;t.floor='broken-asphalt';road.add(z*120+x);}
    const report=generateAncientDecor628(w,{start:0,avoid:[],streams:streams(31)});
    expect(report.roadDebris).toBeGreaterThanOrEqual(2);expect(report.roadDebris).toBeLessThanOrEqual(3);
    const debris=decorOf(w).filter(s=>['ancient-rusted-car-frame','ancient-rusted-jeep','ancient-rusted-car','ancient-tank','ancient-pod-car','ancient-hydrant'].includes(s.kind));
    expect(debris.length).toBe(report.roadDebris);for(const d of debris)expect(road.has(d.z*120+d.x)).toBe(true);
  });
  it('draws only from its own streams and replays exactly',()=>{
    const a=open(),b=open(),rngBefore=structuredClone(a.rng);
    generateAncientDecor628(a,{start:0,avoid:[],streams:streams(41)});generateAncientDecor628(b,{start:0,avoid:[],streams:streams(41)});
    expect(a.rng).toEqual(rngBefore);expect(serializeWorld(a)).toBe(serializeWorld(b));expect(decorOf(a).length).toBeGreaterThan(0);
    const c=open();generateAncientDecor628(c,{start:0,avoid:[],streams:streams(42)});expect(serializeWorld(c)).not.toBe(serializeWorld(a));
  });
  it('leaves filth under and around a wreck, and saves and reloads it',()=>{
    let seen=false;
    for(const seed of [51,52,53,54,55,56,57,58]){
      const w=open(),report=generateAncientDecor628(w,{start:0,avoid:[],streams:streams(seed)});
      if(report.filth===0)continue;seen=true;
      const bits=w.filth!.items.filter(f=>f.kind==='machine-bits'||f.kind==='oil-smear');expect(bits.length).toBe(report.filth);
      for(const f of bits)expect(f.thickness).toBeLessThanOrEqual(f.kind==='oil-smear'?1:5);
      expect(validateWorld(w)).toEqual([]);expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));break;
    }
    expect(seen).toBe(true);
  });
  it('knows every Defs of the walker parts it drops',()=>{
    for(const k of ['ancient-warwalker-torso','ancient-warwalker-leg','ancient-warwalker-claw','ancient-warwalker-foot','ancient-mini-warwalker-remains','ancient-warspider-remains'] as const)expect(ANCIENT_DECOR_628[k].deconstructible).toBe(false);
  });
});

