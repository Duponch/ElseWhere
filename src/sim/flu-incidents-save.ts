import {opportunityLimit655} from './scenario-rules-655.ts';
import { FLU_CHECK_INTERVAL,fluFirstCheck382,fluLegacyFirstCheck629 } from './flu-incidents.ts';
import type { World } from './types.ts';

const object=(value:unknown):value is Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const integer=(value:unknown,min:number,max=Number.MAX_SAFE_INTEGER):value is number=>
  Number.isSafeInteger(value)&&Number(value)>=min&&Number(value)<=max;

/** Earlier schemas cannot smuggle in future incidents; every V127
 * Crashlanded profile carries its own strictly prospective disease clock. */
export function validFluIncidents(world:World,version:number):boolean {
  const raw:unknown=world.fluIncidents;
  // Schema 347: the Tutor has no disease comp; the clock is born at its handover.
  if(version<127||!world.gameProfile||world.gameProfile.storyteller==='tutor')return raw===undefined;
  const strict=fluFirstCheck382(world),first=fluLegacyFirstCheck629(world);
  // Schema 646: the storyteller can change in play; past checks only have to fit Randy's first interval.
  const earliest=version>=646?FLU_CHECK_INTERVAL:first;
  if(!object(raw)||Object.keys(raw).length!==(7+Number(Object.hasOwn(raw,'immuneDiseases'))+Number(Object.hasOwn(raw,'animalRng420')))||!Object.keys(raw).every(key=>
    ['profile','rng','nextCheck','checks','fluDraws','episodes','cases',...(version>=207?['immuneDiseases']:[]),...(version>=420?['animalRng420']:[])].includes(key)))return false;
  if(Object.hasOwn(raw,'animalRng420')&&!integer(raw.animalRng420,1,0xffffffff))return false;
  if(Object.hasOwn(raw,'immuneDiseases')){
    const extension=raw.immuneDiseases;
    if(version<207||!object(extension)||Object.keys(extension).length!==5||!Object.keys(extension).every(key=>
      ['adoptedAt','rng','draws','episodes','cases'].includes(key))||!integer(extension.adoptedAt,1,world.tick)
      ||!integer(extension.rng,1,0xffffffff))return false;
    const opportunities=Math.max(0,Math.floor((world.tick-Math.max(earliest,
      Math.ceil(extension.adoptedAt/FLU_CHECK_INTERVAL)*FLU_CHECK_INTERVAL))/FLU_CHECK_INTERVAL)+1);
    if(!integer(extension.draws,0,Math.min(Number(raw.checks),opportunities))
      ||!integer(extension.episodes,0,opportunityLimit655(world,extension.draws))||!integer(extension.cases,extension.episodes)
      ||extension.episodes===0&&extension.cases!==0)return false;
  }
  const next=Math.max(first,(Math.floor(world.tick/FLU_CHECK_INTERVAL)+1)*FLU_CHECK_INTERVAL),nextStrict=Math.max(strict,(Math.floor(world.tick/FLU_CHECK_INTERVAL)+1)*FLU_CHECK_INTERVAL);
  return raw.profile==='cassandra-flu-v1'&&integer(raw.rng,1,0xffffffff)
    &&(raw.nextCheck===next||raw.nextCheck===nextStrict)&&integer(raw.checks,0,Math.max(0,Math.floor((world.tick-earliest)/FLU_CHECK_INTERVAL)+1))
    &&integer(raw.fluDraws,0,Number(raw.checks))&&integer(raw.episodes,0,opportunityLimit655(world,Number(raw.fluDraws)))
    &&integer(raw.cases,Number(raw.episodes));
}
