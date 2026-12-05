import {expect,test} from 'vitest';
import {stepWorld} from '../src/sim/engine.ts';
import {LAY_DOWN_WAKE_SCHEMA_541,layDownReviewDue541} from '../src/sim/lay-down-541.ts';
import {addGroundMaterial,refreshStock} from '../src/sim/materials.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {setDeclaredSubsystemTick297} from './scenarios/initial-core-clock-v492.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';

function fixture(){
 const w=deconstructionCamp(),p=w.pawns[0]!;
 p.need={kind:'sleep',phase:'sleep',bedId:null,target:{x:p.x,z:p.z},groundReserved539:true};
 p.state='sleeping';p.rest=50;
 let due=w.tick+2;
 while(!layDownReviewDue541({tick:due},p))due++;
 setDeclaredSubsystemTick297(w,due-2);
 return {w,p,due};
}

test('full rest wakes the pawn while the real floor slot stays claimed until the 211 review',()=>{
 const {w,p,due}=fixture();
 p.rest=100;
 const old=asOldSchema(serializeWorld(w),LAY_DOWN_WAKE_SCHEMA_541-1);
 expect(deserializeWorld(old)).toEqual(numberOnlyWorld(JSON.parse(old)));
 stepWorld(w);
 expect(w.tick).toBe(due-1);
 expect(p.state).toBe('resting');expect(p.medicalSleep).toBeUndefined();expect(p.rest).toBe(100);
 expect(p.need).toMatchObject({kind:'sleep',phase:'sleep',groundReserved539:true});
 const json=serializeWorld(w),resumed=deserializeWorld(json);
 expect(serializeWorld(resumed)).toBe(json);
 expect(()=>deserializeWorld(asOldSchema(json,LAY_DOWN_WAKE_SCHEMA_541-1))).toThrow(/Invalid version/);
 stepWorld(w);stepWorld(resumed);
 expect(w.tick).toBe(due);expect(p.need).toBeNull();
 expect(serializeWorld(resumed)).toBe(serializeWorld(w));
});

test.each([[25,false],[10,true]] as const)('Work waits until the review and respects the 20-percent boundary (%i)',(rest,stay)=>{
 const {w,p,due}=fixture();
 p.rest=rest;p.schedule.fill('work');stepWorld(w);
 expect(w.tick).toBe(due-1);expect(p.state).toBe('sleeping');
 stepWorld(w);
 expect(w.tick).toBe(due);
 expect(p.need?.kind==='sleep').toBe(stay);
});

test.each([[14,11,false],[18,11,true],[18,13,false]] as const)('urgent food interrupts only within the Core awake and hunger limits (%i, %i)',(rest,hunger,eats)=>{
 const {w,p}=fixture();
 p.rest=rest;p.hunger=hunger;
 // Start just before the review, so no earlier rest pulse crosses the boundary.
 stepWorld(w);p.rest=rest;p.hunger=hunger;
 addGroundMaterial(w,'food',1,{x:p.x+1,z:p.z},'survival-meal');refreshStock(w);
 stepWorld(w);
 expect(p.need?.kind).toBe(eats?'eat':'sleep');
});
