import {expect,test} from 'vitest';
import {registryCamp,preparedMap,command} from './helpers/world-maps-v255';
import {registeredMap,flushRegisteredMap} from '../src/sim/world-map-context';
import {stepWorld,serializeCampaign,deserializeCampaign,validateWorld} from '../src/sim/index';
import {captureNewColonyReceivers259,resetNewColonyMemories259,notifyMapLost,lostThoughtsAt,validLostMemories} from '../src/sim/world-map-lost';
import {configureSettlementLimit} from '../src/sim/world-map-options';
import {mapActions,settleRegisteredMap,settlementTileAction} from '../src/sim/world-map-authority';
import {validWorldMapRegistry} from '../src/sim/world-map-save';
import {worldPawnOriginProjection256,validWorldPawnOriginProjection256} from '../src/sim/world-pawn-origin-projection-256';
import {registerProjectedWorldPawns256} from '../src/sim/world-pawn-transport-save-256';
import {registeredMapPresentation,campaignOnlySummary} from '../src/sim/world-map-presentation';
import {campaignPresentation} from '../src/sim/secondary-site-presentation';
import {validRegisteredPresentation,validCampaignSummary} from '../src/sim/world-map-projection-save';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots';
import {SCHEMA_VERSION,TICKS_PER_DAY,type World} from '../src/sim/types';
import {planetTileCount} from '../src/sim/planet-geography-256';
import {advanceColonyOptimism392,COLONY_OPTIMISM_DURATION_CORE} from '../src/sim/colony-optimism-392';
import {moodThoughts} from '../src/sim/mood';
/** Declared resident Camp checkpoint, not a played abandonment/new generation. */
function camp(){const w=registryCamp();expect(w.schemaVersion).toBe(SCHEMA_VERSION);w.worldMaps!.sites[0]!.kind='camp';stepWorld(w,4);return w;}
const thoughts=(w:World,p:World['pawns'][number],tick=w.tick)=>lostThoughtsAt(p,tick,w.worldGroups!.lostMemories,new Map());
/** A current checkpoint retaining the earlier representation of the real settlement. */
function retainLegacySettlementMemories(w:World):void {
 const at=w.worldMaps!.sites[0]!.settledAt;
 if(at===undefined)throw Error('Expected an actual settlement');
 const receivers=captureNewColonyReceivers259(w);
 for(const pawn of receivers)delete pawn.colonyOptimism392;
 w.worldGroups!.lostMemories=receivers.map(p=>({receiverId:p.id,mapId:0,otherId:null,kind:'new-colony-settled',at}));
}
const optimism={stage:'optimism',ageCore:0} as const;
const blankUrgent={generation:1,pauseRevision:0,serial:0,urgentHeld:false,rows:[]};
test('both actual notification kinds share one family and reset Hope to one fresh Optimism, without changing phase dates',()=>{
 const w=camp(),p=w.pawns[0]!,receivers=captureNewColonyReceivers259(w),at=w.tick;
 w.worldGroups!.lostMemories=[{receiverId:p.id,mapId:0,otherId:null,kind:'new-colony',at}];
 expect(thoughts(w,p,at+8*TICKS_PER_DAY-1)[0]!.offset).toBe(10);expect(thoughts(w,p,at+8*TICKS_PER_DAY)[0]!.offset).toBe(5);expect(thoughts(w,p,at+16*TICKS_PER_DAY)).toEqual([]);
 for(const kind of ['new-colony-settled','new-colony'] as const){
  p.colonyOptimism392={stage:'hope',ageCore:150};
  resetNewColonyMemories259(w,0,kind,receivers);
  expect(receivers.map(pawn=>pawn.colonyOptimism392)).toEqual(receivers.map(()=>optimism));
  expect(w.worldGroups!.lostMemories).toEqual([]);
  expect(moodThoughts(w,p).filter(t=>t.id==='colony-optimism'||t.id==='colony-hope')).toMatchObject([{id:'colony-optimism',offset:10}]);
 }
 p.colonyOptimism392!.ageCore=COLONY_OPTIMISM_DURATION_CORE-150;
 advanceColonyOptimism392(p);expect(p.colonyOptimism392).toEqual({stage:'optimism',ageCore:COLONY_OPTIMISM_DURATION_CORE});
 advanceColonyOptimism392(p);expect(p.colonyOptimism392).toEqual({stage:'hope',ageCore:0});
 expect(moodThoughts(w,p).filter(t=>t.id==='colony-optimism'||t.id==='colony-hope')).toMatchObject([{id:'colony-hope',offset:5}]);
 p.colonyOptimism392!.ageCore=COLONY_OPTIMISM_DURATION_CORE;
 advanceColonyOptimism392(p);expect(p.colonyOptimism392).toBeUndefined();
});
test('real map-settle dates the existing Camp conversion; preview/refusal/repeated action produce no memory or date mutation',()=>{
 const w=camp(),r=w.worldMaps!.sites[0]!,created=r.createdAt,recipients=registeredMap(w,0)!.pawns;
 expect(recipients.length).toBeGreaterThan(1);
 recipients[0]!.colonyOptimism392={stage:'hope',ageCore:450};
 const memories=structuredClone(recipients.map(p=>p.colonyOptimism392)),before=serializeCampaign(w);
 expect(mapActions(w,0).settle.ok).toBe(true);expect(serializeCampaign(w)).toBe(before);expect(settleRegisteredMap(w,999).ok).toBe(false);expect(serializeCampaign(w)).toBe(before);
 command(w,{type:'map-settle',mapId:0});expect(r.createdAt).toBe(created);expect(r.settledAt).toBe(w.tick);expect(r.settledAt).toBeGreaterThan(created);
 // Core SettleInExistingMapUtility keeps memories while converting a Camp.
 expect(registeredMap(w,0)!.pawns.map(p=>p.colonyOptimism392)).toEqual(memories);
 expect(w.worldGroups!.lostMemories).toEqual([]);expect(validateWorld(w)).toEqual([]);
 const exact=serializeCampaign(w),read=deserializeCampaign(exact);expect(read.worldGroups!.lostMemories).toEqual([]);expect(serializeCampaign(read)).toBe(exact);expect(settleRegisteredMap(w,0).ok).toBe(false);expect(serializeCampaign(w)).toBe(exact);
});
test('the memory grammar and registry reject258 privilege, forged clocks/anchors and family duplicates',()=>{
 const w=camp();command(w,{type:'map-settle',mapId:0});retainLegacySettlementMemories(w);const memories=w.worldGroups!.lostMemories;expect(validLostMemories(memories,w.tick,w.nextId,258)).toBe(false);expect(validLostMemories(memories,w.tick,w.nextId,259)).toBe(true);expect(validLostMemories([...memories,{...memories[0]!,kind:'new-colony'}],w.tick,w.nextId,259)).toBe(false);
 const raw=JSON.parse(serializeCampaign(w));for(const change of [(v:typeof raw)=>v.schemaVersion=258,(v:typeof raw)=>v.worldMaps.sites[0].settledAt=undefined,(v:typeof raw)=>v.worldMaps.sites[0].settledAt=v.tick+1,(v:typeof raw)=>v.worldMaps.sites[0].kind='camp',(v:typeof raw)=>v.worldGroups.lostMemories[0].at--]){const bad=structuredClone(raw);change(bad);expect(validWorldMapRegistry(bad)).toBe(false);}
 const good=serializeCampaign(w),loaded=deserializeCampaign(good);expect(serializeCampaign(loaded)).toBe(good);expect(loaded.worldGroups!.lostMemories).toEqual(memories);
});
test('same-tick full/delta/campaign-only require the actual live settlement clock and reject hostile metadata atomically',()=>{
 const w=camp(),encoder=new SnapshotEncoder({structureDelta:true}),decoder=new SnapshotDecoder(),first=structuredClone(encoder.encode(w,0,0));const prior=decoder.adopt(first);expect(prior.status).toBe('applied');if(prior.status!=='applied')throw Error('Initial checkpoint failed');const frozen=structuredClone(prior.world);
 command(w,{type:'map-settle',mapId:0});retainLegacySettlementMemories(w);const packet=structuredClone(encoder.encode(w,0,0));expect(packet.kind).toBe('delta');const bad=structuredClone(packet);if(bad.world.campaignMap?.revision!==2)throw Error('Missing actual registered metadata');bad.world.campaignMap.lostMemories[0]!.at--;
 expect(decoder.adopt(bad).status).toBe('resync');expect(prior.world).toEqual(frozen);const accepted=decoder.adopt(packet);expect(accepted.status).toBe('applied');if(accepted.status==='applied')expect(accepted.world).toEqual(campaignPresentation(w));expect(validRegisteredPresentation(registeredMapPresentation(w)!)).toBe(true);
 command(w,{type:'map-view',mapId:null});const summary=campaignOnlySummary(w);expect(validCampaignSummary(summary)).toBe(true);const only={type:'campaign-only' as const,epoch:10,revision:1,stepMs:0,speed:0,summary,urgentThreats:blankUrgent},other=new SnapshotDecoder();expect(other.adoptCampaignOnly(structuredClone(only)).status).toBe('applied');const falseClock=structuredClone(only);falseClock.revision++;falseClock.summary.maps[0]!.settledAt=falseClock.summary.maps[0]!.settledAt!-1;expect(validCampaignSummary(falseClock.summary)).toBe(false);expect(other.adoptCampaignOnly(falseClock).status).toBe('resync');
});
test('retired-memory FK checkpoint uses existing scalar proof even without WorldPawns; absence or changed settledAt refuses projection',()=>{
 const w=camp(),id=w.worldMaps!.nextMapId++,tile=w.planet!.revision===3?0:w.planet!.civilianTile;delete w.worldPawns;
 // Declared scalar retired-settlement event only: no claimed removal or owner transfer.
 w.worldMaps!.retired.push({id,tile,kind:'settlement',createdAt:0,settledAt:1,removedAt:2,reason:'abandon'});w.worldGroups!.lostMemories=[{receiverId:w.pawns[0]!.id,mapId:id,otherId:null,kind:'new-colony-settled',at:1}];
 const proof=worldPawnOriginProjection256(w);expect(proof.worldPawnOrigins).toEqual([{mapId:id,tile,removedAt:2,settledAt:1}]);expect(validWorldPawnOriginProjection256(proof,259,w.tick,w.nextId,planetTileCount(w.planet!),new Set([0]))).toBe(true);expect(validWorldPawnOriginProjection256(proof,258,w.tick,w.nextId,planetTileCount(w.planet!),new Set([0]))).toBe(false);
 const view=structuredClone(registeredMapPresentation(w)!);expect(validRegisteredPresentation(view)).toBe(true);expect(registerProjectedWorldPawns256(view,new Set())).toEqual([]);if(view.campaignMap?.revision!==2)throw Error('Missing real registered projection');delete view.campaignMap.worldPawnOrigins;expect(validRegisteredPresentation(view)).toBe(false);
 const again=structuredClone(registeredMapPresentation(w)!);if(again.campaignMap?.revision!==2)throw Error('Missing real registered projection');again.campaignMap.worldPawnOrigins![0]!.settledAt=2;expect(validRegisteredPresentation(again)).toBe(false);
});
test('abandonment captures actual on-map recipients before transfer, preserves other loss receivers and does not derive beneficiaries from archives',()=>{
 const w=registryCamp(),map=registeredMap(w,0)!,other=preparedMap(w,52,'camp'),onRemoved=map.pawns[0]!,outside=other.pawns[0]!,receivers=captureNewColonyReceivers259(w);expect(receivers).toContain(onRemoved);expect(receivers).toContain(outside);
 notifyMapLost(w,map,0,true,receivers);expect(onRemoved.colonyOptimism392).toEqual(optimism);expect(outside.colonyOptimism392).toEqual(optimism);expect(w.worldGroups!.lostMemories.some(m=>m.receiverId===outside.id&&m.kind==='colonist-lost')).toBe(true);expect(w.worldGroups!.lostMemories.some(m=>m.receiverId===onRemoved.id&&m.otherId===onRemoved.id)).toBe(false);
 onRemoved.colonyOptimism392!.ageCore=150;notifyMapLost(w,map,0,false,receivers);expect(onRemoved.colonyOptimism392).toEqual({stage:'optimism',ageCore:150});expect(w.worldGroups!.lostMemories.some(m=>m.kind==='new-colony')).toBe(false);flushRegisteredMap(map);
});

test('installation with an existing home records its own true date without renewing anyone’s optimism',()=>{
 const w=registryCamp();configureSettlementLimit(w,2);const planet=w.planet;if(!planet||planet.revision===3)throw Error('This declared fixture requires its literal old planet');const tile=planet.tiles.find(t=>settlementTileAction(w,t.id).ok)?.id;if(tile===undefined)throw Error('No actually admissible prepared site');const other=preparedMap(w,tile,'camp'),rootRecord=w.worldMaps!.sites[0]!;
 // Declared prior-settlement memory checkpoint, not a claimed earlier player action.
 rootRecord.settledAt=0;resetNewColonyMemories259(w,0,'new-colony-settled',captureNewColonyReceivers259(w));stepWorld(w,3);const before=structuredClone(w.worldGroups!.lostMemories),record=w.worldMaps!.sites.find(r=>r.id===1)!;
 const receivers=captureNewColonyReceivers259(w);
 for(const pawn of receivers)pawn.colonyOptimism392={stage:'hope',ageCore:450};
 configureSettlementLimit(w,2);try{command(w,{type:'map-settle',mapId:1});expect(record.settledAt).toBe(w.tick);expect(record.createdAt).toBe(0);expect(w.worldGroups!.lostMemories).toEqual(before);expect(receivers.map(p=>p.colonyOptimism392)).toEqual(receivers.map(()=>({stage:'hope',ageCore:450})));expect(registeredMap(w,1)).toBe(other);}finally{configureSettlementLimit(w,1);}
});
test('old258 memory literals remain accepted unchanged; future kind, undefined and hidden clocks never gain old-schema privileges',()=>{
 const old=[{receiverId:1,mapId:0,otherId:null,kind:'new-colony' as const,at:12}],bytes=JSON.stringify(old);expect(validLostMemories(old,20,3,258)).toBe(true);expect(validLostMemories(old,20,3,259)).toBe(true);expect(JSON.stringify(old)).toBe(bytes);expect(validLostMemories([{...old[0]!,kind:'new-colony-settled'}],20,3,258)).toBe(false);expect(validLostMemories(old,20,3,SCHEMA_VERSION+1)).toBe(false);
 const w=camp();command(w,{type:'map-settle',mapId:0});const raw=JSON.parse(serializeCampaign(w));Object.defineProperty(raw.worldMaps.sites[0],'settledAt',{value:w.tick,enumerable:false,configurable:true});expect(validWorldMapRegistry(raw)).toBe(false);let reads=0;Object.defineProperty(raw.worldMaps.sites[0],'settledAt',{get(){reads++;return w.tick;},enumerable:true,configurable:true});expect(validWorldMapRegistry(raw)).toBe(false);expect(reads).toBe(0);
});
