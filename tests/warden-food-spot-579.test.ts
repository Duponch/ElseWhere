import {expect,test} from 'vitest';
import {recruitmentUiFixture} from './scenarios/prison-camp.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {validateWorld} from '../src/sim/serialization.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {reservedServiceCells} from '../src/sim/service-reservations.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import type {Structure} from '../src/sim/types.ts';

/** Declared fixture: a captured, healthy prisoner standing on its own
 * sleeping spot (floor level: a meal can lie on it) in a small cell, hungry,
 * while a warden brings it a meal. Before schema 579
 * the warden took the nearest cell, the prisoner's own sleeping spot; in the prison
 * campaign (day 61) the prisoner then slept there and the save became
 * impossible (two pawns on one service cell). Core's SpotToStandDuringJob
 * never takes a cell another pawn holds as its destination. */
function camp(version?:number){
 const {world:w,actorId,bedId}=recruitmentUiFixture(),a=w.pawns.find(p=>p.id===actorId)!,p=w.pawns[2]!;
 if(version!==undefined)(w as {schemaVersion:number}).schemaVersion=version;
 w.structures=w.structures.filter(s=>s.id!==bedId);
 const bed=fixtureBuilding(w,'sleeping-spot',10,10) as Structure;bed.prisoner=true;p.bedId=bed.id;
 a.x=18;a.z=10;p.hunger=24;if(version===undefined)expect(validateWorld(w)).toEqual([]);
 expect(applyCommand(w,{type:'priority',pawnId:actorId,work:'warden',value:1}).ok).toBe(true);
 return {w,a,p,bed};
}

test('a warden never drops a prisoner’s meal on a bed cell or on a cell another pawn holds (schema 579)',()=>{
 const {w,a,p,bed}=camp();expect(p.x===bed.x&&p.z===bed.z).toBe(true);
 const beds=new Set(footprintCells(bed).map(c=>c.z*w.width+c.x));
 let planned=0;
 for(let i=0;i<3000&&p.hunger<50;i++){
  stepWorld(w);
  if(a.ward?.kind==='food'){
   planned++;const at=a.ward.spot.z*w.width+a.ward.spot.x;
   expect(beds.has(at),`tick ${w.tick}`).toBe(false);
   expect(reservedServiceCells(w,a.id).has(at),`tick ${w.tick}`).toBe(false);
  }
  if(i%13===0)expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);
 }
 expect(planned).toBeGreaterThan(0);expect(p.hunger).toBeGreaterThan(50);
 expect(validateWorld(w)).toEqual([]);
});

test('below 579 the warden still takes the nearest cell, the prisoner’s own sleeping spot (the old defect, kept for old replays)',()=>{
 const {w,a,bed}=camp(578);
 for(let i=0;i<60&&a.ward?.kind!=='food';i++)stepWorld(w);
 const ward=a.ward;if(ward?.kind!=='food')throw Error('food delivery expected');
 expect(footprintCells(bed).some(c=>c.x===ward.spot.x&&c.z===ward.spot.z)).toBe(true);
});
