import {expect,test} from 'vitest';
import * as THREE from 'three/webgpu';
import {createWorld} from '../src/sim/engine';
import type {Structure} from '../src/sim/types';
import {ConfirmedStructurePresentationSignature} from '../src/render/ConfirmedStructurePresentationSignature';
import {FurniturePresentation} from '../src/render/FurnitureLayer';
import {harness} from './resident-presentation-fixtures-v427';
import {laidOut,pot,RecordingBatches,structure} from './furniture-resident-fixtures';

/** A row of walls, a bed and a flower pot, published by the real encoder and
 * adopted by the real assembler: every World below is a resident publication. */
function fixture(){
  const w=createWorld(37933,32,32);w.tiles=w.tiles.map(()=>({terrain:'soil'}));w.structures=[];w.resources=[];w.piles=[];w.jobs=[];
  for(let i=0;i<12;i++)w.structures.push({...structure('wall',w.nextId++,4+i,4),material:'wood'} as Structure);
  w.structures.push(structure('bed',w.nextId++,6,8),pot(w.nextId++,9,8));
  return harness(w);
}
const bed=(h:ReturnType<typeof fixture>)=>h.world.structures.find(s=>s.kind==='bed')!;

test('a complete read that finds every structure unmoved and unchanged keeps the receipts of the last furniture build',()=>{
  const h=fixture(),signature=new ConfirmedStructurePresentationSignature();
  const a=h.send(),first=signature.readResident(a,'','');
  expect(first).toBeDefined();expect(signature.changedKinds()).toBeUndefined();signature.ackFurnitureBuild();
  expect(signature.changedKinds()).toEqual(new Set());
  // The same World applied again with a reset (after a load, or when the page is shown again).
  const visits=signature.residentMetrics379().visits;
  expect(signature.readResident(a,'','',true)).toBe(first);
  expect(signature.residentMetrics379().visits-visits).toBe(a.structures.length);
  expect(signature.changedKinds()).toEqual(new Set());
  // The next publication changes one bed: the receipt names it.
  bed(h).medical=true;const b=h.send(),second=signature.readResident(b,'','');
  expect(second).not.toBe(first);expect(signature.changedKinds()).toEqual(new Set(['bed']));signature.ackFurnitureBuild();
  // A checkpoint replaces every row with an equal one: nothing moved, nothing changed.
  const c=h.send(true);expect(signature.readResident(c,'','')).toBe(second);
  expect(signature.changedKinds()).toEqual(new Set());
  // A reset read between two changes keeps what was pending before it.
  delete bed(h).medical;const d=h.send();signature.readResident(d,'','');
  expect(signature.readResident(d,'','',true)).toBeDefined();
  expect(signature.changedKinds()).toEqual(new Set(['bed']));
});

test('a complete read that finds a change, a move or another membership still refuses the receipt',()=>{
  const start=()=>{const h=fixture(),signature=new ConfirmedStructurePresentationSignature();signature.readResident(h.send(),'','');signature.ackFurnitureBuild();return {h,signature};};
  // A value changed across a checkpoint.
  let {h,signature}=start();bed(h).medical=true;signature.readResident(h.send(true),'','');expect(signature.changedKinds()).toBeUndefined();
  // The same change read with a reset.
  ({h,signature}=start());bed(h).medical=true;signature.readResident(h.send(),'','',true);expect(signature.changedKinds()).toBeUndefined();
  // Two structures exchanged, every value equal.
  ({h,signature}=start());{const s=h.world.structures;[s[0],s[1]]=[s[1]!,s[0]!];}
  signature.readResident(h.send(true),'','');expect(signature.changedKinds()).toBeUndefined();
  // One structure removed, one added.
  ({h,signature}=start());h.world.structures.splice(2,1);signature.readResident(h.send(true),'','');expect(signature.changedKinds()).toBeUndefined();
  ({h,signature}=start());h.world.structures.push(structure('stool',h.world.nextId++,20,20));signature.readResident(h.send(true),'','');expect(signature.changedKinds()).toBeUndefined();
  // Door axes or packed furniture changed with the reset: refused as before.
  ({h,signature}=start());signature.readResident(h.send(),'axes','',true);expect(signature.changedKinds()).toBeUndefined();
  ({h,signature}=start());signature.readResident(h.send(),'','parcel',true);expect(signature.changedKinds()).toBeUndefined();
  // Until the build is acknowledged, a later unchanged read does not lift the refusal.
  ({h,signature}=start());bed(h).medical=true;const changed=h.send(true);signature.readResident(changed,'','');
  signature.readResident(changed,'','',true);expect(signature.changedKinds()).toBeUndefined();
});

test('the furniture change that follows a reset of the presentation rewrites its zones, not the whole batch',()=>{
  const h=fixture(),signature=new ConfirmedStructurePresentationSignature(),owner=new FurniturePresentation(),batches=new RecordingBatches(),group=new THREE.Group();
  const build=(world:ReturnType<typeof h.send>)=>{
    const before=batches.calls.length;
    owner.update(world,group,false,batches.asNative(),signature.flowerChanges(),true,signature.changedKinds());signature.ackFurnitureBuild();
    expect(batches.items).toEqual(laidOut(world,owner));
    return batches.calls.slice(before).map(call=>call.kind);
  };
  const a=h.send();let key=signature.readResident(a,'','');expect(build(a)).toEqual(['set']);
  // Reset of the presentation at the same World: same key, no build.
  expect(signature.readResident(a,'','',true)).toBe(key);
  bed(h).medical=true;const b=h.send(),next=signature.readResident(b,'','');expect(next).not.toBe(key);key=next;
  const kinds=build(b);expect(kinds.length).toBeGreaterThan(0);expect(kinds.every(kind=>kind==='patch')).toBe(true);
});
