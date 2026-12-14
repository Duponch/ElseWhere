import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {effectiveCore297,effectiveLocal297,validationCore297} from './core-phase-297.ts';
import {shipCasketHumanReferences277,shipCasketAnimalReferences277,shipCasketMechanicalReferences277} from './ship-casket-notifications-277.ts';
import type {NumericMembershipLookup} from './numeric-membership.ts';
import { isMechanoidKind,type MechanoidKind } from './mechanoid-definition.ts';
import { mechanoidRangedProfile } from './mechanoid-ranged-profile.ts';
import { mechKindSchema612 } from './mech-defenders-612.ts';
import { mechanoidEnemy } from './combat-target.ts';
import type { Mechanoid } from './mechanoid-state.ts';
import type { MechanoidRangedState } from './mechanoid-ranged-state.ts';
import type { World } from './types.ts';
import { empMechanoidActive } from './emp-state.ts';
import { registeredCampaign } from './world-map-context.ts';
import type { PackedFurniture } from './furniture-rules.ts';

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const keys=(v:Record<string,unknown>,allowed:readonly string[])=>Object.keys(v).every(k=>allowed.includes(k));
const target=(v:unknown):v is string=>typeof v==='string'&&/^(pawn|animal|mech):[1-9]\d*$/.test(v)&&integer(Number(v.slice(v.indexOf(':')+1)),1);
const clock=(kind:MechanoidKind,phase:'warmup'|'cooldown'|'burst')=>{
  const profile=mechanoidRangedProfile(kind);if(!profile)return 0;
  return phase==='warmup'?profile.warmupCoreTicks:phase==='cooldown'?profile.cooldownCoreTicks:profile.burst?profile.burst.ticksBetween+1:0;
};

/** Busy clocks advance only in the combat owner; pauses cannot forge elapsed time. */
export function validMechanoidRangedShape(value:unknown,kind:MechanoidKind,version:number,tick:number,coreNow297?:number):value is MechanoidRangedState {
 const physicalCoreNow297=validationCore297(version,tick,coreNow297);if(isCorePhysicalSchema297(version)&&!Number.isSafeInteger(physicalCoreNow297))return false;
  if(version<197||!isMechanoidKind(kind)||version<mechKindSchema612(kind)||kind==='scyther'||!integer(tick)||!integer(physicalCoreNow297)
    ||!object(value)||!keys(value,['order','stance'])||value.order===null&&value.stance===null)return false;
  const core=physicalCoreNow297,o=value.order,s=value.stance;
  if(o!==null&&(!object(o)||!keys(o,['targetKey','admittedAtCore','jobUntilCore'])||!target(o.targetKey)
    ||!integer(o.admittedAtCore,0,core)||!integer(o.jobUntilCore,core+1)||o.jobUntilCore-o.admittedAtCore<450||o.jobUntilCore-o.admittedAtCore>550))return false;
  if(s===null)return o!==null;
  // Schema 612: a burst gap of an intrinsic burst gun (heavy charge blaster, minigun).
  const burst=s!==null&&object(s)&&s.phase==='burst';
  if(burst&&(version<612||!mechanoidRangedProfile(kind)?.burst||!integer(s.shotsLeft,0,mechanoidRangedProfile(kind)!.burst!.shots-1)))return false;
  if(!object(s)||!keys(s,['phase','targetKey','startedAtCore','lastAdvancedAtCore','remainingCore',...(s.phase==='warmup'?['targetStartedDowned']:burst?['shotsLeft']:[])])
    ||s.phase!=='warmup'&&s.phase!=='cooldown'&&!burst||!target(s.targetKey)||!integer(s.startedAtCore,0,core)
    ||s.lastAdvancedAtCore!==core||!integer(s.remainingCore,1,clock(kind,s.phase as 'warmup'|'cooldown'|'burst'))
    ||s.startedAtCore>Number(s.lastAdvancedAtCore)||!burst&&Number(s.lastAdvancedAtCore)-s.startedAtCore<clock(kind,s.phase as 'warmup'|'cooldown')-s.remainingCore)return false;
  return s.phase!=='warmup'||object(o)&&s.targetKey===o.targetKey&&s.startedAtCore>=Number(o.admittedAtCore)&&typeof s.targetStartedDowned==='boolean';
}

function historicalTarget(w:World,key:string,id:number):boolean {
  const kind=key.slice(0,key.indexOf(':'));
  if(kind==='pawn'){
    if(shipCasketHumanReferences277(w).some(p=>p.id===id))return true;
    if(w.pawns.some(p=>p.id===id)||[w.scout,w.commercialTrip].some(g=>g&&'pawn' in g&&g.pawn.id===id)
      ||w.group&&'members' in w.group&&w.group.members.some(p=>p.id===id)||w.groupLosses?.some(l=>l.pawn.id===id))return true;
    return !!w.raids?.departed.some(d=>d.pawnId===id)||!!w.prisonDepartures?.some(d=>d.pawnId===id)
      ||!!w.visitors?.departed.some(d=>d.pawn.id===id)||!!w.podRescues?.departed.some(d=>d.pawn.id===id)
      ||w.piles.some(p=>p.humanCorpse?.pawnId===id);
  }
  if(kind==='animal')return shipCasketAnimalReferences277(w).some(a=>a.id===id)||!!w.wildlife?.animals.some(a=>a.id===id)||w.piles.some(p=>p.corpse?.animalId===id);
  return shipCasketMechanicalReferences277(w).some(m=>m.id===id)||!!w.mechanoids?.some(m=>m.id===id)||w.piles.some(p=>p.id===id&&p.mechCorpse!==undefined);
}

/** Local validation owns the active map clock. A retired target can still be
 * a real member, animal or possession of an off-map group at that clock. */
function historicalGroupThing(w:World,id:number):'pawn'|'animal'|'other'|undefined {
  const projection=w.campaignMap?.revision===2?w.campaignMap:undefined;
  const groups=projection??registeredCampaign(w).worldGroups;
  if(!groups)return;
  const packedHas=(packed:PackedFurniture)=>packed.building.id===id||packed.building.bills?.some(b=>b.id===id)||packed.building.shelf?.cells.includes(id);
  for(const {state} of groups.groups){
    if(!('members' in state))continue;
    if(state.members.some(p=>p.id===id))return 'pawn';
    if(state.animalOwners?.members.some(animal=>animal.id===id))return 'animal';
    if(state.items.some(pile=>pile.id===id||pile.innerResource?.id===id)||state.packed?.some(packedHas))return 'other';
  }
  for(const loss of projection?.groupLosses??('losses' in groups?groups.losses:[])){
    if(loss.pawn.id===id)return 'pawn';
    if(loss.items.some(pile=>pile.id===id)||loss.packed?.some(packedHas))return 'other';
  }
}

/** ids, when supplied, is the COMPLETE Thing namespace after collective owners. */
export function validateMechanoidRanged(w:World,m:Mechanoid,version:number=w.schemaVersion,ids?:NumericMembershipLookup):string[] {
  const r=m.ranged;if(r===undefined)return [];
  if(!validMechanoidRangedShape(r,m.mechKind,version,w.tick,isCorePhysicalSchema297(version)?effectiveCore297(w):undefined))return ['Invalid mechanical ranged phase.'];
  const errors:string[]=[],o=r.order,s=r.stance,suspended=!!m.stun&&effectiveCore297(w)<m.stun.untilCore||empMechanoidActive(m,effectiveCore297(w));
  if(o||s?.phase==='warmup'){
    if(m.state==='dead'||m.state==='downed'||m.melee?.order||m.melee?.strike)errors.push('Incapacitated or melee mechanoid retains a ranged intention.');
  }
  if(s&&(m.path.length||(m.motion?.end??0)>effectiveLocal297(w)||m.melee?.strike))errors.push('Busy mechanoid retains a route or melee recovery.');
  for(const [key,active] of [[o?.targetKey,true],[s?.targetKey,s?.phase==='warmup']] as const){
    if(!key)continue;
    const id=Number(key.slice(key.indexOf(':')+1));
    if(id>=w.nextId||id===m.id){errors.push('Invalid mechanical ranged target identity.');continue;}
    const current=key.startsWith('pawn:')?w.pawns.find(p=>p.id===id):key.startsWith('animal:')?w.wildlife?.animals.find(a=>a.id===id):w.mechanoids?.find(a=>a.id===id);
    // Core suspends warmup checks during a real stun, including disappearance
    // and downing. A machine can target another machine during psychic rage.
    if(active&&(version<417&&key.startsWith('mech:')||!suspended&&(!current||!mechanoidEnemy(w,m,current)
      ||s?.phase==='warmup'&&!s.targetStartedDowned&&current.state==='downed')))errors.push('Mechanical ranged target is no longer an admissible enemy.');
    if((!active||suspended)&&ids){
      const owner=historicalGroupThing(w,id);
      if(owner?owner!==key.slice(0,key.indexOf(':')):ids.has(id)&&!historicalTarget(w,key,id))errors.push('Mechanical ranged history aliases another owner.');
    }
  }
  return errors;
}
