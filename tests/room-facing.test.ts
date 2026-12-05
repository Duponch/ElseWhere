import {expect,test} from 'vitest';
import * as THREE from 'three/webgpu';
import {createWorld} from '../src/sim/index';
import {FurniturePresentation} from '../src/render/FurnitureLayer';
import {ConfirmedStructurePresentationSignature} from '../src/render/ConfirmedStructurePresentationSignature';
import {electricalParts} from '../src/render/electrical-parts';
import {artParts} from '../src/render/art-parts';
import {CLASSIC_FRONT,RoomFacing} from '../src/render/room-facing';
import type {Structure,World} from '../src/sim/types';
import {laidOut,RecordingBatches,structure} from './furniture-resident-fixtures';

function room():World {
  const world=createWorld(917,24,24);world.resources=[];world.packed=[];world.structures=[];
  // An open plain: only the walls and rock of each case matter.
  world.tiles=world.tiles.map(t=>t.terrain==='rock'?{terrain:'soil'}:t);
  return world;
}
let next=2000;
const add=(world:World,kind:Structure['kind'],x:number,z:number,extra:Partial<Structure>={})=>{const s={...structure(kind,next++,x,z),orientation:0,...extra} as Structure;world.structures.push(s);return s;};

test('a non-rotating front faces away from its wall, rock or map edge, else the viewer',()=>{
  const world=room();
  const free=add(world,'heater',10,10),north=add(world,'heater',5,5),south=add(world,'heater',15,5),east=add(world,'heater',5,15),corner=add(world,'heater',15,15),edge=add(world,'heater',0,12),rock=add(world,'heater',19,19);
  add(world,'wall',5,4);add(world,'wall',15,6);add(world,'wall',6,15);add(world,'wall',15,14);add(world,'wall',16,15);
  world.tiles[19*world.width+20]={...world.tiles[19*world.width+20]!,terrain:'rock'};
  const facing=new RoomFacing(world);
  expect(facing.front(free)).toBe(0);
  expect(facing.front(north)).toBe(0);
  expect(facing.front(south)).toBe(2);
  expect(facing.front(east)).toBe(3);
  expect(facing.front(corner)).toBe(0);
  expect(facing.front(edge)).toBe(1);
  expect(facing.front(rock)).toBe(3);
  // Saved orientations stay those of RimWorld: always 0.
  expect(world.structures.filter(s=>s.kind==='heater').every(s=>s.orientation===0)).toBe(true);
});

test('a two-cell sculpture reads its whole side, and other kinds never turn',()=>{
  const world=room(),grand=add(world,'grand-sculpture',10,10),bench=add(world,'research-bench',3,3);
  add(world,'wall',10,12);add(world,'wall',11,12);add(world,'wall',2,3);
  const facing=new RoomFacing(world);
  expect(facing.front(grand)).toBe(2);
  expect(facing.turn(grand,CLASSIC_FRONT)).toBe(0);
  expect(facing.turn(bench,CLASSIC_FRONT)).toBe(0);
});

test('the heater grille and the bust nose are drawn on the room side',()=>{
  const world=room(),heater=add(world,'heater',5,5,{power:{on:true,parentId:null}}),bust=add(world,'small-sculpture',12,5);
  add(world,'wall',5,4);add(world,'wall',12,4);
  const grille=(parts:ReturnType<typeof electricalParts>)=>parts.filter(p=>p.targetId===heater.id&&(p.sx??1)<.05);
  // Historical view, no context: the grille looks north, into the wall.
  expect(grille(electricalParts(world)).every(p=>p.z<heater.z)).toBe(true);
  const facing=new RoomFacing(world),turned=grille(electricalParts(world,false,world.structures,false,facing));
  expect(turned).toHaveLength(7);
  expect(turned.every(p=>Math.abs(p.z-(heater.z+.28))<1e-9&&Math.abs(p.ry!-Math.PI)<1e-9)).toBe(true);
  const nose=(parts:ReturnType<typeof artParts>)=>parts.filter(p=>p.targetId===bust.id).find(p=>Math.abs(p.y-.88)<1e-9)!;
  expect(nose(artParts(world)).z).toBeLessThan(bust.z);
  expect(nose(artParts(world,facing)).z).toBeGreaterThan(bust.z);
});

test('a wall built next to a heater turns it in the incremental furniture update, exactly as a full layout',()=>{
  const world=room(),heater=add(world,'heater',8,8);
  const owner=new FurniturePresentation(),signature=new ConfirmedStructurePresentationSignature(),batches=new RecordingBatches(),group=new THREE.Group();
  const apply=()=>{
    signature.read(world.structures,'','',false);
    owner.update(world,group,false,batches.asNative(),signature.flowerChanges(),true,signature.changedKinds());signature.ackFurnitureBuild();
    expect(batches.items).toEqual(laidOut(world,owner,false));
  };
  apply();
  const before=batches.items.filter(p=>p.targetId===heater.id).map(p=>p.z);
  add(world,'wall',8,9);apply();
  const after=batches.items.filter(p=>p.targetId===heater.id).map(p=>p.z);
  expect(after).not.toEqual(before);
});
