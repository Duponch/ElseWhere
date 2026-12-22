import {isSchema263OrLater} from '../sim/schema-compatibility-257.ts';
import type {WorldMapRecord} from './world-map-state.ts';
import type {VerseRand} from './verse-rand.ts';
export interface CampPressure260 {revision:1;raidAtCore:number;notifyAtCore:number|null;alert:boolean;raidsSent:number}
export const CAMP_WARNING_CORE_260=60000,CAMP_FIRST_RAID_CORE_260=240000;
export function newCampPressure260(core:number):CampPressure260|undefined {
 if(!Number.isSafeInteger(core)||core<0||!Number.isSafeInteger(core+CAMP_FIRST_RAID_CORE_260))return;
 return {revision:1,raidAtCore:core+CAMP_FIRST_RAID_CORE_260,notifyAtCore:core+CAMP_WARNING_CORE_260,alert:false,raidsSent:0};
}
/** Schema 658: TimedDetectionRaids: the warning, in days, and the hours between two raids. */
export const DETECTION_NOTICE_DAYS_658=[.8,1.2] as const,DETECTION_NEXT_HOURS_658=[18,24] as const;
/** Schema 658: TimedDetectionRaids.StartDetectionCountdown without a given
 * warning date: 0.8 to 1.2 day, half the countdown at most. */
export function detectionCountdown658(core:number,ticks:number,random:VerseRand):CampPressure260|undefined {
 const notify=Math.min(Math.trunc(Math.fround(60000*random.rangeFloat(...DETECTION_NOTICE_DAYS_658))),Math.trunc(ticks/2));
 if(!Number.isSafeInteger(core)||core<0||!Number.isSafeInteger(core+ticks))return;
 return {revision:1,raidAtCore:core+ticks,notifyAtCore:core+notify,alert:false,raidsSent:0};
}
/** TimedDetectionRaids.RaidThreatPointsMultiplier. */
export const DETECTION_RAID_FACTOR_658=1.5;
/** The countdown is on screen once the enemies found the caravan. */
export const detectionVisible658=(p:CampPressure260):boolean=>p.notifyAtCore===null;
/** Schema 658: the attacked settlements and the quest sites have the countdown too. */
export const detectionKind658=(kind:unknown,version:number):boolean=>version>=658&&(kind==='foreign-settlement'||kind==='quest-site');
/** Absence is historical/unarmed, never a reason to start a timer at load. */
export function validCampPressure260(value:unknown,version:number,kind:WorldMapRecord['kind'],createdAt:number):value is CampPressure260|undefined {
 if(value===undefined)return true;
 if(version<260||!(kind==='camp'||(version===261||(Number(version)===262||isSchema263OrLater(Number(version))))&&kind==='battlefield'||detectionKind658(kind,version))||!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype)return false;
 const d=Object.getOwnPropertyDescriptors(value),keys=['revision','raidAtCore','notifyAtCore','alert','raidsSent'];
 if(Reflect.ownKeys(value).length!==keys.length||!keys.every(k=>Object.hasOwn(d,k)&&Object.hasOwn(d[k]!,'value')&&d[k]!.enumerable))return false;
 const p=value as CampPressure260;
 return p.revision===1&&Number.isSafeInteger(p.raidAtCore)&&p.raidAtCore>=createdAt*10&&Number.isSafeInteger(p.raidsSent)&&p.raidsSent>=0&&
  // Schema 658: SetNotifiedSilently, the countdown on screen without its alert.
  (p.notifyAtCore===null?p.alert===true||version>=658&&p.alert===false:p.alert===false&&Number.isSafeInteger(p.notifyAtCore)&&p.notifyAtCore>=createdAt*10&&p.notifyAtCore<=p.raidAtCore);
}
