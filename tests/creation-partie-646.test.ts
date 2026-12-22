import {describe,expect,it,vi} from 'vitest';
import {existsSync,readFileSync} from 'node:fs';
import {newColony629} from './helpers/randy-world-629.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {validGameProfile} from '../src/sim/game-profile-save.ts';
import {
  bigThreatsAllowed646,buildAllowedByDifficulty646,butcherYieldFactor646,creationProfile646,crashlandedProfile,diseasesDisabled646,
  difficultyValues347,introThreatsAllowed646,threatModifiers382,validCreationChoices646,
} from '../src/sim/game-profile.ts';
import {
  CORE_DIFFICULTIES_646,CORE_DIFFICULTY_DEF_646,DIFFICULTY_FIELDS_646,DIFFICULTY_IDS_646,customStartingValues646,reciprocal646,validCustomDifficulty646,
  type CoreDifficulty646,type PresetDifficultyId646,
} from '../src/sim/difficulty-646.ts';
import {manhunterChanceOnDamageFactor348} from '../src/sim/animal-manhunter-revenge-348.ts';
import {questRewardDifficultyFactor611} from '../src/sim/bandit-camp-offer-611.ts';
import {corpseYield} from '../src/sim/corpses.ts';
import {RANDY_CHECK_INTERVAL,advanceRandyMain629} from '../src/sim/randy-main-629.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import {GameSession,SAVE_KEY,PREVIOUS_KEY} from '../src/ui/game-session.ts';
import {COMMITMENT_SAVE_KEYS,NAMED_SAVE_KEYS,AUTO_SAVE_KEYS,parseSaveSlot} from '../src/ui/save-slots.ts';
import {storedSaveMetadata} from '../src/ui/save-storage-codec.ts';
import {SCHEMA_VERSION,TICKS_PER_DAY,type World} from '../src/sim/types.ts';

vi.setConfig({testTimeout:300_000});
const XML='E:/Steam/steamapps/common/RimWorld/Data/Core/Defs/Misc/DifficultyDefs/Difficulties.xml';
const profiled=(difficulty:string,custom?:CoreDifficulty646)=>({gameProfile:{...crashlandedProfile(),difficulty,...custom?{customDifficulty646:custom}:{}}}) as unknown as World;

describe('schema 646: the Core difficulties',()=>{
  it.skipIf(!existsSync(XML))('every preset holds the values of DifficultyDefs.xml (fields absent there keep the Difficulty defaults)',()=>{
    const xml=readFileSync(XML,'utf8');
    for(const id of Object.keys(CORE_DIFFICULTIES_646) as PresetDifficultyId646[]){
      const def=CORE_DIFFICULTY_DEF_646[id],start=xml.indexOf(`<defName>${def}</defName>`);
      expect(start,def).toBeGreaterThan(0);
      const block=xml.slice(start,xml.indexOf('</DifficultyDef>',start));
      for(const field of DIFFICULTY_FIELDS_646){
        const found=new RegExp(`<${field}>([^<]+)</${field}>`).exec(block);
        if(!found)continue;
        const raw=found[1]!.trim(),value=CORE_DIFFICULTIES_646[id][field];
        if(typeof value==='boolean')expect(value,`${def}.${field}`).toBe(raw==='true');
        else expect(value,`${def}.${field}`).toBeCloseTo(Number(raw),6);
      }
    }
  });
  it('offers the six Core levels and Custom, in Core order',()=>{
    expect(DIFFICULTY_IDS_646).toEqual(['peaceful','community-builder','adventure-story','strive-to-survive','blood-and-dust','losing-is-fun','custom']);
    expect(customStartingValues646()).toEqual(CORE_DIFFICULTIES_646['strive-to-survive']);
  });
  it('reads each value from the profile, Custom from its own record',()=>{
    expect(bigThreatsAllowed646(profiled('peaceful'))).toBe(false);
    expect(introThreatsAllowed646(profiled('peaceful'))).toBe(false);
    expect(bigThreatsAllowed646(profiled('losing-is-fun'))).toBe(true);
    expect(manhunterChanceOnDamageFactor348(profiled('peaceful'))).toBe(.25);
    expect(manhunterChanceOnDamageFactor348(profiled('blood-and-dust'))).toBe(1);
    expect(butcherYieldFactor646(profiled('losing-is-fun'))).toBe(.8);
    expect(threatModifiers382(profiled('adventure-story'))).toBeUndefined();
    expect(threatModifiers382(profiled('losing-is-fun'))).toMatchObject({threatScale:2.2,adaptationEffectFactor:.4});
    const custom={...customStartingValues646(),diseaseIntervalFactor:100,allowTurrets:false,threatScale:3,questRewardValueFactor:2};
    expect(diseasesDisabled646(profiled('custom',custom))).toBe(true);
    expect(diseasesDisabled646(profiled('peaceful'))).toBe(false);
    expect(buildAllowedByDifficulty646(profiled('custom',custom),'mini-turret')).toBe(false);
    expect(buildAllowedByDifficulty646(profiled('custom',custom),'mortar')).toBe(true);
    expect(buildAllowedByDifficulty646(profiled('custom',custom),'wall')).toBe(true);
    // EffectiveQuestRewardValueFactor = 1 / clamp(threatScale, .3, 10) x questRewardValueFactor.
    expect(questRewardDifficultyFactor611(profiled('custom',custom) as never)).toBeCloseTo(2/3,5);
    expect(questRewardDifficultyFactor611(profiled('peaceful') as never)).toBeCloseTo(1/.3,4);
    expect(difficultyValues347({} as World)).toBeUndefined();
  });
  it('multiplies meat and leather before the stat curve (StatPart_Difficulty_ButcherYield)',()=>{
    const w=newColony629('cassandra'),corpse=w.piles.find(p=>p.corpse);
    if(!corpse)return;
    const full=corpseYield(corpse),half=corpseYield(corpse,.5);
    expect(half.meat).toBeLessThan(full.meat);expect(half.leather).toBeLessThanOrEqual(full.leather);
  });
  it('validates a Custom record strictly and shows the disease slider as Core does',()=>{
    expect(validCustomDifficulty646(customStartingValues646())).toBe(true);
    expect(validCustomDifficulty646({...customStartingValues646(),extra:1})).toBe(false);
    expect(validCustomDifficulty646({...customStartingValues646(),threatScale:6})).toBe(false);
    expect(validCustomDifficulty646({...customStartingValues646(),allowTraps:1})).toBe(false);
    const {threatScale:_drop,...missing}=customStartingValues646();expect(validCustomDifficulty646(missing)).toBe(false);
    expect(reciprocal646(0,100)).toBe(1000);expect(reciprocal646(1000,100)).toBe(0);expect(reciprocal646(2,100)).toBe(.5);
    expect(validCreationChoices646({difficulty:'peaceful',commitment:true})).toBe(true);
    expect(validCreationChoices646({difficulty:'custom'})).toBe(false);
    expect(validCreationChoices646({difficulty:'peaceful',custom:customStartingValues646()})).toBe(false);
    expect(validCreationChoices646({difficulty:'peaceful',commitment:false})).toBe(false);
    expect(creationProfile646('phoebe',{difficulty:'custom',custom:customStartingValues646(),commitment:true})).toEqual({
      ...crashlandedProfile(),storyteller:'phoebe-partial',difficulty:'custom',saveMode:'commitment',customDifficulty646:customStartingValues646()});
  });
});

describe('schema 646: the difficulty changed in game (Page_SelectStorytellerInGame)',()=>{
  it('changes the difficulty through the real command, survives a reload and replays identically',()=>{
    const w=newColony629('cassandra');
    expect(w.schemaVersion).toBe(SCHEMA_VERSION);
    expect(applyCommand(w,{type:'set-difficulty-646',difficulty:'peaceful'})).toEqual({ok:true});
    expect(w.gameProfile?.difficulty).toBe('peaceful');expect(bigThreatsAllowed646(w)).toBe(false);
    const custom={...customStartingValues646(),cropYieldFactor:2,allowTraps:false};
    expect(applyCommand(w,{type:'set-difficulty-646',difficulty:'custom',custom})).toEqual({ok:true});
    expect(w.gameProfile?.customDifficulty646).toEqual(custom);expect(w.gameProfile?.customDifficulty646).not.toBe(custom);
    // A designation of a trap is now refused (Designator_Build and AllowedToBuild).
    const refused=applyCommand(w,{type:'designate',kind:'spike-trap',x:5,z:5} as never);
    expect(refused.ok).toBe(false);expect(refused.reason).toContain('difficulté');
    const reloaded=deserializeWorld(serializeWorld(w));
    expect(reloaded.gameProfile).toEqual(w.gameProfile);
    const a=deserializeWorld(serializeWorld(w)),b=deserializeWorld(serializeWorld(w));
    stepWorld(a,300);stepWorld(b,300);
    expect(serializeWorld(a)).toBe(serializeWorld(b));
    expect(applyCommand(w,{type:'set-difficulty-646',difficulty:'adventure-story'})).toEqual({ok:true});
    expect(w.gameProfile).toEqual({...crashlandedProfile()});
  });
  it('refuses an invalid choice without touching the profile',()=>{
    const w=newColony629('cassandra'),before=structuredClone(w.gameProfile);
    for(const command of [{type:'set-difficulty-646',difficulty:'custom'},{type:'set-difficulty-646',difficulty:'hard'},
      {type:'set-difficulty-646',difficulty:'peaceful',custom:customStartingValues646()},{type:'set-difficulty-646',difficulty:'custom',custom:{...customStartingValues646(),threatScale:-1}},
      {type:'set-difficulty-646',difficulty:'peaceful',extra:true}])
      expect(applyCommand(w,command as never).ok).toBe(false);
    expect(w.gameProfile).toEqual(before);
  });
  it('refuses its new values in a save of schema 645, which migrates neutrally',()=>{
    const w=newColony629('cassandra');
    // A save of schema 645 migrates neutrally, then plays with today's rules (the difficulty can change).
    const old=deserializeWorld(asOldSchema(serializeWorld(w),645));
    expect(old.schemaVersion).toBe(SCHEMA_VERSION);expect(old.gameProfile).toEqual(crashlandedProfile());
    expect(applyCommand(old,{type:'set-difficulty-646',difficulty:'peaceful'}).ok).toBe(true);
    applyCommand(w,{type:'set-difficulty-646',difficulty:'custom',custom:customStartingValues646()});
    w.gameProfile!.saveMode='commitment';
    const json=serializeWorld(w);
    // The neutral migration strips them; written raw at 645 they are rejected.
    expect(deserializeWorld(asOldSchema(json,645)).gameProfile).toEqual(crashlandedProfile());
    for(const patch of [{difficulty:'peaceful'},{saveMode:'commitment'},{difficulty:'custom',customDifficulty646:customStartingValues646()}]){
      const raw=JSON.parse(asOldSchema(json,645)) as {gameProfile:Record<string,unknown>};
      Object.assign(raw.gameProfile,patch);
      expect(()=>deserializeWorld(JSON.stringify(raw)),JSON.stringify(patch)).toThrow();
    }
    expect(validGameProfile({...crashlandedProfile(),difficulty:'peaceful',saveMode:'commitment'},646,{id:'crashlanded'})).toBe(true);
    expect(validGameProfile({...crashlandedProfile(),storyteller:'phoebe-partial',difficulty:'losing-is-fun'},646,{id:'crashlanded'})).toBe(true);
    expect(validGameProfile({...crashlandedProfile(),difficulty:'custom'},646,{id:'crashlanded'})).toBe(false);
    expect(validGameProfile({...crashlandedProfile(),difficulty:'peaceful',customDifficulty646:customStartingValues646()},646,{id:'crashlanded'})).toBe(false);
  });
});

describe('schema 646: no big threat without allowBigThreats',()=>{
  /** The Randy comp alone, interval after interval (see randy-main-629.test.ts). */
  function play(w:World,days:number):number[] {
    let guard=0;while(!w.pawns.some(isColonist)&&guard++<40)stepWorld(w,50);
    const end=w.tick+days*TICKS_PER_DAY;
    for(let tick=Math.floor(w.tick/RANDY_CHECK_INTERVAL)*RANDY_CHECK_INTERVAL+RANDY_CHECK_INTERVAL;tick<=end;tick+=RANDY_CHECK_INTERVAL){w.tick=tick;advanceRandyMain629(w);}
    return [...w.randyMain629!.fired];
  }
  it('Randy draws another category in place of a big threat under Peaceful',()=>{
    const calm=newColony629('randy');
    expect(applyCommand(calm,{type:'set-difficulty-646',difficulty:'peaceful'}).ok).toBe(true);
    const fired=play(calm,60);
    expect(fired[1]).toBe(0);
    expect(fired.reduce((a,b)=>a+b,0)).toBeGreaterThan(0);
    const usual=play(newColony629('randy'),60);
    expect(usual[1]).toBeGreaterThan(0);
  },300_000);
});

describe('schema 646: Commitment mode (Core permadeath)',()=>{
  const save=(commitment:boolean,tick=0)=>JSON.stringify({tick,width:10,height:10,schemaVersion:646,gameProfile:{revision:1,saveMode:commitment?'commitment':'reloadable'}});
  function fixture(commitment:boolean){
    const data=new Map<string,string>([[SAVE_KEY,'manual'],[PREVIOUS_KEY,'older']]);
    const storage={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);},removeItem:(key:string)=>{data.delete(key);}};
    let tick=0;
    const client={init:vi.fn(async()=>{}),load:vi.fn(async(_data:string)=>{}),save:vi.fn(async()=>save(commitment,tick))};
    const session=new GameSession(client,()=>storage,vi.fn(async()=>{}));
    return {data,client,session,advance:(n:number)=>{tick+=n;},mode:(next:boolean)=>{commitment=next;}};
  }
  it('keeps one slot, rewritten by every save, autosave and departure; no copy, export or rewind',async()=>{
    const f=fixture(true);
    await f.session.createConfirmedDraft(async()=>{});
    expect(storedSaveMetadata(save(true))?.commitment).toBe(true);
    await f.session.save();
    const slot=f.session.commitmentSlot!;
    expect(slot).toBe(COMMITMENT_SAVE_KEYS[0]);expect(f.data.get(SAVE_KEY)).toBe('manual');
    expect(JSON.parse(parseSaveSlot(f.data.get(slot)!).data).tick).toBe(0);
    f.advance(600);await f.session.autosave();
    expect(JSON.parse(parseSaveSlot(f.data.get(slot)!).data).tick).toBe(600);
    expect(AUTO_SAVE_KEYS.some(key=>f.data.has(key))).toBe(false);
    await expect(f.session.saveNamed('copie')).rejects.toThrow('Engagement');
    expect(NAMED_SAVE_KEYS.some(key=>f.data.has(key))).toBe(false);
    await expect(f.session.exportSave()).rejects.toThrow('Engagement');
    await expect(f.session.load(slot)).rejects.toThrow('Engagement');
    expect(f.session.saves()[0]).toMatchObject({key:slot,kind:'commitment'});
    // Leaving for another game writes the latest state into the slot, not into the recovery copy.
    f.advance(600);await f.session.load(SAVE_KEY);f.mode(false);
    expect(f.data.get(PREVIOUS_KEY)).toBe('older');
    expect(JSON.parse(parseSaveSlot(f.data.get(slot)!).data).tick).toBe(1200);
    // Reopening it binds it again: the next save replaces the same slot.
    await f.session.load(slot);f.mode(true);f.advance(600);await f.session.save();
    expect(f.session.commitmentSlot).toBe(slot);expect(JSON.parse(parseSaveSlot(f.data.get(slot)!).data).tick).toBe(1800);
    expect(COMMITMENT_SAVE_KEYS.filter(key=>f.data.has(key))).toEqual([slot]);
  });
  it('leaves a reloadable game as before',async()=>{
    const f=fixture(false);
    await f.session.createConfirmedDraft(async()=>{});await f.session.save();
    expect(f.data.get(SAVE_KEY)).toBe(save(false));expect(f.session.commitmentSlot).toBeNull();
    await expect(f.session.exportSave()).resolves.toBe(save(false));
  });
});

describe('schema 646: the choices of Page_SelectStoryteller at creation',()=>{
  it('creates a Phoebe game in Peaceful and Commitment through the real creation factory, and refuses a bad choice',async()=>{
    const {createStartingCandidateRoster}=await import('../src/sim/starting-candidates.ts');
    const {startingOriginalRequestFromRoster256}=await import('../src/sim/starting-original-request-256.ts');
    const {createGeographicNewGame256}=await import('../src/sim/geographic-new-game-256.ts');
    const {defaultWorldGenerationSettings}=await import('../src/sim/world-generation-settings.ts');
    const {generateGeographicWorldDraft256}=await import('../src/sim/world-geographic-draft.ts');
    const {captureGeneratedGeography256}=await import('../src/sim/world-geography-owner-256.ts');
    const {ACTUAL_SHRINES_750_256}=await import('../src/sim/ancient-temple-orchestration-256.ts');
    const drain=<T,>(iterator:Generator<unknown,T,void>):T=>{let next=iterator.next();while(!next.done)next=iterator.next();return next.value;};
    const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
    const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'QA646'}));
    const geography=captureGeneratedGeography256(draft);
    const selection=startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017));
    const input={draft,geography,tile:27029,size:200 as const,scenario:'crashlanded' as const,startingParty:selection,startQuests:true as const};
    expect(()=>drain(createGeographicNewGame256({...input,choices646:{difficulty:'custom'} as never},{shrines750:ACTUAL_SHRINES_750_256}))).toThrow('difficulty');
    const w=drain(createGeographicNewGame256({...input,storyteller:'phoebe',choices646:{difficulty:'peaceful',commitment:true}},{shrines750:ACTUAL_SHRINES_750_256}));
    expect(w.gameProfile).toEqual({...crashlandedProfile(),storyteller:'phoebe-partial',difficulty:'peaceful',saveMode:'commitment'});
    const json=serializeWorld(w);
    expect(storedSaveMetadata(json)?.commitment).toBe(true);
    expect(deserializeWorld(json).gameProfile).toEqual(w.gameProfile);
  });
});
