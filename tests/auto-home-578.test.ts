import {expect,test} from 'vitest';
import {medicalCamp} from './scenarios/health';
import {applyCommand,stepWorld} from '../src/sim/engine';
import {addMaterial,refreshStock} from '../src/sim/materials';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {autoHomeActive578,expandHomeAroundBuilding578,homeCellsAroundFootprint578,homeCellsAroundZoneCells578} from '../src/sim/auto-home-578';
import {inHome} from '../src/sim/repairs';
import type {World} from '../src/sim/types';

/** Core AutoHomeAreaMaker (PlaySettings.autoHomeArea, on by default). The
 * camp is a declared fixture; frames, buildings and zones come from real
 * commands and played ticks. */
const valid=(w:World)=>expect(validateWorld(w).join(' | ')).toBe('');
const ok=(w:World,c:Parameters<typeof applyCommand>[1])=>{const r=applyCommand(w,c);expect(r.ok,JSON.stringify(r)).toBe(true);valid(w);};
const square=(w:World,x0:number,z0:number,x1:number,z1:number)=>{const out:number[]=[];for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)out.push(z*w.width+x);return out;};
function camp(){
  const w=medicalCamp(1,32,2000);delete w.home;
  Object.assign(w.pawns[0]!,{x:8,z:10});w.pawns[0]!.priorities.build=1;
  addMaterial(w,'wood',30,{type:'ground',x:7,z:10},'wood');refreshStock(w);valid(w);return w;
}

test('a new game expands its home area by default; the Core rectangles are exact',()=>{
  const w=camp();expect(autoHomeActive578(w)).toBe(true);
  // 1 × 1 at (12,10): 4 cells each side; 2 × 2 anchored as Core's Position
  // of a north-facing building: one more cell on the low side (RotatedSize/2).
  expect(homeCellsAroundFootprint578(w,{x:12,z:10},[{x:12,z:10}])).toEqual(square(w,8,6,16,14));
  expect(homeCellsAroundFootprint578(w,{x:12,z:10},[{x:12,z:10},{x:13,z:10},{x:12,z:11},{x:13,z:11}])).toEqual(square(w,7,5,16,14));
  // Clipped to the map; a zone cell marks the 9 × 9 square centred on it.
  expect(homeCellsAroundZoneCells578(w,[0])).toEqual(square(w,0,0,4,4));
  // Graves, hidden conduits and traps keep the home area as it is.
  for(const kind of ['grave','hidden-conduit','spike-trap','ied-high-explosive'])expect(expandHomeAroundBuilding578(w,{kind,x:20,z:20})).toBe(false);
  expect(w.home).toBeUndefined();
});

test('the first material delivered turns the blueprint into a frame, which marks home around it; the wall itself adds nothing new',()=>{
  const w=camp();
  ok(w,{type:'designate',kind:'wall',material:'wood',x:12,z:10});
  // A blueprint is not a building: nothing yet.
  expect(w.home).toBeUndefined();
  for(let i=0;i<1100&&w.jobs[0]?.construction!=='frame';i++)stepWorld(w);
  expect(w.jobs[0]?.construction).toBe('frame');valid(w);
  expect(w.home).toEqual(square(w,8,6,16,14));
  for(const c of square(w,8,6,16,14))expect(inHome(w,c)).toBe(true);
  const copy=deserializeWorld(serializeWorld(w));expect(copy.home).toEqual(w.home);
  for(let i=0;i<3000&&!w.structures.some(s=>s.kind==='wall'&&s.x===12&&s.z===10);i++)stepWorld(w);
  expect(w.structures.some(s=>s.kind==='wall'&&s.x===12&&s.z===10)).toBe(true);
  expect(w.home).toEqual(square(w,8,6,16,14));valid(w);
});

test('a spot placed and a stockpile painted mark the home area at once',()=>{
  const w=camp();
  // A sleeping spot is 1 × 2 in Core: the even length reaches one cell
  // further on the low side (Position.z - 1 - 4 .. Position.z + 4).
  ok(w,{type:'designate',kind:'sleeping-spot',x:20,z:20,orientation:0});
  expect(w.home).toEqual(square(w,16,15,24,24));
  ok(w,{type:'area',action:'stockpile',from:{x:2,z:2},to:{x:3,z:2}});
  const expected=new Set([...square(w,16,15,24,24),...square(w,0,0,7,6)]);
  expect(w.home).toEqual([...expected].sort((a,b)=>a-b));
});

test('the play setting turns it off and on; it is saved, validated and only from schema 578',()=>{
  const w=camp();
  ok(w,{type:'auto-home-mode',enabled:false});expect(w.autoHomeOff578).toBe(true);
  ok(w,{type:'designate',kind:'sleeping-spot',x:20,z:20,orientation:0});expect(w.home).toBeUndefined();
  const copy=deserializeWorld(serializeWorld(w));expect(copy.autoHomeOff578).toBe(true);
  expect(validateWorld({...w,autoHomeOff578:false as unknown as true}).length).toBeGreaterThan(0);
  ok(w,{type:'auto-home-mode',enabled:true});expect(w.autoHomeOff578).toBeUndefined();
  expect(applyCommand(w,{type:'auto-home-mode',enabled:'yes'} as never).ok).toBe(false);
  const old=camp();(old as {schemaVersion:number}).schemaVersion=577;
  expect(applyCommand(old,{type:'designate',kind:'sleeping-spot',x:20,z:20,orientation:0}).ok).toBe(true);expect(old.home).toBeUndefined();
  expect(applyCommand(old,{type:'auto-home-mode',enabled:false}).ok).toBe(false);
});
