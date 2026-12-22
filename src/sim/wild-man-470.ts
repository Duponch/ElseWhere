import {scenarioFiring655} from './scenario-rules-655.ts';
import {isWildHuman470,type WildHuman470} from './wild-man-state-470.ts';
import {wildHumanHeld470} from './wild-man-taming-470.ts';
import {startingPawn} from './starting-pawns.ts';
import {generateBornBackground} from './background-generation.ts';
import {giveBornTraits361} from './trait-generation-361.ts';
import {bindBornHumanFaction259} from './world-affiliation-259.ts';
import {arrivalEntry} from './arrival-entry.ts';
import {ARRIVAL_NAMES} from './arrival-state.ts';
import {civilianAdmissionFits} from './civilian-away.ts';
import {VerseRand} from './verse-rand.ts';
import {seasonTemperature,siteClimateDefinition,climateTick,geographicSeasonTemperature256,geographicLongitudeOffsetCore256} from './site-climate.ts';
import {toxicFalloutActive294} from './toxic-fallout-state-294.ts';
import {WORLD_FACTION_DEFINITIONS_256,WORLD_FACTION_TECH_LEVEL_259,isWorldFactionDef256} from './world-faction-catalog.ts';
import {sendLetter352} from './letters-352.ts';
import {processNeeds} from './needs.ts';
import {processRecreation} from './recreation.ts';
import {offerIdleWander300,processIdleWander300,type IdleWanderContext300} from './idle-wander-300.ts';
import type {World,Pawn} from './types.ts';
import {BIRTH_GEAR_SCHEMA_580} from './trader-kinds-575.ts';
import {drawCoreImplant574} from './raider-gear-574.ts';
import {coreRandom574} from './combat-gear-570.ts';
import {visitorRandom} from './visitor-state.ts';
import {captiveAddictionDoses588,captiveBirthRandom588,drawCaptiveAddictions588,isCaptiveChemical588} from './captive-addictions-588.ts';
import {processCaptiveChemicalNeed588} from './captive-chemical-need-588.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import type {MaterialPile} from './types.ts';

export function wildHumanSeasonTemperature470(w:World):number {
 const climate=siteClimateDefinition(w);
 return w.climate?.revision===4?geographicSeasonTemperature256(climate,climateTick(w)*10-geographicLongitudeOffsetCore256(climate.longitude))
  :seasonTemperature(climate.latitude,climate.meanTemperature,climateTick(w));
}
export function wildManEligibilityReason470(w:World):string|undefined {
 const temperature=wildHumanSeasonTemperature470(w);
 if(w.schemaVersion<470)return 'Le schéma ne contient pas les personnes sauvages.';
 if(!w.foodPolicies[0])return 'Aucune politique alimentaire humaine.';
 if(!w.worldFactions)return 'Le registre des factions est absent.';
 if(!w.worldFactions.factions.some(f=>f.id!==w.worldFactions!.playerFactionId&&WORLD_FACTION_DEFINITIONS_256[f.def].humanlike))return 'Aucune ancienne faction humaine admissible.';
 const forced=scenarioFiring655();
 if(!forced&&toxicFalloutActive294(w))return 'Des retombées toxiques sont actives.';
 if(!forced&&!(temperature>16&&temperature<26))return `Température saisonnière inadmissible : ${temperature}.`;
 if(!civilianAdmissionFits(w,1,0))return 'La carte ne peut accueillir une nouvelle personne.';
 if(!arrivalEntry(w,w.seed))return 'Aucun bord de carte accessible depuis la colonie.';
}
/** The incident caller owns its storyteller cadence. Like the Core worker,
 * direct execution also works outside a scheduled Cassandra opportunity. */
export function eligibleWildMan470(w:World):boolean {
 return wildManEligibilityReason470(w)===undefined;
}
/** Existing birth/edge adapters are reused. The kind and no-faction authority
 * are exact; full PawnGenerator draw order/equipment generation remain partial. */
export function resolveWildMan470(w:World,seed:number):boolean {
 if(!eligibleWildMan470(w))return false;
 const random=new VerseRand(seed),entry=arrivalEntry(w,random.int>>>0);if(!entry)return false;
 const id=w.nextId,p:WildHuman470=startingPawn(id,random.randomElement(ARRIVAL_NAMES)!,entry.x,entry.z,random.range(0,3),55,seed,w.tick,w.schemaVersion);
 if(!Number.isSafeInteger(id+1)||!bindBornHumanFaction259(w,p,null))return false;
 p.faction='outlanders';p.wildMan470={revision:1};p.bedId=null;p.foodPolicyId=w.foodPolicies[0]!.id;
 p.apparelAutomation=false;
 const formerFaction=generateBornBackground(w,p,seed,false,false,{kind:'WildMan',faction:'random'});giveBornTraits361(w,p);
 // Schema 580: GenerateInitialHediffs of Core's WildMan (techHediffsChance
 // 0.03, money 50~50, Poor) on a private stream; the incident stream does
 // not move. Schema 588: its addictions (0.03) follow on the same stream, then
 // GenerateGearFor gives it the doses of GiveDrugsIfAddicted (still naked and
 // without food or weapon). Core generates it for its former faction (then
 // SetFaction(null)): that faction's technology bounds both draws.
 const draw=(state=>()=>visitorRandom(state))({rng:(seed^0x0580a11d)>>>0||1});
 if(Number(w.schemaVersion)>=BIRTH_GEAR_SCHEMA_580)drawCoreImplant574(w,p,'WildMan',coreRandom574(draw));
 let doses:MaterialPile[]=[];
 if(isCaptiveChemical588(w.schemaVersion)){
  const tech=formerFaction!==undefined&&isWorldFactionDef256(formerFaction)?WORLD_FACTION_TECH_LEVEL_259[formerFaction]:null;
  const random=captiveBirthRandom588(draw),addictions=drawCaptiveAddictions588(p,'WildMan',random,tech,w.tick);
  let next=id+1;doses=captiveAddictionDoses588(p,random,addictions,tech,w.tick,()=>next++);
  // A full map (32,768 piles) cannot admit them: the person comes empty-handed.
  if(!civilianAdmissionFits(w,1,doses.length)||!Number.isSafeInteger(next))doses=[];
 }
 for(const work of Object.keys(p.priorities) as (keyof Pawn['priorities'])[])p.priorities[work]=0;
 w.nextId++;w.pawns.push(p);
 if(doses.length){appendPileEntries(w.piles,...doses);w.nextId+=doses.length;}
 sendLetter352(w,{cls:'neutral',title:'Personne sauvage',text:`${p.name} erre près de la colonie. Une personne compétente en Animaux peut tenter de l’apprivoiser.`,targets:[{kind:'actor',id:p.id}]});
 return true;
}
/** Wild humans own human needs and the WanderAnywhere route. They never enter
 * the colony's work planner or acquire a wildlife identity. Core's ReachOutside
 * and random gear-dropping suppliers remain explicit follow-up work. */
export function processWildHuman470(w:World,p:Pawn,ctx:IdleWanderContext300):boolean {
 if(w.schemaVersion<470||!isWildHuman470(p)||p.prisoner)return false;
 if(wildHumanHeld470(w,p)){p.path=[];p.state='idle';return true;}
 if(processIdleWander300(w,p,ctx))return true;
 if(processNeeds(w,p,ctx))return true;
 // Schema 588: JobGiver_SatisfyChemicalNeed of MainWildManBehaviorCore.
 if(processCaptiveChemicalNeed588(w,p,ctx))return true;
 if(processRecreation(w,p,ctx))return true;
 offerIdleWander300(w,p,ctx);return true;
}
