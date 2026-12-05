// node scripts/perf-save-compare.mjs <save> <refA> <refB|WORKTREE> <out.json> [pairs=8] [macros=64] [warmup=64]
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rmdir, unlink, writeFile } from 'node:fs/promises';
import { freemem } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { build } from 'esbuild';

const [save, refA, refB, output, pairArg = '8', macroArg = '64', warmupArg = '64'] = process.argv.slice(2);
const [pairs, macros, warmup] = [pairArg, macroArg, warmupArg].map(Number);
if (!save || !refA || !refB || !output || ![pairs, macros, warmup].every(n => Number.isSafeInteger(n) && n > 0)) {
  throw new Error('Expected save, two source revisions, output JSON and optional positive pairs, macros and warmup.');
}
if (typeof process.threadCpuUsage !== 'function') throw new Error('Node with process.threadCpuUsage is required.');

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const refs = [refA, refB].map(ref => ref === 'WORKTREE' ? ref : git('rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`).trim());
const out = resolve(output);
await mkdir(dirname(out), { recursive: true });
const temp = await mkdtemp(join(dirname(out), 'paired-worker-'));
const files = [];
const workers = [];

async function bundle(ref, label) {
  const source = new Map();
  if (ref !== 'WORKTREE') {
    const paths = ['src', 'package.json', 'package-lock.json', 'patches', 'public'];
    const diff = git('diff', '--name-status', '--no-renames', '-z', ref, '--', ...paths).split('\0');
    if (git('ls-files', '--others', '--exclude-standard', '--', ...paths)) throw new Error('Untracked sources in benchmark overlay.');
    for (let i = 0; i + 1 < diff.length; i += 2) {
      const [status, path] = [diff[i], diff[i + 1]];
      if (status !== 'M' || !path.startsWith('src/') || !path.endsWith('.ts')) {
        throw new Error(`Unsupported historical overlay ${status} ${path}. Use equivalent checkouts.`);
      }
      source.set(path, git('show', `${ref}:${path}`));
    }
  }
  const file = join(temp, `${label}.mjs`);
  files.push(file);
  await build({
    entryPoints: ['scripts/perf-save-slices.ts'], outfile: file, bundle: true, platform: 'node', format: 'esm',
    plugins: [{ name: 'historical-source', setup(api) {
      api.onLoad({ filter: /\.ts$/ }, ({ path }) => {
        const contents = source.get(relative(process.cwd(), path).replaceAll('\\', '/'));
        if (contents !== undefined) return { contents, loader: 'ts', resolveDir: dirname(path) };
      });
    } }],
  });
  return file;
}

async function start(file) {
  const worker = new Worker(pathToFileURL(file), { workerData: { save: resolve(save) } });
  workers.push(worker);
  let pending;
  let failure;
  worker.on('message', value => {
    const request = pending;
    pending = undefined;
    request.resolve(value);
  });
  function fail(error) {
    failure ??= error;
    pending?.reject(failure);
    pending = undefined;
  }
  worker.on('error', fail);
  worker.on('exit', code => fail(new Error(`Simulation worker exited (${code})`)));
  function request(value) {
    if (failure) return Promise.reject(failure);
    if (pending) throw new Error('Overlapping requests on the same simulation worker.');
    return new Promise((resolveRequest, reject) => {
      pending = { resolve: resolveRequest, reject };
      if (value !== undefined) worker.postMessage(value);
    });
  }
  return { request, ready: await request() };
}

function spread(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return { min: sorted[0], median, max: sorted.at(-1) };
}

try {
  const fileA = await bundle(refs[0], 'a');
  const fileB = refs[0] === refs[1] ? fileA : await bundle(refs[1], 'b');
  const a = await start(fileA);
  const b = await start(fileB);
  if (a.ready.start !== b.ready.start || a.ready.schema !== b.ready.schema) throw new Error('Different starting frontiers.');
  await a.request(warmup);
  await b.request(warmup);

  const samples = [];
  for (let i = 0; i < pairs; i++) {
    const order = i % 2 === 0 ? 'AB' : 'BA';
    const freeBefore = freemem();
    const first = await (order === 'AB' ? a : b).request(macros);
    const freeBetween = freemem();
    const second = await (order === 'AB' ? b : a).request(macros);
    const freeAfter = freemem();
    if (first.from !== second.from || first.to !== second.to) throw new Error(`Different frontiers in pair ${i + 1}.`);
    const [sampleA, sampleB] = order === 'AB' ? [first, second] : [second, first];
    samples.push({ order, a: sampleA, b: sampleB, freeBefore, freeBetween, freeAfter });
  }
  const hashes = [await a.request('digest'), await b.request('digest')];
  const summary = Object.fromEntries(['cpuMs', 'wallMs'].map(metric => [metric, {
    a: spread(samples.map(row => row.a[metric] / macros)),
    b: spread(samples.map(row => row.b[metric] / macros)),
    delta: spread(samples.map(row => (row.b[metric] - row.a[metric]) / macros)),
  }]));
  await writeFile(out, JSON.stringify({ save, refs, node: process.version, macros, warmup, summary, hashes, samples }, null, 2));
  console.log(JSON.stringify({ summary, sameSave: hashes[0] === hashes[1] }));
  if (hashes[0] !== hashes[1]) throw new Error('Different final save bytes.');
} finally {
  await Promise.all(workers.map(worker => worker.terminate()));
  for (const file of files) await unlink(file).catch(error => { if (error.code !== 'ENOENT') throw error; });
  await rmdir(temp);
}
