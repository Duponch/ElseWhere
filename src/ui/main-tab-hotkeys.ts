import type {Panel,Tool} from './layout';
import {boundAmong,keyBound,letterBinding,mainKeyLabel,type KeyBindingId} from './key-bindings';

/** Keyboard map of the main tabs and of the designators (RimWorld 1.6 defaults).
 * Pure tables: main.ts reads them, no state, no World. */

/** Core MainButtonDefs defaultHotKey: Architect Tab, Work F1, Schedule F2,
 * Assign F3, Animals F4, Wildlife F5, Research F6, Quests F7, World F8,
 * History F9. Factions and Menu have none. Every tab exists in Elsewhere. */
export const MAIN_TAB_HOTKEYS:Readonly<Record<string,Exclude<Panel,null>>>=Object.freeze({
  Tab:'architect',F1:'work',F2:'schedule',F3:'assign',F4:'animals',F5:'wildlife',F6:'research',F7:'quests',F8:'world',F9:'history',
});
/** The same tabs by their command, whose keys the player can change. */
const MAIN_TAB_BINDINGS={MainTab_Architect:'architect',MainTab_Work:'work',MainTab_Schedule:'schedule',MainTab_Assign:'assign',MainTab_Animals:'animals',MainTab_Wildlife:'wildlife',MainTab_Research:'research',MainTab_Quests:'quests',MainTab_World:'world',MainTab_History:'history'} as const satisfies Partial<Record<KeyBindingId,Exclude<Panel,null>>>;
const MAIN_TAB_IDS=Object.keys(MAIN_TAB_BINDINGS) as (keyof typeof MAIN_TAB_BINDINGS)[];
export const mainTabForKey=(event:{code?:string}):Exclude<Panel,null>|undefined=>{const id=boundAmong(MAIN_TAB_IDS,event);return id&&MAIN_TAB_BINDINGS[id];};
export const mainTabHotkey=(key:string):Exclude<Panel,null>|undefined=>Object.hasOwn(MAIN_TAB_HOTKEYS,key)?MAIN_TAB_HOTKEYS[key]:undefined;

/** Core designator hot keys of the Orders category, valid while that palette
 * is open (KeyBindings.xml and each Designator's hotKey): Designator_Cancel C,
 * Designator_Deconstruct X, Mine Misc10 (L), PlantsHarvestWood Misc1 (B),
 * PlantsCut Misc3 (Y), PlantsHarvest Misc2 (H), Haul Misc12 (P), Forbid
 * Command_ItemForbid (F), Unforbid Misc6 (U), SmoothSurface Misc5 (J, schema
 * 367), Hunt Misc11 (O), Slaughter Misc7 (M), Tame Misc4 (N). Claim has the
 * same key as Tame in Core, where the first of the two in the palette takes
 * it: it keeps none here. Schema 369: Designator_Plan_Add Misc9 (I) and
 * Designator_Plan_Remove Misc8 (K). */
export const ORDERS_PALETTE_HOTKEYS:Readonly<Record<string,Tool>>=Object.freeze({
  c:'cancel',x:'deconstruct',l:'mine',b:'chop',y:'cut',h:'harvest',p:'haul-chunks',f:'forbid',u:'allow',j:'smooth-surface',
  i:'plan',k:'remove-plan',o:'hunt',m:'slaughter',n:'tame',
});
/** Core designator hot keys of the Zone category: Cancel C, Deconstruct X,
 * ZoneAddStockpile_Resources Misc1 (B), ZoneAdd_Growing Misc2 (H),
 * AreaHomeExpand Misc4 (N), AreaHomeClear Misc7 (M), AreaBuildRoof Misc9 (I),
 * AreaNoRoof Misc5 (J), AreaIgnoreRoof Misc11 (O). Zone deletion (Y) and the
 * allowed areas (K, L) have no matching tool in this palette. */
export const ZONES_PALETTE_HOTKEYS:Readonly<Record<string,Tool>>=Object.freeze({
  c:'cancel',x:'deconstruct',b:'stockpile',h:'growing',n:'home',m:'remove-home',i:'build-roof',j:'remove-roof',o:'ignore-roof',
});
export function paletteHotkeyTool(palette:'orders'|'zones'|undefined,key:string):Tool|undefined {
  if(!palette||key.length!==1)return undefined;
  const table=palette==='orders'?ORDERS_PALETTE_HOTKEYS:ZONES_PALETTE_HOTKEYS,letter=key.toLowerCase();
  return Object.hasOwn(table,letter)?table[letter]:undefined;
}
/** The tool of the open palette bound to this key, first in the table's order. */
export function paletteToolForKey(palette:'orders'|'zones'|undefined,event:{code?:string}):Tool|undefined {
  if(!palette)return undefined;
  for(const [letter,tool] of Object.entries(palette==='orders'?ORDERS_PALETTE_HOTKEYS:ZONES_PALETTE_HOTKEYS)){const id=letterBinding(letter);if(id&&keyBound(id,event))return tool;}
  return undefined;
}
/** The key printed on a palette tool; '' when it has none. */
export function toolKeyLabel(palette:string,tool:Tool):string {
  const table=palette==='orders'?ORDERS_PALETTE_HOTKEYS:palette==='zones'?ZONES_PALETTE_HOTKEYS:undefined;if(!table)return '';
  const letter=Object.keys(table).find(key=>table[key]===tool),id=letter&&letterBinding(letter);return id?mainKeyLabel(id):'';
}

/** Core has no global tool shortcut: B, M, L, R and H only reach the
 * designators of an open palette and the commands of the selection
 * (Misc1…Misc12, see src/ui3d/native-gizmo-hotkeys.ts). The tables above are
 * written in QWERTY letters of physical keys (src/ui/physical-keys.ts). */
