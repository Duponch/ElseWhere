import {expect,test} from 'vitest';
import {damageUnarmoredPawnWithBullet} from '../src/sim/bullet-damage.ts';
import {damagePawnWithBomb} from '../src/sim/bomb-medical.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {GRUDGE_RULES,SCHEMA_GRUDGES} from '../src/sim/grudge-rules.ts';
import {ARTIFICIAL_PARTS} from '../src/sim/artificial-parts-rules.ts';
import {strikeLivingTarget} from '../src/sim/living-melee.ts';
import {createPrisonerState} from '../src/sim/prisoner-state.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {expireSocialMemories,opinionCauses,opinionOf} from '../src/sim/social-state.ts';
import {isDisfigured} from '../src/sim/trait-opinions-361.ts';
import {TICKS_PER_DAY,type Pawn,type World} from '../src/sim/types.ts';
import {controlledInjury,medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {prisonerSurgeryCamp457} from './scenarios/prisoner-surgery-v457.ts';

const fist={id:'left-fist',damage:1,penetration:0,kind:'blunt',cooldownCore:120,weight:1} as const;
const grudges=(p:Pawn,kind:string)=>p.social?.memories.filter(m=>m.kind===kind)??[];
const cause=(w:World,p:Pawn,other:Pawn,kind:string)=>opinionCauses(p,other.id,w.tick,w).find(c=>c.kind===kind);
const strike=(w:World,attacker:Pawn,target:Pawn)=>{
  attacker.melee={order:null,strike:null};
  strikeLivingTarget(w,attacker,target,fist,effectiveCore297(w),{rng:w.rng},undefined,{surprise:true});
  // The blow is the point here, not the attacker's following melee job.
  delete attacker.melee;
};

test('HarmedMe: a friendly blow, a stray bullet and a grenade leave one grudge per instigator; enemies leave none',()=>{
  const w=medicalCamp(5),[victim,friend,shooter,raider,berserker]=w.pawns as [Pawn,Pawn,Pawn,Pawn,Pawn];
  raider.faction='outlaws';delete raider.worldAffiliation259;
  strike(w,friend,victim);
  expect(grudges(victim,'harmed-me')).toMatchObject([{otherId:friend.id,offset:-15}]);
  expect(cause(w,victim,friend,'harmed-me')).toMatchObject({count:1,value:-15,label:'M’a blessé'});
  expect(opinionOf(victim,friend.id,w.tick,w)).toBeLessThanOrEqual(-15);
  // stackLimitForSameOtherPawn 1: a second blow renews the only occurrence.
  for(let i=0;i<30;i++)stepWorld(w);
  strike(w,friend,victim);
  expect(grudges(victim,'harmed-me').filter(m=>m.otherId===friend.id)).toHaveLength(1);
  expect(grudges(victim,'harmed-me')[0]!.at).toBe(w.tick);
  damageUnarmoredPawnWithBullet(w,victim,{damage:1,part:'torso'},0,{launcherKey:`pawn:${shooter.id}`,intendedKey:null,core:effectiveCore297(w)});
  expect(grudges(victim,'harmed-me').map(m=>m.otherId)).toEqual([friend.id,shooter.id]);
  // An enemy's blows, shots and grenades are no grudge.
  strike(w,raider,victim);
  damagePawnWithBomb(w,victim,effectiveCore297(w),1,`pawn:${raider.id}`);
  damageUnarmoredPawnWithBullet(w,victim,{damage:1,part:'torso'},0,{launcherKey:`pawn:${raider.id}`,intendedKey:null,core:effectiveCore297(w)});
  expect(grudges(victim,'harmed-me').some(m=>m.otherId===raider.id)).toBe(false);
  // A berserk colonist is hostile, yet of the victim's faction and in a mental state.
  berserker.mental!.crisis={kind:'berserk',age:0,target:null,waitUntil:w.tick,targetId:null,jobUntilCore:null};
  damagePawnWithBomb(w,victim,effectiveCore297(w),1,`pawn:${berserker.id}`);
  expect(grudges(victim,'harmed-me').map(m=>m.otherId)).toEqual([friend.id,shooter.id,berserker.id]);
  delete berserker.mental!.crisis;
  // The raider, struck by a colonist, holds no grudge: they are enemies.
  strike(w,friend,raider);
  expect(grudges(raider,'harmed-me')).toEqual([]);
  expect(validateWorld(w).join(" | ")).toBe("");
  const saved=serializeWorld(w);
  expect(deserializeWorld(saved)).toEqual(w);
  // The neutral projection below the schema drops the grudges; the raw form is refused.
  expect(deserializeWorld(asOldSchema(saved,SCHEMA_GRUDGES-1)).pawns.flatMap(p=>grudges(p,'harmed-me'))).toEqual([]);
  const raw=JSON.parse(saved) as World;Object.assign(raw,{schemaVersion:SCHEMA_GRUDGES-1});
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  // Ten days, the last 30 % fading: about -7.5 at 8.5 days, gone after 10.
  const first=grudges(victim,'harmed-me').find(m=>m.otherId===shooter.id)!;
  for(let i=0;i<8.5*TICKS_PER_DAY/15;i++){w.tick+=15;}
  const fading=cause(w,victim,shooter,'harmed-me')!;
  expect(fading.value).toBeLessThan(0);expect(fading.value).toBeGreaterThan(-15);
  w.tick+=2*TICKS_PER_DAY;expireSocialMemories(victim,w.tick);
  expect(victim.social!.memories).not.toContain(first);
  expect(GRUDGE_RULES['harmed-me']).toMatchObject({days:10,offset:-15,perOther:1});
});

test('a prisoner holds −25 against every colonist; a scarred face costs −15 between acquaintances',()=>{
  const w=medicalCamp(4),[observer,scarred,kind,captive]=w.pawns as [Pawn,Pawn,Pawn,Pawn];
  expect(isDisfigured(scarred)).toBe(false);
  controlledInjury(w,scarred,'nose',500,'cut');
  expect(isDisfigured(scarred)).toBe(true);
  expect(cause(w,observer,scarred,'trait-disfigured')).toMatchObject({value:-15,label:'Défiguré'});
  kind.traits=[...(kind.traits??[]).filter(t=>t!=='kind'),'kind'];
  expect(cause(w,kind,scarred,'trait-disfigured')).toBeUndefined();
  // A wound elsewhere is no disfigurement.
  const plain=w.pawns.find(p=>p.id===observer.id)!;controlledInjury(w,plain,'left-leg',500,'cut');
  expect(isDisfigured(plain)).toBe(false);
  captive.faction='outlaws';delete captive.worldAffiliation259;captive.prisoner=createPrisonerState(w,captive);
  expect(cause(w,captive,observer,'trait-holding-me-prisoner')).toMatchObject({value:-25,label:'Me retient prisonnier'});
  expect(cause(w,observer,captive,'trait-holding-me-prisoner')).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
  // Older worlds keep their opinions.
  Object.assign(w,{schemaVersion:SCHEMA_GRUDGES-1});
  expect(cause(w,captive,observer,'trait-holding-me-prisoner')).toBeUndefined();
  expect(cause(w,observer,scarred,'trait-disfigured')).toBeUndefined();
});

test('BotchedMySurgery: the patient who survives a failed operation remembers the surgeon, saved exactly',()=>{
  let failures=0,successes=0;
  for(let attempt=0;attempt<12&&(failures===0||successes===0);attempt++){
    const f=prisonerSurgeryCamp457('missing-leg'),w=f.world;
    const patient=w.pawns.find(p=>p.id===f.patientId)!,doctor=w.pawns.find(p=>p.id===f.doctorId)!;
    doctor.skills.medicine={level:ARTIFICIAL_PARTS['prosthetic-leg'].medicineSkill,xp:0,dailyXp:0,passion:0};
    w.rng=(w.rng+attempt*7919)>>>0||1;
    for(const c of [{type:'priority',pawnId:doctor.id,work:'doctor',value:1},{type:'surgery-install',pawnId:patient.id,part:'left-leg',implant:'prosthetic-leg'}] as const){
      const r=applyCommand(w,c);expect(r.ok,r.reason).toBe(true);
    }
    const events=w.events.length;
    for(let n=0;n<3000&&patient.surgeryRequest;n++)stepWorld(w);
    expect(patient.surgeryRequest).toBeUndefined();
    const failed=w.events.slice(events).some(e=>/La pose de la prothèse .* a échoué/.test(e.message));
    const botched=grudges(patient,'botched-my-surgery');
    if(failed&&patient.state!=='dead'){
      failures++;
      expect(botched).toMatchObject([{otherId:doctor.id,offset:-20}]);
      expect(cause(w,patient,doctor,'botched-my-surgery')).toMatchObject({value:-20,label:'A raté mon opération'});
      expect(validateWorld(w)).toEqual([]);
      const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
    }else if(!failed){successes++;expect(botched).toEqual([]);}
  }
  expect(failures).toBeGreaterThan(0);
});
