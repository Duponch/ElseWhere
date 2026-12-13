#!/usr/bin/env node
/** Full regression of the day, in the background and alone on the machine
 * (AGENTS.md, méthode rapide). Campaign pilots stay out, as in test:regression.
 *
 *   node scripts/daily-regression.mjs [--workers 3] [-- extra vitest args]
 *
 * Writes tmp/regression/<date-time>/:
 * - report.json, the vitest report;
 * - summary.md, with the failed files and their first message, plus the slowest files.
 * Failures are sorted out the next morning. Refresh the smoke list from the report:
 *   node scripts/test-smoke.mjs --select tmp/regression/<run>/report.json
 */
import {spawnSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,relative} from 'node:path';
import {campaignFiles} from './test-campaign-manifest.mjs';

const argv=process.argv.slice(2),at=argv.indexOf('--workers'),workers=at>=0?argv[at+1]:'3';
const extra=argv.includes('--')?argv.slice(argv.indexOf('--')+1):[];
const stamp=new Date().toISOString().slice(0,16).replace(/[-:T]/g,'').replace(/^(\d{8})/,'$1-');
const dir=join('tmp','regression',stamp);mkdirSync(dir,{recursive:true});
const report=join(dir,'report.json'),started=Date.now();
const r=spawnSync(process.execPath,['node_modules/vitest/vitest.mjs','run',...campaignFiles.flatMap(f=>['--exclude',f]),
  `--maxWorkers=${workers}`,'--reporter=dot','--reporter=json',`--outputFile.json=${report}`,...extra],{stdio:'inherit',env:process.env});
const minutes=Math.round((Date.now()-started)/60000);
if(!existsSync(report)){console.error('Aucun rapport JSON écrit.');process.exit(r.status??1);}
const data=JSON.parse(readFileSync(report,'utf8'));
const files=data.testResults.map(t=>({file:relative(process.cwd(),t.name).replaceAll('\\','/'),status:t.status,ms:(t.endTime??0)-(t.startTime??0),
  failures:t.assertionResults.filter(a=>a.status==='failed').map(a=>`${a.fullName} : ${(a.failureMessages[0]??'').split('\n')[0]}`),message:t.message}));
const failed=files.filter(f=>f.status!=='passed');
const lines=[`# Régression du ${stamp}`,'',`${data.numTotalTestSuites} fichiers, ${data.numTotalTests} tests en ${minutes} min avec ${workers} processus : ${data.numFailedTests} tests en échec dans ${failed.length} fichiers.`,'',
  '## Fichiers en échec','',...(failed.length?failed.map(f=>`- \`${f.file}\` : ${(f.failures[0]??f.message??f.status).slice(0,300)}`):['Aucun.']),'',
  '## Les 30 fichiers les plus lents','',...[...files].sort((a,b)=>b.ms-a.ms).slice(0,30).map(f=>`- \`${f.file}\` : ${Math.round(f.ms/1000)} s`)];
writeFileSync(join(dir,'summary.md'),lines.join('\n')+'\n');
console.log(`\nRésumé : ${join(dir,'summary.md')} (${failed.length} fichiers en échec, ${minutes} min)`);
process.exit(failed.length?1:0);
