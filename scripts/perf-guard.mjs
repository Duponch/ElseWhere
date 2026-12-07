// Performance guard, one run per batch of changes (not per edit).
// Runs the real game Worker under Node on the imported witness "Yes", for the
// frozen reference commit and for the working tree, alternated A B B A, and
// compares the CPU cost of one macro tick at x1 and x6.
//   node scripts/perf-guard.mjs [save.json]
//   PERF_GUARD_BASE=<ref>  PERF_GUARD_PAIRS=2  PERF_GUARD_SECONDS=20
// The reference stays fixed on purpose: small losses must not add up unnoticed.
// Exit code 1 when a loss is visible (see docs/development/garde-performances.md).
import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,rmSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {build} from 'esbuild';

const BASE=process.env.PERF_GUARD_BASE??'49a802332';
const PAIRS=Number(process.env.PERF_GUARD_PAIRS??2),SECONDS=Number(process.env.PERF_GUARD_SECONDS??20);
const THRESHOLD=.07;
const save=[process.argv[2],'tmp/perf-radical/yes.json','E:/Code/RimWorld/tmp/perf-radical/yes.json'].find(p=>p&&existsSync(p));
if(!save)throw Error('Witness save not found: pass the converted Yes.json as first argument.');
const root=resolve('tmp/perf-guard'),baseDir=join(root,'base-'+BASE);
mkdirSync(baseDir,{recursive:true});
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64<<20});

if(!existsSync(join(baseDir,'src'))){
 git('archive','--format=tar','-o',join(baseDir,'base.tar'),BASE,'src','scripts','tsconfig.json','package.json');
 execFileSync('tar',['-xf','base.tar'],{cwd:baseDir});
 rmSync(join(baseDir,'base.tar'));
}
const bundle=async(entry,outfile)=>{await build({entryPoints:[entry],bundle:true,platform:'node',format:'esm',outfile,logLevel:'error'});return outfile;};
const bundles={
 base:await bundle(join(baseDir,'scripts/perf-worker-run.ts'),join(root,'base.mjs')),
 now:await bundle('scripts/perf-worker-run.ts',join(root,'now.mjs')),
};
const measure=(side,speed)=>JSON.parse(execFileSync(process.execPath,[bundles[side],save,String(speed),String(SECONDS),'5'],{encoding:'utf8',maxBuffer:64<<20}));
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const report={base:BASE,head:git('rev-parse','--short','HEAD').trim(),save,speeds:{}};
let loss=false;
for(const speed of [1,6]){
 const runs={base:[],now:[]};
 for(let pair=0;pair<PAIRS;pair++)for(const side of pair%2?['now','base']:['base','now']){
  const r=measure(side,speed);
  runs[side].push({cpu:r.threadCpuMsPerMacroTick,rate:r.confirmedPctOfTarget});
  console.error(`x${speed} ${side.padEnd(4)} ${r.threadCpuMsPerMacroTick} ms/macro-tick, ${r.confirmedPctOfTarget} % of target`);
 }
 const base=runs.base.map(r=>r.cpu),now=runs.now.map(r=>r.cpu),change=mean(now)/mean(base)-1;
 // A loss must exceed the threshold and every new run must be slower than every reference run.
 const worse=change>THRESHOLD&&Math.min(...now)>Math.max(...base);
 loss||=worse;
 report.speeds['x'+speed]={baseMs:base,nowMs:now,changePct:+(100*change).toFixed(1),baseRate:runs.base.map(r=>r.rate),nowRate:runs.now.map(r=>r.rate),verdict:worse?'LOSS':change>THRESHOLD?'unclear, rerun with more pairs':'ok'};
}
// The Worker bench does not see the display thread: say when it was touched.
const display=git('diff','--name-only',BASE,'--','src/render','src/ui','src/bridge','src/main.ts','src/world').split('\n').filter(Boolean);
report.displayFilesChanged=display;
writeFileSync(join(root,'last.json'),JSON.stringify(report,null,1));
console.log(JSON.stringify(report,null,1));
process.exit(loss?1:0);
