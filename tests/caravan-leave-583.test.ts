import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import type {PreparingGroup} from '../src/sim/group-capture.ts';

// Declared preparation: a 48² camp of three colonists spread over the map, a
// home stock of survival meals and an adopted planet; the formation itself is
// the real group-start command and the real engine.
function camp(version:number){
 const w=deconstructionCamp(3,48);initialWorldRegistry(w);(w as {schemaVersion:number}).schemaVersion=version;
 const [a,b,c]=w.pawns;Object.assign(a!,{x:4,z:24});Object.assign(b!,{x:24,z:40});Object.assign(c!,{x:30,z:26});
 for(const p of w.pawns){p.path=[];p.state='idle';delete p.motion;}
 addMaterial(w,'food',6,{type:'ground',x:24,z:24},'survival-meal');const food=w.piles.find(p=>p.item==='survival-meal')!;
 expect(applyCommand(w,{type:'planet-adopt'}).ok).toBe(true);
 expect(applyCommand(w,{type:'area',action:'home',from:{x:24,z:24},to:{x:24,z:24}}).ok).toBe(true);
 return {w,food,ids:w.pawns.map(p=>p.id)};
}
const runtime=(w:World)=>{const run=new GroupCampaignRuntime256(createGroupCampaignGeometry256(w),new GroupCaravanPhysical256());run.bootstrap(w);return run;};
const preparing=(w:World):PreparingGroup|undefined=>w.worldGroups?.groups.map(r=>r.state).find((g):g is PreparingGroup=>'manifest'in g);
const startGroup=(f:ReturnType<typeof camp>)=>applyCommand(f.w,{type:'group-start',originMapId:0,memberIds:f.ids,animalIds:[],sources:[{pileId:f.food.id,quantity:3}],destination:52});

test('one exit spot: every member stands on an edge cell next to the barycentre exit (Dialog_FormCaravan)',()=>{
 const now=camp(SCHEMA_VERSION);expect(startGroup(now).ok).toBe(true);
 const exits=preparing(now.w)!.exits.map(e=>e.cell!),spread=(cells:{x:number;z:number}[])=>Math.max(...cells.flatMap(a=>cells.map(b=>Math.hypot(a.x-b.x,a.z-b.z))));
 expect(new Set(exits.map(c=>`${c.x}:${c.z}`)).size).toBe(3);
 expect(spread(exits)).toBeLessThanOrEqual(2);
 const old=camp(582);expect(startGroup(old).ok).toBe(true);
 expect(spread(preparing(old.w)!.exits.map(e=>e.cell!))).toBeGreaterThan(10);
},60_000);

test('leaving: members go to the exit instead of fetching food or a bed, and the caravan departs',()=>{
 const f=camp(SCHEMA_VERSION),w=f.w;expect(startGroup(f).ok).toBe(true);
 let rt=runtime(w);
 for(let i=0;i<4000&&preparing(w)?.phase!=='leaving';i++){stepWorld(w,1,undefined,rt);}
 expect(preparing(w)?.phase).toBe('leaving');
 // Prepared checkpoint: one member very tired and starving, one asleep but
 // already rested past the leave wake threshold, one asleep below 14 %.
 const [a,b,c]=f.ids.map(id=>w.pawns.find(p=>p.id===id)!);
 a!.rest=10;a!.hunger=5;a!.needCooldown=0;
 b!.rest=40;b!.need={kind:'sleep',phase:'sleep',bedId:null,target:{x:b!.x,z:b!.z}};b!.state='sleeping';b!.path=[];delete b!.motion;b!.moveCooldown=0;
 c!.rest=12;c!.need={kind:'sleep',phase:'sleep',bedId:null,target:{x:c!.x,z:c!.z}};c!.state='sleeping';c!.path=[];delete c!.motion;c!.moveCooldown=0;
 rt=runtime(w);stepWorld(w,1,undefined,rt);
 expect(a!.need).toBeNull();expect(b!.need).toBeNull();expect(c!.need?.kind).toBe('sleep');
 expect(validateWorld(w)).toEqual([]);
 let departed=false;
 for(let i=0;i<12000&&!departed;i++){stepWorld(w,1,undefined,rt);departed=!preparing(w)&&!!w.worldGroups?.groups.length;if(i%500===0)rt=runtime(w);}
 expect(departed).toBe(true);
 expect(validateWorld(w)).toEqual([]);
},600_000);

test('before 583 a leaving member still fetches a meal or a bed (566 formation needs)',()=>{
 const f=camp(582),w=f.w;expect(startGroup(f).ok).toBe(true);
 const rt=runtime(w);
 for(let i=0;i<4000&&preparing(w)?.phase!=='leaving';i++)stepWorld(w,1,undefined,rt);
 expect(preparing(w)?.phase).toBe('leaving');
 const a=w.pawns.find(p=>p.id===f.ids[0])!;a.rest=10;a.hunger=5;a.needCooldown=0;
 stepWorld(w,1,undefined,runtime(w));
 expect(a.need).not.toBeNull();
},600_000);
