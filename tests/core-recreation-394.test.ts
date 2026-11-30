import {expect,test} from 'vitest';
import {importHumanNeeds} from '../src/import/rimworld/import-human-state';
import {ImportNotes} from '../src/import/rimworld/notes';
import {parseXml} from '../src/import/rimworld/xml';
import type {ImportContext} from '../src/import/rimworld/convert';
import {chemicalJoyWeight394} from '../src/sim/recreation-ingestion-394';
import {newShelfStorage} from '../src/sim/shelf-storage';
import {addMaterial} from '../src/sim/materials';
import {RECREATION_KINDS} from '../src/sim/recreation-rules';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {stepWorld} from '../src/sim/engine';
import {orbitalWillTrade338} from '../src/sim/orbital-trade-338';
import {medicalCamp} from './scenarios/health';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema';

test('preserves Core telescope, culture and gluttony meters and rejects them in 393',()=>{
 const w=medicalCamp(),p=w.pawns[0]!,notes=new ImportNotes(),ctx={w,notes} as ImportContext;
 const old=JSON.parse(asOldSchema(serializeWorld(w),393));
 expect(serializeWorld(deserializeWorld(JSON.stringify(old)))).toBe(serializeWorld(numberOnlyWorld(old)));
 const values=[0,0,0,0,0,.58,.4,0,.2,0];
 const flags=[false,false,false,false,false,true,true,false,false,false];
 const list=(values:readonly unknown[])=>values.map(x=>`<li>${x===true?'True':x===false?'False':x}</li>`).join('');
 importHumanNeeds(ctx,p,parseXml(`<pawn><needs><needs><li><def>Joy</def><curLevel>.6</curLevel><tolerances><vals>${list(values)}</vals></tolerances><bored><vals>${list(flags)}</vals></bored></li></needs></needs></pawn>`));
 expect(p.recreation.tolerance.telescope).toBeCloseTo(58);
 expect(p.recreation.tolerance).toMatchObject({highCulture:40,gluttonous:20});
 expect(p.recreation.bored).toMatchObject({telescope:true,highCulture:true,gluttonous:false});
 expect(notes.summary('pawn-state')).toMatchObject({exact:1});
 const saved=serializeWorld(w);
 expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 const stamped=JSON.parse(asOldSchema(saved,393));
 expect(()=>deserializeWorld(JSON.stringify(stamped))).toThrow('Invalid version393 save');
});

function joyCamp(){
 const w=medicalCamp(),pawn=w.pawns[0]!;
 w.piles=[];pawn.schedule.fill('recreation');pawn.hunger=92;pawn.rest=100;pawn.recreation.level=50;
 for(const kind of RECREATION_KINDS){pawn.recreation.tolerance[kind]=70;pawn.recreation.bored[kind]=true;}
 return {w,pawn};
}

test.each(['ground','inventory'] as const)('takes real jelly for recreation from %s and gains eight points per unit on swallowing',owner=>{
 const {w,pawn}=joyCamp(),diet=w.foodPolicies.find(x=>x.id===pawn.foodPolicyId)!;
 if(!diet.allowed.includes('insect-jelly'))diet.allowed.push('insect-jelly');
 addMaterial(w,'food',4,owner==='ground'?{type:'ground',x:pawn.x,z:pawn.z}:{type:'inventory',pawnId:pawn.id},'insect-jelly');
 stepWorld(w);
 expect(pawn.need).toMatchObject({kind:'eat',quantity:2});
 expect(pawn.recreation.tolerance.gluttonous).toBeUndefined();
 expect(validateWorld(w)).toEqual([]);
 const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 for(let i=0;i<180&&pawn.recreation.tolerance.gluttonous===undefined;i++)stepWorld(w);
 expect(pawn.recreation.level).toBeGreaterThan(64);
 expect(pawn.recreation.tolerance.gluttonous).toBeCloseTo(10.4);
 expect(w.piles.filter(p=>p.item==='insect-jelly').reduce((n,p)=>n+p.quantity,0)).toBe(2);
 expect(validateWorld(w)).toEqual([]);
});

test.each(['floor','shelf'] as const)('uses the Core chemical giver weights and consumes an actual dose from %s',location=>{
 const {w,pawn}=joyCamp();
 for(const [trait,weight] of [[undefined,4],['teetotaler',0],['chemical-interest',8],['chemical-fascination',20]] as const){
  pawn.traits=trait?[trait]:[];
  expect(chemicalJoyWeight394(pawn)).toBe(weight);
 }
 const x=pawn.x+4,z=pawn.z;
 if(location==='shelf'){
  const id=w.nextId++;
  w.structures.push({id,kind:'small-shelf',x,z,orientation:0,footprint:'standard',material:'wood',
    shelf:newShelfStorage([w.nextId++],w.schemaVersion,'small-shelf')});
 }
 addMaterial(w,'beer',1,{type:'ground',x,z},'beer');
 stepWorld(w);expect(pawn.need).toMatchObject({kind:'eat',alcoholReason:'joy'});
 expect(validateWorld(w)).toEqual([]);
 expect(pawn.health?.alcohol).toBeUndefined();
 for(let i=0;i<170&&!pawn.health?.alcohol;i++)stepWorld(w);
 expect(pawn.health?.alcohol?.high).toBeGreaterThan(0);
 expect(w.piles.some(p=>p.item==='beer')).toBe(false);
});

test('native bulk merchants handle chocolate and the colony consumes a physical portion',()=>{
 expect(orbitalWillTrade338('bulk','chocolate','buy',394)).toBe(true);
 expect(orbitalWillTrade338('bulk','chocolate','buy',393)).toBe(false);
 expect(orbitalWillTrade338('exotic','chocolate','buy',394)).toBe(false);
 const {w,pawn}=joyCamp();
 addMaterial(w,'food',5,{type:'ground',x:pawn.x,z:pawn.z},'chocolate');
 stepWorld(w);expect(pawn.need).toMatchObject({kind:'eat',quantity:1});
 for(let i=0;i<170&&pawn.recreation.tolerance.gluttonous===undefined;i++)stepWorld(w);
 expect(pawn.recreation.tolerance.gluttonous).toBeCloseTo(6.5);
 expect(w.piles.filter(p=>p.item==='chocolate').reduce((n,p)=>n+p.quantity,0)).toBe(4);
});
