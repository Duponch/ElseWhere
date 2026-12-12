import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {medicalCamp} from './scenarios/health.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {groupSourceChoices} from '../src/sim/group-authority.ts';
import {regularGroupFreightItem258} from '../src/sim/group-freight-contract-258.ts';
import {overdoseHold584,scheduledCoreDrugDue584} from '../src/sim/caravan-drugs-584.ts';
import {ingestPenoxycyline337} from '../src/sim/penoxycyline-intake-337.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type Pawn,type World} from '../src/sim/types.ts';
import type {PreparingGroup} from '../src/sim/group-capture.ts';
import type {BeerPolicy265} from '../src/sim/alcohol-policy-265.ts';
import type {MedicalRecord} from '../src/sim/injury-types.ts';

// Declared preparation: a 48² camp of three colonists, one of them addicted
// to luciferium, with the colony's drugs, dye and a mortar shell on the ground
// in the home area. Formation, departure and travel are the real commands
// and the real engine.
const f=Math.fround;
function camp(version:number){
 const w=deconstructionCamp(3,48);initialWorldRegistry(w);(w as {schemaVersion:number}).schemaVersion=version;
 const [a,b,c]=w.pawns;Object.assign(a!,{x:20,z:24});Object.assign(b!,{x:24,z:28});Object.assign(c!,{x:28,z:24});
 for(const p of w.pawns){p.path=[];p.state='idle';delete p.motion;}
 addMaterial(w,'food',6,{type:'ground',x:24,z:24},'survival-meal');
 addMaterial(w,'drug',4,{type:'ground',x:23,z:24},'luciferium');
 addMaterial(w,'drug',2,{type:'ground',x:25,z:24},'penoxycyline');
 addMaterial(w,'dye',3,{type:'ground',x:24,z:23},'dye');
 addMaterial(w,'shell',1,{type:'ground',x:24,z:25},'shell-high-explosive');
 expect(applyCommand(w,{type:'planet-adopt'}).ok).toBe(true);
 expect(applyCommand(w,{type:'area',action:'home',from:{x:22,z:22},to:{x:26,z:26}}).ok).toBe(true);
 a!.health=createMedicalRecord(w.tick);a!.health.drugs395={addictions:{luciferium:{severity:f(.5),need:f(.8)}}};
 const pile=(item:string)=>w.piles.find(p=>p.item===item)!;
 return {w,ids:w.pawns.map(p=>p.id),pile};
}
const runtime=(w:World)=>{const run=new GroupCampaignRuntime256(createGroupCampaignGeometry256(w),new GroupCaravanPhysical256());run.bootstrap(w);return run;};
const preparing=(w:World):PreparingGroup|undefined=>w.worldGroups?.groups.map(r=>r.state).find((g):g is PreparingGroup=>'manifest'in g);
const sources=(f:ReturnType<typeof camp>)=>[['survival-meal',3],['luciferium',4],['penoxycyline',2],['dye',3],['shell-high-explosive',1]].map(([item,quantity])=>({pileId:f.pile(item as string).id,quantity:quantity as number}));

test('Core caravans load every haulable item: drugs, dye, shells, artifacts and neurotrainers from 584',()=>{
 for(const item of ['luciferium','go-juice','ambrosia','penoxycyline','dye','shell-high-explosive','psychic-soothe-pulser','neurotrainer-shooting'] as const){
  expect(regularGroupFreightItem258(item,SCHEMA_VERSION),item).toBe(true);
  expect(regularGroupFreightItem258(item,583),item).toBe(false);
 }
 const now=camp(SCHEMA_VERSION),old=camp(583);
 const offered=(w:World)=>new Set(groupSourceChoices(w).map(c=>c.pile.item));
 expect([...offered(now.w)]).toEqual(expect.arrayContaining(['luciferium','penoxycyline','dye','shell-high-explosive']));
 expect(offered(old.w).has('luciferium')).toBe(false);
 expect(applyCommand(old.w,{type:'group-start',originMapId:0,memberIds:old.ids,animalIds:[],sources:sources(old),destination:52}).ok).toBe(false);
},120_000);

test('a luciferium addict takes the caravan luciferium on the road, the penoxycyline schedule is kept, saves stay valid',()=>{
 const fx=camp(SCHEMA_VERSION),w=fx.w;
 expect(applyCommand(w,{type:'drug-policy-create',name:'Pénoxycyline'}).ok).toBe(true);
 const policy=w.drugPolicies!.at(-1)!;
 expect(applyCommand(w,{type:'drug-policy-update',policyId:policy.id,penoxycyline337:{allowScheduled:true,daysFrequency:1,onlyIfMoodBelow:1,onlyIfJoyBelow:1}}).ok).toBe(true);
 const b=w.pawns.find(p=>p.id===fx.ids[1])!;
 expect(applyCommand(w,{type:'drug-policy-assign',pawnId:b.id,policyId:policy.id}).ok).toBe(true);
 const start=applyCommand(w,{type:'group-start',originMapId:0,memberIds:fx.ids,animalIds:[],sources:sources(fx),destination:52});
 expect(start.ok,start.reason).toBe(true);
 let rt=runtime(w),departed=false;
 for(let i=0;i<12000&&!departed;i++){stepWorld(w,1,undefined,rt);departed=!preparing(w)&&!!w.worldGroups?.groups.length;if(i%500===0)rt=runtime(w);}
 expect(departed).toBe(true);
 const group=w.worldGroups!.groups[0]!.state as {members:Pawn[];items:World['piles']};
 const held=(item:string)=>group.items.filter(p=>p.item===item).reduce((n,p)=>n+p.quantity,0);
 expect(held('dye')).toBe(3);expect(held('shell-high-explosive')).toBe(1);expect(held('luciferium')).toBe(4);
 // The penoxycyline schedule had a first dose due: the caravan took it.
 const member=(id:number)=>group.members.find(p=>p.id===id)!;
 for(let i=0;i<300&&held('penoxycyline')===2;i++)stepWorld(w,1,undefined,rt);
 expect(held('penoxycyline')).toBe(1);
 expect(member(b.id).health?.penoxycyline337).toBeDefined();
 // Penoxycyline is not addictive: CompDrug.PostIngested gives it no overdose.
 expect(member(b.id).health?.drugs395?.overdose??0).toBe(0);
 // Prepared checkpoint: the addict's need falls into desire on the road.
 const addict=member(fx.ids[0]!);addict.health!.drugs395!.addictions!.luciferium!.need=f(.05);
 for(let i=0;i<300&&held('luciferium')===4;i++)stepWorld(w,1,undefined,rt);
 expect(held('luciferium')).toBe(3);
 expect(addict.health!.drugs395!.addictions!.luciferium!.need).toBeGreaterThan(.5);
 expect(validateWorld(w)).toEqual([]);
 const back=deserializeWorld(serializeWorld(w));
 expect(validateWorld(back)).toEqual([]);
},600_000);

test('scheduled drugs: a teetotaler still takes luciferium, an overdose above 0.5 holds hard drugs for 1250 ticks',()=>{
 const p={id:3,traits:['teetotaler'],mood:50,recreation:{level:50},schedule:Array(24).fill('anything')} as unknown as Pawn;
 const e:BeerPolicy265={allowedForAddiction:true,allowedForJoy:false,allowScheduled:true,daysFrequency:1,onlyIfMoodBelow:1,onlyIfJoyBelow:1,takeToInventory:0};
 expect(scheduledCoreDrugDue584(p,'luciferium',e,600_000,12,false)).toBe(true);
 expect(scheduledCoreDrugDue584(p,'go-juice',e,600_000,12,false)).toBe(false);
 const state={overdose:f(.6),taken:{'go-juice':{lastTakenCore:599_000,timesTaken:1,day:9}}};
 const record=(drugs395:MedicalRecord['drugs395'],extra:Partial<MedicalRecord>={})=>({tick:60_000,drugs395,...extra}) as MedicalRecord;
 expect(overdoseHold584(record(state),'yayo',600_000)).toBe(true);
 expect(overdoseHold584(record(state),'yayo',600_250)).toBe(false);
 expect(overdoseHold584(record(state),'smokeleaf-joint',600_000)).toBe(false);
 expect(overdoseHold584(record({...state,overdose:f(.4)}),'yayo',600_000)).toBe(false);
 // A penoxycyline dose counts as the last overdose-capable drug (LastTicksWhenTakenDrugWhichCanCauseOverdose).
 const dosed=record({...state,taken:{}},{penoxycyline337:{lastDoseCore:599_500,dosesToday:1,untilCore:700_000}});
 expect(overdoseHold584(dosed,'yayo',600_000)).toBe(true);expect(overdoseHold584(dosed,'yayo',600_750)).toBe(false);
});

test('penoxycyline never gives an overdose: not addictive, CompDrug.PostIngested skips it',()=>{
 for(const version of [SCHEMA_VERSION,583]){
  const w=medicalCamp();(w as {schemaVersion:number}).schemaVersion=version;const p=w.pawns[0]!;
  p.health=createMedicalRecord(w.tick);const rng=w.rng;ingestPenoxycyline337(w,p);
  expect(p.health.drugs395?.overdose).toBeUndefined();expect(w.rng).toBe(rng);
 }
});
