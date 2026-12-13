import {expect,it} from 'vitest';
import {emptyGeographicLandscape256} from '../src/sim/generation.ts';
import type {World} from '../src/sim/types.ts';
import {
  SHIP_CHUNK_DROP_SCHEMA,adoptShipChunkDrop,advanceShipChunkDrop,advanceShipChunkImpacts,captureShipChunkLanding,
  fireShipChunkDrop,findShipChunkCell,shipChunkCount,shipChunkDropMtbDays,validShipChunkDrop,
} from '../src/sim/ship-chunk-drop.ts';
import {malariaGeographicCamp454} from './scenarios/malaria-geography-v454.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {withHistoricalVersion} from './scenarios/old-schema.ts';

function fixture():World {
  const w=emptyGeographicLandscape256(59701,48,48);
  w.tiles=Array.from({length:48*48},()=>({terrain:'soil-natural'}));w.nextId=100;w.phaseCore297=0;
  w.site={revision:3,tileId:0,mapSeed:59701,biome:'temperate-forest',hilliness:'flat',river:'none',stones:['granite','slate'],coastAngle:null,mutatorCode:0};
  return w;
}
const atCore=(w:World,core:number)=>{w.tick=Math.floor(core/10);w.phaseCore297=core%10;};
/** A stream state whose next draw is below the MTB chance of 1/1200. */
function firingRng():number {
  for(let seed=1;;seed++){let v=seed;v^=v<<13;v^=v>>>17;v^=v<<5;if((v>>>0)/0x100000000<1/1200)return seed;}
}

it('reads the Core mean time curve and the weighted chunk count',()=>{
  expect([0,.5,1,2,2.75,4].map(shipChunkDropMtbDays)).toEqual([20,30,40,80,135,135]);
  expect(shipChunkCount(0,()=>0)).toBe(1);
  expect(shipChunkCount(0,()=>.999)).toBe(4);
  // Weights 1, .95, .7, .4 (total 3.05) at the start: 1.96/3.05 reaches the second.
  expect(shipChunkCount(0,()=>1.9/3.05)).toBe(2);
  // From 1.2 years the extra chunks keep a tenth of their weight (total 1.205).
  expect(shipChunkCount(2,()=>.5)).toBe(1);
  expect(shipChunkCount(2,()=>.99)).toBe(4);
});

it('lands only on a free fogless 2x2 ten cells from the edge, away from colonists',()=>{
  const w=fixture(),capture=()=>captureShipChunkLanding(w);
  expect(capture().admissible({x:24,z:24})).toBe(true);
  expect(capture().admissible({x:9,z:24})).toBe(false);
  expect(capture().admissible({x:37,z:24})).toBe(true);expect(capture().admissible({x:38,z:24})).toBe(false);
  w.structures=[{id:1,kind:'sleeping-spot',x:25,z:25,orientation:0,footprint:'standard'}];expect(capture().admissible({x:24,z:24})).toBe(false);w.structures=[];
  w.piles=[{id:2,item:'steel',kind:'steel',quantity:5,owner:{type:'ground',x:24,z:25}}];expect(capture().admissible({x:24,z:24})).toBe(false);w.piles=[];
  w.roofing={constructed:[],build:[],remove:[],cursor:0,natural:{thin:[],thick:[25*48+24]}};expect(capture().admissible({x:24,z:24})).toBe(false);delete w.roofing;
  w.shipChunkDrop={revision:1,rng:1,incoming:[{bornAtCore:0,impactCore:150,roofHit:false,cell:{x:25,z:25}}]};
  expect(capture().admissible({x:24,z:24})).toBe(false);expect(capture().admissible({x:27,z:24})).toBe(true);
  // Twenty uniform tries, two draws each, before any exhaustive search.
  delete w.shipChunkDrop;let draws=0;expect(findShipChunkCell(w,{x:24,z:24},999999,()=>{draws++;return .5;})).toEqual({x:24,z:24});expect(draws).toBe(2);
});

it('drops chunks that fall, punch the roof, explode and stay as a deconstructible ship chunk',()=>{
  const {w}=malariaGeographicCamp454('temperate-forest',1);
  adoptShipChunkDrop(w);expect(w.shipChunkDrop).toEqual({revision:1,rng:expect.any(Number),incoming:[]});
  expect(fireShipChunkDrop(w,w.shipChunkDrop!)).toBe(true);
  const incoming=w.shipChunkDrop!.incoming;expect(incoming.length).toBeGreaterThanOrEqual(1);expect(incoming.length).toBeLessThanOrEqual(4);
  const core=w.tick*10+(w.phaseCore297??0),first=incoming[0]!.cell;
  for(const p of incoming){
    expect(p.impactCore-p.bornAtCore).toBeGreaterThanOrEqual(120);expect(p.impactCore-p.bornAtCore).toBeLessThanOrEqual(200);expect(p.bornAtCore).toBe(core);
    expect(Math.abs(p.cell.x-first.x)).toBeLessThanOrEqual(5);expect(Math.abs(p.cell.z-first.z)).toBeLessThanOrEqual(5);
    for(const colonist of w.pawns)expect(Math.abs(colonist.x-p.cell.x)>14||Math.abs(colonist.z-p.cell.z)>14).toBe(true);
  }
  expect(w.miscIncidents?.recent341?.[0]).toBe('ship-chunk-drop');
  expect(w.events.at(-1)?.message).toContain('débris de vaisseau');
  const text=serializeWorld(w),copy=deserializeWorld(text);expect(serializeWorld(copy)).toBe(text);
  expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(text),SHIP_CHUNK_DROP_SCHEMA-1))).toThrow();
  const count=incoming.length,before=w.structures.filter(s=>s.kind==='ship-chunk').length;
  stepWorld(w,25);stepWorld(copy,25);
  expect(serializeWorld(copy)).toBe(serializeWorld(w));
  expect(w.shipChunkDrop!.incoming).toEqual([]);
  const chunks=w.structures.filter(s=>s.kind==='ship-chunk');expect(chunks.length).toBe(before+count);
  for(const chunk of chunks){expect(chunk.factionId).toBeNull();expect(chunk.damage).toBeUndefined();}
  expect(validateWorld(w)).toEqual([]);
  const chunk=chunks[0]!;
  expect(applyCommand(w,{type:'designate',kind:'deconstruct',x:chunk.x,z:chunk.z,targetId:chunk.id}).ok).toBe(true);
  expect(w.jobs.some(j=>j.deconstruction?.structureId===chunk.id)).toBe(true);
  expect(validateWorld(w)).toEqual([]);
});

it('explodes with a Core Bomb of radius 2 and 25 damage that spares its own chunk',()=>{
  const {w}=malariaGeographicCamp454('temperate-forest',1);adoptShipChunkDrop(w);
  const cell={x:40,z:40},core=w.tick*10+(w.phaseCore297??0);
  w.shipChunkDrop!.incoming.push({bornAtCore:core,impactCore:core+120,roofHit:false,cell});
  atCore(w,core+105);expect(advanceShipChunkImpacts(w).changed).toBe(true);expect(w.shipChunkDrop!.incoming[0]!.roofHit).toBe(true);
  atCore(w,core+120);const id=w.nextId,rng=w.rng;
  expect(advanceShipChunkImpacts(w)).toEqual({changed:true,unplaced:0});expect(w.rng).not.toBe(rng);
  expect(w.structures.find(s=>s.id===id)).toMatchObject({kind:'ship-chunk',x:40,z:40,factionId:null});
  expect(w.bombWaves?.find(b=>b.id===id+1)).toMatchObject({sourceId:id,center:cell,shipChunkDrop:true,damagedThingKeys:[`structure:${id}`]});
  for(const index of w.bombWaves!.find(b=>b.id===id+1)!.cells)expect(Math.hypot(index%w.width-40,Math.floor(index/w.width)-40)).toBeLessThanOrEqual(2);
});

it('keeps a strict state: old schemas refuse it, a future landing and a wrong roof flag are invalid',()=>{
  const w=fixture();w.shipChunkDrop={revision:1,rng:7,incoming:[{bornAtCore:0,impactCore:150,roofHit:false,cell:{x:20,z:20}}]};
  const raw={shipChunkDrop:w.shipChunkDrop};
  expect(validShipChunkDrop(raw,w.schemaVersion,w)).toBe(true);
  expect(validShipChunkDrop(raw,SHIP_CHUNK_DROP_SCHEMA-1,w)).toBe(false);
  w.shipChunkDrop.incoming[0]!.impactCore=210;expect(validShipChunkDrop(raw,w.schemaVersion,w)).toBe(false);
  w.shipChunkDrop.incoming[0]!.impactCore=150;w.shipChunkDrop.incoming[0]!.roofHit=true;expect(validShipChunkDrop(raw,w.schemaVersion,w)).toBe(false);
  w.shipChunkDrop.incoming[0]!.roofHit=false;w.shipChunkDrop.incoming[0]!.cell.x=47;expect(validShipChunkDrop(raw,w.schemaVersion,w)).toBe(false);
});

it('draws the storyteller interval every hundred ticks only, never at tick zero',()=>{
  const {w}=malariaGeographicCamp454('temperate-forest',1);adoptShipChunkDrop(w);
  const state=w.shipChunkDrop!,tick=w.tick;
  state.rng=firingRng();
  w.tick=Math.ceil(tick/100)*100+1;advanceShipChunkDrop(w);expect(state.incoming).toEqual([]);
  w.tick-=1;advanceShipChunkDrop(w);expect(state.incoming.length).toBeGreaterThanOrEqual(1);
  const zero=malariaGeographicCamp454('temperate-forest',1).w;adoptShipChunkDrop(zero);zero.shipChunkDrop!.rng=firingRng();zero.tick=0;
  advanceShipChunkDrop(zero);expect(zero.shipChunkDrop!.incoming).toEqual([]);expect(zero.shipChunkDrop!.rng).toBe(firingRng());
});
