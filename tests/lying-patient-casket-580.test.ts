import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {shipCasketIntent277} from '../src/sim/ship-casket-intent-277.ts';
import type {Pawn,World} from '../src/sim/types.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {controlledInjury} from './scenarios/health.ts';
import {tendMissingPart} from '../src/sim/injury-state.ts';
import {shipCasketServiceCamp277} from './scenarios/ship-casket-service-v453.ts';

/** A downed colonist lying in a real bed, as a rescue leaves him (the same
 * fixture form as the bedside feeding scenario). */
function lyingCamp(){
 const f=shipCasketServiceCamp277(),patient=f.patient!;
 controlledInjury(f.w,patient,'left-leg',30000);controlledInjury(f.w,patient,'right-leg',30000);
 for(const m of patient.health!.missing)tendMissingPart(patient.health!,m.part);
 Object.assign(patient,{x:9,z:14});
 const bed=fixtureBuilding(f.w,'bed',patient.x,patient.z);Object.assign(bed,{medical:true});
 patient.need={kind:'sleep',phase:'sleep',bedId:bed.id,target:{x:patient.x,z:patient.z}};
 expect(patient.state).toBe('downed');expect(validateWorld(f.w)).toEqual([]);
 return {...f,patient,bed};
}
const order=(actor:Pawn,patient:Pawn,casketId:number)=>({type:'order-carry-ship-casket' as const,pawnId:actor.id,patient:{kind:'human' as const,id:patient.id},casketId});

test('schema 580: a downed colonist lying in a bed is carried to a ship casket (JobDriver_CarryToCryptosleepCasket); 579 keeps the refusal',()=>{
 const {w,actor,patient,casket}=lyingCamp();
 const old=deserializeWorld(serializeWorld(w));old.schemaVersion=579 as World['schemaVersion'];
 const oldActor=old.pawns.find(p=>p.id===actor.id)!,oldPatient=old.pawns.find(p=>p.id===patient.id)!;
 expect(shipCasketIntent277(old,order(oldActor,oldPatient,casket.id)).ok).toBe(false);
 expect(shipCasketIntent277(w,order(actor,patient,casket.id)).ok).toBe(true);
 expect(applyCommand(w,order(actor,patient,casket.id)).ok).toBe(true);
 for(let i=0;i<600&&casket.shipCryptosleep277.occupant===null;i++){stepWorld(w);if(i%50===0)expect(validateWorld(w)).toEqual([]);}
 expect(casket.shipCryptosleep277.occupant).toEqual({kind:'human',pawn:patient});
 expect(w.pawns).not.toContain(patient);
 expect(validateWorld(w)).toEqual([]);
 const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
});
