import { describe, expect, it, vi } from 'vitest';
import { applyCommand, createWorld } from '../src/sim/index';
import type { ScheduleAssignment } from '../src/sim/schedule';
import type { NativeControl, NativePage, NativeUiActions, NativeUiState } from '../src/ui3d/native-contract';
import { buildNativePanel, buildNativeToolPalette } from '../src/ui3d/native-panels';
import { workColumns } from '../src/ui3d/native-catalog';

let seed = 476600;
function fixture(panel: 'work' | 'schedule' | 'architect' = 'work') {
  const world = createWorld(++seed, 16, 16);
  for (const pawn of world.pawns) delete pawn.background;
  let page: NativePage;
  const state: NativeUiState = { world, epoch: seed, panel, category: 'structure', tool: 'select', orientation: 0,
    selectedPawnIds: [], selectedObjects: [], constructionMaterial: 'wood', creationStorage: { priority: 3, filters: { wood: true, food: true } },
    speed: 0, hasGame: true, busy: false, saves: [] };
  const noop = () => {};
  const actions: NativeUiActions = { command: vi.fn(async command => applyCommand(world, command)), panel: vi.fn(), category: noop,
    tool: vi.fn(), selectPawn: noop, speed: noop, rotate: noop, material: noop, creationStorage: noop, front: noop,
    save: noop, exportSave: noop, showPage: vi.fn(next => { page = next; }), refresh: vi.fn(), readState: () => state,
    pawnActivity: id => `Activité confirmée ${id}` };
  const rebuild = () => { page = buildNativePanel(state, actions)!; return page; };
  const control = (id: string): NativeControl => {
    const found = [...page.rows.flatMap(row => row.controls ?? []), ...(page.actions ?? [])].find(control => control.id === id);
    if (!found) throw Error(`Contrôle natif absent : ${id}`); return found;
  };
  rebuild();
  return { world, state, actions, rebuild, control, get page() { return page; } };
}

describe('native work and schedule retain their direct confirmed interactions', () => {
  // Schema 344: Core's Work tab cycles a cell by click (left up, right down)
  // instead of the former local 0–4 selector; the same real commands.
  it('shows the twenty named columns and cycles every priority with left and right clicks', async () => {
    const f = fixture(), pawn = f.world.pawns[0]!, beforeOthers = f.world.pawns.slice(1).map(pawn => ({ ...pawn.priorities }));
    expect(f.page.layout).toBe('table');
    // Since 23 November (windows lot 5) the copy/paste columns come first and the twenty
    // work columns follow with whole labels, as in Core's Work table (PawnTableDef.Work).
    expect(f.page.rows[0]!.columns?.slice(0, 2).map(column => column.label)).toEqual(['Copier', 'Coller']);
    expect(f.page.rows[0]!.columns?.slice(2, 22).map(column => column.hint)).toEqual(workColumns.map(column => column.label));
    expect(f.page.rows[0]!.columns?.every(column => column.label.length > 0)).toBe(true);
    const worker = f.page.rows.find(row => row.id === `worker-${pawn.id}`)!;
    expect(worker.controls).toHaveLength(22); expect(worker.value).toBe(`Activité confirmée ${pawn.id}`);
    const cell = f.control(`work-${pawn.id}-build`);
    expect(cell.select).toBeUndefined(); expect(typeof cell.onSecondary).toBe('function');
    expect(cell.hint).toContain(String(pawn.skills.construction.level)); // the level is the box shade and the tooltip since windows lot 5
    expect(cell.hint).toContain('Construction'); expect(cell.hint).toContain('apprentissage');
    pawn.priorities.build = 0; f.rebuild();
    for (const priority of [4, 3, 2, 1, 0]) {
      await f.control(cell.id).onActivate();
      expect(pawn.priorities.build).toBe(priority);
      expect(f.actions.command).toHaveBeenLastCalledWith({ type: 'priority', pawnId: pawn.id, work: 'build', value: priority });
      f.rebuild(); expect(f.control(cell.id).label).toBe(priority ? String(priority) : '');
    }
    for (const priority of [1, 2, 3, 4, 0]) {
      await f.control(cell.id).onSecondary!();
      expect(pawn.priorities.build).toBe(priority);
      expect(f.actions.command).toHaveBeenLastCalledWith({ type: 'priority', pawnId: pawn.id, work: 'build', value: priority });
      f.rebuild();
    }
    expect(f.world.pawns.slice(1).map(pawn => pawn.priorities)).toEqual(beforeOthers);
    expect(f.page.id).toBe('work'); expect(f.actions.showPage).not.toHaveBeenCalled();
  });

  it('keeps shooting, crafting and intellectual levels and passions visible in their work columns', () => {
    const f = fixture(), pawn = f.world.pawns[0]!;
    pawn.skills.shooting = { level: 9, xp: 120, dailyXp: 20, passion: 2 };
    pawn.skills.crafting = { level: 6, xp: 80, dailyXp: 10, passion: 1 };
    pawn.skills.intellectual = { level: 14, xp: 240, dailyXp: 30, passion: 0 };
    f.rebuild();
    const worker = f.page.rows.find(row => row.id === `worker-${pawn.id}`)!;
    expect(worker.compact).toBe(true);
    for (const [work, skill, label, passion] of [
      ['hunt', 'shooting', 'Tir', 'Passion brûlante'],
      ['craft', 'crafting', 'Artisanat', 'Passion'],
      ['research', 'intellectual', 'Intellectuel', 'Sans passion'],
    ] as const) {
      const record = pawn.skills[skill]!, control = f.control(`work-${pawn.id}-${work}`);
      expect(worker.controls).toContain(control);
      // The box shows the skill as its shade and the passion as a flame (WidgetsWork), no caption text.
      expect(control.passion).toBe(record.passion ? Math.min(record.passion, 2) : undefined);
      expect(control.hint).toContain(`${label} ${record.level}/20`);
      expect(control.hint).toContain(passion);
      expect(control.hint).toContain('apprentissage');
      expect(control.label).toBe(pawn.priorities[work] ? String(pawn.priorities[work]) : '');
    }
    expect(f.actions.command).not.toHaveBeenCalled();
  });

  it('rejects invalid values, busy edits, and an incapacity newly applied to the real owner', async () => {
    const f = fixture(), pawn = f.world.pawns[0]!; pawn.priorities.haul = 3; f.rebuild();
    const cell = f.control(`work-${pawn.id}-haul`), saved = pawn.priorities.haul;
    for (const value of [-1, 5, 1.5]) expect(applyCommand(f.world, { type: 'priority', pawnId: pawn.id, work: 'haul', value }).ok).toBe(false);
    expect(pawn.priorities.haul).toBe(saved); expect(f.actions.command).not.toHaveBeenCalled();
    f.state.busy = true;
    await expect(Promise.resolve().then(() => cell.onActivate())).rejects.toThrow('opération courante');
    expect(f.actions.command).not.toHaveBeenCalled(); f.state.busy = false;
    pawn.background = { childhood: 'school-child', adulthood: 'researcher' };
    await expect(Promise.resolve().then(() => cell.onActivate())).rejects.toThrow('Incapacité liée au passé');
    expect(pawn.priorities.haul).toBe(saved);
    f.rebuild(); const refused = f.control(`work-${pawn.id}-haul`);
    expect(refused.disabled).toBe(true); expect(refused.label).toBe('');
    expect(refused.hint).toContain('Priorité enregistrée');
  });

  it('keeps the existing command-in-flight guard while a click waits for confirmation', async () => {
    const f = fixture(), pawn = f.world.pawns[0]!; pawn.priorities.build = 3; f.rebuild();
    const cell = f.control(`work-${pawn.id}-build`);
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    vi.mocked(f.actions.command).mockImplementationOnce(async command => { await gate; return applyCommand(f.world, command); });
    const pending = cell.onActivate();
    await expect(Promise.resolve().then(() => cell.onActivate())).rejects.toThrow('opération courante');
    expect(f.actions.command).toHaveBeenCalledTimes(1);
    release(); await pending;
    expect(pawn.priorities.build).toBe(2);
    await cell.onActivate(); expect(pawn.priorities.build).toBe(1);
  });

  it('paints encountered drag hours immediately and leaves every other hour unchanged', async () => {
    const f = fixture('schedule'), pawn = f.world.pawns[0]!, before = [...pawn.schedule];
    await f.control('brush-work').onActivate(); f.rebuild();
    const row = f.page.rows.find(row => row.id === `schedule-${pawn.id}`)!;
    expect(row.controls).toHaveLength(26);
    const hours = row.controls!.slice(2, 26); // copy and paste come first since windows lot 5
    expect(hours.map(control => control.id)).toEqual(Array.from({ length: 24 }, (_, hour) => `hour-${pawn.id}-${hour}`));
    expect(new Set(hours.map(control => control.paint!.group))).toEqual(new Set(['schedule']));
    const value=hours[6]!.paint!.value;
    for(const hour of [6,7,8,9])await hours[hour]!.paint!.apply(value);
    expect(vi.mocked(f.actions.command).mock.calls.map(([command])=>command)).toEqual([6,7,8,9].map(hour=>({type:'schedule-paint',pawnId:pawn.id,hours:[hour],assignment:'work'})));
    expect(pawn.schedule).toEqual(before.map((assignment, hour) => hour >= 6 && hour <= 9 ? 'work' : assignment));
    expect(pawn.schedule).toHaveLength(24);
  });

  it('copies and replaces exactly twenty-four confirmed hours without sharing either owner’s schedule', async () => {
    const f = fixture('schedule'), source = f.world.pawns[0]!, target = f.world.pawns[1]!;
    const assignments: ScheduleAssignment[] = ['anything', 'work', 'sleep', 'recreation'];
    source.schedule = Array.from({ length: 24 }, (_, hour) => assignments[hour % assignments.length]!);
    const expected = [...source.schedule];
    f.rebuild(); await f.control(`copy-${source.id}`).onActivate();
    expect(f.actions.command).not.toHaveBeenCalled();
    source.schedule[0] = 'sleep'; target.schedule = Array.from({ length: 24 }, () => 'anything');
    f.rebuild(); expect(f.control(`paste-${target.id}`).disabled).toBe(false);
    await f.control(`paste-${target.id}`).onActivate();
    expect(f.actions.command).toHaveBeenCalledExactlyOnceWith({ type: 'schedule-replace', pawnId: target.id, assignments: expected });
    expect(target.schedule).toEqual(expected); expect(target.schedule).toHaveLength(24);
    expect(target.schedule).not.toBe(source.schedule);
    target.schedule[1] = 'sleep'; f.rebuild(); await f.control(`paste-${target.id}`).onActivate();
    expect(target.schedule).toEqual(expected); expect(source.schedule[0]).toBe('sleep');
  });

  it('keeps orders and zones outside Architect while dispatching their existing map tools', async () => {
    const f = fixture('architect');
    const categories = f.page.rows.find(row => row.id === 'architect-categories')!.controls!;
    expect(categories.map(control => control.id)).not.toContain('category-orders');
    expect(categories.map(control => control.id)).not.toContain('category-zones');
    for (const [kind, tool] of [['orders', 'mine'], ['zones', 'stockpile']] as const) {
      const palette = buildNativeToolPalette(f.state, f.actions, kind);
      expect(palette.id).toBe(`map-tools-${kind}`); expect(palette.layout).toBe('palette');
      const control = palette.rows.flatMap(row => row.controls ?? []).find(control => control.id === `tool-${tool}-select`)!;
      await control.onActivate(); expect(f.actions.tool).toHaveBeenLastCalledWith(tool);
      expect(palette.rows.flatMap(row => row.controls ?? []).some(control => control.id === 'tool-select-select')).toBe(false);
    }
    expect(f.actions.command).not.toHaveBeenCalled();
  });
});
