import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {auditImportedReservations} from '../src/import/rimworld/import-reservation-audit.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {GROUND_REST_SCHEMA_539} from '../src/sim/ground-rest-539.ts';
import {blockedCells,reachableCells} from '../src/sim/pathfinding.ts';
import {reservedServiceCells} from '../src/sim/service-reservations.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {offerSleeping300} from '../src/sim/sleeping.ts';
import type {World} from '../src/sim/types.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';

function offer(w:World,p=w.pawns[0]!){
 return offerSleeping300(w,p,{search:goals=>reachableCells(w,p,blockedCells(w),new Set(),goals),release:()=>true,move:()=>{},event:()=>{}},true);
}
const cellKey=(w:World,x:number,z:number)=>z*w.width+x;

test('a reservable current cell wins without a draw, excludes a second service and survives strict reload',()=>{
 const w=deconstructionCamp(2),[first,second]=w.pawns;
 first!.rest=10;second!.rest=10;
 Object.assign(second!,{x:first!.x,z:first!.z});
 const rng=w.rng;
 const old=asOldSchema(serializeWorld(w),GROUND_REST_SCHEMA_539-1);
 expect(deserializeWorld(old)).toEqual(numberOnlyWorld(JSON.parse(old)));
 const legacy=JSON.parse(old) as World;
 expect(offer(legacy)).toBe('admitted');expect(legacy.pawns[0]!.need).not.toHaveProperty('groundReserved539');
 expect(offer(w)).toBe('admitted');
 const target={x:first!.x,z:first!.z};
 expect(first!.need).toEqual({kind:'sleep',phase:'sleep',bedId:null,target,groundReserved539:true});
 expect(w.rng).toBe(rng);
 expect(reservedServiceCells(w,second!.id)).toContain(cellKey(w,target.x,target.z));
 expect(offer(w,second)).toBe('admitted');expect(second!.need).not.toMatchObject({target});
 const json=serializeWorld(w);
 expect(serializeWorld(deserializeWorld(json))).toBe(json);
 expect(()=>deserializeWorld(asOldSchema(json,GROUND_REST_SCHEMA_539-1))).toThrow(/Invalid.*ground rest/s);
 expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,0))).status).toBe('applied');
 second!.need={kind:'sleep',phase:'sleep',bedId:null,target,groundReserved539:true};second!.state='sleeping';second!.path=[];
 expect(validateWorld(w)).toContain('Conflicting service reservation.');
 expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,0))).status).toBe('resync');
});

test.each([true,false])('the closed-door search uses radius 4 before radius 12 and retains physical approach (%s)',near=>{
 const w=deconstructionCamp(),p=w.pawns[0]!;
 p.rest=10;
 const origin={x:p.x,z:p.z},close={x:p.x+2,z:p.z},far={x:p.x+7,z:p.z};
 for(const tile of w.tiles)tile.terrain='mud';
 if(near)w.tiles[cellKey(w,close.x,close.z)]!.terrain='grass';
 w.tiles[cellKey(w,far.x,far.z)]!.terrain='grass';
 const expected=near?close:far;
 expect(offer(w)).toBe('admitted');expect(p.need).toMatchObject({kind:'sleep',phase:'travel',target:expected});
 expect({x:p.x,z:p.z}).toEqual(origin);
 const saved=serializeWorld(w),resumed=deserializeWorld(saved);
 let steps=0;
 while(p.state!=='sleeping'&&steps++<180){stepWorld(w);stepWorld(resumed);}
 expect(p.state).toBe('sleeping');expect({x:p.x,z:p.z}).toEqual(expected);expect(p.moveCooldown).toBe(0);
 expect(serializeWorld(resumed)).toBe(serializeWorld(w));
});

test('an original RWS cell claim is attached to the matching non-forced LayDown mandate',()=>{
 const w=deconstructionCamp(),p=w.pawns[0]!;
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),notes=new ImportNotes();
 const ctx=new ImportContext(save,save.maps[0]!,w,notes,false),target={x:10,z:9},reference='(10, 0, 10)';
 Object.assign(p,{...target,state:'sleeping',need:{kind:'sleep',phase:'sleep',bedId:null,target}});
 const source=readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>HumanGround539</id><jobs><curJob><def>LayDown</def><loadID>811</loadID></curJob></jobs></thing>`));
 ctx.map.things.push(source);ctx.thingIds.set(source.id,p.id);
 ctx.map.node.children.push(parseXml(`<reservationManager><reservations><li><claimant>Thing_HumanGround539</claimant><job>Job_811</job><target>${reference}</target><maxPawns>1</maxPawns><stackCount>-1</stackCount></li></reservations></reservationManager>`));
 auditImportedReservations(ctx);
 expect(p.need).toMatchObject({groundReserved539:true});expect(reservedServiceCells(w)).toContain(cellKey(w,target.x,target.z));
 expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
});
