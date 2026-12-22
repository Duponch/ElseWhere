/** Schema 657: what a colonist keeps on it (JobGiver_PackFood,
 * JobGiver_TakeForInventoryStock, JobGiver_DropUnusedInventory, the "pick up"
 * menu and the gear tab's drop and ingest). Prepared scenes, real transitions. */
import {expect,test} from 'vitest';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {addMaterial,refreshStock} from '../src/sim/materials.ts';
import {queryOrderOptions} from '../src/sim/player-orders.ts';
import {carriedCount657,keepDrug657,storedEdible657,willIngestCarried657} from '../src/sim/personal-stock-657.ts';
import {coreDrugPolicyOf395,effectiveDrugPolicies265} from '../src/sim/alcohol-policy-265.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {ItemId} from '../src/sim/items.ts';
import type {Command,MaterialKind,MaterialPile,Pawn,World} from '../src/sim/types.ts';

const valid=(w:World)=>expect(validateWorld(w).join(' | ')).toBe('');
const ok=(w:World,c:Command)=>{const r=applyCommand(w,c);expect(r.ok,JSON.stringify(r)).toBe(true);valid(w);};
const refused=(w:World,c:Command)=>{const r=applyCommand(w,c);expect(r.ok).toBe(false);return r.ok?'':r.reason;};
const put=(w:World,kind:MaterialKind,item:ItemId,quantity:number,x:number,z:number):MaterialPile=>{const before=new Set(w.piles.map(p=>p.id));addMaterial(w,kind,quantity,{type:'ground',x,z},item);refreshStock(w);return w.piles.find(p=>!before.has(p.id))!;};
const give=(w:World,p:Pawn,kind:MaterialKind,item:ItemId,quantity:number):MaterialPile=>{const pile=put(w,kind,item,quantity,30,1);w.piles=w.piles.map(x=>x===pile?{...pile,owner:{type:'inventory',pawnId:p.id}}:x);refreshStock(w);return w.piles.find(x=>x.id===pile.id)!;};
const count=(w:World,p:Pawn,item:ItemId)=>carriedCount657(w,p.id,x=>x.item===item);
function until(w:World,done:()=>boolean,limit=400):void {
  for(let i=0;i<limit&&!done();i++){stepWorld(w);valid(w);}
  expect(done(),JSON.stringify({tick:w.tick,p:w.pawns.map(p=>({id:p.id,x:p.x,z:p.z,state:p.state,task:p.equipmentTask,need:p.need?.kind})),piles:w.piles.map(p=>[p.id,p.item,p.quantity,p.owner]),events:w.events.slice(-4)})).toBe(true);
}
/** One idle, fed colonist; a stockpile at (10..13, 10). */
function camp(hunger=90,tick=3000):{w:World;p:Pawn} {
  const w=medicalCamp(1,32,tick),p=w.pawns[0]!;Object.assign(p,{x:8,z:10,hunger});
  ok(w,{type:'area',action:'stockpile',from:{x:10,z:10},to:{x:13,z:10}});
  return {w,p};
}

test('an idle colonist above 60 % packs one meal when the stores hold 1.5 nutrition per colonist, and only one',()=>{
  const {w,p}=camp(),meals=put(w,'food','simple-meal',5,11,10);
  expect(storedEdible657(w)).toBe(450);
  until(w,()=>p.equipmentTask?.action==='stock657');
  expect(p.equipmentTask).toEqual({itemId:meals.id,action:'stock657',count:1,progress:0,automatic:true});expect(p.orders.active).toBeNull();
  const old=JSON.parse(asOldSchema(serializeWorld(w),656)) as World;expect(old.pawns[0]!.equipmentTask).toBeUndefined();
  until(w,()=>count(w,p,'simple-meal')===1);
  for(let i=0;i<200;i++)stepWorld(w);
  expect(count(w,p,'simple-meal')).toBe(1);valid(w);
  expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
});
test('no meal is packed below 60 %, with thin stores, from outside a store, beyond 20 cells or when a neighbour reserved it',()=>{
  const wait=(w:World)=>{for(let i=0;i<120;i++)stepWorld(w);return carriedCount657(w,w.pawns[0]!.id,()=>true);};
  const low=camp(55);put(low.w,'food','simple-meal',5,11,10);low.w.pawns[0]!.hunger=55;expect(wait(low.w)).toBe(0);
  const thin=camp();put(thin.w,'food','simple-meal',1,11,10);expect(wait(thin.w)).toBe(0);
  const loose=camp();put(loose.w,'food','simple-meal',5,8,14);expect(storedEdible657(loose.w)).toBe(0);expect(wait(loose.w)).toBe(0);
  const far=camp();put(far.w,'food','simple-meal',2,11,10);far.w.piles=far.w.piles.map(x=>({...x,forbidden:true as const}));put(far.w,'food','simple-meal',5,30,30);expect(wait(far.w)).toBe(0);
});
test('pemmican is packed up to one day of nutrition',()=>{
  const {w,p}=camp();put(w,'food','pemmican',75,11,10);
  until(w,()=>count(w,p,'pemmican')>0);expect(count(w,p,'pemmican')).toBe(20);
});
test('the chosen medicine is fetched up to its count, and looked for again later when none is left',()=>{
  const {w,p}=camp(50);
  ok(w,{type:'medicine-stock657',pawnId:p.id,item:'medicine',count:2});expect(p.personalStock657).toEqual({medicine:{item:'medicine',count:2}});
  for(let i=0;i<20;i++)stepWorld(w);
  const next=p.personalStock657!.nextCheckAt!;expect(next-w.tick).toBeGreaterThan(500);expect(next-w.tick).toBeLessThanOrEqual(900);valid(w);
  delete p.personalStock657!.nextCheckAt;put(w,'medicine','medicine',5,11,10);
  until(w,()=>count(w,p,'medicine')===2);
  for(let i=0;i<60;i++)stepWorld(w);expect(count(w,p,'medicine')).toBe(2);valid(w);
  expect(refused(w,{type:'medicine-stock657',pawnId:p.id,item:'medicine',count:4})).toContain('invalide');
  expect(JSON.parse(asOldSchema(serializeWorld(w),656)).pawns[0].personalStock657).toBeUndefined();
  ok(w,{type:'medicine-stock657',pawnId:p.id,item:'medicine',count:0});expect(p.personalStock657).toBeUndefined();
});
test('in the home area a colonist puts down raw food and drugs it has no reason to carry, keeps meals and medicine',()=>{
  const {w,p}=camp(50,20_000);give(w,p,'food','simple-meal',1);give(w,p,'food','rice',6);give(w,p,'medicine','medicine',1);give(w,p,'drug','yayo',2);give(w,p,'beer','beer',1);
  expect(keepDrug657(w,p,'yayo')).toBe(false);w.home=[];
  for(let i=0;i<20;i++)stepWorld(w);
  expect(count(w,p,'rice')+count(w,p,'yayo'),'outside the home area nothing falls').toBe(8);
  ok(w,{type:'area',action:'home',from:{x:0,z:0},to:{x:31,z:31}});
  until(w,()=>count(w,p,'rice')===0&&count(w,p,'yayo')===0,120);
  expect([count(w,p,'simple-meal'),count(w,p,'medicine')]).toEqual([1,1]);
  expect(w.piles.filter(x=>x.owner.type==='ground'&&(x.item==='rice'||x.item==='yayo')).reduce((n,x)=>n+x.quantity,0)).toBe(8);
});
test('a policy that asks to keep a drug has the colonist fetch it when none is left; a teetotaler never does, nor obeys an order to take it',()=>{
  const {w,p}=camp(50);w.drugPolicies=effectiveDrugPolicies265(w).map(x=>({...x,coreDrugs395:{...x.coreDrugs395,'go-juice':{...coreDrugPolicyOf395(x,'go-juice'),allowScheduled:false,takeToInventory:2}}}));w.nextDrugPolicyId??=1+Math.max(...w.drugPolicies.map(x=>x.id));valid(w);
  const pile=put(w,'drug','go-juice',5,11,10),order={type:'order-consume',pawnId:p.id,pileId:pile.id,queue:false} as const;
  p.traits=['teetotaler'];for(let i=0;i<120;i++)stepWorld(w);
  expect(count(w,p,'go-juice')).toBe(0);expect(refused(w,order)).toBe('Ce colon est abstinent.');
  delete p.traits;until(w,()=>count(w,p,'go-juice')===2);
  // Core JobGiver_MoveDrugsToInventory waits until nothing of it is carried.
  w.piles=w.piles.map(x=>x.owner.type==='inventory'?{...x,quantity:1}:x);refreshStock(w);
  for(let i=0;i<120;i++)stepWorld(w);expect(count(w,p,'go-juice')).toBe(1);valid(w);
});
test('the menu offers medicine and drugs at home, three of a group at most, with Core’s delay at contact',()=>{
  const {w,p}=camp(50),pile=put(w,'medicine','medicine',8,12,12);put(w,'wood','wood',20,12,14);
  const options=()=>queryOrderOptions(w,p.id,{x:12,z:12}).filter(o=>o.gesture633?.type==='order-pick-up657');
  expect(queryOrderOptions(w,p.id,{x:12,z:14}).some(o=>o.gesture633?.type==='order-pick-up657')).toBe(false);
  expect(options().map(o=>[o.enabled,o.pickUpTo657??null])).toEqual([[false,null],[true,3]]);expect(options()[0]!.reason).toContain('3 médicaments');
  expect(refused(w,{type:'order-pick-up657',pawnId:p.id,pileId:pile.id,count:4})).toContain('3 médicaments');
  pile.forbidden=true;ok(w,{type:'order-pick-up657',pawnId:p.id,pileId:pile.id,count:2});expect(pile.forbidden).toBeUndefined();
  expect(p.equipmentTask).toEqual({itemId:pile.id,action:'stock657',count:2,progress:0,duration:12});expect(p.orders.active).toBe('equipment');
  let worked=0;until(w,()=>{if(p.equipmentTask&&p.state==='working')worked++;return !p.equipmentTask;});
  expect(worked).toBe(11);expect(count(w,p,'medicine')).toBe(2);expect(w.piles.find(x=>x.id===pile.id)!.quantity).toBe(6);
  // One place is left in the group: a single line, one unit.
  expect(options().map(o=>[o.enabled,o.label])).toEqual([[true,'Ramasser Médicaments ×1']]);
  ok(w,{type:'order-pick-up657',pawnId:p.id,pileId:pile.id,count:1});until(w,()=>count(w,p,'medicine')===3);
  expect(options().map(o=>o.enabled)).toEqual([false]);
});
test('a drafted colonist picks up too and stays drafted',()=>{
  const {w,p}=camp(50),pile=put(w,'medicine','medicine',1,9,12);
  ok(w,{type:'draft',pawnIds:[p.id],enabled:true});ok(w,{type:'order-pick-up657',pawnId:p.id,pileId:pile.id,count:1});
  until(w,()=>count(w,p,'medicine')===1);expect(p.draft).toBeTruthy();
});
test('the gear tab drops one thing and has the colonist eat or take another from its inventory',()=>{
  const {w,p}=camp(50),meal=give(w,p,'food','simple-meal',2),yayo=give(w,p,'drug','yayo',2),wood=give(w,p,'medicine','medicine',2);
  expect([meal,yayo,wood].map(x=>willIngestCarried657(w,p,x))).toEqual([true,true,false]);
  ok(w,{type:'carried-drop657',pawnId:p.id,pileId:wood.id});expect(w.piles.find(x=>x.id===wood.id)!.owner.type).toBe('ground');
  const before=p.hunger;ok(w,{type:'order-ingest-carried657',pawnId:p.id,pileId:meal.id});expect(p.orders.active).toBe('consume');
  expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
  until(w,()=>!p.need&&p.hunger>before);expect(count(w,p,'simple-meal')).toBe(1);
  ok(w,{type:'order-ingest-carried657',pawnId:p.id,pileId:yayo.id});until(w,()=>!!p.health?.drugs395);expect(count(w,p,'yayo')).toBeLessThanOrEqual(1);
  p.traits=['teetotaler'];const beer=give(w,p,'beer','beer',1);
  expect(willIngestCarried657(w,p,beer)).toBe(false);expect(refused(w,{type:'order-ingest-carried657',pawnId:p.id,pileId:beer.id})).toContain('ne consommera pas');
});
test('a task of a past save is refused strictly below its schema',()=>{
  const {w,p}=camp();put(w,'food','simple-meal',5,11,10);until(w,()=>!!p.equipmentTask);
  const raw=JSON.parse(serializeWorld(w)) as World;raw.schemaVersion=656 as never;
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  expect(validateWorld(deserializeWorld(asOldSchema(serializeWorld(w),656)))).toEqual([]);
});
