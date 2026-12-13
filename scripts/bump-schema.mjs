#!/usr/bin/env node
/** Moves the save schema to the next number, or only names a new last lot in
 * the six current documentation headers.
 *
 *   node scripts/bump-schema.mjs --title "titre du lot" --note docs/development/x.md
 *     schema N -> N+1: SCHEMA_VERSION, the validated union, the neutral
 *     migration list, the strict validator of N, and the six headers.
 *   node scripts/bump-schema.mjs --lot-only --title "..." --note docs/development/x.md
 *     a lot without a format change: only the headers' last lot and date.
 *
 * Since 13 December 2026 a schema number is only for a save format change
 * (AGENTS.md, méthode rapide). Afterwards: python scripts/check-docs.py, then
 * run tests/migration-final-validation.test.ts alone.
 */
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {dirname,relative,resolve} from 'node:path';

const args=process.argv.slice(2);
const option=name=>{const i=args.indexOf(name);return i>=0?args[i+1]:undefined;};
const lotOnly=args.includes('--lot-only'),title=option('--title'),note=option('--note');
if(!title||!note)throw new Error('Usage: --title "titre du lot" --note docs/development/<note>.md [--lot-only]');
if(!existsSync(note))throw new Error(`Note introuvable : ${note}`);

const read=file=>readFileSync(file,'utf8'),write=(file,text)=>writeFileSync(file,text);
const replaceOnce=(text,from,to,where)=>{
  const at=text.indexOf(from);
  if(at<0||text.indexOf(from,at+1)>=0)throw new Error(`${where} : motif absent ou multiple : ${from}`);
  return text.slice(0,at)+to+text.slice(at+from.length);
};

const typesFile='src/sim/types.ts';
let types=read(typesFile);
const current=Number(/export const SCHEMA_VERSION = (\d+) as const;/.exec(types)?.[1]);
if(!Number.isInteger(current))throw new Error('SCHEMA_VERSION introuvable');
const next=lotOnly?current:current+1;

if(!lotOnly){
  types=replaceOnce(types,`export const SCHEMA_VERSION = ${current} as const;`,`export const SCHEMA_VERSION = ${next} as const;`,typesFile);
  const serialFile='src/sim/serialization.ts';
  let serial=read(serialFile);
  serial=replaceOnce(serial,`| ${current-1} | ${current}`,`| ${current-1} | ${current} | ${next}`,`${serialFile} (union)`);
  const loop=/for\(const version of \[494,[0-9,]*\]/.exec(serial);
  if(!loop||!loop[0].endsWith(`,${current-1}]`))throw new Error(`${serialFile} : la liste de migration ne finit pas par ${current-1}`);
  serial=serial.replace(loop[0],loop[0].slice(0,-1)+`,${current}]`);
  const validator=`export function validateCampaignSchema${current-1}(input:unknown):string[] {return validateCampaignSchema(input,${current-1});}`;
  serial=replaceOnce(serial,validator,`${validator}\nexport function validateCampaignSchema${current}(input:unknown):string[] {return validateCampaignSchema(input,${current});}`,`${serialFile} (validateur)`);
  write(typesFile,types);write(serialFile,serial);
}

const MONTHS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const now=new Date(),date=`${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;
const HEADERS=['README.md','docs/README.md','docs/ROADMAP.md','docs/gameplay/implementation-status.md','docs/development/architecture.md','docs/development/validation.md'];
const header=/\*\*\d{1,2} [a-zéû]+ \d{4} — schéma (\d+)\.\*\* Dernier lot : \[[^\]]*\]\([^)]*\)\. Les lots des schémas 380 à (\d+)/;
for(const file of HEADERS){
  const text=read(file),found=header.exec(text);
  if(!found)throw new Error(`${file} : en-tête courant introuvable`);
  if(Number(found[1])!==current)throw new Error(`${file} : en-tête au schéma ${found[1]}, attendu ${current}`);
  const link=relative(dirname(resolve(file)),resolve(note)).replaceAll('\\','/');
  const summarized=lotOnly?Number(found[2]):current;
  write(file,text.replace(found[0],`**${date} — schéma ${next}.** Dernier lot : [${title}](${link}). Les lots des schémas 380 à ${summarized}`));
}
console.log(lotOnly?`En-têtes : dernier lot « ${title} », schéma ${current} inchangé.`
  :`Schéma ${current} -> ${next}. Ensuite : python scripts/check-docs.py, puis tests/migration-final-validation.test.ts seul.`);
