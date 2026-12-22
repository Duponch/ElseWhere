import {actualMechanicalBirthFaction259} from './mechanoid-world-faction-259.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {mechanoidDefinition,type MechanoidKind} from './mechanoid-definition.ts';
import type {MechanoidRaidGroup} from './mechanoid-raid-state.ts';
import type {Mechanoid} from './mechanoid-state.ts';
import {RAID_ARRIVAL_333,RAID_POD_FALL_CORE_333,RAID_POD_ROOF_CORE_333,RaidArrivalSpace333,layoutRaidArrival333,raidArrivalPointsFactor333,raidArrivalWeights333,raidMaxGroups333,raidPodOpenDelay333,raidStagePoint333,resolveRaidArrivalCenter333,type RaidArrival333,type RaidArrivalMode333} from './raid-arrival-333.ts';
import {advancePodFall333,leavePodSlag333,podActorCells333,podExitCell333} from './raid-pods-333.ts';
import {findSiegePosition644} from './raid-siege-644.ts';
import {raidRandom} from './raid-state.ts';
import type {Cell,World} from './types.ts';

/* Schema 657: how a staged raid arrives and where it gathers.
 * Core 1.6 IncidentWorker_Raid.TryGenerateRaidInfo (strategy, arrival mode,
 * spawn center, adjusted points, then the pawns), the four arriveModes of
 * StageThenAttack (the mechanoids are Ultra: all four), DropPodUtility, and
 * RaidStrategyWorker_StageThenAttack.MakeLordJob, whose stage location is
 * RCellFinder.FindSiegePositionFrom (70 cells from the colony if it can),
 * not the entry. Facts read from the decompiled classes, no code copied. */
export const RAID_STAGE_SCHEMA_657=657;
export const raidStages657=(version:unknown):boolean=>Number(version)>=RAID_STAGE_SCHEMA_657;

type Resolved={mode:RaidArrivalMode333;center?:Cell;fallbackFrom?:'center-drop'};
export interface MechArrivalPlan657 {space:RaidArrivalSpace333;resolved:Resolved;
  /** AdjustedRaidPoints: the arrival's factor, at least 1.05 times the cheapest machine. */
  points:number}
/** MinPointsToGeneratePawnGroup(Combat) of the Mechanoid faction: the pikeman. */
const cheapestMech=():number=>mechanoidDefinition('pikeman').combatPower;

/** The arrival mode of a staged mechanoid raid, drawn at the incident's points
 * before its machines are chosen. */
export function drawMechArrival657(w:World,points:number,random:{rng:number}):MechArrivalPlan657 {
  const space=new RaidArrivalSpace333(w),weights=raidArrivalWeights333(points,'pirate',true),total=weights.reduce((sum,row)=>sum+row.weight,0);
  let pick=raidRandom(random)*total,mode:RaidArrivalMode333='edge-walk-in';
  for(const row of weights){if(row.weight<=0)continue;mode=row.mode;pick-=row.weight;if(pick<0)break;}
  const resolved=resolveRaidArrivalCenter333(space,mode,random);
  return {space,resolved,points:Math.min(10000,Math.max(points*raidArrivalPointsFactor333(resolved.mode,points),cheapestMech()*1.05))};
}

/** Where each group of a staged raid gathers: FindSiegePositionFrom the entry
 * (roofs allowed) of the raid, or of the first member of each group. The
 * draws come from a stream of their own, taken from the raid's. */
export function raidStagePoints657(w:World,space:RaidArrivalSpace333,arrival:Pick<RaidArrival333,'centers'|'memberGroups'>,cells:readonly Cell[],random:{rng:number}):Cell[] {
  const own={rng:((random.rng^0x2f6b3a11)>>>0)||1},next=()=>raidRandom(own),groups=arrival.memberGroups;
  return (groups?arrival.centers.map((c,g)=>cells[groups.indexOf(g)]??c):[arrival.centers[0]??cells[0]!])
    .map(entry=>findSiegePosition644(w,entry,next,{roofed:true,space}));
}

export interface MechArrivalLayout657 {sites?:Cell[];arrival?:RaidArrival333;stage:Cell}
/** Lay the machines out: edge cells, or one pod each. The plain walk-in keeps
 * no record of its arrival. Null when the map has no room for them. */
export function layoutMechArrival657(w:World,plan:MechArrivalPlan657|undefined,count:number,random:{rng:number},walkSites:readonly Cell[]|null|undefined,members:readonly number[]):MechArrivalLayout657|null {
  const space=plan?.space??new RaidArrivalSpace333(w);
  if(!plan||plan.resolved.mode==='edge-walk-in'){
    if(!walkSites||walkSites.length!==count)return null;
    return {sites:walkSites.map(c=>({x:c.x,z:c.z})),stage:raidStagePoints657(w,space,{centers:[walkSites[0]!]},walkSites,random)[0]!};
  }
  const atCore=effectiveCore297(w),layout=layoutRaidArrival333(space,plan.resolved,count,atCore,random,[]);if(!layout)return null;
  const cells=layout.sites??layout.pods!.map(p=>p.cell),stages657=raidStagePoints657(w,space,layout,cells,random);
  const arrival:RaidArrival333={mode:plan.resolved.mode,atCore,centers:layout.centers.map(c=>({x:c.x,z:c.z})),...layout.memberGroups?{memberGroups:[...layout.memberGroups]}:{},stages657,
    ...layout.pods?{pods:layout.pods.map((p,i)=>({pawnId:members[i]!,cell:{x:p.cell.x,z:p.cell.z},landAtCore:p.landAtCore,openAtCore:p.openAtCore,roofHit:false}))}:{}};
  return {...layout.sites?{sites:layout.sites}:{},arrival,stage:{...stages657[0]!}};
}

/** The point a staging machine defends: its own group's. */
export const mechStagePoint657=(g:{stage:{point:Cell};members?:readonly number[];arrival657?:RaidArrival333},id:number):Cell=>raidStagePoint333(g.arrival657,g.members??[],id)??g.stage.point;
/** LordToil_Stage gives the Defend duty: machines wander close to the point, none needs its very cell. */
export const MECH_STAGE_REACHED_657=6;
export const inClosedMechPod657=(g:Pick<MechanoidRaidGroup,'arrival657'>,id:number):boolean=>!!g.arrival657?.pods?.some(p=>p.pawnId===id&&p.openedAtCore===undefined);
/** Identities reserved for machines still in their pods. */
export const closedMechPodIds657=(groups:readonly MechanoidRaidGroup[]):number[]=>groups.flatMap(g=>g.arrival657?.pods?.flatMap(p=>p.openedAtCore===undefined?[p.pawnId]:[])??[]);

export const bornMech657=(id:number,mechKind:MechanoidKind,cell:Cell,group:number,faction:ReturnType<typeof actualMechanicalBirthFaction259>|undefined):Mechanoid=>
  ({id,mechKind,x:cell.x,z:cell.z,state:'idle',...faction?{worldFaction259:{...faction}}:{},path:[],heading:0,moveCooldown:0,planCooldown:0,raid:{group,goal:null}});
/** The pods of a machine raid fall and open like a human raid's
 * (raid-pods-333.ts); the machine appears when its pod opens. */
export function advanceMechPods657(w:World,g:MechanoidRaidGroup):void {
  const pods=g.arrival657?.pods;if(!pods||pods.every(p=>p.openedAtCore!==undefined))return;
  const core=effectiveCore297(w);
  for(let i=0;i<pods.length;i++){
    const pod=pods[i]!;
    if(pod.openedAtCore!==undefined||!advancePodFall333(w,pod,core)||core<pod.openAtCore)continue;
    const busy=podActorCells333(w),cell=podExitCell333(w,pod,busy);if(!cell||!Number.isSafeInteger(w.nextId+1))continue;
    (w.mechanoids??=[]).push(bornMech657(pod.pawnId,g.composition.roster[i]!,cell,g.id,actualMechanicalBirthFaction259(w.worldFactions)));
    pod.openedAtCore=core;busy.add(cell.z*w.width+cell.x);
    leavePodSlag333(w,pod,busy);
  }
}

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,min:number,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const only=(v:Record<string,unknown>,keys:readonly string[])=>Object.keys(v).every(k=>keys.includes(k));
/** The strict shape of MechanoidRaidGroup.arrival657. */
export function validMechArrival657(w:World,value:unknown,g:{members:readonly number[];lost:readonly number[];startedAt:number;stage:{point:Cell}}):value is RaidArrival333 {
  const cell=(v:unknown):v is Cell=>object(v)&&Object.keys(v).length===2&&integer(v.x,0,w.width-1)&&integer(v.z,0,w.height-1);
  const n=g.members.length;
  if(!object(value)||!only(value,['mode','atCore','centers','memberGroups','stages657','pods'])||typeof value.mode!=='string'||!['edge-drop','edge-drop-groups','edge-walk-in-groups'].includes(value.mode))return false;
  const mode=value.mode as RaidArrivalMode333,def=RAID_ARRIVAL_333[mode],{centers,stages657:stages,memberGroups:groups,pods}=value;
  if(!integer(value.atCore,g.startedAt*10,g.startedAt*10+9)||!Array.isArray(centers)||!centers.every(cell)||!Array.isArray(stages)||!stages.every(cell)||stages.length!==centers.length
    ||stages[0]!.x!==g.stage.point.x||stages[0]!.z!==g.stage.point.z)return false;
  if(def.groups?centers.length<(n>1?2:1)||centers.length>raidMaxGroups333(n)||!Array.isArray(groups)||groups.length!==n||!groups.every(v=>integer(v,0,centers.length-1))||centers.some((_,i)=>groups[i]!==i)
    :centers.length!==1||groups!==undefined)return false;
  if(!def.drop)return pods===undefined;
  if(!Array.isArray(pods)||pods.length!==n)return false;
  const delay=raidPodOpenDelay333({mode}),now=w.tick*10+9,cells=new Set<number>();
  return pods.every((p,i)=>{
    if(!object(p)||!only(p,['pawnId','cell','landAtCore','openAtCore','roofHit','openedAtCore'])||p.pawnId!==g.members[i]||!cell(p.cell)||typeof p.roofHit!=='boolean'
      ||!integer(p.landAtCore,Number(value.atCore)+RAID_POD_FALL_CORE_333[0],Number(value.atCore)+RAID_POD_FALL_CORE_333[1])||p.openAtCore!==Number(p.landAtCore)+delay+1
      ||p.roofHit&&now<Number(p.landAtCore)-RAID_POD_ROOF_CORE_333||p.openedAtCore!==undefined&&(!p.roofHit||!integer(p.openedAtCore,Number(p.openAtCore),now))
      ||p.openedAtCore===undefined&&g.lost.includes(p.pawnId as number))return false;
    const key=p.cell.z*w.width+p.cell.x;if(cells.has(key))return false;cells.add(key);return true;
  });
}
