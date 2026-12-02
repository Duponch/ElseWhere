import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {newBuildingFuel,FUEL_UNIT_TICKS} from '../src/sim/fuel.ts';
import {serviceInteraction439} from '../src/sim/service-order-geometry-439.ts';
import {applyServiceOrder439,processService439,ejectFuelAtService439,serviceTargetAvailable439,validateService439} from '../src/sim/service-order-439.ts';
import {validServiceTransport439} from '../src/sim/service-order-state-439.ts';
import {newCryptosleepHolder271,type PlayerCasket271} from '../src/sim/cryptosleep-state-271.ts';
import type {AncientCasket256} from '../src/sim/ancient-casket-state-256.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {pictoSvg} from '../src/ui/picto-artwork.ts';
import type {World,Structure} from '../src/sim/types.ts';

function camp(count=1){
 const w=deconstructionCamp(count);w.piles=[];w.jobs=[];w.packed=[];delete w.arrivals;delete w.raids;delete w.wildlife;
 for(const p of w.pawns){delete p.background;delete p.traits;delete p.health;p.recreation.level=100;p.schedule.fill('work');for(const k of Object.keys(p.priorities)as (keyof typeof p.priorities)[])p.priorities[k]=0;p.priorities.basic=1;}
 return w;
}
function stove(w:World,fuel=1500):Structure{
 const s:Structure={id:w.nextId++,kind:'fueled-stove',material:'steel',x:19,z:16,orientation:0,footprint:'standard',fuel:{...newBuildingFuel('fueled-stove'),ticks:fuel},bills:[]};w.structures.push(s);return s;
}
function until(w:World,done:()=>boolean,limit=250){for(let n=0;n<limit&&!done();n++)stepWorld(w);expect(done(),JSON.stringify({tick:w.tick,service:w.service439,pawns:w.pawns.map(p=>({x:p.x,z:p.z,state:p.state,task:p.serviceTask439,crypto:p.cryptosleepTask}))})).toBe(true);}

it('designates fuel without spending it, then BasicWorker travels and waits120Core before forbidden physical output',()=>{
 const w=camp(),p=w.pawns[0]!,s=stove(w),before=structuredClone(s),rng=w.rng;
 expect(applyCommand(w,{type:'service-order',kind:'eject-fuel',targetId:s.id,enabled:true}).ok).toBe(true);
 expect(s).toEqual(before);expect(w.rng).toBe(rng);expect(w.piles).toEqual([]);stepWorld(w);expect(s.fuel!.ticks).toBe(1500);
 until(w,()=>p.serviceTask439?.phase==='work');const started=w.tick;expect(p).toMatchObject(serviceInteraction439(w,s));
 stepWorld(w,11);expect(s.fuel!.ticks).toBe(1500);expect(p.serviceTask439!.progressCore).toBe(110);
 const copy=deserializeWorld(serializeWorld(w));expect(copy).toEqual(w);stepWorld(w);stepWorld(copy);expect(copy).toEqual(w);expect(w.tick-started).toBe(12);
 expect(s.fuel!.ticks).toBe(0);expect(w.piles).toMatchObject([{item:'wood',quantity:2,forbidden:true,owner:{type:'ground'}}]);
 expect(w.service439).toBeUndefined();expect(p.serviceTask439).toBeUndefined();expect(validateWorld(w)).toEqual([]);
});

it('cancellation during real service preserves every fuel unit and releases its worker and service cell',()=>{
 const w=camp(),p=w.pawns[0]!,s=stove(w,3*FUEL_UNIT_TICKS);
 applyCommand(w,{type:'service-order',kind:'eject-fuel',targetId:s.id,enabled:true});until(w,()=>p.serviceTask439?.phase==='work');stepWorld(w,4);
 expect(applyCommand(w,{type:'cancel',x:s.x,z:s.z}).ok).toBe(true);expect(w.service439).toBeUndefined();expect(p.serviceTask439).toBeUndefined();expect(s.fuel!.ticks).toBe(1800);expect(w.piles).toEqual([]);expect(validateWorld(w)).toEqual([]);
});

it('ejection accepts fractional positive fuel, returns its floor, and rejects appliances without canEjectFuel',()=>{
 const w=camp(),s=stove(w,599),torch:Structure={id:w.nextId++,kind:'torch-lamp',material:'wood',x:24,z:20,orientation:0,footprint:'standard',fuel:newBuildingFuel('torch-lamp')};w.structures.push(torch);
 expect(serviceTargetAvailable439(w,torch,'eject-fuel')).toBe(false);expect(applyServiceOrder439(w,{type:'service-order',kind:'eject-fuel',targetId:torch.id,enabled:true}).ok).toBe(false);
 expect(applyServiceOrder439(w,{type:'service-order',kind:'eject-fuel',targetId:s.id,enabled:true}).ok).toBe(true);until(w,()=>!w.service439);
 expect(s.fuel!.ticks).toBe(0);expect(w.piles).toEqual([]);expect(validateWorld(w)).toEqual([]);
});

it('generic Open preserves the same ancient contents until300Core of actual work and adopts designation snapshots',()=>{
 const w=camp(),p=w.pawns[0]!,c:AncientCasket256={id:w.nextId++,kind:'ancient-cryptosleep-casket',x:20,z:16,orientation:0,footprint:'standard',factionId:null,casket:{revision:1,heldAt:w.tick,groupId:-1,contentsKnown:true,humans:[],animals:[],items:[]}};
 const gold={id:w.nextId++,kind:'gold' as const,item:'gold' as const,quantity:10,owner:{type:'ancient-casket' as const,casketId:c.id}};c.casket.items.push(gold);w.structures.push(c);
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();expect(decoder.adopt(structuredClone(encoder.encode(w,0,1))).status).toBe('applied');
 expect(applyCommand(w,{type:'area',action:'open-container',from:{x:20,z:16},to:{x:20,z:16}}).ok).toBe(true);
 const adopted=decoder.adopt(structuredClone(encoder.encode(w,0,1)));expect(adopted.status).toBe('applied');expect(adopted.status==='applied'&&adopted.world.service439).toEqual(w.service439);
 until(w,()=>p.serviceTask439?.phase==='work');stepWorld(w,29);expect(c.casket.items).toContain(gold);expect(w.piles).not.toContain(gold);
 stepWorld(w);expect(w.piles).toContain(gold);expect(gold.owner.type).toBe('ground');expect(w.service439).toBeUndefined();expect(validateWorld(w)).toEqual([]);
});

it('generic Open delegates the ordinary cryptosleep completion guard and returns the same real person',()=>{
 const w=camp(2),[held,opener]=w.pawns;opener!.priorities.basic=0;
 const c:PlayerCasket271={id:w.nextId++,kind:'cryptosleep-casket',x:20,z:16,orientation:0,footprint:'standard',material:'steel',cryptosleep:newCryptosleepHolder271(w.tick)};w.structures.push(c);
 expect(applyCommand(w,{type:'order-enter-cryptosleep',pawnId:held!.id,casketId:c.id}).ok).toBe(true);until(w,()=>c.cryptosleep.human===held,350);
 opener!.priorities.basic=1;opener!.planCooldown=0;
 expect(applyCommand(w,{type:'service-order',kind:'open',targetId:c.id,enabled:true}).ok).toBe(true);until(w,()=>opener!.serviceTask439?.phase==='delegated');
 expect(opener!.cryptosleepTask?.action).toBe('open');expect(deserializeWorld(serializeWorld(w))).toEqual(w);
 until(w,()=>w.pawns.includes(held!),350);expect(c.cryptosleep.human).toBeNull();expect(w.pawns.find(p=>p.id===held!.id)).toBe(held);expect(validateWorld(w)).toEqual([]);
});

it('rejects original historical fields, malformed flags and free ejection without a completed worker',()=>{
 const w=camp(),s=stove(w);applyServiceOrder439(w,{type:'service-order',kind:'eject-fuel',targetId:s.id,enabled:true});
 expect(validServiceTransport439(w,438)).toBe(false);expect(validServiceTransport439(w,439)).toBe(true);expect(validateService439(w,439)).toEqual([]);
 expect(ejectFuelAtService439(w,s,w.pawns[0]!)).toBe(false);expect(s.fuel!.ticks).toBe(1500);
 const getter={};Object.defineProperty(getter,'service439',{enumerable:true,get(){throw Error('Getter invoked');}});expect(validServiceTransport439(getter,439)).toBe(false);
 expect(validServiceTransport439({worldMaps:{sites:[{map:{service439:undefined}}]}},438)).toBe(false);
 for(const kind of ['open-container','eject-fuel'])expect(readFileSync('public/assets/ui/elsewhere/pictograms-20261107/'+kind+'.svg','utf8')).toBe(pictoSvg(kind)+'\n');
});
