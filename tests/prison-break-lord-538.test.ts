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
