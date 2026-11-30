import {expect,it} from 'vitest';
import {createPrisonerState} from '../src/sim/prisoner-state.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {commitWithdrawalMental398,withdrawalMentalPlan398} from '../src/sim/mental-break.ts';
import {validMentalShape,validateMental} from '../src/sim/mental-save.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {reorganizationCamp256} from './helpers/group-reorganization-v256.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

it('admits Core withdrawal aggression and psychosis for a captive, keeping the food binge restriction',()=>{
 const w=deconstructionCamp(),pawn=w.pawns[0]!;
 pawn.faction='outlanders';delete pawn.mental;
 pawn.prisoner=createPrisonerState(w,pawn);
 pawn.health=createMedicalRecord(w.tick);
 expect(withdrawalMentalPlan398(w,pawn,'food-binge',()=>0)).toBeUndefined();
 const rage=withdrawalMentalPlan398(w,pawn,'berserk',()=>0);
 expect(rage).toMatchObject({kind:'berserk',notMood362:true,targetId:null});
 commitWithdrawalMental398(w,pawn,rage!,'wake-up');
 expect(validateMental(w,402)).toEqual([]);
 expect(validateMental(w,401)).toContain('Invalid mental state.');
 delete pawn.mental!.crisis;
 expect(withdrawalMentalPlan398(w,pawn,'psychotic-wander',()=>0)).toMatchObject({kind:'psychotic-wander',notMood362:true});
});

it('round-trips an actual registered caravan holding a withdrawal rage at its personal frontier',()=>{
 const {w,g}=reorganizationCamp256(false),pawn=g.members[0]!;
 pawn.mental={below:[0,0,0],cooldown:0,catharsis:[],crisis:{
   kind:'berserk',age:600,target:null,waitUntil:w.tick,targetId:null,jobUntilCore:null,notMood362:true,
 }};
 expect(validMentalShape(pawn.mental,402,w.tick,w.width,w.height)).toBe(true);
 const save=serializeWorld(w);
 expect(serializeWorld(deserializeWorld(save))).toBe(save);
 expect(()=>deserializeWorld(asOldSchema(save,401))).toThrow(/version401/);
});
