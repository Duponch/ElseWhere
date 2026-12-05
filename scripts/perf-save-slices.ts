import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { parentPort, workerData } from 'node:worker_threads';
import { gunzipSync } from 'node:zlib';
import { effectiveCore297 } from '../src/sim/core-phase-297.ts';
import { advanceWorldCore297 } from '../src/sim/engine.ts';
import { createGroupCampaignGeometry256 } from '../src/sim/group-campaign-geometry-256.ts';
import { GroupCampaignRuntime256 } from '../src/sim/group-campaign-runtime-256.ts';
import { GroupCaravanPhysical256 } from '../src/sim/group-caravan-physical-256.ts';
import { preparePlanetNavigation256 } from '../src/sim/planet-route-256.ts';
import { deserializeWorld, serializeCampaign } from '../src/sim/serialization.ts';
import { withJournalTerrainReadScope } from '../src/sim/terrain-read-scope.ts';

const port = parentPort;
if (!port) throw new Error('This benchmark entry requires a worker thread.');

function readSave(path: string): string {
  const text = readFileSync(path, 'utf8');
  const envelope = JSON.parse(text);
  return envelope.format === 'lisiere-save'
    ? gunzipSync(Buffer.from(envelope.payload, 'base64')).toString('utf8')
    : text;
}

const world = deserializeWorld(readSave(workerData.save));
// Match simulation-runtime's accepted-owner setup before advancing its clock.
let caravans: GroupCampaignRuntime256 | undefined;
if (world.schemaVersion >= 256 && world.planet && world.worldGroups && world.worldMaps) {
  if (world.planet.revision === 3) preparePlanetNavigation256(world.planet);
  caravans = new GroupCampaignRuntime256(createGroupCampaignGeometry256(world), new GroupCaravanPhysical256());
  caravans.bootstrap(world);
}
const terrainOwner = {};
const advance = () => advanceWorldCore297(world, undefined, caravans);
const core = () => effectiveCore297(world);

port.on('message', (macros: number | 'digest') => {
  if (macros === 'digest') {
    port.postMessage(createHash('sha256').update(serializeCampaign(world)).digest('hex'));
    return;
  }
  const from = core();
  const start = performance.now();
  const cpu = process.threadCpuUsage();
  for (let i = 0; i < macros * 10; i++) withJournalTerrainReadScope(terrainOwner, advance);
  const { user, system } = process.threadCpuUsage(cpu);
  const wallMs = performance.now() - start;
  const to = core();
  if (to - from !== macros * 10) throw new Error(`Unexpected Core frontier ${from}–${to}`);
  port.postMessage({ from, to, cpuMs: (user + system) / 1000, wallMs });
});

port.postMessage({ start: core(), schema: world.schemaVersion });
