import {readFileSync} from 'node:fs';
import {afterEach,expect,test,vi} from 'vitest';
import {captureDeveloperImport381} from '../src/import/rimworld/developer-test-import.ts';
import {runRwsImport,handleRwsImportRequest,type RwsImportWorkerMessage} from '../src/import/rimworld/import-job.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {developerResearchPlacement381,validDeveloperPlacements381} from '../src/sim/developer-import-381.ts';
import {deconstructionCamp,fixtureBuilding} from './scenarios/deconstruction.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {validateWorld,serializeWorld,deserializeWorld,serializeCampaignUnchecked,validateCampaignSchema380} from '../src/sim/serialization.ts';
import {newBatteryState} from '../src/sim/power-battery.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {reconcilePower} from '../src/sim/power.ts';
import {initializeHydroponicBasin} from '../src/sim/hydroponics.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {researchUnlocked,researchCost} from '../src/sim/research.ts';
import {pemmicanWorkshopV389} from './scenarios/pemmican-v389.ts';
import {newCookingBill} from '../src/sim/cooking-bills.ts';
import {productionResearchUnlocked} from '../src/sim/machining.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {startSimulationWorker} from '../src/bridge/simulation-runtime.ts';
import {setDevSession} from '../src/sim/dev-session.ts';
import type {Request,Response} from '../src/bridge/protocol.ts';
import type {Structure,World} from '../src/sim/types.ts';

afterEach(()=>{setDevSession(false,false);vi.restoreAllMocks();vi.unstubAllGlobals();});
function prepared(){
 const w=deconstructionCamp(),index=12*w.width+12;
 w.tiles[index]={terrain:'soft-sand',floor:'ancient-concrete'};
 const battery:Structure={id:w.nextId++,kind:'battery',x:4,z:5,orientation:0,footprint:'standard',material:'steel',power:newPowerState('battery'),battery:newBatteryState()};
 const conduit:Structure={id:w.nextId++,kind:'power-conduit',x:12,z:12,orientation:0,footprint:'standard',material:'steel',power:newPowerState('power-conduit')};
 w.structures.push(battery,conduit);reconcilePower(w);
 const conversion={world:w,notes:new ImportNotes(),planetMode:'none' as const,thingIds:new Map([['Battery_1',battery.id],['Conduit_2',conduit.id]])};
 return {w,index,conversion,battery,conduit};
}

test('an installed battery has ordinary owners and saves before research, while issuing a new design is refused',()=>{
 const {w}=prepared(),originalResearch=structuredClone(w.research),originalTiles=JSON.stringify(w.tiles);
 expect(w.developerPlacements381).toBeUndefined();
 expect(w.research).toEqual(originalResearch);
 expect(JSON.stringify(w.tiles)).toBe(originalTiles);
 expect(researchUnlocked(w,'batteries')).toBe(false);
 expect(validateWorld(w)).toEqual([]);
 const raw=serializeWorld(w),copy=deserializeWorld(raw);
 expect(serializeWorld(copy)).toBe(raw);
 expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(copy,0,0,true))).status).toBe('applied');
 const decoder=new SnapshotDecoder(),encoder=new SnapshotEncoder();
 expect(decoder.adopt(structuredClone(encoder.encode(copy,0,0,true))).status).toBe('applied');
 expect(decoder.adopt(structuredClone(encoder.encode(copy,0,0,false))).status).toBe('applied');
 expect(applyCommand(copy,{type:'designate',kind:'battery',x:20,z:20,orientation:0,material:'steel'}).ok).toBe(false);

});

test('normal schemas and missing or falsified exception records are refused; 380 normal migration creates no marker',()=>{
 const {w,conversion,index}=prepared();
 const oldTest:World=JSON.parse(asOldSchema(serializeCampaignUnchecked(w),384));
 captureDeveloperImport381({...conversion,world:oldTest});
 expect(oldTest.developerPlacements381!.floors).toEqual([{index,terrain:'soft-sand',floor:'ancient-concrete'}]);
 const misindexed=structuredClone(oldTest);misindexed.developerPlacements381!.floors[0]!.index=index+1;
 expect(()=>deserializeWorld(serializeCampaignUnchecked(misindexed))).toThrow('Invalid version384 save');
 const provedBattery=oldTest.structures.find(b=>b.kind==='battery')!;
 expect(developerResearchPlacement381(oldTest,provedBattery)).toBe(true);
 expect(developerResearchPlacement381(oldTest,{...provedBattery})).toBe(false);
 const oldRaw=serializeCampaignUnchecked(oldTest);
 expect(JSON.parse(serializeWorld(deserializeWorld(oldRaw)))).toEqual({...JSON.parse(oldRaw),schemaVersion:w.schemaVersion});
 const original=deserializeWorld(oldRaw);
 const missing=structuredClone(original);delete missing.developerTest381;
 expect(validDeveloperPlacements381(missing,381)).toBe(false);
 expect(validateWorld(missing)).not.toEqual([]);
 const malformed=structuredClone(original);malformed.developerPlacements381!.buildings.push(structuredClone(malformed.developerPlacements381!.buildings[0]!));
 expect(validateWorld(malformed)).not.toEqual([]);
 expect(validateCampaignSchema380({...original,schemaVersion:380})).not.toEqual([]);
 const normal=deconstructionCamp(),old=JSON.parse(asOldSchema(serializeWorld(normal),380));
 if(old.research){delete old.research.electricity;delete old.research.passiveCooler;}
 old.schemaVersion=380;
 const migrated=deserializeWorld(JSON.stringify(old));
 const expected={...old,schemaVersion:migrated.schemaVersion};
 if(expected.research)expected.research={...expected.research,electricity:{points:1600000000,completedAt:0},passiveCooler:{points:400000000,completedAt:0}};
 expect(JSON.parse(serializeWorld(migrated))).toEqual(expected);
 expect(migrated.developerTest381).toBeUndefined();
 expect(migrated.developerPlacements381).toBeUndefined();
});

test('an existing powered hydroponics basin is sown while its research is unfinished',()=>{
 const w=deconstructionCamp(2);
 for(const p of w.pawns){
  p.priorities.grow=2;p.priorities.gather=2;
  p.skills.plants={level:12,xp:0,dailyXp:0,passion:0};
  p.schedule.fill('work');
 }
 const generator=fixtureBuilding(w,'wood-generator',12,13);
 Object.assign(generator,{material:'steel',power:{on:true,parentId:null},fuel:{ticks:45000,burned:0,burnRemainder:0,autoRefuel:false}});
 const basin=fixtureBuilding(w,'hydroponics-basin',16,16);
 Object.assign(basin,{material:'steel',power:{on:false,parentId:null}});
 initializeHydroponicBasin(w,basin);reconcilePower(w);
 expect(validateWorld(w)).toEqual([]);
 for(let i=0;i<1500&&w.resources.filter(r=>r.kind==='rice').length<4;i++)stepWorld(w);
 expect(w.resources.filter(r=>r.kind==='rice')).toHaveLength(4);
 expect(researchUnlocked(w,'hydroponics')).toBe(false);
 expect(validateWorld(w)).toEqual([]);
},30000);

test('a native existing bill runs before research, reloads mid-work, and cannot be added by command',()=>{
 const fixture=pemmicanWorkshopV389(),w=fixture.world,p=w.pawns[0]!;
 const station=w.structures.find(s=>s.id===fixture.stationId)!;
 const bill=newCookingBill(w.nextId++,'make-pemmican',w.schemaVersion);
 bill.mode='times';bill.target=1;
 station.bills!.push(bill);
 expect(w.developerTest381).toBeUndefined();
 expect(productionResearchUnlocked(w,bill.recipe)).toBe(false);
 expect(applyCommand(w,{type:'bill-add',structureId:station.id,recipe:bill.recipe}).ok).toBe(false);
 const old:World=JSON.parse(asOldSchema(serializeCampaignUnchecked(w),387));
 old.structures.find(s=>s.id===station.id)!.bills=[{...newCookingBill(bill.id,bill.recipe,old.schemaVersion),mode:'times',target:1}];
 expect(()=>deserializeWorld(serializeCampaignUnchecked(old))).toThrow('Invalid version387 save');
 captureDeveloperImport381({world:old,thingIds:new Map([['Station',station.id],['Bill',bill.id]]),notes:new ImportNotes(),planetMode:'none'});
 const oldRaw=serializeCampaignUnchecked(old);
 expect(JSON.parse(serializeWorld(deserializeWorld(oldRaw)))).toEqual({...JSON.parse(oldRaw),schemaVersion:w.schemaVersion});
 const enc=new SnapshotEncoder(),dec=new SnapshotDecoder();
 expect(dec.adopt(structuredClone(enc.encode(w,0,0,true))).status).toBe('applied');
 for(let i=0;i<1000&&!(p.cooking?.phase==='work'&&p.cooking.progress>0);i++)stepWorld(w);
 expect(p.cooking?.phase).toBe('work');
 const raw=serializeWorld(w),reloaded=deserializeWorld(raw);
 expect(serializeWorld(reloaded)).toBe(raw);
 for(let i=0;i<1000&&!w.piles.some(p=>p.item==='pemmican'&&p.owner.type==='ground');i++)stepWorld(w);
 expect(w.piles.find(p=>p.item==='pemmican'&&p.owner.type==='ground')?.quantity).toBe(16);
 stepWorld(reloaded,w.tick-reloaded.tick);
 expect(serializeWorld(reloaded)).toBe(serializeWorld(w));
 expect(productionResearchUnlocked(w,bill.recipe)).toBe(false);
 expect(dec.adopt(structuredClone(enc.encode(w,0,1,false))).status).toBe('applied');
},30000);

test('the dedicated workstation verifier admits an existing EMP-launcher bill and guards original identities',()=>{
 const w=deconstructionCamp(),station:Structure={id:w.nextId++,kind:'machining-table',x:5,z:5,orientation:0,footprint:'standard',material:'steel',power:newPowerState('machining-table'),bills:[]};
 const b=newCookingBill(w.nextId++,'make-emp-launcher',w.schemaVersion);station.bills!.push(b);w.structures.push(station);reconcilePower(w);
 expect(validateWorld(w)).toEqual([]);
 const copy=deserializeWorld(serializeWorld(w));
 expect(productionResearchUnlocked(copy,b.recipe)).toBe(false);
 expect(applyCommand(copy,{type:'bill-add',structureId:station.id,recipe:b.recipe}).ok).toBe(false);
 expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(copy,0,0,true))).status).toBe('applied');
 const imported=copy.structures.find(s=>s.id===station.id)!;
 imported.bills!.push(structuredClone(imported.bills![0]!));
 expect(validateWorld(copy)).not.toEqual([]);
});

test('the drug lab checkpoint recognizes existing penoxycyline bills before research',()=>{
 const w=deconstructionCamp(),station:Structure={id:w.nextId++,kind:'drug-lab',x:5,z:5,orientation:0,footprint:'standard',material:'steel',bills:[]};
 const b=newCookingBill(w.nextId++,'make-penoxycyline',w.schemaVersion),bulk=newCookingBill(w.nextId++,'make-penoxycyline-bulk',w.schemaVersion);
 station.bills!.push(b,bulk);w.structures.push(station);reconcilePower(w);
 expect(validateWorld(w)).toEqual([]);
 const admission=new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,0,true)));
 expect(admission.status,admission.status==='resync'?admission.reason:undefined).toBe('applied');
 const copy=deserializeWorld(serializeWorld(w));
 expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(copy,0,0,true))).status).toBe('applied');
 expect(productionResearchUnlocked(copy,b.recipe)).toBe(false);
 expect(applyCommand(copy,{type:'bill-add',structureId:station.id,recipe:b.recipe}).ok).toBe(false);
 const unlocked=deserializeWorld(serializeWorld(copy));
 delete unlocked.developerTest381;delete unlocked.developerPlacements381;
 unlocked.research={points:0,project:null,drugProduction:{points:researchCost('drug-production'),completedAt:0},penoxycylineProduction:{points:researchCost('penoxycyline-production'),completedAt:0}};
 expect(productionResearchUnlocked(unlocked,b.recipe)).toBe(true);
 expect(validateWorld(unlocked)).toEqual([]);
 expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(unlocked,0,0,true))).status).toBe('applied');
});

test('the explicit import Worker request marks test campaigns; the actual simulation Worker refuses them in normal mode and admits only after activation',async()=>{
 const source=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8').replace('</things>',`<thing Class="Building_WorkTable"><def>Campfire</def><id>Campfire_Test</id><map>0</map><pos>(10,0,15)</pos><health>80</health><billStack><bills><li><recipe>Make_Pemmican</recipe><loadID>1000</loadID><repeatCount>9</repeatCount></li></bills></billStack></thing></things>`);
 const normal=runRwsImport(source,'ordinary.rws');
 expect(normal.status).toBe('converted');
 if(normal.status!=='converted')return;
 expect(JSON.parse(normal.save).developerTest381).toBeUndefined();
 expect(deserializeWorld(normal.save).structures.find(s=>s.kind==='campfire')?.bills?.map(b=>[b.recipe,b.target])).toEqual([['make-pemmican',9]]);
 const messages:RwsImportWorkerMessage[]=[];
 await handleRwsImportRequest({type:'import',file:new Blob([source]),developerTest:true},m=>messages.push(m));
 const result=messages.find(m=>m.type==='done');
 expect(result?.type==='done'&&result.outcome.status==='converted').toBe(true);
 if(result?.type!=='done'||result.outcome.status!=='converted')return;
 const testSave=result.outcome.save;
 const imported=deserializeWorld(testSave);
 expect(imported.developerTest381).toBe(true);
 const station=imported.structures.find(s=>s.kind==='campfire')!;
 expect(station.bills?.map(b=>[b.recipe,b.target])).toEqual([['make-pemmican',9]]);
 expect(imported.developerPlacements381).toBeUndefined();
 expect(productionResearchUnlocked(imported,station.bills![0]!.recipe)).toBe(false);
 setDevSession(false,false);vi.stubGlobal('setInterval',()=>1);
 const packets:Response[]=[],scope={onmessage:undefined as unknown as (event:MessageEvent<Request>)=>void};
 startSimulationWorker(scope as unknown as DedicatedWorkerGlobalScope,message=>packets.push(structuredClone(message) as Response));
 let id=0;
 const request=(packet:Omit<Request,'id'>|object)=>{
  const current=++id;scope.onmessage({data:{...packet,id:current} as Request} as MessageEvent<Request>);
  const reply=packets.findLast(r=>r.type==='reply'&&r.id===current);
  expect(reply,JSON.stringify(packets.at(-1))).toBeDefined();
  if(reply?.type!=='reply')throw Error('Missing worker reply.');
  return reply;
 };
 expect(request({type:'load',data:normal.save}).ok).toBe(true);
 const before=request({type:'save'}).data;
 expect(request({type:'load',data:testSave})).toMatchObject({ok:false,reason:expect.stringContaining('mode développeur')});
 expect(request({type:'save'}).data).toBe(before);
 expect(request({type:'dev-mode',enabled:true,god:false}).ok).toBe(true);
 expect(request({type:'load',data:testSave}).ok).toBe(true);
 const saved=request({type:'save'}).data!;
 expect(JSON.parse(saved).developerTest381).toBe(true);
 expect(request({type:'dev-mode',enabled:false,god:false}).ok).toBe(true);
 expect(request({type:'load',data:saved})).toMatchObject({ok:false,reason:expect.stringContaining('mode développeur')});
},30000);
