#!/usr/bin/env node
/** Type check shared by every session and agent of this machine.
 *
 *   node scripts/typecheck.mjs
 *
 * A type check takes several GB here; two at once fill the 16 GB and
 * everything crawls. This one waits for its turn (a lock in tmp/), then runs
 * `tsc --noEmit` (tsconfig.json: two checkers, incremental state in tmp/) and
 * prints the errors or TSC_OK. The exit code is the compiler's. */
import {spawnSync} from 'node:child_process';
import {closeSync,mkdirSync,openSync,readFileSync,rmSync,writeSync} from 'node:fs';
import {join,resolve} from 'node:path';

const root=resolve('tmp/typecheck'),lock=join(root,'lock');mkdirSync(root,{recursive:true});
const alive=pid=>{try{process.kill(pid,0);return true;}catch(error){return error.code==='EPERM';}};
const wait=ms=>Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms);
const started=Date.now();let announced=false;
for(;;){
 try{const file=openSync(lock,'wx');writeSync(file,String(process.pid));closeSync(file);break;}
 catch(error){
  if(error.code!=='EEXIST')throw error;
  let owner=0;try{owner=Number(readFileSync(lock,'utf8'));}catch{}
  if(owner&&!alive(owner)){rmSync(lock,{force:true});continue;}
  if(!announced){announced=true;console.error(`Vérification de types en cours (processus ${owner}) : attente.`);}
  if(Date.now()-started>9*60_000){console.error('Toujours occupé après 9 minutes.');process.exit(2);}
  wait(500);
 }
}
const release=()=>rmSync(lock,{force:true});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{release();process.exit(130);});
let status=1;
try{
 const result=spawnSync(process.execPath,['node_modules/typescript/bin/tsc','--noEmit',...process.argv.slice(2)],{stdio:'inherit'});
 status=result.status??1;
}finally{release();}
if(status===0)console.log(`TSC_OK (${((Date.now()-started)/1000).toFixed(0)} s)`);
process.exit(status);
