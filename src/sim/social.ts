import {breakupNotice659,proposalNotice659} from './notices-659.ts';
import {recordTale659} from './tales-659.ts';
import {psychiteWithdrawal395} from './drug-clinical-395.ts';
import {HUMAN_YEAR_TICKS} from './human-age.ts';
import {isSchema285OrLater} from './schema-compatibility-257.ts';
import { isColonist,distanceSquared,factionOf } from './affiliation.ts';
import {freeColonistPair443,prisonerSocialPeers443} from './prisoner-social-443.ts';
import {alcoholModifiers265} from './alcohol-rules-265.ts';
import {malnutritionStage} from './malnutrition.ts';
import {violentWorkRefusal} from './colonist-backgrounds.ts';
import { pawnBody } from './health-rules.ts';
import { carrierOf } from './rescue-state.ts';
import { clearShotSegment,type ShotGrid } from './combat-space.ts';
import { STRUCTURE_SHOT_FILL } from './combat-content.ts';
import { footprintCells } from './definitions.ts';
import { isRoomDoor } from './door-rules.ts';
import { learnSkill } from './skills.ts';
import { canStartSocialFight,finishSocialFight,startSocialFight } from './social-fight.ts';
import { addSocialMemory,deepTalkWeight,expireSocialMemories,opinionOf,SOCIAL_LABELS,socialCompatibility,socialImpact,socialRandom,socialSeed,wornSocialImpactOffset353,type SocialInteractionKind,type SocialState } from './social-state.ts';
import { breakupSelectionWeight,marriageProposalWeight412,performRomanceExchange,romanceSelectionWeight } from './romance.ts';
import { captureRelationshipPeople } from './relationship-namespace.ts';
import type { RelationshipPeople } from './relationship-state.ts';
import type { Pawn,Structure,World } from './types.ts';
import { filteredStructures } from './structure-navigation.ts';
import {terrainJournalReadOwner} from './terrain-read-scope.ts';
import {verifyTerrainWriteCaches} from './terrain-mutation-journal.ts';

const stateFor=(w:World,p:Pawn):SocialState=>p.social??={rng:socialSeed(w.seed,p.id),memories:[]};
export function canSocialize(world:World,pawn:Pawn,initiate:boolean,carried?:ReadonlySet<number>):boolean {
  if(isSchema285OrLater(world.schemaVersion)&&pawn.coupleTask285)return false;
  return isColonist(pawn)&&socialBodyReady(world,pawn,initiate,carried);
}
function socialBodyReady(world:World,pawn:Pawn,initiate:boolean,carried?:ReadonlySet<number>):boolean {
  if(pawn.state==='dead'||pawn.state==='downed'||pawn.state==='sleeping'||pawn.medicalSleep||pawn.mental?.crisis||pawn.stun||pawn.shooting||pawn.melee||pawn.social?.fight||pawn.flee||pawn.tactics||(carried?carried.has(pawn.id):carrierOf(world,pawn.id)))return false;
  const body=pawnBody(pawn);return body.canBeAwake&&(!initiate||body.capacities.talking>0);
}
/** Core TryInteractRandomly (schema 325): a prisoner of the colony talks with
 * the other prisoners of its own faction, never with a colonist. Not while
 * breaking out, escaping or released. */
export function prisonerCanSocialize325(world:World,pawn:Pawn,initiate:boolean,carried?:ReadonlySet<number>):boolean {
  const prisoner=pawn.prisoner;
  return world.schemaVersion>=325&&!!prisoner&&(world.schemaVersion>=443||!isColonist(pawn))&&!prisoner.breakout?.active&&!prisoner.escape&&prisoner.releasedAt===undefined&&socialBodyReady(world,pawn,initiate,carried);
}
const socialMember=(world:World,pawn:Pawn,initiate:boolean,carried?:ReadonlySet<number>):boolean=>canSocialize(world,pawn,initiate,carried)||prisonerCanSocialize325(world,pawn,initiate,carried);
/** Colonists talk with colonists, prisoners with prisoners of their faction. */
export const sameSocialCircle325=(a:Pawn,b:Pawn,version=325):boolean=>version>=443
 ?freeColonistPair443(a,b)||prisonerSocialPeers443(a,b,version)
 :isColonist(a)?isColonist(b):!!a.prisoner&&!!b.prisoner&&!isColonist(b)&&factionOf(a)===factionOf(b);
/** Full obstacles only: no combat lean, no navigation and no scan of map vegetation.
 * Built lazily for this synchronous interaction pass, never retained after mutation. */
const isFullShotFill=(s:Structure):boolean=>STRUCTURE_SHOT_FILL[s.kind]>.99;
function socialSight(world:World):ShotGrid {
  const blocked=new Set<number>();for(const s of filteredStructures(world,'full-shot-fill',isFullShotFill))if(!(isRoomDoor(s.kind)&&s.door?.open))for(const c of footprintCells(s))blocked.add(c.z*world.width+c.x);
  return {width:world.width,height:world.height,coverAt:()=>undefined,blocksSight:(x,z)=>world.tiles[z*world.width+x]?.terrain==='rock'||blocked.has(z*world.width+x)};
}
export function goodSocialPosition(world:World,a:Pawn,b:Pawn,grid:ShotGrid=socialSight(world)):boolean {
  return a.id!==b.id&&distanceSquared(a,b)<=36&&!grid.blocksSight(b.x,b.z)&&clearShotSegment(grid,a,b);
}
const opinionWeight=[[-100,6],[-50,4],[-25,2],[0,1],[50,.1],[100,0]] as const;
const compatibilityWeight=[[-2.5,4],[-1.5,3],[-.5,2],[.5,1],[1,.75],[2,.5],[3,.4]] as const;
const fightOpinionWeight=[[-100,4],[0,1],[100,.6]] as const;
function curve(value:number,points:readonly (readonly [number,number])[]):number {
  if(value<=points[0]![0])return points[0]![1];
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i]!,[previousX,previousY]=points[i-1]!;
    if(value<=x)return previousY+(y-previousY)*(value-previousX)/(x-previousX);
  }
  return points[points.length-1]![1];
}
/** Pair affinity needs no PRNG draw. Slave, gene and age rules remain outside
 * this human social slice. */
/** Biological age in years; a historical pawn without age is 30, as the
 * legacy age record. */
const ageYears323=(p:Pawn):number=>(p.age?.biologicalTicks??30*HUMAN_YEAR_TICKS)/HUMAN_YEAR_TICKS;
/** Core CompatibilityWith (schema 323): the per-pair constant plus
 * Clamp(LerpDouble(0, 20, 0.45, -0.45, age gap), -0.45, 0.45). */
export function pairCompatibility323(world:World,a:Pawn,b:Pawn):number {
  const base=socialCompatibility(world.seed,a.id,b.id);
  if(world.schemaVersion<323)return base;
  const gap=Math.abs(ageYears323(a)-ageYears323(b));
  return base+Math.max(-.45,Math.min(.45,.45-.9*gap/20));
}
/** Core SocialFightChance age factor (schema 323): over 10 whole years apart,
 * LerpDouble(10, 50, 1, 0.25, gap capped at 50). */
export function ageFightFactor323(world:World,a:Pawn,b:Pawn):number {
  if(world.schemaVersion<323)return 1;
  const gap=Math.min(50,Math.abs(Math.floor(ageYears323(a))-Math.floor(ageYears323(b))));
  return gap>10?1-.75*(gap-10)/40:1;
}
export function negativeInteractionFactor(world:World,initiator:Pawn,recipient:Pawn,compatibility=pairCompatibility323(world,initiator,recipient)):number {
  if(initiator.traits?.includes('kind'))return 0;
  return curve(opinionOf(initiator,recipient.id,world.tick,world),opinionWeight)
    *curve(compatibility,compatibilityWeight)
    *(initiator.traits?.includes('abrasive')?2.3:1);
}
export function passiveSocialWeights(world:World,initiator:Pawn,recipient:Pawn,people?:RelationshipPeople):{chitchat:number;'deep-talk':number;'kind-words':number;slight:number;insult:number;'romance-attempt':number;breakup:number;'marriage-proposal'?:number} {
  const compatibility=pairCompatibility323(world,initiator,recipient);
  const negative=negativeInteractionFactor(world,initiator,recipient,compatibility);
  return {chitchat:1,'deep-talk':deepTalkWeight(compatibility),'kind-words':initiator.traits?.includes('kind') ? .01 : 0,slight:.02*negative,insult:.007*negative,
    'romance-attempt':romanceSelectionWeight(world,initiator,recipient,people),breakup:breakupSelectionWeight(world,initiator,recipient),
    ...world.schemaVersion>=412?{'marriage-proposal':marriageProposalWeight412(world,initiator,recipient)}:{}};
}
/** The opinion factor reads the recipient after its new directed memory. */
export function socialFightChance(world:World,recipient:Pawn,initiator:Pawn,kind:'slight'|'insult'):number {
  if(world.schemaVersion>=319&&violentWorkRefusal(recipient))return 0;
  const malnutrition319=world.schemaVersion>=319?[1,1.5,2,2.5,3,1][malnutritionStage(recipient.health?.malnutrition)]!:1;
  const capacities=pawnBody(recipient).capacities;
  const usable=(value:number)=>Math.max(0,Math.min(1,(value-.3)/.7));
  return Math.min(1,(kind==='slight' ? .005 : .04)*usable(capacities.manipulation)*usable(capacities.moving)
    *curve(opinionOf(recipient,initiator.id,world.tick,world),fightOpinionWeight)*(recipient.traits?.includes('bloodlust')?4:1)*(psychiteWithdrawal395(recipient.health?.drugs395)?3:1)*(recipient.health?alcoholModifiers265(recipient.health).socialFightFactor:1)*malnutrition319*ageFightFactor323(world,recipient,initiator));
}
/** Passive exchanges do not acquire reservations, cancel work or retime an edge. */
import {appendInteraction407} from './history-407.ts';
import type {CoreInteraction407} from './history-core-defs-407.ts';

const SOCIAL_LOG_DEFS_407:Partial<Record<SocialInteractionKind,CoreInteraction407>>={
  chitchat:'Chitchat','deep-talk':'DeepTalk','kind-words':'KindWords',slight:'Slight',insult:'Insult',
  'romance-attempt':'RomanceAttempt',breakup:'Breakup','marriage-proposal':'MarriageProposal',
};
/** The outcome told after a romantic interaction (extraSentencePacks). */
function romanceSentences653(outcome:NonNullable<ReturnType<typeof performRomanceExchange>>,together:boolean):string[] {
  return outcome==='formed'?['Sentence_RomanceAttemptAccepted']:outcome==='rebuffed'?['Sentence_RomanceAttemptRejected']
    :outcome==='engaged'?['Sentence_MarriageProposalAccepted']:outcome==='declined'?['Sentence_MarriageProposalRejected',...together?[]:['Sentence_MarriageProposalRejectedBrokeUp']]:[];
}
export function exchangeSocial(world:World,a:Pawn,b:Pawn,kind:SocialInteractionKind,grid?:ShotGrid):boolean {
  if(kind==='fight-cathartic'||kind==='fight-angering')return false;
  if((kind==='kind-words'&&!a.traits?.includes('kind'))
    ||(a.traits?.includes('kind')&&(kind==='slight'||kind==='insult')))return false;
  if(!world.pawns.includes(a)||!world.pawns.includes(b)||!sameSocialCircle325(a,b,world.schemaVersion)||!socialMember(world,a,true)||!socialMember(world,b,false)||world.tick-(a.social?.last?.tick??-1000)<12||!goodSocialPosition(world,a,b,grid))return false;
  if(kind==='romance-attempt'||kind==='breakup'||kind==='marriage-proposal'){
    const outcome=performRomanceExchange(world,a,b,kind);if(!outcome)return false;
    if(world.schemaVersion>=407){const def=SOCIAL_LOG_DEFS_407[kind];if(def)appendInteraction407(world,def,a,b,romanceSentences653(outcome,!!world.relationships?.links.some(l=>l.kind==='lover'&&l.aId===Math.min(a.id,b.id)&&l.bId===Math.max(a.id,b.id))));}
    const sa=stateFor(world,a),sb=stateFor(world,b);
    sa.last={otherId:b.id,kind,tick:world.tick,initiated:true};sb.last={otherId:a.id,kind,tick:world.tick,initiated:false};delete sa.wants;
    world.events.push({tick:world.tick,type:'need',message:outcome==='engaged'?`${a.name} et ${b.name} se fiancent.`:outcome==='declined'?`${b.name} décline la demande en mariage.`:outcome==='formed'?`${a.name} et ${b.name} deviennent partenaires.`:outcome==='rebuffed'?`${b.name} repousse l’avance de ${a.name}.`:`${a.name} se sépare de ${b.name}.`});
    if(world.events.length>80)world.events.splice(0,world.events.length-80);
    if(kind==='breakup')breakupNotice659(world,a,b);
    else if(kind==='marriage-proposal')proposalNotice659(world,a,b,outcome==='engaged',!world.relationships?.links.some(l=>l.kind==='lover'&&l.aId===Math.min(a.id,b.id)&&l.bId===Math.max(a.id,b.id)));
    else if(outcome==='formed')recordTale659(world,'BecameLover',[a,b]);
    return true;
  }
  let fight=false;
  const sa=stateFor(world,a),sb=stateFor(world,b),impactA=socialImpact(a,wornSocialImpactOffset353(world,a.id)),impactB=socialImpact(b,wornSocialImpactOffset353(world,b.id));
  expireSocialMemories(a,world.tick);expireSocialMemories(b,world.tick);
  if(kind==='slight'||kind==='insult'){
    addSocialMemory(sb,a.id,kind,world.tick,impactA,{pawn:b,world});
    if(canStartSocialFight(world,a,b)&&socialRandom(sb)<socialFightChance(world,b,a,kind))fight=startSocialFight(world,a,b);
  }else if(world.schemaVersion>=383&&kind==='kind-words'){
    // The Core interaction definition grants KindWords to the recipient
    // only, and its thoughtToMake is a second independent moral occurrence.
    addSocialMemory(sb,a.id,kind,world.tick,impactA,{pawn:b,world});
  }else{
    // Before 383 nullification omitted the whole memory. Core's 383
    // occurrence stays in the list (and can be forgotten), but its opinion
    // is suppressed by the corresponding trait at the reader.
    const unfelt=(p:Pawn)=>world.schemaVersion<383&&(kind==='chitchat'||kind==='deep-talk')&&!!p.traits?.includes('psychopath');
    if(!unfelt(a))addSocialMemory(sa,b.id,kind,world.tick,impactB,{pawn:a,world});if(!unfelt(b))addSocialMemory(sb,a.id,kind,world.tick,impactA,{pawn:b,world});
    if(kind==='chitchat'||kind==='deep-talk'){
      a.skills.social??={level:0,xp:0,dailyXp:0,passion:0};learnSkill(a.skills.social,(kind==='chitchat'?4:10)*1000,a);
    }
  }
  sa.last={otherId:b.id,kind,tick:world.tick,initiated:true};sb.last={otherId:a.id,kind,tick:world.tick,initiated:false};delete sa.wants;
  if(world.schemaVersion>=407){const def=SOCIAL_LOG_DEFS_407[kind];if(def)appendInteraction407(world,def,a,b,fight?['Sentence_SocialFightStarted']:[]);}
  world.events.push({tick:world.tick,type:'need',message:kind==='slight'?`${a.name} a vexé ${b.name}.`:kind==='insult'?`${a.name} a insulté ${b.name}.`:`${SOCIAL_LABELS[kind]} entre ${a.name} et ${b.name}.`});if(world.events.length>80)world.events.splice(0,world.events.length-80);
  return true;
}
/** The patient visit owns its conversation cadence; no passive roll is due for
 * the visitor while the physical visit is active. */
export function visitSocialExchange(world:World,visitor:Pawn,patient:Pawn):boolean {
  if(visitor.recreation.task?.activity!=='visit-sick'||visitor.recreation.task.phase!=='active'||visitor.recreation.task.patientId!==patient.id
    ||!canSocialize(world,visitor,true)||!canSocialize(world,patient,false)||!goodSocialPosition(world,visitor,patient))return false;
  const kind=socialRandom(stateFor(world,visitor))<.8?'chitchat':'deep-talk';
  return exchangeSocial(world,visitor,patient,kind);
}
/** Broad candidates for one synchronous, non-moving social interval. Buckets
 * contain all humans (including prisoners and incapacitated actors); the live
 * eligibility and exact radius tests remain on the reader. Preserve opening
 * array order, because the shared social stream chooses an ordinal. */
class SocialSpatial379 {
 private readonly cells=new Map<number,number[]>();
 private readonly columns:number;
 readonly usable:boolean;
 constructor(readonly world:World,readonly source:readonly Pawn[]){
  this.columns=Math.ceil(world.width/8);this.usable=Number.isSafeInteger(this.columns)&&this.columns>0;
  for(let i=0;this.usable&&i<source.length;i++){
   const p=source[i]!;if(!this.contains(p)){this.usable=false;break;}
   const key=Math.floor(p.z/8)*this.columns+Math.floor(p.x/8),row=this.cells.get(key);if(row)row.push(i);else this.cells.set(key,[i]);
  }
 }
 private contains(p:Pawn):boolean{return Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=0&&p.z>=0&&p.x<this.world.width&&p.z<this.world.height;}
 near(p:Pawn):readonly Pawn[]{
  if(!this.usable||!this.contains(p)||this.source!==this.world.pawns)return this.world.pawns;
  const x=Math.floor(p.x/8),z=Math.floor(p.z/8),height=Math.ceil(this.world.height/8),ordinals:number[]=[];
  for(let row=Math.max(0,z-1);row<=Math.min(height-1,z+1);row++)for(let col=Math.max(0,x-1);col<=Math.min(this.columns-1,x+1);col++){
   const members=this.cells.get(row*this.columns+col);if(members)for(const i of members)ordinals.push(i);
  }
  ordinals.sort((a,b)=>a-b);return ordinals.map(i=>this.source[i]!);
 }
}
/** Hash checks: 60 Core ticks; pending attempts retry every 91 Core ticks.
 * Recipients are sampled uniformly among eligible nearby colonists. */
export function advanceSocial(world:World):void {
  let grid:ShotGrid|undefined;
  let people:RelationshipPeople|undefined;
  for(const p of world.pawns)if(p.social?.fight){
    const other=world.pawns.find(q=>q.id===p.social!.fight!.opponentId);
    if(!other||other.social?.fight?.opponentId!==p.id||p.melee?.order?.auto!=='social'||other.melee?.order?.auto!=='social')finishSocialFight(world,p);
  }
  const owned=!!terrainJournalReadOwner();let spatial:SocialSpatial379|undefined,requests=0;
  const carried=new Set(world.pawns.flatMap(p=>p.rescue?.phase==='carry'?[p.rescue.patientId]:[]));
  for(const p of world.pawns){
    expireSocialMemories(p,world.tick);
    if(p.recreation.task?.activity==='visit-sick'&&p.recreation.task.phase==='active')continue;
    // With no own pending marker, a non-due actor cannot consume the social
    // BodyAssessment or clear a request. Do not skip expiry, draft cleanup of
    // an existing marker, or any pending/ready actor's original checks.
    if(owned&&!p.social?.wants&&(!p.social||!Object.hasOwn(p.social,'wants'))&&((world.tick+p.id)%6!==0||world.tick<=(p.social?.last?.tick??-1000)+32))continue;
    if(!socialMember(world,p,true,carried)){if(p.social)delete p.social.wants;continue;}
    if(p.draft&&p.social)delete p.social.wants;
    const prior=p.social,last=prior?.last?.tick??-1000,pending=!!prior?.wants;
    if(pending?(world.tick*10+p.id)%91>=10:(world.tick+p.id)%6!==0||world.tick<=last+32)continue;
    const s=stateFor(world,p);
    // Schema 354: the billiards shot toil has RandomSocialMode.SuperActive, as social relaxing.
    const intensive=(p.recreation.task?.activity==='social-relax'||p.recreation.task?.activity==='billiards')&&p.recreation.task.phase==='active'&&p.state==='recreating';
    if(!pending&&socialRandom(s)>=60/(p.draft?22000:intensive?550:6600))continue;
    if(world.tick-last<12)continue;
    // At small populations or on the first two queries, the literal scan is
    // cheaper. Only build a page directory for repeated queries, and invalidate
    // it at the actual exchange boundary where a fight can drop passengers.
    if(owned&&++requests>=3&&world.pawns.length>=64&&(!spatial||spatial.source!==world.pawns))spatial=new SocialSpatial379(world,world.pawns);
    const eligibleCandidate=(q:Pawn)=>q!==p&&distanceSquared(p,q)<=36&&sameSocialCircle325(p,q,world.schemaVersion)&&socialMember(world,q,false,carried);
    const candidates=(spatial?.near(p)??world.pawns).filter(eligibleCandidate);
    if(verifyTerrainWriteCaches&&spatial){const expected=world.pawns.filter(eligibleCandidate);if(expected.length!==candidates.length||expected.some((q,i)=>q!==candidates[i]))throw Error('Social spatial candidates changed outside their interval');}
    if(candidates.length){grid??=socialSight(world);const eligible=candidates.filter(q=>goodSocialPosition(world,p,q,grid));
      if(eligible.length){const other=eligible[Math.floor(socialRandom(s)*eligible.length)]!;
        if(world.schemaVersion>=195)people??=captureRelationshipPeople(world);
        const weights=passiveSocialWeights(world,p,other,people),total=weights.chitchat+weights['deep-talk']+weights['kind-words']+weights.slight+weights.insult+weights['romance-attempt']+weights.breakup;
        const roll=socialRandom(s)*(total+(weights['marriage-proposal']??0));
        const kind=roll>=total?'marriage-proposal':roll<weights.chitchat?'chitchat':roll<weights.chitchat+weights['deep-talk']?'deep-talk':roll<weights.chitchat+weights['deep-talk']+weights['kind-words']?'kind-words':roll<weights.chitchat+weights['deep-talk']+weights['kind-words']+weights.slight?'slight':roll<weights.chitchat+weights['deep-talk']+weights['kind-words']+weights.slight+weights.insult?'insult':roll<total-weights.breakup?'romance-attempt':'breakup';
        // Even a future provider with a new physical notifier cannot retain the
        // old broad positions after the exchange. State checks always stay live.
        spatial=undefined;requests=0;
        if(exchangeSocial(world,p,other,kind,grid))continue;
      }
    }
    s.wants=true;
  }
}
