import {expect,test} from 'vitest';
import {materializeStartingPackedPossession514,newStartingPackedFurniture514,startingFurnitureStuffs514,validStartingPackedReceipts514,STARTING_FURNITURE_STUFF_514} from '../src/sim/starting-packed-content-514.ts';
import {validatePackedFurnitureRecords} from '../src/sim/furniture-transfer-save.ts';
import {validatePower} from '../src/sim/power-save.ts';
import {CORE_STARTING_ARRIVAL_PROFILE_256,type CoreStartingPod256} from '../src/sim/starting-pod-state-256.ts';
import {prepareStartingPodDischarge256} from '../src/sim/starting-pod-discharge-256.ts';
import {validCoreStartingArrivalShape256} from '../src/sim/starting-pod-save-256.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {generateWorld} from '../src/sim/generation.ts';
import {initializeDeclaredFixtureTick297} from './scenarios/initial-core-clock-v492.ts';
import {applyMaterialPermission256} from '../src/sim/material-permission-256.ts';
import type {World} from '../src/sim/types.ts';
import type {PackedFurniture} from '../src/sim/furniture-rules.ts';

test('all five Core starting furniture definitions create distinct wrapper and inner, with stuff before MakeThing and no quality draw',()=>{
 expect(STARTING_FURNITURE_STUFF_514).toEqual(['silver','gold','steel','plasteel','wood','uranium','jade','sandstone-blocks','granite-blocks','limestone-blocks','slate-blocks','marble-blocks']);
 for(const def of ['Urn','PlantPot','SunLamp','GameOfUrBoard','Telescope']){
  const allowed=startingFurnitureStuffs514(def);
  for(let index=0;index<(allowed?.length??1);index++){
   const calls:number[][]=[],world={schemaVersion:514,nextId:23};
   const made=materializeStartingPackedPossession514(world,{def,count:1},8,{integer(min,max){expect(world.nextId).toBe(23);calls.push([min,max]);return index;}})!;
   expect(calls).toEqual(allowed?[[0,allowed.length]]:[]);expect(world.nextId).toBe(25);
   expect(made.receipt).toEqual({def,count:1,pawnId:8,innerId514:23,id:24,...allowed?{stuff514:allowed[index]}:{}});
   expect(made.packed).toMatchObject({minifiedId514:24,forbidden514:true,building:{id:23,material:allowed?.[index]??'steel'}});
   expect(made.packed.building.quality).toBe(def==='PlantPot'||def==='GameOfUrBoard'?'normal':undefined);
   expect(validStartingPackedReceipts514([made.receipt],514)).toBe(true);
   expect(validStartingPackedReceipts514([made.receipt],513)).toBe(false);
   const pack:PackedFurniture={...made.packed,owner:{type:'ground',x:3,z:4}},context={width:32,height:32,tick:0,nextId:25};
   expect(validatePackedFurnitureRecords([pack],context,514,new Set())).toEqual([]);
   expect(validatePower({tick:0},514,undefined,undefined,[pack])).toEqual([]);
   expect(newStartingPackedFurniture514(made.receipt,31,514)).toEqual({...made.packed,owner:{type:'starting-pod',podId:31}});
  }
 }
 const old={schemaVersion:513,nextId:23};expect(materializeStartingPackedPossession514(old,{def:'Urn',count:1},8,{integer(){throw Error('Historical birth has no furniture');}})).toBeUndefined();expect(old.nextId).toBe(23);
});

test('packed receipts reject aliases, impossible material, extra fields and accessors without reading them',()=>{
 const row={def:'Urn',count:1,pawnId:8,innerId514:23,id:24,stuff514:'steel'};
 for(const bad of [{...row,id:23},{...row,innerId514:8},{...row,count:2},{...row,stuff514:'wood'},{...row,def:'Telescope'},{...row,extra:1}])expect(validStartingPackedReceipts514([bad],514)).toBe(false);
 expect(validStartingPackedReceipts514([row,row],514)).toBe(false);expect(validStartingPackedReceipts514(Array(1),514)).toBe(false);
 let reads=0;const accessor={...row};Object.defineProperty(accessor,'stuff514',{enumerable:true,get(){reads++;return 'steel';}});
 expect(validStartingPackedReceipts514([accessor],514)).toBe(false);expect(reads).toBe(0);
 const pack={...newStartingPackedFurniture514(row as Parameters<typeof newStartingPackedFurniture514>[0],31,514)!,owner:{type:'ground' as const,x:1,z:1}};
 expect(validatePackedFurnitureRecords([pack],{width:32,height:32,tick:0,nextId:25},514,new Set([24]))).toContain('Invalid minified furniture identity.');
 expect(validatePackedFurnitureRecords([pack],{width:32,height:32,tick:0,nextId:25},513,new Set())).toContain('Invalid minified furniture identity.');
});

function openingFixture(){
 const w=generateWorld(514,32,32);w.resources=[];w.structures=[];w.jobs=[];w.piles=[];w.pawns=[];w.packed=[];
 w.tiles=w.tiles.map(()=>({terrain:'soil-natural'}));w.site={revision:3} as World['site'];w.exploration={revision:1};initializeDeclaredFixtureTick297(w,32);
 const pawn=startingPawn(w.nextId++,'Camille',16,16,0,65),made=materializeStartingPackedPossession514(w,{def:'PlantPot',count:1},pawn.id,{integer(){return 2;}})!;
 const id=w.nextId++,skyfallerId=w.nextId++;made.packed.owner.podId=id;
 const pod:CoreStartingPod256={id,skyfallerId,cell:{x:16,z:16},pawn,items:[],animals:[],order:[{kind:'human',id:pawn.id},{kind:'packed',id:made.receipt.id}],packed514:[made.packed],receiptsPacked514:[made.receipt],phase:'landed',fallCore:200,remainingCore:0,ageCore:111,roofHit:true};
 const arrival={profile:CORE_STARTING_ARRIVAL_PROFILE_256,phase:'landed' as const,start:0 as const,landAt:20,openAt:32,personalTick:0 as const,atCore:320,pods:[pod],openedCells:[]};w.startingArrival=arrival;return {w,pod,arrival,made};
}
test('real capsule opening transfers the same packed owner and inner without RNG or replacement, and preserves permission',()=>{
 const {w,pod,arrival,made}=openingFixture(),pack=made.packed,inner=pack.building,before=JSON.stringify(pack),rng=w.rng;
 const plan=prepareStartingPodDischarge256(w,arrival,pod);expect(plan.status).toBe('ready');expect(JSON.stringify(pack)).toBe(before);
 if(plan.status!=='ready')throw Error(plan.reason);plan.commit();
 expect(w.packed[0]).toBe(pack);expect(w.packed[0].building).toBe(inner);expect(w.packed[0]).toMatchObject({minifiedId514:made.receipt.id,forbidden514:true,owner:{type:'ground'}});
 expect(w.rng).toBe(rng);expect(w.pawns).toContain(pod.pawn);expect(arrival.pods).toEqual([]);
 expect(validatePackedFurnitureRecords(w.packed,w,514,new Set())).toEqual([]);
 const restored=JSON.parse(JSON.stringify(w.packed)) as PackedFurniture[];expect(validatePackedFurnitureRecords(restored,w,514,new Set())).toEqual([]);expect(restored).toEqual(w.packed);
 expect(applyMaterialPermission256(w,{type:'material-forbid',pileId:made.receipt.id,forbidden:false})).toEqual({ok:true});expect(pack).not.toHaveProperty('forbidden514');
});
test('opening refuses a stale package destination before moving any original',()=>{
 const {w,pod,arrival,made}=openingFixture(),before=JSON.stringify(made.packed),plan=prepareStartingPodDischarge256(w,arrival,pod);
 if(plan.status!=='ready')throw Error(plan.reason);
 w.packed.push({building:{...made.packed.building,id:w.nextId++},owner:{type:'ground',x:17,z:16}});
 expect(plan.current()).toBe(false);expect(()=>plan.commit()).toThrow('stale');expect(JSON.stringify(made.packed)).toBe(before);expect(arrival.pods).toContain(pod);
});
test('the starting-arrival header rejects packed records before 514 and requires their receipt pair',()=>{
 const {pod}=openingFixture(),incoming={...pod,phase:'incoming',ageCore:0,remainingCore:200,roofHit:false};
 const arrival={profile:CORE_STARTING_ARRIVAL_PROFILE_256,phase:'incoming',start:0,landAt:20,openAt:32,personalTick:0,atCore:0,pods:[incoming],openedCells:[]};
 const w={tick:0,width:32,height:32,scenario:{id:'rich-explorer',revision:1}} as Parameters<typeof validCoreStartingArrivalShape256>[2];
 expect(validCoreStartingArrivalShape256(arrival,514,w)).toBe(true);expect(validCoreStartingArrivalShape256(arrival,513,w)).toBe(false);
 expect(validCoreStartingArrivalShape256({...arrival,pods:[{...incoming,receiptsPacked514:undefined}]},514,w)).toBe(false);
});
