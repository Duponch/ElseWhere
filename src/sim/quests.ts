import {appendPileEntries} from './pile-identity-directory.ts';
import {giveBornTraits361} from './trait-generation-361.ts';
import {notePopulationGain320} from './population-intent-320.ts';
import {isChoiceLetterSchema,resolveDecisionLetter352,sendLetter352} from './letters-352.ts';
import {storytellerIncidents347} from './game-profile.ts';
import { enableAndInitializeWork, initializesWorkLikeCore302 } from './work-initialization.ts';
import { civilianAdmissionFits,civilianAwayCounts } from './civilian-away.ts';
import { isColonist } from './affiliation.ts';
import { offeredBornBackground,assignOfferedBackground } from './background-generation.ts';
import { relationshipOfferCandidates,chooseOfferedRelationship,prepareRelationshipAdmission } from './relationship-generation.ts';
import { arrivalEntry } from './arrival-entry.ts';
import { ARRIVAL_NAMES,arrivalRandom } from './arrival-state.ts';
import { newApparelState } from './apparel-rules.ts';
import { raidEntries } from './raid-space.ts';
import { createRaidGroup } from './raid-spawn.ts';
import { startingPawn } from './starting-pawns.ts';
import { QUEST_HISTORY_LIMIT,QUEST_OFFER_TICKS,QUEST_RETRY_TICKS,type JoinerQuest,type QuestCommand } from './quest-state.ts';
import { TICKS_PER_DAY,type CommandResult,type MaterialPile,type World } from './types.ts';
import { equipCivilian575 } from './civilian-gear-575.ts';
import { withSpaceRefugeeChemicals621 } from './space-refugee-addictions-621.ts';
import { combatApparelEnvironment490 } from './combat-gear-570.ts';
import { SOLO_BIRTH_GEAR_SCHEMA_576 } from './trader-kinds-575.ts';
import { visitorRandom } from './visitor-state.ts';
import {describeJoinerThreat444,joinerThreatFaction444,planJoinerThreat444} from './joiner-threat-444.ts';
import {bindBornHumanFaction259} from './world-affiliation-259.ts';
import {VerseRand,roundToInt} from './verse-rand.ts';
import {drawStartingHumanAge446} from './starting-candidate-age-446.ts';
import {birthFactionDef370,backstoryFiltersFor370,drawAdmittedCoreBackground370} from './core-backstory-draw-370.ts';
import {prepareJoinerThreat446,finishJoinerThreat446,joinerEnemyFactions446} from './joiner-threat-444.ts';
import {arrivalRelationPlans637,chooseArrivalRelation637,isArrivalRelatives637,JOINER_COLONIST_FACTOR_637} from './arrival-relatives-637.ts';

export const questsSupported=(w:World):boolean=>storytellerIncidents347(w)&&w.raids?.profile==='cassandra-raids-v1';
const offMap=(w:World)=>w.scout&&(w.scout.phase==='travelling'||w.scout.phase==='awaiting-entry')?w.scout:w.commercialTrip&&'pawn' in w.commercialTrip?w.commercialTrip:undefined;
function admission(w:World):boolean {
  return civilianAdmissionFits(w,1,1)
    &&w.nextId<=Number.MAX_SAFE_INTEGER-2&&!!w.foodPolicies[0];
}
function liveCount(w:World):number {
  return w.pawns.reduce((n,p)=>n+Number(isColonist(p)&&p.state!=='dead'),0)+civilianAwayCounts(w).people;
}
function log(w:World,message:string):void {
  w.events.push({tick:w.tick,type:'command',message});
  if(w.events.length>80)w.events.splice(0,w.events.length-80);
}
/** Local execution limits are checked before a natural ticket is offered.
 * Core's map/faction TestRun is kept distinct from population weighting. */
export function canOfferPursuedJoiner446(w:World):boolean {
 return canRunPursuedJoiner446(w)&&liveCount(w)>0&&admission(w)
  &&!(w.quests?.entries.some(q=>q.status==='offered'||q.status==='accepted'))
  &&(w.quests?.serial??0)<Number.MAX_SAFE_INTEGER;
}
export function canRunPursuedJoiner446(w:World):boolean {
 return questsSupported(w)&&!!w.economy&&joinerEnemyFactions446(w).length>0&&!!arrivalEntry(w,w.quests?.rng??w.seed);
}
/** A prospective root generation. The persisted announcement is complete
 * before the letter; acceptance never draws its age, backstory or pursuers.
 * Core-only has ChildrenAllowed=false, so the development-stage node does
 * not consume a child/adult draw. Names, traits, gear and pawn reuse remain
 * the existing human-constructor adaptations, not full PawnGenerator parity. */
export function offerPursuedJoiner446(w:World,random:VerseRand):boolean {
 if(!canOfferPursuedJoiner446(w))return false;
 if(!w.quests)enableQuests(w);
 const s=w.quests!,plan=prepareJoinerThreat446(w,random);if(!plan)return false;
 const joinDelay=Math.ceil(random.rangeInclusive(600,1200)/10);
 // SpaceRefugee and Colonist share the Human curve and cryosleep=1.
 const age=drawStartingHumanAge446({float:(a,b)=>random.rangeFloat(a,b),value:()=>random.value,integer:(a,b)=>random.range(a,b)},'crashlanded',5500+Math.floor(w.tick/(60*TICKS_PER_DAY)));
 const faction=birthFactionDef370(w,()=>random.value,'random',undefined);
 const background=drawAdmittedCoreBackground370(()=>random.value,age.biologicalTicks,backstoryFiltersFor370('SpaceRefugee',faction));
 const name=random.randomElement(ARRIVAL_NAMES)!,profile=random.range(0,3) as 0|1|2;
 const raidDelay=roundToInt(random.rangeInclusive(1800,2400)/250)*25;
 const coreThreat444=finishJoinerThreat446(plan,random,w.schemaVersion);
 // Core: a group maker whose options all exceed the maximum pawn cost
 // generates nobody, and a quest whose raid has no pawns is not offered.
 if(!coreThreat444.composition.roster.length)return false;
 const q:JoinerQuest={core446:true,id:s.serial+1,offeredAt:w.tick,expiresAt:w.tick+QUEST_OFFER_TICKS,name,profile,age,background,joinDelay,raidDelay,status:'offered',coreThreat444};
 if(s.entries.length>=QUEST_HISTORY_LIMIT){
  const pinned=[w.raids?.active?.originQuestId,w.raids?.last?.originQuestId],old=s.entries.findIndex(q=>!pinned.includes(q.id));
  if(old<0)return false;s.entries.splice(old,1);
 }
 // Schema 637: QuestNode_GeneratePawn (Util_JoinerWalkIn) draws Core's
 // relations (no faction, ColonistRelationChanceFactor 1) on the same draw.
 const adapted={rng:random.int>>>0||1},relationship=isArrivalRelatives637(w.schemaVersion)
  ?(({plans,nobody})=>chooseArrivalRelation637(plans,nobody,adapted))(arrivalRelationPlans637(w,age,{faction:null,colonistFactor:JOINER_COLONIST_FACTOR_637}))
  :chooseOfferedRelationship(relationshipOfferCandidates(w,age),adapted);
 if(relationship)q.relationship=relationship;
 s.serial=q.id;s.entries.push(q);s.nextCheck=w.tick+8*TICKS_PER_DAY;
 const pursuit=describeJoinerThreat444(w,coreThreat444);
 log(w,`${name} demande asile. La poursuite annoncée comprend ${pursuit}. Décidez dans Quêtes.`);
 sendLetter352(w,{cls:'new-quest',title:`Demande d’asile : ${name}`,text:`${name} demande asile. Si vous l’accueillez, le groupe suivant arrivera à la colonie : ${pursuit}.`,offer:{kind:'asylum',id:q.id,expiresAt:q.expiresAt}});
 return true;
}
export function enableQuests(w:World):void {
  if(!questsSupported(w))throw Error('Les offres locales demandent une colonie Atterrissage avec Cassandra.');
  if(w.quests)return;
  w.quests={profile:'pursued-joiner-v1',adoptedAt:w.tick,rng:(w.seed^w.tick^0x183ad51)>>>0||1,nextCheck:w.tick+8*TICKS_PER_DAY,serial:0,entries:[]};
}
export function applyQuestCommand(w:World,c:QuestCommand):CommandResult {
  if(c.type==='enable-quests'){
    if(!questsSupported(w))return {ok:false,code:'invalid-command',reason:'Ces offres concernent le départ Atterrissage/Cassandra.'};
    if(w.quests)return {ok:false,code:'invalid-command',reason:'Les offres locales sont déjà actives.'};
    if(!Number.isSafeInteger(w.tick+8*TICKS_PER_DAY))return {ok:false,code:'invalid-command',reason:'Limite de calendrier atteinte.'};
    enableQuests(w);log(w,'Quêtes locales activées : une première offre sera possible dans huit jours.');return {ok:true};
  }
  if(!Number.isSafeInteger(c.questId)||typeof c.accept!=='boolean')return {ok:false,code:'invalid-command',reason:'Réponse de quête invalide.'};
  const s=w.quests,q=s?.entries.find(q=>q.id===c.questId);
  if(!s||!q||q.status!=='offered'||w.tick>=q.expiresAt)return {ok:false,code:'missing-target',reason:'Cette offre est déjà traitée ou expirée.'};
  if(c.accept){
    if(!questsSupported(w)||!q.core446&&liveCount(w)>=12||!admission(w)||!arrivalEntry(w,s.rng))return {ok:false,code:'occupied',reason:'Aucune entrée accessible ou capacité pour accueillir cette personne.'};
    q.status='accepted';q.acceptedAt=w.tick;
    log(w,q.coreThreat444?`Asile accepté pour ${q.name}. La recrue arrivera par la bordure, suivie par ${describeJoinerThreat444(w,q.coreThreat444)}.`
      :`Asile accepté pour ${q.name} : une personne puis un bandit au couteau arriveront au bord de la carte.`);
  }else{q.status='refused';q.endedAt=w.tick;log(w,`L'offre d'asile de ${q.name} a été refusée. Aucune poursuite n'est engagée.`);}
  resolveDecisionLetter352(w,'asylum',q.id,c.accept?'accepted':'rejected');
  return {ok:true};
}
function arrive(w:World,q:JoinerQuest):void {
  const s=w.quests!;
  if(!admission(w))return;
  const entry=q.coreThreat444?.entry??arrivalEntry(w,s.rng);if(!entry)return;
  if(q.coreThreat444&&(!raidEntries(w,s.rng,1,entry)?.some(c=>c.x===entry.x&&c.z===entry.z)))return;
  const p=startingPawn(w.nextId,q.name,entry.x,entry.z,q.profile,55,w.seed,w.tick,w.schemaVersion);
  if(q.coreThreat444&&(!w.worldFactions||!bindBornHumanFaction259(w,p,w.worldFactions.playerFactionId)))return;
  assignOfferedBackground(p,q,w.seed,w.tick,w.schemaVersion);giveBornTraits361(w,p);
  if(initializesWorkLikeCore302(w.schemaVersion))enableAndInitializeWork(p);
  p.hunger=75;p.rest=80;p.foodPolicyId=w.foodPolicies[0]!.id;p.originQuestId=q.id;
  // Schema 576: the joiner is a Core SpaceRefugee (Util_JoinerWalkIn), born
  // with its gear on a private stream of the quest.
  const gear=w.schemaVersion>=SOLO_BIRTH_GEAR_SCHEMA_576?withSpaceRefugeeChemicals621(w,p,w.seed^Math.imul(q.id,0x9e3779b1),equipCivilian575(w,p,'space-refugee',w.nextId+1,(r=>()=>visitorRandom(r))({rng:(w.seed^Math.imul(q.id,0x9e3779b1)^0x10f17e57)>>>0||1}),combatApparelEnvironment490(w))):undefined;
  if(gear&&!civilianAdmissionFits(w,1,gear.piles.length))return;
  const items:MaterialPile[]=gear?gear.piles:[{id:w.nextId+1,kind:'apparel',item:'cloth-shirt',quantity:1,owner:{type:'apparel',pawnId:p.id},apparel:newApparelState('cloth-shirt',undefined,w.schemaVersion)}];
  const relationships=prepareRelationshipAdmission(w,p,q.relationship);
  if(relationships===null)return;
  w.nextId=gear?gear.nextId:w.nextId+2;w.pawns.push(p);appendPileEntries(w.piles,...items);
  if(relationships!==undefined)w.relationships=relationships;
  q.pawnId=p.id;q.entry=entry;q.arrivedAt=w.tick;notePopulationGain320(w);
  log(w,`${q.name} entre au bord de la carte et rejoint la colonie. Ses poursuivants sont toujours attendus.`);
}
function pursue(w:World,q:JoinerQuest):void {
  if(w.raids?.active)return;
  const s=w.quests!,threat=q.coreThreat444,count=threat?.composition.roster.length??1,sites=raidEntries(w,s.rng,count,q.entry);if(!sites)return;
  const random={rng:s.rng};
  const family=threat?joinerThreatFaction444(w,threat.factionId):undefined;
  if(threat&&!family)return;
  const group=createRaidGroup(w,{count,sites,random,composition:threat?.composition??{budget:35,roster:['drifter']},preserveCalendarRng:true,
    ...threat&&family?{faction331:{factionId:threat.factionId,family},walkInNow347:true as const}:{}});
  if(!group)return;
  group.originQuestId=q.id;s.rng=random.rng;q.raidAt=w.tick;q.raidGroupId=group.id;
  log(w,threat?`Poursuite de ${q.name}. Le groupe annoncé arrive par la même bordure.`:`Poursuite de ${q.name} : le bandit annoncé est entré près de sa bordure d'arrivée.`);
}
/** Only actual admissions capture connectivity. Waiting keeps its committed
 * plan and retries on the same persisted phase clock, once per hundred ticks. */
export function advanceQuests(w:World):void {
  const s=w.quests;if(!s)return;
  const current=s.entries.find(q=>q.status==='offered'||q.status==='accepted');
  if(current?.status==='offered'&&w.tick>=current.expiresAt){resolveDecisionLetter352(w,'asylum',current.id,'expired');current.status='expired';current.endedAt=current.expiresAt;log(w,`L'offre d'asile de ${current.name} a expiré.`);}
  if(current?.status==='accepted'){
    const arrivalDue=current.acceptedAt!+current.joinDelay;
    if(current.arrivedAt===undefined&&w.tick>=arrivalDue&&(w.tick-arrivalDue)%QUEST_RETRY_TICKS===0)arrive(w,current);
    if(current.arrivedAt!==undefined&&current.raidAt===undefined){
      const raidDue=Math.max(current.acceptedAt!+current.raidDelay,current.arrivedAt+current.raidDelay-current.joinDelay);
      if(w.tick>=raidDue&&(w.tick-raidDue)%QUEST_RETRY_TICKS===0)pursue(w,current);
    }
    if(current.raidAt!==undefined&&w.tick>=current.raidAt+60){current.status='concluded';current.endedAt=current.raidAt+60;log(w,`La quête d'asile de ${current.name} est conclue. Cette conclusion ne signifie pas que la poursuite est vaincue.`);}
  }
  if(w.tick<s.nextCheck)return;
  // The geographic campaign's common Core quest comp owns new opportunities.
  // Existing announcements and in-flight phases above keep their own clocks.
  if(w.schemaVersion>=446&&w.site?.revision===3&&w.worldMaps&&w.worldSites263?.quest?.natural446){s.nextCheck=w.tick+QUEST_RETRY_TICKS;return;}
  // No speculative draws when a phase or admission blocks the next offer.
  if(s.entries.some(q=>q.status==='offered'||q.status==='accepted')||!questsSupported(w)||liveCount(w)===0||liveCount(w)>=12||!admission(w)||s.serial>=Number.MAX_SAFE_INTEGER||!Number.isSafeInteger(w.tick+8*TICKS_PER_DAY)||!arrivalEntry(w,s.rng)){
    s.nextCheck=w.tick+QUEST_RETRY_TICKS;return;
  }
  // Schema 370: the joiner is a SpaceRefugee without a faction (Core's quest).
  const background=w.schemaVersion>=191?offeredBornBackground(w,w.seed^0x210a511,s.serial+1,{kind:'SpaceRefugee',faction:'random'}):undefined;
  const plans=background?relationshipOfferCandidates(w,background.age):[],random={rng:s.rng};
  const geographic=w.schemaVersion>=444&&w.site?.revision===3&&!!w.worldFactions;
  const coreThreat444=geographic?planJoinerThreat444(w,random):undefined;
  if(geographic&&!coreThreat444){s.nextCheck=w.tick+QUEST_RETRY_TICKS;return;}
  const q:JoinerQuest={id:s.serial+1,offeredAt:w.tick,expiresAt:w.tick+QUEST_OFFER_TICKS,
    name:ARRIVAL_NAMES[Math.floor(arrivalRandom(random)*ARRIVAL_NAMES.length)]!,profile:Math.floor(arrivalRandom(random)*3) as 0|1|2,
    joinDelay:60+Math.floor(arrivalRandom(random)*61),raidDelay:Math.round((1800+Math.floor(arrivalRandom(random)*601))/250)*25,status:'offered',...background,...coreThreat444?{coreThreat444}:{}};
  if(s.entries.length>=QUEST_HISTORY_LIMIT){
    const pinned=[w.raids?.active?.originQuestId,w.raids?.last?.originQuestId];
    const old=s.entries.findIndex(q=>!pinned.includes(q.id));
    if(old<0){s.nextCheck=w.tick+QUEST_RETRY_TICKS;return;}
    s.entries.splice(old,1);
  }
  const relationship=chooseOfferedRelationship(plans,random);if(relationship)q.relationship=relationship;
  s.rng=random.rng;s.serial=q.id;s.entries.push(q);s.nextCheck=w.tick+8*TICKS_PER_DAY;
  const pursuit=coreThreat444?describeJoinerThreat444(w,coreThreat444):null;
  log(w,pursuit?`${q.name} demande asile. La poursuite annoncée comprend ${pursuit}. Décidez dans Quêtes.`
    :`${q.name} demande asile : un bandit armé d'un couteau le poursuit. Décidez dans Quêtes.`);
  const invitation=pursuit?`${q.name} demande asile. Si vous l’accueillez, le groupe suivant arrivera à la colonie : ${pursuit}.`
    :`${q.name} demande asile. Si vous l’accueillez, un bandit armé d’un couteau le suivra jusqu’à la colonie.`;
  sendLetter352(w,{cls:'new-quest',title:`Demande d’asile : ${q.name}`,text:isChoiceLetterSchema(w.schemaVersion)?invitation:w.events.at(-1)!.message,
    offer:{kind:'asylum',id:q.id,expiresAt:q.expiresAt}});
}
