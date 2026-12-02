import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {deserializeWorld,serializeWorld} from '../../src/sim/serialization';
import type {World} from '../../src/sim/types';

export const ECLAIRCIES_PATH='public/test-saves/v419/les-eclaircies.json';
export const ECLAIRCIES_SHA='49e5d50abfac5a2ac0e609378877bb645da3e4559286cff706a33dc00f0df19f';
let migrated: string|undefined;

/** Validate every historical schema once per test worker. Every scenario gets
 * a fresh current World through the normal validator, never a shared graph. */
export function readPinnedEclaircies():World {
 const bytes=readFileSync(ECLAIRCIES_PATH);
 if(createHash('sha256').update(bytes).digest('hex')!==ECLAIRCIES_SHA)throw Error('Pinned wildlife witness changed');
 migrated??=serializeWorld(deserializeWorld(bytes.toString('utf8')));
 return deserializeWorld(migrated);
}
