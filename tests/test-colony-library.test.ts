import { TEST_COLONY_COUNT } from './test-colony-count.ts';
import {afterEach,expect,test,vi} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {deserializeWorld,validateWorld} from '../src/sim';
import {fetchTestColonies,parseTestColonies,readTestColony,readSaveFile,testColonyUrl,type TestColony} from '../src/ui/test-colonies';
import {encodeStoredSave} from '../src/ui/save-storage-codec';
import {withHistoricalVersion} from './scenarios/old-schema';

const save:TestColony={id:'colony',release:'v98',filename:'colony.json',label:'Colonie',description:'Test',pawns:100,colonists:100,width:250,height:250,tick:0,focus:['Énergie'],steps:['Construire'],prepared:true,provenance:'Préparée',sha256:'0'.repeat(64)};
afterEach(()=>vi.unstubAllGlobals());
test('test catalogue rejects invalid paths, duplicate identities and inconsistent counts',()=>{
  const manifest={version:2,saves:[save]};
  expect(parseTestColonies(manifest)).toEqual([save]);
  expect(testColonyUrl(save)).toBe('/test-saves/v98/colony.json');
  for(const patch of [{release:'../v103'},{release:'https:'},{release:'v0'},{filename:'../../save.json'},{filename:'https://other/save.json'},{sha256:'bad'},{colonists:101},{width:0},{steps:[]}])expect(()=>parseTestColonies({...manifest,saves:[{...save,...patch}]})).toThrow('invalide');
  expect(()=>parseTestColonies({...manifest,saves:[save,save]})).toThrow('invalide');
  expect(()=>parseTestColonies({...manifest,saves:[save,{...save,id:'other'}]})).toThrow('invalide');
  expect(()=>parseTestColonies({...manifest,saves:[]})).toThrow('invalide');
  const many=(count:number)=>Array.from({length:count},(_,i)=>({...save,id:`colony-${i}`,filename:`colony-${i}.json`}));
  expect(parseTestColonies({...manifest,saves:many(64)})).toHaveLength(64);
  expect(parseTestColonies({...manifest,saves:many(65)})).toHaveLength(65);
  expect(parseTestColonies({...manifest,saves:many(128)})).toHaveLength(128);
  expect(()=>parseTestColonies({...manifest,saves:many(129)})).toThrow('invalide');
  expect(()=>testColonyUrl({...save,release:'../v103'})).toThrow('inconnu');
  expect(()=>testColonyUrl({...save,filename:'../salles.json'})).toThrow('inconnu');
  const legacy={version:1,release:'v98',saves:[Object.fromEntries(Object.entries(save).filter(([key])=>key!=='release'))]};
  expect(parseTestColonies(legacy)).toEqual([save]);
  expect(()=>parseTestColonies({...legacy,release:'v103'})).toThrow('invalide');
});
test.each([128*1024+1,256*1024])('catalogue fetch accepts a bounded UTF-8 manifest of %i bytes',async(size)=>{
  const manifest={version:2,saves:[{...save,label:'Colonie enneigée'}]};
  const json=JSON.stringify(manifest),encoder=new TextEncoder();
  const bytes=encoder.encode(json+' '.repeat(size-encoder.encode(json).byteLength));
  expect(bytes.byteLength).toBe(size);
  vi.stubGlobal('fetch',vi.fn(async()=>new Response(bytes)));
  expect(await fetchTestColonies()).toEqual(manifest.saves);
});

test('catalogue fetch cancels a chunked body above 256 KiB before JSON decoding',async()=>{
  const json=JSON.stringify({version:2,saves:[save]}),encoder=new TextEncoder();
  const full=encoder.encode(json+' '.repeat(256*1024-encoder.encode(json).byteLength));
  const cancel=vi.fn();
  const body=new ReadableStream<Uint8Array>({
    start(controller){controller.enqueue(full);controller.enqueue(new Uint8Array([32]));},
    cancel,
  });
  vi.stubGlobal('fetch',vi.fn(async()=>new Response(body)));
  await expect(fetchTestColonies()).rejects.toThrow('trop volumineux');
  expect(cancel).toHaveBeenCalledOnce();
});
test('published catalogue keeps six V98 entries and lists the V101/V103/V104/V105/V106 demonstrations with exact bytes and valid migration',async()=>{
  const manifest=JSON.parse(readFileSync('public/test-saves/manifest.json','utf8'));
  const legacy=JSON.parse(readFileSync('public/test-saves/v98/manifest.json','utf8'));
  const entries=parseTestColonies(manifest);
  expect(entries).toHaveLength(TEST_COLONY_COUNT);
  expect(entries.filter(entry=>entry.release==='v98').map(({release,...entry})=>entry)).toEqual(legacy.saves);
  for(const [id,release,filename,schemaVersion] of [['atelier-v101','v101','atelier.json',101],['salles-v103','v103','salles.json',103],['art-v104','v104','sculpture.json',104],['economie-v105','v105','economie.json',105],['lievres-v106','v106','lievres.json',106],['visages-armurerie-v109','v109','visages-armurerie.json',109]] as const){
    const entry=entries.find(e=>e.id===id)!;
    expect(entry).toMatchObject({release,filename,pawns:id==='visages-armurerie-v109'?5:id==='economie-v105'?2:1,colonists:id==='visages-armurerie-v109'?5:1,width:32,height:32,prepared:true});
    const raw=readFileSync(`public/test-saves/${release}/${filename}`,'utf8');
    expect(createHash('sha256').update(raw).digest('hex')).toBe(entry.sha256);
    const original=JSON.parse(raw);
    expect(original).toMatchObject({schemaVersion,tick:entry.tick,width:entry.width,height:entry.height});
    expect(original.pawns).toHaveLength(entry.pawns);
    const world=deserializeWorld(raw);
    const next={101:103,103:104,104:105,105:106,106:109,109:119}[schemaVersion];
    const expected=structuredClone(original);
    for(const pawn of expected.pawns){if(schemaVersion===103)pawn.priorities.art=0;if(schemaVersion===105)pawn.priorities.handle=0;}
    expect(world).toEqual(deserializeWorld(withHistoricalVersion(expected,next)));
    expect(validateWorld(world)).toEqual([]);
  }
  vi.stubGlobal('fetch',vi.fn(async(url:string)=>new Response(readFileSync(`public${url}`,'utf8'))));
  expect(await fetchTestColonies()).toEqual(entries);
  expect(await readTestColony(entries.find(entry=>entry.id==='salles-v103')!)).toBe(readFileSync('public/test-saves/v103/salles.json','utf8'));
  expect(await readTestColony(entries.find(entry=>entry.id==='art-v104')!)).toBe(readFileSync('public/test-saves/v104/sculpture.json','utf8'));
},120_000);
test('only exact published contents are passed to the ordinary world loader',async()=>{
  const raw=JSON.stringify({schemaVersion:91,tick:0,width:250,height:250,fixture:'x'.repeat(1024*1024)});
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
  const sha256=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
  const stored=await encodeStoredSave(raw);
  vi.stubGlobal('fetch',vi.fn(async()=>new Response(stored)));
  expect(await readTestColony({...save,sha256})).toBe(raw);
  await expect(readTestColony(save)).rejects.toThrow('catalogue');
  vi.stubGlobal('fetch',vi.fn(async()=>new Response('missing',{status:404})));
  await expect(readTestColony(save)).rejects.toThrow('404');
});
test('downloaded envelopes and original JSON files both import without rewriting their content',async()=>{
  const raw=JSON.stringify({schemaVersion:91,tick:0,width:250,height:250,fixture:'x'.repeat(1024*1024)});
  const stored=await encodeStoredSave(raw);
  expect(await readSaveFile(new File([stored],'test.json'))).toBe(raw);
  expect(await readSaveFile(new File([raw],'test.json'))).toBe(raw);
  await expect(readSaveFile(new File([],'empty.json'))).rejects.toThrow('non vide');
});
