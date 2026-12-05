import {expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {readRwsSave} from '../src/import/rimworld/rws-save';
import {convertRwsSave} from '../src/import/rimworld/convert';
import {RwsLocalCoordinates,coreOccupiedCells,placeRwsFootprint} from '../src/import/rimworld/local-coordinates';
import {footprintCells} from '../src/sim/definitions';
import {structureFront} from '../src/sim/room-front';
import {validateWorld} from '../src/sim/serialization';
import type {Cell,Structure} from '../src/sim/types';

const key=(c:Cell)=>`${c.x},${c.z}`;
const cells=(s:Structure)=>footprintCells(s).map(key).sort();

test('a RimWorld dresser shows the face of its Rot4, on the same cells, in every rotation',()=>{
 const co=new RwsLocalCoordinates(250,250);
 for(const rot of [0,1,2,3]){
  const placed=placeRwsFootprint(co,'dresser',{x:40,z:40},rot,[2,1])!;
  expect(placed.exact).toBe(true);
  // Core faces its Rot4; our drawers open on the long side (orientation + 1).
  expect(structureFront({kind:'dresser',orientation:placed.orientation})).toBe(co.rotation(rot));
  const s={id:1,kind:'dresser',x:placed.x,z:placed.z,orientation:placed.orientation,footprint:'standard'} as Structure;
  expect(cells(s)).toEqual(coreOccupiedCells({x:40,z:40},rot,[2,1]).map(c=>key(co.cell(c))).sort());
 }
});

test('furniture without a saved rotation faces the room; an explicit rotation is kept even against a wall',()=>{
 const wall=(x:number,z:number)=>`<thing Class="Building"><def>Wall</def><id>Wall${99000+x*20+z}</id><map>0</map><pos>(${x},0,${z})</pos><health>300</health><stuff>WoodLog</stuff></thing>`;
 const thing=(def:string,id:number,x:number,z:number,rot?:number)=>`<thing Class="Building"><def>${def}</def><id>${def}${id}</id><map>0</map><pos>(${x},0,${z})</pos>${rot===undefined?'':`<rot>${rot}</rot>`}<health>60</health><stuff>WoodLog</stuff></thing>`;
 const walls=Array.from({length:12},(_,i)=>wall(3+i,14)).join('');
 // North of the row is Core +Z; our map reflects it to -Z.
 const added=walls+thing('Dresser',99801,5,13,2)+thing('ToolCabinet',99802,8,13)+thing('EndTable',99803,12,15,2)+thing('EndTable',99804,17,9)+thing('Shelf',99805,14,7);
 const source=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8').replace('<things>','<things>'+added);
 const result=convertRwsSave(readRwsSave(source),{planet:false}),w=result.world,co=new RwsLocalCoordinates(w.width,w.height);
 const at=(kind:Structure['kind'],pos:Cell,rot:number,size:[number,number])=>{
  const want=coreOccupiedCells(pos,rot,size).map(c=>key(co.cell(c))).sort();
  const s=w.structures.find(s=>s.kind===kind&&JSON.stringify(cells(s))===JSON.stringify(want));
  expect(s,`${kind} on its Core cells`).toBeDefined();return s!;
 };
 // Explicit South: drawers to the room (+Z here), the wall behind.
 expect(structureFront(at('dresser',{x:5,z:13},2,[2,1]))).toBe(0);
 // Missing rot is North by omission; its front would touch the wall: turned to the room.
 expect(structureFront(at('tool-cabinet',{x:8,z:13},0,[2,1]))).toBe(0);
 // An explicit South facing the wall stays as saved.
 expect(structureFront(at('end-table',{x:12,z:15},2,[1,1]))).toBe(0);
 // Missing rot with a free North keeps Core's North.
 expect(structureFront(at('end-table',{x:17,z:9},0,[1,1]))).toBe(2);
 expect(structureFront(at('shelf',{x:14,z:7},0,[2,1]))).toBe(2);
 expect(validateWorld(w)).toEqual([]);
},60000);
