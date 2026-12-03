/** Exact transport for the sections that do not yet have a dedicated wire
 * codec. A delta borrows from one admitted predecessor only. */
import {CAMPAIGN_FIELDS} from '../sim/secondary-site-state';

type Data = Record<string, unknown>;

// Planet geography already has its own resident owner and wire references.
const sectionKeys = [...CAMPAIGN_FIELDS.filter(key => key !== 'planet'),
  'jobs', 'flora', 'campaignMap', 'campaignPeople', 'quests', 'group', 'groupLosses', 'trade'] as const;
type SectionKey = (typeof sectionKeys)[number];
const sectionNames = new Set<string>(sectionKeys);

type ArrayChange = { readonly length: number; readonly rows: readonly (readonly [number, unknown])[] };
type ObjectChange = { readonly fields: readonly (readonly [string, unknown])[]; readonly owners?: ArrayChange };
type SectionChange = ArrayChange | ObjectChange;
export type SectionEdits = Partial<Record<SectionKey, SectionChange>>;
export type SectionValues = Partial<Record<SectionKey, object>>;

const own = Object.hasOwn;
const finiteInteger = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max;
const dataObject = (value: unknown): value is object =>
  value !== null && typeof value === 'object' && (Object.getPrototypeOf(value) === Object.prototype || Array.isArray(value) && Object.getPrototypeOf(value) === Array.prototype);
const record = (value: unknown): value is Data => dataObject(value) && !Array.isArray(value);
const MAX_NODES = 262144;
const MAX_ROWS = 65536;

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
  let owners: ArrayChange | undefined;
  for (const name of keys) {
    const a = before[name], b = next[name];
    if (key === 'worldPawns' && name === 'owners' && Array.isArray(a) && Array.isArray(b)) {
      owners = arrayEdits(a, b);
    } else if (!same(a, b)) fields.push([name, b]);
  }
  return { fields, ...owners ? { owners } : {} };
}

/** The other live packet fields may share values with one of these sections.
 * Falling back preserves the historic structured-clone graph in that case.
 * Most large data (map grid and geometry) is already absent from a delta. */
function findSharedSections(packet: object, world: Data, selected: ReadonlySet<string>, retained: ReadonlyMap<object,SectionKey>, shared: Set<SectionKey>): boolean {
  const visited = new Set<object>();
  const visit = (value: unknown): boolean => {
    if (!value || typeof value !== 'object' || visited.has(value)) return true;
    if (visited.size >= MAX_NODES) return false;
    const owner=retained.get(value);
    if(owner!==undefined)shared.add(owner);
    visited.add(value);
    if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return true;
    if (!dataObject(value)) return false;
    for (const key of Object.keys(value)) {
      if (value === world && selected.has(key)) continue;
      const field = Object.getOwnPropertyDescriptor(value, key);
      if (!field || !own(field, 'value') || !visit(field.value)) return false;
    }
    return true;
  };
  return visit(packet);
}

export function captureSectionValues(world: object): SectionValues {
  const source = world as Data, values: SectionValues = {};
  for (const key of sectionKeys) {
    const value = source[key];
    if (dataObject(value) && tree(value, new Set())) values[key] = structuredClone(value);
  }
  return values;
}

export function prepareSectionEdits(packet: object, world: Data, before: SectionValues): SectionEdits | undefined {
  const changes: SectionEdits = {}, selected = new Set<string>(), roots = new Map<object, SectionKey>(), shared=new Set<SectionKey>();
  for (const key of sectionKeys) {
    const prior = before[key], next = world[key], nodes = new Set<object>();
    if (!prior || !dataObject(next) || !tree(next, nodes)) continue;
    const change = edits(key, prior, next);
    if (!change) continue;
    for (const node of nodes) {
      const owner=roots.get(node);
      if(owner!==undefined){shared.add(owner);shared.add(key);}
      roots.set(node,key);
    }
    changes[key] = change;
    selected.add(key);
  }
  if(!selected.size||!findSharedSections(packet,world,selected,roots,shared))return;
  for(const key of shared)delete changes[key];
  return selected.size>shared.size?changes:undefined;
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
  const fields = record(edit) && own(edit, 'owners') ? ['fields', 'owners'] : ['fields'];
  if (!ordinaryFields(edit, fields) || !Array.isArray(edit.fields) || edit.fields.length > Object.keys(previous).length) return;
  const out = { ...previous }, seen = new Set<string>();
  for (const row of edit.fields) {
    if (!Array.isArray(row) || row.length !== 2 || typeof row[0] !== 'string' || seen.has(row[0]) || !own(previous, row[0])) return;
    seen.add(row[0]);
    Object.defineProperty(out, row[0], { value: row[1], enumerable: true, configurable: true, writable: true });
  }
  if (own(edit, 'owners')) {
    if (key !== 'worldPawns' || seen.has('owners') || !Array.isArray(previous.owners)) return;
    const owners = restoreArray(previous.owners, edit.owners);
    if (!owners) return;
    out.owners = owners;
  }
  return out;
}

export function restoreSectionEdits(world: Data, edits: unknown, before: SectionValues): boolean {
  if (!record(edits) || !tree(edits, new Set())) return false;
  const keys = Object.keys(edits);
  if (!keys.length || keys.some(key => !sectionNames.has(key))) return false;
  for (const name of keys) {
    const key = name as SectionKey, previous = before[key];
    if (!previous || !own(world, key) || world[key] !== 0) return false;
    const next = Array.isArray(previous) ? restoreArray(previous, edits[key]) : restoreObject(key, previous as Data, edits[key]);
    if (!next) return false;
    world[key] = next;
  }
  return true;
}
