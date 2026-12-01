import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

/** Four played ticks on each schema's original engine, before those recipes existed. */
export function legacyIndustrySave(version:205|215|217):string {
  const path=new URL(`../fixtures/legacy-industry-${version}.json.gz`,import.meta.url);
  return gunzipSync(readFileSync(path)).toString('utf8');
}
