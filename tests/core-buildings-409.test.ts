import {expect,it} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld} from '../src/sim/index.ts';
import {bedComfort,bedRestEffectiveness} from '../src/sim/furniture-stats.ts';
import {bedHealPerDay,bedImmunityFactor,bedSurgeryFactor} from '../src/sim/hospital-medical-stats.ts';
import {isRepairableStructure,structureFlammability,structureMaxHp} from '../src/sim/thing-damage-rules.ts';
import {actualPlantPhysicalMasks256} from '../src/sim/actual-plant-physical-masks-256.ts';
import {medicalCamp} from './scenarios/health.ts';
import type {Structure} from '../src/sim/types.ts';

it('preserves the fixed worn bed statistics and prohibits packing or repairing the ruin',()=>{
  const world=medicalCamp();
  const bed:Structure={id:world.nextId++,kind:'bed',x:10,z:10,orientation:0,footprint:'standard',material:'wood',ancientBed409:true};
  world.structures.push(bed);
  expect(structureMaxHp(bed)).toBe(140);
  expect(structureFlammability(bed)).toBe(.8);
  expect(isRepairableStructure(bed)).toBe(false);
  expect(bedComfort(bed,{dresser:true})).toBe(.55);
  expect(bedRestEffectiveness(bed)).toBe(.85);
  expect([bedHealPerDay(bed),bedImmunityFactor(bed),bedSurgeryFactor(bed)]).toEqual([1,.95,.65]);
  expect(applyCommand(world,{type:'designate',kind:'uninstall',x:bed.x,z:bed.z,targetId:bed.id}).ok).toBe(false);
  expect(deserializeWorld(serializeWorld(world)).structures).toContainEqual(bed);
});

it('places a standable packing spot instantly and removes it without paid work',()=>{
  const world=medicalCamp(),cell={x:10,z:10};
  expect(applyCommand(world,{type:'designate',kind:'caravan-packing-spot',...cell}).ok).toBe(true);
  const marker=world.structures.find(s=>s.kind==='caravan-packing-spot')!;
  expect(marker).toMatchObject(cell);
  expect(actualPlantPhysicalMasks256(world).coverOrEdifice[cell.x+cell.z*world.width]).toBe(1);
  expect(world.jobs).toEqual([]);
  expect(deserializeWorld(serializeWorld(world)).structures).toContainEqual(marker);
  expect(applyCommand(world,{type:'designate',kind:'deconstruct',...cell,targetId:marker.id}).ok).toBe(true);
  expect(world.structures).not.toContain(marker);
});

it('anchors an actual caravan preparation on its nearby packing spot',()=>{
  const world=medicalCamp(2),cell={x:22,z:20};
  expect(applyCommand(world,{type:'planet-adopt'}).ok).toBe(true);
  expect(applyCommand(world,{type:'designate',kind:'caravan-packing-spot',...cell}).ok).toBe(true);
  const planet=world.planet!;
  const destination=planet.revision===3?planet.homeTile:planet.civilianTile;
  const result=applyCommand(world,{type:'group-start',originMapId:world.worldMaps?.rootMapId??0,
    memberIds:world.pawns.map(p=>p.id),destination,sources:[]});
  expect(result).toMatchObject({ok:true});
  const group=world.worldGroups?.groups[0]?.state??world.group;
  expect(group).toMatchObject({phase:'gathering',rendezvous:cell});
});
