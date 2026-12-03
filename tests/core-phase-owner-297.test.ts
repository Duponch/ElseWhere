import {describe,it,expect} from 'vitest';
import type {World} from '../src/sim/types';
import {CorePhaseFrameOwner297} from '../src/bridge/core-phase-owner-297';
import {captureCoreActor297,copyCoreData297} from '../src/bridge/core-phase-data-297';
import {CorePhasePublisher297} from '../src/bridge/core-phase-publisher-297';
import {MotionRecorder} from '../src/bridge/motion-tracks';
import {readNativeCorePhaseInput297,createNativeCloneResidentLane} from '../src/bridge/native-clone-resident';
// Numeric representation fixture ONLY: not a valid saved/played World and not
// evidence of Native provenance, clinical parity or a campaign continuation.
function numericWorld(phase=0){return {schemaVersion:297,tick:20,phaseCore297:phase,width:32,height:32,nextId:100,tiles:[],pawns:[{id:7,x:10,z:10,state:'moving',moveCooldown:0,planCooldown:0,path:[{x:11,z:10}]}],projectiles:[]} as unknown as World;}
function anchored(){const owner=new CorePhaseFrameOwner297(),world=numericWorld();owner.adoptFull(world,1,1,[{id:7,segments:[]}],{mapId:0,core:200,projectilesRetained:[]},1);return {owner,world};}
function packet(world=numericWorld(1)){return {type:'actor-phase-297',audioCues:[],epoch:1,mapId:0,baseRevision:1,phaseSeq:1,nextId:100,fromCore:200,toCore:201,speed:1,actors:[captureCoreActor297('human',0,world.pawns[0]!)],tracks:[],projectiles:{upserted:[],removed:[]}};}
describe('render-limited Core phase staging297',()=>{
 it('prepares independently, commits once, and leaves its Full predecessor unchanged',()=>{const {owner,world}=anchored(),raw=structuredClone(packet()),prepared=owner.prepare(raw);raw.actors[0]!.fields.path[0]!.x=15;expect(owner.currentCore).toBe(200);expect(prepared.projection.world.pawns[0]!.path[0]!.x).toBe(11);owner.commit(prepared);expect(owner.currentCore).toBe(201);expect(world.phaseCore297).toBe(0);expect(()=>owner.commit(prepared)).toThrow();});
 it.each(['epoch','baseRevision','phaseSeq','fromCore'] as const)('refuses the wrong %s without a write',key=>{const {owner}=anchored(),raw=packet();raw[key]++;expect(()=>owner.prepare(raw)).toThrow();expect(owner.currentCore).toBe(200);expect(owner.currentSequence).toBe(0);});
 it('rejects accessors without invoking them',()=>{const {owner}=anchored(),raw=packet();let reads=0;Object.defineProperty(raw,'speed',{enumerable:true,get(){reads++;return 1;}});expect(()=>owner.prepare(raw)).toThrow();expect(reads).toBe(0);expect(owner.currentCore).toBe(200);});
 it('fences the next Full against the committed phase and allocator',()=>{const {owner}=anchored();owner.commit(owner.prepare(packet()));expect(()=>owner.adoptFull(numericWorld(),1,2,[{id:7,segments:[]}],{mapId:0,core:200,projectilesRetained:[]},1)).toThrow();expect(owner.currentCore).toBe(201);});
 it('stages a Full before base admission and rejects it if another phase won the predecessor',()=>{const {owner}=anchored(),world=numericWorld(2);const draft=owner.prepareFull(world,1,2,[{id:7,segments:[]}],{mapId:0,core:202,projectilesRetained:[]},1);expect(owner.currentCore).toBe(200);owner.commit(owner.prepare(packet()));expect(()=>owner.commitFull(draft)).toThrow();expect(owner.currentCore).toBe(201);});
 it('clear revokes an initial Full draft even though both predecessor states are undefined',()=>{const owner=new CorePhaseFrameOwner297(),world=numericWorld();const draft=owner.prepareFull(world,1,1,[{id:7,segments:[]}],{mapId:0,core:200,projectilesRetained:[]},1);owner.clear();expect(()=>owner.commitFull(draft)).toThrow();expect(owner.currentCore).toBeUndefined();expect(owner.currentAnchor).toBeUndefined();expect(owner.currentNextId).toBeUndefined();owner.adoptFull(world,2,1,[{id:7,segments:[]}],{mapId:0,core:200,projectilesRetained:[]},1);expect(()=>owner.commitFull(draft)).toThrow();expect(owner.currentAnchor?.epoch).toBe(2);});
 it('refuses future or over-cap phase sound before changing its owner',()=>{const {owner}=anchored(),raw=packet();const cue={id:'shot:88',tick:20.1,kind:'weapon.gunshot',x:10,z:10};expect(owner.prepare({...raw,audioCues:[cue]}).projection.audioCues).toEqual([cue]);expect(()=>owner.prepare({...raw,audioCues:[{...cue,tick:20.2}]})).toThrow();expect(()=>owner.prepare({...raw,audioCues:Array.from({length:129},()=>cue)})).toThrow();expect(owner.currentCore).toBe(200);});
 it('keeps a complete STOP event and rejects a future tag shape',()=>{const {owner}=anchored(),raw=packet(),stop={from:{x:10,z:10},to:{x:10,z:10},start:20.1,end:20.1,fromFraction:0,toFraction:0,stop297:true as const};const data={...raw,tracks:[{id:7,drop:0,keep:0,append:[stop]}]};expect(owner.prepare(data).projection.tracks[0]!.segments[0]).toEqual(stop);expect(()=>owner.prepare({...data,tracks:[{id:7,drop:0,keep:0,append:[{...stop,toFraction:1}]}]})).toThrow();expect(owner.currentCore).toBe(200);});
 it('does not mint Native authority from a valid representation or frozen token',()=>{const {owner}=anchored(),projection=owner.commit(owner.prepare(packet()));expect(readNativeCorePhaseInput297(projection)).toBeUndefined();expect(readNativeCorePhaseInput297(Object.freeze({}))).toBeUndefined();const lane=createNativeCloneResidentLane();expect(()=>lane.adoptCorePhase297(packet())).toThrow();lane.close();});
 it('forces Full for an allocator change not fully described as projectile births',()=>{const publisher=new CorePhasePublisher297(),world=numericWorld();const full=publisher.prepareFull(world,1,1,[{id:7,segments:[]}],0);publisher.commitFull(full,0);expect(publisher.allocatorNeedsFull({...world,nextId:101})).toBe(true);expect(publisher.allocatorNeedsFull(world)).toBe(false);});
 it('retains the actor section anchor only with a running predecessor and identical slot membership',()=>{
  const owner=new CorePhaseFrameOwner297(),metadata=(core:number)=>({mapId:0,core,projectilesRetained:[],actorMode297:'frontier'}),tracks=[{id:7,segments:[]}];
  const first=owner.adoptFull(numericWorld(),1,1,tracks,metadata(200),3);
  expect(()=>owner.prepareFull(numericWorld(),1,2,tracks,metadata(200),3,false,'actors')).toThrow('retain');
  expect(()=>owner.prepareFull(numericWorld(1),1,2,tracks,metadata(201),1,false,'actors')).toThrow('retain');
  const removed=numericWorld(1);removed.pawns=[];
  expect(()=>owner.prepareFull(removed,1,2,tracks,metadata(201),3,false,'actors')).toThrow('retain');
  const next=owner.adoptFull(numericWorld(1),1,2,tracks,metadata(201),3,false,'actors');
  expect(next.anchor).toBe(first.anchor);expect(next.residentRevision).toBe(2);expect(next.world.phaseCore297).toBe(1);
 });
 it('only advances journaled motion histories after the winning draft commits',()=>{
  const world=numericWorld(),publisher=new CorePhasePublisher297(),recorder=new MotionRecorder(true);
  recorder.capture(world);
  publisher.commitFull(publisher.prepareFull(world,1,1,recorder.snapshot(),0),0);
  world.phaseCore297=1;
  world.pawns[0]!.motion={start:20.1,end:21,from:{x:10,z:10},to:{x:11,z:10}};
  recorder.capturePhysical(world,[7]);
  publisher.observe({core:201,actorsChanged:[7],projectileEvents:{upserted:[],removed:[]},requiresFull:false},false);
  const abandoned=publisher.preparePhase(world,recorder.snapshot(),1);
  const retry=publisher.preparePhase(world,recorder.snapshot(),1);
  expect(retry.packet.tracks).toEqual(abandoned.packet.tracks);
  expect(retry.packet.tracks).toMatchObject([{id:7,drop:0,keep:0,append:[{start:20.1,end:21}]}]);
  publisher.commitPhase(retry,20);
  expect(()=>publisher.commitPhase(abandoned,21)).toThrow('Stale actor publication');
  world.phaseCore297=2;
  recorder.capturePhysical(world,[]);
  publisher.observe({core:202,actorsChanged:[],projectileEvents:{upserted:[],removed:[]},requiresFull:false},false);
  expect(publisher.preparePhase(world,recorder.snapshot(),1).packet.tracks).toEqual([]);
 });
 it('keeps typed captured fields independent of the source object',()=>{const world=numericWorld(),copy=copyCoreData297(captureCoreActor297('human',0,world.pawns[0]!));world.pawns[0]!.x=13;world.pawns[0]!.path.length=0;expect(copy.fields.x).toBe(10);expect(copy.fields.path).toEqual([{x:11,z:10}]);});
});
