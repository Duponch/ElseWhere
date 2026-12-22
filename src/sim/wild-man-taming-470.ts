import {recordTale659} from './tales-659.ts';
import {appendInteraction407} from './history-407.ts';
import {incrementRecord652} from './pawn-records-652.ts';
import {isWildHuman470,WILD_MAN_COOLDOWN_CORE_470,WILD_MAN_MIN_HANDLING_470,type WildHuman470,type WildManTame470} from './wild-man-state-470.ts';
import {isColonist} from './affiliation.ts';
import {backgroundWorkRefusal} from './colonist-backgrounds.ts';
import {medicalWorkRefusal,pawnBody} from './health-rules.ts';
import {allowedAreaAllows} from './allowed-area-state.ts';
import {workPriority} from './work-types.ts';
import {adjacent,routeToJob,type Reachability} from './pathfinding.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {reservedSource} from './materials.ts';
import {pileById,appendPileEntries,splicePileEntries} from './pile-identity-directory.ts';
import {assignPileOwner} from './pile-index.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {copyPileCondition} from './pile-condition.ts';
import {ingestFoodRisk} from './food-hygiene.ts';
import {tameChance} from './animal-handling.ts';
import {healthRandom} from './health.ts';
import {useInspiration360} from './inspirations-360.ts';
import {mentalState} from './mental-state.ts';
import {commitJoinedPlayer259} from './world-affiliation-259.ts';
import {enableAndInitializeWork} from './work-initialization.ts';
import {notePopulationGain320} from './population-intent-320.ts';
import {learnSkill} from './skills.ts';
import {FOOD_ITEMS} from './food-policy.ts';
import {releaseIdleWander300} from './idle-wander-300.ts';
import {markHumanMentalThreat379} from './human-threat-candidates-379.ts';
import {addSocialMemory,expireSocialMemories,socialSeed} from './social-state.ts';
import {releaseWork} from './work-release.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,CommandResult,Pawn,World} from './types.ts';

/** Supported physical raw food (Core's RawBad/RawTasty ceiling). Prepared
 * meals, fertilized eggs, drugs and hay never become taming ingredients. */
export function wildHumanTamingFood470(item:ItemId):boolean {
 return (FOOD_ITEMS as readonly string[]).includes(item)&&ITEM_DEFINITIONS[item].kind==='food'&&ITEM_DEFINITIONS[item].nutrition>0
  &&item!=='legacy-portion'&&item!=='hay'&&item!=='pemmican'&&item!=='chocolate'
  &&!item.endsWith('-meal')&&!item.endsWith('-fertilized')&&item!=='ambrosia';
}
function handler(p:Pawn):boolean {
 const c=pawnBody(p).capacities;
 return isColonist(p)&&!p.prisoner&&!p.draft&&!p.mental?.crisis&&!p.flee&&!p.interruptedCargo&&!medicalWorkRefusal(p)
  &&!backgroundWorkRefusal(p,'handle')&&workPriority(p,'handle')>0&&(p.skills.animals?.level??0)>=WILD_MAN_MIN_HANDLING_470
  &&c.talking>0&&c.hearing>0&&c.manipulation>0;
}
function available(w:World,p:Pawn):p is WildHuman470 {
 return isWildHuman470(p)&&!p.prisoner&&!p.visitor&&!p.raid&&!p.podRescue&&!p.health?.death
  &&!['dead','downed','sleeping'].includes(p.state)&&!p.need&&!p.recreation.task&&!p.mental?.crisis&&!p.burning&&!p.flee&&!p.rescue
  &&(p.stun?.untilCore??0)<=w.tick*10;
}
export const wildHumanTameable470=(w:World,p:Pawn):p is WildHuman470=>w.schemaVersion>=470&&available(w,p);
export const wildHumanTameClaimed470=(w:World,id:number,except?:number)=>w.pawns.some(p=>p.id!==except&&(p as WildHuman470).wildManTame470?.targetId===id);
export function wildHumanHandlingWanted470(w:World,p:Pawn):boolean {
 return w.schemaVersion>=470&&handler(p)&&w.pawns.some(a=>available(w,a)&&a.wildMan470?.designated
  &&w.tick*10-(a.wildMan470.lastAttemptCore??-WILD_MAN_COOLDOWN_CORE_470)>=WILD_MAN_COOLDOWN_CORE_470
  &&!wildHumanTameClaimed470(w,a.id)&&allowedAreaAllows(w,p,a));
}
export interface WildHumanTameProposal470 {task:WildManTame470;path:Cell[];target:Cell}
export function wildHumanTameProposal470(w:World,p:Pawn,reach:Reachability,only?:number):WildHumanTameProposal470|undefined {
 if(!wildHumanHandlingWanted470(w,p))return;
 const targets=w.pawns.filter(a=>(only===undefined||a.id===only)&&available(w,a)&&a.wildMan470?.designated&&!wildHumanTameClaimed470(w,a.id)
  &&w.tick*10-(a.wildMan470.lastAttemptCore??-WILD_MAN_COOLDOWN_CORE_470)>=WILD_MAN_COOLDOWN_CORE_470&&allowedAreaAllows(w,p,a))
  .sort((a,b)=>(a.x-p.x)**2+(a.z-p.z)**2-((b.x-p.x)**2+(b.z-p.z)**2)||a.id-b.id);
 const sources=w.piles.filter(s=>(s.owner.type==='ground'&&allowedAreaAllows(w,p,s.owner)||s.owner.type==='inventory'&&s.owner.pawnId===p.id)&&!s.forbidden&&wildHumanTamingFood470(s.item))
  .sort((a,b)=>a.id-b.id);
 for(const a of targets){
  if(!routeToJob(w,a,reach,false))continue;
  for(const s of sources){
   // Adult human food max is one nutrition. The two real feeds each need
   // 15%; a material's real nutrition determines the finite collected units.
   const feedUnits=Math.ceil(.15/(ITEM_DEFINITIONS[s.item].nutrition/100)),quantity=feedUnits*2;
   if(s.quantity-reservedSource(w,s.id)<quantity)continue;
   const path=s.owner.type==='ground'?routeToJob(w,s.owner,reach,true):[];if(!path)continue;
   return {task:{targetId:a.id,sourcePileId:s.id,carryPileId:null,quantity,feedUnits,phase:'pickup',step:0,progress:0},path,target:s.owner.type==='ground'?s.owner:p};
  }
 }
}
export function startWildHumanTame470(p:WildHuman470,proposal:WildHumanTameProposal470):void {
 p.wildManTame470=proposal.task;p.path=proposal.path;p.state=proposal.path.length?'moving':'working';p.planCooldown=0;
}
export function applyWildHumanTaming470(w:World,command:{pawnId:number;enabled:boolean}):CommandResult {
 const p=w.pawns.find(p=>p.id===command.pawnId);
 if(w.schemaVersion<470||!Number.isSafeInteger(command.pawnId)||typeof command.enabled!=='boolean'||!p||!available(w,p))
  return {ok:false,code:'invalid-command',reason:'Choisissez une personne sauvage libre et consciente.'};
 if(command.enabled)p.wildMan470!.designated=true;else{
  delete p.wildMan470!.designated;
  for(const worker of w.pawns)if((worker as WildHuman470).wildManTame470?.targetId===p.id)releaseWork(w,worker);
 }
 return {ok:true};
}
/** A physical contact can hold its recipient; a distant claim never does. */
export function wildHumanHeld470(w:World,p:Pawn):boolean {
 return w.pawns.some(worker=>{
  const task=(worker as WildHuman470).wildManTame470;
  return task?.targetId===p.id&&task.phase==='interact'&&handler(worker)&&adjacent(worker,p)&&worker.moveCooldown===0;
 });
}
export function processWildHumanTame470(w:World,p:WildHuman470,ctx:NeedContext):void {
 const t=p.wildManTame470;if(!t)return;
 const a=w.pawns.find(a=>a.id===t.targetId);
 const stop=()=>{releaseWork(w,p);};
 if(!handler(p)||!a||!available(w,a)||!a.wildMan470?.designated||!allowedAreaAllows(w,p,a)||wildHumanTameClaimed470(w,a.id,p.id)){stop();return;}
 if(t.phase==='pickup'){
  const s=pileById(w,t.sourcePileId);
  if(!s||!(s.owner.type==='ground'||s.owner.type==='inventory'&&s.owner.pawnId===p.id)||s.forbidden||!wildHumanTamingFood470(s.item)||s.quantity-reservedSource(w,s.id,p.id)<t.quantity){stop();return;}
  if(s.owner.type==='ground'&&!adjacent(p,s.owner)&&!(p.x===s.owner.x&&p.z===s.owner.z)){ctx.move(s.owner,false);return;}
  if(s.quantity===t.quantity){assignPileOwner(s,{type:'inventory',pawnId:p.id});t.carryPileId=s.id;}
  else{
   if(w.piles.length>=32768||!Number.isSafeInteger(w.nextId+1)){stop();return;}
   markPileContentWrite379(s).quantity-=t.quantity;t.carryPileId=w.nextId++;
   appendPileEntries(w.piles,{id:t.carryPileId,kind:'food',item:s.item,quantity:t.quantity,owner:{type:'inventory',pawnId:p.id},...copyPileCondition(s)});
  }
  t.phase='approach';p.path=[];p.state='moving';return;
 }
 const food=t.carryPileId===null?undefined:pileById(w,t.carryPileId);
 if(t.quantity>0&&(!food||food.owner.type!=='inventory'||food.owner.pawnId!==p.id||food.quantity!==t.quantity||!wildHumanTamingFood470(food.item))){stop();return;}
 if(!adjacent(p,a)||(a.motion?.end??0)>w.tick){t.phase='approach';t.progress=0;if(!adjacent(p,a))ctx.move(a,false);return;}
 releaseIdleWander300(a);
 t.phase='interact';p.path=[];p.state='working';
 if(t.step===5&&t.progress===0){
  if(w.tick*10-(a.wildMan470.lastAttemptCore??-WILD_MAN_COOLDOWN_CORE_470)<WILD_MAN_COOLDOWN_CORE_470){stop();return;}
  a.wildMan470.lastAttemptCore=w.tick*10;
 }
 const feeding=t.step===2||t.step===4;
 const duration=feeding?Math.ceil(27*t.feedUnits*(ITEM_DEFINITIONS[food!.item].nutrition/100)/.15):t.step===5?35:27;
 if(++t.progress<duration)return;
 t.progress=0;
 if(feeding){
  const units=t.feedUnits,consumed=food!;
  markPileContentWrite379(consumed).quantity-=units;t.quantity-=units;
  a.hunger=Math.min(100,a.hunger+units*ITEM_DEFINITIONS[consumed.item].nutrition);
  ingestFoodRisk(w,a,consumed,true);
  if(consumed.quantity===0){splicePileEntries(w.piles,w.piles.indexOf(consumed),1);t.carryPileId=null;}
 }else if(t.step<5){
  appendInteraction407(w,'AnimalChat',p,a);
  if(p.skills.animals)learnSkill(p.skills.animals,70000,p);
 }
 if(t.step<5){t.step=(t.step+1) as WildManTame470['step'];return;}
 if(p.skills.animals)learnSkill(p.skills.animals,90000,p);
 const chance=Math.fround(tameChance(p,w.schemaVersion)*.5);
 if(useInspiration360(w,p,'taming')||healthRandom(w)<chance){
  // Change allegiance of the same human; retain all identity, relations,
  // health and item owners. No animal adoption or new persona is involved.
  commitJoinedPlayer259(w,a);a.faction='colony';delete a.wildMan470;incrementRecord652(w,p,'PrisonersRecruited');recordTale659(w,'Recruited',[p,a]);
  const social=a.social??={rng:socialSeed(w.seed,a.id),memories:[]};expireSocialMemories(a,w.tick);addSocialMemory(social,p.id,'recruited-me',w.tick,1,{pawn:a,world:w});
  enableAndInitializeWork(a);notePopulationGain320(w);appendInteraction407(w,'TameAttempt',p,a,['Sentence_RecruitAttemptAccepted']);ctx.event(`${a.name} rejoint la colonie après son apprivoisement.`);
 }else{
  appendInteraction407(w,'TameAttempt',p,a,['Sentence_RecruitAttemptRejected']);ctx.event(`${p.name} n’a pas réussi à apprivoiser ${a.name}.`);
  if(healthRandom(w)<.1){
   releaseWork(w,a);mentalState(a).crisis={kind:'berserk',age:0,target:null,waitUntil:0,targetId:null,jobUntilCore:null,notMood362:true};incrementRecord652(w,a,'TimesInMentalState');
   markHumanMentalThreat379(w,a);
  }
 }
 stop();
}
