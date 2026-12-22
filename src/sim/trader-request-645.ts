import {backgroundSkillRefusal} from './colonist-backgrounds.ts';
import {actualConsoleHome298,settledConsoleContact298} from './console-service-298.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {seasonalTemperature} from './seasonal-temperature.ts';
import {factionCommsAtContact298} from './faction-comms-298.ts';
import {factionCommsTask298,type FactionCommsCommand298} from './faction-comms-state-298.ts';
import {adjustedGoodwillChange645,isDiplomacy645,playerRelation645,requestableTraderKinds645,tryAffectGoodwill645,
 TRADER_REQUEST_COOLDOWN_CORE_645,TRADER_REQUEST_COST_645,TRADER_REQUEST_DELAY_CORE_645} from './diplomacy-645.ts';
import {CARAVAN_TRADER_KINDS_332,type CaravanTraderKind332} from './trader-caravans-332.ts';
import {WORLD_FACTION_DEFINITIONS_256} from './world-faction-catalog.ts';
import {registeredMapId} from './world-map-context.ts';
import type {CommandResult,World} from './types.ts';

export type TraderRequestCommand645=Extract<FactionCommsCommand298,{type:'request-trader-caravan'}>;
export interface TraderRequestOffer645 {
 /** Goodwill the request costs, as the dialog shows it (adjusted change). */
 cost:number;
 kinds:{kind:CaravanTraderKind332;label:string}[];
 quote?:string;reason?:string;
}
/** FactionDialogMaker.RequestTraderOption: cheap consent read for the dialog.
 * Ally only, seasonal temperature inside the faction's arrival range
 * narrowed by 4 °C, and one request every four days per faction. */
export function readTraderRequest645(w:World,pawnId:number,factionId:number,consoleId:number):TraderRequestOffer645 {
 const fail=(reason:string,cost=-TRADER_REQUEST_COST_645,kinds:TraderRequestOffer645['kinds']=[]):TraderRequestOffer645=>({cost,kinds,reason});
 if(!isDiplomacy645(w.schemaVersion))return fail('La demande de caravane n’est pas disponible dans cette partie.');
 const p=w.pawns.find(p=>p.id===pawnId),task=p&&factionCommsTask298(p),r=w.worldFactions,faction=r?.factions.find(f=>f.id===factionId);
 if(!p||!task||task.factionId!==factionId||task.consoleId!==consoleId||!settledConsoleContact298(w,p,task))return fail('Le négociateur doit être réellement prêt à cette console.');
 const social=backgroundSkillRefusal(p,'social');if(social)return fail(social);
 if(!r||!faction||faction.id===r.playerFactionId||faction.hidden||faction.lifecycle259?.temporary||faction.lifecycle259?.defeated||!WORLD_FACTION_DEFINITIONS_256[faction.def]?.humanlike)return fail('Cette faction ne peut pas envoyer de caravane.');
 const kinds=requestableTraderKinds645(faction).map(kind=>({kind,label:CARAVAN_TRADER_KINDS_332[kind].label}));
 if(!kinds.length)return fail('Cette faction n’a pas de caravane commerciale.');
 const rel=playerRelation645(r,factionId),adjusted=adjustedGoodwillChange645(r,factionId,TRADER_REQUEST_COST_645);
 if(!rel||adjusted===undefined)return fail('La relation diplomatique réelle est indisponible.');
 const cost=-adjusted;
 if(rel.kind!=='ally')return fail('Une alliance est nécessaire.',cost,kinds);
 // Human Core factions inherit allowedArrivalTemperatureRange -40..45.
 const temperature=seasonalTemperature(w);if(temperature< -36||temperature>41)return fail('La température saisonnière empêche leur venue.',cost,kinds);
 const now=effectiveCore297(w),last=faction.diplomacy645?.lastTraderRequestCore;
 if(last!==undefined&&last+TRADER_REQUEST_COOLDOWN_CORE_645>now)return fail(`Nouvelle demande possible dans ${Math.ceil((last+TRADER_REQUEST_COOLDOWN_CORE_645-now)/2500)} heures.`,cost,kinds);
 const quote=JSON.stringify(['trader-request645',w.seed,task.mapId,pawnId,factionId,consoleId,task.startedAtCore,rel.goodwill,rel.kind,last??null,cost]);
 return {cost,kinds,quote};
}
/** The chosen caravan is queued two days ahead on this map; the request
 * clock starts and the faction loses 15 goodwill (no message, the dialog
 * says it), with its relation letter if the kind changes. */
export function applyTraderRequest645(w:World,command:TraderRequestCommand645):CommandResult {
 const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
 const offer=readTraderRequest645(w,command.pawnId,command.factionId,command.consoleId);
 if(!offer.quote||offer.quote!==command.quote)return fail(offer.reason??'La situation a changé. Vérifiez de nouveau la demande de caravane.');
 const kind=offer.kinds.find(k=>k.kind===command.traderKind);if(!kind)return fail('Cette caravane ne peut pas être demandée.');
 const p=w.pawns.find(p=>p.id===command.pawnId),home=actualConsoleHome298(w),mapId=registeredMapId(w);
 if(!p||!home||mapId===undefined||!factionCommsAtContact298(w,p,command.factionId,command.consoleId))return fail('Le contact réel de communication n’est plus admissible.');
 const faction=w.worldFactions!.factions.find(f=>f.id===command.factionId)!,now=effectiveCore297(w);
 const d=faction.diplomacy645??={};
 d.queuedTrader={fireCore:now+TRADER_REQUEST_DELAY_CORE_645,traderKind:kind.kind,mapId};
 d.lastTraderRequestCore=now;
 tryAffectGoodwill645(w,faction.id,TRADER_REQUEST_COST_645,'caravane demandée',{message:false});
 w.events.push({tick:w.tick,type:'command',message:`${faction.name} enverra une caravane (${kind.label}) d’ici deux jours environ.`});
 if(w.events.length>80)w.events.splice(0,w.events.length-80);
 return {ok:true};
}
