import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type Pawn,type World} from '../src/sim/types.ts';
import type {PreparingGroup} from '../src/sim/group-capture.ts';
import {groupSourceChoices} from '../src/sim/group-authority.ts';

// Declared preparation: a 48² camp of three colonists with the colony's food
// on the ground in the home area. Formation, departure and travel are the
// real commands and the real engine; hunger is set on the road (prepared).
type Load=readonly (readonly [kind:'food'|'drug',item:string,quantity:number])[];
function camp(version:number,load:Load){
 const w=deconstructionCamp(3,48);initialWorldRegistry(w);(w as {schemaVersion:number}).schemaVersion=version;
 const [a,b,c]=w.pawns;Object.assign(a!,{x:20,z:24});Object.assign(b!,{x:24,z:28});Object.assign(c!,{x:28,z:24});
 for(const p of w.pawns){p.path=[];p.state='idle';delete p.motion;}
 load.forEach(([kind,item,quantity],i)=>addMaterial(w,kind,quantity,{type:'ground',x:23+i%3,z:23+Math.floor(i/3)},item as never,item.endsWith('-egg-fertilized')?{egg:{progress:0,temperatureDamage:0,faction:'player',atTick:w.tick}}:{}));
 expect(applyCommand(w,{type:'planet-adopt'}).ok).toBe(true);
 expect(applyCommand(w,{type:'area',action:'home',from:{x:22,z:22},to:{x:26,z:26}}).ok).toBe(true);
 return w;
}
const runtime=(w:World)=>{const run=new GroupCampaignRuntime256(createGroupCampaignGeometry256(w),new GroupCaravanPhysical256());run.bootstrap(w);return run;};
const preparing=(w:World):PreparingGroup|undefined=>w.worldGroups?.groups.map(r=>r.state).find((g):g is PreparingGroup=>'manifest'in g);
function stepUntil(w:World,rt:GroupCampaignRuntime256,done:()=>boolean,each?:()=>void){
 for(let i=0;i<3000&&!done();i++){each?.();stepWorld(w,1,undefined,rt);}
 expect(done()).toBe(true);
}
function depart(w:World,load:Load){
 const sources=load.map(([,item,quantity])=>({pileId:w.piles.find(p=>p.item===item)!.id,quantity}));
 const start=applyCommand(w,{type:'group-start',originMapId:0,memberIds:w.pawns.map(p=>p.id),animalIds:[],sources,destination:52});
 expect(start.ok,start.reason).toBe(true);
 let rt=runtime(w),departed=false;
 for(let i=0;i<12000&&!departed;i++){stepWorld(w,1,undefined,rt);departed=!preparing(w)&&!!w.worldGroups?.groups.length;if(i%500===0)rt=runtime(w);}
 expect(departed).toBe(true);
 const group=w.worldGroups!.groups[0]!.state as {members:Pawn[];items:World['piles']};
 return {group,rt,held:(item:string)=>group.items.filter(p=>p.item===item).reduce((n,p)=>n+p.quantity,0)};
}

test.each([584,SCHEMA_VERSION])('ambrosia carried by a caravan is never eaten as food (canAutoSelectAsFoodForCaravan false) at %i',version=>{
 const load=[['food','survival-meal',1],['drug','ambrosia',4]] as const;
 const w=camp(version,load),{group,rt,held}=depart(w,load);
 for(const p of group.members)p.hunger=10;
 for(let i=0;i<600;i++)stepWorld(w,1,undefined,rt);
 expect(held('ambrosia')).toBe(4);if(version===SCHEMA_VERSION)expect(validateWorld(w)).toEqual([]);
},300_000);

test('eggs and chocolate are caravan food from 585 only',()=>{
 const load=[['food','chicken-egg-unfertilized',6],['food','chocolate',4]] as const;
 for(const version of [584,SCHEMA_VERSION]){
  const w=camp(version,load),items=new Set(groupSourceChoices(w).map(c=>c.pile.item));
  expect(items.has('chicken-egg-unfertilized')).toBe(version>584);expect(items.has('chocolate')).toBe(version>584);
 }
});

test('a hungry member eats as TryGetBestFood: simple meal, then eggs, chocolate only when starving, with its joy',()=>{
 const load=[['food','simple-meal',1],['food','chicken-egg-unfertilized',8],['food','chicken-egg-fertilized',2],['food','chocolate',4]] as const;
 const w=camp(SCHEMA_VERSION,load),{group,rt,held}=depart(w,load);
 const [a]=group.members;const others=group.members.slice(1);
 for(const p of others)p.hunger=100;
 a!.hunger=10;stepUntil(w,rt,()=>held('simple-meal')===0);
 expect(held('chicken-egg-unfertilized')).toBe(8);expect(held('chocolate')).toBe(4);
 a!.hunger=10;stepUntil(w,rt,()=>held('chicken-egg-unfertilized')<8);
 expect(held('chocolate')).toBe(4);expect(held('chicken-egg-fertilized')).toBe(2);
 // The member eats every unfertilized egg; prepared hunger keeps it hungry
 // but never starving: desperate-only food stays in the packs.
 stepUntil(w,rt,()=>held('chicken-egg-unfertilized')===0,()=>{for(const p of others)p.hunger=100;if(a!.hunger>20)a!.hunger=10;});
 for(let i=0;i<300;i++){for(const p of others)p.hunger=100;a!.hunger=10;stepWorld(w,1,undefined,rt);}
 expect(held('chocolate')+held('chicken-egg-fertilized')).toBe(6);
 // Starving (prepared food level 0): DesperateOnly food is eaten. The
 // perishable fertilized egg outscores chocolate by its rot urgency, then
 // chocolate gives its gluttonous joy.
 const starve=()=>{for(const p of others)p.hunger=100;if(a!.hunger>5)a!.hunger=0;};
 stepUntil(w,rt,()=>held('chicken-egg-fertilized')===0,starve);
 expect(held('chocolate')).toBe(4);
 a!.recreation.level=10;stepUntil(w,rt,()=>held('chocolate')<4,starve);
 expect(a!.recreation.level).toBeGreaterThan(10);
 expect(validateWorld(w)).toEqual([]);
 const copy=deserializeWorld(serializeWorld(w));expect(serializeWorld(copy)).toBe(serializeWorld(w));
},600_000);

test('a colonist unloads every carried good from 585 (group-unload)',()=>{
 for(const version of [584,SCHEMA_VERSION]){
  const w=camp(version,[]),p=w.pawns[0]!;
  addMaterial(w,'dye',2,{type:'inventory',pawnId:p.id},'dye');
  const r=applyCommand(w,{type:'group-unload',originMapId:0,memberIds:[p.id]});
  expect(r.ok,r.reason).toBe(version>584);
 }
});
