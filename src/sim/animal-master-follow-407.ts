import {animalTrainingDecayPeriodCore282,readAnimalTraining282} from './animal-training-282.ts';
import {isColonist} from './affiliation.ts';
import type {Cell,CommandResult,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

export type AnimalMasterFollow407={type:'animal-master-follow';animalId:number;setting:'drafted'|'fieldwork';enabled:boolean};
export function changeAnimalFollow407(world:World,c:AnimalMasterFollow407):CommandResult {
  const animal=world.wildlife?.animals.find(a=>a.id===c.animalId);
  if(world.schemaVersion<407||!animal?.domestic||animal.state==='dead'||typeof c.enabled!=='boolean'
    ||c.setting!=='drafted'&&c.setting!=='fieldwork'||!readAnimalTraining282(animal,'obedience').learned)
    return {ok:false,code:'invalid-command',reason:'Réglage de suivi indisponible.'};
  const masterId=animal.training?.masterId??animal.startingPet?.masterId,period=animalTrainingDecayPeriodCore282(animal,world.schemaVersion),now=world.tick*10;
  if(period===undefined)return {ok:false,code:'missing-target',reason:'Cette espèce ne se dresse pas.'};
  const state=animal.training??={revision:1,sinceCore:now,lastLocalCore:now,
    nextDecayCore:Math.min(animal.domestic.nextDecay*10,now+period),tamenessWanted:true,...(masterId===undefined?{}:{masterId})};
  const key=c.setting==='drafted'?'followDrafted407':'followFieldwork407';
  if(c.enabled)state[key]=true;else delete state[key];
  return {ok:true};
}

/** Core follows a spawned master when drafted or assigned taming, hunting or mining (Fieldwork). */
export function followMaster407(world:World,animal:WildAnimal,allows:(cell:Cell)=>boolean,
  takeSearch:()=>boolean,route:(goals:Cell[])=>Cell[]|undefined):boolean {
  const state=animal.training;
  if(!animal.domestic||!state?.masterId||(!state.followDrafted407&&!state.followFieldwork407))return false;
  const master=world.pawns.find(p=>p.id===state.masterId);
  if(!master||!isColonist(master)||master.prisoner||master.state==='dead'||master.state==='downed')return false;
  const nearby=(x:number,z:number)=>((x-master.x)**2+(z-master.z)**2)<=9;
  if(nearby(animal.x,animal.z))return false;
  const fieldwork=state.followFieldwork407&&(master.hunting||master.animalHandling?.kind==='tame'
    ||master.jobId!==undefined&&world.jobs.some(j=>j.id===master.jobId&&j.kind==='mine'));
  if(!(state.followDrafted407&&master.draft)&&!fieldwork||!takeSearch())return false;
  const goals:Cell[]=[];
  for(let z=Math.max(0,master.z-3);z<=Math.min(world.height-1,master.z+3);z++)
    for(let x=Math.max(0,master.x-3);x<=Math.min(world.width-1,master.x+3);x++)
      if(nearby(x,z)){const cell={x,z};if(allows(cell))goals.push(cell);}
  if(!goals.length)return false;
  const path=route(goals);if(!path?.length)return false;
  animal.path=path;
  animal.state='moving';
  animal.nextDecision=world.tick+20;
  return true;
}
