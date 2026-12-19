import {animalCarrier} from './animal-rest-state.ts';
import {isColonist} from './affiliation.ts';
import {medicalModel,modelHasPart} from './body-model.ts';
import {isWithinPart} from './injury-rules.ts';
import {isMechanoidKind} from './mechanoid-definition.ts';
import {actors352,journalLetter352} from './letter-producers-352.ts';
import {carrierOf} from './rescue-state.ts';
import {toxicEnvironmentResistance294} from './toxic-fallout-dose-294.ts';
import {createMedicalRecord} from './injury-state.ts';
import {createAnimalMedicalRecord256} from './animal-clinical-age-v256.ts';
import {rotStinkAt632} from './rot-stink-632.ts';
import {SCHEMA_632} from './schema-632.ts';
import {
  EXPOSURE_ADD_CORE632,EXPOSURE_GAS_FACTOR632,EXPOSURE_INITIAL632,EXPOSURE_INTERVAL_CORE632,EXPOSURE_RECOVERY632,EXPOSURE_UNIT632,
  LUNG_ROT_CHECK_CORE632,LUNG_ROT_DISAPPEAR_MAX_CORE632,LUNG_ROT_DISAPPEAR_MIN_CORE632,LUNG_ROT_MIN632,LUNG_ROT_MIN_EXPOSURE632,
  LUNG_ROT_SIDES632,ROT_STINK_LINGER_TICKS632,ROT_STINK_MARK_CORE632,lungPart632,lungRotMtbHours632,
  type LungRot632,type LungSide632,
} from './lung-rot-state-632.ts';
import type {MedicalRecord} from './injury-types.ts';
import type {Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

/* Schema 632: who breathes the rot stink of a map, and what it does to them.
 * Core GasUtility.PawnGasEffectsTickInterval and the two hediffs of
 * lung-rot-state-632.ts. */

/** A private draw of the world, the victim and the moment: no shared stream. */
function draw(seed:number,id:number,tick:number,salt:number):number {
  let n=Math.imul((seed^0x10469205)>>>0,0x9e3779b1)^Math.imul(id+0x632,0x85ebca6b)^Math.imul(tick+1,0xc2b2ae35)^Math.imul(salt+1,0x27d4eb2f);
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
const healthyLungs=(record:MedicalRecord):LungSide632[]=>{
  const model=medicalModel(record);
  return LUNG_ROT_SIDES632.filter(side=>{const part=lungPart632(side);return modelHasPart(model,part)&&!record.missing.some(m=>isWithinPart(part,m.part,model));});
};
/** Gives the disease to every healthy lung; false when there is none left to
 * take it. */
export function acquireLungRot632(record:MedicalRecord,seed:number,id:number):boolean {
  if(record.death||record.lungRot632||isMechanoidKind(record.body))return false;
  const sides=healthyLungs(record);if(!sides.length)return false;
  const rot:LungRot632={};
  sides.forEach((side,n)=>{
    const life=LUNG_ROT_DISAPPEAR_MIN_CORE632+Math.floor(draw(seed,id,record.tick,n+1)*(LUNG_ROT_DISAPPEAR_MAX_CORE632-LUNG_ROT_DISAPPEAR_MIN_CORE632+1));
    rot[side]={bornAt:record.tick,severity:LUNG_ROT_MIN632,disappearsAtCore:record.tick*10+life};
  });
  record.lungRot632=rot;return true;
}

type Breather={human:Pawn;animal?:never}|{animal:WildAnimal;human?:never};
/** The share of rot stink a body keeps out: ToxicEnvironmentResistance. */
export const rotStinkResistance632=(w:World,actor:Pawn|WildAnimal):number=>Math.min(1,toxicEnvironmentResistance294(w,actor));

function breathe(w:World,who:Breather):void {
  const actor=who.human??who.animal,key=w.tick+actor.id;
  const add=key%(EXPOSURE_ADD_CORE632/10)===0,worsen=key%(EXPOSURE_INTERVAL_CORE632/10)===0,
    rot=key%(LUNG_ROT_CHECK_CORE632/10)===0,mark=!!who.human&&key%(ROT_STINK_MARK_CORE632/10)===0;
  if(!add&&!worsen&&!rot&&!mark)return;
  const exposure=actor.health?.rotExposure632;
  const at=actor.motion&&actor.motion.end>w.tick?actor.motion.from:actor;
  const density=rotStinkAt632(w,at.z*w.width+at.x);
  if(!density&&!(worsen&&exposure!==undefined))return;
  if(who.human?carrierOf(w,actor.id):animalCarrier(w,actor.id))return;
  if(mark&&density&&(isColonist(who.human!)||who.human!.prisoner))who.human!.rotStinkAt632=w.tick;
  if(add&&density&&exposure===undefined){
    const record=actor.health??(who.human?createMedicalRecord(w.tick):createAnimalMedicalRecord256(w,who.animal!));
    if(!record.death&&healthyLungs(record).length){record.rotExposure632=EXPOSURE_INITIAL632;actor.health=record;}
  }
  const record=actor.health;
  if(!record||record.death||record.rotExposure632===undefined)return;
  if(worsen){
    const change=density?Math.round(density/255*EXPOSURE_GAS_FACTOR632*Math.max(0,1-rotStinkResistance632(w,actor))*EXPOSURE_UNIT632):-EXPOSURE_RECOVERY632;
    const next=Math.min(EXPOSURE_UNIT632,record.rotExposure632+change);
    if(next>0)record.rotExposure632=next;else{delete record.rotExposure632;return;}
  }
  if(rot&&density&&record.rotExposure632>=LUNG_ROT_MIN_EXPOSURE632&&!record.lungRot632){
    const chance=LUNG_ROT_CHECK_CORE632/(lungRotMtbHours632(record.rotExposure632/EXPOSURE_UNIT632)*2500);
    if(draw(w.seed,actor.id,w.tick,0)<chance&&acquireLungRot632(record,w.seed,actor.id))announce(w,who);
  }
}
/** PawnUtility.ShouldSendNotificationAbout: the colony's people, prisoners
 * and animals. */
function announce(w:World,who:Breather):void {
  if(who.human){
    const person=who.human;if(!isColonist(person)&&!person.prisoner)return;
    log(w,`${person.name} : pourriture des poumons, à force de respirer la puanteur de pourriture.`);
    journalLetter352(w,'negative',`Pourriture des poumons : ${person.name}`,actors352([person.id]));
    return;
  }
  const animal=who.animal!;if(!animal.domestic)return;
  log(w,'Un animal de la colonie a la pourriture des poumons, à force de respirer la puanteur de pourriture.');
  journalLetter352(w,'negative','Pourriture des poumons : animal de la colonie',actors352([animal.id]));
}
function log(w:World,message:string):void {
  w.events.push({tick:w.tick,type:'need',message});
  if(w.events.length>80)w.events.splice(0,w.events.length-80);
}

/** One local tick for everyone on the map. Without gas only those who still
 * carry an exposure or a memory of the stink are looked at further. */
export function advanceRotExposure632(w:World):void {
  if(Number(w.schemaVersion)<SCHEMA_632)return;
  const gas=!!w.rotStink632;
  for(const human of w.pawns){
    if(human.rotStinkAt632!==undefined&&w.tick-human.rotStinkAt632>ROT_STINK_LINGER_TICKS632)delete human.rotStinkAt632;
    if(human.state==='dead'||human.health?.death||!gas&&human.health?.rotExposure632===undefined)continue;
    breathe(w,{human});
  }
  for(const animal of w.wildlife?.animals??[]){
    if(animal.state==='dead'||animal.health?.death||!gas&&animal.health?.rotExposure632===undefined)continue;
    breathe(w,{animal});
  }
}
