/** Freeze hunter on the real production Worker (presentation.worker.ts), run
 * in a Node worker thread like the performance guard: load a campaign save,
 * play at a given speed, and send the browser's own requests (right-click
 * option queries, then the chosen order; draft, moves, attacks, designations,
 * priorities, speed changes). docs/development/gel-simulation-20261209.md.
 * - The worker thread's event loop beats a shared counter every 10 ms. When
 *   it stops for PROBE_MS, the main thread samples the stack (source-mapped)
 *   through the inspector and lets it resume; after stallSeconds it pauses it
 *   for good and prints the stack, the locals and the last requests.
 * - A request still unanswered after 15 s while the loop keeps beating is the
 *   browser's "La simulation tarde à répondre" without a blocked thread: it is
 *   reported as NO REPLY.
 * npx esbuild scripts/freeze-hunt-worker.ts --bundle --platform=node --format=esm --sourcemap --outfile=tmp/freeze-hunt-worker.mjs
 * node --max-old-space-size=8192 tmp/freeze-hunt-worker.mjs <save.json> <minutes> <seed> [speed=6] [stallSeconds=20] */
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

if(isMainThread){
 const [file,minutesText='30',seedText='1',speedText='6',stallText='20']=process.argv.slice(2);
 const inspector=await import('node:inspector');
 const {SourceMap}=await import('node:module');
 const self=fileURLToPath(import.meta.url);
 let map:InstanceType<typeof SourceMap>|undefined;
 try{map=new SourceMap(JSON.parse(readFileSync(self+'.map','utf8')));}catch{/* raw locations */}
 const sab=new SharedArrayBuffer(16),beat=new Int32Array(sab);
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
 const frameText=(f:any)=>`${f.functionName||'(anonymous)'} ${where(f.location)}`;
 const history:string[]=[];
 const worker=new Worker(self,{workerData:{sab,file,minutes:Number(minutesText),seed:Number(seedText),speed:Number(speedText)},resourceLimits:{maxOldGenerationSizeMb:8192}});
 worker.on('message',(m:any)=>{if(m.kind==='action'){history.push(m.text);if(history.length>12)history.shift();}else console.error(m.text);});
 worker.on('error',e=>{console.error('WORKER ERROR',e);process.exit(3);});
 worker.on('exit',code=>{clearInterval(timer);console.error('worker exit',code);process.exit(code);});
 const stall=Number(stallText)*1000,PROBE=Number(process.env.PROBE_MS??1500);
 let last=-1,lastAt=Date.now(),probed=-1,nextProbe=0,busy=false,debuggerOn=false;
 // PROBE_EVERY_MS: further samples inside the same long task.
 const EVERY=Number(process.env.PROBE_EVERY_MS??1e9);
 const pauseNow=async()=>{if(!debuggerOn){await call('Debugger.enable');debuggerOn=true;}const paused=new Promise<any>(resolve=>{pausedResolve=resolve;});await call('Debugger.pause');return paused;};
 const timer=setInterval(async()=>{
  if(busy)return;
  const now=Date.now(),value=Atomics.load(beat,0);
  if(value!==last||value===0){last=value;lastAt=now;return;}
  if(now-lastAt>=PROBE&&(probed!==value||now>=nextProbe)&&now-lastAt<stall){
   probed=value;nextProbe=now+EVERY;busy=true;
   try{const params=await pauseNow(),same=Atomics.load(beat,0)===value;console.error(`PROBE task busy ${now-lastAt} ms at core ${beat[1]}${same?'':' (already finished)'}:\n    `+(params.callFrames as any[]).slice(0,16).map(frameText).join('\n    '));await call('Debugger.resume');}
   finally{busy=false;}
   return;
  }
  if(now-lastAt<stall)return;
  clearInterval(timer);
  console.error(`\n=== STALL: event loop blocked ${((now-lastAt)/1000).toFixed(0)} s at core ${beat[1]} ===`);
  console.error('last requests:\n  '+history.join('\n  '));
  const params=await pauseNow();
  console.error('stack:');
  for(const [index,frame] of (params.callFrames as any[]).slice(0,40).entries())console.error(`  #${index} ${frameText(frame)}`);
  for(const frame of (params.callFrames as any[]).slice(0,6)){
   const local=frame.scopeChain.find((s:any)=>s.type==='local');if(!local)continue;
   const props=await call('Runtime.getProperties',{objectId:local.object.objectId,ownProperties:true});
   const values=(props?.result??[]).map((p:any)=>`${p.name}=${p.value?.type==='object'?(p.value.className??'object')+(p.value.subtype==='array'?p.value.description:''):String(p.value?.value??p.value?.description)}`).join(', ');
   console.error(`  locals of ${frame.functionName||'(anonymous)'}: ${values.slice(0,600)}`);
  }
  await worker.terminate();process.exit(2);
 },100);
}else{
 const data=workerData as {sab:SharedArrayBuffer;file:string;minutes:number;seed:number;speed:number};
 const beat=new Int32Array(data.sab),port=parentPort!;
 const say=(text:string)=>port.postMessage({kind:'log',text});
 const act=(text:string)=>port.postMessage({kind:'action',text});
 // Beat around every task. The Worker chains its clock tasks through a
 // MessageChannel; Node drains up to a thousand queued port messages before
 // its timers run, so a timer beat alone would read a long chain of short
 // tasks as one blocked task. Each port handler is wrapped to beat on entry
 // and exit; the timer beat still covers idle time.
 setInterval(()=>{Atomics.add(beat,0,1);},10);
 {
  let owner:object|null=Object.getPrototypeOf(new MessageChannel().port1),descriptor:PropertyDescriptor|undefined;
  while(owner&&!(descriptor=Object.getOwnPropertyDescriptor(owner,'onmessage')))owner=Object.getPrototypeOf(owner);
  if(!owner||!descriptor?.set||!descriptor.get)throw Error('MessagePort.onmessage accessor not found');
  const {get,set}=descriptor;
  Object.defineProperty(owner,'onmessage',{configurable:true,enumerable:descriptor.enumerable,get(){return get.call(this);},
   set(handler:unknown){set.call(this,typeof handler==='function'?function(this:unknown,event:unknown){Atomics.add(beat,0,1);try{return (handler as (e:unknown)=>unknown).call(this,event);}finally{Atomics.add(beat,0,1);}}:handler);}});
 }
 const raw=readFileSync(data.file,'utf8'),parsed=JSON.parse(raw);
 const text=parsed.format==='lisiere-save'?gunzipSync(Buffer.from(parsed.payload,'base64')).toString('utf8'):raw;
 // A stale picture of the colony, only to aim requests: refusals are harmless.
 const initial=JSON.parse(text) as any,map=initial.worldMaps?.maps?.find((m:any)=>m.id===initial.worldMaps.selectedMapId)?.world??initial;
 const replies=new Map<number,any>();let lastCore=-1;
 const scope:any={onmessage:null,postMessage(message:any){
  if(message?.type==='reply')replies.set(message.id,message);
  const w=message?.publication?.world??message?.world;
  if((message?.type==='actor-frontier-297'||message?.type==='actor-phase-297')&&Number.isSafeInteger(message.toCore))lastCore=Math.max(lastCore,message.toCore);
  else if(Number.isSafeInteger(w?.tick))lastCore=Math.max(lastCore,w.tick*10+(w.phaseCore297??0));
  beat[1]=lastCore;
 }};
 (globalThis as any).self=scope;
 await import('../src/bridge/presentation.worker.ts');
 let nextRequest=1;
 const sent=new Map<number,{at:number;text:string}>();
 const request=(payload:any,label:string)=>{const id=nextRequest++;act(`core ${lastCore} #${id} ${label}: ${JSON.stringify(payload).slice(0,200)}`);sent.set(id,{at:Date.now(),text:label});scope.onmessage({data:{...payload,id}});return id;};
 const answer=async(id:number,ms=60_000)=>{const until=Date.now()+ms;while(!replies.has(id)&&Date.now()<until)await new Promise(r=>setTimeout(r,20));const r=replies.get(id);replies.delete(id);sent.delete(id);return r;};
 let state=data.seed>>>0||1;
 const rand=()=>{state=(state+0x6D2B79F5)>>>0;let t=state;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
 const pick=<T,>(list:readonly T[]):T|undefined=>list.length?list[Math.floor(rand()*list.length)]:undefined;
 const started=Date.now();
 const loaded=await answer(request({type:'load',data:text,threatPauseMode:'never'},'load'),600_000);
 if(!loaded?.ok){say('LOAD FAILED '+loaded?.reason);process.exit(4);}
 say(`loaded in ${((Date.now()-started)/1000).toFixed(0)} s`);
 await answer(request({type:'speed',speed:data.speed},'speed'));
 const colonists=(map.pawns??[]).filter((p:any)=>(p.faction??'colony')==='colony'&&!p.prisoner).map((p:any)=>p.id as number);
 const pawnIds=colonists.length?colonists:(map.pawns??[]).map((p:any)=>p.id as number);
 const others=(map.pawns??[]).map((p:any)=>p.id as number).concat((map.wildlife?.animals??[]).map((a:any)=>a.id as number));
 const width=map.width as number,height=map.height as number;
 const cells=[...(map.jobs??[]),...(map.structures??[]),...(map.resources??[]).slice(0,4000),...(map.piles??[]).filter((p:any)=>p.owner?.type==='ground').map((p:any)=>p.owner)].map((c:any)=>({x:c.x,z:c.z}));
 const cell=()=>rand()<0.8&&cells.length?pick(cells)!:{x:Math.floor(rand()*width),z:Math.floor(rand()*height)};
 const resources=(map.resources??[]) as {x:number;z:number;kind:string}[];
 const counts=new Map<string,number>();
 const count=(key:string)=>counts.set(key,(counts.get(key)??0)+1);
 // Requests left unanswered while the loop keeps beating.
 setInterval(()=>{const now=Date.now();for(const [id,s] of sent)if(now-s.at>15_000){say(`NO REPLY after ${((now-s.at)/1000).toFixed(0)} s: #${id} ${s.text} (core ${lastCore})`);sent.delete(id);}},1000);
 const end=started+data.minutes*60_000;let lastReport=Date.now();
 while(Date.now()<end){
  await new Promise(r=>setTimeout(r,100+rand()*900));
  const pawnId=pick(pawnIds);if(pawnId===undefined)break;
  const roll=rand();
  if(roll<0.45){
   const at=cell(),queue=rand()<0.2;
   const reply=await answer(request({type:'order-options',pawnId,x:at.x,z:at.z,queue},'order-options'));
   let options:any[]=[];try{options=JSON.parse(reply?.data??'[]');}catch{/* refused */}
   const option=pick(options.filter(o=>o.enabled));count('order-options');
   if(option){
    const command=option.haulTarget?{type:'order-haul',pawnId,target:option.haulTarget,queue}:option.consumePileId!==undefined?{type:'order-consume',pawnId,pileId:option.consumePileId,queue:false}:option.equipmentItemId!==undefined?{type:'order-equipment',pawnId,itemId:option.equipmentItemId,action:option.equipmentAction,queue}:option.cookStationId!==undefined?{type:'order-cook',pawnId,structureId:option.cookStationId,queue}:option.jobId?{type:'order-job',pawnId,jobId:option.jobId,queue}:undefined;
    if(command){const r=await answer(request({type:'command',command},'menu '+command.type));count(command.type+(r?.ok?' ok':' refused'));}
   }
  }else if(roll<0.6){const r=await answer(request({type:'command',command:{type:'draft',pawnIds:[pawnId],enabled:rand()<0.6}},'draft'));count('draft'+(r?.ok?' ok':' refused'));}
  else if(roll<0.72){const r=await answer(request({type:'command',command:{type:'draft-move',pawnIds:pawnIds.filter(()=>rand()<0.4),target:cell(),queue:rand()<0.15}},'move'));count('draft-move'+(r?.ok?' ok':' refused'));}
  else if(roll<0.78){const target=pick(others);if(target!==undefined){const r=await answer(request({type:'command',command:{type:rand()<0.6?'shoot':'melee',pawnIds:pawnIds.filter(()=>rand()<0.5),targetId:target}},'attack'));count('attack'+(r?.ok?' ok':' refused'));}}
  else if(roll<0.88){const kind=pick(['chop','mine','harvest','cut'] as const)!,r0=pick(resources.filter(r=>kind==='mine'?r.kind==='rock':r.kind!=='rock'));if(r0){const r=await answer(request({type:'command',command:{type:'designate',kind,x:r0.x,z:r0.z}},'designate'));count('designate'+(r?.ok?' ok':' refused'));}}
  else if(roll<0.94){const work=pick(['handle','art','clean','firefight','warden','basic','hunt','research','doctor','mine','gather','build','haul','grow','cook','craft'] as const)!;const r=await answer(request({type:'command',command:{type:'priority',pawnId,work,value:Math.floor(rand()*5)}},'priority'));count('priority'+(r?.ok?' ok':' refused'));}
  else{const r=await answer(request({type:'speed',speed:pick([1,3,6,data.speed])!},'speed'));count('speed'+(r?.ok?' ok':' refused'));}
  if(Date.now()-lastReport>60_000){lastReport=Date.now();say(`${((Date.now()-started)/60000).toFixed(1)} min, core ${lastCore}, heap ${((await import('node:v8')).getHeapStatistics().used_heap_size/1048576).toFixed(0)} MB`);}
 }
 say('requests: '+[...counts.entries()].sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${k} ${v}`).join(', '));
 process.exit(0);
}
