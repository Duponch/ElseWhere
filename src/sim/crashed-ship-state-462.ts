import type {Cell,Structure} from './types.ts';
import type {Mechanoid} from './mechanoid-state.ts';

export const CRASHED_SHIP_SCHEMA_462=462;
export const CRASHED_SHIP_KINDS_462=['defoliator-ship-part','psychic-droner-ship-part'] as const;
export type CrashedShipKind462=typeof CRASHED_SHIP_KINDS_462[number];
export const isCrashedShipKind462=(value:unknown):value is CrashedShipKind462=>value==='defoliator-ship-part'||value==='psychic-droner-ship-part';
export const CRASHED_SHIP_CONTENT_462=Object.freeze({width:6,depth:3,maxHitPoints:1200,beauty:-200,flammability:0,defendRadius:28,minimumIncidentPoints:400,minimumMechPoints:300,mechPointsFactor:.9,minimumRefireCore:900000,impactMinCore:60,impactMaxCore:120,impactRadius:5});
export const crashedShipCells462=(part:Cell):Cell[]=>Array.from({length:18},(_,i)=>({x:part.x-2+i%6,z:part.z-1+Math.floor(i/6)}));

/** Timers are absolute Core deadlines. Unchanged age is read from its original
 * anchor, so dormant parts do not publish a freshly mutated counter each tick. */
export type CrashedShipPart462=
 |{revision:1;landedAtCore:number;kind:'defoliator';ageCore:number;ageAtCore:number;nextHarmCore:number}
 |{revision:1;landedAtCore:number;kind:'psychic';gender:'male'|'female';level:2|3|4|5;nextIncreaseCore:number;nextPulseCore:number};
export interface CrashedShipMechDuty462 {
 revision:1;group:number;partId:number;bornAtCore:number;awakeAtCore:number|null;
 point:Cell;goal:Cell|null;phase:'defend'|'assault';
}
export type ActualCrashedShip462=Structure&{kind:CrashedShipKind462;crashedShip462:CrashedShipPart462;factionId:number};
/** Incoming payloads keep the original part and defenders outside the map until
 * their own impact. Their IDs are already reserved in the global namespace. */
export interface CrashedShipIncoming462 {
 revision:1;id:number;bornAtCore:number;impactCore:number;partId:number;kind:CrashedShipKind462;cell:Cell;part?:ActualCrashedShip462;
 defenders:Mechanoid[];
 pods:{mechId:number;cell:Cell;landAtCore:number;openAtCore:number;roofHit:boolean;openedAtCore?:number}[];
 partImpactedAtCore?:number;
 sourcePodOwnersElsewhere?:true;
 partRoofHit?:true;
}

export const defoliatorAge462=(state:Extract<CrashedShipPart462,{kind:'defoliator'}>,core:number):number=>state.ageCore+Math.max(0,core-state.ageAtCore);
export function defoliatorRadius462(ageCore:number):number {
 const age=Math.fround(ageCore/60000),curve=[[0,5],[1.5,18],[6,40],[20,100]] as const;
 for(let i=1;i<curve.length;i++)if(age<=curve[i]![0]){
  const [x,y]=curve[i]!,[beforeX,beforeY]=curve[i-1]!;
  return Math.fround(beforeY+Math.fround(Math.fround((age-beforeX)/(x-beforeX))*Math.fround(y-beforeY)));
 }
 return 100;
}
export const crashedShipLabel462=(kind:CrashedShipKind462):string=>kind==='defoliator-ship-part'?'Fragment défoliateur':'Fragment à émission psychique';
