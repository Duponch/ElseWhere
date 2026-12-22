import {isSchema263OrLater} from '../sim/schema-compatibility-257.ts';
import {isClassicScenario436} from './classic-start-436.ts';
import {isScenarioSchema655,validScenario655} from './scenario-model-655.ts';
import {validTutorialLessonsShape349,validateTutorialLessons349} from './tutorial-lessons-state-349.ts';
import type { World } from './types.ts';
import {isDifficultySchema646,isDifficultyId646,validCustomDifficulty646} from './difficulty-646.ts';

const record=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const dataKeys=(v:Record<string,unknown>,required:readonly string[],optional:readonly string[]=[]):boolean=>
  required.every(k=>Object.hasOwn(v,k))&&Reflect.ownKeys(v).every(k=>typeof k==='string'&&(required.includes(k)||optional.includes(k))&&Object.getOwnPropertyDescriptor(v,k)!.enumerable===true&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value'));
const coreTick=(v:unknown):boolean=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
/** Schema 347 tutorial record: Core ticks only, each mark at most once;
 * `ended` says whether the ChooseStoryteller handover happened. */
export function validTutorialState347(value:unknown,ended:boolean,tick?:number,version?:number):boolean {
  // Schema 349: the lessons' record (only a tutorial created at 349 has it).
  const lessons=version!==undefined&&version>=349?['lessons349']:[];
  if(!record(value)||!dataKeys(value,['revision'],['potatoesAtCore','steelLumpAtCore','raidAtCore','endedAtCore',...lessons])||value.revision!==1)return false;
  if(Object.hasOwn(value,'lessons349')&&!validTutorialLessonsShape349(value.lessons349,Object.hasOwn(value,'endedAtCore')))return false;
  const limit=tick===undefined?Number.MAX_SAFE_INTEGER:tick*10+9;
  for(const key of ['potatoesAtCore','steelLumpAtCore','raidAtCore','endedAtCore'] as const)if(Object.hasOwn(value,key)&&(!coreTick(value[key])||Number(value[key])>limit))return false;
  return ended===Object.hasOwn(value,'endedAtCore');
}
/** Do not infer current choices from an old scenario's name or possessions. */
export function validGameProfile(value:unknown,version:number,scenario:unknown,expedition=false,nonStartingSettlement=false,tick?:number):boolean {
  // Schema 655: 'custom' is the stamp of a game whose profile holds its scenario.
  const custom655=record(scenario)&&isScenarioSchema655(version)&&scenario.id==='custom';
  const classic=custom655||record(scenario)&&version>=436&&isClassicScenario436(scenario.id);
  if(value===undefined)return !classic&&(!record(scenario)||scenario.id!=='crashlanded');
  // The campaign difficulty is shared. A true later geographic settlement has
  // no replayed arrival scenario; its actual birth/registry supplies this fact.
  const later=version>=259&&nonStartingSettlement&&scenario===undefined;
  if(version<82||!record(value)||!(expedition&&version>=240)&&!later&&!classic&&(!record(scenario)||scenario.id!=='crashlanded'))return false;
  // Schema 646: the Commitment mode (GameInfo.permadeathMode), never for the tutorial.
  const schema646=isDifficultySchema646(version);
  if(value.revision!==1||!(value.saveMode==='reloadable'||schema646&&value.saveMode==='commitment'&&!Object.hasOwn(value,'tutorial347'))||version<347&&Object.hasOwn(value,'tutorial347'))return false;
  // Schema 347: the Core tutorial profile, then the same game after its
  // handover to Cassandra. Older saves only ever had the normal profile.
  if(version>=347&&Object.hasOwn(value,'tutorial347')){
    if(classic)return false;
    // Schema 646: after the handover the storyteller and difficulty may be changed in game.
    const custom=schema646&&value.difficulty==='custom';
    if(!dataKeys(value,['revision','storyteller','difficulty','saveMode','tutorial347',...custom?['customDifficulty646']:[]]))return false;
    const tutor=value.storyteller==='tutor'&&value.difficulty==='community-builder',handed=schema646?
      (value.storyteller==='cassandra-partial'||value.storyteller==='phoebe-partial'||value.storyteller==='randy-partial')&&isDifficultyId646(value.difficulty)&&(!custom||validCustomDifficulty646(value.customDifficulty646)):
      value.storyteller==='cassandra-partial'&&value.difficulty==='adventure-story';
    return (tutor||handed)&&validTutorialState347(value.tutorial347,handed,tick,version);
  }
  // Schema 646: every Core difficulty, Custom with its whole value record.
  if(schema646){
    const custom=value.difficulty==='custom',held=Object.hasOwn(value,'scenario655');
    // Every map of the campaign shares the profile; only the start map has the stamp.
    if(custom655?!held:held&&!(isScenarioSchema655(version)&&(expedition||later)))return false;
    if(held&&!validScenario655(value.scenario655))return false;
    return dataKeys(value,['revision','storyteller','difficulty','saveMode',...custom?['customDifficulty646']:[],...held?['scenario655']:[]])&&
      (value.storyteller==='cassandra-partial'||value.storyteller==='phoebe-partial'||value.storyteller==='randy-partial')&&isDifficultyId646(value.difficulty)&&(!custom||validCustomDifficulty646(value.customDifficulty646));
  }
  return Object.keys(value).length===4&&Object.keys(value).every(k=>['revision','storyteller','difficulty','saveMode'].includes(k))&&
    (version>=382?(value.storyteller==='cassandra-partial'||value.storyteller==='phoebe-partial'||version>=629&&value.storyteller==='randy-partial')&&(value.difficulty==='adventure-story'||value.difficulty==='community-builder'||value.difficulty==='strive-to-survive'):value.storyteller==='cassandra-partial'&&value.difficulty==='adventure-story');
}
export function validateGameProfile(world:World,temporaryTarget263=false):string[] {
  if(temporaryTarget263&&isSchema263OrLater(Number(world.schemaVersion)))return [];
  if(!world.gameProfile||world.expeditionSite&&world.schemaVersion>=240)return [];
  const tutorial=world.gameProfile.tutorial347;
  if(tutorial&&!validTutorialState347(tutorial,world.gameProfile.storyteller!=='tutor',world.tick,Number(world.schemaVersion)))return ['Invalid or future tutorial record.'];
  if(tutorial){const lessons=validateTutorialLessons349(world);if(lessons.length)return lessons;}
  // The Tutor has no storyteller comps: no calendar of its incidents exists
  // before the handover (the raid calendar stays, silent, for the tutor raid).
  if(world.gameProfile.storyteller==='tutor'&&(['fluIncidents','miscIncidents','smallIncidents','visitors','quests','podRescues'] as const).some(k=>world[k]!==undefined))return ['The Tutor storyteller has no incident calendar.'];
  return world.arrivals!==undefined||world.heatwaves!==undefined||world.raids?.profile!=='cassandra-raids-v1'?['Core creation profile must retain its own incident calendar.']:[];
}
