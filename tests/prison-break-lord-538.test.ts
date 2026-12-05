import {expect,test} from 'vitest';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {PRISON_BREAK_LORD_SCHEMA_538,prisonBreakLordFor538} from '../src/sim/prison-break-lord-538.ts';
import {endPrisonBreak,startPrisonBreak} from '../src/sim/prison-break.ts';
import {createPrisonerState} from '../src/sim/prisoner-state.ts';
import {atMapEdge} from '../src/sim/raid-space.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';
import {recruitmentUiFixture} from './scenarios/prison-camp.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {newDoorState} from '../src/sim/door-rules.ts';
import {PRISON_BREAK_REGIONS_SCHEMA_543} from '../src/sim/prison-break-regions-543.ts';
import {nextPrisonBreakRandom} from '../src/sim/prison-break-state.ts';
import type {Structure,World} from '../src/sim/types.ts';

function fixture(){
 const {world:w,patientId}=recruitmentUiFixture(),a=w.pawns.find(p=>p.id===patientId)!;
 for(const p of w.pawns.filter(p=>p!==a)){p.x=25;p.z=25+p.id;p.hostilityResponse='ignore';}
 const b=structuredClone(a);
 b.id=w.nextId++;b.name='Éloi';b.x=a.x+1;b.bedId=null;b.prisoner=createPrisonerState(w,b);
 w.pawns.push(b);
 const door=w.structures.find(s=>s.kind==='door')!;
 door.door!.forbidden=true;
 return {w,a,b,door};
}

test('one committed Lord takes the original prisoners through rendezvous and physical withdrawal',()=>{
 const {w,a,b,door}=fixture();
 const before=asOldSchema(serializeWorld(w),PRISON_BREAK_LORD_SCHEMA_538-1);
 expect(deserializeWorld(before)).toEqual(numberOnlyWorld(JSON.parse(before)));
 expect(startPrisonBreak(w,a)).toBe(true);
 const lord=prisonBreakLordFor538(w,a)!;
 expect(w.prisonBreakLords538).toEqual([lord]);
 expect(prisonBreakLordFor538(w,b)).toBe(lord);
 expect(lord).toMatchObject({phase:'gather',memberIds:[a.id,b.id]});
 expect(atMapEdge(w,lord.exit)).toBe(true);
 expect(lord.gathering).not.toEqual(lord.exit);
 expect(a.prisoner?.escape).toBeUndefined();expect(b.prisoner?.escape).toBeUndefined();
 const gatherSave=serializeWorld(w);
 expect(()=>deserializeWorld(asOldSchema(gatherSave,PRISON_BREAK_LORD_SCHEMA_538-1))).toThrow(/Invalid version/);
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
 expect(decoder.adopt(structuredClone(encoder.encode(w,0,0))).status).toBe('applied');
 const corrupt=structuredClone(w);corrupt.prisonBreakLords538![0]!.memberIds.push(a.id);
 expect(validateWorld(corrupt)).toContain('Invalid or future prison-break Lord.');
 const orphan=structuredClone(w);delete orphan.prisonBreakLords538;
 expect(validateWorld(orphan)).toContain('Invalid or future prison-break Lord.');
 expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(orphan,0,0))).status).toBe('resync');
 let ticks=0,opened=false;
 while(lord.phase==='gather'&&ticks++<250){stepWorld(w);opened||=door.door!.open;}
 expect(lord.phase).toBe('escape');
 expect(Math.floor(w.tick*10/205)).toBeGreaterThan(Math.floor((w.tick-1)*10/205));
 expect(opened).toBe(true);expect(w.structures).toContain(door);
 const escapeSave=serializeWorld(w),resumed=deserializeWorld(escapeSave);
 expect(serializeWorld(resumed)).toBe(escapeSave);
 for(let i=0;i<500&&w.prisonBreakLords538;i++){stepWorld(w);stepWorld(resumed);}
 expect(w.prisonBreakLords538).toBeUndefined();
 expect(w.prisonDepartures?.map(p=>p.pawnId).sort((a,b)=>a-b)).toEqual([a.id,b.id].sort((a,b)=>a-b));
 expect(serializeWorld(resumed)).toBe(serializeWorld(w));
});

test('loss before arrival breaks formation immediately, preserving the captured movement edge',()=>{
 const {w,a,b}=fixture();
 expect(startPrisonBreak(w,a)).toBe(true);
 const lord=prisonBreakLordFor538(w,a)!;
 expect(lord.phase).toBe('gather');
 const edge={from:{x:a.x-1,z:a.z},to:{x:a.x,z:a.z},start:w.tick-1,end:w.tick+2};
 a.motion=edge;a.moveCooldown=2;
 endPrisonBreak(w,a);
 expect(a.motion).toBe(edge);expect(a.moveCooldown).toBe(2);
 expect(prisonBreakLordFor538(w,a)).toBeUndefined();
 expect(prisonBreakLordFor538(w,b)).toBe(lord);
 expect(lord).toMatchObject({memberIds:[b.id],phase:'escape'});
 expect(validateWorld(w)).toEqual([]);
});

test('a selected cell on the far side of a sealed barrier forms a separate Lord and keeps the original initiator',()=>{
 const {w,a,b}=fixture();
 for(let z=0;z<w.height;z++){
  const wall:Structure=fixtureBuilding(w,'wall',15,z);wall.material='wood';
 }
 for(let z=8;z<=12;z++)for(let x=20;x<=24;x++)if(x===20||x===24||z===8||z===12){
  const door=x===20&&z===10,structure:Structure=fixtureBuilding(w,door?'door':'wall',x,z);
  structure.material='wood';if(door)structure.door=newDoorState(w.tick);
 }
 b.x=22;b.z=10;
 let rng=1;while(nextPrisonBreakRandom(rng).value>=.5)rng++;
 a.prisoner!.breakout={rng};
 const baseline=serializeWorld(w);
 const historical=asOldSchema(baseline,PRISON_BREAK_REGIONS_SCHEMA_543-1);
 expect(deserializeWorld(historical)).toEqual(numberOnlyWorld(JSON.parse(historical)));
 const old=deserializeWorld(historical);
 old.schemaVersion=(PRISON_BREAK_REGIONS_SCHEMA_543-1) as World['schemaVersion'];
 expect(startPrisonBreak(old,old.pawns.find(p=>p.id===a.id)!)).toBe(true);
 expect(old.prisonBreakLords538?.map(group=>group.memberIds)).toEqual([[a.id]]);

 expect(startPrisonBreak(w,a)).toBe(true);
 const left=prisonBreakLordFor538(w,a)!,right=prisonBreakLordFor538(w,b)!;
 expect(w.prisonBreakLords538).toEqual([left,right]);
 expect(left).toMatchObject({initiatorId:a.id,memberIds:[a.id]});
 expect(right).toMatchObject({initiatorId:a.id,memberIds:[b.id]});
 expect(left.exit.x).toBeLessThan(15);expect(right.exit.x).toBeGreaterThan(15);
 const saved=serializeWorld(w),resumed=deserializeWorld(saved);
 expect(serializeWorld(resumed)).toBe(saved);
 expect(()=>deserializeWorld(asOldSchema(saved,PRISON_BREAK_REGIONS_SCHEMA_543-1))).toThrow(/Invalid or future prison-break Lord/);
 for(let ticks=0;ticks<600&&w.prisonBreakLords538;ticks++){stepWorld(w);stepWorld(resumed);}
 expect(w.prisonBreakLords538).toBeUndefined();
 expect(w.prisonDepartures?.map(p=>p.pawnId).sort((a,b)=>a-b)).toEqual([a.id,b.id].sort((a,b)=>a-b));
 expect(serializeWorld(resumed)).toBe(serializeWorld(w));
});
