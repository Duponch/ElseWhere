import {questDisabled655,scenarioRules655} from './scenario-rules-655.ts';
import {QUEST_OF_ROOT_655,ROOT_OF_QUEST_655} from './scenario-quests-655.ts';
import {prepareRescueSite447,testRescueSite447} from './rescue-site-447.ts';
import {testTradeRequest447} from './trade-request-test-run-447.ts';
import {questGenerationRandom447} from './quest-generation-random-447.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {sendLetter352,type LetterOffer352} from './letters-352.ts';
import {isSchema284OrLater} from './schema-compatibility-257.ts';
import {isSchema263OrLater} from '../sim/schema-compatibility-257.ts';
import {registeredMap,flushRegisteredMap} from './world-map-context.ts';
import {isColonist} from './affiliation.ts';
import {computeThreatPoints,summaryHealthPercent} from './threat-points.ts';
import {isRandy629,storytellerIncidents347,threatModifiers382} from './game-profile.ts';
import type {WorldQuestCalendar263} from './world-sites-state-263.ts';
import {newQuestCalendar263,advanceQuestPopulation263,advanceWorldQuestCalendar263,notifyItemStashBorn263,notifyTradeRequestBorn284,notifyPeaceTalksBorn293} from './world-quest-calendar-263.ts';
import {preparePeaceTalksBirth293,testPeaceTalks447} from './peace-talks-producer-293.ts';
import {prepareTradeRequestBirth284} from './trade-request-producer-284.ts';
import {logTradeRequest284} from './trade-request-runtime-284.ts';
import {prepareBanditCamp411} from './bandit-camp-411.ts';
import {prepareItemStashBirth263,siteTile263} from './world-site-producer-263.ts';
import {itemStashQuestName,itemStashLetterText} from './item-stash-quest.ts';
import {rescueQuestLetter621} from './rescue-quest-621.ts';
import {banditCampQuestName,banditCampLetterText} from './bandit-camp-quest.ts';
import {banditCampOfferLetter611,banditCampPopulationQuests611,expireBanditCampOffers611} from './bandit-camp-offer-611.ts';
import {expireWorldSites263} from './world-site-holder-263.ts';
import {offerEscapeShip419} from './escape-ship-site-419.ts';
import type {World} from './types.ts';
import type {CampaignState} from './world-map-state.ts';
import {VerseRand} from './verse-rand.ts';
import {chooseNaturalQuest446,naturalQuestOpportunity446,canAdoptNaturalQuest446,type NaturalQuest446} from './natural-quests-446.ts';
import {canRunPursuedJoiner446,offerPursuedJoiner446} from './quests.ts';
import {joinerEnemyFactions446} from './joiner-threat-444.ts';
/** The birth and letter of one selected root; also a CreateQuest part of the
 * scenario (schema 655). False when the world cannot hold it now. */
function offerNaturalQuest447(root:CampaignState&{worldFactions:NonNullable<CampaignState['worldFactions']>},registry:NonNullable<CampaignState['worldSites263']>,calendar:WorldQuestCalendar263,selected:Exclude<NaturalQuest446,'pursued-joiner'>,random:VerseRand,points:number,adjustedPopulation:number):boolean {
   const shared=questGenerationRandom447(random);
   let letterOffer:LetterOffer352|undefined;
   let born=false,title='',text='';
   if(selected==='downed-refugee'||selected==='prisoner-joiner'){
    const offer=prepareRescueSite447(root,selected,points,random);
    if(offer.ok){offer.commit();born=true;
     // Schema 621: the quest's own name and description (asker, person, threat clauses).
     if(root.schemaVersion>=621)({title,text}=rescueQuestLetter621(offer.site,root.worldFactions));
     else{title=selected==='downed-refugee'?'Signal de détresse':'Prisonnier à libérer';text=`${offer.site.rescue447!.name} demande de l'aide et promet de rejoindre la colonie. Envoyez une caravane au site avant l'échéance ; proposer de l'aide exige le vrai contact.`;}}
   }else if(selected==='item-stash'){
    const offer=prepareItemStashBirth263(root,points,undefined,shared);if(offer.ok){offer.commit();born=true;title=itemStashQuestName(offer.site);text=itemStashLetterText(offer.site,offer.asker,Number(root.schemaVersion),root.worldFactions);}
   }else if(selected==='bandit-camp'){
    const offer=prepareBanditCamp411(root,points,tile=>siteTile263(root,tile,shared),shared,{adjusted:adjustedPopulation,adaptationDays:calendar.populationAdaptationDays});if(offer){offer.commit();born=true;
     // Schema 611: Core's "quest available" letter of an offer to accept.
     if(offer.offer611){({title,text}=banditCampOfferLetter611(offer.offer611));letterOffer={kind:'bandit-camp',id:offer.offer611.id};}
     else{title=banditCampQuestName(offer.site);text=banditCampLetterText(offer.site,offer.asker,root.worldFactions);}}
   }else if(selected==='trade-request'){
    const offer=prepareTradeRequestBirth284(root,shared);if(offer.ok){offer.commit();born=true;title=`Demande commerciale : ${offer.request.settlementName}`;text='Une demande commerciale est disponible dans Quêtes, avec ses quantités et son délai.';letterOffer={kind:'trade-request',id:offer.request.id};logTradeRequest284(root,text);}
   }else if(selected==='peace-talks'){
    const offer=preparePeaceTalksBirth293(root,shared);if(offer.ok){offer.commit();born=true;title='Pourparlers diplomatiques';text='Une faction vous invite à des pourparlers. Envoyez un négociateur au lieu indiqué avant l’échéance.';letterOffer={kind:'peace-talks',id:offer.site.id};}
   }
   if(born){calendar.siteOffers++;calendar.recent.unshift(selected);if(calendar.recent.length>5)calendar.recent.length=5;sendLetter352(root as World,{cls:'new-quest',title,text,offer:letterOffer});}
   return born;
}
/** ScenPart_CreateQuest.PostGameStart (schema 655): each quest is generated once
 * with zero points, outside the storyteller's calendar, so neither the count of
 * its offers nor its recent list changes. A quest that cannot exist here now is
 * lost, as in Core. */
function createScenarioQuests655(root:CampaignState&{worldFactions:NonNullable<CampaignState['worldFactions']>},registry:NonNullable<CampaignState['worldSites263']>,calendar:WorldQuestCalendar263,home:World|undefined,people:number):void {
 const creates=scenarioRules655(root)?.createQuests;if(!creates?.length||!home)return;
 const kept={siteOffers:calendar.siteOffers,recent:[...calendar.recent]},random=new VerseRand((root.rng^0x65c0a5e)|0);
 for(const quest of creates){
  const key=ROOT_OF_QUEST_655[quest];
  if(key==='pursued-joiner'){if(offerPursuedJoiner446(home,random))flushRegisteredMap(home);}
  else offerNaturalQuest447(root,registry,calendar,key,random,0,people);
 }
 calendar.siteOffers=kept.siteOffers;calendar.recent=kept.recent;
}
/** Real SIM only. Absence is preserved by every RAW migration/admission.
 * Adoption happens at the true current tick, skips the current quest cycle,
 * and grants no retrospective quest, Thing, history or RNG opportunity. */
export function advanceWorldSites263(root:CampaignState):void {
 if(!isSchema263OrLater(Number(root.schemaVersion))||root.planet?.revision!==3||!root.worldMaps||!root.worldGroups||!root.worldFactions||!storytellerIncidents347(root))return;
 const people=[...root.worldMaps.sites.flatMap(s=>registeredMap(root,s.id)!.pawns),...root.worldGroups.groups.flatMap(r=>'members'in r.state?r.state.members:[])].filter(p=>isColonist(p)&&!p.prisoner&&!p.visitor&&p.state!=='dead'&&!p.health?.death),ids=[...new Set(people.map(p=>p.id))],core=root.tick*10;
 root.worldSites263??={revision:1,nextId:1,entries:[]};const registry=root.worldSites263;
 if(core===1200000)offerEscapeShip419(root);
 const first=!registry.quest;
 registry.quest??=newQuestCalendar263(core,root.rng,ids);const calendar=registry.quest;
 if(first)createScenarioQuests655(root as CampaignState&{worldFactions:NonNullable<CampaignState['worldFactions']>},registry,calendar,root.worldMaps.sites.filter(s=>s.kind==='settlement').map(s=>registeredMap(root,s.id)!).find(w=>!!w.economy),people.length);
 advanceQuestPopulation263(calendar,core,ids);expireWorldSites263(root);expireBanditCampOffers611(root);
 if(core<calendar.nextCheckCore)return;
 const homes=root.worldMaps.sites.filter(s=>s.kind==='settlement').map(s=>registeredMap(root,s.id)!).filter(w=>!!w.economy),home=homes[0];
 // The one-colony reference uses its real sampled wealth and adaptation.
 // An absent valuation is a refused opportunity, never assumed free wealth.
 const wealth=home?.economy?.wealth.knownStorytellerWealth??0,adaptation=home?.economy?.adaptationDays??0;
 const points=home?computeThreatPoints({knownWealth:wealth,freeColonists:people.length,colonistHealthSum:people.reduce((sum,p)=>sum+(p.health?summaryHealthPercent(p.health):1),0),elapsedDays:root.tick/6000,adaptationDays:adaptation,seedBucket:Math.floor(root.tick/250),difficulty:threatModifiers382(root)}).points:0;
 const legacySelection=()=>advanceWorldQuestCalendar263(calendar,core,{acceptAtHit329:Number(root.schemaVersion)>=329,banditCamp411:root.schemaVersion>=411,points,progress:people.length+wealth*.0001,adjustedPopulation:people.length,hasFreeColonist:people.length>0,hasHomeMap:!!home,tradeRequests284:isSchema284OrLater(root.schemaVersion)&&!!root.tradeRequests284&&core>root.tradeRequests284.adoptedAtCore,peaceTalks293:(Number(root.schemaVersion)===293||(Number(root.schemaVersion)===294||(Number(root.schemaVersion)===295||(Number(root.schemaVersion)===296||isCorePhysicalSchema297(Number(root.schemaVersion))))))});
 let selected:NaturalQuest446|null;
 // A previously recorded opportunity is resolved on its original calendar.
 // The prospective Core comp takes ownership only at the next cycle boundary.
 if(root.schemaVersion>=446&&canAdoptNaturalQuest446(calendar,core)){
  if(!naturalQuestOpportunity446(calendar,core,isRandy629(root)))return;
  if(!home||!people.length)return;
  const random=VerseRand.fromState(calendar.natural446!);
  let siteEligible:boolean|undefined;
  const homeTile=root.worldMaps.sites.find(s=>s.kind==='settlement'&&registeredMap(root,s.id)===home)?.tile;
  const hasSite=()=>siteEligible??=(typeof homeTile==='number'&&siteTile263(root,homeTile,()=>.5)!==undefined);
  const canRun=(key:NaturalQuest446):boolean=>{
   if(questDisabled655(root,QUEST_OF_ROOT_655[key]))return false;
   if(key==='pursued-joiner')return canRunPursuedJoiner446(home);
   if(key==='trade-request')return root.schemaVersion>=447?testTradeRequest447(root,random):prepareTradeRequestBirth284(root).ok;
   if(key==='peace-talks')return root.schemaVersion>=447?testPeaceTalks447(root,questGenerationRandom447(random)):preparePeaceTalksBirth293(root).ok;
   if(key==='bandit-camp')return !!prepareBanditCamp411(root,points,(tile,draw)=>siteTile263(root,tile,draw));
   if(key==='item-stash')return prepareItemStashBirth263(root,points).ok;
   if(root.schemaVersion>=447&&(key==='prisoner-joiner'||key==='downed-refugee'))return testRescueSite447(root,key,random);
   if(key==='prisoner-joiner')return hasSite()&&joinerEnemyFactions446(home).length>0;
   return hasSite();
  };
  const allPeople=[...root.worldMaps.sites.flatMap(s=>registeredMap(root,s.id)!.pawns),...root.worldGroups.groups.flatMap(r=>'members'in r.state?r.state.members:[])];
  const seen=new Set<number>();let adjustedPopulation=0;
  for(const pawn of allPeople){if(seen.has(pawn.id)||pawn.state==='dead'||pawn.health?.death)continue;seen.add(pawn.id);if(pawn.prisoner){if(root.schemaVersion<447||!pawn.worldAffiliation259||pawn.worldAffiliation259.hostFactionId===root.worldFactions.playerFactionId)adjustedPopulation+=.5;}else if(isColonist(pawn)&&!pawn.visitor)adjustedPopulation++;}
  for(const map of homes)adjustedPopulation+=map.quests?.entries.filter(q=>q.status==='offered'||q.status==='accepted').length??0;
  if(root.schemaVersion>=447)adjustedPopulation+=registry.entries.filter(site=>site.kind==='item-stash'&&!!site.rescue447&&!site.closed).length;
  // Schema 611: a bandit camp whose offered or chosen reward is a person.
  adjustedPopulation+=banditCampPopulationQuests611(registry);
  selected=chooseNaturalQuest446(random,{points,progress:people.length+wealth*.0001,daysPassed:core/60000,adjustedPopulation,adaptationDays:calendar.populationAdaptationDays,recent:calendar.recent,canRun});
  if(selected==='pursued-joiner'&&offerPursuedJoiner446(home,random)){
   flushRegisteredMap(home);
   calendar.siteOffers++;calendar.recent.unshift('pursued-joiner');if(calendar.recent.length>5)calendar.recent.length=5;
  }
  if(root.schemaVersion>=447&&selected&&selected!=='pursued-joiner'){
   offerNaturalQuest447(root as CampaignState&{worldFactions:NonNullable<CampaignState['worldFactions']>},registry,calendar,selected,random,points,adjustedPopulation);
   calendar.natural446={...calendar.natural446!,...random.state};return;
  }
  calendar.natural446={...calendar.natural446!,...random.state};
  // Unsupported selected roots retain their actual tickets. No other offer
  // is substituted, and no fabricated refugee/prisoner is published.
  if(selected==='pursued-joiner'||selected==='downed-refugee'||selected==='prisoner-joiner')return;
 }else selected=legacySelection();
 if(selected==='peace-talks'){
  const offer=preparePeaceTalksBirth293(root);if(!offer.ok)return;offer.commit();notifyPeaceTalksBorn293(calendar);
  root.worldGroups.events.push({tick:root.tick,type:'command',message:'Une faction propose des pourparlers. Consultez Quêtes et envoyez une caravane au lieu indiqué.'});if(root.worldGroups.events.length>80)root.worldGroups.events.splice(0,root.worldGroups.events.length-80);
  sendLetter352(root as World,{cls:'new-quest',title:'Pourparlers diplomatiques',text:'Une faction vous invite à des pourparlers. Envoyez une caravane menée par un bon négociateur au lieu indiqué avant l’échéance : l’issue peut améliorer ou ruiner vos relations. Le dossier est dans Quêtes.',offer:{kind:'peace-talks',id:offer.site.id}});return;
 }
 if(selected==='trade-request'){
  const offer=prepareTradeRequestBirth284(root);if(!offer.ok)return;offer.commit();notifyTradeRequestBorn284(calendar);
  logTradeRequest284(root,`Une demande commerciale de ${offer.request.settlementName} est disponible dans Quêtes.`);
  sendLetter352(root as World,{cls:'new-quest',title:`Demande commerciale : ${offer.request.settlementName}`,text:`${offer.request.settlementName} cherche des marchandises et promet une récompense. Le dossier, la quantité et le délai sont dans Quêtes.`,offer:{kind:'trade-request',id:offer.request.id}});return;
 }
 if(selected==='bandit-camp'){
  const offer=prepareBanditCamp411(root,points,(tile,draw)=>siteTile263(root,tile,draw),undefined,{adjusted:people.length,adaptationDays:calendar.populationAdaptationDays});
  if(!offer)return;
  offer.commit();calendar.siteOffers++;calendar.recent.unshift('bandit-camp');if(calendar.recent.length>5)calendar.recent.length=5;
  sendLetter352(root as World,offer.offer611?{cls:'new-quest',...banditCampOfferLetter611(offer.offer611),offer:{kind:'bandit-camp',id:offer.offer611.id}}:{cls:'new-quest',title:banditCampQuestName(offer.site),text:banditCampLetterText(offer.site,offer.asker,root.worldFactions)});
  return;
 }
 if(selected!=='item-stash')return;
 const birth=prepareItemStashBirth263(root,points);if(!birth.ok)return;birth.commit();notifyItemStashBorn263(calendar);
 root.worldGroups.events.push({tick:root.tick,type:'command',message:'Un Site de cache est signalé sur la planète ; son contenu reste dans son véritable contenant jusqu’à votre arrivée.'});if(root.worldGroups.events.length>80)root.worldGroups.events.splice(0,root.worldGroups.events.length-80);
}
