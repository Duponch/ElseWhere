import {CORE_DRUGS_395,CORE_DRUG_ITEMS_395,isCoreDrug395,type CoreDrug395} from './core-drugs-395.ts';
import {groupPawnInterval256} from './group-core-cadence-256.ts';
import {medicalCivilCore271} from './suspended-human-clock-271.ts';
import type {MedicalRandom,MedicalRecord} from './injury-types.ts';
import type {MoodThought} from './mood.ts';

const chemicals=['go-juice','psychite'] as const;
export type Chemical395=typeof chemicals[number];
export interface Addiction395 {severity:number;need:number}
export interface DrugClinical395 {
  highs?:Partial<Record<CoreDrug395,number>>;
  tolerance?:Partial<Record<Chemical395,number>>;
  addictions?:Partial<Record<Chemical395,Addiction395>>;
  overdose?:number;
  taken?:Partial<Record<CoreDrug395,{lastTakenCore:number;timesTaken:number;day:number}>>;
}
const f=Math.fround;
const unit=(value:number)=>Math.max(0,Math.min(1,f(value)));
const effectiveTolerance=(state:DrugClinical395,chemical:Chemical395)=>chemical==='psychite'?state.tolerance?.psychite??0:0;
const addictionFactor=(tolerance:number)=>tolerance<=.5?1+tolerance*8:tolerance<=.8?5+(tolerance-.5)/.3*10:15;
const withdrawal=(a:Addiction395|undefined)=>a!==undefined&&a.need<=f(.01);
const stage=(state:DrugClinical395)=>state.overdose??0;

/** Called only after the physical ingestion consumed one unit. The need
 * refill precedes outcomes and the shared overdose follows them. */
export function ingestCoreDrug395(record:MedicalRecord,item:CoreDrug395,civilCore:number,bodySize:number,random:MedicalRandom):number {
  const state=record.drugs395??={},def=CORE_DRUGS_395[item],chemical=def.chemical;
  const tolerance=effectiveTolerance(state,chemical),factor=f(1-f(.75*(state.tolerance?.[chemical]??0)));
  let addiction=state.addictions?.[chemical];
  if(addiction)addiction.severity=unit(addiction.severity+def.addictionGain);
  else if(random()<def.addictiveness*addictionFactor(tolerance)){
    addiction={severity:.5,need:f(.8+random()*.2)};
    (state.addictions??={})[chemical]=addiction;
  }
  if(addiction)addiction.need=unit(addiction.need+f(.9*factor/bodySize));
  const highs=state.highs??={};
  highs[item]=unit((highs[item]??0)+f(def.high*factor));
  if(def.tolerance){
    const tolerances=state.tolerance??={};
    tolerances[chemical]=unit(tolerance+f(def.tolerance*factor/bodySize));
  }
  applyDrugOverdose395(state,bodySize,def.overdoseChance,.18,.35,random);
  const taken=state.taken??={},day=Math.floor(civilCore/60000),previous=taken[item];
  taken[item]={lastTakenCore:civilCore,timesTaken:previous?.day===day?previous.timesTaken+1:1,day};
  return f(def.rest*factor/bodySize);
}

export function applyDrugOverdose395(state:DrugClinical395,bodySize:number,chance:number,min:number,max:number,random:MedicalRandom):void {
  const previous=stage(state);
  if(chance&&previous<f(.9)&&random()<chance)state.overdose=f(.85+random()*.14);
  else state.overdose=f(previous+f((min+random()*(max-min))/bodySize));
}

const decay=(value:number,perDay:number)=>Math.max(0,f(value-f(f(perDay)*f(200/60000))));
export function hasActiveCoreDrugs395(state:DrugClinical395|undefined):boolean {
  return !!(state?.highs||state?.tolerance||state?.addictions||state?.overdose);
}
export function advanceCoreDrugs395(record:MedicalRecord,fromCore:number,toCore:number,pawnId:number,needFrozen:boolean):void {
  const state=record.drugs395;
  if(!state||!hasActiveCoreDrugs395(state))return;
  for(let core=fromCore+1;core<=toCore;core++){
    const civil=medicalCivilCore271(record,core);
    if(groupPawnInterval256(pawnId,civil,200,1)){
      if(state.highs){for(const item of CORE_DRUG_ITEMS_395){const severity=state.highs[item];if(severity===undefined)continue;const next=decay(severity,CORE_DRUGS_395[item].highDecay);if(next>0)state.highs[item]=next;else delete state.highs[item];}
        if(Object.keys(state.highs).length===0)delete state.highs;
      }
      if(state.tolerance){for(const chemical of chemicals){const severity=state.tolerance[chemical];if(severity===undefined)continue;const next=decay(severity,.015);if(next>0)state.tolerance[chemical]=next;else delete state.tolerance[chemical];}
        if(Object.keys(state.tolerance).length===0)delete state.tolerance;
      }
      if(state.addictions){for(const chemical of chemicals){const active=state.addictions[chemical];if(!active)continue;active.severity=decay(active.severity,chemical==='go-juice'?.045:.0333);if(active.severity===0)delete state.addictions[chemical];}
        if(Object.keys(state.addictions).length===0)delete state.addictions;
      }
      if(state.overdose){state.overdose=decay(state.overdose,1);if(state.overdose===0)delete state.overdose;}
    }
    if(state.addictions&&!needFrozen&&groupPawnInterval256(pawnId,civil,150,1)){
      for(const chemical of chemicals){
        const active=state.addictions[chemical];
        if(active)active.need=unit(active.need-f(f((chemical==='go-juice'?.333:.5)/60000)*150));
      }
    }
  }
  if(!state.taken&&!hasActiveCoreDrugs395(state))delete record.drugs395;
}

const base={pain:1,consciousness:0,consciousnessMax:Infinity,moving:0,sight:0,manipulation:0,bloodPumping:0,rest:1,hunger:1,mood:0} as const;
export const psychiteWithdrawal395=(state:DrugClinical395|undefined):boolean=>withdrawal(state?.addictions?.psychite);
const noThoughts:readonly MoodThought[]=Object.freeze([]);
export function coreDrugThoughts395(state:DrugClinical395|undefined):readonly MoodThought[] {
  if(!state?.highs&&!state?.addictions)return noThoughts;
  const thoughts:MoodThought[]=[];
  for(const item of CORE_DRUG_ITEMS_395){
    const def=CORE_DRUGS_395[item];
    if(state.highs?.[item])thoughts.push({id:`high-${item}`,label:`Sous ${def.label}`,offset:def.mood,kind:'situation',description:'Effet de la dernière prise.'});
  }
  for(const chemical of chemicals)if(withdrawal(state.addictions?.[chemical])){
    thoughts.push({id:`withdrawal-${chemical}`,label:`Sevrage · ${chemical}`,offset:chemical==='go-juice'?-22:-35,kind:'situation',description:'Le besoin chimique est presque épuisé.'});
  }
  return thoughts;
}
export function coreDrugModifiers395(state:DrugClinical395|undefined) {
  if(!hasActiveCoreDrugs395(state))return base;
  const go=!!state!.highs?.['go-juice'],yayo=!!state!.highs?.yayo,flake=!!state!.highs?.flake;
  const goWithdrawal=withdrawal(state!.addictions?.['go-juice']),psychiteWithdrawal=withdrawal(state!.addictions?.psychite);
  const overdose=stage(state!);
  return {
    pain:(go?.1:1)*(yayo?.5:1)*(flake?.5:1)*(goWithdrawal?3:1),
    consciousness:(go?.2:0)-(goWithdrawal?.2:0)-(psychiteWithdrawal?.2:0),
    consciousnessMax:overdose>=.75?.1:overdose>=.5?.5:Infinity,
    moving:(go?.5:0)+(yayo?.15:0)-(goWithdrawal?.5:0)-(psychiteWithdrawal?.2:0),
    sight:(go?.35:0)-(goWithdrawal?.2:0),
    manipulation:-(goWithdrawal?.1:0)-(psychiteWithdrawal?.2:0),
    bloodPumping:goWithdrawal?-.2:0,
    rest:(1+(goWithdrawal?.3:0)+(psychiteWithdrawal?.3:0))*(yayo?.33:1)*(flake?.33:1),
    hunger:goWithdrawal?1.5:1,
    mood:(go?5:0)+(yayo?35:0)+(flake?35:0)-(goWithdrawal?22:0)-(psychiteWithdrawal?35:0),
  };
}

const data=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.getPrototypeOf(value)===Object.prototype;
const finite=(value:unknown,low:number,high:number):value is number=>typeof value==='number'&&Number.isFinite(value)&&value>=low&&value<=high;
const int=(value:unknown,low:number,high:number):value is number=>finite(value,low,high)&&Number.isSafeInteger(value);
const chemical=(value:string):value is Chemical395=>value==='go-juice'||value==='psychite';
function validTable(value:unknown,accept:(key:string,value:unknown)=>boolean):boolean {
  return data(value)&&Object.keys(value).length>0&&Object.entries(value).every(([key,v])=>accept(key,v));
}
export function validDrugClinical395(value:unknown,version:number,civilTick:number):boolean {
  return version>=395&&data(value)&&Object.keys(value).length>0&&Object.entries(value).every(([key,v])=>{
    switch(key){
      case 'highs':return validTable(v,(item,n)=>isCoreDrug395(item)&&finite(n,0,1)&&n>0);
      case 'tolerance':return validTable(v,(item,n)=>chemical(item)&&finite(n,0,1)&&n>0);
      case 'addictions':return validTable(v,(item,a)=>chemical(item)&&data(a)&&Object.keys(a).length===2&&finite(a.severity,0,1)&&a.severity>0&&finite(a.need,0,1));
      case 'overdose':return finite(v,0,2)&&v>0;
      case 'taken':return validTable(v,(item,t)=>isCoreDrug395(item)&&data(t)&&Object.keys(t).length===3&&int(t.lastTakenCore,0,civilTick*10+9)&&int(t.timesTaken,1,Number.MAX_SAFE_INTEGER)&&t.day===Math.floor(t.lastTakenCore/60000));
      default:return false;
    }
  });
}
