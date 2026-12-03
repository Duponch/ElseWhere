import type {World,Pawn} from './types.ts';
import {isWildHuman470,type WildHuman470,WILD_MAN_COOLDOWN_CORE_470} from './wild-man-state-470.ts';
import {wildHumanTamingFood470} from './wild-man-taming-470.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {adjacent} from './pathfinding.ts';
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const keys=(v:Record<string,unknown>,allowed:readonly string[])=>Reflect.ownKeys(v).every(k=>typeof k==='string'&&allowed.includes(k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value')&&Object.getOwnPropertyDescriptor(v,k)!.enumerable);
/** Shared raw pawn boundary, including corpses and detached human owners. */
export function validWildHumanFields470(raw:Record<string,unknown>,version:number,tick:number):boolean {
 for(const field of ['wildMan470','wildManTame470']){
  const d=Object.getOwnPropertyDescriptor(raw,field);if(!d){if(field in raw)return false;continue;}
  if(version<470||!Object.hasOwn(d,'value')||!d.enumerable||!object(d.value))return false;
  const v=d.value;
  if(field==='wildMan470'){
   if(!keys(v,['revision','designated','lastAttemptCore'])||v.revision!==1||v.designated!==undefined&&v.designated!==true
    ||v.lastAttemptCore!==undefined&&!int(v.lastAttemptCore,0,tick*10)||raw.faction!=='outlanders'||raw.prisoner!==undefined)return false;
   const a=raw.worldAffiliation259;
   if(a!==undefined&&(!object(a)||a.factionId!==null))return false;
  }else{
   if(!keys(v,['targetId','sourcePileId','carryPileId','quantity','feedUnits','phase','step','progress'])
    ||!int(v.targetId,1)||!int(v.sourcePileId,1)||v.carryPileId!==null&&!int(v.carryPileId,1)||!int(v.feedUnits,1,100)
    ||!int(v.quantity,0,200)||!int(v.step,0,5)||!int(v.progress,0,1000)||!['pickup','approach','interact'].includes(String(v.phase))
    ||raw.faction!==undefined&&raw.faction!=='colony'||raw.prisoner!==undefined||raw.wildMan470!==undefined)return false;
   const feeds=v.step<=2?2:v.step<=4?1:0;
   if(v.quantity!==feeds*v.feedUnits||v.phase==='pickup'&&(v.carryPileId!==null||v.step!==0||v.progress!==0)
    ||v.phase!=='pickup'&&(v.quantity===0?v.carryPileId!==null:v.carryPileId===null))return false;
  }
 }
 return true;
}
export function validateWildHumans470(w:World,version:number=w.schemaVersion):string[] {
 const errors:string[]=[],claimed=new Set<number>();
 for(const p of w.pawns as WildHuman470[]){
  if(!validWildHumanFields470(p as unknown as Record<string,unknown>,version,w.tick)){errors.push('Invalid wild human state.');continue;}
  if(p.wildMan470&&(w.worldFactions?p.worldAffiliation259?.factionId!==null:p.worldAffiliation259!==undefined))errors.push('Invalid wild human no-faction authority.');
  const t=p.wildManTame470;if(!t)continue;
  const a=w.pawns.find(a=>a.id===t.targetId);
  if(!isWildHuman470(a)||!a.wildMan470?.designated||claimed.has(a.id)||a.state==='dead'||a.prisoner){errors.push('Invalid wild human taming target.');continue;}
  claimed.add(a.id);
  const s=w.piles.find(s=>s.id===(t.phase==='pickup'?t.sourcePileId:t.carryPileId));
  if(t.quantity>0&&(!s||!wildHumanTamingFood470(s.item)||s.quantity<t.quantity||t.feedUnits!==Math.ceil(.15/(ITEM_DEFINITIONS[s.item].nutrition/100))
   ||(t.phase==='pickup'?!(s.owner.type==='ground'||s.owner.type==='inventory'&&s.owner.pawnId===p.id):s.quantity!==t.quantity||s.owner.type!=='inventory'||s.owner.pawnId!==p.id)))errors.push('Invalid wild human taming food owner.');
  if(t.phase==='interact'&&(!adjacent(p,a)||p.moveCooldown>0||(a.motion?.end??0)>w.tick))errors.push('Wild human taming without contact.');
  const duration=t.step===5?35:t.step===2||t.step===4?s?Math.ceil(27*t.feedUnits*(ITEM_DEFINITIONS[s.item].nutrition/100)/.15):0:27;
  if(t.progress>=duration||t.phase!=='interact'&&t.progress!==0)errors.push('Invalid wild human taming progress.');
  if(t.phase==='interact'&&t.step===5&&t.progress>0&&a.wildMan470?.lastAttemptCore===undefined)errors.push('Missing wild human attempt clock.');
  if(t.phase==='pickup'&&a.wildMan470?.lastAttemptCore!==undefined&&w.tick*10-a.wildMan470.lastAttemptCore<WILD_MAN_COOLDOWN_CORE_470)errors.push('Wild human attempt too recent.');
 }
 return errors;
}
