import {isColonist} from './affiliation.ts';
import {readAnimalTraining282} from './animal-training-282.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {combatTarget,hostileCandidates,hostileTarget,type LivingTarget} from './combat-target.ts';
import {meleeContact} from './melee-space.ts';
import {interruptAnimalHaul282} from './animal-hauling-282.ts';
import {endPetRescue415,petRescues415} from './animal-rescue-ledger-415.ts';
import {animalsReleasedEffective580,endMasteredAnimalJob580,isDraftFollowersSchema580} from './draft-followers-580.ts';
import type {Cell,CommandResult,Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

export type ReleaseTrainedAnimals415={type:'release-trained-animals';pawnId:number;enabled:boolean};
const masterId=(a:WildAnimal)=>a.training?.masterId??a.startingPet?.masterId;
const followsDraft=(p:Pawn,a:WildAnimal)=>!!p.draft&&!!a.training?.followDrafted407;
const distance=(a:Cell,b:Cell)=>(a.x-b.x)**2+(a.z-b.z)**2;
const able=(a:WildAnimal)=>!!a.domestic&&a.state!=='dead'&&a.state!=='downed'&&!a.exiting&&a.shipCryptosleepHeldAt277===undefined;

export function masteredReleaseAnimals415(w:World,p:Pawn):WildAnimal[] {
  return w.schemaVersion>=415&&p.draft?(w.wildlife?.animals??[]).filter(a=>masterId(a)===p.id&&able(a)
    &&readAnimalTraining282(a,'release').learned):[];
}

export function changeTrainedAnimalsRelease415(w:World,c:ReleaseTrainedAnimals415):CommandResult {
  const p=w.pawns.find(candidate=>candidate.id===c.pawnId);
  const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
  if(w.schemaVersion<415||typeof c.enabled!=='boolean'||!p||!p.draft||!isColonist(p)||p.state==='dead'||p.state==='downed')
    return fail('Un maître mobilisé doit donner cet ordre.');
  if(c.enabled&&!masteredReleaseAnimals415(w,p).some(a=>followsDraft(p,a)))
    return fail('Aucun animal dressé ne suit ce maître.');
  if(c.enabled)p.animalsReleased415=true;else delete p.animalsReleased415;
  for(const a of w.wildlife?.animals??[])if(masterId(a)===p.id&&able(a)){
    // Schema 580: Core ends the current job of every spawned mastered animal
    // when released (Pawn_PlayerSettings), a sleeping one included.
    if(c.enabled&&isDraftFollowersSchema580(w.schemaVersion)){endMasteredAnimalJob580(w,a);delete a.defendMaster415;continue;}
    const rescue=c.enabled?petRescues415(w)?.find(r=>r.animalId===a.id):undefined;
    if(rescue)endPetRescue415(w,rescue);
    if(a.defendMaster415!==undefined||c.enabled&&followsDraft(p,a)&&!a.predation&&!a.manhunter&&!a.flee&&!a.strike){
      if(a.haul)interruptAnimalHaul282(w,a);
      if(!a.haul){a.path=[];delete a.meal;delete a.wander?.job;a.nextDecision=w.tick;}
    }
    delete a.defendMaster415;
  }
  return {ok:true};
}

function defendee(w:World,a:WildAnimal):Pawn|undefined {
  const training=a.training;
  if(w.schemaVersion<415||!training||!able(a)||!readAnimalTraining282(a,'obedience').learned
    ||!training.followDrafted407&&!training.followFieldwork407)return;
  const p=w.pawns.find(candidate=>candidate.id===masterId(a));
  if(!p||!isColonist(p)||p.prisoner||p.state==='dead')return;
  if(followsDraft(p,a)||training.followFieldwork407&&(p.hunting||p.animalHandling?.kind==='tame'
    ||p.jobId!==null&&w.jobs.some(j=>j.id===p.jobId&&j.kind==='mine')))return p;
}

const usable=(a:WildAnimal,t:LivingTarget|undefined):t is LivingTarget=>!!t&&t.id!==a.id&&t.state!=='dead'&&t.state!=='downed';
function defenseRadius(w:World,p:Pawn,a:WildAnimal):number {
  return animalsReleasedEffective580(w,p)&&readAnimalTraining282(a,'release').learned?50:5;
}

export function animalDefenseTarget415(w:World,a:WildAnimal):LivingTarget|undefined {
  const id=a.defendMaster415;if(id===undefined||a.burning||a.flee||a.confusion)return;
  const p=defendee(w,a),t=combatTarget(w,id);
  if(!p||!usable(a,t))return;
  if(!p.mental?.crisis&&p.meleeThreat?.attackerId===id&&p.meleeThreat.atCore+400>=effectiveCore297(w))return t;
  if(hostileTarget(p,t,w)&&distance(p,t)<=defenseRadius(w,p,a)**2)return t;
}

interface DefenseSearch {
  blocked:()=>Uint8Array;
  takeSearch:()=>boolean;
  route:(target:Cell)=>Cell[]|null|undefined;
  move:()=>void;
}

/** Core JobGiver_AIDefendMaster inherits the ordinary defense job. Releasing
 * widens its radius around the master, while melee threats remain first. */
export function processMasterDefense415(w:World,a:WildAnimal,ctx:DefenseSearch):boolean {
  const current=a.defendMaster415;
  let target=animalDefenseTarget415(w,a);
  if(!target&&current!==undefined){delete a.defendMaster415;a.path=[];}
  if(!target){
    const p=defendee(w,a);if(!p||a.burning||a.flee||a.confusion)return false;
    const threat=!p.mental?.crisis&&p.meleeThreat&&p.meleeThreat.atCore+400>=effectiveCore297(w)?combatTarget(w,p.meleeThreat.attackerId):undefined;
    const radius=defenseRadius(w,p,a);
    const candidates=hostileCandidates(w,p).filter(t=>usable(a,t)&&distance(p,t)<=radius**2).sort((u,v)=>distance(a,u)-distance(a,v)||u.id-v.id);
    if(usable(a,threat))candidates.unshift(threat);
    for(const candidate of candidates) {
      if(meleeContact(w,a,candidate,ctx.blocked())){target=candidate;break;}
      if(!ctx.takeSearch())break;
      const path=ctx.route(candidate);
      if(path){target=candidate;a.path=path;break;}
    }
    if(!target)return false;
    delete a.wander?.job;a.defendMaster415=target.id;a.nextDecision=w.tick+25;
  }
  if(meleeContact(w,a,target,ctx.blocked())){a.path=[];a.state='idle';return true;}
  if(!a.path.length||w.tick>=a.nextDecision){
    if(ctx.takeSearch()){
      const path=ctx.route(target);
      if(!path){delete a.defendMaster415;a.path=[];return false;}
      a.path=path;a.nextDecision=w.tick+25;
    }
  }
  if(a.path.length){a.state='moving';ctx.move();}
  return true;
}
