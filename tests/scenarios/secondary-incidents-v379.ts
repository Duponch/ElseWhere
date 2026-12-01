import {applyCommand} from '../../src/sim/engine.ts';
import {secondaryContext,flushSecondaryContext} from '../../src/sim/secondary-site-context.ts';
import {deserializeWorld,serializeWorld} from '../../src/sim/serialization.ts';
import {raidEntries} from '../../src/sim/raid-space.ts';
import {createRaidGroup} from '../../src/sim/raid-spawn.ts';
import type {Command,World} from '../../src/sim/types.ts';
import {readHistoricalSave} from './old-schema.ts';

export function incidentCommand(w:World,c:Command):void {const r=applyCommand(w,c);if(!r.ok)throw Error(r.reason??JSON.stringify(c));}
/** Real crashlanded creation + ordinary finite group transitions. Access,
 * healthy/free actors and eight rations are explicit preparation, no credited
 * production or natural incident. The original V242 engine performed the
 * two local map transitions; the current loader retires that command model. */
const expeditionSave=()=>readHistoricalSave(new URL('../fixtures/legacy-secondary-incidents-242.json.gz',import.meta.url));
export function preparedHistoricalCassandraExpedition(){
  const w=JSON.parse(expeditionSave()) as World;
  return {w,local:secondaryContext(w)!,ids:[...w.secondarySite!.visit!.memberIds],tile:w.secondarySite!.tile};
}
export function preparedCassandraExpedition(){
  const w=deserializeWorld(expeditionSave());
  const site=w.worldMaps!.sites.find(site=>site.kind==='legacy-site')!;
  return {w,local:secondaryContext(w)!,ids:[...site.visit!.memberIds],tile:site.tile};
}

/** Opt-in short UI checkpoint: real raid producer on the secondary map,
 * home displayed and paused by the loader. No natural-roll or UI-trip credit. */
export function preparedSecondaryRaidAlert(){
  const f=preparedCassandraExpedition(),sites=raidEntries(f.local,379,1);
  if(!sites)throw Error('Aucun bord physique admis pour le raid préparé V379.');
  const raid=createRaidGroup(f.local,{count:1,sites,random:{rng:f.local.raids!.rng}});
  if(!raid)throw Error('Le producteur ordinaire refuse le raid préparé V379.');
  flushSecondaryContext(f.w);incidentCommand(f.w,{type:'map-view',mapId:f.w.worldMaps!.rootMapId!});
  return {...f,hostileId:raid.members[0]!,serialized:serializeWorld(f.w),
    notice:'CHECKPOINT PRÉPARÉ V379 : vraie création Cassandra216 et formation/chargement/voyage/entrée CPU exécutés avant navigateur ; un raid secondaire admis par le producteur ordinaire, sans tirage naturel revendiqué. Vue foyer. Le parcours UI doit encore cliquer l’alerte, basculer/centrer et recharger la campagne complète.'};
}

