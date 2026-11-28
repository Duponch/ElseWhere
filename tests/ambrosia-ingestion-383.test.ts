import {expect,test} from 'vitest';
import {medicalCamp} from './scenarios/health';
import {fixtureBuilding} from './scenarios/deconstruction';
import {applyCommand,stepWorld} from '../src/sim/engine';
import {addMaterial,refreshStock} from '../src/sim/materials';
import {ambrosiaPolicyOf383,initialDrugPolicies265,validDrugPolicyRegistry265} from '../src/sim/alcohol-policy-265';
import {ingestAmbrosiaDose383,validAmbrosiaClinical382,advanceAmbrosiaClinical382,ambrosiaWithdrawalThought383,activeAmbrosiaHediffs383} from '../src/sim/ambrosia-clinical-382';
import {chemicalPiles383,withPileIndexScope,assignPileOwner} from '../src/sim/pile-index';
import {createMedicalRecord} from '../src/sim/injury-state';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots';
import {registeredMapPresentation} from '../src/sim/world-map-presentation';
import {scheduledAmbrosiaDue383} from '../src/sim/ambrosia-ingestion-383';
import {groupPawnInterval256} from '../src/sim/group-core-cadence-256';
import type {World} from '../src/sim/types';
import {prepareAmbrosiaSprout383,resolveSelectedAmbrosiaSprout383} from '../src/sim/ambrosia-sprout-383';
import {createWildPlantResource256} from '../src/sim/wild-plant-acquisition-v256';
import {reorganizationCamp256} from './helpers/group-reorganization-v256';
import {openGroupReorganization} from '../src/sim/group-reorganization-balance';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256';
import {freshRot} from '../src/sim/food-preservation';
import {captureGroupMass} from '../src/sim/group-capture';
import {serializeCampaign} from '../src/sim/serialization';
import {createScenarioWorld} from '../src/sim/new-game';
import {planetTile} from '../src/sim/planet-geography-256';
import {planetCostContext,planetEdgeCost} from '../src/sim/planet-navigation';

function scene(){
 const w=medicalCamp(),p=w.pawns[0]!;w.piles=[];w.drugPolicies=initialDrugPolicies265(w.schemaVersion);w.nextDrugPolicyId=5;
 Object.assign(p,{x:3,z:5,hunger:80,rest:80,drugPolicyId:1});
 fixtureBuilding(w,'stool',13,5);addMaterial(w,'drug',5,{type:'ground',x:12,z:5},'ambrosia');refreshStock(w);
 return {w,p,fruit:w.piles.find(q=>q.item==='ambrosia')!};
}
function until(w:World,done:()=>boolean,max=500){for(let i=0;i<max&&!done();i++)stepWorld(w);expect(done()).toBe(true);}
function exact(w:World){expect(validateWorld(w)).toEqual([]);const s=serializeWorld(w);expect(serializeWorld(deserializeWorld(s))).toBe(s);}
function published(w:World,encoder:SnapshotEncoder,decoder:SnapshotDecoder,seq:number,checkpoint=false){
 const real=w.worldMaps?registeredMapPresentation(w):w,decoded=decoder.adopt(structuredClone(encoder.encode(w,0,seq,checkpoint)));
 expect(decoded.status,decoded.status==='resync'?decoded.reason:undefined).toBe('applied');if(decoded.status==='applied')expect(decoded.world).toEqual(real);
}

test('ordered fruit is a real reserved unit: walk, split, chew at the 80 Core tick rate, preserve full and delta checkpoints',()=>{
 const {w,p,fruit}=scene(),encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
 exact(w);published(w,encoder,decoder,0,true);
 expect(applyCommand(w,{type:'order-consume',pawnId:p.id,pileId:fruit.id,queue:false}).ok).toBe(true);
 expect(p.need).toMatchObject({kind:'eat',ambrosiaReason383:'ordered',forced:true,phase:'pickup',quantity:1});
 expect(fruit.quantity).toBe(5);expect(p.health?.ambrosia382).toBeUndefined();exact(w);published(w,encoder,decoder,1);
 until(w,()=>p.need?.kind==='eat'&&p.need.phase==='ingest');
 expect(p.need).toMatchObject({phase:'ingest',quantity:1,progress:0});expect(fruit.quantity).toBe(4);expect(p.health?.ambrosia382).toBeUndefined();
 exact(w);published(w,encoder,decoder,2);
 const fork=deserializeWorld(serializeWorld(w)),start=w.tick;
 until(w,()=>!!p.health?.ambrosia382?.take383);stepWorld(fork,w.tick-start);
 expect(serializeWorld(fork)).toBe(serializeWorld(w));
 expect(p.health?.ambrosia382).toMatchObject({high:{severity:.5},tolerance:{severity:Math.fround(.032)},take383:{timesTaken:1}});
 expect(p.health?.ambrosia382?.addiction).toBeUndefined();expect(w.piles.filter(q=>q.item==='ambrosia').reduce((n,q)=>n+q.quantity,0)).toBe(4);
 expect(p.orders.active).toBe(null);exact(w);published(w,encoder,decoder,3);
});

test('ambrosia schedules are independent of beer and restock from the real remainder before eating',()=>{
 const {w,p,fruit}=scene();const a=ambrosiaPolicyOf383(w.drugPolicies![0]!);
 expect(a).toMatchObject({allowedForJoy:false,allowedForAddiction:true,allowScheduled:false});
 expect(applyCommand(w,{type:'drug-policy-update',policyId:1,ambrosia383:{...a,allowScheduled:true,takeToInventory:2}}).ok).toBe(true);
 expect(w.drugPolicies![0]!.beer.allowScheduled).toBe(false);expect(validDrugPolicyRegistry265(w.drugPolicies,w.nextDrugPolicyId,382)).toBe(false);
 until(w,()=>p.need?.kind==='eat');expect(p.need).toMatchObject({ambrosiaReason383:'scheduled',quantity:1});
 until(w,()=>p.need?.kind==='eat'&&p.need.phase==='ingest');
 expect(fruit.quantity).toBe(2);expect(w.piles.filter(q=>q.item==='ambrosia'&&q.owner.type==='inventory').reduce((n,q)=>n+q.quantity,0)).toBe(2);
 exact(w);until(w,()=>!!p.health?.ambrosia382?.take383);exact(w);
 expect(w.piles.filter(q=>q.item==='ambrosia').reduce((n,q)=>n+q.quantity,0)).toBe(4);
 expect(scheduledAmbrosiaDue383(p,ambrosiaPolicyOf383(w.drugPolicies![0]!),w.tick*10,12)).toBe(false);
});

test('an unscheduled inventory policy transfers actual units without inventing a dose',()=>{
 const {w,p}=scene(),policy=ambrosiaPolicyOf383(w.drugPolicies![0]!);
 expect(applyCommand(w,{type:'drug-policy-update',policyId:1,ambrosia383:{...policy,takeToInventory:3}}).ok).toBe(true);
 until(w,()=>p.need?.kind==='eat');expect(p.need).toMatchObject({ambrosiaReason383:'inventory',quantity:3});exact(w);
 until(w,()=>w.piles.some(q=>q.item==='ambrosia'&&q.owner.type==='inventory'));expect(p.health?.ambrosia382).toBeUndefined();
 expect(w.piles.filter(q=>q.item==='ambrosia').reduce((n,q)=>n+q.quantity,0)).toBe(5);exact(w);
});

test('Core tolerance, dependence and chemical need have their own clocks and no retroactive draw',()=>{
 const {w,p}=scene(),h=createMedicalRecord(w.tick);p.health=h;
 let count=0;expect(ingestAmbrosiaDose383(h,1,w.tick*10,()=>{count++;return 0;})).toBe(false);
 expect(count).toBe(1);expect(h.ambrosia382?.tolerance?.severity).toBe(Math.fround(.032));
 h.ambrosia382!.tolerance!.severity=Math.fround(.2);h.ambrosia382!.high!.severity=Math.fround(.2);
 expect(ingestAmbrosiaDose383(h,1,w.tick*10,()=>0)).toBe(true);
 expect(h.ambrosia382!.addiction).toMatchObject({severity:.5,need:1,ageCore:0,bornAtCore:w.tick*10});
 expect(h.ambrosia382!.high!.severity).toBe(Math.fround(Math.fround(.2)+Math.fround(.5*Math.fround(1-.75*Math.fround(.2)))));
 h.ambrosia382!.addiction!.need=0;expect(ambrosiaWithdrawalThought383(p)?.offset).toBe(-10);
 const addiction=h.ambrosia382!.addiction!;addiction.need=Math.fround(.2);let tick=w.tick*10+1;while(!groupPawnInterval256(p.id,tick,150,1))tick++;
 advanceAmbrosiaClinical382(h,p.id,tick,true);expect(addiction.need).toBe(Math.fround(.2));
 advanceAmbrosiaClinical382(h,p.id,tick);expect(addiction.need).toBe(Math.fround(Math.fround(.2)-Math.fround(Math.fround(.5/60000)*150)));
 expect(validAmbrosiaClinical382(h,382,true)).toBe(false);expect(validAmbrosiaClinical382(h,383,true)).toBe(true);
 delete h.ambrosia382!.high;delete h.ambrosia382!.tolerance;delete h.ambrosia382!.addiction;expect(activeAmbrosiaHediffs383(h)).toBe(false);expect(h.ambrosia382!.take383).toBeDefined();
});

test('chemical source directory uses the actual pile identities, including unmarked public fixture replacement',()=>{
 const {w,p,fruit}=scene();expect(chemicalPiles383(w,'ambrosia')).toEqual([fruit]);
 withPileIndexScope(()=>{expect(chemicalPiles383(w,'ambrosia')).toEqual([fruit]);assignPileOwner(fruit,{type:'inventory',pawnId:p.id});expect(chemicalPiles383(w,'ambrosia')[0]!.owner).toEqual({type:'inventory',pawnId:p.id});});
 const copy={...fruit,id:w.nextId++};w.piles[w.piles.indexOf(fruit)]=copy;
 expect(chemicalPiles383(w,'ambrosia')[0]).toBe(copy);withPileIndexScope(()=>expect(chemicalPiles383(w,'ambrosia')[0]).toBe(copy));
});

test('native Misc incident sprouts a unique real grove, replaces only preexisting fast wild plants and survives save',()=>{
 const w=createScenarioWorld(42,32,'crashlanded',{hilliness:'small-hills',biome:'temperate-forest'});w.resources=[];w.tiles=w.tiles.map(()=>({terrain:'grass'}));
 // All possible grove cells already contain a fast wild plant. The incident
 // must remove their physical old IDs, not superpose new ones.
 const candidates=prepareAmbrosiaSprout383(w)!.candidates;
 for(let i=0;i<candidates.length;i++)if(candidates[i])w.resources.push(createWildPlantResource256(w,w.nextId++,i%w.width,Math.floor(i/w.width),'grass',.5,true)!);
 if(w.flora?.revision===1)w.flora.capacity=w.resources.length;
 expect(prepareAmbrosiaSprout383(w)?.roots.length).toBeGreaterThan(0);
 const before=w.resources.length,nextId=w.nextId;expect(resolveSelectedAmbrosiaSprout383(w,72414)).toBe(true);
 const sprouts=w.resources.filter(p=>p.species==='ambrosia');expect(sprouts.length).toBeGreaterThanOrEqual(10);expect(sprouts.length).toBeLessThanOrEqual(20);
 expect(w.resources.length).toBe(before);expect(w.nextId).toBe(nextId+sprouts.length);
 expect(new Set(sprouts.map(p=>p.z*w.width+p.x)).size).toBe(sprouts.length);
 for(const p of sprouts){expect(p).toMatchObject({growth:Math.fround(.15),growthTick:w.tick,plantLife:{bornAt:w.tick}});expect(w.resources.filter(r=>r.x===p.x&&r.z===p.z)).toEqual([p]);}
 exact(w);const raw=serializeWorld(w);expect(resolveSelectedAmbrosiaSprout383({...w,tiles:w.tiles.map(t=>({...t,fogged:true}))},72414)).toBe(false);expect(serializeWorld(w)).toBe(raw);
});

test('actual caravan takes one fruit from another original carrier, charges 100 g and its inventory ledger, then reloads exactly',()=>{
 const {w,g,members}=reorganizationCamp256(true),[p,carrier]=members;
 p!.drugPolicyId=1;p!.health=createMedicalRecord(w.tick);p!.health.ambrosia382={addiction:{bornAtCore:w.tick*10,ageCore:0,severity:.5,need:0}};
 for(const person of members){person.hunger=100;person.rest=100;person.recreation.level=100;}
 const fruit={id:w.nextId++,item:'ambrosia' as const,kind:'drug' as const,quantity:2,owner:{type:'inventory' as const,pawnId:carrier!.id},...freshRot('ambrosia',w.tick)};
 g.items.push(fruit);g.reorganization=openGroupReorganization(g,w.worldGroups!.losses,w.tick,g.reorganization!.memberOrigins);
 const home=w.planet!.homeTile,from=planetTile(w.planet!,home)!.neighbours.find(id=>planetTile(w.planet!,id)?.biome!=='ocean')!,travelMass=captureGroupMass(g.members,g.items,true,w.schemaVersion,g.packed,g.animalOwners?.members)!,edge=planetEdgeCost(w.planet!,from,home,planetCostContext(w,travelMass))!;
 g.tile=from;g.destination=home;g.phase='travelling';g.route=[home];g.segment={from,to:home,totalCore:Math.fround(edge),remainingCore:0};g.paused=true;g.stop={kind:'paused'};
 const mass=()=>captureGroupMass(g.members,g.items,true,w.schemaVersion,g.packed,g.animalOwners?.members)!.grams;
 const before=mass(),save=serializeCampaign(w);expect(serializeCampaign(deserializeWorld(save))).toBe(save);
 const runtime=new GroupCampaignRuntime256(createGroupCampaignGeometry256(w),new GroupCaravanPhysical256());runtime.bootstrap(w);
 for(let i=0;i<45&&fruit.quantity===2;i++)stepWorld(w,1,undefined,runtime);
 expect(fruit.quantity).toBe(1);expect(fruit.owner.pawnId).toBe(carrier!.id);expect(p!.health!.ambrosia382!.take383).toBeDefined();expect(g.reorganization!.inventoryEffects?.ambrosia).toBe(-1);expect(mass()).toBe(before-100);
 const raw=serializeCampaign(w);expect(serializeCampaign(deserializeWorld(raw))).toBe(raw);
});
