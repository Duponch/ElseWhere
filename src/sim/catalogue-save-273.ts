import {ARCHOTECH_ITEMS_411} from './archotech-parts-411.ts';
import {ULTRATECH_ARTIFACT_ITEMS_411} from './ultratech-artifacts-411.ts';
import {RESURRECTION_SERUM_417} from './resurrection-content-417.ts';
import {PULSER_ITEMS_405} from './psychic-pulser-content-405.ts';
import {MEDICAL_ITEMS_405,MEDICAL_RECIPES_405} from './medical-parts-405.ts';
import {isSchema273OrLater} from './schema-compatibility-257.ts';
import {PROSTHETIC_ITEMS_273,PROSTHETIC_RECIPES_273,BIONIC_ITEMS_383,BIONIC_RECIPES_383} from './prosthetic-content-273.ts';

/** Prospective family fence visits actual owners/catalogues, never terrain. */
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const TOKENS=new Set<string>([...PROSTHETIC_ITEMS_273,...PROSTHETIC_RECIPES_273,'prosthesis','unfinished-prosthetic','prostheticWork273','prosthetics','removeArtificial273','surgery-remove-prosthetic']);
const BIONIC_TOKENS383=new Set<string>([...BIONIC_ITEMS_383,...BIONIC_RECIPES_383,'bionics']);
const MEDICAL_TOKENS_405=new Set<string>([...MEDICAL_ITEMS_405,...MEDICAL_RECIPES_405,'harvest405','surgery-harvest',...PULSER_ITEMS_405,'use-pulser','artifact']);
const FUTURE_IMPLANT_418=new Set<string>(['death-acidifier']);
const FUTURE_RESURRECTION_417=new Set<string>([RESURRECTION_SERUM_417,'resurrect-417','resurrection417',...FUTURE_IMPLANT_418]);
const ULTRATECH_TOKENS_411=new Set<string>([...ULTRATECH_ARTIFACT_ITEMS_411,...ARCHOTECH_ITEMS_411,'use-artifact411',...FUTURE_RESURRECTION_417]);
const FUTURE_MEDICAL_405=new Set([...MEDICAL_TOKENS_405,...ULTRATECH_TOKENS_411]);
const ALL_TOKENS=new Set([...TOKENS,...BIONIC_TOKENS383,...FUTURE_MEDICAL_405]);
const FUTURE_BIONICS=new Set([...BIONIC_TOKENS383,...FUTURE_MEDICAL_405]);
const DOMAINS=['piles','pawns','structures','jobs','packed','stockpiles','research','spoiled','destroyed','deconstructed',
 'apparelPolicies','group','groupLosses','worldGroups','worldPawns','commercialTrip','civilianPost','visitors','raids',
 'trade','orbital','prisonDepartures','arrivals','startingArrival','podRescues','scout','quests','wildlife','fires','bombWaves','campaignMap'] as const;
function historical(v:unknown,tokens:Set<string>):boolean {
 if(Array.isArray(v))return v.every(x=>historical(x,tokens));
 if(!record(v))return true;
 for(const key of Object.keys(v)){
  if(tokens.has(key))return false;
  if(key==='tiles'||key==='planet'||key==='resources')continue;
  const child=v[key];
  if(['kind','item','food','recipe','tool','project','implant','removeArtificial273','harvest405','action'].includes(key)&&typeof child==='string'&&tokens.has(child))return false;
  if(['allowed','allowedItems','inputs'].includes(key)&&Array.isArray(child)&&child.some(x=>typeof x==='string'&&tokens.has(x)))return false;
  if(!historical(child,tokens))return false;
 }
 return true;
}
export function validProstheticCatalogueDomains273(value:unknown,version:number):boolean {
 try{
  if(isSchema273OrLater(version)&&version>=418)return true;
  if(!Number.isSafeInteger(version)||version<1||version>275&&!isSchema273OrLater(version))return false;
  const tokens=version>=417?FUTURE_IMPLANT_418:version>=411?FUTURE_RESURRECTION_417:version>=405?ULTRATECH_TOKENS_411:version>=383?FUTURE_MEDICAL_405:isSchema273OrLater(version)?FUTURE_BIONICS:ALL_TOKENS;
  return !record(value)||DOMAINS.every(k=>historical(value[k],tokens));
 }catch{return false;}
}
/** File, full/checkpoint and delta boundaries include retained/off-map owners. */
export function validProstheticHistoricalTransport273(value:unknown,version:number):boolean {
 try{
  if(isSchema273OrLater(version)&&version>=418)return true;
  if(!Number.isSafeInteger(version)||version<1||version>275&&!isSchema273OrLater(version))return false;
  const tokens=version>=417?FUTURE_IMPLANT_418:version>=411?FUTURE_RESURRECTION_417:version>=405?ULTRATECH_TOKENS_411:version>=383?FUTURE_MEDICAL_405:isSchema273OrLater(version)?FUTURE_BIONICS:ALL_TOKENS;
  if(!record(value))return true;
  const w=record(value.world)?value.world:value;
  if(!validProstheticCatalogueDomains273(w,version))return false;
  if(record(w.secondarySite)&&!validProstheticCatalogueDomains273(w.secondarySite.map,version))return false;
  if(record(w.worldMaps)&&Array.isArray(w.worldMaps.sites)&&!w.worldMaps.sites.every(site=>!record(site)||validProstheticCatalogueDomains273(site.map,version)))return false;
  return w===value||historical(value.piles,tokens)&&historical(value.structures,tokens)&&historical(value.pawns,tokens)&&historical(value.jobs,tokens);
 }catch{return false;}
}
