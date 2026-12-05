// Designer asset kit: one self-contained HTML page of the asset workshop and
// one GLB per exported asset. Run after any asset creation or change:
//   npm run assets:kit
// The kit is written to livrables/kit-assets/ at the root of the main checkout
// (ignored by git). Nothing in the game, its saves or its tests is changed.
import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'vite';

const root=resolve(import.meta.dirname,'..');
const git=(...args:string[])=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
// Worktrees share the main checkout's kit folder and Playwright browsers.
const mainRoot=dirname(git('rev-parse','--path-format=absolute','--git-common-dir'));
// `--models=new`: the same kit with the new asset set, in its own folder.
const newModels=process.argv.includes('--models=new');
const kit=resolve(process.env.ASSET_KIT_DIR??join(mainRoot,'livrables',newModels?'kit-assets-nouveaux':'kit-assets'));
const work=join(mainRoot,'tmp','host-cache','asset-kit-build');
const pageName='atelier-assets.html';
const skipGlb=process.argv.includes('--page-only');

const log=(message:string)=>console.log(`[kit] ${message}`);

async function buildPage():Promise<string> {
  log('Compilation de l’atelier en un seul paquet…');
  await build({
    root,configFile:join(root,'vite.config.ts'),mode:'asset-kit',logLevel:'warn',
    // The workshop draws everything from code; no public file is needed.
    publicDir:false,
    build:{outDir:work,emptyOutDir:true,assetsInlineLimit:()=>true,cssCodeSplit:false,modulePreload:false,
      reportCompressedSize:false,chunkSizeWarningLimit:1e6,rolldownOptions:{output:{codeSplitting:false}}},
  });
  let html=await readFile(join(work,'assets.html'),'utf8');
  const inlined=new Set<string>();
  const read=async(url:string)=>{const file=join(work,url.replace(/^\//,''));inlined.add(file);return readFile(file,'utf8');};
  for(const match of [...html.matchAll(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)]){
    const css=await read(match[1]!);
    html=html.replace(match[0],()=>`<style>\n${css}\n</style>`);
  }
  for(const match of [...html.matchAll(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g)]){
    // A literal closing tag inside the code would end the inline script early.
    const code=(await read(match[1]!)).replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--');
    html=html.replace(match[0],()=>`<script type="module">\n${code}\n</script>`);
  }
  const leftovers=(await readdir(join(work,'assets'))).map(name=>join(work,'assets',name)).filter(file=>!inlined.has(file));
  if(leftovers.length)throw Error(`Fichiers non intégrés à la page : ${leftovers.join(', ')}`);
  if(/\s(src|href)="\/(?!\/)/.test(html))throw Error('La page référence encore un fichier du serveur.');
  const stamp=`<!-- Elsewhere · kit d’assets · ${git('rev-parse','--short','HEAD')} · ${new Date().toISOString()} -->`;
  html=html.replace('<!doctype html>',`<!doctype html>\n${stamp}`);
  await mkdir(kit,{recursive:true});
  const target=join(kit,pageName);await writeFile(target,html);
  log(`Page autonome : ${target} (${(Buffer.byteLength(html)/1048576).toFixed(1)} Mo)`);
  return target;
}

type Entry={id:string;label:string;section:string;sectionLabel:string;status:'exported'|'skipped';reason?:string;glb?:string;triangles?:number;size?:[number,number,number]};

/** Minimal GLB check: header, JSON chunk, one mesh with colours. */
function checkGlb(bytes:Buffer,id:string):void {
  if(bytes.readUInt32LE(0)!==0x46546c67||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length)throw Error(`GLB invalide : ${id}`);
  const length=bytes.readUInt32LE(12);if(bytes.readUInt32LE(16)!==0x4e4f534a)throw Error(`Bloc JSON absent : ${id}`);
  const json=JSON.parse(bytes.subarray(20,20+length).toString('utf8'));
  const primitive=json.meshes?.[0]?.primitives?.[0];
  if(!primitive||primitive.attributes.POSITION===undefined||primitive.attributes.COLOR_0===undefined)throw Error(`Maillage ou couleurs absents : ${id}`);
}

const slug=(id:string)=>id.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-zA-Z0-9._-]+/g,'-').replace(/^-|-$/g,'').toLowerCase();

async function exportGlb(page:string):Promise<void> {
  process.env.PLAYWRIGHT_BROWSERS_PATH??=[resolve(root,'.playwright'),join(mainRoot,'.playwright')].find(existsSync);
  const {chromium}=await import('@playwright/test');
  log('Ouverture de la page dans Chromium (WebGPU)…');
  // A visible window: headless Chromium has no WebGPU adapter on this machine.
  const browser=await chromium.launch({channel:'chromium',headless:false,args:['--enable-unsafe-webgpu']});
  try{
    const tab=await browser.newPage({viewport:{width:1280,height:800}});
    const errors:string[]=[];tab.on('pageerror',error=>errors.push(String(error)));
    await tab.goto(pathToFileURL(page).href+(newModels?'?models=new':''));
    await tab.waitForFunction(()=>document.body.dataset.ready==='ready'||document.body.dataset.ready==='error',undefined,{timeout:15*60_000,polling:1000});
    const state=await tab.evaluate(()=>({ready:document.body.dataset.ready,error:document.getElementById('catalog-error')?.textContent??''}));
    if(state.ready!=='ready')throw Error(`L’atelier a échoué dans la page autonome :\n${state.error}\n${errors.join('\n')}`);
    const sections=await tab.evaluate(()=>(window as unknown as {assetCatalog:{sectionIds():string[]}}).assetCatalog.sectionIds());
    const glbRoot=join(kit,'glb');await rm(glbRoot,{recursive:true,force:true});
    const manifest:Omit<Entry,'glb'>[]=[];let bytes=0;
    for(const section of sections){
      const entries=await tab.evaluate(id=>(window as unknown as {assetCatalog:{exportGlb(ids:string[]):Promise<Entry[]>}}).assetCatalog.exportGlb([id]),section);
      const folder=join(glbRoot,slug(section)),used=new Set<string>();
      for(const entry of entries){
        const {glb,...row}=entry;
        if(glb){
          let name=slug(entry.id.replace(/^[^:]+:/,''))||slug(entry.id);while(used.has(name))name+='-bis';used.add(name);
          const data=Buffer.from(glb,'base64');checkGlb(data,entry.id);
          await mkdir(folder,{recursive:true});await writeFile(join(folder,`${name}.glb`),data);bytes+=data.length;
          manifest.push({...row,file:`glb/${slug(section)}/${name}.glb`} as Omit<Entry,'glb'>);
        }else manifest.push(row);
      }
      log(`${section} : ${entries.filter(e=>e.status==='exported').length} exportés, ${entries.filter(e=>e.status==='skipped').length} non exportés`);
    }
    const exported=manifest.filter(e=>e.status==='exported').length;
    await writeFile(join(kit,'manifeste.json'),JSON.stringify({commit:git('rev-parse','HEAD'),generatedAt:new Date().toISOString(),page:pageName,exported,skipped:manifest.length-exported,assets:manifest},null,1));
    log(`${exported} fichiers GLB (${(bytes/1048576).toFixed(1)} Mo), ${manifest.length-exported} assets non exportés : voir manifeste.json`);
  }finally{await browser.close();}
}

/** Paths whose changes can alter what the workshop draws. */
const ASSET_PATHS=['src/render','src/dev','src/world','assets.html','vite.config.ts'];

/** `--check`: is the kit older than the last change to the drawn assets? */
async function check():Promise<void> {
  const manifest=join(kit,'manifeste.json');
  if(!existsSync(manifest)){console.log(`Kit absent : lancer npm run assets:kit (${kit}).`);process.exitCode=1;return;}
  const {commit}=JSON.parse(await readFile(manifest,'utf8')) as {commit:string};
  let changes:string[];
  try{changes=git('log','--format=%h %s',`${commit}..HEAD`,'--',...ASSET_PATHS).split('\n').filter(Boolean);}
  catch{console.log(`Le kit vient d’un commit inconnu ici (${commit}) : lancer npm run assets:kit.`);process.exitCode=1;return;}
  if(!changes.length){console.log(`Kit à jour (commit ${commit.slice(0,9)}).`);return;}
  console.log(`Kit en retard de ${changes.length} commit(s) touchant les assets :\n${changes.slice(0,20).join('\n')}\nLancer npm run assets:kit.`);
  process.exitCode=1;
}

if(process.argv.includes('--check')){await check();process.exit();}
const page=await buildPage();
if(!skipGlb)await exportGlb(page);
const readme=join(import.meta.dirname,'asset-kit-readme.md');
if(existsSync(readme))await writeFile(join(kit,'LISEZMOI.md'),await readFile(readme,'utf8'));
log(`Kit prêt : ${kit}`);
