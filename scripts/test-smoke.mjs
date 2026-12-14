#!/usr/bin/env node
/** Quick check run by every lot, about 5 minutes (AGENTS.md, méthode rapide).
 *
 *   npm run test:smoke
 *     runs the files of scripts/smoke-list.json.
 *   node scripts/test-smoke.mjs --select tmp/regression/<run>/report.json [--budget 900]
 *     rebuilds that list from a daily regression report:
 *     - one passing file per test family (the first word of the file name);
 *     - the biggest families first;
 *     - the fastest file of each family;
 *     - until the summed duration reaches the budget in seconds (about 5 minutes
 *       of wall time with three processes).
 */
import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {relative} from 'node:path';

const LIST='scripts/smoke-list.json',argv=process.argv.slice(2),select=argv.indexOf('--select');
if(select>=0){
  const data=JSON.parse(readFileSync(argv[select+1],'utf8')),budgetAt=argv.indexOf('--budget');
  const budget=1000*Number(budgetAt>=0?argv[budgetAt+1]:900);
  const families=new Map();
  for(const t of data.testResults){
    if(t.status!=='passed')continue;
    // The regression runs on a frozen copy: keep the path from its tests/ folder.
    const file=relative(process.cwd(),t.name).replaceAll('\\','/').replace(/^.*?(?:^|\/)(tests\/)/,'$1'),family=file.replace(/^tests\//,'').split(/[-.]/)[0];
    (families.get(family)??families.set(family,[]).get(family)).push({file,ms:(t.endTime??0)-(t.startTime??0)});
  }
  const picked=[];let total=0;
  for(const [,files] of [...families].sort((a,b)=>b[1].length-a[1].length)){
    const best=files.sort((a,b)=>a.ms-b.ms)[0];
    if(total+best.ms>budget)continue;
    picked.push(best.file);total+=best.ms;
  }
  writeFileSync(LIST,JSON.stringify({source:argv[select+1],summedSeconds:Math.round(total/1000),files:picked.sort()},null,1)+'\n');
  console.log(`${picked.length} fichiers retenus, ${Math.round(total/1000)} s cumulées : ${LIST}`);
  process.exit(0);
}
// Before the first daily regression there is no measured list: fall back to test:quick.
const files=existsSync(LIST)?JSON.parse(readFileSync(LIST,'utf8')).files
  :JSON.parse(readFileSync('package.json','utf8')).scripts['test:quick'].split(' ').filter(a=>a.startsWith('tests/'));
// Three processes unless the caller gives its own (--maxWorkers=1 beside the daily regression).
const workers=argv.some(a=>a.startsWith('--maxWorkers'))?[]:['--maxWorkers=3'];
const r=spawnSync(process.execPath,['node_modules/vitest/vitest.mjs','run',...files,...workers,'--reporter=dot',...argv],{stdio:'inherit',env:process.env});
process.exit(r.status??1);
