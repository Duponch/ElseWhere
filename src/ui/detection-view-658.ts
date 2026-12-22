import {detectionVisible658,type CampPressure260} from '../sim/camp-pressure-state-260';

/** Schema 658: what the player sees of a TimedDetectionRaids countdown. The
 * date stays hidden until the enemies found the place
 * (TimedDetectionRaids.CompInspectStringExtra, Alert_TimedRaidsArriving). */
const span=(core:number)=>{const hours=Math.max(0,core)/2500;return hours<24?`${hours.toLocaleString('fr-FR',{maximumFractionDigits:1})} h`:`${(hours/24).toLocaleString('fr-FR',{maximumFractionDigits:1})} j`;};
export const detectionLine658=(p:CampPressure260|undefined,tick:number):string|undefined=>p&&detectionVisible658(p)?`Repérée par l’ennemi : renforts dans ${span(p.raidAtCore-tick*10)}.`:undefined;
/** Alert_TimedRaidsArriving: from the letter to the first raid. */
export const detectionAlert658=(p:CampPressure260|undefined,tick:number):string|undefined=>p?.alert&&p.raidsSent===0?`Raids attendus dans ${span(p.raidAtCore-tick*10)}`:undefined;
