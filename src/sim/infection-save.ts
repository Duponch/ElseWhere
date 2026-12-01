import { modelHasPart,type BodyModel } from './body-model.ts';
import { INJURY_RULES,injuryPartRules,isWithinPart } from './injury-rules.ts';
import { baseInjuryInfectionChance } from './infection-rules.ts';
import type { MedicalRecord } from './injury-types.ts';

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const keys=(v:Record<string,unknown>,allowed:readonly string[])=>Object.keys(v).every(k=>allowed.includes(k));

/** Called after ordinary wounds/missing parts are shape-checked. Never upgrades
 * old wounds into new infection candidates while reading a save. */
export function validInfections(record:MedicalRecord,model:BodyModel,allowed:boolean,allowBurn=true,allowStab=false,version=225):boolean {
  const now=record.tick*10;
  for(const wound of record.injuries){
    const risk:unknown=wound.infection;if(risk===undefined)continue;
    if(!allowed||!object(risk)||!keys(risk,['dueCore','roomFactor',...version>=421?['scaria421']:[]])||!baseInjuryInfectionChance(wound.kind)
      ||Object.hasOwn(risk,'scaria421')&&(risk.scaria421!==true||wound.kind!=='bite'&&wound.kind!=='scratch')
      ||wound.kind==='burn'&&!allowBurn||wound.kind==='stab'&&(!allowStab||version<226)
      ||injuryPartRules(model)[wound.part].solid||!integer(risk.dueCore,record.death?1:now+1,wound.bornAt*10+45000)
      ||!integer(risk.roomFactor,200,1000)||wound.tended===undefined&&risk.roomFactor!==1000)return false;
    // The injury writer refreshes bornAt when a wound merges, keeping the first exposure.
    if(!INJURY_RULES[wound.kind].merge&&risk.dueCore<wound.bornAt*10+15000)return false;
  }
  const state:unknown=record.infections;if(state===undefined)return true;
  if(!allowed||!object(state)||!keys(state,['nextId','cases','immunity'])||!integer(state.nextId,2)
    ||!integer(state.immunity,0,1_000_000_000)||!Array.isArray(state.cases)||state.cases.length>model.parts.length+Number(version>=417))return false;
  const parts=new Set<string|null>();let previousId=0,previousBorn=0;
  for(const c of state.cases){
    if(!object(c)||!keys(c,['id','part','bornAt','severity','luck','tend'])||!integer(c.id,previousId+1,state.nextId-1)
      ||!integer(c.bornAt,previousBorn,record.tick)||!integer(c.severity,1,1_000_000_000)||!integer(c.luck,800_000,1_200_000))return false;
    const part=c.part;
    if(part===null){if(version<417)return false;}
    else if(!modelHasPart(model,part)||model.byId[part].conceptual||injuryPartRules(model)[part].solid||
      record.missing.some(m=>isWithinPart(part,m.part,model)))return false;
    if(parts.has(part))return false;
    previousId=c.id;previousBorn=c.bornAt;parts.add(part);
    if(c.tend!==undefined&&(!object(c.tend)||!keys(c.tend,['quality','expiresAtCore'])||!integer(c.tend.quality,0,1300)
      ||!integer(c.tend.expiresAtCore,c.bornAt*10+37500,now+44999)))return false;
  }
  return true;
}
