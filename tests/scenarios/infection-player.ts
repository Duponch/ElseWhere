import { rescueEncounter } from './encounter.ts';
import { encounterDecisions } from './encounter-player.ts';
import { fixtureBuilding } from './deconstruction.ts';
import { defaultSchedule } from '../../src/sim/schedule.ts';
import { newDoorState } from '../../src/sim/door-rules.ts';
import { activeThreat, isColonist } from '../../src/sim/affiliation.ts';
import { queryOrderOptions } from '../../src/sim/player-orders.ts';
import { addGroundMaterial } from '../../src/sim/materials.ts';
import { bornWimpRecord362 } from '../../src/sim/wimp-record-362.ts';
import type { World } from '../../src/sim/types.ts';
import type { Decision } from './colony-player.ts';

/** Prepared clinic and controlled combatants, all initially healthy. The shot,
 * injury, delayed infection, consumption and recovery must occur in gameplay.
 * Nothing modifies disease rolls or inserts a medical condition. */
export function infectionCamp(seed:number):World {
  const w=rescueEncounter();w.seed=seed;w.rng=seed;
  for(const [i,p] of w.pawns.slice(0,3).entries()) {
    p.name=['Ada','Noé','Mina'][i]!;p.schedule=defaultSchedule();p.priorities.bedrest=1;
    p.priorities.patient=1;p.priorities.doctor=i===2?1:0;
  }
  // Ada's ordinary pain threshold makes nonlethal incapacitation possible.
  // At admission this trait owns an empty clinical record, without a wound.
  const patient=w.pawns[0]!;patient.traits=['wimp'];bornWimpRecord362(patient,w.tick);
  w.pawns[2]!.skills.medicine={level:8,xp:0,dailyXp:0,passion:1};
  for(const [i,x] of [5,8,11].entries()){
    const bed=fixtureBuilding(w,'bed',x,25);if(i===0)Object.assign(bed,{medical:true});
  }
  for(let z=23;z<=29;z++)for(let x=2;x<=13;x++)if(x===2||x===13||z===23||z===29) {
    const door=x===7&&z===23,s=fixtureBuilding(w,door?'door':'wall',x,z);
    Object.assign(s,{material:'wood',...(door?{door:newDoorState(w.tick)}:{})});
  }
  w.roofing={constructed:[],build:[],remove:[],cursor:0};
  for(let z=23;z<=29;z++)for(let x=2;x<=13;x++)w.roofing.constructed.push(z*w.width+x);
  // The observed patient's food binge consumed 26 of the original 30 rations,
  // leaving the doctor hungry during convalescence. Prepare a finite clinic
  // reserve at departure, on free floor after placing the beds and walls;
  // crises, ingestion and the food ledger remain real, without later refill.
  addGroundMaterial(w,'food',30,{x:10,z:27},'survival-meal');
  return w;
}

export function infectionSummary(w:World) {
  return {tick:w.tick,medicine:w.piles.filter(p=>p.kind==='medicine').reduce((n,p)=>n+p.quantity,0),
    food:w.piles.filter(p=>p.kind==='food').reduce((n,p)=>n+p.quantity,0),
    pawns:w.pawns.map(p=>({id:p.id,name:p.name,state:p.state,hunger:p.hunger,rest:p.rest,
      position:{x:p.x,z:p.z},bed:p.need?.kind==='sleep'?p.need.bedId:null,
      injuries:p.health?.injuries.length??0,bloodLoss:p.health?.bloodLoss??0,
      infection:p.health?.infections??null,care:p.tend??null,doctor:p.priorities.doctor,
      medicalXp:p.skills.medicine.xp}))};
}

/** The same commands are playable in the browser. Defense remains active if
 * the retained enemy recovers; no pawn is deleted to protect the care journey. */
export function infectionDecisions(w:World):Decision[] {
  const doctor=w.pawns[2]!,reserve=w.pawns[1]!;
  // The reserve covers the medic whenever the living sentry is a threat,
  // including the initial exchange and any recovery after its first fall.
  const threatened=w.pawns.some(p=>!isColonist(p)&&activeThreat(p));
  if(threatened&&!reserve.mental?.crisis&&reserve.state!=='dead'&&reserve.state!=='downed') {
    if(!reserve.draft)return [{reason:'Mobiliser la réserve face à la sentinelle pour couvrir les secours.',command:{type:'draft',pawnIds:[reserve.id],enabled:true}}];
    if(reserve.draft.holdFire)return [{reason:'Autoriser le tir de couverture pendant les secours.',command:{type:'fire-at-will',pawnIds:[reserve.id],enabled:true}}];
    return [];
  }
  const combat=encounterDecisions(w);if(combat.length)return combat;
  if(threatened)return [];
  if(doctor.priorities.doctor!==1)return [{reason:'La menace est neutralisée : confier les secours et les soins à la médecin.',command:{type:'priority',pawnId:doctor.id,work:'doctor',value:1}}];
  const patient=w.pawns[0]!;
  if(doctor.tend||doctor.rescue||doctor.feed||doctor.need||doctor.orders.active!==null||doctor.orders.queue.length||doctor.mental?.crisis||doctor.state==='dead'||doctor.state==='downed')return [];
  const option=queryOrderOptions(w,doctor.id,patient).find(o=>o.enabled&&o.tendPatientId===patient.id);
  return option?[{reason:'Prioriser le soin disponible au chevet du patient.',command:{type:'order-tend',pawnId:doctor.id,patientId:patient.id,queue:false}}]:[];
}
