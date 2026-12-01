import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import type {World} from '../../src/sim/types.ts';

/** The v187 public capsule loaded and opened by the schema 198 engine at
 * a4db088d. Both states were accepted by that engine before serialization. */
export function historicalPodRescues198():[World,World] {
  const bytes=readFileSync(new URL('../fixtures/legacy-pod-rescue-198.json.gz',import.meta.url));
  return JSON.parse(gunzipSync(bytes).toString('utf8'));
}
