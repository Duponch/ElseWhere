import {effectiveCore297} from '../../sim/core-phase-297.ts';
import {plainCoreText} from './core-text.ts';
import {registerDelayedRewards445} from '../../sim/delayed-reward-save-445.ts';
import {DELAYED_REWARD_LIMIT_445,REWARD_POD_LIMIT_445,type QueuedReward445,type RewardPackage445} from '../../sim/delayed-rewards-445.ts';
import {validQuestReceipt408,type QuestReceipt408} from '../../sim/quest-receipts-408.ts';
import {emptyPodContents409} from '../../sim/transport-flight-409.ts';
import {importPodPayload410} from './import-transport-pods-410.ts';
import {isolated} from './import-world-people.ts';
import {readThing,referencedThingId} from './rws-save.ts';
import {items,num,text,type XmlNode} from './xml.ts';
import type {ImportContext} from './convert.ts';

const cls=(n:XmlNode)=>n.attrs?.Class?.split('.').at(-1);
const integer=(n:unknown,min=0):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min;
const no=(n:XmlNode,key:string)=>text(n,key)===undefined||text(n,key)==='False';
const empty=(n:XmlNode,key:string)=>!text(n,key)||text(n,key)==='null';

/** Admit only the saved vanilla graph; class/root names alone are not proof.
 * No caller, reward generator, faction, pawn or missing Thing is synthesized. */
export function importDelayedReward445(ctx:ImportContext,q:XmlNode):string|undefined {
 const w=ctx.w,id=num(q,'id'),parts=items(q,'parts');
 if(w.schemaVersion<445||text(q,'root')!=='DelayedRewardDropPods'||!integer(id)||!no(q,'ended'))return 'Racine ou état différé non admissible.';
 const allowed=['QuestPart_Delay','QuestPart_DropPods','QuestPart_QuestEnd','QuestPart_ReservePawns','QuestPart_ReserveFaction'];
 if(parts.some(p=>!allowed.includes(cls(p)??'')))return 'Branche de quête supplémentaire sans règle native correspondante.';
 const exactly=(name:string)=>{const a=parts.filter(p=>cls(p)===name);return a.length===1?a[0]:undefined;};
 const delay=exactly('QuestPart_Delay'),drop=exactly('QuestPart_DropPods'),end=exactly('QuestPart_QuestEnd');
 if(!delay||!drop||!end||text(delay,'state')!=='Enabled'||!no(delay,'reactivatable')||!empty(delay,'inSignalDisable')||!no(delay,'waitUntilPlayerHasHomeMap')||
  parts.indexOf(drop)>parts.indexOf(end)||![undefined,'OngoingOnly'].includes(text(drop,'signalListenMode'))||![undefined,'OngoingOnly'].includes(text(end,'signalListenMode')))
  return 'Délai ou ordre de signaux Core sans continuation native exacte.';
 const enabled=num(delay,'enableTick'),duration=num(delay,'delayTicks')??0,signal=text(drop,'inSignal'),outputs=items(delay,'outSignalsCompleted').map(n=>text(n));
 // QuestGenUtility.RunInner creates a generated signal listed in the delay;
 // it is not generally the delay's implicit PartN.Completed signal.
 if(!integer(enabled)||!integer(duration)||!Number.isSafeInteger(enabled+duration)||!signal||outputs.length!==1||outputs[0]!==signal||text(end,'inSignal')!==signal||
  ![undefined,'Unknown'].includes(text(end,'outcome'))||!no(end,'sendLetter')||!no(end,'playSound'))return 'Graphe de fin/récompense différent de la racine Core.';
 if(!no(drop,'joinPlayer')||!no(drop,'makePrisoners')||!no(drop,'useTradeDropSpot')||!no(drop,'allowFogged')||!empty(drop,'outSignalResult')||
  text(drop,'destroyItemsOnCleanup')!=='True'||items(drop,'pawns').length||items(drop,'pawnsInContainers').length||items(drop,'thingDefs').length||
  !empty(drop,'faction')||!empty(drop,'customLetterDef')||!no(drop,'dropAllInSamePod')||text(drop,'sendStandardLetter')==='False')
  return 'Options de capsule, passagers ou récompenses à produire non repris dans cette branche.';
 const spot=text(drop,'dropSpot');if(spot&&!['(-1000, -1000, -1000)','(-1000,-1000,-1000)'].includes(spot))return 'Point de chute personnalisé sans règle de placement correspondante.';
 const mapParent=text(drop,'mapParent'),source=ctx.save.maps.find(m=>m.parent===mapParent);
 const mapId=source===ctx.map?(w.worldMaps?.rootMapId??0):[...ctx.secondarySources??[]].find(([,m])=>m===source)?.[0];
 if(!mapParent||!source||mapId===undefined||mapId===null)return 'Carte destinataire sauvegardée sans propriétaire natif.';
 const sourceThings=items(drop,'items').map(n=>readThing(n));
 if(!sourceThings.length||sourceThings.length>64||sourceThings.some(t=>t.cls==='Pawn'||!t.id||!integer(t.stack,1)||t.def==='MinifiedThing'||t.def==='MinifiedTree'))return 'Manifeste physique absent, trop grand ou propriétaire spécialisé non admissible.';
 const prior=w.delayedRewards445;
 if((prior?.waiting.length??0)>=DELAYED_REWARD_LIMIT_445||prior?.waiting.some(e=>e.quest.id===id)||prior?.pods.some(p=>p.questId===id)||
  (prior?.pods.length??0)+(prior?.waiting.reduce((n,e)=>n+e.packages.length,0)??0)+sourceThings.length>REWARD_POD_LIMIT_445||w.history407?.quests408?.some(e=>e.id===id))return 'Quête différée dupliquée ou registre plein.';
 const draft=isolated(ctx);for(const [key,value] of ctx.thingIds)draft.thingIds.set(key,value);
 const packages:RewardPackage445[]=[];
 for(const thing of sourceThings){
  const podId=draft.w.nextId++,payload=emptyPodContents409(),lost=importPodPayload410(draft,{id:podId,x:0,z:0},payload,[thing],true);
  if(lost||payload.people.length||payload.animals.length||!payload.piles.length||payload.piles.some(p=>p.egg||p.owner.type!=='ground'))return 'Au moins un objet original ne peut être repris complètement ; aucun lot partiel créé.';
  for(const p of payload.piles)if(p.rot)p.rot={...p.rot,atTick:w.tick,rate:0};
  packages.push({id:podId,items:payload.piles});
 }
 const reservedPawns=parts.filter(p=>cls(p)==='QuestPart_ReservePawns').flatMap(p=>items(p,'pawns')).map(n=>ctx.thingIds.get(referencedThingId(text(n))??''));
 const reservedFactions=parts.filter(p=>cls(p)==='QuestPart_ReserveFaction').map(p=>ctx.factionIds?.get(text(p,'faction')??''));
 if(reservedPawns.some(id=>id===undefined)||reservedFactions.some(id=>id===undefined)||reservedFactions.length>1)return 'Réservation de donneur ou de faction sans identité reprise.';
 const rawTitle=text(q,'name'),rawBody=text(q,'description');
 const title=(rawTitle===undefined?'':plainCoreText(rawTitle).trim())||'Récompense différée',body=rawBody===undefined?undefined:plainCoreText(rawBody).trim()||undefined;
 const receipt:QuestReceipt408={id,root:'DelayedRewardDropPods',title,outcome:'Unknown',hidden:true,parts:parts.map(p=>p.attrs!.Class!),...body?{body}:{}};
 for(const [xml,key] of [['appearanceTick','appearanceCore'],['acceptanceTick','acceptanceCore']] as const){const v=num(q,xml);if(integer(v))receipt[key]=v;}
 if(!validQuestReceipt408(receipt))return 'Dossier source trop long ou non représentable.';
 const customLetterLabel=text(drop,'customLetterLabel'),customLetterText=text(drop,'customLetterText');
 if([customLetterLabel,customLetterText].some(t=>t&&/[{}\[\]]/.test(t)))return 'Variables de lettre Core non résolues dans cette livraison.';
 const entry:QueuedReward445={quest:receipt,mapId,heldAt:w.tick,dueAtCore:effectiveCore297(w)+Math.max(0,enabled+duration-ctx.save.ticksGame),packages,
  ...customLetterLabel&&customLetterLabel!=='null'?{customLetterLabel}:{},...customLetterText&&customLetterText!=='null'?{customLetterText}:{},
  ...reservedPawns.length?{reservedPawnIds:[...new Set(reservedPawns as number[])]}:{},...reservedFactions.length?{reservedFactionId:reservedFactions[0]!}:{}};
 const state={revision:1 as const,waiting:[...prior?.waiting??[],entry],pods:[...prior?.pods??[]]},proposed={...w,nextId:draft.w.nextId,delayedRewards445:state};
 const error=registerDelayedRewards445(proposed,w.schemaVersion,new Set())[0];if(error)return `Propriétaire différé invalide (${error}).`;
 w.nextId=draft.w.nextId;w.delayedRewards445=state;
 for(const [key,value] of draft.thingIds)ctx.thingIds.set(key,value);ctx.notes.merge(draft.notes);
}
