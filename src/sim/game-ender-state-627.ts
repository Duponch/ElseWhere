/** Schema 627: Core's GameEnder (game-ender-627.ts). Kept import-free for the
 * validators and the rules page. */
export const GAME_ENDER_SCHEMA_627=627;
export const isGameEnderSchema627=(version:unknown):boolean=>typeof version==='number'&&Number.isSafeInteger(version)&&version>=GAME_ENDER_SCHEMA_627;
/** GameEnder.CheckOrUpdateGameOver: TicksGame < 300, in Elsewhere ticks. */
export const GAME_ENDER_MIN_TICK=30;
/** The notification cadence (an Elsewhere tick is ten Core ticks). */
export const GAME_ENDER_CHECK_TICKS=10;
/** GameEndCountdownDuration 400. */
export const GAME_ENDER_COUNTDOWN_TICKS=40;
/** NewWanderersDelay 20000, counted past the game over letter. */
export const NEW_WANDERERS_DELAY_TICKS=2000;
/** NewWanderersRespiteDays 5 (IncidentWorker.CanFireNow: 300 000 Core ticks). */
export const NEW_WANDERERS_RESPITE_TICKS=30000;
/** The Crashlanded starting party size, Dialog_ChooseNewWanderers' default. */
export const NEW_WANDERERS_COUNT=3;
export const GAME_ENDER_COUNT_LIMIT=100000;

export interface GameEnder627 {
  revision:1;
  /** Wanderer groups ever created (their private seed). */
  created:number;
  /** GameEnder.gameEnding, since this tick (absent while the game goes on). */
  endingSince?:number;
  /** The letter of the ending: the game over letter, then the choice. */
  letterId?:number;
  /** The letter now offers new wanderers. */
  choice?:true;
  /** GameEnder.newWanderersCreatedTick, in Elsewhere ticks. */
  newWanderersTick?:number;
}
export type GameEnderCommand627={type:'game-ended-wanderers';letterId:number};


/** IncidentWorker.CanFireNow of the ThreatBig and ThreatSmall categories. */
export function threatsBlocked627(world:{readonly tick:number;readonly gameEnder627?:GameEnder627},big:boolean):boolean {
  const state=world.gameEnder627;if(!state)return false;
  if(state.endingSince!==undefined)return true;
  return big&&state.newWanderersTick!==undefined&&world.tick<state.newWanderersTick+NEW_WANDERERS_RESPITE_TICKS;
}

const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
export function validGameEnder627(input:unknown,version:number,w:{readonly tick:number}):boolean {
  if(!input||typeof input!=='object'||!Object.hasOwn(input,'gameEnder627'))return true;
  const s=(input as {gameEnder627?:unknown}).gameEnder627;
  if(!isGameEnderSchema627(version)||!plain(s))return false;
  const keys=Object.keys(s);
  if(keys.some(k=>!['revision','created','endingSince','letterId','choice','newWanderersTick'].includes(k)))return false;
  const int=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
  if(s.revision!==1||!int(s.created,0,GAME_ENDER_COUNT_LIMIT))return false;
  if(Object.hasOwn(s,'endingSince')&&!int(s.endingSince,0,w.tick))return false;
  if(Object.hasOwn(s,'letterId')&&(!int(s.letterId,1,Number.MAX_SAFE_INTEGER)||s.endingSince===undefined))return false;
  if(Object.hasOwn(s,'choice')&&(s.choice!==true||s.letterId===undefined))return false;
  if(Object.hasOwn(s,'newWanderersTick')&&!int(s.newWanderersTick,0,w.tick))return false;
  return true;
}
