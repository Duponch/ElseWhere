import type {Command,World} from '../sim/types';
import {isDecisionOffer,LETTER_CLASSES_352,type Letter352} from '../sim/letters-352';
import {TICKS_PER_DAY} from '../sim/types';
import type {NativeControl,NativePage} from './native-contract';

export function decisionLetterCommand(letter:Letter352,world:World,accept:boolean):Command|null {
 const offer=letter.offer;
 if(!isDecisionOffer(offer)||offer.outcome||world.tick>=offer.expiresAt||!world.letters352?.stack.includes(letter.id))return null;
 if(offer.kind==='ransom'){
  const demand=world.ransomDemands604?.pending.find(d=>d.id===offer.id);
  return demand&&demand.openedAt===letter.tick&&demand.expiresAt===offer.expiresAt?{type:'answer-ransom',demandId:offer.id,accept}:null;
 }
 if(offer.kind==='arrival'){
  const pending=world.wandererJoins464?.pending??world.arrivals?.pending;
  return pending?.id===offer.id&&pending.openedAt===letter.tick&&pending.expiresAt===offer.expiresAt?{type:'answer-arrival',offerId:offer.id,accept}:null;
 }
 const quest=world.quests?.entries.find(entry=>entry.id===offer.id);
 return quest?.status==='offered'&&quest.offeredAt===letter.tick&&quest.expiresAt===offer.expiresAt?{type:'answer-quest',questId:offer.id,accept}:null;
}

interface LetterDialogActions {
 close():void;
 dismiss():Promise<void>;
 jump?:()=>Promise<void>;
 openQuest?:()=>Promise<void>;
 answer:(accept:boolean)=>Promise<void>;
 /** Core DiaOption.Disable: the accept option stays visible with its reason. */
 acceptBlocked?:string;
 /** Schema 627: Core's GameEnded letter, which stays in the stack until the colony stands again. */
 keepStacked?:boolean;
 newWanderers?:()=>Promise<void>;
}
const outcomeLabel={accepted:'Acceptée',rejected:'Refusée',expired:'Expirée',unavailable:'Carte abandonnée'};
const outcomeText=(decision:{kind:string;outcome?:keyof typeof outcomeLabel}):string=>decision.kind==='ransom'&&decision.outcome==='unavailable'?'Offre retirée':outcomeLabel[decision.outcome!];
function remainingTime(ticks:number):string{
 const minutes=Math.ceil(ticks*1440/TICKS_PER_DAY),hours=Math.floor(minutes/60),rest=minutes%60;
 return hours?(rest?`${hours} h ${rest} min`:`${hours} h`):`${minutes} min`;
}
export function buildNativeLetterDialog(letter:Letter352,tick:number,stacked:boolean,otherMap:boolean,actions:LetterDialogActions,phaseCore=0):NativePage{
 const def=LETTER_CLASSES_352[letter.cls],offer=letter.offer,decision=isDecisionOffer(offer)?offer:undefined;
 const live=!!decision&&stacked&&!decision.outcome&&tick<decision.expiresAt;
 const finish=async(action?:()=>Promise<void>)=>{await action?.();if(!decision&&stacked&&!actions.keepStacked)await actions.dismiss();actions.close();};
 const buttons:NativeControl[]=live?[
  {id:'letter-accept',label:'Accepter',onActivate:()=>actions.answer(true),...actions.acceptBlocked?{disabled:true,disabledReason:actions.acceptBlocked}:{}},
  {id:'letter-reject',label:'Refuser',onActivate:()=>actions.answer(false)},
 ]:[];
 if(actions.newWanderers)buttons.push({id:'letter-new-wanderers',label:'Créer de nouveaux vagabonds',onActivate:actions.newWanderers});
 if(actions.jump)buttons.push({id:'letter-jump',label:'Aller à l’endroit',onActivate:()=>finish(actions.jump)});
 if(actions.openQuest)buttons.push({id:'letter-view-quest',label:'Voir dans Quêtes',onActivate:()=>finish(actions.openQuest)});
 const finalTick=live&&tick+1===decision!.expiresAt&&phaseCore===9;
 buttons.push({
  id:live?'letter-postpone':'letter-close',label:live?'Décider plus tard':'Fermer',
  disabled:finalTick,
  onActivate:()=>finalTick?undefined:live?actions.close():finish(),
 });
 return {id:`native-letter-${letter.id}`,windowType:'letter-dialog',title:letter.title,
  subtitle:`${def.label} · jour ${1+Math.floor(letter.tick/TICKS_PER_DAY)}`,color:def.color,
  layout:'dialog',width:560,modal:true,forcePause:true,closable:false,closeOnCancel:false,
  rows:[
   {id:'letter-text',label:otherMap?'Sur une autre carte':'Lettre',detail:letter.text,presentation:'plain'},
   ...decision?[{id:'letter-decision-status',label:decision.outcome?outcomeText(decision):finalTick?'Dernière occasion de répondre.':live?
    `Il reste ${remainingTime(decision.expiresAt-tick)} de jeu pour répondre.`:'Offre indisponible'}]:[],
  ],actions:buttons};
}
