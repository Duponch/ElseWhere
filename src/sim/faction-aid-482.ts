import {activeThreat,hostileTo,playerCombatFaction} from './affiliation.ts';
import {createAssistGroup482} from './assist-colony-482.ts';
import {backgroundSkillRefusal} from './colonist-backgrounds.ts';
import {actualConsoleHome298,settledConsoleContact298} from './console-service-298.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {factionCommsAtContact298} from './faction-comms-298.ts';
import {factionCommsTask298,type FactionCommsCommand298} from './faction-comms-state-298.ts';
import {visitorRandom} from './visitor-state.ts';
import {climateTick,geographicLongitudeOffsetCore256,geographicSeasonTemperature256,seasonTemperature,siteClimateDefinition} from './site-climate.ts';
import {sleepingTempleMech256} from './temple-mech-duty-256.ts';
import {WORLD_FACTION_DEFINITIONS_256,WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import {worldGoodwillChange274,worldNaturalGoodwill274} from './world-diplomacy-274.ts';
import type {WorldFactionRegistry256} from './world-faction-state.ts';
import type {CommandResult,World} from './types.ts';

export type MilitaryAidCommand482=Extract<FactionCommsCommand298,{type:'request-military-aid'}>;
export const MILITARY_AID_COOLDOWN_CORE_482=60000;
export interface MilitaryAidOffer482 {
 cost:number;quote?:string;reason?:string;cannotArrive?:true;
 /** Actual represented factions whose active threats will not be fought. */
 mutualEnemies:{id:number;name:string}[];
}
const relation=(r:WorldFactionRegistry256,a:number,b:number)=>r.relations.find(q=>q.aId===Math.min(a,b)&&q.bId===Math.max(a,b));
const hostile=(r:WorldFactionRegistry256,a:number,b:number)=>a!==b&&relation(r,a,b)?.kind==='hostile';
const visible=(w:World,p:{x:number;z:number})=>!w.tiles[p.z*w.width+p.x]?.fogged;

/** Core MapTemperature.SeasonalTemp excludes weather and the daily cycle.
 * Historical nongeographic maps keep their existing local climate model. */
export function seasonalTemperature(w:World):number {
 if(!w.climate)return 21;
 const definition=siteClimateDefinition(w),civil=climateTick(w);
 return w.climate.revision===4?geographicSeasonTemperature256(definition,civil*10-geographicLongitudeOffsetCore256(definition.longitude)+effectiveCore297(w)-w.tick*10):seasonTemperature(definition.latitude,definition.meanTemperature,civil);
}
/** Native neutral Lords and AssistColony inherit CanBlockHostileVisitors=true.
 * Other unrepresented Lord types remain an explicit local-model limitation. */
function blockingVisitors(w:World,r:WorldFactionRegistry256,factionId:number):boolean {
 const blocks=(id:number|null|undefined)=>id!=null&&id!==factionId&&id!==r.playerFactionId&&hostile(r,id,factionId)&&!hostile(r,id,r.playerFactionId);
 for(const group of w.visitors?.groups??[]){
  if(w.pawns.some(p=>group.members.includes(p.id)&&!p.health?.death&&p.state!=='dead'&&!p.prisoner&&blocks(p.worldAffiliation259?.factionId)))return true;
 }
 for(const group of w.assistColony482?.groups??[]){
  if(blocks(group.factionId)&&w.pawns.some(p=>group.members.includes(p.id)&&!p.health?.death&&p.state!=='dead'&&!p.prisoner))return true;
 }
 return false;
}
/** Same faction-instance diplomacy as combat. Captives, sleeping,
 * downed and fogged actors do not contribute a mutual-enemy warning.
 * The local threat catalogs are used; unsupported Core attack targets are
 * not fabricated merely to decorate the dialog. */
function mutualEnemyFactions(w:World,r:WorldFactionRegistry256,ally:number):{id:number;name:string}[] {
 const ids=new Set<number>(),add=(id:number|null|undefined)=>{if(id!=null&&!hostile(r,id,ally))ids.add(id);};
 for(const p of w.pawns)if(activeThreat(p)&&!p.health?.death&&!p.prisoner&&visible(w,p)&&hostileTo(p,playerCombatFaction,w))add(p.worldAffiliation259?.factionId);
 for(const m of w.mechanoids??[])if(m.state!=='dead'&&m.state!=='downed'&&!m.health?.death&&!sleepingTempleMech256(m)&&visible(w,m)&&m.worldFaction259&&hostile(r,m.worldFaction259.factionId,r.playerFactionId))add(m.worldFaction259.factionId);
 return r.factions.filter(f=>ids.has(f.id)).map(f=>({id:f.id,name:f.name}));
}
/** Cheap UI consent only. In particular this never calls the complete console
 * physical/reservation reader or group generation on the presentation path. */
export function readMilitaryAid482(w:World,pawnId:number,factionId:number,consoleId:number):MilitaryAidOffer482 {
 const fail=(reason:string,cost=25,extra:Partial<MilitaryAidOffer482>={}):MilitaryAidOffer482=>({cost,mutualEnemies:[],reason,...extra});
 if(w.schemaVersion<482)return fail('Ce contrat de renforts n’est pas disponible.');
 const p=w.pawns.find(p=>p.id===pawnId),task=p&&factionCommsTask298(p),r=w.worldFactions,faction=r?.factions.find(f=>f.id===factionId);
 if(!p||!task||task.factionId!==factionId||task.consoleId!==consoleId||!settledConsoleContact298(w,p,task))return fail('Le négociateur doit être réellement prêt à cette console.');
 const social=backgroundSkillRefusal(p,'social');if(social)return fail(social);
 if(!r||!faction||faction.id===r.playerFactionId||faction.hidden||faction.lifecycle259?.temporary||faction.lifecycle259?.defeated||!WORLD_FACTION_DEFINITIONS_256[faction.def]?.humanlike)return fail('Cette faction ne peut pas fournir de renforts.');
 const rel=relation(r,factionId,r.playerFactionId),natural=worldNaturalGoodwill274(faction),change=rel&&natural!==undefined?worldGoodwillChange274(rel.goodwill,rel.kind,natural,-25):undefined;
 if(!rel||!change)return fail('La relation diplomatique réelle est indisponible.');
 const cost=-change.adjustedGain;
 if(rel.kind!=='ally')return fail('Une alliance est nécessaire.',cost);
 // The admitted human Core factions inherit -40..45; ExpandedBy(-4) shrinks it.
 const temperature=seasonalTemperature(w);if(temperature< -36||temperature>41)return fail('La température saisonnière empêche leur arrivée.',cost);
 const now=effectiveCore297(w),last=faction.lastMilitaryAidRequestCore482;
 if(last!==undefined&&last+MILITARY_AID_COOLDOWN_CORE_482>now)return fail(`Nouvelle demande possible dans ${Math.ceil((last+MILITARY_AID_COOLDOWN_CORE_482-now)/2500)} heures.`,cost);
 if(blockingVisitors(w,r,factionId))return fail('Des visiteurs hostiles à cette faction sont présents.',cost);
 if(WORLD_FACTION_TECH_LEVEL_259[faction.def]<4)return fail('Leurs combattants ne peuvent pas arriver à temps.',cost,{cannotArrive:true});
 const mutualEnemies=mutualEnemyFactions(w,r,factionId);
 const quote=JSON.stringify(['military-aid482',w.seed,task.mapId,pawnId,factionId,consoleId,task.startedAtCore,rel.goodwill,rel.kind,last??null,cost,mutualEnemies.map(f=>f.id)]);
 return {cost,quote,mutualEnemies};
}
/** Core charges diplomacy before the incident attempt and keeps the daily
 * deadline even if the arrival fails. An accepted call is therefore an applied
 * command in both cases; affected counts the successfully admitted group. */
export function applyMilitaryAid482(w:World,command:MilitaryAidCommand482):CommandResult {
 const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
 const offer=readMilitaryAid482(w,command.pawnId,command.factionId,command.consoleId);
 if(!offer.quote||offer.quote!==command.quote)return fail(offer.reason??'La situation a changé. Vérifiez de nouveau la demande de renforts.');
 const p=w.pawns.find(p=>p.id===command.pawnId),home=actualConsoleHome298(w);
 if(!p||!home||!factionCommsAtContact298(w,p,command.factionId,command.consoleId))return fail('Le contact réel de communication n’est plus admissible.');
 const r=home.root.worldFactions,faction=r?.factions.find(f=>f.id===command.factionId),rel=r&&relation(r,command.factionId,r.playerFactionId),natural=faction&&worldNaturalGoodwill274(faction),change=rel&&natural!==undefined?worldGoodwillChange274(rel.goodwill,rel.kind,natural,-25):undefined;
 if(!r||!faction||!rel||!change)return fail('La relation diplomatique réelle est indisponible.');
 rel.goodwill=change.goodwillAfter;rel.kind=change.kindAfter;
 const draw=()=>visitorRandom(w),points=Math.fround(800+Math.fround(Math.fround(draw())*200));
 faction.lastMilitaryAidRequestCore482=effectiveCore297(w);
 const admitted=createAssistGroup482(w,faction.id,points,draw,'radio');
 w.events.push({tick:w.tick,type:'command',message:admitted?`${faction.name} envoie des renforts. Relations : ${rel.goodwill}.`:`L’appel à ${faction.name} n’a pas abouti à une arrivée. Le coût diplomatique et le délai d’une journée sont conservés.`});
 if(w.events.length>80)w.events.splice(0,w.events.length-80);
 return {ok:true,affected:admitted?1:0};
}
