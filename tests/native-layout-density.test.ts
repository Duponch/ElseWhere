import { describe, expect, it, vi } from 'vitest';
import { createWorld } from '../src/sim/index';
import type { NativePage, NativeUiActions, NativeUiState } from '../src/ui3d/native-contract';
import { buildNativeInspector, setNativeInspectorTab } from '../src/ui3d/native-inspector';
import { layoutNativePage, NATIVE_TAB_CARD_PAD, wrapNativeText, type TextMeasure } from '../src/ui3d/native-layout';
import type {NeedBarSpec} from '../src/ui3d/native-tab-needs';

// Portrait pixels are a separate renderer service; these tests exercise the real
// confirmed inspector model and its pixel layout without building a 3D portrait.
vi.mock('../src/ui/pawn-portrait', () => ({
  portraitDataUrl: () => 'data:image/svg+xml,%3Csvg/%3E',
  portraitExpressionOf: () => 'awake',
}));

const measure: TextMeasure = (text, size) => Array.from(text).reduce((width, letter) => width + (letter === ' ' ? .3 : /[ilI.,:;!]/.test(letter) ? .3 : .54) * size, 0);
const viewports = [{ width: 1440, height: 1000 }, { width: 2557, height: 1440 }] as const;
let seed = 476500;
function inspector(tab: 'bio' | 'needs') {
  const world = createWorld(++seed, 16, 16), pawn = world.pawns[0]!;
  // A short ordinary dossier must expose all twelve skills without scrolling.
  delete pawn.background; pawn.traits = [];
  const state: NativeUiState = { world, epoch: seed, panel: null, category: 'structure', tool: 'select', orientation: 0,
    selectedPawnIds: [pawn.id], selectedObjects: [], constructionMaterial: 'wood', creationStorage: { priority: 3, filters: { wood: true, food: true } },
    speed: 0, hasGame: true, busy: false, saves: [] };
  const noop = () => {};
  const actions: NativeUiActions = { command: async () => ({ ok: true }), panel: noop, category: noop, tool: noop, selectPawn: noop,
    speed: noop, rotate: noop, material: noop, creationStorage: noop, front: noop, save: noop, exportSave: noop, showPage: noop, refresh: noop, readState: () => state };
  setNativeInspectorTab(tab);
  return { page: buildNativeInspector(state, actions)!, world, pawn };
}

describe('native inspector density at the Core tab dimensions', () => {
  it('keeps all twelve Bio skill meters visible in both viewports', () => {
    const { page } = inspector('bio');
    expect(page.inspectTab).toMatchObject({id:'bio',width:514,height:489,margin:17});
    const boxes = viewports.map(viewport => layoutNativePage(page, viewport, false, measure));
    for(const box of boxes){
      const {sheet,tabs,summary}=box.inspectorParts!;
      expect([sheet.width,sheet.height]).toEqual([514,489]);
      expect(tabs.y).toBe(sheet.y+sheet.height);
      expect(summary.y).toBe(tabs.y+tabs.height);
      const card=box.rows.find(entry=>entry.row.id==='bio-card')!.bio!;
      expect(card.overflow).toBe(false);
      expect(card.skills.map(skill=>skill.item.id)).toEqual([
        'skill-shooting','skill-melee','skill-construction','skill-mining','skill-cooking','skill-plants',
        'skill-animals','skill-crafting','skill-artistic','skill-medicine','skill-social','skill-intellectual',
      ]);
      for(const skill of card.skills){
        expect(skill.row.x).toBeGreaterThanOrEqual(card.left.x+card.left.width);
        expect(skill.row.y).toBeGreaterThanOrEqual(card.columnsTop);
        expect(skill.row.y+skill.row.height).toBeLessThanOrEqual(card.height);
        expect(skill.bar).toBeDefined();
        expect(skill.fill).toBe(Math.max(.01,skill.item.level/20));
        expect(skill.item.hint).toContain('Expérience du niveau');
      }
    }
    expect(boxes[1]!.contentHeight).toBe(boxes[0]!.contentHeight);
  });

  it('keeps Needs bars, values and tooltips in their own card at either viewport width', () => {
    const { page } = inspector('needs');
    expect(page.inspectTab).toMatchObject({id:'needs',width:580,height:520});
    const row=page.rows.find(row=>row.card?.type==='needs')!;
    const spec=row.card!;
    if(spec.type!=='needs'||!spec.mood)throw Error('Missing colonist needs and mood');
    const needs:readonly NeedBarSpec[]=[...spec.needs,spec.mood];
    const boxes=viewports.map(viewport=>layoutNativePage(page,viewport,false,measure));
    for(const box of boxes){
      const entry=box.rows.find(entry=>entry.row===row)!,card=entry.card!,parts=box.inspectorParts!;
      expect([parts.sheet.width,parts.sheet.height]).toEqual([580+NATIVE_TAB_CARD_PAD*2,card.height+NATIVE_TAB_CARD_PAD*2]);
      expect(entry.top+entry.height).toBeLessThanOrEqual(box.body.height);
      expect(box.regions.navigation).toEqual({...parts.tabs,contentHeight:parts.tabs.height});
      const bars=card.items.filter(item=>item.k==='bar');
      expect(spec.needs.map(need=>need.id)).toEqual(expect.arrayContaining(['need-hunger','recreation-level']));
      expect(bars.map(bar=>bar.fill)).toEqual(needs.map(need=>need.level));
      for(const need of needs){
        const target=card.targets.find(t=>t.id===(need===spec.mood?need.id:'need:'+need.id))!;
        expect(target.hint).toBe(need.hint);
        expect(target.y+target.h).toBeLessThanOrEqual(card.height);
        if(need===spec.mood)expect(target.x).toBe(225);else expect(target.x).toBe(0);
      }
      for(const action of box.actions){
        const y=action.y+box.header;
        const lane=action.control.id==='inspect-tab-close'?parts.sheet:action.control.id==='inspect-info'?parts.summary:parts.actions;
        expect(y).toBeGreaterThanOrEqual(lane.y);
        expect(y+action.height).toBeLessThanOrEqual(lane.y+lane.height);
      }
    }
    expect(boxes[1]!.contentHeight).toBe(boxes[0]!.contentHeight);
  });

  it('retains every long content row and its full extent across partial scroll positions', () => {
    const rows = Array.from({ length: 60 }, (_, index) => ({ id: `fact-${index}`, label: `Fait confirmé ${index}`,
      detail: `Description complète ${index}. Un contenu long reste entièrement disponible au défilement et ne disparaît pas lorsqu’une ligne traverse le bord du panneau.` }));
    const page: NativePage = { id: 'inspect-long-record', title: 'Dossier complet', layout: 'inspector', width: 514, height: 489, rows };
    const box = layoutNativePage(page, viewports[0], false, measure);
    expect(box.rows.map(entry => entry.row)).toEqual(rows);
    expect(box.contentHeight).toBeGreaterThan(box.body.height);
    const gap=box.rows[1]!.top-box.rows[0]!.height;
    expect(box.rows.at(-1)!.top + box.rows.at(-1)!.height + gap).toBe(box.contentHeight);
    for (const entry of box.rows) {
      expect(entry.detailLines.join(' ')).toBe(entry.row.detail);
      expect(entry.top + entry.height).toBeLessThanOrEqual(box.contentHeight);
    }
    const partialScroll = box.rows[0]!.height / 2;
    const visible = box.rows.filter(entry => entry.top + entry.height > partialScroll && entry.top < partialScroll + box.body.height);
    expect(visible[0]!.row.id).toBe('fact-0');
    expect(visible[0]!.top).toBeLessThan(partialScroll);
    expect(visible.at(-1)!.top + visible.at(-1)!.height).toBeGreaterThan(partialScroll + box.body.height);
    const maxScroll = box.contentHeight - box.body.height, last = box.rows.at(-1)!;
    expect(last.top + last.height - maxScroll).toBeCloseTo(box.body.height-gap);
    expect(last.top - maxScroll).toBeLessThan(box.body.height);
    expect(box.rows).toHaveLength(60);
  });

  it('preserves explicit paragraph breaks and every word when wrapping long text', () => {
    const text = 'Première information confirmée avec plusieurs mots.\nDeuxième information conservée dans son paragraphe.';
    const lines = wrapNativeText(text, 105, measure);
    expect(lines.length).toBeGreaterThan(2);
    expect(lines.join(' ').split(/\s+/)).toEqual(text.split(/\s+/));
    expect(lines.some(line => line.startsWith('Deuxième'))).toBe(true);
    expect(lines.every(line => measure(line, 13) <= 105 || !line.includes(' '))).toBe(true);
  });
});
