/** Freeze hunter (docs/development/gel-simulation-20261209.md): plays an
 * imported RimWorld save in a worker thread with seeded random player orders
 * (right-click menus, draft, moves, attacks, designations, priorities). The
 * main thread watches a shared heartbeat. A tick or order still running after
 * PROBE_MS gets one stack sample (source-mapped), then resumes; one still
 * running after stallSeconds is paused for good and reported with the last
 * orders and the top frames' locals. SLOW_MS reports finite slow operations.
 * SAVE_AT=n SAVE_FILE=f writes a checkpoint before local tick n; FROM=f
 * resumes it (same world and order stream), to replay one slow tick quickly.
 * PROFILE=a-b PROFILE_FILE=f records a CPU profile of local ticks a to b.
 * OWNER=1 plays like the Worker's exclusive owner: ticks read the owner-only
 * cell indexes, and each order first and last forgets the collection journals.
 * npx esbuild scripts/freeze-hunt.ts --bundle --platform=node --format=esm --sourcemap --outfile=tmp/freeze-hunt.mjs
 * node --max-old-space-size=8192 tmp/freeze-hunt.mjs <save.rws> <ticks> <seed> [stallSeconds] */
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const SLOW=Number(process.env.SLOW_MS??1500);

if(isMainThread){
 const [file,ticksText='36000',seedText='1',stallText='20']=process.argv.slice(2);
 const inspector=await import('node:inspector');
 const {SourceMap}=await import('node:module');
 const self=fileURLToPath(import.meta.url);
 let map:InstanceType<typeof SourceMap>|undefined;
 try{map=new SourceMap(JSON.parse(readFileSync(self+'.map','utf8')));}catch{/* raw locations */}
 const sab=new SharedArrayBuffer(32),beat=new Int32Array(sab);
 const session=new inspector.Session();session.connect();
 let workerSession:string|undefined,nextId=1;
 const waiting=new Map<number,(value:any)=>void>();
 let pausedResolve:((params:any)=>void)|undefined;
 session.on('NodeWorker.attachedToWorker',(m:any)=>{workerSession=m.params.sessionId;});
 session.on('NodeWorker.receivedMessageFromWorker',(m:any)=>{
  const msg=JSON.parse(m.params.message);
  if(msg.id&&waiting.has(msg.id)){waiting.get(msg.id)!(msg.result??msg.error);waiting.delete(msg.id);}
  else if(msg.method==='Debugger.paused'&&pausedResolve){pausedResolve(msg.params);pausedResolve=undefined;}
 });
 await new Promise<void>(resolve=>session.post('NodeWorker.enable',{waitForDebuggerOnStart:false},()=>resolve()));
 const call=(method:string,params:object={})=>new Promise<any>(resolve=>{const id=nextId++;waiting.set(id,resolve);session.post('NodeWorker.sendMessageToWorker',{sessionId:workerSession,message:JSON.stringify({id,method,params})});});
 const where=(loc:{lineNumber:number;columnNumber:number})=>{
  const entry=map?.findEntry(loc.lineNumber,loc.columnNumber) as {originalSource?:string;originalLine?:number;originalColumn?:number}|undefined;
  return entry?.originalSource?`${entry.originalSource.replace(/^.*?\/src\//,'src/')}:${entry.originalLine!+1}:${entry.originalColumn!+1}`:`bundle:${loc.lineNumber+1}:${loc.columnNumber+1}`;
 };
 const history:string[]=[];
 const worker=new Worker(self,{workerData:{sab,file,ticks:Number(ticksText),seed:Number(seedText)},resourceLimits:{maxOldGenerationSizeMb:8192}});
 worker.on('message',(m:any)=>{if(m.kind==='action'){history.push(m.text);if(history.length>12)history.shift();}else console.error(m.text);});
 worker.on('error',e=>{console.error('WORKER ERROR',e);process.exit(3);});
 worker.on('exit',code=>{clearInterval(timer);console.error('worker exit',code);process.exit(code);});
 const stall=Number(stallText)*1000,PROBE=Number(process.env.PROBE_MS??800);let last=-1,lastAt=Date.now(),probed=-1,nextProbe=0,busy=false,debuggerOn=false;
 const pauseNow=async()=>{if(!debuggerOn){await call('Debugger.enable');debuggerOn=true;}const paused=new Promise<any>(resolve=>{pausedResolve=resolve;});await call('Debugger.pause');return paused;};
 // A slow but finite tick/order: one stack sample taken inside it, then resumed.
 const probe=async(value:number,ms:number)=>{
  const phase=['?','tick','query','command','validate'][beat[1]!],tick=beat[2],pawn=beat[3];
  const params=await pauseNow(),same=Atomics.load(beat,0)===value;
  const frames=(params.callFrames as any[]).slice(0,14).map((f:any)=>`${f.functionName||'(anonymous)'} ${where(f.location)}`);
  console.error(`PROBE ${phase} tick ${tick} pawn ${pawn} busy ${ms} ms${same?'':' (already finished)'}:\n    `+frames.join('\n    '));
  await call('Debugger.resume');
 };
 const timer=setInterval(async()=>{
  if(busy)return;
  const now=Date.now(),value=Atomics.load(beat,0);
  // Loading/conversion has no heartbeat yet: watch from the first tick.
  if(value!==last||value===0){last=value;lastAt=now;return;}
  if(now-lastAt>=PROBE&&(probed!==value||now>=nextProbe)&&now-lastAt<stall&&beat[1]!==4){probed=value;nextProbe=now+Number(process.env.PROBE_EVERY_MS??1e9);busy=true;try{await probe(value,now-lastAt);}finally{busy=false;}return;}
  if(now-lastAt<stall)return;
  clearInterval(timer);
  console.error(`\n=== STALL: no progress for ${((now-lastAt)/1000).toFixed(0)} s — phase ${['?','tick','query','command','validate'][beat[1]!]} tick ${beat[2]} pawn ${beat[3]} ===`);
  console.error('last actions:\n  '+history.join('\n  '));
  const params=await pauseNow();
  console.error('stack:');
  for(const [index,frame] of (params.callFrames as any[]).slice(0,40).entries())console.error(`  #${index} ${frame.functionName||'(anonymous)'}  ${where(frame.location)}`);
  for(const frame of (params.callFrames as any[]).slice(0,6)){
   const local=frame.scopeChain.find((s:any)=>s.type==='local');if(!local)continue;
   const props=await call('Runtime.getProperties',{objectId:local.object.objectId,ownProperties:true});
   const values=(props?.result??[]).map((p:any)=>`${p.name}=${p.value?.type==='object'?(p.value.className??'object')+(p.value.subtype==='array'?p.value.description:''):String(p.value?.value??p.value?.description)}`).join(', ');
   console.error(`  locals of ${frame.functionName||'(anonymous)'}: ${values.slice(0,600)}`);
  }
  await worker.terminate();process.exit(2);
 },100);
}else{
 const v8=await import('node:v8');
 const {readRwsSave}=await import('../src/import/rimworld/rws-save.ts');
 const {convertRwsSave}=await import('../src/import/rimworld/convert.ts');
 const {validateWorld,serializeWorld,deserializeWorld}=await import('../src/sim/serialization.ts');
 const {stepWorld,applyCommand}=await import('../src/sim/engine.ts');
 const {isColonist}=await import('../src/sim/affiliation.ts');
 const {queryOrderOptions,orderOptionCommand378}=await import('../src/sim/player-orders.ts');
 const {personalOrderCommands378}=await import('../src/ui/order-queue-378.ts');
 const {withTerrainBlockedReadScope,withJournalTerrainReadScope}=await import('../src/sim/terrain-read-scope.ts');
 const {invalidateResourceJournal}=await import('../src/sim/resource-mutation-journal.ts');
 const {markPileIdentityUnknownWrite}=await import('../src/sim/pile-identity-directory.ts');
 const owner=process.env.OWNER?{}:undefined;
 const {footprintCells}=await import('../src/sim/definitions.ts');
 type World=import('../src/sim/types.ts').World;type Command=import('../src/sim/types.ts').Command;
 const data=workerData as {sab:SharedArrayBuffer;file:string;ticks:number;seed:number};
 const beat=new Int32Array(data.sab),port=parentPort!;
 const say=(text:string)=>port.postMessage({kind:'log',text});
 const act=(text:string)=>port.postMessage({kind:'action',text});
 let state=data.seed>>>0||1;
 const rand=()=>{state=(state+0x6D2B79F5)>>>0;let t=state;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
 const pick=<T,>(list:readonly T[]):T|undefined=>list.length?list[Math.floor(rand()*list.length)]:undefined;
 // FROM=<checkpoint.json> resumes a SAVE_AT checkpoint (world + fuzz stream).
 const from=process.env.FROM?JSON.parse(readFileSync(process.env.FROM,'utf8')) as {world:string;state:number;nextFuzz:number;n:number}:undefined;
 const w:World=from?deserializeWorld(from.world):deserializeWorld(serializeWorld(convertRwsSave(readRwsSave(readFileSync(data.file,'utf8')),{}).world));
 if(from)state=from.state;
 say(`loaded ${w.width}x${w.height}, ${w.pawns.filter(p=>isColonist(p)).length} colonists, seed ${data.seed}`);
 const free=()=>w.pawns.filter(p=>isColonist(p)&&!p.prisoner&&p.state!=='dead');
 const cellNear=(x:number,z:number,r:number)=>({x:Math.max(0,Math.min(w.width-1,x+Math.floor((rand()*2-1)*r))),z:Math.max(0,Math.min(w.height-1,z+Math.floor((rand()*2-1)*r)))});
 const targetCell=(pawn:{x:number;z:number})=>{
  const roll=rand();
  if(roll<0.2){const job=pick(w.jobs);if(job)return pick(footprintCells(job))??{x:job.x,z:job.z};}
  if(roll<0.4){const pile=pick(w.piles.filter(p=>p.owner.type==='ground'));if(pile&&pile.owner.type==='ground')return {x:pile.owner.x,z:pile.owner.z};}
  if(roll<0.55){const s=pick(w.structures);if(s)return {x:s.x,z:s.z};}
  if(roll<0.7){const other=pick(w.pawns);if(other)return {x:other.x,z:other.z};}
  if(roll<0.85)return cellNear(pawn.x,pawn.z,12);
  return {x:Math.floor(rand()*w.width),z:Math.floor(rand()*w.height)};
 };
 const timed=<T,>(phase:number,pawnId:number,label:string,run:()=>T):T=>{
  beat[1]=phase;beat[2]=w.tick;beat[3]=pawnId;
  const started=performance.now(),value=run(),ms=performance.now()-started;
  if(ms>SLOW)say(`SLOW ${label} ${ms.toFixed(0)} ms at tick ${w.tick}`);
  Atomics.add(beat,0,1);return value;
 };
 const apply=(command:Command,label:string)=>{
  act(`t${w.tick} ${label}: ${JSON.stringify(command).slice(0,240)}`);
  // Like the Worker's unknownRuntimeMutation: an order cannot inherit the clock's write witnesses.
  const forget=()=>{if(owner){markPileIdentityUnknownWrite();invalidateResourceJournal(w);}};
  forget();
  const result=timed(3,'pawnId' in command?Number(command.pawnId):0,`command ${command.type}`,()=>{try{return withTerrainBlockedReadScope(()=>applyCommand(w,command));}finally{forget();}});
  counts.set(command.type+(result.ok?' ok':' refused'),(counts.get(command.type+(result.ok?' ok':' refused'))??0)+1);
 };
 const counts=new Map<string,number>();
 const fuzz=()=>{
  const pawns=free();if(!pawns.length)return;
  const roll=rand(),pawn=pick(pawns)!;
  if(roll<0.45){
   const cell=targetCell(pawn),queue=rand()<0.2;
   act(`t${w.tick} right-click ${pawn.id} at ${cell.x},${cell.z}${queue?' (queue)':''}`);
   const options=timed(2,pawn.id,`order-options ${pawn.id} ${cell.x},${cell.z}`,()=>queryOrderOptions(w,pawn.id,cell,queue));
   const option=pick(options.filter(o=>o.enabled));
   if(option)for(const command of personalOrderCommands378(w,orderOptionCommand378(pawn.id,option) as Command,queue))apply(command,'menu');
   return;
  }
  if(roll<0.58){apply({type:'draft',pawnIds:[pawn.id],enabled:!pawn.draft} as Command,'draft');return;}
  const drafted=pawns.filter(p=>!!p.draft);
  if(roll<0.72&&drafted.length){const ids=drafted.filter(()=>rand()<0.6).map(p=>p.id);if(!ids.length)ids.push(drafted[0]!.id);const anchor=w.pawns.find(p=>p.id===ids[0])!;const target=rand()<0.7?cellNear(anchor.x,anchor.z,20):{x:Math.floor(rand()*w.width),z:Math.floor(rand()*w.height)};apply({type:'draft-move',pawnIds:ids,target,queue:rand()<0.15} as Command,'move');return;}
  if(roll<0.8&&drafted.length){const target=pick(w.pawns.filter(p=>!isColonist(p)&&p.state!=='dead'))??pick((w.wildlife?.animals??[]).filter(a=>a.state!=='dead'));if(target)apply({type:rand()<0.6?'shoot':'melee',pawnIds:drafted.map(p=>p.id),targetId:target.id} as Command,'attack');return;}
  if(roll<0.9){
   const kind=pick(['chop','mine','harvest','cut'] as const)!;
   const resource=pick(w.resources.filter(r=>kind==='mine'?r.kind==='rock':r.kind!=='rock'));
   if(resource)apply({type:'designate',kind,x:resource.x,z:resource.z} as Command,'designate');return;
  }
  if(roll<0.96){const work=pick(Object.keys(pawn.priorities??{}));if(work)apply({type:'priority',pawnId:pawn.id,work,value:Math.floor(rand()*5)} as Command,'priority');return;}
  if(drafted.length)apply({type:'draft',pawnIds:drafted.map(p=>p.id),enabled:false} as Command,'undraft');
 };
 let simMs=0;const started=performance.now();let nextFuzz=from?.nextFuzz??10;const saveAt=Number(process.env.SAVE_AT??0);
 const [profileFrom,profileTo]=(process.env.PROFILE??'0-0').split('-').map(Number) as [number,number];
 let profiler:import('node:inspector').Session|undefined;
 const post=(method:string,params?:object)=>new Promise<any>((ok,ko)=>profiler!.post(method,params??{},(e,r)=>e?ko(e):ok(r)));
 for(let n=(from?.n??0)+1;n<=data.ticks;n++){
  if(profileFrom&&n===profileFrom){const inspector=await import('node:inspector');profiler=new inspector.Session();profiler.connect();await post('Profiler.enable');await post('Profiler.setSamplingInterval',{interval:200});await post('Profiler.start');}
  if(n===saveAt){(await import('node:fs')).writeFileSync(process.env.SAVE_FILE??'checkpoint.json',JSON.stringify({world:serializeWorld(w),state,nextFuzz,n:n-1}));say(`checkpoint before local tick ${n} (world tick ${w.tick})`);}
  simMs+=timed(1,0,'tick',()=>{const t=performance.now();if(owner)withJournalTerrainReadScope(owner,()=>stepWorld(w));else stepWorld(w);return performance.now()-t;});
  if(profiler&&n===profileTo){const {profile}=await post('Profiler.stop');(await import('node:fs')).writeFileSync(process.env.PROFILE_FILE??'ticks.cpuprofile',JSON.stringify(profile));profiler.disconnect();profiler=undefined;say(`profile of local ticks ${profileFrom}-${profileTo} written`);}
  if(n>=nextFuzz){fuzz();nextFuzz=n+5+Math.floor(rand()*40);}
  if(n%3000===0||n===data.ticks){
   const errors=timed(4,0,'validate',()=>validateWorld(w));
   say(`tick ${n}/${data.ticks} sim ${(simMs/n).toFixed(1)} ms/tick errors ${errors.length} colonists ${free().length} drafted ${free().filter(p=>!!p.draft).length} heap ${(v8.getHeapStatistics().used_heap_size/1048576).toFixed(0)} MB elapsed ${((performance.now()-started)/1000).toFixed(0)} s`);
   if(errors.length){say('ERRORS '+errors.slice(0,8).join(' | '));}
  }
 }
 say('commands: '+[...counts.entries()].sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${k} ${v}`).join(', '));
 process.exit(0);
}
