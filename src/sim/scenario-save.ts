import { isScenarioId,SCENARIOS,SCENARIO_REVISION } from './scenario-definitions.ts';
import {isClassicScenario436} from './classic-start-436.ts';
import {isScenarioSchema655} from './scenario-model-655.ts';

const record=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const coordinate=(value:unknown,limit:number)=>typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<limit;
/** Historical saves have no inferred scenario. A stamp describes creation,
 * never a promise about the population, terrain or stocks of an advanced game. */
export function validScenario(value:unknown,version:number,width:number,height:number):boolean {
  if(value===undefined)return true;
  if(version<80||!record(value)||Object.keys(value).length!==3||!Object.keys(value).every(k=>['id','revision','landing'].includes(k))||!isScenarioId(value.id)||!(value.revision===SCENARIO_REVISION||version>=83&&value.id==='crashlanded'&&value.revision===2||version>=88&&value.id==='crashlanded'&&value.revision===3||version>=89&&value.id==='crashlanded'&&value.revision===4||version>=90&&value.id==='crashlanded'&&value.revision===5||version>=91&&value.id==='crashlanded'&&value.revision===6||version>=105&&value.id==='crashlanded'&&value.revision===7||version>=106&&value.id==='crashlanded'&&value.revision===8||version>=230&&value.id==='crashlanded'&&value.revision===9||version>=231&&value.id==='crashlanded'&&value.revision===10)||!record(value.landing))return false;
  if(width<SCENARIOS[value.id].minSize||height<SCENARIOS[value.id].minSize)return false;
  if(isClassicScenario436(value.id)&&version<436||value.id==='custom'&&!isScenarioSchema655(version))return false;
  if(value.id==='crashlanded'&&version<82)return false;
  const landing=value.landing;
  return Object.keys(landing).length===2&&Object.keys(landing).every(k=>k==='x'||k==='z')&&coordinate(landing.x,width)&&coordinate(landing.z,height);
}
