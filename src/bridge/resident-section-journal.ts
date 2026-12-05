/** Exact transport for the sections that do not yet have a dedicated wire
 * codec. A delta borrows from one admitted predecessor only. */
import {CAMPAIGN_FIELDS} from '../sim/secondary-site-state';
import {hasOwnedRetainedJobsShape379} from './resident-full-retained-379';
import {isCapturedResidentSectionEdits} from './native-message-capture';

type Data = Record<string, unknown>;

// Planet geography already has its own resident owner and wire references.
const sectionKeys = [...CAMPAIGN_FIELDS.filter(key => key !== 'planet'),
  'jobs', 'flora', 'campaignMap', 'campaignPeople', 'quests', 'group', 'groupLosses', 'trade'] as const;
type SectionKey = (typeof sectionKeys)[number];
const sectionNames = new Set<string>(sectionKeys);

type ArrayChange = { readonly length: number; readonly rows: readonly (readonly [number, unknown])[] };
type ObjectChange = { readonly fields: readonly (readonly [string, unknown])[]; readonly owners?: ArrayChange; readonly history?: readonly (readonly [string, ArrayChange])[] };
type SectionChange = ArrayChange | ObjectChange;
export type SectionEdits = Partial<Record<SectionKey, SectionChange>>;
export type SectionValues = Partial<Record<SectionKey, object>>;

const own = Object.hasOwn;
const cloneLiteral = structuredClone;
const finiteInteger = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max;
const dataObject = (value: unknown): value is object =>
  value !== null && typeof value === 'object' && (Object.getPrototypeOf(value) === Object.prototype || Array.isArray(value) && Object.getPrototypeOf(value) === Array.prototype);
const record = (value: unknown): value is Data => dataObject(value) && !Array.isArray(value);
const MAX_NODES = 262144;
const MAX_ROWS = 65536;
const historyLists = new Set(['tales', 'playLog', 'series', 'pawnRecords', 'quests408']);
const letterLists = new Set(['stack', 'archive', 'pinned']);
const journaledLists = (key: string) => key === 'history407' ? historyLists : key === 'letters352' ? letterLists : undefined;

/** Set by the fixed presentation Worker only. Its sections are this build's own
 * plain World data, the values a save writes as JSON: no accessor, cycle or
 * alias to protect. The two defensive walks of every section (own-data tree,
 * aliases with the rest of the packet) cost about 3 % of the Worker on a large
 * colony at speed 6 and are skipped for that source; the comparison with the
 * predecessor, the edits and the reader's checks are unchanged. Tests and
 * public callers keep the walks. */
let trustedSource = false;
export function trustResidentSectionSource(on: boolean): void { trustedSource = on; }
export const residentSectionSourceTrusted = (): boolean => trustedSource;

/** Leave aliases, accessors and unusual representations on the existing
 * literal path. Only an exact own-data tree can borrow individual records. */
function tree(value: unknown, seen: Set<object>, depth = 0): boolean {
  if (value === undefined || value === null || typeof value === 'string' || typeof value === 'boolean' || typeof value === 'number' && Number.isFinite(value)) return true;
  if (depth > 20 || !dataObject(value) || seen.has(value) || seen.size >= MAX_NODES) return false;
  seen.add(value);
  const keys = Reflect.ownKeys(value), array = Array.isArray(value);
  if (array && (value.length > MAX_ROWS || keys.length !== value.length + 1)) return false;
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i]!;
    if (array && key === 'length') continue;
    if (typeof key !== 'string' || array && key !== String(i)) return false;
    const field = Object.getOwnPropertyDescriptor(value, key);
    if (!field?.enumerable || !own(field, 'value') || !tree(field.value, seen, depth + 1)) return false;
  }
  return true;
}

function same(before: unknown, next: unknown): boolean {
  if (Object.is(before, next)) return true;
  if (!dataObject(before) || !dataObject(next) || Array.isArray(before) !== Array.isArray(next)) return false;
  if (Array.isArray(before) && Array.isArray(next)) {
    if (before.length !== next.length) return false;
    for (let i = 0; i < before.length; i++) if (!same(before[i], next[i])) return false;
    return true;
  }
  const a = before as Data, b = next as Data, keys = Object.keys(a), current = Object.keys(b);
  return keys.length === current.length && keys.every((key, index) => key === current[index] && same(a[key], b[key]));
}

function arrayEdits(before: readonly unknown[], next: readonly unknown[]): ArrayChange {
  const rows: [number, unknown][] = [];
  for (let i = 0; i < next.length; i++) if (i >= before.length || !same(before[i], next[i])) rows.push([i, next[i]]);
  return { length: next.length, rows };
}

function edits(key: SectionKey, before: object, next: object): SectionChange | undefined {
  if (Array.isArray(before) && Array.isArray(next)) return arrayEdits(before, next);
  if (!record(before) || !record(next)) return;
  const keys = Object.keys(next), previous = Object.keys(before);
  if (keys.length !== previous.length || keys.some((name, i) => name !== previous[i])) return;
  const fields: [string, unknown][] = [];
  const history: [string, ArrayChange][] = [];
  const lists = journaledLists(key);
  let owners: ArrayChange | undefined;
  for (const name of keys) {
    const a = before[name], b = next[name];
    if (key === 'worldPawns' && name === 'owners' && Array.isArray(a) && Array.isArray(b)) {
      owners = arrayEdits(a, b);
    } else if (lists?.has(name) && Array.isArray(a) && Array.isArray(b)) {
      const change = arrayEdits(a, b);
      if (change.rows.length || change.length !== a.length) history.push([name, change]);
    } else if (!same(a, b)) fields.push([name, b]);
  }
  return { fields, ...owners ? { owners } : {}, ...history.length ? { history } : {} };
}

/** The other live packet fields may share values with one of these sections.
 * Falling back preserves the historic structured-clone graph in that case.
 * Most large data (map grid and geometry) is already absent from a delta. */
function findSharedSections(packet: object, world: Data, selected: ReadonlySet<string>, retained: Map<object,SectionKey|null>, shared: Set<SectionKey>): boolean {
  let visited = 0;
  const visit = (value: object): boolean => {
    // The first external reference reports the selected owner. From then on
    // this same entry records that the object already used one budget slot.
    const owner = retained.get(value);
    if (owner === null) return true;
    if (visited++ >= MAX_NODES) return false;
    if(owner!==undefined)shared.add(owner);
    retained.set(value, null);
    if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return true;
    if (!dataObject(value)) return false;
    for (const key of Object.keys(value)) {
      if (value === world && selected.has(key)) continue;
      const field = Object.getOwnPropertyDescriptor(value, key);
      if (!field || !own(field, 'value')) return false;
      const child: unknown = field.value;
      if (child !== null && typeof child === 'object' && !visit(child)) return false;
    }
    return true;
  };
  return visit(packet);
}

export function captureSectionValues(world: object, restored?: SectionValues): SectionValues {
  const source = world as Data, values: SectionValues = {};
  for (const key of sectionKeys) {
    const value = source[key];
    if (restored?.[key]) values[key] = restored[key];
    else if (dataObject(value) && (trustedSource || tree(value, new Set()))) values[key] = structuredClone(value);
  }
  return values;
}

type TreeSize = { readonly nodes: number; readonly depth: number; readonly detached: boolean };
const detachedLeaf: TreeSize = {nodes: 1, depth: 0, detached: true};
const restoredLeaf: TreeSize = {nodes: 1, depth: 0, detached: false};
const detachedSections = new WeakMap<object, TreeSize>();

/** Representation witness only. The transport validator still has to check
 * the first visit in each schema and traversal role. */
export function isOwnedResidentSectionTree(value: object): boolean {
  return detachedSections.get(value)?.detached === true;
}

/** Private copies of the admitted predecessor. Values inherited from an
 * earlier phase are already owned and checked, including the tree limits. */
export class ResidentSectionValues {
  private seal(value: object, detached: boolean): TreeSize {
    const known = detachedSections.get(value);
    if (known) return known;
    let nodes = 1, depth = 0;
    // The literal clone owns dense ordinary arrays and records throughout.
    // Restored nodes can inherit already certified children; keep the usual
    // checks on the spliced graph before recording its tree size.
    const children = detached && Array.isArray(value) ? value : Object.values(value);
    for (let i = 0; i < children.length; i++) {
      const child: unknown = children[i];
      if (child === null || typeof child !== 'object') continue;
      if (!detached && !dataObject(child)) continue;
      const size = this.seal(child, detached);
      nodes += size.nodes;
      depth = Math.max(depth, size.depth + 1);
    }
    const size = nodes === 1 ? (detached ? detachedLeaf : restoredLeaf) : { nodes, depth, detached };
    Object.freeze(value);
    detachedSections.set(value, size);
    return size;
  }

  restore(world: Data, edits: unknown, before: SectionValues): SectionValues | undefined {
    const restored = restoreSectionEdits(world, edits, before);
    if (restored) for (const value of Object.values(restored)) this.seal(value, false);
    return restored;
  }

  capture(world: object, restored?: SectionValues, previous?: SectionValues): SectionValues {
    const source = world as Data, values: SectionValues = {};
    for (const key of sectionKeys) {
      const value = source[key];
      if (!dataObject(value)) continue;
      const size = detachedSections.get(value);
      if (size && (size.detached && value === previous?.[key] || value === restored?.[key])) {
        // The size registry contains only our own deeply frozen copies. A
        // literal identical to an owned section can use the same certificate.
        if (size.nodes <= MAX_NODES && size.depth <= 20) values[key] = value;
      } else if (key === 'jobs' && Array.isArray(value) && typeof source.nextId === 'number' && hasOwnedRetainedJobsShape379(value, source.nextId)) {
        // The retained jobs owner already copied, checked and froze the rows
        // and their distinct scalar escrows. Register the exact tree size.
        detachedSections.set(value, {nodes: 1 + 2 * value.length, depth: value.length ? 2 : 0, detached: true});
        values[key] = value;
      } else if (tree(value, new Set())) {
        const copy = cloneLiteral(value);
        this.seal(copy, true);
        values[key] = copy;
      }
    }
    return values;
  }
}

export function prepareSectionEdits(packet: object, world: Data, before: SectionValues, keys: readonly SectionKey[] = sectionKeys): SectionEdits | undefined {
  const changes: SectionEdits = {}, selected = new Set<string>(), roots = new Map<object, SectionKey|null>(), shared=new Set<SectionKey>();
  for (const key of keys) {
    const prior = before[key], next = world[key], nodes = trustedSource ? undefined : new Set<object>();
    if (!prior || !dataObject(next) || nodes && !tree(next, nodes)) continue;
    const change = edits(key, prior, next);
    if (!change) continue;
    if (nodes) for (const node of nodes) {
      const owner=roots.get(node);
      if(owner!==undefined&&owner!==null){shared.add(owner);shared.add(key);}
      roots.set(node,key);
    }
    changes[key] = change;
    selected.add(key);
  }
  if(!selected.size)return;
  if(trustedSource)return changes;
  if(!findSharedSections(packet,world,selected,roots,shared))return;
  for(const key of shared)delete changes[key];
  return selected.size>shared.size?changes:undefined;
}

/** Fixed producer only: the edit was just built by prepareSectionEdits from
 * this predecessor. An empty edit has no incoming data to clone or splice.
 * It still travels on the wire and the receiver validates it as usual. */
export function restorePreparedSectionValue(key: SectionKey, edit: SectionChange, before: SectionValues): object | undefined {
  const prior = before[key];
  if ('rows' in edit) {
    if (Array.isArray(prior) && !edit.rows.length && edit.length === prior.length) return prior;
  } else if (record(prior) && !edit.fields.length && !edit.history) {
    const owners = edit.owners;
    if (!owners || key === 'worldPawns' && Array.isArray(prior.owners) && !owners.rows.length && owners.length === prior.owners.length) {
      return prior;
    }
  }
  return restoreSectionEdits({[key]: 0}, {[key]: edit}, before)?.[key];
}

function ordinaryFields(value: unknown, keys: readonly string[]): value is Data {
  return record(value) && Reflect.ownKeys(value).length === keys.length && keys.every(key => {
    const field = Object.getOwnPropertyDescriptor(value, key);
    return field?.enumerable && own(field, 'value');
  });
}

function restoreArray(previous: readonly unknown[], edit: unknown): unknown[] | undefined {
  if (!ordinaryFields(edit, ['length', 'rows']) || !finiteInteger(edit.length, 0, MAX_ROWS) ||
      !Array.isArray(edit.rows) || edit.rows.length > edit.length) return;
  if (!edit.rows.length && edit.length === previous.length) return previous as unknown[];
  const out = previous.slice(0, edit.length);
  let after = -1;
  for (const row of edit.rows) {
    if (!Array.isArray(row) || row.length !== 2 || !finiteInteger(row[0], after + 1, edit.length - 1) || row[0] > out.length) return;
    after = row[0];
    out[after] = row[1];
  }
  return out.length === edit.length ? out : undefined;
}

function restoreObject(key: string, previous: Data, edit: unknown): Data | undefined {
  if (!record(edit)) return;
  const fields = ['fields'];
  if (own(edit, 'owners')) fields.push('owners');
  if (own(edit, 'history')) fields.push('history');
  if (!ordinaryFields(edit, fields) || !Array.isArray(edit.fields) || edit.fields.length > Object.keys(previous).length) return;
  const seen = new Set<string>();
  let out: Data | undefined;
  for (const row of edit.fields) {
    if (!Array.isArray(row) || row.length !== 2 || typeof row[0] !== 'string' || seen.has(row[0]) || !own(previous, row[0])) return;
    seen.add(row[0]);
    Object.defineProperty(out ??= { ...previous }, row[0], { value: row[1], enumerable: true, configurable: true, writable: true });
  }
  if (own(edit, 'owners')) {
    if (key !== 'worldPawns' || seen.has('owners') || !Array.isArray(previous.owners)) return;
    const owners = restoreArray(previous.owners, edit.owners);
    if (!owners) return;
    if (owners !== previous.owners) (out ??= { ...previous }).owners = owners;
  }
  if (own(edit, 'history')) {
    const lists = journaledLists(key);
    if (!lists || !Array.isArray(edit.history) || !edit.history.length || edit.history.length > lists.size) return;
    for (const row of edit.history) {
      if (!Array.isArray(row) || row.length !== 2 || !lists.has(row[0]) || seen.has(row[0]) || !own(previous, row[0])) return;
      const before = previous[row[0]];
      if (!Array.isArray(before)) return;
      const after = restoreArray(before, row[1]);
      if (!after || after === before) return;
      seen.add(row[0]);
      (out ??= { ...previous })[row[0]] = after;
    }
  }
  return out ?? previous;
}

export function restoreSectionEdits(world: Data, edits: unknown, before: SectionValues): SectionValues | undefined {
  if (!record(edits) || !tree(edits, new Set())) return;
  const keys = Object.keys(edits);
  if (!keys.length || keys.some(key => !sectionNames.has(key))) return;
  // The deferred native lane already copied and froze every received field.
  // Still check the section tree budget, edit shape and predecessor here.
  let detached = edits;
  if (!isCapturedResidentSectionEdits(edits)) {
    try { detached = structuredClone(edits); } catch { return; }
  }
  const restored: SectionValues = {};
  for (const name of keys) {
    const key = name as SectionKey, previous = before[key];
    if (!previous || !own(world, key) || world[key] !== 0) return;
    const next = Array.isArray(previous) ? restoreArray(previous, detached[key]) : restoreObject(key, previous as Data, detached[key]);
    if (!next) return;
    restored[key] = next;
  }
  Object.assign(world, restored);
  return restored;
}
