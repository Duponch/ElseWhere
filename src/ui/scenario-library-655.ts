import {validScenario655,type Scenario655} from '../sim/scenario-model-655';

/** Schema 655: the player's own scenarios, kept by this browser (Core's
 * Scenarios folder), and the file they travel in. A file is parsed as data and
 * refused unless every part, field and value is known; nothing is executed. */
export const SCENARIO_STORAGE_KEY_655='elsewhere-scenarios-655';
export const SCENARIO_FILE_FORMAT_655='elsewhere-scenario',SCENARIO_FILE_VERSION_655=1,SCENARIO_FILE_LIMIT_655=262_144,SCENARIO_LIBRARY_LIMIT_655=200;
export type ScenarioStorage655=Pick<Storage,'getItem'|'setItem'>;
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);

/** One entry per name, in name order; a damaged entry is left out. */
export function readScenarioLibrary655(storage:ScenarioStorage655|undefined):Scenario655[] {
 let raw:string|null|undefined;try{raw=storage?.getItem(SCENARIO_STORAGE_KEY_655);}catch{return [];}
 if(!raw)return [];
 let value:unknown;try{value=JSON.parse(raw);}catch{return [];}
 if(!Array.isArray(value))return [];
 const names=new Set<string>(),out:Scenario655[]=[];
 for(const entry of value.slice(0,SCENARIO_LIBRARY_LIMIT_655))if(validScenario655(entry)&&!names.has(entry.name)){names.add(entry.name);out.push(entry);}
 return out.sort((a,b)=>a.name.localeCompare(b.name,'fr'));
}
/** False when this browser refuses to keep it. */
function write(storage:ScenarioStorage655|undefined,list:readonly Scenario655[]):boolean {
 if(!storage)return false;
 try{storage.setItem(SCENARIO_STORAGE_KEY_655,JSON.stringify(list));return true;}catch{return false;}
}
/** Dialog_ScenarioList_Save: a scenario of the same name is replaced. */
export function saveScenario655(storage:ScenarioStorage655|undefined,scenario:Scenario655):boolean {
 if(!validScenario655(scenario))return false;
 const others=readScenarioLibrary655(storage).filter(entry=>entry.name!==scenario.name);
 return others.length<SCENARIO_LIBRARY_LIMIT_655&&write(storage,[...others,structuredClone(scenario)]);
}
export const deleteScenario655=(storage:ScenarioStorage655|undefined,name:string):boolean=>write(storage,readScenarioLibrary655(storage).filter(entry=>entry.name!==name));

export const encodeScenarioFile655=(scenario:Scenario655):string=>JSON.stringify({format:SCENARIO_FILE_FORMAT_655,version:SCENARIO_FILE_VERSION_655,scenario},null,1);
export function decodeScenarioFile655(text:string):Scenario655 {
 if(text.length>SCENARIO_FILE_LIMIT_655)throw Error('Ce fichier est trop gros pour un scénario.');
 let value:unknown;try{value=JSON.parse(text);}catch{throw Error('Ce fichier n’est pas un scénario : son contenu est illisible.');}
 if(!plain(value)||value.format!==SCENARIO_FILE_FORMAT_655||Object.keys(value).length!==3)throw Error('Ce fichier n’est pas un scénario d’Elsewhere.');
 if(value.version!==SCENARIO_FILE_VERSION_655)throw Error('Ce scénario vient d’une autre version d’Elsewhere.');
 if(!validScenario655(value.scenario))throw Error('Ce scénario contient un élément inconnu ou une valeur impossible : il n’a pas été ajouté.');
 return structuredClone(value.scenario);
}
/** A file name without characters the systems refuse. */
export const scenarioFileName655=(scenario:Pick<Scenario655,'name'>):string=>`${scenario.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w-]+/g,'-').replace(/^-+|-+$/g,'').toLowerCase()||'scenario'}.scenario.json`;
/** Scenario.CopyForEditing, under a free name. */
export function copyScenario655(scenario:Readonly<Scenario655>,taken:readonly string[]):Scenario655 {
 const copy=structuredClone(scenario) as Scenario655;
 for(let n=1;;n++){const suffix=n===1?' (copie)':` (copie ${n})`,name=scenario.name.slice(0,55-suffix.length).trim()+suffix;if(!taken.includes(name)){copy.name=name;return copy;}}
}
