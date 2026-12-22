import type {World} from './types.ts';
import {scenarioRules655} from './scenario-rules-655.ts';

const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const exact=(v:unknown,required:readonly string[],optional:readonly string[]=[]):v is Record<string,unknown>=>plain(v)
 &&required.every(k=>Object.hasOwn(v,k))&&Reflect.ownKeys(v).every(k=>typeof k==='string'&&(required.includes(k)||optional.includes(k))&&Object.getOwnPropertyDescriptor(v,k)?.enumerable===true&&v[k]!==undefined);

/** The map state of a player's scenario, refused below schema 655 and never
 * detached from the scenario that explains each of its entries. */
export function validScenarioMap655(calendar:object,version:number,world:Pick<World,'tick'|'gameProfile'>&Partial<World>):boolean {
 if(!('scenario655'in calendar))return true;
 const value=Object.getOwnPropertyDescriptor(calendar,'scenario655')?.value,rules=scenarioRules655(world);
 if(version<655||!rules)return false;
 const conditions=rules.conditions,creates=rules.creates;
 if(!conditions.length&&!creates.length&&!rules.others.length)return false;
 const has=(c:string)=>(conditions as readonly string[]).includes(c);
 const optional=[...has('ClimateCycle')?['climateOffset']:[],...has('ToxicFallout')?['toxic']:[],...has('Flashstorm')?['storm']:[],...rules.others.length?['peopleFrom']:[]];
 if(!exact(value,['conditions','incidents',...optional]))return false;
 if(rules.others.length&&!int(value.peopleFrom,1,world.nextId))return false;
 if(!Array.isArray(value.conditions)||value.conditions.length!==conditions.length||!conditions.every((c,i)=>(value.conditions as unknown[])[i]===c))return false;
 if(has('ClimateCycle')&&value.climateOffset!==0&&value.climateOffset!==7_200_000)return false;
 const core=world.tick*10,size=(world.width??0)*(world.height??0);
 if(has('ToxicFallout')){
  const toxic=value.toxic;
  if(!exact(toxic,['startCore','endCore','rng','cursor'])||!int(toxic.startCore,0,core)||!int(toxic.endCore,core+1)||!int(toxic.rng,1,0xffffffff)||!int(toxic.cursor,0,size?size-1:undefined))return false;
 }
 if(has('Flashstorm')){
  const storm=value.storm;
  if(!exact(storm,['center','radius','rng','lastCoreTick','nextStrikeCore'])||!exact(storm.center,['x','z'])||!int(storm.center.x)||!int(storm.center.z)||size&&(Number(storm.center.x)>=world.width!||Number(storm.center.z)>=world.height!)
   ||!int(storm.radius,45,60)||!int(storm.rng,1,0xffffffff)||!int(storm.lastCoreTick,0,core)||!int(storm.nextStrikeCore,0,core+800))return false;
 }
 return Array.isArray(value.incidents)&&value.incidents.length===creates.length&&value.incidents.every((clock,i)=>
  exact(clock,['atCore','fired'],['done'])&&typeof clock.atCore==='number'&&Number.isFinite(clock.atCore)&&clock.atCore>=0&&int(clock.fired)
  &&(clock.done===undefined||clock.done===true)&&(creates[i]!.repeat||Number(clock.fired)<=1));
}
