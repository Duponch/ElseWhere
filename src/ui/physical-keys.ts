/** Physical keys, as Core's `KeyCode` bindings: a binding names a key by its
 * place on the keyboard, not by the character it prints. `event.code` gives
 * that place (KeyW is the key left of E on QWERTY, Z on AZERTY), so WASD on
 * QWERTY and ZQSD on AZERTY are the same four keys. Pure tables and readers:
 * no state, no World. */

/** Core KeyBindings.xml `Misc1` … `Misc12` (defaultKeyCodeA). The command
 * gizmos name these bindings, never a letter, so the key follows the player's
 * choice (src/ui/key-bindings.ts). */
export const CORE_MISC_KEYS={Misc1:'KeyB',Misc2:'KeyH',Misc3:'KeyY',Misc4:'KeyN',Misc5:'KeyJ',Misc6:'KeyU',Misc7:'KeyM',Misc8:'KeyK',Misc9:'KeyI',Misc10:'KeyL',Misc11:'KeyO',Misc12:'KeyP'} as const;
/** Core command bindings that are not `Misc` keys. */
export const CORE_COMMAND_KEYS={Command_TogglePower:'KeyV',Command_ItemForbid:'KeyF',Command_ColonistDraft:'KeyR',Designator_Cancel:'KeyC',Designator_Deconstruct:'KeyX'} as const;
export type CoreCommandBinding=keyof typeof CORE_MISC_KEYS|keyof typeof CORE_COMMAND_KEYS;

/** Lower-case QWERTY letter of a physical letter key (`KeyB` → `b`), else
 * undefined. Every letter shortcut table of Elsewhere is written in these. */
export function physicalLetter(event:{code?:string}):string|undefined {
  const code=event.code;return typeof code==='string'&&/^Key[A-Z]$/.test(code)?code.slice(3).toLowerCase():undefined;
}
/** Core `TimeSpeed_Normal/Fast/Superfast` are `Alpha1/2/3`: the digit row by
 * position, so AZERTY players do not need Shift to reach the digits. */
export function physicalDigit(event:{code?:string}):number|undefined {
  const match=/^Digit([0-9])$/.exec(event.code??'');return match?Number(match[1]):undefined;
}

/** Names of the keys that print no letter, on a French keyboard. */
const KEY_NAMES:Readonly<Record<string,string>>=Object.freeze({
  Space:'Espace',Tab:'Tab',Enter:'Entrée',Escape:'Échap',Backspace:'Retour arrière',Delete:'Suppr',Insert:'Inser',Home:'Début',End:'Fin',PageUp:'Page préc.',PageDown:'Page suiv.',
  ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',AltLeft:'Alt gauche',AltRight:'Alt droite',ShiftLeft:'Maj gauche',ShiftRight:'Maj droite',ControlLeft:'Ctrl gauche',ControlRight:'Ctrl droite',
  MetaLeft:'Système gauche',MetaRight:'Système droite',CapsLock:'Verr. maj',NumLock:'Verr. num',ScrollLock:'Arrêt défil',PrintScreen:'Impr. écran',Pause:'Pause',ContextMenu:'Menu',
  Comma:',',Period:'.',Semicolon:';',Quote:'\'',Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',Slash:'/',IntlBackslash:'<',
  NumpadMultiply:'Pavé *',NumpadAdd:'Pavé +',NumpadSubtract:'Pavé -',NumpadDivide:'Pavé /',NumpadDecimal:'Pavé .',NumpadEnter:'Pavé Entrée',
});

/** Characters printed on the player's keys, read once from the browser when it
 * offers them (Chrome's keyboard layout map). Without it, the QWERTY letter. */
let layoutLabels:ReadonlyMap<string,string>|undefined;
export function setKeyboardLayoutLabels(labels:ReadonlyMap<string,string>|undefined):void {layoutLabels=labels;}
export function physicalKeyLabel(code:string):string {
  // The digit row is named by its digits, printed on every layout.
  if(/^Digit[0-9]$/.test(code))return code.slice(5);
  if(/^Numpad[0-9]$/.test(code))return `Pavé ${code.slice(6)}`;
  const printed=layoutLabels?.get(code);
  if(printed&&printed.trim())return printed.toUpperCase();
  if(/^Key[A-Z]$/.test(code))return code.slice(3);
  return Object.hasOwn(KEY_NAMES,code)?KEY_NAMES[code]!:code;
}
/** Asks the browser once for the printed characters; no effect where the API
 * does not exist. Labels only: the bindings always read `event.code`. */
export async function loadKeyboardLayoutLabels(keyboard:unknown=(globalThis.navigator as {keyboard?:unknown}|undefined)?.keyboard):Promise<boolean> {
  const getter=(keyboard as {getLayoutMap?:()=>Promise<Iterable<[string,string]>>}|undefined)?.getLayoutMap;
  if(typeof getter!=='function')return false;
  try{setKeyboardLayoutLabels(new Map(await getter.call(keyboard)));return true;}catch{return false;}
}
