import {describe,expect,it} from 'vitest';
import {ANCIENT_RUINS_630,FUEL_NODE_WICK_CORE_630,FUEL_NODE_RADIUS_630,FUEL_NODE_HEAT_PER_CELL_630,FUEL_NODE_PUDDLE_CHANCE_630} from '../src/sim/ancient-decor-data-628.ts';
import {createAncientFuelNode630,validFuelNodeWick630} from '../src/sim/ancient-fuel-node-630.ts';
import {actualBombWick256,actualBombSourceRadius256} from '../src/sim/ancient-casket-explosive-state-256.ts';
import {bombWaveRadius,validBombWaveShape} from '../src/sim/bomb-state.ts';
import {STRUCTURE_DEFINITIONS} from '../src/sim/definitions.ts';
import {START_STRUCTURE_PHYSICS_256} from '../src/sim/player-start-physics-256.ts';
import {structureMaxHp,damageStructure} from '../src/sim/thing-damage.ts';
import {stepWorld,serializeWorld,deserializeWorld,validateWorld} from '../src/sim/index.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {groundPile} from '../src/sim/ground-placement.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import type {Structure,World} from '../src/sim/types.ts';

const facts=ANCIENT_RUINS_630['ancient-fuel-node'];
const nodeFixture=(x=20,z=20)=>{const w=deconstructionCamp(1,40);delete w.home;const s=createAncientFuelNode630(w.nextId++,x,z) as Structure;w.structures.push(s);Object.assign(w.pawns[0]!,{x:2,z:2});return {w,s};};
const flameAt=(w:World,x:number,z:number)=>{addMaterial(w,'wood',10,{type:'ground',x,z},'wood');return groundPile(w,{x,z})!;};

describe('Core definition of AncientFuelNode',()=>{
  it('reads size, hit points, cover, flammability, path cost, work and the explosive from the Def',()=>{
    expect([facts.def,facts.width,facts.depth,facts.hitPoints,facts.fill,facts.flammability,facts.pathCost,facts.impassable,facts.rotatable,facts.deconstructible,facts.claimable,facts.coreWork])
      .toEqual(['AncientFuelNode',1,1,50,.3,1.5,50,false,false,true,true,3000]);
    expect([FUEL_NODE_WICK_CORE_630,FUEL_NODE_RADIUS_630,FUEL_NODE_HEAT_PER_CELL_630,FUEL_NODE_PUDDLE_CHANCE_630]).toEqual([480,Math.fround(6.9),15,.25]);
    const k='ancient-fuel-node' as const,def=STRUCTURE_DEFINITIONS[k],phys=START_STRUCTURE_PHYSICS_256[k];
    expect([def.width,def.depth,def.blocksMovement,phys.defId,phys.passability,phys.edifice,structureMaxHp({kind:k})]).toEqual([1,1,false,'AncientFuelNode',1,true,50]);
  });
});

describe('Lighting and burning the wick',()=>{
  it('lights its 480-tick wick on the first external hit that leaves it standing, and keeps the first instigator',()=>{
    const {w,s}=nodeFixture();const core=w.tick*10;
    expect(damageStructure(w,s,10,'bullet',w.rng,{core,rawAmount:10,instigatorKey:`pawn:${w.pawns[0]!.id}`})).toBe(true);
    expect(s.damage).toBe(10);expect(s.fuelWick630).toEqual({startedAtCore:core,endCore:core+480,instigatorKey:`pawn:${w.pawns[0]!.id}`});
    expect(actualBombWick256(s)).toBe(s.fuelWick630);expect(actualBombSourceRadius256(s)).toBe(Math.fround(6.9));
    const wick=structuredClone(s.fuelWick630);expect(damageStructure(w,s,5,'bullet',w.rng,{core,rawAmount:5})).toBe(true);expect(s.fuelWick630).toEqual(wick);
    expect(validateWorld(w)).toEqual([]);
  });
  it('burns for forty-eight ticks then blasts Flame over radius 6.9 with the first lighter as instigator',()=>{
    const {w,s}=nodeFixture();const inside=flameAt(w,20+6,20),outside=flameAt(w,20+8,20),core=w.tick*10;
    expect(damageStructure(w,s,1,'bullet',w.rng,{core,rawAmount:1,instigatorKey:`pawn:${w.pawns[0]!.id}`})).toBe(true);
    let ticks=0;while(w.structures.includes(s)&&ticks<80){stepWorld(w);ticks++;}
    expect(ticks).toBe(48);expect(w.structures).not.toContain(s);
    const wave=w.bombWaves?.find(t=>t.sourceId===s.id);expect(wave).toBeDefined();expect(wave!.fuelNode630).toBe(true);
    expect(bombWaveRadius(wave!)).toBe(Math.fround(6.9));expect(wave!.instigatorKey).toBe(`pawn:${w.pawns[0]!.id}`);
    expect(validBombWaveShape(wave,630,w.tick*10)).toBe(true);expect(validBombWaveShape(wave,629,w.tick*10)).toBe(false);
    for(let n=0;n<10;n++)stepWorld(w);
    expect(inside.damage??0).toBeGreaterThanOrEqual(10);expect(outside.damage??0).toBe(0);
    expect(validateWorld(w)).toEqual([]);
  });
  it('blasts at once when a hit is worth its remaining hit points, destroyed by whatever means',()=>{
    for(const cause of ['bullet','bomb','fire'] as const){
      const {w,s}=nodeFixture();expect(damageStructure(w,s,50,cause)).toBe(true);
      expect(w.structures,cause).not.toContain(s);expect(w.bombWaves?.some(t=>t.sourceId===s.id&&t.fuelNode630),cause).toBe(true);
    }
    // 49 damage first, then one more point.
    const {w,s}=nodeFixture();damageStructure(w,s,49,'bullet');expect(s.fuelWick630).toBeDefined();expect(w.structures).toContain(s);
    damageStructure(w,s,1,'bullet');expect(w.structures).not.toContain(s);expect(w.bombWaves).toHaveLength(1);
  });
  it('splashes Filth_Fuel on about a quarter of the cells of the blast, the same ones for the same blast',()=>{
    const make=()=>{const t=nodeFixture();damageStructure(t.w,t.s,50,'bullet');return t;};
    const {w,s}=make();const wave=w.bombWaves!.find(t=>t.sourceId===s.id)!,cells=wave.cells.length;
    for(let n=0;n<14;n++)stepWorld(w);
    const puddles=w.filth!.items.filter(f=>f.kind==='fuel-puddle');
    expect(cells).toBeGreaterThan(120);expect(puddles.length).toBeGreaterThan(cells*.12);expect(puddles.length).toBeLessThan(cells*.38);
    expect(puddles.every(f=>f.thickness===1)).toBe(true);expect(new Set(puddles.map(f=>`${f.x},${f.z}`)).size).toBe(puddles.length);
    expect(validateWorld(w)).toEqual([]);
    const again=make();for(let n=0;n<14;n++)stepWorld(again.w);
    expect(again.w.filth!.items.filter(f=>f.kind==='fuel-puddle').map(f=>`${f.x},${f.z}`).sort()).toEqual(puddles.map(f=>`${f.x},${f.z}`).sort());
    const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);
    const migrated=deserializeWorld(asOldSchema(text,629));expect(migrated.filth?.items.some(f=>f.kind==='fuel-puddle')??false).toBe(false);
  });
  it('sends a colonist out of the blast radius while the wick burns, and the blast spares them there',()=>{
    const {w,s}=nodeFixture();Object.assign(w.pawns[0]!,{x:22,z:20,path:[],state:'idle'});
    expect(damageStructure(w,s,10,'bullet',w.rng,{core:w.tick*10,rawAmount:10})).toBe(true);
    const pawn=w.pawns[0]!,health=pawn.health?structuredClone(pawn.health):undefined;let refuge=false;
    for(let n=0;n<60&&w.structures.includes(s);n++){stepWorld(w);if(pawn.bombRefuge)refuge=true;}
    expect(refuge).toBe(true);expect(Math.hypot(pawn.x-s.x,pawn.z-s.z)).toBeGreaterThan(Math.fround(6.9));
    expect(w.structures).not.toContain(s);expect(pawn.health?.injuries?.length??0).toBe(health?.injuries?.length??0);
    expect(validateWorld(w)).toEqual([]);
  });
  it('reaches the main thread through the snapshot codec, and a forged duration is refused there',()=>{
    const {w,s}=nodeFixture(),enc=new SnapshotEncoder(),dec=new SnapshotDecoder();
    expect(dec.adopt(structuredClone(enc.encode(w,0,0))).status).toBe('applied');
    expect(damageStructure(w,s,10,'bullet',w.rng,{core:w.tick*10,rawAmount:10})).toBe(true);
    const next=dec.adopt(structuredClone(enc.encode(w,0,0)));expect(next.status,JSON.stringify(next)).toBe('applied');
    if(next.status!=='applied')throw Error('Fuel node wick delta refused');
    expect(next.world.structures.find(t=>t.id===s.id)?.fuelWick630).toEqual(s.fuelWick630);
    const prior=JSON.stringify(next.world),checkpoint=structuredClone(enc.encode(w,0,0,true));if(checkpoint.kind!=='checkpoint')throw Error('Expected actual checkpoint');
    checkpoint.world.structures.find(t=>t.id===s.id)!.fuelWick630!.endCore+=7;
    expect(dec.adopt(checkpoint).status).toBe('resync');expect(JSON.stringify(next.world)).toBe(prior);
  });
  it('sets off a neighbour inside the flames, which burns its own wick then blasts in turn',()=>{
    const {w,s}=nodeFixture(20,20);const neighbour=createAncientFuelNode630(w.nextId++,24,20) as Structure,far=createAncientFuelNode630(w.nextId++,30,20) as Structure;w.structures.push(neighbour,far);
    expect(damageStructure(w,s,50,'bullet')).toBe(true);
    for(let n=0;n<8&&!neighbour.fuelWick630&&w.structures.includes(neighbour);n++)stepWorld(w);
    expect(neighbour.fuelWick630||!w.structures.includes(neighbour)).toBeTruthy();expect(far.fuelWick630).toBeUndefined();
    const blasts=new Set<number>([s.id]);
    for(let n=0;n<70&&w.structures.includes(neighbour);n++){stepWorld(w);for(const t of w.bombWaves??[])if(t.fuelNode630)blasts.add(t.sourceId);}
    for(const t of w.bombWaves??[])if(t.fuelNode630)blasts.add(t.sourceId);
    expect(w.structures).not.toContain(neighbour);expect([...blasts].sort()).toEqual([s.id,neighbour.id].sort());
    expect(validateWorld(w)).toEqual([]);
  });
});

describe('Strict save',()=>{
  it('round-trips a burning wick and detonates at the same tick after loading',()=>{
    const {w,s}=nodeFixture();damageStructure(w,s,10,'bullet',w.rng,{core:w.tick*10,rawAmount:10});
    for(let n=0;n<10;n++)stepWorld(w);
    const text=serializeWorld(w);expect(validateWorld(JSON.parse(text))).toEqual([]);expect(serializeWorld(deserializeWorld(text))).toBe(text);
    const loaded=deserializeWorld(text);let a=0,b=0;
    while(w.structures.includes(s)&&a<80){stepWorld(w);a++;}
    const copy=loaded.structures.find(t=>t.id===s.id)!;while(loaded.structures.includes(copy)&&b<80){stepWorld(loaded);b++;}
    expect([a,b]).toEqual([38,38]);expect(serializeWorld(loaded)).toBe(serializeWorld(w));
  });
  const edit=(change:(s:Record<string,unknown>,o:Record<string,unknown>)=>void,version?:number)=>{
    const {w,s}=nodeFixture();damageStructure(w,s,10,'bullet',w.rng,{core:w.tick*10,rawAmount:10});
    const o=JSON.parse(serializeWorld(w)) as Record<string,unknown>;const t=(o.structures as Record<string,unknown>[]).find(x=>x.kind==='ancient-fuel-node')!;change(t,o);if(version!==undefined)o.schemaVersion=version;return validateWorld(o);
  };
  it('refuses a forged wick',()=>{
    const forged:[string,(s:Record<string,unknown>,o:Record<string,unknown>)=>void][]=[
      ['a wick that is not 480 long',s=>{(s.fuelWick630 as {endCore:number}).endCore+=10;}],
      ['a wick from the future',s=>{const k=s.fuelWick630 as {startedAtCore:number;endCore:number};k.startedAtCore+=100000;k.endCore+=100000;}],
      ['a wick already spent',s=>{const k=s.fuelWick630 as {startedAtCore:number;endCore:number};k.startedAtCore-=100000;k.endCore-=100000;}],
      ['an extra key',s=>{(s.fuelWick630 as Record<string,unknown>).note=1;}],
      ['a bad instigator',s=>{(s.fuelWick630 as Record<string,unknown>).instigatorKey='pawn:-1';}],
      ['a wick on an undamaged node',s=>{delete s.damage;}],
      ['a wick on a bare structure',(_s,o)=>{(o.structures as Record<string,unknown>[]).push({id:9999,kind:'wall',x:1,z:1,orientation:0,footprint:'standard',fuelWick630:{startedAtCore:0,endCore:480}});}],
    ];
    for(const [name,change] of forged)expect(edit(change).length,name).toBeGreaterThan(0);
    expect(edit(()=>{})).toEqual([]);
    expect(validFuelNodeWick630({startedAtCore:0,endCore:480},629,1000,{damage:1})).toBe(false);
  });
  it('refuses a node in a save older than 630 and asOldSchema removes it with its wave',()=>{
    const {w,s}=nodeFixture();damageStructure(w,s,10,'bullet');const lit=serializeWorld(w);
    const old=JSON.parse(lit) as Record<string,unknown>;old.schemaVersion=629;expect(()=>deserializeWorld(JSON.stringify(old))).toThrow(/Invalid version629 save/);
    const blast=nodeFixture();damageStructure(blast.w,blast.s,50,'bullet');const exploded=serializeWorld(blast.w);
    for(const raw of [lit,exploded]){const migrated=deserializeWorld(asOldSchema(raw,629));expect(migrated.structures.some(t=>t.kind==='ancient-fuel-node')).toBe(false);expect(migrated.bombWaves?.some(t=>t.fuelNode630)??false).toBe(false);expect(validateWorld(migrated)).toEqual([]);}
  });
});
