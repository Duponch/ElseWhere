import {ANESTHETIC_UNIT,ANESTHETIC_INTERVAL,ANESTHETIC_DELAY_MIN_CORE,ANESTHETIC_DELAY_MAX_CORE,anestheticStage,type AnestheticState} from '../../sim/anesthetic.ts';

/** Recover the physiological stage and source expiry at the local hash phase. */
export function readRwsAnesthetic(tick:number,bornAt:number,actorId:number,observedCore:number,nowCore:number,remaining:number|undefined,severity:number):{state:AnestheticState;exact:boolean}|undefined {
 const expiresAtCore=remaining===undefined?undefined:Math.round(observedCore+remaining),phase=actorId%ANESTHETIC_INTERVAL;
 const steps=Math.floor((tick-phase)/ANESTHETIC_INTERVAL)-Math.floor((bornAt-phase)/ANESTHETIC_INTERVAL),loss=steps*8_000_000;
 const actual=ANESTHETIC_UNIT-Math.floor(loss/3),source=Math.round(severity*ANESTHETIC_UNIT);
 if(expiresAtCore===undefined||expiresAtCore<=nowCore||expiresAtCore-bornAt*10<ANESTHETIC_DELAY_MIN_CORE||expiresAtCore-bornAt*10>ANESTHETIC_DELAY_MAX_CORE
   ||actual<=0||Math.abs(source-actual)>2_675_000||anestheticStage(source)!==anestheticStage(actual))return;
 return {state:{bornAt,expiresAtCore,severity:actual,remainder:loss%3},exact:source===actual};
}
