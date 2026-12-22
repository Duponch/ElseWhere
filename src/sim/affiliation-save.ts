import { hostileTo,isColonist,isAdmittedVisitorGuest } from './affiliation.ts';
import { bombRefugeRouteTarget } from './bomb-refuge-route.ts';
import { combatTarget,hostileTarget,isMechanoidTarget } from './combat-target.ts';
import { isWildHuman470 } from './wild-man-state-470.ts';
import type { World } from './types.ts';

export function validAffiliationShape(p:Record<string,unknown>,version:number,world:World):boolean {
  if(version<58)return p.faction===undefined&&p.hostilityResponse===undefined&&p.flee===undefined;
  if(p.faction!==undefined&&p.faction!=='colony'&&p.faction!=='outlaws'&&!(version>=88&&p.faction==='outlanders')||p.hostilityResponse!==undefined&&p.hostilityResponse!=='ignore'&&!(version>=60&&p.hostilityResponse==='attack'))return false;
  if(p.flee===undefined)return true;
  const f=p.flee as Record<string,unknown>,t=f?.target as Record<string,unknown>;
  const end=(p.motion as {end?:number}|undefined)?.end,latest=Math.ceil(Math.max(world.tick,typeof end==='number'&&Number.isFinite(end)?end:world.tick))+120;
  return !!f&&typeof f==='object'&&!Array.isArray(f)&&Object.keys(f).every(k=>['target','until'].includes(k))&&Number.isSafeInteger(f.until)&&(f.until as number)>=0&&(f.until as number)<=latest&&!!t&&Object.keys(t).length===2&&Number.isInteger(t.x)&&Number.isInteger(t.z)&&(t.x as number)>=0&&(t.x as number)<world.width&&(t.z as number)>=0&&(t.z as number)<world.height;
}
export function validateAffiliations(world:World):string[] {
  const errors:string[]=[];
  for(const p of world.pawns) {
    const podGuest=world.schemaVersion>=175&&p.faction==='outlanders'&&!!p.podRescue;
    const visitorGuest=world.schemaVersion>=237&&isAdmittedVisitorGuest(p);
    if(p.lastAttack&&(p.lastAttack.targetId===p.id||p.lastAttack.targetId>=world.nextId))errors.push('Invalid historical attack target.');
    // An actual visitor pickup opens patient bed/needs services only. All
    // colonial activity guards above them, and old-schema permissions, remain.
    // Schema 588: a wild person owns its own ingestion (food, or a dose for its
    // chemical need), as MainWildManBehaviorCore does; below 588 a wild person
    // caught mid-meal could not be saved.
    const wildIntake=world.schemaVersion>=588&&isWildHuman470(p)&&!p.prisoner&&p.need?.kind==='eat'&&!p.need.forced;
    if(!isColonist(p)&&(p.draft||p.flee||p.hostilityResponse||p.jobId!==null||p.orders.active!==null||p.orders.queue.length||p.haul||p.cooking||p.rescue&&!p.rescue.visitorExit389||p.tend||p.ward||p.feed||p.equipmentTask&&!(world.schemaVersion>=659&&p.prisoner&&p.equipmentTask.action==='wear'&&p.equipmentTask.automatic)||p.recreation.task||!p.prisoner&&!podGuest&&!visitorGuest&&!wildIntake&&(p.bedId!==null||p.need&&!(p.need.kind==='sleep'&&p.need.bedId===null||wantsVisitorMeal(p)))))errors.push('Non-colonist owns a colony activity.');
    const recovering=world.schemaVersion>=79&&p.shooting?.order===null&&p.shooting.stance?.phase==='cooldown';
    if(p.flee&&(!isColonist(p)||p.draft||!['idle','moving','hungry'].includes(p.state)||p.shooting&&!recovering||p.need||p.jobId!==null||p.orders.active!==null||p.orders.queue.length||p.haul||p.cooking||p.rescue||p.tend||p.ward||p.feed||p.equipmentTask||p.recreation.task))errors.push('Flee conflicts with another activity.');
    const fleeTarget=bombRefugeRouteTarget(p,p.flee?.target,world.schemaVersion);
    if(p.flee&&p.path.length&&(!fleeTarget||p.path.at(-1)!.x!==fleeTarget.x||p.path.at(-1)!.z!==fleeTarget.z))errors.push('Flee path misses its target.');
    // Collision is a permission at edge commitment, not a universal overlap
    // invariant: a downed hostile can recover beneath a passer-by. Preserve the
    // accepted edge rather than rejecting an otherwise legitimate continuation.
    if(p.shooting?.order&&!isColonist(p)){
      const target=combatTarget(world,p.shooting.order.targetId);
      const hostile=target&&isMechanoidTarget(target)?hostileTarget(p,target,world):world.pawns.some(t=>t.id===p.shooting!.order!.targetId&&hostileTo(p,t,world));
      if(!hostile)errors.push('Sentry targets a non-hostile.');
    }
  }
  return errors;
}

function wantsVisitorMeal(p:World['pawns'][number]):boolean{return !!p.visitor&&p.need?.kind==='eat'&&p.need.phase!=='pickup';}
