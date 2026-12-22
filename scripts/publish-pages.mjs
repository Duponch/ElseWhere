#!/usr/bin/env node
/** Daily Cloudflare Pages publication in one command (AGENTS.md, méthode rapide).
 *
 *   node scripts/publish-pages.mjs [--allow-unpushed]
 *
 * Steps:
 * 1. A clean copy of HEAD (git archive) in tmp/publication-<date>-<schema>[-n]/source.
 * 2. A junction to the repository's node_modules.
 * 3. Typecheck, then `vite build --mode pages`.
 * 4. `wrangler pages deploy`, with every e-mail address masked in the printed output.
 * 5. A byte check of every page and asset, on the main host and on the deployment host.
 * 6. Removal of the junction (cmd /c rmdir), even after a failure.
 *
 * Writes result.json beside the copy and prints the deployment id to record in
 * the lot notes and AGENTS.md.
 */
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';

const repo=resolve('.'),allowUnpushed=process.argv.includes('--allow-unpushed');
const MASK=/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const run=(command,args,cwd,{quiet=false}={})=>{
  const r=spawnSync(command,args,{cwd,shell:true,encoding:'utf8',maxBuffer:64*1024*1024,env:process.env});
  const out=`${r.stdout??''}${r.stderr??''}`.replace(MASK,'<adresse masquée>');
  if(!quiet)process.stdout.write(out.split('\n').slice(-12).join('\n')+'\n');
  if(r.status!==0)throw new Error(`${command} ${args.join(' ')} a échoué (${r.status})\n${out.slice(-4000)}`);
  return out;
};
const git=(...args)=>run('git',args,repo,{quiet:true}).trim();

const hash=git('rev-parse','HEAD');
run('git',['fetch','-q','origin'],repo,{quiet:true});
if(!allowUnpushed&&git('rev-parse','origin/main')!==hash)throw new Error('HEAD n’est pas origin/main : pousser d’abord (ou --allow-unpushed).');
// The published commit's schema, not the working tree's (agents may be mid-bump).
const schema=/export const SCHEMA_VERSION = (\d+)/.exec(git('show','HEAD:src/sim/types.ts'))[1];
const day=new Date().toISOString().slice(0,10).replaceAll('-','');
let dir=join(repo,'tmp',`publication-${day}-${schema}`);
for(let n=2;existsSync(dir);n++)dir=join(repo,'tmp',`publication-${day}-${schema}-${n}`);
const source=join(dir,'source'),junction=join(source,'node_modules');
mkdirSync(source,{recursive:true});

let result={hash,schema,dir};
try {
  run('git',['archive','--format=tar','-o',`"${join(dir,'source.tar')}"`,'HEAD'],repo,{quiet:true});
  // Windows' own bsdtar: Git's GNU tar reads "E:" as a remote host.
  const tar=existsSync('C:/Windows/System32/tar.exe')?'C:\\Windows\\System32\\tar.exe':'tar';
  run(tar,['-xf',`"${join(dir,'source.tar')}"`,'-C',`"${source}"`],repo,{quiet:true});
  rmSync(join(dir,'source.tar'));
  run('cmd',['/c','mklink','/J',`"${junction}"`,`"${join(repo,'node_modules')}"`],repo,{quiet:true});
  console.log(`Copie propre de ${hash.slice(0,9)} (schéma ${schema}) dans ${dir}`);
  run('npx',['tsc','--noEmit'],source);
  writeFileSync(join(dir,'build.log'),run('npx',['vite','build','--mode','pages'],source,{quiet:true}));
  console.log('Construction terminée.');
  const deploy=run('npx',['wrangler','pages','deploy','dist','--project-name','elsewhere','--branch','main','--commit-hash',hash,'--commit-dirty=true'],source);
  const id=/https:\/\/([0-9a-f]{8})\.elsewhere-cq7\.pages\.dev/.exec(deploy)?.[1];
  if(!id)throw new Error('Identifiant de déploiement introuvable dans la sortie de wrangler.');
  result.deployment=id;
  // Byte check, with a few retries while the deployment propagates.
  const dist=join(source,'dist'),sha=b=>createHash('sha256').update(b).digest('hex');
  const pages=readdirSync(dist).filter(f=>f.endsWith('.html')),refs=new Set();
  for(const p of pages)for(const m of readFileSync(join(dist,p),'utf8').matchAll(/(?:src|href)="\/?(assets\/[^"?#]+)"/g))refs.add(m[1]);
  const targets=[...pages.map(p=>({file:p,url:p==='index.html'?'/':'/'+p.replace(/\.html$/,'')})),...[...refs].map(r=>({file:r,url:'/'+r}))];
  let ok=0,bad=[];
  for(let attempt=0;attempt<6;attempt++){
    ok=0;bad=[];
    for(const host of ['https://elsewhere-cq7.pages.dev',`https://${id}.elsewhere-cq7.pages.dev`])for(const t of targets){
      const r=await fetch(host+t.url,{cache:'no-store'});const b=Buffer.from(await r.arrayBuffer());
      if(r.ok&&sha(b)===sha(readFileSync(join(dist,t.file))))ok++;else bad.push(`${host}${t.url} ${r.status}`);
    }
    if(!bad.length)break;
    await new Promise(done=>setTimeout(done,10_000));
  }
  result={...result,checks:ok,bad:bad.length,badSample:bad.slice(0,5)};
  console.log(`Contrôle des octets : ${ok} bons, ${bad.length} mauvais${bad.length?` : ${bad.slice(0,5).join(' ; ')}`:''}`);
  console.log(`Déploiement ${id} (commit ${hash})`);
  if(bad.length)process.exitCode=1;
  // Earlier copies are rebuildable from their commit (520 MB each): only their logs stay.
  else for(const name of readdirSync(join(repo,'tmp')).filter(f=>/^publication-\d{8}/.test(f))){
    const old=join(repo,'tmp',name,'source');
    if(join(repo,'tmp',name)===dir||!existsSync(old))continue;
    if(existsSync(join(old,'node_modules'))||existsSync(join(old,'tmp')))continue; // a junction: never deleted through
    rmSync(old,{recursive:true,force:true});console.log(`Ancienne copie retirée : ${name}/source`);
  }
} finally {
  if(existsSync(junction))spawnSync('cmd',['/c','rmdir',`"${junction}"`],{shell:true});
  writeFileSync(join(dir,'result.json'),JSON.stringify(result,null,1));
}
