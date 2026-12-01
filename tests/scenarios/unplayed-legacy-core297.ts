import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import type {World} from '../../src/sim/types';

/** Original engine at cf7526e6, before any command or physical phase. */
export function unplayedLegacyCore297():World {
  return JSON.parse(gunzipSync(readFileSync(new URL('../fixtures/legacy-core-path-297.json.gz',import.meta.url))).toString()) as World;
}
