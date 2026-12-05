import {expect,test} from 'vitest';
import {CORE_STARTING_POSSESSION_DEFS_514} from '../src/sim/starting-possession-defs-501.ts';
import {materializeStartingLooseItems501} from '../src/sim/starting-loose-items-501.ts';
import {STARTING_PACKED_SCHEMA_514} from '../src/sim/starting-packed-content-514.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';

test('every admitted Core definition has a physical starting possession',()=>{
 expect(CORE_STARTING_POSSESSION_DEFS_514.filter(row=>!row.represented).map(row=>row.def)).toEqual([]);
});

test('furniture stuff, book quality and weapon quality consume consecutive rolls in selected possession order',()=>{
 const first=startingPawn(8,'Camille',0,0,0,0),second=startingPawn(9,'Rémis',0,0,0,0);
 const world={schemaVersion:STARTING_PACKED_SCHEMA_514,nextId:23},draws:number[][]=[];
 const result=materializeStartingLooseItems501(world,{selected:[
  {pawn:first,descriptor:{serial:1,generation:0,possessions501:[{def:'PlantPot',count:1},{def:'Novel',count:1}]}},
  {pawn:second,descriptor:{serial:2,generation:0,possessions501:[{def:'Telescope',count:1},{def:'Gun_Revolver',count:1}]}},
 ]},{integer(min,max){const index=draws.length;draws.push([min,max]);return [6,4,0][index]!;}},{type:'ground',x:3,z:4});
 expect(draws).toEqual([[0,12],[0,7],[0,7]]);
 expect(result).toMatchObject([
  {receipt:{def:'PlantPot',pawnId:8,innerId514:23,id:24,stuff514:'jade'}},
  {receipt:{def:'Novel',pawnId:8,id:25},pile:{item:'novel',book:{quality:'excellent'}}},
  {receipt:{def:'Telescope',pawnId:9,innerId514:26,id:27}},
  {receipt:{def:'Gun_Revolver',pawnId:9,id:28},pile:{item:'revolver',weapon:{quality:'awful'}}},
 ]);
 expect(world.nextId).toBe(29);
});
