import { expect, test } from 'vitest';
import { createWorld } from '../src/sim/engine';
import { mapCellDetails } from '../src/ui/map-cell-details';
import { mapHoverLines } from '../src/ui/map-hover-readout';

test('Alt inspection reports the actual stack and terrain without selecting a cell', () => {
  const world = createWorld(135, 16, 16), cell = { x: 3, z: 4 };
  world.tiles = world.tiles.map(() => ({ terrain: 'grass' }));
  world.resources = []; world.structures = []; world.piles = [];
  world.packed = []; world.jobs = []; world.growingZones = []; world.stockpiles = [];
  world.piles.push({ id: world.nextId++, kind: 'food', item: 'simple-meal', quantity: 4, owner: { type: 'ground', ...cell } });
  const details = mapCellDetails(world, cell, 0.37)!;
  expect(details.heading).toBe('Repas simple ×4');
  expect(details.rows).toContainEqual({ label: 'Terrain', value: 'Terre ordinaire' });
  expect(details.rows).toContainEqual({ label: 'Luminosité', value: '37 %' });
});

test('Alt keeps roof, glow and stockpile metadata out of the object labels', () => {
  const world = createWorld(135, 16, 16), cell = { x: 3, z: 4 }, index=cell.z*world.width+cell.x;
  world.tiles = world.tiles.map(() => ({ terrain: 'grass' }));
  world.resources=[];world.structures=[];world.piles=[];world.pawns=[];
  world.packed=[];world.jobs=[];world.growingZones=[];
  world.stockpiles=[{id:world.nextId++,...cell,capacity:75,priority:2,filters:{wood:false,food:true}}];
  world.roofing={constructed:[index],build:[],remove:[],cursor:0};
  const empty=mapCellDetails(world,cell,0.37)!;
  expect(empty.heading).toBe('Terre ordinaire');expect(empty.things).toEqual([]);
  world.piles.push({id:world.nextId++,kind:'food',item:'simple-meal',quantity:4,owner:{type:'ground',...cell}});
  const before=structuredClone(world),details=mapCellDetails(world,cell,0.37)!;
  expect(details.heading).toBe('Repas simple ×4');expect(details.things).toEqual([]);
  expect(details.rows).toContainEqual({label:'Toit',value:'Construit'});
  expect(mapHoverLines(world,cell,0.37)).toEqual([
    'Toit construit','Repas simple ×4','Zone de stockage','Terre ordinaire (vitesse de marche 87 % fert. 100 %)','Éclairé (37 %)',
  ]);
  expect(world).toEqual(before);
});
