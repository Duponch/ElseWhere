import { assertHarvestPhase,confirmedTravelExcess,harvestTravelTickLimit,presentationStarvations,presentationSubmissionStalls,tweenedRootStep,visibleSpeedResponse } from './harvest-assertions.ts';
import {confirmedContactDepartureDiagnostic} from './harvest-contact-departure.ts';
import {captureRockCellDiagnostic} from './harvest-rock-witness.ts';
import {qualifySubmittedHarvestPhase} from './harvest-submitted-qualification.ts';
import { writeTestFile, testOutputPath } from '../tests/test-output.ts';
import { resolve } from 'node:path';
import os from 'node:os';
import {writeFile} from 'node:fs/promises';
process.env.PLAYWRIGHT_BROWSERS_PATH??=resolve('.playwright');
const {chromium}=await import('@playwright/test');
const label=process.argv[2]??'verification',seconds=Number(process.env.HARVEST_SECONDS??45),switches=process.env.HARVEST_SWITCHES!=='0';
const browserChannel=process.env.HARVEST_BROWSER??'chromium';
if(!['chromium','chrome'].includes(browserChannel))throw Error('Invalid native browser channel');
const initialSpeed=Number(process.env.HARVEST_INITIAL_SPEED??1),speedCycle=(process.env.HARVEST_SPEEDS??'6,1,3').split(',').map(Number);
if(![1,3,6].includes(initialSpeed)||!speedCycle.length||speedCycle.some(s=>![1,3,6].includes(s)))throw Error('Invalid speed sequence');
if(!Number.isFinite(seconds)||seconds<7||seconds>300)throw Error('Duration must be 7–300 seconds');
if(!/^[a-z0-9-]+$/.test(label))throw Error('Invalid report label');
const stats=a=>{if(!a.length)return null;const s=a.slice().sort((a,b)=>a-b);return {count:s.length,p50:s[Math.ceil(s.length*.5)-1],p95:s[Math.ceil(s.length*.95)-1],p99:s[Math.ceil(s.length*.99)-1],max:s.at(-1)};};
const probe=`
const visibleSpeedResponse=${visibleSpeedResponse.toString()};
const harvestTravelTickLimit=${harvestTravelTickLimit.toString()};
const confirmedTravelExcess=${confirmedTravelExcess.toString()};
const confirmedContactDepartureDiagnostic=${confirmedContactDepartureDiagnostic.toString()};
const captureRockCellDiagnostic=${captureRockCellDiagnostic.toString()};
const tweenedRootStep=${tweenedRootStep.toString()};
window.__sync={view:null,active:false,frames:[],snapshots:[],removals:[],previous:null,poses:new Map(),jumps:[],rawJumpCount:0,continuousTravelExcess:[],contactStalls:[],gaps:[],solidOccupancy:[],controls:[],adopts:[],compiles:[],lastPlay:null,receptions:0,submissionSerial:0,submissions:[],submittedFrames:[],submittedPrevious:null,submittedPoses:new Map(),submittedJumps:[],submittedRawJumpCount:0,submittedContinuousTravelExcess:[]};
// This is the actual map submission boundary: SceneRenderCore calls it once
// only after preparation gates and endpoint publication. Early-returning RAF
// calls still retain their original diagnostics below, but mint no submission.
const originalSubmission=ColonyRenderer.prototype.renderScene;
if(typeof originalSubmission!=='function')throw Error('Missing actual scene submission boundary');
ColonyRenderer.prototype.renderScene=function(...args){const result=originalSubmission.apply(this,args),b=window.__sync;b.submissionSerial++;if(b.active)b.submissions.push({serial:b.submissionSerial,at:performance.now(),play:this.timeline.tick});return result;};
const originalSubmissionFrame=ColonyRenderer.prototype.frame;
ColonyRenderer.prototype.frame=function(...args){window.__sync.frameSubmissionBefore=window.__sync.submissionSerial;return originalSubmissionFrame.apply(this,args);};
const harvestTrackSources=new WeakMap();
const harvestFullReceipts=[];
const harvestClocks=new WeakMap();
function observeHarvestClock(timeline){
 let proof=harvestClocks.get(timeline);
 if(proof)return proof;
 proof={ms:0,joins:0};
 harvestClocks.set(timeline,proof);
 const adopt=timeline.adopt,advance=timeline.advance;
 timeline.adopt=function(...args){
  const before=this.tick,result=adopt.apply(this,args);
  if(this.tick!==before)proof.joins++;
  return result;
 };
 timeline.advance=function(now){
  const burst=this.fineBurst297;
  if(burst)proof.ms+=Math.max(0,Math.min(now,burst.until)-Math.max(this.previous,this.ready,burst.at));
  return advance.call(this,now);
 };
 return proof;
}
for(const method of ['setWorld','setCorePhase297']){const original=ColonyRenderer.prototype[method];ColonyRenderer.prototype[method]=function(...args){
 const receivedAt=performance.now(),playAtReceipt=this.timeline.tick,result=original.apply(this,args),input=readNativeCorePhaseInput297(method==='setWorld'?args[5]:args[0]);
 if(input){const source={kind:input.kind,core:input.core,fullTick:input.world.tick,anchorCore:input.anchor.core,revision:input.anchor.revision,epoch:input.anchor.epoch,mapId:input.anchor.mapId,receivedAt,playAtReceipt};
  Object.defineProperty(source,'world',{value:input.world});for(const track of input.tracks)harvestTrackSources.set(track.segments,source);
  if(method==='setWorld')for(const track of args[3]??[])harvestTrackSources.set(track.segments,source);
  if(input.kind==='full'){harvestFullReceipts.push(source);if(harvestFullReceipts.length>16)harvestFullReceipts.shift();}
 }return result;};}
${process.env.HARVEST_TRACE==='1'?`window.__sync.longTasks=[];new PerformanceObserver(list=>{for(const e of list.getEntries())window.__sync.longTasks.push({at:e.startTime,duration:e.duration});}).observe({type:'longtask'});`:''}
document.addEventListener('click',e=>{const button=e.target.closest?.('[data-speed]');if(!button||!window.__sync.active)return;const b=window.__sync,speed=Number(button.dataset.speed),old=b.view.received?.speed;if(speed>0&&old>0&&speed!==old)b.controls.push({speed,previousSpeed:old,at:performance.now(),delay:null,fullRateDelay:null});},true);
for(const method of ['frame','setWorld','applyWorld']){const original=ColonyRenderer.prototype[method];if(!original)continue;ColonyRenderer.prototype[method]=function(...args){
const b=window.__sync;b.view=this;if(method==='frame'&&b.heldFrame){const held=b.heldFrame;b.heldFrame=null;held();}${process.env.HARVEST_SPEED_TRACE==='1'?`if(this.renderer&&!this.renderer.__traced){this.renderer.__traced=true;const r=this.renderer,compile=r.compileAsync.bind(r);r.compileAsync=async(...a)=>{const size=()=>({builds:r._nodes?.nodeBuilderCache?.size,pipelines:r._pipelines?.caches?.size,vertex:r._pipelines?.programs?.vertex?.size,fragment:r._pipelines?.programs?.fragment?.size}),sizes=size();const at=performance.now(),stack=(new Error().stack||'').split(String.fromCharCode(10)).slice(2,7).map(l=>l.trim()).join(' | ');try{return await compile(...a);}finally{if(b.active){const after=size();b.compiles.push({at,ms:performance.now()-at,target:a[0]?.name||a[0]?.type,stack,newBuilds:after.builds-sizes.builds,newPipelines:after.pipelines-sizes.pipelines,newVertex:after.vertex-sizes.vertex,newFragment:after.fragment-sizes.fragment,builds:after.builds,pipelines:after.pipelines});}}};}if(this.timeline&&!this.timeline.__traced){this.timeline.__traced=true;const tl=this.timeline,adopt=tl.adopt.bind(tl);tl.adopt=(tick,speed,tracks,now,reset,closed,fine)=>{const before={play:tl.tick,latest:tl.latest,speed:tl.speed,buffering:tl.buffering};const r=adopt(tick,speed,tracks,now,reset,closed,fine);if(b.active&&tl.tick!==before.play&&!reset)b.seeks=(b.seeks??[]).concat([{at:performance.now(),from:before.play,to:tl.tick,latestBefore:before.latest,latest:tl.latest,speed,previousSpeed:before.speed,sinceReceipt:b.lastReceipt===undefined?null:performance.now()-b.lastReceipt}]);if(fine)b.lastReceipt=performance.now();if(b.active&&(speed!==before.speed||tl.buffering!==before.buffering))b.adopts.push({at:performance.now(),tick,speed,previousSpeed:before.speed,playBefore:before.play,latestBefore:before.latest,play:tl.tick,latest:tl.latest,bufferingBefore:before.buffering,buffering:tl.buffering,reserve:tl.reserve,fine:!!fine});return r;};}`:''}const old=this.world,start=performance.now(),result=original.apply(this,args);
if(!b.active)return result;
if(method!=='frame'){b.snapshots.push({method,ms:performance.now()-start,tick:args[0].tick,play:this.timeline.tick,at:start});
if((method==='applyWorld'||!ColonyRenderer.prototype.applyWorld)&&old&&old.jobs.length>args[0].jobs.length)b.removals.push({tick:args[0].tick,play:this.timeline.tick,removed:old.jobs.length-args[0].jobs.length});return result;}
// A frame held for surfaces that settle in its own task is presented right after frame() returned
// (SceneRenderCore.resumeHeldFrame): it is observed once that image is submitted, or when the next
// frame starts if nothing resumed it. Every other frame is observed here, as before.
const observe=()=>{
const now=args[0],dt=b.previous===null?0:now-b.previous;b.previous=now;
const submitted=b.submissionSerial>b.frameSubmissionBefore,submittedDt=b.submittedPrevious===null?0:now-b.submittedPrevious;
if(submitted)b.submittedPrevious=now;
const control=b.controls.at(-1);if(control&&b.lastPlay!==null&&dt>0){const delta=this.timeline.tick-b.lastPlay;if(control.delay===null&&visibleSpeedResponse(delta,dt,control.previousSpeed,control.speed))control.delay=performance.now()-control.at;if(control.fullRateDelay===null&&Math.abs(delta/dt-control.speed*.006)<.00001)control.fullRateDelay=performance.now()-control.at;}b.lastPlay=this.timeline.tick;
if(control){control.submittedDelay??=null;control.submittedFullRateDelay??=null;}
if(submitted){if(control&&b.submittedLastPlay!==undefined&&submittedDt>0){const delta=this.timeline.tick-b.submittedLastPlay;if(control.submittedDelay===null&&visibleSpeedResponse(delta,submittedDt,control.previousSpeed,control.speed))control.submittedDelay=performance.now()-control.at;if(control.submittedFullRateDelay===null&&Math.abs(delta/submittedDt-control.speed*.006)<.00001)control.submittedFullRateDelay=performance.now()-control.at;}b.submittedLastPlay=this.timeline.tick;}
b.frames.push({at:now,buffering:this.timeline.buffering,history:this.timeline.latest-this.timeline.tick,fineRate:this.timeline.fineFrameRate297,nominal:this.timeline.rate,compatible:this.timeline.fineNominalCompatible297,speed:this.received?.speed,dt,cpu:performance.now()-start,lag:(this.received?.world.tick??this.world.tick)-this.timeline.tick,tick:this.world.tick,play:this.timeline.tick,submitted,submissionSerial:b.submissionSerial,submissions:b.submissionSerial-b.frameSubmissionBefore});
if(submitted)b.submittedFrames.push({...b.frames.at(-1),dt:submittedDt});
const clock=harvestClocks.get(this.timeline),burst={ms:clock.ms,joins:clock.joins,speed:this.timeline.speed,confirmed:this.timeline.latest};
const g=this.pawns.pawnMesh?.geometry;if(!g)return;
const f=g.getAttribute('aFrom'),t=g.getAttribute('aTo'),travel=g.getAttribute('aTravel'),motion=g.getAttribute('aMotion');
// Live roots (schema 297 and later): the drawn pose is PawnTweener297's output,
// written as both ends of a zero-length leg; the confirmed travel legs are kept
// in its spring copies. The leg proof runs on the root sampled from those legs,
// and the drawn pose must be the tween of the previous one toward that root.
this.world.pawns.forEach((p,i)=>{const duration=travel.getY(i)-travel.getX(i),a=duration>0?Math.min(1,Math.max(0,(this.pawns.travelTime.value-travel.getX(i))/duration)):this.pawns.blend.value;
const x=f.getX(i)+(t.getX(i)-f.getX(i))*a,z=f.getZ(i)+(t.getZ(i)-f.getZ(i))*a,prev=b.poses.get(p.id);
const live=(this.pawns.springCapacity297??0)>i&&!!this.pawns.springValid297,lf=live?this.pawns.springFrom297:f,lt=live?this.pawns.springTo297:t,lv=live?this.pawns.springTravel297:travel;
const legDuration=lv.getY(i)-lv.getX(i),la=legDuration>0?Math.min(1,Math.max(0,(this.pawns.travelTime.value-lv.getX(i))/Math.max(.0001,legDuration))):this.pawns.blend.value;
const rx=lf.getX(i)+(lt.getX(i)-lf.getX(i))*la,rz=lf.getZ(i)+(lt.getZ(i)-lf.getZ(i))*la;
const confirmed=this.timeline.segment(p.id),segment=confirmed?{from:{x:confirmed.from.x,z:confirmed.from.z},to:{x:confirmed.to.x,z:confirmed.to.z},start:confirmed.start,end:confirmed.end}:null;
const base=(this.pawns.travelOrigin??0)/6,stationary=lv.getX(i)===0&&lv.getY(i)===0;
const witness={position:{x:rx,z:rz},shown:{x,z},live,speed:this.received?.speed??0,from:{x:lf.getX(i),z:lf.getZ(i)},to:{x:lt.getX(i),z:lt.getZ(i)},start:stationary?0:lv.getX(i)+base,end:stationary?0:lv.getY(i)+base,time:this.pawns.travelTime.value+base,play:this.timeline.tick,segment,submitted,submissionSerial:b.submissionSerial,burst};
if(this.world.tiles[Math.round(z)*this.world.width+Math.round(x)]?.terrain==='rock'&&Math.hypot(x-Math.round(x),z-Math.round(z))<.35){
 const cell=Math.round(z)*this.world.width+Math.round(x),full=this.coreFullInputs297.get(this.world),received=this.received&&this.coreFullInputs297.get(this.received.world);
 const trackSource=harvestTrackSources.get(this.timeline.tracks.get(p.id));
 const frontier=input=>input?{kind:input.kind,core:input.core,fullTick:input.world.tick,anchorCore:input.anchor.core,revision:input.anchor.revision}:null;
 b.solidOccupancy.push({at:now,tick:this.world.tick,play:this.timeline.tick,pawn:p.id,x,z,cell,submitted,submissionSerial:b.submissionSerial,
  travelTime:witness.time,segment,actorCore:this.actorScene297?.core,appliedCore:this.appliedCore297,presented:frontier(full),received:frontier(received),
  receivedTerrain:this.received?.world.tiles[cell]?.terrain,rockTilesMatchWorld:this.rocks.tiles===this.world.tiles,
  trackSource:trackSource?{...trackSource,terrain:trackSource.world.tiles[cell]?.terrain}:null,recentFulls:harvestFullReceipts.map(source=>({...source,terrain:source.world.tiles[cell]?.terrain})),rock:captureRockCellDiagnostic(this.rocks,cell,this.camera.layers.mask,this.staticSceneCompiler435),
  pendingFulls:this.presentation.pending.map(entry=>({at:entry.at,tick:entry.world.tick,terrain:entry.world.tiles[cell]?.terrain,notBeforeFrame:entry.notBeforeFrame})),
  frameGate:this.presentationFrame297,pendingSurface:this.pendingSurfaceWorld?{tick:this.pendingSurfaceWorld.world.tick,terrain:this.pendingSurfaceWorld.world.tiles[cell]?.terrain}:null});
}
const compareTravel=(previous,elapsed,displayed)=>{const prev=previous,dt=elapsed,distance=prev?Math.hypot(x-prev.shown.x,z-prev.shown.z):0;
if(prev&&dt>0&&dt<100&&distance>dt*.013+.02){if(displayed)b.submittedRawJumpCount++;else b.rawJumpCount++;const candidate={at:now,tick:this.world.tick,play:this.timeline.tick,distance,dt,pawn:p.id,state:p.state,from:[prev.shown.x,prev.shown.z],to:[x,z],segment:witness.segment,gpuFrom:[witness.from.x,witness.from.z],gpuTo:[witness.to.x,witness.to.z],gpuTravel:[lv.getX(i),lv.getY(i),lv.getZ(i),lv.getW(i)],workOffset:this.pawns.workOffsets.get(p.id),approach:this.pawns.approachTransitions.get(p.id),previousWitness:prev,currentWitness:witness};
// The confirmed root moved continuously (little, or along proven legs), and the drawn pose followed it as the tween does.
const rootDistance=Math.hypot(witness.position.x-prev.position.x,witness.position.z-prev.position.z),rootContinuous=rootDistance<=dt*.013+.02||confirmedTravelExcess(prev,witness,dt);
const drawn=!live||!prev.live?rootContinuous&&Math.hypot(x-rx,z-rz)<=.0005:rootContinuous&&tweenedRootStep(prev.shown,witness.shown,witness.position,dt,witness.speed);
candidate.contactDepartureProven=confirmedContactDepartureDiagnostic(prev,witness,dt);
candidate.rootDistance=rootDistance;candidate.rootContinuous=rootContinuous;candidate.recent=b.frames.slice(-10).map(f=>[Math.round(f.dt*10)/10,Math.round(f.play*1000)/1000,Math.round(f.cpu*10)/10,f.buffering?1:0]);candidate.apps=b.snapshots.filter(s=>s.at>now-160).map(s=>s.method+':'+Math.round(s.ms)+'@'+Math.round(s.at-now));candidate.compiles=(b.compiles??[]).filter(c=>c.at+c.ms>now-160).map(c=>Math.round(c.ms)+'@'+Math.round(c.at-now));candidate.sinceControl=b.controls.length?Math.round(now-b.controls.at(-1).at)+'ms after '+b.controls.at(-1).previousSpeed+'>'+b.controls.at(-1).speed:null;
if(displayed){if(drawn)b.submittedContinuousTravelExcess.push(candidate);else b.submittedJumps.push(candidate);}else{if(drawn)b.continuousTravelExcess.push(candidate);else b.jumps.push(candidate);}}};
compareTravel(prev,dt,false);if(submitted)compareTravel(b.submittedPoses.get(p.id),submittedDt,true);
const track=this.timeline.tracks.get(p.id);if(track?.length&&track[0].start>this.timeline.tick)b.gaps.push({tick:this.world.tick,play:this.timeline.tick,first:track[0].start});
b.poses.set(p.id,witness);if(submitted)b.submittedPoses.set(p.id,witness);if(i===0){const last=b.frames.at(-1);if(last)last.pawn=[Math.round(x*1000)/1000,Math.round(z*1000)/1000,p.state];}});
${process.env.HARVEST_CONTACT_STALL==='1'?`if(!b.contactStalls.length&&this.timeline.tick>=2744.5&&this.timeline.tick<2746&&this.received?.speed===6){b.contactStalls.push({at:now,play:this.timeline.tick,milliseconds:30});const until=performance.now()+30;while(performance.now()<until){}}`:''}
};
if(this.frameHeldForSurfaces===true)b.heldFrame=observe;else observe();
return result;};}
const harvestResume=ColonyRenderer.prototype.resumeHeldFrame;
if(typeof harvestResume==='function')ColonyRenderer.prototype.resumeHeldFrame=function(...args){try{return harvestResume.apply(this,args);}finally{const b=window.__sync,held=b.heldFrame;if(held&&!this.frameHeldForSurfaces){b.heldFrame=null;held();}}};
const harvestFrame=ColonyRenderer.prototype.frame;
ColonyRenderer.prototype.frame=function(...args){
 observeHarvestClock(this.timeline);
 return harvestFrame.apply(this,args);
};
`;
const probeTail=`\nconst originalSync=receiveMainSnapshot;receiveMainSnapshot=function(...args){window.__sync.stepMs=args[1];window.__sync.receptions++;return originalSync.apply(this,args);};
const harvestNative=typeof nativeUi!=='undefined'&&nativeUi;
window.__harvestUi={native:!!harvestNative,
 get ready(){return !!renderer&&!renderer.preparing&&!renderer.fatalError&&!session.busy&&!replacingWorld&&!presentationPreparation&&!graphicsRecovering&&!graphicsFault&&!simulationStopped&&!waitingRequests.size&&!frontMenu.isOpen();},
 get audio(){return {effects:soundEnabled,music:musicEnabled,effectsVolume:soundVolume,musicVolume};},
 get state(){return {preparing:renderer?.preparing,busy:session.busy||replacingWorld,front:frontMenu.isOpen(),speed:currentSpeed,waiting:waitingRequests.size,ui:harvestNative?.diagnostics()};},
 point(id){if(!harvestNative)return null;const d=harvestNative.diagnostics(),p=d.controls.find(c=>c.id===id)??d.targets.find(c=>c.nativeId===id);if(!p||p.disabled)return null;const h=harvestNative.hit(p.x,p.y);return (h?.control?.id??h?.piece.userData.nativeId)===id?p:null;},
 clickSpeed(speed){if(!harvestNative){const button=document.querySelector('[data-speed="'+speed+'"]');if(!button)throw Error('Missing legacy speed control');button.click();return;}
  const p=this.point('hud:speed:'+speed);if(!p)throw Error('Missing or occluded native speed control '+speed);
  // Preserve the existing browser timer's synthetic input cadence. Both
  // pointer edges go through NativeStage's real raycast/activation handlers.
  for(const type of ['pointerdown','pointerup'])document.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'mouse',pointerId:1,isPrimary:true,button:0,buttons:type==='pointerdown'?1:0,clientX:p.x,clientY:p.y}));
 }
};
if(harvestNative){const activated=harvestNative.options.onActivate;harvestNative.options.onActivate=id=>{const match=/^hud:speed:([0136])$/.exec(id),b=window.__sync;if(match&&b.active){const speed=Number(match[1]),old=b.view.received?.speed;if(speed>0&&old>0&&speed!==old)b.controls.push({speed,previousSpeed:old,at:performance.now(),delay:null,fullRateDelay:null});}return activated?.(id);};}
`;
// Keep one probe for development ESM and compiled QA packages. Inject before
// bundling so module bindings are renamed together by Vite, never by a regexp.
if(process.env.HARVEST_EMIT_PROBE){
 await writeFile(testOutputPath(process.env.HARVEST_EMIT_PROBE),JSON.stringify({prefix:probe,suffix:probeTail}));
 process.exit(0);
}
if(process.env.HARVEST_PREINSTRUMENTED==='1'&&process.env.HARVEST_TRACE==='1')throw Error('Compiled presentation probe does not contain the optional worker trace');
const {createWorld,applyCommand,serializeWorld}=await import('../src/sim/index.ts');
const targetUrl=new URL(process.env.HARVEST_URL??'http://127.0.0.1:5173/');
const offlineBuild=process.env.HARVEST_LOCAL_BUILD;
if(offlineBuild&&process.env.HARVEST_PREINSTRUMENTED!=='1')throw Error('Offline presentation requires a compiled probe');
for(const [key,value]of [['scenario','camp'],['e2e','1'],['size','250']])if(!targetUrl.searchParams.has(key))targetUrl.searchParams.set(key,value);
const report={date:new Date().toISOString(),cpu:os.cpus()[0].model,seconds,switches,initialSpeed,speedCycle,viewport:{width:1440,height:1000},contactStallDiagnostic:process.env.HARVEST_CONTACT_STALL==='1',protocol:'Native Chromium WebGPU, seed 42 / 250² / 3 colonists, rectangular designations, actual worker at initialSpeed; switches=true uses speedCycle every 2 seconds. Frame pose read from shared GPU inputs; no full-world serialization in frames. Runtime clock: 6 local ticks/s at 1x. 13 cells/s candidate bound includes neutral 6x travel (12 cells/s). An excess is continuous only on one unchanged confirmed segment or exactly one contiguous grid/GPU boundary with exact shared endpoint and timestamp; both witnessed legs stay within the contact envelope and independent time/pose/arc bounds. Raw candidates are reported separately.',phases:[]};
report.browserChannel=browserChannel;report.url=targetUrl.href;
const browser=await chromium.launch({channel:browserChannel,args:['--mute-audio']});
try{for(const action of (process.env.HARVEST_ACTIONS??'mine,chop').split(',')){
 const w=createWorld(42,250,250);w.tick=2000;w.deterioration.lastTick=w.tick; // Declared initial noon, no past exposure.
 // The physical path budget belongs to the current tick (as the engine does when it sets a world's tick).
 if(w.corePathBudget297)w.corePathBudget297.tick=w.tick;
 const p=w.pawns[0],c=action==='mine'?w.tiles.map((t,i)=>({t,x:i%250,z:Math.floor(i/250)})).filter(v=>v.t.terrain==='rock').sort((a,b)=>(a.x-p.x)**2+(a.z-p.z)**2-((b.x-p.x)**2+(b.z-p.z)**2))[0]:p;
 const command={type:'area',action,from:{x:Math.max(0,c.x-20),z:Math.max(0,c.z-20)},to:{x:Math.min(249,c.x+20),z:Math.min(249,c.z+20)}};
 if(!applyCommand(w,command).ok)throw Error('Designation rejected');
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[],failedRequests=[];page.setDefaultTimeout(30000);
 if(offlineBuild)await (await import('./local-build-router.mjs')).installLocalBuildRoutes(page.context(),offlineBuild,targetUrl.origin);
 page.on('requestfailed',request=>failedRequests.push({url:request.url(),failure:request.failure()?.errorText,resourceType:request.resourceType(),at:Date.now()}));
 if(process.env.HARVEST_TRACE==='1'){
  // Diagnostic only: compare worker publication with main-thread receipt in a
  // shared time origin. No production protocol or simulation state is changed.
  await page.route('**/src/bridge/simulation.worker.ts*',async route=>{
   const response=await route.fetch(),source=await response.text();
   if(!source.includes('stepWorld(world);'))throw Error('Worker diagnostic could not locate the step call');
   const instrumentation=`
let traceBatch=null,lastTraceWake=performance.now();
function tracedStep(w){const at=performance.now();try{return stepWorld(w);}finally{if(traceBatch)traceBatch.simulation+=performance.now()-at;}}
const originalTraceEncode=snapshots.encode.bind(snapshots);snapshots.encode=(...args)=>{const at=performance.now();try{return originalTraceEncode(...args);}finally{if(traceBatch)traceBatch.encoding+=performance.now()-at;}};
const originalTracePost=self.postMessage.bind(self);self.postMessage=(message,...rest)=>{const at=performance.now();if(message.type==='snapshot')message.__publishedAt=performance.timeOrigin+at;try{return originalTracePost(message,...rest);}finally{if(traceBatch)traceBatch.sending+=performance.now()-at;}};
const originalTraceAdvance=advanceSimulation;advanceSimulation=now=>{const at=performance.now();traceBatch={at:performance.timeOrigin+at,wakeGap:at-lastTraceWake,simulation:0,encoding:0,sending:0,fromTick:world?.tick,speed};lastTraceWake=at;try{return originalTraceAdvance(now);}finally{const batch=traceBatch;batch.toTick=world?.tick;batch.elapsed=performance.now()-at;traceBatch=null;originalTracePost({type:'trace-batch',batch});}};
`;
   await route.fulfill({response,body:source.replace('stepWorld(world);','tracedStep(world);')+instrumentation});
  });
  await page.addInitScript(()=>{const Original=window.Worker;window.Worker=class extends Original{constructor(...args){super(...args);this.addEventListener('message',({data})=>{const b=window.__sync;if(!b?.active)return;if(data.__publishedAt!==undefined)(b.workerSnapshots??=[]).push({tick:data.world.tick,speed:data.speed,stepMs:data.stepMs,published:data.__publishedAt-performance.timeOrigin,received:performance.now()});if(data.type==='trace-batch')(b.workerBatches??=[]).push({...data.batch,at:data.batch.at-performance.timeOrigin});});}};});
 }
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 if(process.env.HARVEST_PREINSTRUMENTED!=='1')await page.route('**/src/main.ts*',async route=>{const response=await route.fetch();await route.fulfill({response,body:probe+await response.text()+probeTail});});
 await page.addInitScript(data=>{
  localStorage.setItem('lisiere.audio.effects.enabled.v1','false');
  localStorage.setItem('lisiere.audio.music.enabled.v1','false');
  localStorage.setItem('lisiere.audio.effects.volume.v1','0');
  localStorage.setItem('lisiere.audio.music.volume.v1','0');
  localStorage.setItem('lisiere.save.v1',data);
 },serializeWorld(w));
 await page.goto(targetUrl.href);await page.waitForFunction(()=>!!window.__lisiere);
 await page.waitForFunction(()=>!!window.__sync&&!!window.__harvestUi);
 const native=await page.evaluate(()=>window.__harvestUi.native);
 const clickNative=async id=>{await page.waitForFunction(id=>!!window.__harvestUi.point(id),id).catch(async error=>{const near=await page.evaluate(id=>{const d=window.__harvestUi.state.ui;const all=[...(d?.controls??[]).map(c=>c.id+(c.disabled?' (disabled)':'')),...(d?.targets??[]).map(c=>c.nativeId)];const stem=id.split(/[-:]/)[0];return all.filter(x=>x&&x.includes(stem)).slice(0,40);},id);throw Error(`Native control ${id} not reachable; similar controls: ${near.join(', ')||'none'}`,{cause:error});});const p=await page.evaluate(id=>window.__harvestUi.point(id),id);await page.mouse.click(p.x,p.y);};
 const clickSpeed=async speed=>{if(native)await clickNative('hud:speed:'+speed);else await page.locator('[data-speed="'+speed+'"]').click();};
 if(native?(await page.evaluate(()=>{const a=window.__harvestUi.audio;return a.effects||a.music||a.effectsVolume!==0||a.musicVolume!==0;})):await page.locator('#sound-enabled').isChecked()||await page.locator('#music-enabled').isChecked())throw Error('Presentation checks must disable sound effects and music before play');
 report.uiInput=native?'NativeStage raycast; physical setup clicks and browser-timer pointer events':'legacy DOM controls';
 report.audio={effects:false,music:false,browserMuted:true};
 const prepareStarted=performance.now();
 await page.waitForFunction(()=>window.__harvestUi.native?window.__harvestUi.ready:!document.querySelector('.game-shell').inert&&!document.querySelector('[data-speed="0"]').disabled,undefined,{timeout:60000}).catch(async error=>{
  report.preparationFailure={action,errors,elapsed:performance.now()-prepareStarted,state:await page.evaluate(()=>({preparing:window.__sync?.view?.preparing,backend:window.__lisiere?.backend,tick:window.__lisiere?.world?.tick,text:document.querySelector('.front-menu')?.textContent,native:window.__harvestUi?.state}))};
  await page.screenshot({path:testOutputPath('artifacts/harvest-preparation-'+action+'-'+label+'.png')});throw error;
 });
 (report.preparation??=[]).push({action,ms:performance.now()-prepareStarted});
 await clickSpeed(0);
 if(native){await page.waitForFunction(()=>window.__harvestUi.ready&&window.__lisiere.speed===0);await clickNative('tab:menu');await clickNative('menu-load');await clickNative('select-save-lisiere.save.v1');await clickNative('load-selected');}
 else {await page.locator('[data-panel="menu"]').click();await page.locator('#load').click();}
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>window.__harvestUi.native?window.__harvestUi.ready&&window.__lisiere.speed===0:!document.querySelector('.game-shell').inert,undefined,{timeout:60000}).catch(async error=>{
  report.reloadFailure={action,errors,failedRequests,state:await page.evaluate(()=>({
   preparing:window.__sync?.view?.preparing,backend:window.__lisiere?.backend,tick:window.__lisiere?.world?.tick,
   notice:document.querySelector('#notice')?.textContent,incident:document.querySelector('#incident-panel')?.textContent,
   frontVisible:!document.querySelector('.front-menu')?.hidden,loadingVisible:!document.querySelector('#loading')?.hidden,native:window.__harvestUi?.state,
  }))};
  await page.screenshot({path:testOutputPath('artifacts/harvest-reload-'+action+'-'+label+'.png')});throw error;
 });
 let cpuProfiler;
 if(process.env.HARVEST_SPEED_TRACE==='1'){const cdp=await page.context().newCDPSession(page);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});const startedAt=await page.evaluate(()=>performance.now());await cdp.send('Profiler.start');cpuProfiler={cdp,startedAt};}
 await page.evaluate(()=>{window.__sync.active=true;});await clickSpeed(initialSpeed);
 if(switches)await page.evaluate(speeds=>{let i=0;window.__sync.switchTimer=setInterval(()=>window.__harvestUi.clickSpeed(speeds[i++%speeds.length]),2000);},speedCycle);
 await page.waitForFunction(start=>performance.now()-start>=0,await page.evaluate(s=>performance.now()+s*1000,seconds),{timeout:(seconds+15)*1000,polling:200});
 await page.evaluate(()=>clearInterval(window.__sync.switchTimer));await clickSpeed(0);
 const data=await page.evaluate(()=>{const b=window.__sync;b.active=false;const d=b.view.renderer.getContext().getConfiguration().device;return {workerBatches:b.workerBatches,workerSnapshots:b.workerSnapshots,adapter:{vendor:d.adapterInfo.vendor,architecture:d.adapterInfo.architecture},longTasks:b.longTasks,frames:b.frames,snapshots:b.snapshots,adopts:b.adopts,compiles:b.compiles,seeks:b.seeks??[],controls:b.controls,removals:b.removals,jumps:b.jumps,rawJumpCount:b.rawJumpCount,continuousTravelExcess:b.continuousTravelExcess,contactStalls:b.contactStalls,gaps:b.gaps,solidOccupancy:b.solidOccupancy,stepMs:b.stepMs,receptions:b.receptions,tick:b.view.world.tick,jobs:b.view.world.jobs.length};});
 if(!Number.isFinite(data.stepMs)||data.receptions<1)throw Error('Presentation probe did not observe the actual MAIN snapshot reception');
 const submitted=await page.evaluate(()=>{const b=window.__sync;return {submissions:b.submissions,frames:b.submittedFrames,jumps:b.submittedJumps,rawJumpCount:b.submittedRawJumpCount,continuousTravelExcessCount:b.submittedContinuousTravelExcess.length};});
 const starvation=presentationStarvations(data.frames);
 const starvedFrames=starvation.length;
 const trace=process.env.HARVEST_TRACE==='1'?{longTasks:data.longTasks,workerBatchMs:Object.fromEntries(['wakeGap','simulation','encoding','sending','elapsed'].map(k=>[k,stats((data.workerBatches??[]).filter(b=>b.speed>0).map(b=>b[k]))])),slowWorkerBatches:(data.workerBatches??[]).filter(b=>b.speed>0&&(b.elapsed>20||b.wakeGap>50)),workerDeliveryMs:stats((data.workerSnapshots??[]).map(s=>s.received-s.published)),workerPublicationGapMs:stats((data.workerSnapshots??[]).flatMap((s,i,a)=>i&&s.speed===a[i-1].speed?[s.published-a[i-1].published]:[])),starvationContext:starvation.slice(0,10).map(s=>({frames:data.frames.filter(f=>Math.abs(f.at-s.current.at)<300),snapshots:data.snapshots.filter(f=>Math.abs(f.at-s.current.at)<300),worker:(data.workerSnapshots??[]).filter(f=>Math.abs(f.received-s.current.at)<300),batches:(data.workerBatches??[]).filter(b=>Math.abs(b.at-s.current.at)<300)}))}:{};
 const phase={starvation:starvation.slice(0,10),starvedFrames,controls:data.controls,action,command,initialJobs:w.jobs.length,adapter:data.adapter,errors,tick:data.tick,remainingJobs:data.jobs,stepMs:data.stepMs,frames:stats(data.frames.filter(f=>f.dt>0).map(f=>f.dt)),frameCpu:stats(data.frames.map(f=>f.cpu)),lagTicks:stats(data.frames.map(f=>f.lag)),adoptions:stats(data.snapshots.map(s=>s.ms)),deliveries:stats(data.snapshots.filter(s=>s.method==='setWorld').map(s=>s.ms)),sceneApplications:stats(data.snapshots.filter(s=>s.method==='applyWorld').map(s=>s.ms)),jumpCount:data.jumps.length,jumps:data.jumps.slice(0,80),rawJumpCount:data.rawJumpCount,continuousTravelExcessCount:data.continuousTravelExcess.length,continuousTravelExcess:data.continuousTravelExcess.slice(0,10),contactStalls:data.contactStalls,gapCount:data.gaps.length,gaps:data.gaps.slice(0,5),solidOccupancyCount:data.solidOccupancy.length,solidOccupancy:data.solidOccupancy.slice(0,5),removals:data.removals,lagTimeline:data.frames.filter((_,i)=>i%240===0).map(f=>({tick:f.tick,play:f.play,lag:f.lag}))};report.phases.push(phase);console.log(JSON.stringify({action,frames:phase.frames,jumpCount:phase.jumpCount,rawJumpCount:phase.rawJumpCount,continuousTravelExcessCount:phase.continuousTravelExcessCount,solidOccupancyCount:phase.solidOccupancyCount}));
 // Preserve every original RAF alarm alongside submitted-frame qualification.
 // Skipped calls never drop elapsed wall time or erase a submission outage.
 phase.submissionDiagnostics={actualSubmissionCount:submitted.submissions.length,submittedFrameCount:submitted.frames.length,
  skippedFrameCount:data.frames.filter(f=>!f.submitted).length,multipleSubmissionFrames:data.frames.filter(f=>f.submissions>1),
  unpairedSubmissions:submitted.submissions.length-data.frames.reduce((n,f)=>n+f.submissions,0),
  frameMs:stats(submitted.frames.filter(f=>f.dt>0).map(f=>f.dt)),
  starvation:presentationStarvations(submitted.frames),stalls:presentationSubmissionStalls(data.frames),
  jumpCount:submitted.jumps.length,jumps:submitted.jumps.slice(0,80),rawJumpCount:submitted.rawJumpCount,continuousTravelExcessCount:submitted.continuousTravelExcessCount,
  rawJumpsWithUnsubmittedOperand:data.jumps.filter(j=>!j.previousWitness.submitted||!j.currentWitness.submitted).length,
  solidOccupancyCount:data.solidOccupancy.filter(s=>s.submitted).length,solidOccupancy:data.solidOccupancy.filter(s=>s.submitted).slice(0,80),
  solidOccupancySamples:data.solidOccupancy,
  activeRockOccupancyCount:data.solidOccupancy.filter(s=>s.submitted&&s.rock.activeSubmittedCellIndices>0).length,
  skippedFrames:data.frames.filter(f=>!f.submitted).slice(0,100)};
 if(process.env.HARVEST_SPEED_TRACE==='1'){
  // Main-thread side of each speed change: when the timeline adopted the new
  // speed, how much confirmed history it had against its new reserve, how long
  // playback waited, and the frames and World applications in between.
  phase.speedTrace=data.controls.map(c=>{
   const end=c.at+(c.delay??1000),adopt=data.adopts.find(a=>a.at>=c.at&&a.speed===c.speed&&a.previousSpeed===c.previousSpeed);
   const frames=data.frames.filter(f=>f.at>=c.at-20&&f.at<=end+20),snaps=data.snapshots.filter(s=>s.at>=c.at-5&&s.at<=end+5);
   const released=adopt&&adopt.buffering?data.adopts.find(a=>a.at>adopt.at&&!a.buffering)?.at??data.frames.find(f=>f.at>adopt.at&&!f.buffering)?.at:adopt?.at;
   const round=v=>v===null||v===undefined?null:Math.round(v*100)/100;
   return {switch:c.previousSpeed+'>'+c.speed,delay:round(c.delay),adoptAfter:round(adopt?adopt.at-c.at:null),history:round(adopt?adopt.latest-adopt.playBefore:null),reserve:round(adopt?.reserve),waited:round(adopt&&released!==undefined?released-adopt.at:null),seek:round(adopt?adopt.play-adopt.playBefore:null),
    longestFrame:round(Math.max(0,...frames.map(f=>f.dt))),longestFrameCpu:round(Math.max(0,...frames.map(f=>f.cpu))),applications:snaps.map(s=>s.method+':'+Math.round(s.ms)).join(' ')};
  });
  for(const row of phase.speedTrace)console.log('speed-trace '+JSON.stringify(row));
  // Between two speed changes: confirmed history ahead of the playhead (ticks),
  // sampled every 250 ms, and the share of frames played below the nominal rate.
  phase.historyTrace=data.controls.map((c,i)=>{
   const until=data.controls[i+1]?.at??Infinity,frames=data.frames.filter(f=>f.at>=c.at&&f.at<until&&f.dt>0);
   const samples=[];for(let at=c.at;at<Math.min(until,c.at+2000);at+=250){const f=frames.find(f=>f.at>=at);if(f)samples.push(Math.round(f.history*100)/100);}
   const slow=frames.filter(f=>f.fineRate<f.nominal-1e-9),waiting=frames.filter(f=>f.buffering);
   return {speed:c.speed,reserve:Math.round(c.speed*6*36)/1000,history:samples.join(' '),slowFrames:Math.round(100*slow.length/Math.max(1,frames.length))+'%',waitingFrames:waiting.length,incompatible:Math.round(100*frames.filter(f=>!f.compatible).length/Math.max(1,frames.length))+'%',frames:frames.length};
  });
  for(const row of phase.historyTrace)console.log('history-trace '+JSON.stringify(row));
  // The first half second after the run starts (a resume from pause): one row per frame.
  const first=data.frames[0]?.at??0;
  for(const f of data.frames.filter(f=>f.at<first+500))console.log('start-trace '+JSON.stringify({ms:Math.round((f.at-first)*10)/10,dt:Math.round(f.dt*10)/10,speed:f.speed,play:Math.round(f.play*1000)/1000,history:Math.round(f.history*1000)/1000,waiting:f.buffering,worldTick:f.tick,pawn:f.pawn}));
  for(const a of data.adopts.filter(a=>a.at<first+500))console.log('start-adopt '+JSON.stringify({ms:Math.round((a.at-first)*10)/10,tick:Math.round(a.tick*1000)/1000,speed:a.speed,was:a.previousSpeed,playBefore:Math.round(a.playBefore*1000)/1000,play:Math.round(a.play*1000)/1000,latest:Math.round(a.latest*1000)/1000,waiting:a.buffering}));
  // Program compilations requested in mid-game: start (ms after the run began),
  // wall duration, and the caller.
  const began=data.controls[0]?.at??0;
  phase.compileTrace=(data.compiles??[]).map(c=>({at:Math.round(c.at-began),ms:Math.round(c.ms),newBuilds:c.newBuilds,newPipelines:c.newPipelines,newVertex:c.newVertex,newFragment:c.newFragment,builds:c.builds,pipelines:c.pipelines,target:c.target,nearSwitch:data.controls.filter(k=>c.at+c.ms>=k.at&&c.at<=k.at+(k.delay??1000)).map(k=>k.previousSpeed+'>'+k.speed+':'+Math.round(k.delay??-1)).join(' '),stack:c.stack.replace(/https?:\/\/[^/]+\//g,'').replace(/\?[^:)]*/g,'')}));
  for(const row of phase.compileTrace)console.log('compile-trace '+JSON.stringify(row));
  for(const seek of data.seeks??[])console.log('seek-trace '+JSON.stringify({ms:Math.round(seek.at-(data.controls[0]?.at??0)),ticks:Math.round((seek.to-seek.from)*1000)/1000,from:Math.round(seek.from*1000)/1000,historyBefore:Math.round((seek.latest-seek.from)*1000)/1000,latestJump:Math.round((seek.latest-seek.latestBefore)*1000)/1000,speed:seek.speed,was:seek.previousSpeed,sinceReceipt:seek.sinceReceipt===null?null:Math.round(seek.sinceReceipt)}));
  // Main-thread CPU profile: for each slow speed change, where the time went
  // between the click and the first frame at the new rate.
  if(cpuProfiler){
   const {profile}=await cpuProfiler.cdp.send('Profiler.stop'),byId=new Map(profile.nodes.map(n=>[n.id,n])),parent=new Map();
   for(const n of profile.nodes)for(const c of n.children??[])parent.set(c,n.id);
   const name=n=>(n.callFrame.functionName||'(anon)')+' '+(n.callFrame.url.split('/').pop()||'').split('?')[0]+':'+(n.callFrame.lineNumber+1);
   const micros=ms=>profile.startTime+(ms-cpuProfiler.startedAt)*1000;
   phase.slowSpeedProfiles=data.controls.filter(c=>c.delay===null||c.delay>100).map(c=>{
    const from=micros(c.at),to=micros(c.at+(c.delay??1000)),self=new Map(),top=new Map();let at=profile.startTime,total=0;
    for(let i=0;i<profile.samples.length;i++){at+=profile.timeDeltas[i];if(at<from||at>to)continue;const node=byId.get(profile.samples[i]),ms=(profile.timeDeltas[i+1]??0)/1000;total+=ms;
     const key=name(node);self.set(key,(self.get(key)??0)+ms);
     // The outermost application frames of the sample tell which task it belongs to.
     const stack=[];for(let cur=node.id;cur!==undefined;cur=parent.get(cur))stack.push(name(byId.get(cur)));const outer=stack.filter(f=>!f.startsWith('(root)')).slice(-3).reverse().join(' > ');top.set(outer,(top.get(outer)??0)+ms);}
    const best=m=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k,v])=>Math.round(v)+'ms '+k);
    return {switch:c.previousSpeed+'>'+c.speed,delay:Math.round(c.delay??-1),sampledMs:Math.round(total),self:best(self),tasks:best(top)};
   });
   for(const row of phase.slowSpeedProfiles)console.log('slow-profile '+JSON.stringify(row));
   if(process.env.HARVEST_PROFILE_OUT)await (await import('node:fs/promises')).writeFile(process.env.HARVEST_PROFILE_OUT,JSON.stringify({...profile,pageNowAtStart:cpuProfiler.startedAt}));
  }
 }
 Object.assign(phase,trace,{failedRequests});
 // Preserve a completed phase even if the host interrupts the next page.
 await writeTestFile('artifacts/harvest-sync-'+label+'.json',JSON.stringify(report,null,2)+'\n');
 if(process.env.HARVEST_RECOVERY==='1'){
  await clickSpeed(6);
  // Exceed the 64-tick history at 36 ticks/s. This isolated page stall is outside
  // all timed performance data, and the independent tick assertion stays below.
  await page.evaluate(()=>{const end=performance.now()+2500;while(performance.now()<end){}});
  await page.waitForFunction(()=>{const v=window.__sync.view;return v.received.world.tick-v.timeline.tick<=64&&v.world.tick<=v.timeline.tick;},undefined,{timeout:3000});
  await clickSpeed(0);
  phase.recovery=await page.evaluate(()=>{const v=window.__sync.view;return {latest:v.received.world.tick,display:v.world.tick,play:v.timeline.tick,queued:v.presentation.size};});
  const r=phase.recovery;
  if(r.latest<phase.tick+64||r.display>r.play||r.play>r.latest||r.latest-r.play>64||r.queued>64)throw Error('Incoherent recovery: '+JSON.stringify(r));
 }
 await page.screenshot({path:testOutputPath('artifacts/harvest-'+action+'-'+label+'.png')});await page.close();
 if(process.env.HARVEST_DEBUG_PHASE)console.log(JSON.stringify({action,starvedFrames,controls:phase.controls,starvation:phase.starvation}));
 const verifySpeed=process.env.HARVEST_VERIFY_SPEED!=='0',verifyActions=process.env.HARVEST_VERIFY!=='0';
 if(verifySpeed&&verifyActions){
  phase.submittedQualification=qualifySubmittedHarvestPhase(phase,switches);
  if(!phase.submittedQualification.qualified)throw Error('Submitted harvest presentation regression: '+action+'; '+phase.submittedQualification.failures.join('; '));
 }else assertHarvestPhase(phase,verifySpeed,verifyActions,switches);
 }}finally{await browser.close();await writeTestFile('artifacts/harvest-sync-'+label+'.json',JSON.stringify(report,null,2)+'\n');}
