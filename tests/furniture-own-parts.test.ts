import {expect,test,vi} from 'vitest';
import * as THREE from 'three/webgpu';
import {createWorld} from '../src/sim/index';
import {sowPottedFlower441} from '../src/sim/flower-pot';
import {FurniturePresentation} from '../src/render/FurnitureLayer';
import {ConfirmedStructurePresentationSignature} from '../src/render/ConfirmedStructurePresentationSignature';
import {FURNITURE_ZONE_SIZE,furnitureStructureValues,plantOnlyFurnitureChange} from '../src/render/furniture-zones';
import {habitatParts} from '../src/render/habitat-parts';
import type {Structure,World} from '../src/sim/types';
import {growth,laidOut,pot,RecordingBatches,structure} from './furniture-resident-fixtures';

// The pot producer still runs unchanged; the wrapper only records which
// structures each production was given.
vi.mock('../src/render/habitat-parts',async importOriginal=>{
  const actual=await importOriginal<typeof import('../src/render/habitat-parts')>();
  return {...actual,habitatParts:vi.fn(actual.habitatParts)};
});

const Z=FURNITURE_ZONE_SIZE,POT_A=2001,POT_B=2002,POT_C=2003,POT_D=2004;
/** Three by three zones. Pot A stands among the producers that read their
 * neighbours (door, fence, conduit, powered lamp); pot B holds a rose; pot C
 * never changes; pot D stands on a zone border. */
function garden():World {
  const world=createWorld(912,Z*3,Z*3);world.resources=[];world.packed=[];world.structures=[];
  let id=1000;const add=(kind:Structure['kind'],x:number,z:number,extra:Partial<Structure>={})=>{const s={...structure(kind,id++,x,z),...extra} as Structure;world.structures.push(s);return s;};
  for(let x=38;x<=44;x++)add('wall',x,38,{material:'wood'});
  add('door',41,40);add('wall',41,39,{material:'wood'});add('wall',41,41,{material:'wood'});
  add('fence',39,40);add('fence',39,41);add('power-conduit',40,41);add('power-conduit',40,42);
  const battery=add('battery',43,43);add('standing-lamp',40,39,{power:{on:true,parentId:battery.id}});
  add('bed',44,45);add('table',47,40);add('dresser',50,50);add('armchair',60,40);add('stool',33,40);add('table',20,40);add('stool',72,41);
  world.structures.push(pot(POT_A,40,40));
  world.structures.push({...pot(POT_B,70,40),flower:{allowSow:true,plant:{...sowPottedFlower441(0,'rose'),growth:.24}}});
  world.structures.push(pot(POT_C,42,40),pot(POT_D,Z-1,40));
  return world;
}

function pipeline(world:World){
  const owner=new FurniturePresentation(),signature=new ConfirmedStructurePresentationSignature(),batches=new RecordingBatches(),group=new THREE.Group();
  const productions=vi.mocked(habitatParts).mock.calls;
  /** One update: the writes it made, the slots they cover, and the structures
   * each production read. The batch is checked against the complete build. */
  const apply=()=>{
    signature.read(world.structures,'','',false);
    const before=batches.calls.length,from=productions.length;
    owner.update(world,group,false,batches.asNative(),signature.flowerChanges(),true,signature.changedKinds());signature.ackFurnitureBuild();
    const produced=productions.slice(from).map(call=>call[0].structures.map(s=>s.id));
    expect(batches.items).toEqual(laidOut(world,owner));
    const calls=batches.calls.slice(before),slots:number[]=[];
    for(const call of calls)if(call.kind==='patch')for(let i=0;i<call.count;i++)slots.push(call.start!+i);
    return {kinds:calls.map(c=>c.kind),slots,produced};
  };
  const targets=(slots:readonly number[])=>[...new Set(slots.map(i=>batches.items[i]!.targetId))].sort();
  return {owner,batches,apply,targets};
}
const at=(world:World,id:number)=>world.structures.findIndex(s=>s.id===id);

test('a plant reaching a new drawn stage rewrites the parts of its pot, produced from that pot alone',()=>{
  const world=garden(),h=pipeline(world);expect(h.apply().kinds).toEqual(['set']);
  // Two pots in two zones, one of them beside a door, a fence, a conduit and a lamp.
  growth(world,at(world,POT_A),.51);growth(world,at(world,POT_D),.76);
  let step=h.apply();
  expect(step.produced).toEqual([[POT_A,POT_D]]);
  expect(step.kinds.length).toBeGreaterThan(0);expect(step.kinds.every(kind=>kind==='patch')).toBe(true);
  expect(step.slots).toHaveLength(8);expect(h.targets(step.slots)).toEqual([POT_A,POT_D]);
  // Growth within the same drawn stage changes nothing and produces nothing.
  growth(world,at(world,POT_A),.55);step=h.apply();
  expect(step.kinds).toEqual([]);expect(step.produced).toEqual([]);
  // The rose: its four stems and its three flowers rise together.
  growth(world,at(world,POT_B),.51);step=h.apply();
  expect(step.produced).toEqual([[POT_B]]);expect(step.slots).toHaveLength(7);expect(h.targets(step.slots)).toEqual([POT_B]);
  // A daylily dies: same parts, another colour.
  growth(world,at(world,POT_D),.76,0);step=h.apply();
  expect(step.produced).toEqual([[POT_D]]);expect(step.slots).toHaveLength(4);expect(h.targets(step.slots)).toEqual([POT_D]);
  // The layout kept by the owner still serves an ordinary change of the same zones.
  world.structures.push(structure('stool',9000,45,41));step=h.apply();
  expect(step.kinds.every(kind=>kind==='patch')).toBe(true);expect(step.produced[0]!.length).toBeGreaterThan(1);
});

test('a pot that gains or loses parts has its zones rewritten as before',()=>{
  const world=garden(),h=pipeline(world);h.apply();
  const zoneRewrite=(step:ReturnType<typeof h.apply>,own:number[])=>{
    // The pot is produced alone first, refused, then with its zones.
    expect(step.produced).toHaveLength(2);expect(step.produced[0]).toEqual(own);expect(step.produced[1]!.length).toBeGreaterThan(own.length);
    expect(step.kinds.length).toBeGreaterThan(0);expect(step.kinds.every(kind=>kind==='patch')).toBe(true);
  };
  // The dead rose loses its three flowers.
  growth(world,at(world,POT_B),.24,0);zoneRewrite(h.apply(),[POT_B]);
  // A plant removed, then sown again.
  world.structures[at(world,POT_A)]!.flower={allowSow:true};zoneRewrite(h.apply(),[POT_A]);
  world.structures[at(world,POT_A)]!.flower={allowSow:true,plant:{...sowPottedFlower441(0),growth:.3}};zoneRewrite(h.apply(),[POT_A]);
  // One pot changes stage while another loses its plant: both go with their zones.
  growth(world,at(world,POT_A),.8);world.structures[at(world,POT_D)]!.flower={allowSow:true};zoneRewrite(h.apply(),[POT_A,POT_D]);
});

test('a plant changing with anything else keeps the zone rewrite',()=>{
  const world=garden(),h=pipeline(world);h.apply();
  const zonesOnly=(step:ReturnType<typeof h.apply>)=>{
    expect(step.produced).toHaveLength(1);expect(step.produced[0]!.length).toBeGreaterThan(1);
    expect(step.kinds.every(kind=>kind==='patch')).toBe(true);
  };
  // Another structure changes in the same update.
  growth(world,at(world,POT_A),.51);world.structures.find(s=>s.kind==='bed')!.medical=true;zonesOnly(h.apply());
  // A structure is added, another removed.
  growth(world,at(world,POT_A),.76);world.structures.push(structure('stool',9001,46,42));zonesOnly(h.apply());
  growth(world,at(world,POT_A),.24);world.structures.splice(world.structures.findIndex(s=>s.kind==='dresser'),1);zonesOnly(h.apply());
  // A packed parcel is dropped.
  growth(world,at(world,POT_A),.51);world.packed=[{building:structure('table',6000,0,0),owner:{type:'ground',x:44,z:41}} as World['packed'][number]];zonesOnly(h.apply());
  // The pot itself is repainted or moved with its plant.
  growth(world,at(world,POT_C),.51);world.structures[at(world,POT_C)]!.material='steel';zonesOnly(h.apply());
});

test('a refused write of the pot parts lays the whole batch out again',()=>{
  const world=garden(),h=pipeline(world);h.apply();
  growth(world,at(world,POT_A),.51);h.batches.rejectPatch=true;
  const step=h.apply();
  expect(step.kinds).toEqual(['set']);expect(step.produced[0]).toEqual([POT_A]);
});

test('only the plant of a flower pot counts as a plant-only change',()=>{
  const values=(s:Structure)=>furnitureStructureValues(s)!;
  const base=pot(1,5,5,.24),plant=base.flower!.plant!;
  const withPlant=(change:Partial<typeof plant>|undefined):Structure=>({...base,flower:change?{allowSow:true,plant:{...plant,...change}}:{allowSow:true}});
  for(const other of [withPlant({growth:.51}),withPlant({hitPoints:0}),withPlant({species:'rose'}),withPlant(undefined)]){
    expect(plantOnlyFurnitureChange(values(base),values(other))).toBe(true);
    expect(plantOnlyFurnitureChange(values(other),values(base))).toBe(true);
    // Each of these is a real difference of the values the producers read.
    expect(values(other)).not.toEqual(values(base));
  }
  expect(plantOnlyFurnitureChange(values(base),values({...base,material:'steel'}))).toBe(false);
  expect(plantOnlyFurnitureChange(values(base),values({...base,x:6}))).toBe(false);
  expect(plantOnlyFurnitureChange(values(base),values({...base,paint438:'Structure_Blue'}))).toBe(false);
  const bed=structure('bed',2,8,8);
  expect(plantOnlyFurnitureChange(values(bed),values({...bed,medical:true}))).toBe(false);
  expect(plantOnlyFurnitureChange(values(bed),values(bed))).toBe(false);
});
