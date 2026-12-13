import {SCHEMA_591} from './schema-591.ts';
import {HUMAN_YEAR_TICKS,biologicalYears,boundedHumanAge591,initialHumanAilments,type HumanAge} from './human-age.ts';
import {INITIAL_CALENDAR_YEAR_256} from './initial-calendar-256.ts';
import {createMedicalRecord} from './injury-state.ts';
import type {Pawn} from './types.ts';

/** Core 1.6 PawnKindDefs (inheritance resolved): minGenerationAge,
 * maxGenerationAge (0 and 999999 when absent) and
 * backstoryCryptosleepCommonality, for the human kinds Elsewhere gives
 * birth to. The starting kinds (Colonist, Tribesperson) keep their own birth. */
export const KIND_AGE_591:Readonly<Record<string,readonly [min:number,max:number,cryptosleep:number]>>=Object.freeze({
 AncientSoldier:[0,999999,1],SpaceRefugee:[0,999999,1],SpaceRefugee_Clothed:[0,999999,1],
 Drifter:[0,999999,.05],Thrasher:[0,999999,.05],Scavenger:[0,999999,.05],Pirate:[0,65,.05],PirateBoss:[0,45,.25],
 Grenadier_Destructive:[0,65,.08],Grenadier_EMP:[0,65,.08],Grenadier_Smoke:[0,65,.08],
 Mercenary_Gunner:[0,65,.08],Mercenary_Gunner_Acidifier:[0,65,.08],Mercenary_Heavy:[0,65,.08],
 Mercenary_Slasher:[0,65,.08],Mercenary_Slasher_Acidifier:[0,65,.08],Mercenary_Sniper:[0,65,.08],Mercenary_Sniper_Acidifier:[0,65,.08],
 Mercenary_Elite:[0,45,.25],Mercenary_Elite_Acidifier:[0,45,.25],
 Slave:[0,999999,.1],WildMan:[0,999999,.1],StrangerInBlack:[20,55,.05],
 Villager:[0,999999,.05],Town_Guard:[0,999999,.05],Town_Trader:[0,999999,.05],Town_Councilman:[30,999999,.05],
 Tribal_Archer:[0,60,0],Tribal_Berserker:[0,60,0],Tribal_HeavyArcher:[0,60,0],Tribal_Hunter:[0,60,0],
 Tribal_Penitent:[0,60,0],Tribal_Trader:[0,60,0],Tribal_Warrior:[0,60,0],
 Tribal_ChiefMelee:[30,999,0],Tribal_ChiefRanged:[30,999,0],
});
export const coreKindAge591=(kind:string|undefined)=>kind!==undefined&&Object.hasOwn(KIND_AGE_591,kind)?KIND_AGE_591[kind]:undefined;

const hash=(seed:number,id:number,salt:number):number=>{
 let value=(seed^Math.imul(id,0x9e3779b1)^salt)>>>0;
 value=Math.imul(value^(value>>>16),0x7feb352d);
 value=Math.imul(value^(value>>>15),0x846ca68b);
 return ((value^(value>>>16))>>>0)/0x100000000;
};

/** GenerateRandomAge for a person born with a Core kind, schema 591: the
 * biological age is drawn again while it leaves the kind's bounds, then the
 * chronological age adds cryptosleep years when the request is certain to have
 * slept (an ancient casket) or with the kind's backstoryCryptosleepCommonality:
 * 0–99 years (70 %), 100–999 (25 %), else 1000 up to the current year less
 * 2026 and the biological age. Private draws: no stream of the caller moves.
 * Adaptation kept: the biological sampler stays Elsewhere's adult one (18 to
 * 99 years); Core's human curve also admits 14 to 17 years. */
export function applyCoreKindAge591(w:{readonly schemaVersion:number;readonly tick?:number},pawn:Pawn,seed:number,kind:string|undefined,certainlyCryptosleep=false):void {
 if(w.schemaVersion<SCHEMA_591||!pawn.age)return;
 const drawn=coreKindHumanAge591(pawn.age,seed,pawn.id,kind,w.tick??0,certainlyCryptosleep);
 if(!drawn)return;
 if(drawn.bounded){
  const ailments=initialHumanAilments(seed,pawn.id,drawn.bounded);
  if(pawn.health){if(ailments.length)pawn.health.ageAilments=ailments;else delete pawn.health.ageAilments;}
  else if(ailments.length)pawn.health={...createMedicalRecord(w.tick??0),ageAilments:ailments};
 }
 pawn.age=drawn.age;
}
/** The same draw on an age alone (an offered person, schema 594): `id` is the
 * identity the draws are keyed on. `bounded` is the biological age redrawn
 * inside the kind's bounds, when it was; undefined without any Core rule. */
export function coreKindHumanAge591(start:HumanAge,seed:number,id:number,kind:string|undefined,tick:number,certainlyCryptosleep=false):{age:HumanAge;bounded?:HumanAge}|undefined {
 const spec=coreKindAge591(kind);
 if(!spec&&!certainlyCryptosleep)return undefined;
 const [min,max,commonality]=spec??[0,999999,1];
 const years=start.biologicalTicks/HUMAN_YEAR_TICKS;
 let age=start,bounded:HumanAge|undefined;
 if(years<min||years>max){bounded=boundedHumanAge591(seed,id,min,max)??undefined;if(bounded)age=bounded;}
 let extra=0;
 if(certainlyCryptosleep||hash(seed,id,0x0591c3a5)<commonality){
  const branch=hash(seed,id,0x0591d4b7),year=INITIAL_CALENDAR_YEAR_256+Math.floor(tick/HUMAN_YEAR_TICKS);
  const [low,high]:readonly [number,number]=branch<.7?[0,100]:branch<.95?[100,1000]:[1000,Math.max(1001,year-2026-biologicalYears(age))];
  extra=low+Math.floor(hash(seed,id,0x0591e5c9)*(high-low));
 }
 return {age:{biologicalTicks:age.biologicalTicks,chronologicalTicks:Math.max(age.chronologicalTicks,age.biologicalTicks+extra*HUMAN_YEAR_TICKS)},...bounded?{bounded}:{}};
}
