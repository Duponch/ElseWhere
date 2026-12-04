// Exactness tool for publication work (not product code): the real presentation
// Worker (simulation + encoders + phase publisher) driven in Node under a
// VIRTUAL clock. Wall time and task delivery are the only nondeterministic
// inputs of the Worker loop; here both follow a fixed script, so two builds of
// the Worker that publish the same thing produce the same record, message for
// message. Each posted message is hashed over a canonical encoding of what a
// structured clone transmits: types, key order, exact doubles (-0 and NaN
// count), own undefined, typed arrays, and which objects are shared references.
// (The engine's own clone bytes also vary with the internal number
// representation, small integer or double, which no receiver can observe.)
// The final save is hashed too.
// Usage (bundle with esbuild first, once per source tree to compare):
//   npx esbuild scripts/publication-replay-record.ts --bundle --platform=node --format=esm --outfile=tmp/perf/replay-record.mjs
//   node tmp/perf/replay-record.mjs <save> <out.json> [macroTicks=60] [profile=mixed|fast|slow]
//   DUMP=<n> also writes message n as readable JSON, to diff two builds.
//   BENCH=1 times the same scripted workload instead (CPU and wall, from load to
//   the last tick; messages are cloned as postMessage would, not hashed).
// Then: node scripts/publication-replay-compare.mjs a.json b.json
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { serialize } from 'node:v8';
import {expandCorePhaseWire379} from './expand-core-phase-wire-379';
import {createFullRetainedCanonicalExpander379,createFilthCanonicalExpander} from './expand-full-retained-379';

const [savePath, outPath, ticksArg = '60', profile = 'mixed'] = process.argv.slice(2);
if (!savePath || !outPath) throw Error('Usage: replay-record <save> <out.json> [macroTicks] [profile]');
const wantedTicks = Number(ticksArg);
const text = (() => { const t = readFileSync(savePath, 'utf8'); const r = JSON.parse(t); return r.format === 'lisiere-save' ? gunzipSync(Buffer.from(r.payload, 'base64')).toString('utf8') : t; })();

// Virtual clock and controlled task delivery.
let now = 1000, wake: () => void = () => {};
const tasks: (() => void)[] = [];
performance.now = () => now;
(globalThis as any).setInterval = (callback: () => void, ms: number) => { if (ms !== 20) throw Error('Unexpected interval ' + ms); wake = callback; return 0; };
class ControlledChannel {
  port1: any = { onmessage: null, unref() {} };
  port2: any = { postMessage: (data: unknown) => { tasks.push(() => this.port1.onmessage?.({ data })); }, unref() {} };
}
(globalThis as any).MessageChannel = ControlledChannel;
// Scripted task durations (ms), a fixed pseudo-random sequence per profile.
let seed = 0x2f6e2b1;
const next = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const taskMs = (): number => {
  const r = next();
  if (profile === 'fast') return 0.25;
  if (profile === 'slow') return r < .5 ? 9 : r < .9 ? 60 : 140;
  return r < .55 ? 0.5 : r < .8 ? 6 : r < .93 ? 25 : r < .98 ? 70 : 150;
};

interface Row { n: number; at: number; type: string; kind?: string; tick?: number; core?: number; bytes: number; sha: string; wireBytes?:number; transferredBytes?:number }
const rows: Row[] = [], replies = new Map<number, any>();
const actorFrames: unknown[] = [];
const confirmedWorlds: {epoch:number;revision:number;sha:string}[] = [];
const audioEvents:unknown[]=[];
let statePhases=0,allocatorEdits=0,retainedGraphicAnchors=0;
const sectionEdits=new Map<string,{phases:number;writes:number}>();
let verifyAdopt:undefined|((message:any)=>any),adoptedFulls=0,adoptedPhases=0;
let lastTick = -1, firstTick = -1;
const sha = (buffer: Uint8Array | string) => createHash('sha256').update(buffer).digest('hex');
/** Canonical walk; returns the hash, the encoded size and, on request, the
 * paths of shared references (first path -> later paths). */
function canonical(message: unknown, shared?: string[]): { sha: string; bytes: number } {
  const hash = createHash('sha256'), seen = new Map<object, { index: number; path: string }>();
  let chunk: string[] = [], pending = 0, bytes = 0;
  const put = (text: string) => { chunk.push(text); pending += text.length; bytes += text.length; if (pending > 65536) { hash.update(chunk.join('')); chunk = []; pending = 0; } };
  const bits = new Float64Array(1), words = new Uint32Array(bits.buffer);
  const walk = (v: unknown, path: string): void => {
    if (v === undefined) return put('u'); if (v === null) return put('n');
    if (typeof v === 'boolean') return put(v ? 't' : 'f');
    if (typeof v === 'number') { bits[0] = v; return put('d' + words[0]!.toString(36) + '.' + words[1]!.toString(36)); }
    if (typeof v === 'string') return put('s' + v.length + ':' + v);
    if (typeof v !== 'object') throw Error('Unsupported value in a posted message at ' + path);
    const known = seen.get(v);
    if (known) { shared?.push(known.path + ' <- ' + path); return put('r' + known.index); }
    seen.set(v, { index: seen.size, path });
    if (ArrayBuffer.isView(v)) { const view = v as unknown as { constructor: { name: string }; buffer: ArrayBuffer; byteOffset: number; byteLength: number }; put('b' + view.constructor.name + view.byteLength); hash.update(chunk.join('')); chunk = []; pending = 0; hash.update(new Uint8Array(view.buffer, view.byteOffset, view.byteLength)); bytes += view.byteLength; return; }
    if (Array.isArray(v)) { put('a' + v.length); for (let i = 0; i < v.length; i++) { if (!(i in v)) put('h'); else walk(v[i], shared ? path + '[' + i + ']' : path); } return; }
    const keys = Object.keys(v); put('o' + keys.length);
    for (const key of keys) { put('k' + key.length + ':' + key); walk((v as Record<string, unknown>)[key], shared ? path + '.' + key : path); }
  };
  walk(message, '$'); hash.update(chunk.join(''));
  return { sha: hash.digest('hex'), bytes };
}
// Frontier path patches (CorePathKeep297), rebuilt here as the documented
// reader does, independently of it: a row listed in `paths297` carries no
// cells, and its path is the tail of the path held for that actor (from the
// last complete publication, its last row or its last pose patch). The record
// then hashes the complete rows, so a build that sends path patches and one
// that sends every cell compare equal exactly when they present the same paths.
const heldPaths = new Map<number, readonly unknown[]>();
// Full actor columns: independent literal reconstruction, not the product
// reader. No numerical quantisation or key/array reordering is permitted.
const heldActorLists = new Map<string, any[]>();
const expandFullRetained=createFullRetainedCanonicalExpander379();
const expandFilth=createFilthCanonicalExpander();
// Rebuild the literal allocator independently of the product phase reader.
// Message and World hashes can then compare a combined phase with the old Full.
let sectionWorld:{epoch:number;revision:number;core:number;nextId:number;speed:number;world:any}|undefined;
function applySectionRows(before:any[],delta:any):any[]{
 const result=before.slice(0,delta.length);
 let last=-1;
 for(const [index,value] of delta.rows){
  if(!(index>last&&index<=result.length&&index<delta.length))throw Error('Broken resident section row');
  result[index]=value;last=index;
 }
 if(result.length!==delta.length)throw Error('Missing resident section row');
 return result;
}
function expandSectionPhase(message:any):any {
  if(message?.type==='resident-publication'&&message.publication?.type==='campaign-only'){sectionWorld=undefined;return message;}
  if(message?.type!=='resident-section-phase'&&message?.type!=='resident-publication'||message.publication?.type!=='snapshot')return message;
  const {publication}=message,{world}=publication,core=world.tick*10+(world.phaseCore297??0);
  let nextId=world.nextId;
  if(message.type==='resident-section-phase'){
    const phase=message.phase;
    const permittedSpeed=phase.retainGraphics==='actors'
      ?sectionWorld?.speed===publication.speed&&[1,3,6].includes(publication.speed)&&core>sectionWorld.core
      :publication.speed===6&&(phase.retainGraphics===undefined||phase.retainGraphics===true);
    if(!sectionWorld||world.nextId!==0||publication.kind!=='delta'||!permittedSpeed||phase.epoch!==sectionWorld.epoch
       ||phase.epoch!==publication.epoch||phase.baseRevision!==sectionWorld.revision||phase.baseRevision!==publication.baseRevision
       ||phase.revision!==sectionWorld.revision+1||phase.revision!==publication.revision||phase.fromCore!==sectionWorld.core||phase.toCore!==core||core<sectionWorld.core)throw Error('Broken resident section phase predecessor');
    const written=Object.hasOwn(phase,'allocator');
    nextId=written?phase.allocator:sectionWorld.nextId;
    if(!Number.isSafeInteger(nextId)||nextId<sectionWorld.nextId||written&&nextId===sectionWorld.nextId)throw Error('Broken resident allocator delta');
    statePhases++;if(written)allocatorEdits++;if(phase.retainGraphics===true||phase.retainGraphics==='actors')retainedGraphicAnchors++;
    const literal={...world,nextId};
    for(const [key,edits] of Object.entries(phase.sections??{}) as [string,any][]){
      const prior=sectionWorld.world[key];
      if(world[key]!==0||prior===null||typeof prior!=='object')throw Error('Missing resident section predecessor');
      const count=sectionEdits.get(key)??{phases:0,writes:0};
      if(Array.isArray(prior)){literal[key]=applySectionRows(prior,edits);count.writes+=edits.rows.length;}
      else{
        const next={...prior};
        for(const [field,value] of edits.fields){if(!Object.hasOwn(prior,field))throw Error('Unknown resident section field');Object.defineProperty(next,field,{value,writable:true,enumerable:true,configurable:true});}
        if(edits.owners)next.owners=applySectionRows(prior.owners,edits.owners);
        for(const [field,rows] of edits.history??[]){
          if(!['history407','letters352'].includes(key)||!Object.hasOwn(prior,field)||!Array.isArray(prior[field]))throw Error('Unknown history or letter list');
          next[field]=applySectionRows(prior[field],rows);
          count.writes+=rows.rows.length;
        }
        literal[key]=next;count.writes+=edits.fields.length+(edits.owners?.rows.length??0);
      }
      count.phases++;sectionEdits.set(key,count);
    }
    const {phase:_phase,...envelope}=message;
    message={...envelope,type:'resident-publication',publication:{...publication,world:literal}};
  }
  sectionWorld={epoch:publication.epoch,revision:publication.revision,core,nextId,speed:publication.speed,world:message.publication.world};
  return message;
}
// Private resource columns are expanded directly from the wire format here.
// This deliberately imports neither the product row decoder nor its ownership
// facts: the preceding C9 message hashes remain the literal-value oracle.
function expandResourceColumns(message:any):any {
  if(message?.type!=='resident-publication'||message.publication?.type!=='snapshot'||!message.auxiliary?.resources)return message;
  const packet=message.publication,section=message.auxiliary.resources;
  if(section.checkpoint!==(packet.kind==='checkpoint'))throw Error('Resource column checkpoint mismatch');
  const scalarNumbers=new Set(['id','x','z','amount','growth','growthTick','growthThermalFactor','damage']);
  const scalarStrings=new Set(['kind','species','growthLight','stone']);
  const define=(record:any,key:string,value:unknown)=>Object.defineProperty(record,key,{value,writable:true,enumerable:true,configurable:true});
  let rows:any[]|undefined;
  if(section.rows!==null){
    const source=section.rows,objects:any[]=[];let at=0;
    for(const layout of source.objectLayouts){
      const keys=source.objectShapes[layout];if(!Array.isArray(keys))throw Error('Unknown nested resource layout');const record:any={};
      for(const key of keys){if(at>=source.objectNumbers.length)throw Error('Truncated nested resource columns');const n=source.objectNumbers[at++];define(record,key,Number.isNaN(n)?undefined:n);}
      objects.push(record);
    }
    if(at!==source.objectNumbers.length)throw Error('Trailing nested resource columns');
    rows=[];at=0;
    for(const layout of source.layouts){
      const keys=source.shapes[layout];if(!Array.isArray(keys))throw Error('Unknown resource layout');const record:any={};
      for(const key of keys){
        if(at>=source.numbers.length)throw Error('Truncated resource columns');const n=source.numbers[at++];let value:unknown;
        if(Number.isNaN(n))value=undefined;
        else if(scalarNumbers.has(key))value=n;
        else if(scalarStrings.has(key)){if(!Number.isSafeInteger(n)||n<0||n>=source.strings.length)throw Error('Unknown resource string');value=source.strings[n];}
        else if(key==='sown291'){if(n!==0&&n!==1)throw Error('Invalid resource boolean');value=n===1;}
        else if(key==='plantLife'||key==='blight'){if(!Number.isSafeInteger(n)||n<0||n>=objects.length)throw Error('Unknown resource nested object');value=objects[n];}
        else throw Error('Unknown resource column field '+key);
        define(record,key,value);
      }
      rows.push(record);
    }
    if(at!==source.numbers.length)throw Error('Trailing resource columns');
  }
  let publication:any;
  if(packet.kind==='checkpoint'){
    if(packet.world.resources!==0||!rows)throw Error('Resource checkpoint marker mismatch');publication={...packet,world:{...packet.world,resources:rows}};
  }else if(packet.resources){
    if(packet.resources.upserted!==0||!rows)throw Error('Resource upsert marker mismatch');publication={...packet,resources:{...packet.resources,upserted:rows}};
  }else {if(rows)throw Error('Resource rows without patch');publication=packet;}
  const {resources:_resources,...auxiliary}=message.auxiliary;return {...message,publication,auxiliary};
}
// Structure ownership leaves its literal wire values untouched. The new
// negotiation header carries no value and is removed from canonical messages.
function expandStructureOwnership(message:any):any {
  if(message?.type!=='resident-publication'||message.publication?.type!=='snapshot'||!message.auxiliary?.structures)return message;
  const packet=message.publication,section=message.auxiliary.structures;
  if(section.epoch!==packet.epoch||section.revision!==packet.revision||section.checkpoint!==(packet.kind==='checkpoint')||packet.kind==='delta'&&section.baseRevision!==packet.baseRevision)throw Error('Structure ownership header mismatch');
  const {structures:_structures,...auxiliary}=message.auxiliary;return {...message,auxiliary};
}
function expandActors(message: any): any {
  if (message?.type === 'resident-publication' && message.publication?.type === 'campaign-only') { heldActorLists.clear(); return message; }
  if (message?.type !== 'resident-publication' || message.publication?.type !== 'snapshot') return message;
  const packet = message.publication, section = message.auxiliary?.actors;
  if (packet.kind === 'checkpoint') heldActorLists.clear();
  if (!section) { heldActorLists.clear(); return message; }
  const world = { ...packet.world };
  for (const key of ['pawns', 'animals']) {
    const list = section[key], root = key === 'pawns' ? world : world.wildlife;
    if (list.mode === 'literal') { heldActorLists.delete(key); continue; }
    const old = list.reset ? [] : heldActorLists.get(key);
    if (!old || root?.[key] !== 0) throw Error('Actor column without literal predecessor: ' + key);
    const byId = new Map<number, any>(old.map(row => [row.id, structuredClone(row)]));
    for (const id of list.removed) if (!byId.delete(id)) throw Error('Removed actor absent');
    for (const row of list.full) byId.set(row.id, row);
    const target = (id: number, index: number): [any, string] => {
      const row = byId.get(id), name = row && Object.keys(row)[index];
      if (name === undefined || name === 'id') throw Error('Invalid actor column');
      return [row, name];
    };
    for (let i = 0; i < list.numbers.length; i += 3) { const [r,k] = target(list.numbers[i], list.numbers[i+1]); r[k] = list.numbers[i+2]; }
    for (const [id,index,value] of list.values) { const [r,k] = target(id,index); r[k] = value; }
    for (let i = 0; i < list.tails.length; i += 3) { const [r,k] = target(list.tails[i],list.tails[i+1]); r[k] = r[k].slice(list.tails[i+2]); }
    const rows = list.order ? list.order.map((id: number) => byId.get(id)) : [...byId.values()];
    if (rows.length !== list.count || rows.some((r: any) => !r)) throw Error('Actor column extent');
    heldActorLists.set(key, structuredClone(rows));
    if (key === 'pawns') world.pawns = rows; else world.wildlife = { ...world.wildlife, animals: rows };
  }
  const { actors: _actors, ...auxiliary } = message.auxiliary;
  return { ...message, publication: { ...packet, world }, auxiliary };
}
function expandPaths(message: any): any {
  if (message?.type === 'resident-publication' && message.publication?.type === 'snapshot') {
    const world = message.publication.world; heldPaths.clear();
    for (const actor of [...world?.pawns ?? [], ...world?.wildlife?.animals ?? [], ...world?.mechanoids ?? []]) heldPaths.set(actor.id, structuredClone(actor.path));
    return message;
  }
  if (message?.type !== 'actor-frontier-297' && message?.type !== 'actor-phase-297') return message;
  const keeps = new Map<number, number>((message.paths297 ?? []).map((row: any) => [row.id, row.keep]));
  const actors = message.actors.map((row: any) => {
    const keep = keeps.get(row.id); if (keep === undefined) return row;
    const held = heldPaths.get(row.id); if (!held || keep > held.length || row.fields.path.length !== 0) throw Error(`Path patch without a held path for actor ${row.id}`);
    return { ...row, fields: { ...row.fields, path: held.slice(held.length - keep) } };
  });
  for (const row of actors) heldPaths.set(row.id, row.fields.path);
  for (const pose of message.poses297 ?? []) heldPaths.set(pose.id, pose.actor.path);
  if (!keeps.size) return message;
  const { paths297: _paths, ...rest } = message; return { ...rest, actors };
}
// Compact resource updates of a complete publication (growth tuples, plant age
// tuples), rebuilt here, independently of the readers, into the complete
// records they stand for; they are then merged with the complete upserts and
// sorted by id. A build that sends a tuple and one that sends the whole record
// compare equal exactly when the record rebuilt from the tuple (from the record
// held since the previous publication) is the record the other build sent.
const heldResources = new Map<number, any>();
let heldResourceOrder:number[]=[];
function expandResources(message: any): any {
  if (message?.type !== 'resident-publication' || message.publication?.type !== 'snapshot') return message;
  const publication = message.publication;
  if (publication.kind === 'checkpoint') { heldResources.clear();heldResourceOrder=[]; for (const resource of publication.world.resources ?? []){heldResources.set(resource.id, structuredClone(resource));heldResourceOrder.push(resource.id);} return message; }
  const changes = publication.resources; if (!changes) return message;
  const touched = new Map<number, any>();
  for (const id of changes.removed) heldResources.delete(id);
  if(changes.removed.length){const gone=new Set(changes.removed);heldResourceOrder=heldResourceOrder.filter(id=>!gone.has(id));}
  for (const resource of changes.upserted){if(!heldResources.has(resource.id))heldResourceOrder.push(resource.id);touched.set(resource.id, structuredClone(resource));}
  if(changes.order)heldResourceOrder=[...changes.order];
  const growth: Float64Array | undefined = changes.growth, life: Float64Array | undefined = changes.life;
  for (let i = 0; growth && i < growth.length; i += 4) {
    const id = growth[i]!, old = heldResources.get(id); if (!old || touched.has(id)) throw Error(`Growth tuple without a held resource ${id}`);
    const next = { ...old, growth: growth[i + 1], growthTick: growth[i + 2] };
    if (Number.isNaN(growth[i + 3]!)) delete next.growthThermalFactor; else next.growthThermalFactor = growth[i + 3];
    touched.set(id, next);
  }
  for (let i = 0; life && i < life.length; i += 4) {
    const id = life[i]!, old = heldResources.get(id); if (!old?.plantLife || touched.has(id)) throw Error(`Plant age tuple without a held record ${id}`);
    touched.set(id, { ...old, plantLife: { ...old.plantLife, age: life[i + 1], darkTicks: life[i + 2], nextCheck: life[i + 3] } });
  }
  for (const [id, resource] of touched) heldResources.set(id, resource);
  const { growth: _growth, life: _life, ...rest } = changes;
  return { ...message, publication: { ...publication, resources: { ...rest, upserted: [...touched.values()].sort((a, b) => a.id - b.id) } } };
}
// Pile rot clock tuples (`piles.rotClock`), rebuilt here independently of the
// readers into the complete piles they stand for. Pile updates are then put
// in one canonical form for every build: new piles keep their upsert order
// (the receiver appends them in that order), updates of held piles follow,
// sorted by id (their order does not change the receiver's array). A build
// that sends a tuple and one that sends the whole pile compare equal exactly
// when the pile rebuilt from the tuple is the pile the other build sent.
const heldPiles = new Map<number, any>();
function expandPiles(message: any): any {
  if (message?.type !== 'resident-publication' || message.publication?.type !== 'snapshot') return message;
  const publication = message.publication;
  if (publication.kind === 'checkpoint') { heldPiles.clear(); for (const pile of publication.world.piles ?? []) heldPiles.set(pile.id, structuredClone(pile)); return message; }
  const changes = publication.piles; if (!changes) return message;
  const created: any[] = [], updated = new Map<number, any>();
  for (const id of changes.removed) heldPiles.delete(id);
  for (const pile of changes.upserted) (heldPiles.has(pile.id) ? updated.set(pile.id, structuredClone(pile)) : created.push(structuredClone(pile)));
  const rot: Float64Array | undefined = changes.rotClock;
  for (let i = 0; rot && i < rot.length; i += 4) {
    const id = rot[i]!, old = heldPiles.get(id); if (!old || updated.has(id)) throw Error(`Rot tuple without a held pile ${id}`);
    updated.set(id, { ...old, rot: Number.isNaN(rot[i + 3]!) ? { progress: rot[i + 1], atTick: rot[i + 2] } : { progress: rot[i + 1], atTick: rot[i + 2], rate: rot[i + 3] } });
  }
  for (const pile of created) heldPiles.set(pile.id, pile);
  for (const [id, pile] of updated) heldPiles.set(id, pile);
  const { rotClock: _rot, ...rest } = changes;
  return { ...message, publication: { ...publication, piles: { ...rest, upserted: [...created, ...[...updated.values()].sort((a, b) => a.id - b.id)] } } };
}
const scope: any = {
  onmessage: null,
  postMessage(message: any,transfer?:ArrayBuffer[]) {
    if(message?.type==='fault')throw Error('Publication replay stopped: '+message.reason);
    if (message?.type === 'reply') replies.set(message.id, message);
    // BENCH=1: a fixed-workload timing bench. Each message pays the structured
    // clone a browser pays at postMessage; nothing is hashed or expanded.
    if (process.env.BENCH) {
      verifyAdopt?.(message);
      structuredClone(message,transfer?.length?{transfer}:undefined);
      const t = message?.publication?.world?.tick ?? message?.world?.tick ?? message?.summary?.tick;
      if (typeof t === 'number') { lastTick = Math.max(lastTick, t); if (firstTick < 0) firstTick = t; }
      rows.push({ n: rows.length, at: now, type: String(message?.type), ...message?.publication?.kind ? { kind: message.publication.kind } : {}, bytes: 0, sha: '' });
      return;
    }
    // Retain the real wire extent, but compare its independently reconstructed
    // literal graph with the historical packet hashes (including aliases).
    const physicalPhase=message?.type==='actor-frontier-297'||message?.type==='actor-phase-297';
    const wireBytes=physicalPhase?serialize(message).byteLength:undefined,transferredBytes=transfer?.reduce((sum,buffer)=>sum+buffer.byteLength,0);
    if(transfer?.length)message=structuredClone(message,{transfer});
    const adopted=verifyAdopt?.(message);
    message=expandCorePhaseWire379(message);
    message=expandSectionPhase(message);
    if(process.env.VERIFY_ADOPTION){
      const cues=message.audioCues??message.publication?.audioCues;
      if(cues)audioEvents.push(...structuredClone(cues));
      if(adopted){const p=message.publication;confirmedWorlds.push({epoch:p.epoch,revision:p.revision,sha:canonical(adopted).sha});}
    }
    // RAW=1 records the literal phase envelopes (without expanding frontier
    // path patches or other prior-version columns). Graph transport itself is
    // always reconstructed so its raw logical content remains comparable.
    if (!process.env.RAW) message = expandPiles(expandResources(expandPaths(expandActors(expandResourceColumns(expandStructureOwnership(expandFullRetained(expandFilth(message))))))));
    // The following nested jobs phase may borrow rows that travelled in an
    // earlier ordinary resident codec, even when its wire world used a marker.
    if(sectionWorld&&message?.type==='resident-publication'&&message.publication?.type==='snapshot')
      sectionWorld.world=(process.env.RAW?expandFullRetained(message):message).publication.world;
    if(adopted&&message?.type==='resident-publication'&&message.publication?.type==='snapshot'){
      const w=message.publication.world;
      if(canonical(adopted.pawns).sha!==canonical(w.pawns).sha||canonical(adopted.wildlife?.animals).sha!==canonical(w.wildlife?.animals).sha)throw Error('Resident actor adoption differs from independent reconstruction');
      if(canonical(adopted.resources).sha!==canonical(heldResourceOrder.map(id=>heldResources.get(id))).sha)throw Error('Resident resource adoption differs from independent reconstruction');
      if(canonical(adopted.jobs).sha!==canonical(w.jobs).sha||canonical(adopted.thermal).sha!==canonical(w.thermal).sha)throw Error('Resident retained Full adoption differs from independent reconstruction');
      if(!process.env.RAW&&canonical(adopted.filth).sha!==canonical(w.filth).sha)throw Error('Resident filth adoption differs from independent reconstruction');
    }
    if(process.env.ACTOR_FRAMES && message?.type==='resident-publication' && message.publication?.type==='snapshot'){
      const p=message.publication, w=p.world;
      actorFrames.push(structuredClone({type:p.type,kind:p.kind,epoch:p.epoch,revision:p.revision,baseRevision:p.baseRevision,stepMs:p.stepMs,speed:p.speed,
        world:{nextId:w.nextId,tick:w.tick,pawns:w.pawns,...w.wildlife===undefined?{}:{wildlife:{animals:w.wildlife.animals}}}}));
    }
    const tick = message?.publication?.world?.tick ?? message?.world?.tick ?? message?.summary?.tick;
    if (typeof tick === 'number') { lastTick = Math.max(lastTick, tick); if (firstTick < 0) firstTick = tick; }
    // A reply's save text is hashed apart; operation progress carries wall durations only in older builds.
    const shared: string[] | undefined = process.env.DUMP !== undefined && rows.length === Number(process.env.DUMP) ? [] : undefined;
    const encoded = canonical(message, shared);
    if (shared) writeFileSync(`${outPath}.msg${rows.length}.shared.txt`, shared.join(String.fromCharCode(10)));
    // DUMP=<n>: also write message n as readable JSON beside the record, to diff two builds.
    if (process.env.DUMP !== undefined && rows.length === Number(process.env.DUMP)) writeFileSync(`${outPath}.msg${rows.length}.json`, JSON.stringify(message, (_k, v) => v === undefined ? '__undefined__' : ArrayBuffer.isView(v) ? { typed: v.constructor.name, values: Array.from(v as any) } : Object.is(v, -0) ? '__-0__' : v, 1));
    rows.push({ n: rows.length, at: now, type: String(message?.type), ...message?.publication?.kind ? { kind: message.publication.kind } : {}, ...typeof tick === 'number' ? { tick } : {}, ...typeof message?.toCore === 'number' ? { core: message.toCore } : {}, bytes: encoded.bytes, sha: encoded.sha, ...wireBytes===undefined?{}:{wireBytes},...transferredBytes===undefined?{}:{transferredBytes} });
  },
};
(globalThis as any).self = scope;
// VERIFY_NATURAL=1: every skipped plant appearance is recomputed and compared.
if (process.env.VERIFY_NATURAL) (await import('../src/bridge/worker-natural-appearance.ts') as any).setNaturalAppearanceVerification?.(true);
if(process.env.VERIFY_TERRAIN_CACHES)(await import('../src/sim/terrain-mutation-journal.ts')).setTerrainWriteCacheVerification(true);
if(process.env.VERIFY_RESOURCE_JOURNAL)(await import('../src/sim/resource-mutation-journal.ts')).setResourceJournalVerification(true);
if(process.env.VERIFY_PILE_INDEX)(await import('../src/sim/pile-index.ts')).setPileIndexVerification(true);
if(process.env.VERIFY_HUMAN_CARRIERS)(await import('../src/sim/rescue-state.ts')).setHumanCarrierCacheVerification(true);
if(process.env.VERIFY_ADOPTION){
  const {ResidentVegetationAssembler}=await import('../src/bridge/resident-vegetation-assembler.ts'),{CorePhaseFrameOwner297}=await import('../src/bridge/core-phase-owner-297.ts'),{readResidentWorkerMessage,retainsResidentGraphicAnchor}=await import('../src/bridge/resident-protocol.ts'),{captureNativeMessageForDeferred297}=await import('../src/bridge/native-message-capture.ts');
  const reader=new ResidentVegetationAssembler(),owner=new CorePhaseFrameOwner297();
  verifyAdopt=raw=>{
    if(raw?.type==='actor-frontier-297'||raw?.type==='actor-phase-297'){const captured=Object.hasOwn(raw,'phaseWire379')?captureNativeMessageForDeferred297(raw):structuredClone(raw);owner.commit(owner.prepare(captured));adoptedPhases++;return;}
    if(raw?.type!=='resident-publication'&&raw?.type!=='resident-section-phase')return;
    const clone=structuredClone(raw);
    const packet=readResidentWorkerMessage(raw.type==='resident-section-phase'?captureNativeMessageForDeferred297(clone):clone);
    if(packet.type==='campaign-only'){const result=reader.adoptCampaignOnly(packet);if(result.status!=='applied')throw Error('Campaign reader: '+JSON.stringify(result));owner.clear();return;}
    if(packet.type!=='snapshot')throw Error('Expected resident snapshot');
    const result=reader.adopt(packet);if(result.status!=='applied')throw Error('Resident reader: '+JSON.stringify(result));
    if(packet.corePhase297)owner.adoptFull(result.world,packet.epoch,packet.revision,reader.readMotion(packet),packet.corePhase297,packet.speed as 0|1|3|6,packet.kind==='checkpoint',retainsResidentGraphicAnchor?.(packet)??false);
    adoptedFulls++;return result.world;
  };
}
await import('../src/bridge/presentation.worker.ts');

let id = 0;
const request = async (data: any): Promise<any> => {
  const rid = ++id; scope.onmessage({ data: { ...data, id: rid } });
  for (let i = 0; !replies.has(rid); i++) { await new Promise(r => setImmediate(r)); if (i > 2_000_000) throw Error('No reply to ' + data.type); }
  const reply = replies.get(rid); if (!reply.ok) throw Error(`${data.type} failed: ${reply.reason}`); return reply;
};
const drain = () => { for (let guard = 0; tasks.length; guard++) { if (guard > 100000) throw Error('Runaway tasks'); const task = tasks.shift()!; now += taskMs(); task(); } };
const run = (macroTicks: number) => { const until = lastTick + macroTicks; for (let i = 0; lastTick < until; i++) { if (i > 200000) throw Error('Simulation does not advance'); now += 20; wake(); drain(); } };

await request({ type: 'load', data: text, threatPauseMode: 'never' });
// Optional sampling over the SAME fixed published workload, after load. The
// clock stays virtual; enabling the profiler cannot change the schedule.
const profileOutput=process.env.REPLAY_CPU_PROFILE;
let profileSession:import('node:inspector').Session|undefined;
if(process.env.BENCH&&profileOutput){
  const {Session}=await import('node:inspector');profileSession=new Session();profileSession.connect();
  const post=(method:string,params?:object)=>new Promise<any>((ok,fail)=>profileSession!.post(method,params??{},(error,result)=>error?fail(error):ok(result)));
  await post('Profiler.enable');await post('Profiler.setSamplingInterval',{interval:250});await post('Profiler.start');
}
const benchCpu = process.cpuUsage(), benchWall = process.hrtime.bigint(), benchFrom = rows.length;
const third = Math.max(1, Math.floor(wantedTicks / 3));
await request({ type: 'speed', speed: 6 }); run(third);
await request({ type: 'speed', speed: 1 }); run(third);
await request({ type: 'speed', speed: 0 }); for (let i = 0; i < 5; i++) { now += 20; wake(); drain(); }
await request({ type: 'speed', speed: 3 }); run(third);
await request({ type: 'speed', speed: 0 });
if (process.env.BENCH) {
  const cpu = process.cpuUsage(benchCpu), wall = Number(process.hrtime.bigint() - benchWall) / 1e6;
  if(profileSession){
    const {profile}=await new Promise<any>((ok,fail)=>profileSession!.post('Profiler.stop',(error,result)=>error?fail(error):ok(result)));
    writeFileSync(profileOutput!,JSON.stringify(profile));profileSession.disconnect();
  }
  const kinds = new Map<string, number>(); for (const row of rows.slice(benchFrom)) { const k = row.type + (row.kind ? ':' + row.kind : ''); kinds.set(k, (kinds.get(k) ?? 0) + 1); }
  console.log(JSON.stringify({ bench: true, save: savePath, profile, macroTicks: lastTick - firstTick, cpuMs: Math.round((cpu.user + cpu.system) / 1000), wallMs: Math.round(wall), kinds: Object.fromEntries(kinds) }));
  process.exit(0);
}
const saved = await request({ type: 'save' });
const kinds = new Map<string, number>(); for (const row of rows) { const k = row.type + (row.kind ? ':' + row.kind : ''); kinds.set(k, (kinds.get(k) ?? 0) + 1); }
const worldProof=process.env.VERIFY_ADOPTION?{confirmedWorlds,confirmedSha:canonical(confirmedWorlds).sha,audioCount:audioEvents.length,audioSha:canonical(audioEvents).sha}:{};
const out = { save: savePath, profile, macroTicks: lastTick - firstTick, messages: rows.length, kinds: Object.fromEntries(kinds), totalBytes: rows.reduce((s, r) => s + r.bytes, 0), allSha: sha(rows.map(r => r.sha).join('\n')), saveSha: sha(String(saved.data)), statePhases,allocatorEdits,retainedGraphicAnchors,sectionEdits:Object.fromEntries(sectionEdits),...worldProof,rows };
writeFileSync(outPath, JSON.stringify(out));
if(process.env.ACTOR_FRAMES)writeFileSync(process.env.ACTOR_FRAMES,serialize(actorFrames));
if(process.env.VERIFY_ADOPTION)console.error(JSON.stringify({adoptedFulls,adoptedPhases}));
console.log(JSON.stringify({ ...out, rows: undefined, confirmedWorlds:undefined }));
process.exit(0);
