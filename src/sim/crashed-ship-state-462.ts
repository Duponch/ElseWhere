import type {Cell,Structure,World} from './types.ts';
import type {Mechanoid} from './mechanoid-state.ts';
import type {PsychicLevel350} from './psychic-state-350.ts';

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
/** GameCondition_PsychicEmanation (PsychicDroner) of each standing psychic
 * part, for the map conditions list: Core starts it on the part's first tick
 * and keeps it while the part stands. Presentation reads it from the confirmed
 * snapshot; the scan runs only once a ship part has ever fallen. */
export interface CrashedShipDroneCondition462 {partId:number;cell:Cell;gender:'male'|'female';level:PsychicLevel350;landedAtCore:number}
const DRONE_LEVELS_462:Readonly<Record<number,PsychicLevel350>>={2:'low',3:'moderate',4:'high',5:'extreme'};
export function crashedShipDroneConditions462(world:Pick<World,'structures'|'shipCrashHistory462'>):CrashedShipDroneCondition462[] {
 if(world.shipCrashHistory462===undefined)return [];
 const conditions:CrashedShipDroneCondition462[]=[];
 for(const s of world.structures){
  const state=s.kind==='psychic-droner-ship-part'?s.crashedShip462:undefined;
  if(state?.kind==='psychic')conditions.push({partId:s.id,cell:{x:s.x,z:s.z},gender:state.gender,level:DRONE_LEVELS_462[state.level]!,landedAtCore:state.landedAtCore});
 }
 return conditions;
}
/** Core's IncidentDef (IncidentWorker_CrashedShipPart, tale ShipPartCrash),
 * mechClusterBuilding and, for the psychic part, the GameConditionDef its
 * CompCauseGameCondition_PsychicEmanation keeps on the map while it stands. */
export const CRASHED_SHIP_CORE_DEFS_462:Readonly<Record<CrashedShipKind462,{readonly incident:string;readonly building:string;readonly condition?:string}>>=Object.freeze({
 'defoliator-ship-part':Object.freeze({incident:'DefoliatorShipPartCrash',building:'DefoliatorShipPart'}),
 'psychic-droner-ship-part':Object.freeze({incident:'PsychicEmanatorShipPartCrash',building:'PsychicDronerShipPart',condition:'PsychicDroner'}),
});
