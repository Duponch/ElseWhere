import {PEMMICAN_SCHEMA_VERSION} from './pemmican-content.ts';
import {BULK_FOOD_RECIPES_551,BULK_FOOD_SCHEMA_551} from './core-bulk-recipes-551.ts';

const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
/** Only domains that own food, permissions, recipes or historical food facts.
 * Terrain, resources, topology and the planet never enter this traversal. */
const DOMAINS=['piles','pawns','structures','jobs','packed','stockpiles','foodPolicies','research','stock','spoiled',
  'group','groupLosses','commercialTrip','civilianPost','visitors','raids','trade','orbital','prisonDepartures',
  'arrivals','startingArrival','podRescues','scout','quests','destroyed','deconstructed','fires','wildlife'] as const;
const TOKENS=new Set(['pemmican','make-pemmican']);
function domainAllowed(value:unknown,tokens:ReadonlySet<string>):boolean {
  if(Array.isArray(value))return value.every(v=>domainAllowed(v,tokens));
  if(!record(value))return true;
  for(const key of Object.keys(value)){
    if(key==='pemmican'&&tokens===TOKENS)return false;
    // Skip before reading: malformed ignored grids can have throwing getters.
    if(['tiles','resources','planet'].includes(key))continue;
    const child=value[key];
    if(['item','food','recipe','project'].includes(key)&&typeof child==='string'&&tokens.has(child))return false;
    if(['allowed','allowedItems','inputs'].includes(key)&&Array.isArray(child)&&child.some(v=>typeof v==='string'&&tokens.has(v)))return false;
    // Archives can contain captured map records; their large immutable grids
    // are unrelated to this catalogue and have their own historical guards.
    if(!domainAllowed(child,tokens))return false;
  }
  return true;
}
export function validPemmicanCatalogueDomains(value:unknown,version:number):boolean {
  try{
    // The same walk also refuses the x4 recipes of schema 551 in older files.
    if(version>=BULK_FOOD_SCHEMA_551||!record(value))return true;
    if(!DOMAINS.every(key=>domainAllowed(value[key],BULK_FOOD_RECIPES_551)))return false;
    return version>=PEMMICAN_SCHEMA_VERSION||DOMAINS.every(key=>domainAllowed(value[key],TOKENS));
  }catch{return false;}
}
/** Original files and incoming checkpoint/delta envelopes are inspected before
 * migration or adoption. Secondary maps retain the original campaign version. */
export function validPemmicanHistoricalTransport(value:unknown,version:number):boolean {
  try{
    if(version>=BULK_FOOD_SCHEMA_551||!record(value))return true;
    const world=record(value.world)?value.world:value;
    if(!validPemmicanCatalogueDomains(world,version))return false;
    if(record(world.secondarySite)&&!validPemmicanCatalogueDomains(world.secondarySite.map,version))return false;
    return world===value||version>=PEMMICAN_SCHEMA_VERSION||domainAllowed(value.piles,TOKENS);
  }catch{return false;}
}
