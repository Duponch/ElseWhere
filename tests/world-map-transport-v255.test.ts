import {expect,test} from 'vitest';
import {stepWorld} from '../src/sim/index.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {registryCamp,preparedMap,command,startOne} from './helpers/world-maps-v255.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {registeredMap,flushRegisteredMap} from '../src/sim/world-map-context.ts';
import {registeredMapPresentation,campaignOnlySummary} from '../src/sim/world-map-presentation.ts';
import {validCampaignSummary,validRegisteredPresentation} from '../src/sim/world-map-projection-save.ts';
import {removeEmptyCamps} from '../src/sim/world-map-authority.ts';
import {validLostMemories} from '../src/sim/world-map-lost.ts';
import {UrgentThreatObserver} from '../src/bridge/urgent-threats.ts';
import {campaignLetters352,sendLetter352} from '../src/sim/letters-352.ts';
import {withinSaveTextLimit} from '../src/sim/save-text-limit.ts';
import type {CampaignOnlyMessage} from '../src/bridge/protocol.ts';
import type {World} from '../src/sim/types.ts';
const blankUrgent={generation:1,pauseRevision:0,serial:0,urgentHeld:false,rows:[]};

test('encoder/decoder select real maps and preserve same-tick changes without transporting inactive grids',()=>{const w=registryCamp(),other=preparedMap(w),encoder=new SnapshotEncoder({structureDelta:true}),decoder=new SnapshotDecoder();const first=structuredClone(encoder.encode(w,0,0));expect(first.world).not.toHaveProperty('worldMaps');expect(first.world.campaignMap).toMatchObject({revision:2,activeMapId:0});expect(decoder.adopt(first).status).toBe('applied');const oldTiles=first.kind==='checkpoint'?first.world.tiles:undefined;command(w,{type:'map-view',mapId:1});const second=structuredClone(encoder.encode(w,0,0));expect(second.kind).toBe('checkpoint');expect(second.epoch).toBeGreaterThan(first.epoch);expect(second.world.campaignMap).toMatchObject({activeMapId:1});expect(second.world).not.toHaveProperty('secondarySite');const accepted=decoder.adopt(second);expect(accepted.status).toBe('applied');if(accepted.status!=='applied')throw Error('Map adoption refused');expect(accepted.world.tiles).toEqual(other.tiles);expect(accepted.world.tiles).not.toBe(oldTiles);other.events.push({tick:w.tick,type:'command',message:'Même tick'});flushRegisteredMap(other);const third=structuredClone(encoder.encode(w,0,0));expect(third.kind).toBe('delta');const same=decoder.adopt(third);expect(same.status).toBe('applied');if(same.status==='applied')expect(same.world.events.at(-1)?.message).toBe('Même tick');});

test('campaign-only summary has Lost memories, rejects scalar/hostile metadata before adoption and keeps prior decoder revision',()=>{const w=registryCamp();preparedMap(w);command(w,{type:'map-view',mapId:null});const summary=campaignOnlySummary(w);expect(validCampaignSummary(summary)).toBe(true);expect(summary.lostMemories).toEqual([]);const packet:CampaignOnlyMessage={type:'campaign-only',epoch:2,revision:1,stepMs:0,speed:0,summary,urgentThreats:blankUrgent};const decoder=new SnapshotDecoder();expect(decoder.adoptCampaignOnly(structuredClone(packet)).status).toBe('applied');for(const malformed of [0,{},[{}]]){const bad=structuredClone(packet);bad.revision=2;bad.summary.lostMemories=malformed as never;expect(validCampaignSummary(bad.summary)).toBe(false);expect(decoder.adoptCampaignOnly(bad).status).toBe('resync');}const good=structuredClone(packet);good.revision=2;expect(decoder.adoptCampaignOnly(good).status).toBe('applied');let reads=0;const getter=Object.defineProperty({receiverId:1,mapId:0,otherId:2,at:0},'kind',{enumerable:true,get(){reads++;return 'colonist-lost';}});expect(validLostMemories([getter],0,3)).toBe(false);expect(reads).toBe(0);const symbol={...summary,[Symbol('future')]:1};expect(validCampaignSummary(symbol)).toBe(false);});

test('active local formations use actual owners and inactive formations are only bounded references',()=>{const w=registryCamp(),g=startOne(w),encoder=new SnapshotEncoder({structureDelta:true}),decoder=new SnapshotDecoder();expect(validRegisteredPresentation(registeredMapPresentation(w)!)).toBe(true);expect(decoder.adopt(structuredClone(encoder.encode(w,0,0))).status).toBe('applied');preparedMap(w);command(w,{type:'map-view',mapId:1});const packet=structuredClone(encoder.encode(w,0,0));expect(decoder.adopt(packet).status).toBe('applied');const bad=structuredClone(packet);bad.revision++;const metadata=bad.world.campaignMap;if(!metadata||metadata.revision!==2)throw Error('Missing registry projection');metadata.groups[0]!.state.id=g.id+1000;expect(decoder.adopt(bad).status).toBe('resync');});

test('physical camp-root promotion retains pre-tick episodes and reports a simultaneous new arrival once',()=>{
 const w=registryCamp(),other=preparedMap(w,52,'settlement'),source=registeredMap(w,0)!;
 for(const pawn of source.pawns.splice(0)){pawn.x=other.pawns[0]!.x+1;pawn.z=other.pawns[0]!.z;pawn.bedId=null;other.pawns.push(pawn);}
 source.piles=[];w.worldMaps!.sites[0]!.kind='camp';flushRegisteredMap(source);flushRegisteredMap(other);
 const observer=new UrgentThreatObserver();observer.bootstrap(w);observer.prepareMaps(w);w.tick++;
 const actor=other.pawns[0]!;
 sendLetter352(other,{cls:'threat-big',title:'Raid',text:'Des ennemis arrivent sur la colonie.',targets:[{kind:'actor',id:actor.id}]});
 flushRegisteredMap(other);removeEmptyCamps(w);expect(w.worldMaps!.rootMapId).toBe(1);
 expect(observer.capture(w,'major')).toBe(true);
 expect(observer.snapshot().rows).toMatchObject([{kind:'letter',lastTick:w.tick,totalArrivals:1}]);
 expect(campaignLetters352(w)?.archive.at(-1)).toMatchObject({mapId:1,cls:'threat-big',targets:[{kind:'actor',id:actor.id}]});
 observer.prepareMaps(w);expect(observer.capture(w,'major')).toBe(false);
 expect(observer.snapshot().rows).toHaveLength(1);
});

test('last-map campaign packet stays usable for actual caravan and post state, with no active map invented',()=>{
 const w=registryCamp(),runtime=new GroupCampaignRuntime256(createGroupCampaignGeometry256(w),new GroupCaravanPhysical256());runtime.bootstrap(w);
 const g=startOne(w),departed=()=>w.worldGroups!.groups.some(r=>r.state.id===g.id&&'members'in r.state);
 // The actual prospective departure requires its one confirmed runtime. Do
 // not remove travelPreparation/admission or use the historical no-runtime loop.
 for(let tick=0;tick<3000&&!departed();tick++)stepWorld(w,1,undefined,runtime);
 expect(departed()).toBe(true);
 command(w,{type:'map-abandon',mapId:0,confirm:true});const summary=campaignOnlySummary(w);expect(summary.maps).toEqual([]);expect(summary.activeMapId).toBeNull();expect(summary.groups[0]!.id).toBe(g.id);expect(summary.people.some(p=>p.id===g.person.id)).toBe(true);const encoder=new SnapshotEncoder(),header=encoder.campaignHeader(),decoder=new SnapshotDecoder();const packet:CampaignOnlyMessage={type:'campaign-only',...header,summary,stepMs:0,speed:0,urgentThreats:blankUrgent};expect(decoder.adoptCampaignOnly(structuredClone(packet)).status).toBe('applied');const bad=structuredClone(packet);bad.revision++;bad.summary.groups[0]!.state.ledger.foodConsumed++;expect(decoder.adoptCampaignOnly(bad).status).toBe('resync');packet.revision++;expect(decoder.adoptCampaignOnly(structuredClone(packet)).status).toBe('applied');},30000);

test('the explicit text limit counts UTF8 including paired and isolated surrogates without allocating a byte clone',()=>{expect(withinSaveTextLimit('abcd',4)).toBe(true);expect(withinSaveTextLimit('éé',4)).toBe(true);expect(withinSaveTextLimit('éé',3)).toBe(false);expect(withinSaveTextLimit('😀',4)).toBe(true);expect(withinSaveTextLimit('😀',3)).toBe(false);expect(withinSaveTextLimit('\ud800',3)).toBe(true);expect(withinSaveTextLimit('\ud800',2)).toBe(false);});
