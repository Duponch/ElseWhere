import {medicalModel,modelHasPart} from './body-model.ts';
import {injuryPartRules,HP_UNIT} from './injury-rules.ts';
import {freshMissing,injuryBleed,tendInjury,tendMissingPart} from './injury-state.ts';
import {infectionTargets,tendInfection,captureInfectionTendRoom} from './infection-state.ts';
import {fluTendable,tendFlu} from './flu-state.ts';
import {immuneDiseaseTargets,tendImmuneDisease} from './immune-diseases-state.ts';
import {isParasiteKind306,parasiteTargets306,tendParasite306} from './parasites-306.ts';
import {isMechaniteKind307,mechaniteTargets307,tendMechanite307} from './mechanites-307.ts';
import {isLungRotKind632,lungRotTargets632,tendLungRot632} from './lung-rot-state-632.ts';
import type {RankedTreatment} from './care-rules.ts';
import type {MedicalRecord} from './injury-types.ts';
/** Core DoTend(null,actual,null), not the local random-quality work Toil. */
export const WORLD_AUTO_TEND_QUALITY_256=Math.round(Math.fround(Math.fround(.75)*Math.fround(.3))*1000);
export function worldPawnTendTargets256(h:MedicalRecord):RankedTreatment[]{
 if(h.death)return [];const model=medicalModel(h),rules=injuryPartRules(model),list:RankedTreatment[]=[];
 for(const i of h.injuries)if(i.tended===undefined&&i.scar?.pain===undefined&&modelHasPart(model,i.part))list.push({injuryId:i.id,priority:injuryBleed(h,i)*1.5,severity:i.severity});
 for(const m of h.missing)if(modelHasPart(model,m.part)&&freshMissing(h,m))list.push({part:m.part,priority:model.byId[m.part].hp*.12*rules[m.part].bleed*1.5,severity:HP_UNIT});
 list.push(...infectionTargets(h).map(({part:_part,...target})=>target));if(fluTendable(h))list.push({flu:true,priority:h.flu!.severity>=833000000?1:.025,severity:h.flu!.severity/1000000000*1000});list.push(...immuneDiseaseTargets(h),...parasiteTargets306(h),...mechaniteTargets307(h),...lungRotTargets632(h));
 return sortLikeDotNet647(list,(a,b)=>b.priority-a.priority||b.severity-a.severity);
}
/** TendUtility.SortByTendPriority calls List<T>.Sort, the .NET introspective
 * sort: up to 16 items it sorts 2 items by one compare-and-swap, 3 items by
 * the network (0,1), (0,2), (1,2), and 4 to 16 items by insertion (stable).
 * Ties (two equal wounds) therefore keep the hediff order except in the
 * three-item network; longer lists are not reproduced. */
export function sortLikeDotNet647<T>(list:T[],compare:(a:T,b:T)=>number):T[] {
 const swap=(i:number,j:number)=>{if(compare(list[i]!,list[j]!)>0){const t=list[i]!;list[i]=list[j]!;list[j]=t;}};
 if(list.length===2)swap(0,1);
 else if(list.length===3){swap(0,1);swap(0,2);swap(1,2);}
 else if(list.length<=16)for(let i=1;i<list.length;i++){const t=list[i]!;let j=i-1;while(j>=0&&compare(list[j]!,t)>0){list[j+1]=list[j]!;j--;}list[j+1]=t;}
 else list.sort(compare);
 return list;
}
/** Core HediffComp_TendDuration.CompTended (schema 324): the 0.225 base
 * plus Rand.Range(-0.25, 0.25), clamped to the no-medicine maximum 0.7. */
export const worldAutoTendQuality324=(draw:()=>number):number=>Math.round(Math.max(0,Math.min(.7,.225+draw()*.5-.25))*1000);
export function autoTendWorldPawn256(h:MedicalRecord,version:number,draw?:()=>number):number {
 const targets=worldPawnTendTargets256(h),first=targets[0];if(!first)return 0;if(targets.length>16&&targets.slice(1).some(t=>t.priority===first.priority&&t.severity===first.severity))throw Error('Native equal-priority tend order is not represented');const q=version>=324&&draw?worldAutoTendQuality324(draw):WORLD_AUTO_TEND_QUALITY_256;
 if(first.injuryId!==undefined){if(!tendInjury(h,first.injuryId,q))throw Error('Stale WorldPawn wound');if(h.injuries.some(i=>i.id===first.injuryId&&i.infection))captureInfectionTendRoom(h,first.injuryId,1000);return 1;}
 // WoundInfection inherits tendAllAtOnce=false. No medicine means one case.
 if(first.infectionId!==undefined)return Number(tendInfection(h,first.infectionId,q));
 if(first.flu)return Number(tendFlu(h,q,version));if(first.disease)return Number(isLungRotKind632(first.disease)?tendLungRot632(h,first.disease,q):isParasiteKind306(first.disease)?tendParasite306(h,first.disease,q):isMechaniteKind307(first.disease)?tendMechanite307(h,first.disease,q):tendImmuneDisease(h,first.disease,q));return Number(tendMissingPart(h,first.part!));
}
