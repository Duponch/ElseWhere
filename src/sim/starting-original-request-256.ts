import {startPlan655} from './scenario-start-655.ts';
import {validScenario655,type Scenario655} from './scenario-model-655.ts';
import {validStartingCandidateDescriptor,type StartingParty,type StartingCandidateDescriptor} from './starting-candidates.ts';
import {equalStartingNameBank,equalStartingNameContext} from './starting-name-bank.ts';
import {equalStartingWorldNames491} from './starting-world-names-491.ts';
import {equalStartingNameEdit515} from './starting-name-edit-515.ts';
import {isClassicScenario436,type ClassicScenario436,type ClassicScenarioSelection436} from './classic-start-436.ts';
/** Current message payload subtype, not a save field or another RPC. Legacy
 * validStartingParty remains exact and rejects this four-key new-path value. */
export type StartingOriginalRequest256 = (StartingParty|{version:1;seed:number;selected:StartingCandidateDescriptor[];scenario436:ClassicScenario436|Scenario655}) & {roster:StartingCandidateDescriptor[]};
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&Reflect.ownKeys(v).every(k=>typeof k==='string'&&Object.getOwnPropertyDescriptor(v,k)?.enumerable===true&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value'));
function descriptors(v:unknown,count:number):v is StartingCandidateDescriptor[]{if(!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||v.length!==count||Reflect.ownKeys(v).length!==count+1)return false;for(let i=0;i<count;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d||!Object.hasOwn(d,'value')||!d.enumerable||!validStartingCandidateDescriptor(d.value))return false;}return new Set(v.map(d=>d.serial)).size===count;}
export const sameStartingCandidate496=(a:StartingCandidateDescriptor,b:StartingCandidateDescriptor)=>a.serial===b.serial&&a.generation===b.generation&&a.birthId496===b.birthId496&&a.birthCounter447===b.birthCounter447&&a.relationsCounter496===b.relationsCounter496&&a.afterGearCounter496===b.afterGearCounter496&&a.afterPossessionsCounter501===b.afterPossessionsCounter501&&JSON.stringify(a.birthGear496)===JSON.stringify(b.birthGear496)&&JSON.stringify(a.possessions501)===JSON.stringify(b.possessions501)&&equalStartingNameContext(a.nameContext,b.nameContext);
const same=(a:StartingCandidateDescriptor,b:StartingCandidateDescriptor)=>sameStartingCandidate496(a,b)&&a.nameOverride===b.nameOverride&&equalStartingNameEdit515(a.nameParts515,b.nameParts515);
export function validStartingOriginalRequest256(value:unknown):value is StartingOriginalRequest256 {
 if(!object(value)||!['version','seed','selected','roster'].every(k=>Object.hasOwn(value,k))||value.version!==1||typeof value.seed!=='number'||!Number.isInteger(value.seed)||value.seed<0||value.seed>0xffffffff)return false;
 const tagged=Object.hasOwn(value,'scenario436'),id=value.scenario436;
 // Schema 655: the player's own scenario travels whole, in the same field.
 if(Reflect.ownKeys(value).length!==(tagged?5:4)||tagged&&!isClassicScenario436(id)&&!validScenario655(id))return false;
 const plan=startPlan655(tagged?id as ClassicScenarioSelection436:'crashlanded');
 if(!descriptors(value.roster,plan.choices)||!descriptors(value.selected,plan.count)||value.roster.some(d=>d.serial>plan.choices))return false;
 const roster=value.roster,captured=roster.filter(d=>d.birthCounter447!==undefined);
 const named=roster.filter(d=>d.nameContext!==undefined);
 if(named.length&&(named.length!==roster.length||!named.every(d=>equalStartingNameBank(d.nameContext!.bank,named[0]!.nameContext!.bank)
  &&(d.birthId496!==undefined||equalStartingWorldNames491(d.nameContext!.worldNames491,named[0]!.nameContext!.worldNames491)))))return false;
 if(captured.length&&(captured.length!==roster.length||new Set(captured.map(d=>d.birthCounter447)).size!==roster.length))return false;
 const owned=roster.filter(d=>d.birthId496!==undefined);
 if(owned.length&&(owned.length!==roster.length||new Set(owned.map(d=>d.birthId496)).size!==roster.length))return false;
 return value.selected.every((d,i)=>same(d,roster[i]!));
}
/** Chooser order is copied at the actual Start gesture; renames/generations
 * of the five unchosen candidates are no longer silently discarded. */
export function startingOriginalRequestFromRoster256(seed:number,roster:readonly StartingCandidateDescriptor[],scenario:ClassicScenarioSelection436='crashlanded'):StartingOriginalRequest256 {
 const ordered=roster.map(d=>({...d})),value={version:1 as const,seed,selected:ordered.slice(0,startPlan655(scenario).count),roster:ordered,...scenario==='crashlanded'?{}:{scenario436:scenario}};
 if(!validStartingOriginalRequest256(value))throw Error('Every chooser entry is required before map creation');return value;
}
