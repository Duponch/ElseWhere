import {expect,it} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {createCrater439,fillCrater439,validateCraters439} from '../src/sim/crater-439.ts';
import {CRATERS_439,type CraterKind439} from '../src/sim/crater-data-439.ts';
import {footprintCells,footprintContains} from '../src/sim/definitions.ts';
import {FURNITURE_TRAVEL,canStandAt,furnitureDelay} from '../src/sim/furniture-travel.ts';
import {structureBeauty} from '../src/sim/room-beauty.ts';
import {structureRoomMarketValue} from '../src/sim/room-market-value.ts';
import {structureMaxHp,damageStructure} from '../src/sim/thing-damage.ts';
import {registerBombWave} from '../src/sim/bomb-creation.ts';
import {craterParts439} from '../src/render/crater-parts-439.ts';
import {RwsLocalCoordinates,placeRwsFootprint,coreOccupiedCells} from '../src/import/rimworld/local-coordinates.ts';
import type {World,Structure} from '../src/sim/types.ts';

function camp(){const w=deconstructionCamp();for(const p of w.pawns){delete p.background;delete p.traits;delete p.health;p.recreation.level=100;p.schedule.fill('work');for(const k of Object.keys(p.priorities)as (keyof typeof p.priorities)[])p.priorities[k]=0;p.priorities.build=1;}delete w.wildlife;delete w.arrivals;delete w.raids;return w;}
function until(w:World,done:()=>boolean,limit=1200){for(let n=0;n<limit&&!done();n++)stepWorld(w);expect(done(),JSON.stringify({tick:w.tick,service:w.service439,p:w.pawns.map(p=>({x:p.x,z:p.z,state:p.state,task:p.serviceTask439}))})).toBe(true);}

it.each(Object.keys(CRATERS_439)as CraterKind439[])('%s is a real inert physical footprint, with42Core entry cost and no HP, wealth or building recipe',kind=>{
 const w=camp(),s=createCrater439(w,kind,{x:19,z:14})!,size=CRATERS_439[kind].size,cells=footprintCells(s);
 expect(cells).toHaveLength(size*size);expect(cells.every(c=>footprintContains(s,c))).toBe(true);expect(footprintContains(s,{x:s.x+size,z:s.z})).toBe(false);
 expect(cells.every(c=>!canStandAt(w,c))).toBe(true);expect(FURNITURE_TRAVEL[kind]).toEqual({delay:4.2,stand:false,repeat:true});
 const coordinates=new RwsLocalCoordinates(32,32),placed=placeRwsFootprint(coordinates,kind,{x:10,z:10},0,[size,size])!;
 expect(placed.orientation).toBe(0);expect(new Set(footprintCells({...s,...placed}).map(c=>c.x+','+c.z))).toEqual(new Set(coreOccupiedCells({x:10,z:10},0,[size,size]).map(c=>coordinates.cell(c)).map(c=>c.x+','+c.z)));
 expect(furnitureDelay(w,{x:s.x-1,z:s.z},{x:s.x,z:s.z})).toBe(4.2);
 expect(structureMaxHp(s)).toBe(0);expect(damageStructure(w,s,9999,'bullet')).toBe(false);expect(structureBeauty(s)).toBe(-20);expect(structureRoomMarketValue(s)).toBe(0);
 expect(applyCommand(w,{type:'designate',kind:'deconstruct',x:s.x,z:s.z}).ok).toBe(false);
 expect(validateCraters439(w,438)).not.toEqual([]);expect(validateWorld(w)).toEqual([]);expect(deserializeWorld(serializeWorld(w))).toEqual(w);
 expect(craterParts439(w).filter(p=>p.targetId===s.id).length).toBeGreaterThan(10);
});

it('Construction reaches the crater edge, resumes partial work, and leaves original loose-ground filth instead of materials',()=>{
 const w=camp(),p=w.pawns[0]!,s=createCrater439(w,'crater-small',{x:19,z:14})!,beforeRng=w.rng;
 expect(applyCommand(w,{type:'area',action:'fill-in',from:{x:19,z:14},to:{x:20,z:15}}).ok).toBe(true);expect(w.rng).toBe(beforeRng);
 expect(fillCrater439(w,s,p)).toBe(false);expect(w.structures).toContain(s);
 until(w,()=>p.serviceTask439?.phase==='work'&&(p.serviceTask439?.progressCore??0)>100);
 expect(footprintCells(s).some(c=>c.x===p.x&&c.z===p.z)).toBe(false);expect(w.piles).toEqual([]);
 const checkpoint=deserializeWorld(serializeWorld(w)),at=w.tick;until(w,()=>!w.structures.includes(s));stepWorld(checkpoint,w.tick-at);expect(checkpoint).toEqual(w);
 expect(w.filth?.items.filter(f=>f.kind==='loose-ground')).toMatchObject([{x:19,z:15,thickness:2}]);expect(w.piles).toEqual([]);expect(w.service439).toBeUndefined();expect(validateWorld(w)).toEqual([]);
});

it('cancels the designation and worker while retaining the same crater, with no free progress or refund',()=>{
 const w=camp(),p=w.pawns[0]!,s=createCrater439(w,'crater-medium',{x:19,z:14})!;
 applyCommand(w,{type:'service-order',kind:'fill-in',targetId:s.id,enabled:true});until(w,()=>p.serviceTask439?.phase==='work');stepWorld(w,3);
 expect(applyCommand(w,{type:'area',action:'cancel',from:{x:20,z:15},to:{x:20,z:15}}).ok).toBe(true);
 expect(w.structures).toContain(s);expect(p.serviceTask439).toBeUndefined();expect(w.service439).toBeUndefined();expect(w.piles).toEqual([]);expect(w.filth?.items.filter(f=>f.kind==='loose-ground')??[]).toEqual([]);
 expect(applyCommand(w,{type:'service-order',kind:'fill-in',targetId:s.id,enabled:true}).ok).toBe(true);until(w,()=>p.serviceTask439?.phase==='work');expect(p.serviceTask439!.progressCore).toBe(0);
 expect(validateWorld(w)).toEqual([]);
});

it('the antigrain wave producer creates a medium crater before damage, with the original inert owner',()=>{
 const w=camp(),source:Structure={id:w.nextId++,kind:'ied-antigrain',x:20,z:20,orientation:0,footprint:'standard',material:'steel'};
 const wave=registerBombWave(w,source,w.nextId++,w.tick*10),crater=w.structures.find(s=>s.kind==='crater-medium')!;
 expect(crater).toMatchObject({kind:'crater-medium',x:19,z:19});expect(footprintCells(crater)).toHaveLength(9);
 // This prepared source represents the trap already retired by its existing
 // destruction transaction; the test exercises the true wave creation hook.
 expect(wave.ied357).toMatchObject({special412:'ied-antigrain'});expect(damageStructure(w,crater,1000,'bomb')).toBe(false);expect(w.structures).toContain(crater);expect(crater.damage).toBeUndefined();
});
