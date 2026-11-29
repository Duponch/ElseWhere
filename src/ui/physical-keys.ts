/** Physical keys, as Core's `KeyCode` bindings: a binding names a key by its
 * place on the keyboard, not by the character it prints. `event.code` gives
 * that place (KeyW is the key left of E on QWERTY, Z on AZERTY), so WASD on
 * QWERTY and ZQSD on AZERTY are the same four keys. Pure tables and readers:
 * no state, no World. */

/** Core KeyBindings.xml `Misc1` … `Misc12` (defaultKeyCodeA). The command
 * gizmos name these bindings, never a letter, so the key follows the binding. */
export const CORE_MISC_KEYS={Misc1:'KeyB',Misc2:'KeyH',Misc3:'KeyY',Misc4:'KeyN',Misc5:'KeyJ',Misc6:'KeyU',Misc7:'KeyM',Misc8:'KeyK',Misc9:'KeyI',Misc10:'KeyL',Misc11:'KeyO',Misc12:'KeyP'} as const;
/** Core command bindings that are not `Misc` keys. */
export const CORE_COMMAND_KEYS={Command_TogglePower:'KeyV',Command_ItemForbid:'KeyF',Command_ColonistDraft:'KeyR',Designator_Cancel:'KeyC',Designator_Deconstruct:'KeyX'} as const;
export type CoreCommandBinding=keyof typeof CORE_MISC_KEYS|keyof typeof CORE_COMMAND_KEYS;
const BINDING_CODES:Readonly<Record<CoreCommandBinding,string>>=Object.freeze({...CORE_MISC_KEYS,...CORE_COMMAND_KEYS});
export const bindingCode=(binding:CoreCommandBinding):string=>BINDING_CODES[binding];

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

/** Core MapDolly_Up/Down/Left/Right: W, S, A, D (and the arrows), by position. */
export const CAMERA_DOLLY_CODES:Readonly<Record<string,'up'|'down'|'left'|'right'>>=Object.freeze({
  KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
});
export const cameraDollyDirection=(code:string|undefined)=>code!==undefined&&Object.hasOwn(CAMERA_DOLLY_CODES,code)?CAMERA_DOLLY_CODES[code]:undefined;

/** Characters printed on the player's keys, read once from the browser when it
 * offers them (Chrome's keyboard layout map). Without it, the QWERTY letter. */
let layoutLabels:ReadonlyMap<string,string>|undefined;
export function setKeyboardLayoutLabels(labels:ReadonlyMap<string,string>|undefined):void {layoutLabels=labels;}
export function physicalKeyLabel(code:string):string {
  const printed=layoutLabels?.get(code);
  if(printed&&printed.trim())return printed.toUpperCase();
  if(/^Key[A-Z]$/.test(code))return code.slice(3);
  if(/^Digit[0-9]$/.test(code))return code.slice(5);
  return code;
}
export const bindingLabel=(binding:CoreCommandBinding):string=>physicalKeyLabel(bindingCode(binding));
/** Asks the browser once for the printed characters; no effect where the API
 * does not exist. Labels only: the bindings always read `event.code`. */
export async function loadKeyboardLayoutLabels(keyboard:unknown=(globalThis.navigator as {keyboard?:unknown}|undefined)?.keyboard):Promise<boolean> {
  const getter=(keyboard as {getLayoutMap?:()=>Promise<Iterable<[string,string]>>}|undefined)?.getLayoutMap;
  if(typeof getter!=='function')return false;
  try{setKeyboardLayoutLabels(new Map(await getter.call(keyboard)));return true;}catch{return false;}
}
