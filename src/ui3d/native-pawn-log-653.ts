import type {PawnLogReply653} from '../bridge/pawn-log-wire-653';
import type {CoreInteraction407} from '../sim/history-core-defs-407';
import type {PawnLogLine653,PawnLogQuery653} from '../sim/pawn-log-653';
import type {LogPictogram} from '../ui/journal-pictograms';

/** Schema 653: what the open Log and Social tabs hold. The Worker is asked
 * when a tab opens, then at most once a second while it stays open and time
 * goes by; an answer without news costs one short message. */
export type ReadPawnLog653=(query:PawnLogQuery653,mark?:string)=>Promise<PawnLogReply653>;
export interface PawnLogHost653 {readonly read:ReadPawnLog653|undefined;/** Identity of the game and of the map on screen. */readonly scope:string;readonly tick:number;repaint():void}
export const PAWN_LOG_REFRESH_MS_653=1000;
interface Held {scope:string;mark?:string;lines?:readonly PawnLogLine653[];tick:number;at:number;waiting:boolean}
const held=new Map<string,Held>();
/** Undefined until the first answer. */
export function heldPawnLog653(host:PawnLogHost653,query:PawnLogQuery653,now=performance.now()):readonly PawnLogLine653[]|undefined {
  const id=JSON.stringify([query.key,query.all,query.combat,query.social,query.max]);
  let row=held.get(id);
  if(row&&row.scope!==host.scope){held.delete(id);row=undefined;}
  if(!row){
    // The two tabs of one selection: older ones go.
    while(held.size>=4)held.delete(held.keys().next().value!);
    held.set(id,row={scope:host.scope,tick:-1,at:-Infinity,waiting:false});
  }
  if(host.read&&!row.waiting&&row.tick!==host.tick&&now-row.at>=PAWN_LOG_REFRESH_MS_653){
    const asked=row;asked.waiting=true;asked.tick=host.tick;asked.at=now;
    host.read(query,asked.mark).then(reply=>{
      asked.waiting=false;asked.mark=reply.mark;
      if(reply.lines){asked.lines=reply.lines;if(held.get(id)===asked)host.repaint();}
    },()=>{asked.waiting=false;asked.lines??=[];});
  }
  return row.lines;
}
export const resetPawnLogs653=():void=>held.clear();

/** InteractionDef symbols, with the pictograms of Elsewhere. */
export const INTERACTION_ICONS_653:Readonly<Record<CoreInteraction407,LogPictogram>>={
  AnimalChat:'chat',Breakup:'breakup',BuildRapport:'chat',Chitchat:'chat',DeepTalk:'chat',Insult:'insult',KindWords:'kind',MarriageProposal:'romance',
  Nuzzle:'kind',RecruitAttempt:'chat',ReleaseToWild:'chat',RomanceAttempt:'romance',Slight:'insult',SparkJailbreak:'insult',TameAttempt:'chat',TrainAttempt:'chat',
};
export const INTERACTION_LABELS_653:Readonly<Record<CoreInteraction407,string>>={
  AnimalChat:'Parole à un animal',Breakup:'Rupture',BuildRapport:'Mise en confiance',Chitchat:'Bavardage',DeepTalk:'Conversation profonde',Insult:'Insulte',KindWords:'Mots gentils',
  MarriageProposal:'Demande en mariage',Nuzzle:'Marque d’affection',RecruitAttempt:'Tentative de recrutement',ReleaseToWild:'Retour à la vie sauvage',RomanceAttempt:'Avance amoureuse',
  Slight:'Remarque désobligeante',SparkJailbreak:'Incitation à l’évasion',TameAttempt:'Tentative d’apprivoisement',TrainAttempt:'Tentative de dressage',
};
