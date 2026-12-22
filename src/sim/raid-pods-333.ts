import {relativesNotice659} from './notices-659.ts';
import {preparedAssistPod490} from './assist-prepared-490.ts';
import {RAIDER_CORE_GEAR_SCHEMA_570,combatApparelEnvironment490,combatGearPlan490,equipCombatPawn490,usesPirateGear571} from './combat-gear-570.ts';
import {VerseRand} from './verse-rand.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {civilianAdmissionFits} from './civilian-away.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {canStandAt} from './furniture-travel.ts';
import {groundPile,nearbyGround} from './ground-placement.ts';
import {RAID_MAKERS_331,isRaidKind331} from './raid-factions-331.ts';
import {RAID_POD_ROOF_CORE_333,type RaidArrival333,type RaidPod333} from './raid-arrival-333.ts';
import {makeRaider,raidRoleWeapon} from './raid-spawn.ts';
import {hitSkyfallerRoof256} from './roofing.ts';
import {giveLoot650} from './raid-loot-650.ts';
import {SAPPER_BIRTH_TRIES_650,bornBuildingDestroyer650,sapperBirthAllowed650,sapperBirthSeed650} from './raid-sappers-650.ts';
import type {RaidGroup} from './raid-state.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';

/* Schema 333 drop pods of a Cassandra home raid. Core DropPodIncoming hits the
 * roof 15 ticks before its impact (a thin roof is punched, with the existing
 * roof collapse of the starting pods); the ActiveDropPod opens once its age
 * exceeds the delay, places its raider at the pod cell (or the nearest free
 * one) and leaves a steel slag chunk (leaveSlag). One local tick is ten Core
 * ticks: each pod is handled at the first local tick at or after its Core tick. */
export function advanceRaidPods333(w:World,group:RaidGroup):void {
  if(w.schemaVersion<333||!group.arrival333)return;
  advancePersonDropPods333(w,group.arrival333,(pod,index,cell)=>{
    const role=group.composition?.roster[index],maker=group.composition?.group331;
    // Schema 570: a tribal or outlander raider gets its kind's Core gear when
    // its pod opens, from a stream of its own (the pod pawn identity).
    const combatKind=isRaidKind331(role)||usesPirateGear571(w.schemaVersion,role)?role:undefined;
    if(w.schemaVersion>=RAIDER_CORE_GEAR_SCHEMA_570&&combatKind){
      const environment=combatApparelEnvironment490(w),plan=combatGearPlan490(w,combatKind,true,environment);
      const roleWeapon=plan.closedWeapon?undefined:raidRoleWeapon(combatKind,{world:w,pawnId:pod.pawnId});
      const random=new VerseRand((w.seed^Math.imul(pod.pawnId,0x2545f491))|0);
      for(let attempt=0;;attempt++){
        const made=makeRaider(w,{groupId:group.id,index,pawnId:pod.pawnId,nextId:w.nextId,cell,factionId:group.arrival333!.factionId,...attempt?{birthSeed650:sapperBirthSeed650(w.seed,attempt)}:{},
          tribe:!!maker&&RAID_MAKERS_331[maker].family==='tribe',weapon:plan.nativeApparel?undefined:roleWeapon,exiting:group.phase==='withdraw',skipApparel:plan.nativeApparel,kind:combatKind});
        if(!made)return made;
        equipCombatPawn490(w,made,combatKind,plan,roleWeapon,()=>random.value,environment);
        // Schema 650: a sappers' raider is drawn again while the strategy refuses it.
        if(!group.sapper650||attempt+1>=SAPPER_BIRTH_TRIES_650||sapperBirthAllowed650(made.pawn,index,bornBuildingDestroyer650(made)))return made;
      }
    }
    return makeRaider(w,{groupId:group.id,index,pawnId:pod.pawnId,nextId:w.nextId,cell,factionId:group.arrival333!.factionId,
      tribe:!!maker&&RAID_MAKERS_331[maker].family==='tribe',weapon:role?raidRoleWeapon(role,{world:w,pawnId:pod.pawnId}):group.id>1&&index===0?'revolver':undefined,exiting:group.phase==='withdraw',...role?{kind:role}:{}});
  });
}

type DropBody=(pod:RaidPod333,index:number,cell:Cell)=>{pawn:Pawn;piles:MaterialPile[];nextId:number;commit?():boolean}|null;

export function advancePersonDropPods333(w:World,arrival:RaidArrival333,body:DropBody):boolean {
  const pods=arrival.pods;if(!pods)return false;
  let changed=false;
  for(let i=0;i<pods.length;i++){
    const pod=pods[i]!;if(pod.openedAtCore!==undefined)continue;
    const core=effectiveCore297(w),hit=pod.roofHit;
    if(!advancePodFall333(w,pod,core))continue;
    if(!hit)changed=true;
    if(core>=pod.openAtCore&&openRaidPod333(w,arrival,pod,i,core,body))changed=true;
  }
  return changed;
}
/** The fall of one pod: the roof 15 Core ticks before the impact. True once
 * it is hit; a refused roof impact keeps the pod in the air until the next tick. */
export function advancePodFall333(w:World,pod:RaidPod333,core:number):boolean {
  if(pod.roofHit)return true;
  if(core<pod.landAtCore-RAID_POD_ROOF_CORE_333||!hitSkyfallerRoof256(w,pod.cell,core))return false;
  return pod.roofHit=true;
}
export const podActorCells333=(w:World):Set<number>=>{
  const cells=new Set<number>();
  for(const a of [...w.pawns,...w.wildlife?.animals??[],...w.mechanoids??[]]){cells.add(a.z*w.width+a.x);if(a.motion&&a.motion.end>w.tick)cells.add(a.motion.from.z*w.width+a.motion.from.x);}
  return cells;
};
const freeCell=(w:World,busy:ReadonlySet<number>)=>(c:Cell):boolean=>!busy.has(c.z*w.width+c.x)&&canStandAt(w,c);
/** Where the content of a pod comes out: its cell, or the nearest free one. */
export function podExitCell333(w:World,pod:RaidPod333,busy:ReadonlySet<number>):Cell|undefined {
  const free=freeCell(w,busy);return free(pod.cell)?pod.cell:nearbyGround(w,pod.cell).find(free);
}
/** ActiveDropPod.leaveSlag: a steel slag chunk beside the opened pod. */
export function leavePodSlag333(w:World,pod:RaidPod333,busy:ReadonlySet<number>):void {
  const free=freeCell(w,busy),slag=nearbyGround(w,pod.cell).find(c=>free(c)&&!groundPile(w,c));
  if(slag)appendPileEntries(w.piles,{id:w.nextId++,kind:'chunk',item:'slag-steel-chunk',quantity:1,owner:{type:'ground',x:slag.x,z:slag.z}} satisfies MaterialPile);
}
/** The raider is born at the opening, with the identity reserved at the
 * arrival. A pod with no free cell around it stays closed until there is one. */
function openRaidPod333(w:World,arrival:RaidArrival333,pod:RaidPod333,index:number,core:number,body:DropBody):boolean {
  const prepared=preparedAssistPod490(w,arrival,pod);
  // Prepared owners already reserve their people and goods. Only slag is new.
  const goods=pod.loot650?.length??0;
  if(!w.foodPolicies[0]||!(prepared?civilianAdmissionFits(w,0,1):civilianAdmissionFits(w,1,3+goods))||!Number.isSafeInteger(w.nextId+(prepared?1:3+goods)))return false;
  const busy=podActorCells333(w),cell=podExitCell333(w,pod,busy);if(!cell)return false;
  const made=body(pod,index,{x:cell.x,z:cell.z});
  if(!made||made.commit&&!made.commit())return false;
  // Schema 650: the raider's share of the loot lay in the pod with it.
  if(pod.loot650){made.nextId=giveLoot650(made.piles,made.pawn.id,pod.loot650,w.tick,made.nextId);delete pod.loot650;}
  w.pawns.push(made.pawn);appendPileEntries(w.piles,...made.piles);w.nextId=made.nextId;pod.openedAtCore=core;
  relativesNotice659(w,[made.pawn],'pod',false);
  busy.add(cell.z*w.width+cell.x);leavePodSlag333(w,pod,busy);
  return true;
}
