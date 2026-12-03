import type {ImportContext} from './convert.ts';
import {items,num,text,type XmlNode} from './xml.ts';
import {referencedThingId} from './rws-save.ts';
import {isLetter352,type Letter352} from '../../sim/letters-352.ts';
import {registeredMapId} from '../../sim/world-map-context.ts';
import {effectiveCore297} from '../../sim/core-phase-297.ts';
import {WANDERER_JOIN_TIMEOUT_464,type WandererWorld464} from '../../sim/wanderer-join-464.ts';

const cls=(n:XmlNode)=>n.attrs?.Class?.split('.').at(-1);
const integer=(n:unknown,min=0):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min;
const empty=(value:string|undefined)=>!value||value==='null';
const references=(n:XmlNode,key:string)=>items(n,key).map(p=>referencedThingId(text(p))).filter((id):id is string=>!!id);
/** Read the real pre-decision graph. A root name is not an executable receipt.
 * Returns a reason without changing the existing quest/person/archive on any
 * refusal. Invoke after importHistory and importWorldPeople, inside the active
 * WandererJoins case of importRwsWorldQuests (before its generic refusal). */
export function importWandererJoin464(ctx:ImportContext,q:XmlNode):string|undefined {
 const w=ctx.w as WandererWorld464,id=num(q,'id'),mapId=registeredMapId(w);
 if(w.schemaVersion<464||text(q,'root')!=='WandererJoins'||text(q,'ended')==='True'||!integer(id)||mapId===undefined||w.wandererJoins464?.pending)return 'Offre d’accueil inactive, dupliquée ou sans carte réelle.';
 const questRef=`Quest_${id}`,parts=items(q,'parts');
 const source=[...items(ctx.save.game,'history/archive/archivables'),...items(ctx.save.game,'letterStack/letters')].filter(n=>cls(n)==='ChoiceLetter_AcceptJoiner'&&text(n,'quest')===questRef);
 const unique=new Map(source.map(n=>[num(n,'ID'),n]));
 if(unique.size!==1)return 'ChoiceLetter_AcceptJoiner source absente ou ambiguë ; aucun nouveau courrier créé.';
 const letter=[...unique.values()][0]!,letterId=num(letter,'ID'),opened=num(letter,'arrivalTick'),expires=num(letter,'disappearAtTick'),accept=text(letter,'signalAccept'),reject=text(letter,'signalReject');
 if(!integer(letterId)||!integer(opened)||!integer(expires)||expires-opened!==60000||expires<=ctx.save.ticksGame||accept!==`${questRef}.Accept`||reject!==`${questRef}.Reject`||text(letter,'def')!=='AcceptJoiner')return 'Délais ou signaux originaux de la lettre d’accueil non représentables.';
 const override=text(letter,'overrideMap'),sourceMapId=num(ctx.map.node,'uniqueID');
 if(!empty(override)&&override!==`Map_${sourceMapId}`)return 'La lettre d’accueil vise une autre carte ; aucun transfert implicite.';
 const archive=w.letters352?.archive.filter((e):e is Letter352=>isLetter352(e)&&e.source407?.sourceId===letterId&&e.source407.quest===questRef)??[];
 if(archive.length!==1||!isLetter352(archive[0]!)||!w.letters352?.stack.includes(archive[0]!.id)||archive[0]!.offer)return 'La vraie lettre d’accueil n’a pas été reprise dans la pile des archives.';
 const archiveLetter=archive[0]!;
 // Expand only deterministic one-shot wires. Random and conditional signal
 // dispatch is not equivalent to a simple choice and is refused explicitly.
 const reached=(start:string)=>{
  const signals=new Set([start]);let changed=true;
  while(changed){changed=false;for(const p of parts)if(signals.has(text(p,'inSignal')??'')){
   const type=cls(p);if(type==='QuestPart_Pass'){const out=text(p,'outSignal');if(out&&!signals.has(out)){signals.add(out);changed=true;}}
   else if(type==='QuestPart_PassOutMany')for(const out of items(p,'outSignals').map(n=>text(n)).filter((v):v is string=>!!v))if(!signals.has(out)){signals.add(out);changed=true;}
  }}return parts.filter(p=>signals.has(text(p,'inSignal')??''));
 };
 const a=reached(accept),r=reached(reject),allowedA=['QuestPart_Pass','QuestPart_PassOutMany','QuestPart_SetFaction','QuestPart_PawnsArrive','QuestPart_QuestEnd'],allowedR=['QuestPart_Pass','QuestPart_PassOutMany','QuestPart_GiveDiedOrDownedThoughts','QuestPart_QuestEnd'];
 if(a.some(p=>!allowedA.includes(cls(p)??''))||r.some(p=>!allowedR.includes(cls(p)??''))||[...a,...r].some(p=>![undefined,'OngoingOnly'].includes(text(p,'signalListenMode'))))return 'Une branche de décision a des effets ou un répartiteur de signaux sans équivalent natif.';
 const one=(list:XmlNode[],type:string)=>{const found=list.filter(p=>cls(p)===type);return found.length===1?found[0]:undefined;};
 const faction=one(a,'QuestPart_SetFaction'),arrive=one(a,'QuestPart_PawnsArrive'),endA=one(a,'QuestPart_QuestEnd'),thought=one(r,'QuestPart_GiveDiedOrDownedThoughts'),endR=one(r,'QuestPart_QuestEnd');
 const pawns=arrive?references(arrive,'pawns'):[];
 if(!faction||!arrive||!endA||!thought||!endR||pawns.length!==1||references(faction,'things').join()!==pawns[0]||referencedThingId(text(thought,'aboutPawn'))!==pawns[0]||text(faction,'faction')!==ctx.save.playerFaction||text(thought,'thoughtsKind')!=='DeniedJoining'||text(endA,'outcome')!=='Success'||text(endR,'outcome')!=='Fail')return 'Acceptation, affiliation ou pensée de refus ne correspondent pas au graphe Core.';
 if(text(arrive,'mapParent')!==ctx.map.parent||![undefined,'EdgeWalkIn','null'].includes(text(arrive,'arrivalMode'))||text(arrive,'joinPlayer')==='True'||!empty(text(arrive,'customLetterDef'))||!empty(text(arrive,'customLetterLabel'))||!empty(text(arrive,'customLetterText'))||text(arrive,'sendStandardLetter')==='False')return 'Arrivée personnalisée sans continuation équivalente.';
 const spawnNear=text(arrive,'spawnNear');if(spawnNear&&!['(-1000, -1000, -1000)','(-1000,-1000,-1000)'].includes(spawnNear)||text(arrive,'addPawnsToLookTargets')==='False')return 'Point d’arrivée ou cibles de lettre personnalisés non repris.';
 if([...a,...r].filter(p=>cls(p)==='QuestPart_QuestEnd').some(p=>text(p,'sendLetter')==='True'||text(p,'playSound')==='True'))return 'La fin de quête porte une lettre ou un son supplémentaire non repris.';
 const delays=parts.filter(p=>cls(p)==='QuestPart_Delay'&&text(p,'state')==='Enabled'&&num(p,'delayTicks')===60000&&num(p,'enableTick')===opened);
 if(delays.length!==1)return 'Le délai de fin de la quête ne correspond pas à celui de la lettre.';
 const timer=delays[0]!,outputs=items(timer,'outSignalsCompleted').map(n=>text(n)).filter((v):v is string=>!!v);
 const timeout=outputs.flatMap(reached),endT=one(timeout,'QuestPart_QuestEnd');
 if(!endT||text(endT,'outcome')!=='Fail'||timeout.some(p=>!['QuestPart_Pass','QuestPart_PassOutMany','QuestPart_QuestEnd'].includes(cls(p)??''))||text(timer,'reactivatable')==='True'||text(timer,'waitUntilPlayerHasHomeMap')==='True')return 'Le signal d’échéance comporte une branche non équivalente.';
 const pawnId=ctx.thingIds.get(pawns[0]!),row=w.worldPawns?.owners.find(r=>r.kind==='human'&&r.actor.id===pawnId);
 if(!row||row.kind!=='human'||!row.originUnrecorded391||row.actor.state==='dead'||row.actor.health?.death||row.captivity261||row.keepForever)return 'La personne hors carte exacte manque ou possède une autre réservation permanente.';
 const localOpenedCore=effectiveCore297(w)+opened-ctx.save.ticksGame,localExpiresCore=effectiveCore297(w)+expires-ctx.save.ticksGame;
 // Existing choice clocks are whole local ticks. A fractional source deadline
 // is kept declared as a model refusal, never rounded into a false exact one.
 if(localOpenedCore<0||localOpenedCore%10||localExpiresCore%10)return 'Échéance Core entre deux ticks locaux : représentation exacte absente, offre laissée déclarée.';
 const openedAt=localOpenedCore/10,expiresAt=localExpiresCore/10;
 if(expiresAt!==openedAt+WANDERER_JOIN_TIMEOUT_464)return 'Durée locale source incohérente.';
 // No regenerated letter, ID, person, gear, birthday or faction. Only attach
 // the real archived choice to its already admitted, sole physical owner.
 const offer={id:(w.wandererJoins464?.serial??0)+1,pawnId:row.actor.id,openedAt,expiresAt};
 row.keepForever=true;w.wandererJoins464={serial:offer.id,pending:offer};archiveLetter.mapId=mapId;archiveLetter.offer={kind:'arrival',id:offer.id,expiresAt};
}
