import {isSchema256Or257} from './schema-compatibility-257.ts';
import {constructHumanConditionMind256} from './human-condition-mind-256.ts';
import {createPawnAppearance} from './pawn-appearance.ts';
import { initialHumanAge,initialHumanAilments } from './human-age.ts';
import { createMedicalRecord } from './injury-state.ts';
import { startingSkills } from './skills.ts';
import { initialRecreation } from './recreation-rules.ts';
import { defaultSchedule } from './schedule.ts';
import type { Pawn } from './types.ts';

/** Keep actor allocation outside the terrain generator's hot nested loops.
 * In Node 24.11.1/V8 13.6, optimized literal allocation there reproduced shared
 * mutable numeric defaults across successive worlds. This small factory also
 * keeps scenario profiles separate from terrain/geology generation. */
export function startingPawn(id:number,name:string,x:number,z:number,index:number,recreation:number,seed?:number,currentTick=0,version=255):Pawn {
  const age=initialHumanAge(seed??0,id),ailments=initialHumanAilments(seed??0,id,age);
  const pawn:Pawn={
    ...(seed===undefined?{}:{appearance:createPawnAppearance(seed,id,name)}),
    age,...(ailments.length?{health:{...createMedicalRecord(currentTick),ageAilments:ailments}}:{}),
    // Schema 660: absent, the default of the person's group (medicine-rules).
    ...(version>=660?{}:{medicalCare:'industrial' as const}),skills:startingSkills(index),recreation:initialRecreation(recreation),foodPolicyId:1,apparelPolicyId:1,apparelAutomation:true,nextApparelCheckAt:0,
    schedule:defaultSchedule(),restZeroTicks:0,collapsePending:false,id,name,x,z,
    hunger:90-index*5,rest:90-index*3,mood:80,comfort:50,beauty:40,memories:[],
    orders:{active:null,queue:[]},jobId:null,haul:null,cooking:null,need:null,bedId:null,
    needCooldown:0,state:'idle',
    priorities:{handle:3,art:3,clean:3,firefight:1,warden:3,basic:3,hunt:2,research:3,patient:1,bedrest:3,doctor:1,mine:2,gather:2,build:2,haul:3,grow:2,cook:2,craft:2},
    path:[],moveCooldown:0,planCooldown:0,
  };
  if(isSchema256Or257(version))constructHumanConditionMind256(pawn,version);return pawn;
}
