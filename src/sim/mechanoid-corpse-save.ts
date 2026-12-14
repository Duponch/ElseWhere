import {caravanObjectOwnerType587} from './caravan-objects-schema-587.ts';
import {mechKindSchema612} from './mech-defenders-612.ts';
import { validMechaMedicalRecord } from './mechanoid-save.ts';
import { isMechanoidKind } from './mechanoid-definition.ts';
import { MECH_CORPSE_ITEMS } from './items.ts';
import type { World } from './types.ts';
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function validMechCorpseShape(value:unknown,version:number,tick:number):boolean {
  if(!object(value))return false;
  const mechanical=value.kind==='mech-corpse'||MECH_CORPSE_ITEMS.some(item=>value.item===item);
  if(!mechanical)return value.mechCorpse===undefined;
  const c=value.mechCorpse,o=value.owner;
  return version>=194&&value.kind==='mech-corpse'&&value.quantity===1
    &&object(c)&&Object.keys(c).every(k=>['mechKind','health','heading'].includes(k))&&isMechanoidKind(c.mechKind)
    &&version>=mechKindSchema612(c.mechKind)&&value.item===`${c.mechKind}-corpse`&&(version>=197||c.mechKind==='scyther')
    &&validMechaMedicalRecord(c.health,tick,true,c.mechKind,version)
    &&(c.heading===undefined||typeof c.heading==='number'&&Number.isFinite(c.heading)&&Math.abs(c.heading)<=Math.PI*2)
    &&object(o)&&caravanObjectOwnerType587(o.type,version)
    &&['corpse','humanCorpse','rot','foodPoison','apparel','weapon','unfinished','artWork','gunWork','flakWork','componentWork','smithingWork','prostheticWork273'].every(k=>value[k]===undefined);
}
export function validMechSalvageLedger(w:World,version:number):boolean {
  const s=w.mechSalvage;
  return s===undefined||version>=194&&object(s)&&Object.keys(s).every(k=>['completed','steel',...version>=428?['heavyCompleted428','plasteel428']:[]].includes(k))&&Number.isSafeInteger(s.completed)&&s.completed>0
    &&Number.isSafeInteger(s.steel)&&s.steel>=0&&((s.heavyCompleted428===undefined&&s.plasteel428===undefined)?s.steel<=s.completed*23:version>=428&&Number.isSafeInteger(s.heavyCompleted428)&&Number(s.heavyCompleted428)>0&&Number(s.heavyCompleted428)<=s.completed&&Number.isSafeInteger(s.plasteel428)&&Number(s.plasteel428)>=0&&Number(s.plasteel428)<=Number(s.heavyCompleted428)*15&&s.steel<=(s.completed-Number(s.heavyCompleted428))*23+Number(s.heavyCompleted428)*45);
}
