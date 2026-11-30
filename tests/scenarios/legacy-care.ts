import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import type {World} from '../../src/sim/types';

/** Wound and ten ticks produced by 7e6881cf. The migrations from 48 through 51 only change the number. */
export function legacyCare(version:48|49|50):World {
  const raw=gunzipSync(readFileSync(new URL('../fixtures/legacy-care-48.json.gz',import.meta.url))).toString();
  const world=JSON.parse(raw) as World;
  if(Number(world.schemaVersion)!==48)throw Error('Schema 48 wound required');
  Object.assign(world,{schemaVersion:version});
  return world;
}
