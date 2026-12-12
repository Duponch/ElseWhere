import {expect,test} from 'vitest';
import {generateEscapeShip419} from '../src/sim/escape-ship-map-419.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {indexShipParts276,readShipAssembly276} from '../src/sim/ship-part-reader-276.ts';
import {shipCasketPlacementRefusal277} from '../src/sim/ship-casket-placement-277.ts';
import {shipCasketInteraction277,shipCasketBeamCell277} from '../src/sim/ship-casket-geometry-277.ts';
import {shipCasketIntent277} from '../src/sim/ship-casket-intent-277.ts';
import {isShipCasket277,type ShipCasket277} from '../src/sim/ship-casket-state-277.ts';
import {footprintContains} from '../src/sim/definitions.ts';
import {canStandAt} from '../src/sim/furniture-travel.ts';
import {blockedCells,reachableCells,routeToCell,canStopAt} from '../src/sim/pathfinding.ts';
import {reservedServiceCells} from '../src/sim/service-reservations.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {World} from '../src/sim/types.ts';
import {medicalCamp} from './scenarios/health.ts';

/** Declared fixture: an open 64² soil map with one colonist in a corner. */
function shipMap(schema?:number){
 const w=medicalCamp(1,64);
 if(schema!==undefined)(w as {schemaVersion:number}).schemaVersion=schema;
 w.structures=[];w.resources=[];w.jobs=[];w.tiles=w.tiles.map(()=>({terrain:'soil-natural'}));
 const site=w.site;w.site={revision:3} as World['site'];
 const pawn=w.pawns[0]!;pawn.x=1;pawn.z=1;
 const ship=generateEscapeShip419(w,[],new WorldGenerationRandom(225));
 if(site===undefined)delete w.site;else w.site=site;
 const caskets=w.structures.filter((s):s is ShipCasket277=>isShipCasket277(s));
 return {w,pawn,ship,caskets};
}
const occupied=(w:World,c:{x:number;z:number})=>w.structures.some(s=>footprintContains(s,c));

test('Core Ship_Pregen layout: every casket is placeable with its head on a beam and a free, reachable interaction cell',()=>{
 const {w,pawn,ship,caskets}=shipMap();
 const graph=indexShipParts276(w.structures,w.width,w.height);
 expect(graph.ok).toBe(true);if(!graph.ok)throw Error(graph.reason);
 const computer=w.structures.find(s=>s.kind==='ship-computer')!;
 expect(readShipAssembly276(graph.index,computer.id)).toMatchObject({ok:true,missing:[],counts:{beam:5,engine:4,reactor:1,computer:1,sensors:1,casket:18}});
 expect(w.structures.find(s=>s.id===ship.reactorId)?.kind).toBe('ship-reactor');
 expect(caskets).toHaveLength(18);
 // Rows two cells apart, turned West or East, except Core's four flank caskets.
 expect(caskets.filter(c=>c.orientation===3||c.orientation===1)).toHaveLength(16);
 const reach=reachableCells(w,pawn,blockedCells(w),reservedServiceCells(w,pawn.id));
 const interactions=new Set<number>();
 for(const c of caskets){
  const others=w.structures.filter(s=>s!==c),alone={...w,structures:others} as World;
  expect(shipCasketPlacementRefusal277(alone,{kind:'ship-cryptosleep-casket',x:c.x,z:c.z,orientation:c.orientation}),`casket ${c.id}`).toBeUndefined();
  const beam=shipCasketBeamCell277(c,c.orientation);
  expect(w.structures.some(s=>s.kind==='ship-beam'&&footprintContains(s,beam))).toBe(true);
  const cell=shipCasketInteraction277(c,c.orientation);
  expect(occupied(w,cell),`interaction of casket ${c.id}`).toBe(false);
  expect(canStandAt(w,cell)).toBe(true);
  expect(canStopAt(w,cell,reach)&&routeToCell(w,cell,reach)!==null).toBe(true);
  interactions.add(cell.z*w.width+cell.x);
  expect(shipCasketIntent277(w,{type:'order-enter-ship-casket',pawnId:pawn.id,casketId:c.id}).ok).toBe(true);
 }
 expect(interactions.size).toBe(18);
 expect(validateWorld(w)).toEqual([]);
});

test('a colonist really boards a generated casket through its interaction cell',()=>{
 const {w,pawn,caskets}=shipMap(),box=caskets.at(-1)!;
 const r=applyCommand(w,{type:'order-enter-ship-casket',pawnId:pawn.id,casketId:box.id});
 expect(r.ok,r.reason).toBe(true);
 for(let i=0;i<4000&&!box.shipCryptosleep277.occupant;i++)stepWorld(w,1);
 expect(box.shipCryptosleep277.occupant).toMatchObject({kind:'human',pawn:{id:pawn.id}});
 expect(w.pawns).not.toContain(pawn);
 expect(validateWorld(w)).toEqual([]);
 const saved=serializeWorld(w);
 expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
});

test('a schema579 map keeps the previous layout, in which 17 of 18 interaction cells are taken',()=>{
 const {w,caskets}=shipMap(579);
 expect(caskets).toHaveLength(18);
 const blocked=caskets.filter(c=>occupied(w,shipCasketInteraction277(c,c.orientation)));
 expect(blocked).toHaveLength(17);
 // The 580 layout is a different, Core one; no 579 casket moved.
 const current=shipMap().caskets.map(c=>[c.x,c.z,c.orientation]);
 expect(caskets.map(c=>[c.x,c.z,c.orientation])).not.toEqual(current);
});
