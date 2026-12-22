import {physicalKeyLabel} from './physical-keys';

/** Core `KeyBindingDef` (KeyBindings.xml, KeyBindingCategories.xml and the
 * implied `MainTab_…` bindings) and `KeyPrefsData`: two keys per command, the
 * defaults, the conflicts between categories and the player's own choices.
 * A key is a physical place on the keyboard (`event.code`), as Core's KeyCode.
 * No World and no DOM but the browser storage given by the caller. */
export type KeyBindingCategory='GameMapCamera'|'Game'|'SelectionMisc'|'SelectionSpecial'|'Architect'|'MainTabs';
/** Core `KeyBindingCategoryDef`, in its order; `checks` is `checkForConflicts`.
 * Every category also conflicts with itself (`selfConflicting`). */
export const KEY_BINDING_CATEGORIES:Readonly<Record<KeyBindingCategory,{label:string;checks:readonly KeyBindingCategory[]}>>=Object.freeze({
  GameMapCamera:{label:'Caméra',checks:['Game','SelectionMisc','MainTabs']},
  Game:{label:'Partie',checks:['GameMapCamera','SelectionMisc','MainTabs']},
  SelectionMisc:{label:'Commandes diverses',checks:['GameMapCamera','Game','MainTabs']},
  SelectionSpecial:{label:'Commandes spéciales',checks:['SelectionMisc','GameMapCamera','Game']},
  Architect:{label:'Architecte',checks:['GameMapCamera','Game']},
  MainTabs:{label:'Onglets principaux',checks:['Game','GameMapCamera','SelectionMisc']},
});
export interface KeyBindingDef {id:string;category:KeyBindingCategory;label:string;a:string;b?:string;/** Core `ignoreConflictsWith`. */ignores?:readonly string[];}
const rotate=['Designator_PreviousDrawStyle','Designator_NextDrawStyle'],style=['Designator_RotateLeft','Designator_RotateRight'];
const DEFS=[
  {id:'MapDolly_Up',category:'GameMapCamera',label:'Vue vers le haut',a:'KeyW',b:'ArrowUp'},
  {id:'MapDolly_Down',category:'GameMapCamera',label:'Vue vers le bas',a:'KeyS',b:'ArrowDown'},
  {id:'MapDolly_Left',category:'GameMapCamera',label:'Vue vers la gauche',a:'KeyA',b:'ArrowLeft'},
  {id:'MapDolly_Right',category:'GameMapCamera',label:'Vue vers la droite',a:'KeyD',b:'ArrowRight'},
  {id:'MapZoom_In',category:'GameMapCamera',label:'Rapprocher',a:'PageDown'},
  {id:'MapZoom_Out',category:'GameMapCamera',label:'Éloigner',a:'PageUp'},
  {id:'TakeScreenshot',category:'Game',label:'Capture d’écran',a:'F10'},
  {id:'ToggleScreenshotMode',category:'Game',label:'Masquer ou montrer l’interface',a:'F11'},
  {id:'SelectNextInCell',category:'Game',label:'Objet suivant de la case',a:'NumpadMultiply'},
  {id:'TogglePause',category:'Game',label:'Pause ou reprise',a:'Space'},
  {id:'TimeSpeed_Normal',category:'Game',label:'Vitesse normale',a:'Digit1'},
  {id:'TimeSpeed_Fast',category:'Game',label:'Vitesse rapide',a:'Digit2'},
  {id:'TimeSpeed_Superfast',category:'Game',label:'Vitesse très rapide',a:'Digit3'},
  {id:'TimeSpeed_Slower',category:'Game',label:'Ralentir d’un cran',a:'End'},
  {id:'TimeSpeed_Faster',category:'Game',label:'Accélérer d’un cran',a:'Home'},
  {id:'PreviousColonist',category:'Game',label:'Colon précédent',a:'Comma'},
  {id:'NextColonist',category:'Game',label:'Colon suivant',a:'Period'},
  {id:'ToggleRoomStatsDisplay',category:'Game',label:'Statistiques des pièces',a:'KeyG'},
  {id:'ToggleBeautyDisplay',category:'Game',label:'Affichage de la beauté',a:'KeyT'},
  {id:'OpenMapSearch',category:'Game',label:'Recherche sur la carte',a:'KeyZ'},
  {id:'ShowCellInspector',category:'Game',label:'Détail de la case survolée',a:'AltLeft',b:'AltRight'},
  {id:'Misc1',category:'SelectionMisc',label:'Commande 1',a:'KeyB'},
  {id:'Misc2',category:'SelectionMisc',label:'Commande 2',a:'KeyH'},
  {id:'Misc3',category:'SelectionMisc',label:'Commande 3',a:'KeyY'},
  {id:'Misc4',category:'SelectionMisc',label:'Commande 4',a:'KeyN'},
  {id:'Misc5',category:'SelectionMisc',label:'Commande 5',a:'KeyJ'},
  {id:'Misc6',category:'SelectionMisc',label:'Commande 6',a:'KeyU'},
  {id:'Misc7',category:'SelectionMisc',label:'Commande 7',a:'KeyM'},
  {id:'Misc8',category:'SelectionMisc',label:'Commande 8',a:'KeyK'},
  {id:'Misc9',category:'SelectionMisc',label:'Commande 9',a:'KeyI'},
  {id:'Misc10',category:'SelectionMisc',label:'Commande 10',a:'KeyL'},
  {id:'Misc11',category:'SelectionMisc',label:'Commande 11',a:'KeyO'},
  {id:'Misc12',category:'SelectionMisc',label:'Commande 12',a:'KeyP'},
  {id:'Command_TogglePower',category:'SelectionSpecial',label:'Allumer ou éteindre',a:'KeyV'},
  {id:'Command_ItemForbid',category:'SelectionSpecial',label:'Interdire ou autoriser',a:'KeyF'},
  {id:'Command_ColonistDraft',category:'SelectionSpecial',label:'Mobiliser',a:'KeyR'},
  {id:'Designator_Cancel',category:'Architect',label:'Annuler',a:'KeyC'},
  {id:'Designator_Deconstruct',category:'Architect',label:'Déconstruire',a:'KeyX'},
  {id:'Designator_RotateLeft',category:'Architect',label:'Tourner à gauche',a:'KeyQ',ignores:rotate},
  {id:'Designator_RotateRight',category:'Architect',label:'Tourner à droite',a:'KeyE',ignores:rotate},
  {id:'Designator_PreviousDrawStyle',category:'Architect',label:'Forme de tracé précédente',a:'KeyQ',ignores:style},
  {id:'Designator_NextDrawStyle',category:'Architect',label:'Forme de tracé suivante',a:'KeyE',ignores:style},
  {id:'MainTab_Architect',category:'MainTabs',label:'Onglet Architecte',a:'Tab'},
  {id:'MainTab_Work',category:'MainTabs',label:'Onglet Travail',a:'F1'},
  {id:'MainTab_Schedule',category:'MainTabs',label:'Onglet Planning',a:'F2'},
  {id:'MainTab_Assign',category:'MainTabs',label:'Onglet Assignations',a:'F3'},
  {id:'MainTab_Animals',category:'MainTabs',label:'Onglet Animaux',a:'F4'},
  {id:'MainTab_Wildlife',category:'MainTabs',label:'Onglet Faune',a:'F5'},
  {id:'MainTab_Research',category:'MainTabs',label:'Onglet Recherche',a:'F6'},
  {id:'MainTab_Quests',category:'MainTabs',label:'Onglet Quêtes',a:'F7'},
  {id:'MainTab_World',category:'MainTabs',label:'Onglet Monde',a:'F8'},
  {id:'MainTab_History',category:'MainTabs',label:'Onglet Historique',a:'F9'},
] as const satisfies readonly KeyBindingDef[];
export type KeyBindingId=typeof DEFS[number]['id'];
export const KEY_BINDINGS:readonly (KeyBindingDef&{id:KeyBindingId})[]=DEFS;
const BY_ID:ReadonlyMap<string,KeyBindingDef&{id:KeyBindingId}>=new Map(KEY_BINDINGS.map(def=>[def.id,def]));
export type KeySlot='a'|'b';
/** Core `KeyPrefsData.keyPrefs`; an empty code is KeyCode.None. */
export type KeyPreferences=Readonly<Record<KeyBindingId,Readonly<{a:string;b:string}>>>;

export const defaultKeyCode=(id:KeyBindingId,slot:KeySlot):string=>BY_ID.get(id)![slot]??'';
export const defaultKeyPreferences=():KeyPreferences=>Object.fromEntries(KEY_BINDINGS.map(def=>[def.id,{a:def.a,b:def.b??''}])) as KeyPreferences;
const withKey=(data:KeyPreferences,id:KeyBindingId,slot:KeySlot,code:string):KeyPreferences=>({...data,[id]:{...data[id],[slot]:code}});

/** Core `ConflictingBindings`: the other commands of the same category or of a
 * checked one that already use this key. */
export function conflictingBindings(data:KeyPreferences,id:KeyBindingId,code:string):KeyBindingId[] {
  const def=BY_ID.get(id)!;if(!code)return [];
  return KEY_BINDINGS.filter(other=>other.id!==id&&!def.ignores?.includes(other.id)&&
    (other.category===def.category||KEY_BINDING_CATEGORIES[def.category].checks.includes(other.category))&&
    (data[other.id].a===code||data[other.id].b===code)).map(other=>other.id);
}
/** Core `Dialog_DefineBinding`: the key goes to this slot and leaves every
 * conflicting command, whose names are returned for the message. */
export function assignKey(data:KeyPreferences,id:KeyBindingId,slot:KeySlot,code:string):{data:KeyPreferences;erased:KeyBindingId[]} {
  const erased=conflictingBindings(data,id,code);let next=data;
  for(const other of erased)for(const side of ['a','b'] as const)if(next[other][side]===code)next=withKey(next,other,side,'');
  return {data:withKey(next,id,slot,code),erased};
}
/** Core right-click menu of a key: its default, or no key. Neither checks conflicts. */
export const resetKey=(data:KeyPreferences,id:KeyBindingId,slot:KeySlot):KeyPreferences=>withKey(data,id,slot,defaultKeyCode(id,slot));
export const clearKey=(data:KeyPreferences,id:KeyBindingId,slot:KeySlot):KeyPreferences=>withKey(data,id,slot,'');
/** Core `ErrorCheck`, run on OK: a key that is not its command's default and
 * still conflicts goes back to that default. */
export function checkedKeyPreferences(data:KeyPreferences):KeyPreferences {
  let next=data;
  for(const {id} of KEY_BINDINGS)for(const slot of ['a','b'] as const){
    const code=next[id][slot];
    if(code&&code!==defaultKeyCode(id,slot)&&conflictingBindings(next,id,code).length)next=withKey(next,id,slot,defaultKeyCode(id,slot));
  }
  return next;
}

export const KEY_PREFERENCES_STORAGE='elsewhere.key-bindings-v1';
const CODE=/^[A-Za-z][A-Za-z0-9]{0,31}$/;
/** Saved choices over the defaults (Core `AddMissingDefaultBindings`); unknown
 * commands and malformed keys are ignored. */
export function parseKeyPreferences(text:string|null|undefined):KeyPreferences {
  let data=defaultKeyPreferences();if(!text)return data;
  let raw:unknown;try{raw=JSON.parse(text);}catch{return data;}
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return data;
  for(const {id} of KEY_BINDINGS){
    const row=Object.hasOwn(raw,id)?(raw as Record<string,unknown>)[id]:undefined;if(!row||typeof row!=='object')continue;
    for(const slot of ['a','b'] as const){const code=(row as Record<string,unknown>)[slot];if(code===''||typeof code==='string'&&CODE.test(code))data=withKey(data,id,slot,code);}
  }
  return checkedKeyPreferences(data);
}
/** Only what differs from the defaults: a default changed later still applies. */
export function serializeKeyPreferences(data:KeyPreferences):string {
  const out:Record<string,Partial<Record<KeySlot,string>>>={};
  for(const {id} of KEY_BINDINGS)for(const slot of ['a','b'] as const)if(data[id][slot]!==defaultKeyCode(id,slot))(out[id]??={})[slot]=data[id][slot];
  return JSON.stringify(out);
}

let current:KeyPreferences=defaultKeyPreferences(),byCode=new Map<string,Set<KeyBindingId>>(),revision=0;
function index():void {
  byCode=new Map();
  for(const {id} of KEY_BINDINGS)for(const code of [current[id].a,current[id].b])if(code){let ids=byCode.get(code);if(!ids)byCode.set(code,ids=new Set());ids.add(id);}
}
index();
export const keyPreferences=():KeyPreferences=>current;
/** Raised at each change, for the caches that print a key. */
export const keyPreferencesRevision=():number=>revision;
export function setKeyPreferences(data:KeyPreferences):void {current=data;revision++;index();}
/** Core `KeyBindingDef.KeyDownEvent`: this event is one of the command's keys. */
export const keyBound=(id:KeyBindingId,event:{code?:string}):boolean=>!!event.code&&!!byCode.get(event.code)?.has(id);
/** The first of these commands bound to the event's key. */
export const boundAmong=<T extends KeyBindingId>(ids:readonly T[],event:{code?:string}):T|undefined=>{
  const held=event.code?byCode.get(event.code):undefined;return held?ids.find(id=>held.has(id)):undefined;
};
/** Core `KeyBindingDef.MainKey` and `MainKeyLabel`. */
export const mainKeyCode=(id:KeyBindingId):string=>current[id].a||current[id].b;
export const mainKeyLabel=(id:KeyBindingId):string=>{const code=mainKeyCode(id);return code?physicalKeyLabel(code):'';};
/** Sentences name a command's key as `{touche:Misc1}`. */
export const withKeyNames=(text:string):string=>text.replace(/\{touche:([A-Za-z0-9_]+)\}/g,(whole,id:string)=>BY_ID.has(id)?mainKeyLabel(id as KeyBindingId)||'sans touche':whole);

/** Core `MapDolly_Up/Down/Left/Right`: the direction of a camera key. */
const DOLLY={MapDolly_Up:'up',MapDolly_Down:'down',MapDolly_Left:'left',MapDolly_Right:'right'} as const,DOLLY_IDS=Object.keys(DOLLY) as (keyof typeof DOLLY)[];
export const cameraDollyDirection=(code:string|undefined):'up'|'down'|'left'|'right'|undefined=>{const id=code===undefined?undefined:boundAmong(DOLLY_IDS,{code});return id&&DOLLY[id];};
/** The command bound to a letter by default: the palettes' tables are written in these letters. */
const LETTER_BINDINGS:ReadonlyMap<string,KeyBindingId>=new Map(KEY_BINDINGS.filter(def=>/^(?:Misc|Command_|Designator_(?:Cancel|Deconstruct)$)/.test(def.id)).map(def=>[def.a.slice(3).toLowerCase(),def.id]));
export const letterBinding=(letter:string):KeyBindingId|undefined=>LETTER_BINDINGS.get(letter.toLowerCase());
/** Tool hints name the two rotation keys by the pair « Q / E ». */
export const withRotationKeys=(text:string):string=>text.replace('Q / E pour tourner',`${mainKeyLabel('Designator_RotateLeft')||'—'} / ${mainKeyLabel('Designator_RotateRight')||'—'} pour tourner`);
