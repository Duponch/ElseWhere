import {civilianAdmissionFits} from '../../sim/civilian-away.ts';
import {effectiveCore297} from '../../sim/core-phase-297.ts';
import {ASSIST_COLONY_SCHEMA_482,type AssistColonyGroup482,type AssistColonyPhase482} from '../../sim/assist-colony-state-482.ts';
import {isWorldFactionDef256,WORLD_FACTION_DEFINITIONS_256} from '../../sim/world-faction-catalog.ts';
import type {Cell,Pawn} from '../../sim/types.ts';
import type {ImportContext} from './convert.ts';
import {parseCell,referencedThingId,type RwsThing} from './rws-save.ts';
import {at,dictionary,isNull,items,num,text,type XmlNode} from './xml.ts';

const phases:readonly AssistColonyPhase482[]=['hunt','travel','defend','exit','dig','panic'];
const duties:readonly string[]=['HuntEnemiesIndividual','TravelOrLeave','Defend','ExitMapBest','ExitMapBest','ExitMapRandom'];
const integer=(n:unknown,min:number,max:number):n is number=>Number.isSafeInteger(n)&&Number(n)>=min&&Number(n)<=max;
const sourceClass=(node:XmlNode|undefined,name:string)=>[name,'RimWorld.'+name,'Verse.AI.Group.'+name,'Verse.AI.'+name].includes(node?.attrs?.Class??'');

/** A Lord list is references to originals, never another human owner. Only
 * complete, unshared cohorts with readable graph data are admitted. */
export function prepareAssistColony482(ctx:ImportContext,reservedPeople=0):{
 byPawn:ReadonlyMap<string,AssistColonyGroup482>;
 attach(p:Pawn,t:RwsThing):void;
 publish():void;
}|undefined {
 const {w,map,save,notes}=ctx,registry=w.worldFactions;
 if(w.schemaVersion<ASSIST_COLONY_SCHEMA_482||!ctx.factionIds||!w.worldPawns||!registry)return;
 const lords=items(map.node,'lordManager/lords');
 if(!lords.some(l=>sourceClass(at(l,'lordJob'),'LordJob_AssistColony')))return;
 const candidates=new Map<string,RwsThing|undefined>(),owners=new Map<string,number>(),lordIds=new Map<number,number>();
 for(const t of map.things)if(t.cls==='Pawn'&&t.def==='Human'&&t.id)candidates.set(t.id,candidates.has(t.id)?undefined:t);
 for(const lord of lords){
  const id=num(lord,'loadID')??0;lordIds.set(id,(lordIds.get(id)??0)+1);
  for(const entry of items(lord,'ownedPawns')){const ref=referencedThingId(text(entry));if(ref)owners.set(ref,(owners.get(ref)??0)+1);}
 }
 const byPawn=new Map<string,AssistColonyGroup482>(),groups:{group:AssistColonyGroup482;refs:string[]}[]=[];
 const now=effectiveCore297(w);
 const cell=(value:string|undefined):Cell|undefined=>{const parsed=parseCell(value);if(!parsed)return;const local=ctx.coordinates.cell(parsed);return ctx.inside(local)?local:undefined;};
 const border=(c:Cell)=>c.x===0||c.z===0||c.x===w.width-1||c.z===w.height-1;
 for(const lord of lords){
  const job=at(lord,'lordJob');if(!sourceClass(job,'LordJob_AssistColony'))continue;
  const lordId=num(lord,'loadID')??0,fail=(why:string)=>notes.lost('colonists',`Lord de renforts ${lordId} : ${why}.`);
  const faction=text(lord,'faction'),factionId=faction&&ctx.factionIds.get(faction),definition=registry.factions.find(f=>f.id===factionId);
  if(!integer(lordId,0,2147483647)||lordIds.get(lordId)!==1||!factionId||faction===save.playerFaction||text(job,'faction')!==faction||
     !definition||definition.hidden||definition.lifecycle259?.temporary||!isWorldFactionDef256(definition.def)||!WORLD_FACTION_DEFINITIONS_256[definition.def].humanlike){
   fail('identité ou faction étrangère du Lord non résolue');continue;
  }
  const index=num(lord,'curLordToilIdx'),ticks=num(lord,'ticksInToil')??0;
  if(!integer(index,0,w.schemaVersion>=489?5:4)||!integer(ticks,0,now)){fail('phase du graphe ou durée Core non représentable');continue;}
  const phase=phases[index]!,refs=items(lord,'ownedPawns').map(n=>referencedThingId(text(n)));
  if(!refs.length||!refs.every(ref=>{
   const t=ref?candidates.get(ref):undefined;
   if(!t?.pos||owners.get(t.id)!==1||t.faction!==faction||text(t.node,'kindDef')==='WildMan'||text(t.node,'guest/hostFaction')!==undefined||
      text(t.node,'guest/guestStatus')==='Prisoner'||text(t.node,'healthTracker/healthState')==='Dead'||
      (!isNull(at(t.node,'mindState/mentalStateHandler/curState'))&&(phase!=='panic'||!rawPanic489(at(t.node,'mindState/mentalStateHandler/curState')))))return false;
   const local=ctx.coordinates.cell(t.pos);
   return ctx.inside(local)&&w.tiles[ctx.index(local)]?.terrain!=='rock'&&text(t.node,'mindState/duty/def')===duties[index];
  })||!civilianAdmissionFits(w,reservedPeople+byPawn.size+refs.length)){
   fail('cohorte incomplète, partagée, hors carte ou mission individuelle illisible');continue;
  }
  const dataNode=at(lord,'lordToilData'),triggerNode=at(lord,'triggerData');
  if(!validDictionary(dataNode)||!validDictionary(triggerNode)){fail('dictionnaire de phases ou de compteurs incomplet');continue;}
  const data=dictionary(dataNode),triggers=dictionary(triggerNode);
  // Lord.SetJob may prepend one auto-flee transition for each of the five
  // ordinary toils. Neither variant adds trigger data of its own. The saved
  // timer-key pair therefore proves the graph's actual trigger offset.
  const timerKeys=triggers.map(([key])=>num(key)).sort((a,b)=>a!-b!);
  const triggerOffset=timerKeys.length===2&&timerKeys[0]===1&&timerKeys[1]===5?0:
   timerKeys.length===2&&timerKeys[0]===6&&timerKeys[1]===10?5:undefined;
  if(phase==='panic'&&triggerOffset!==5){fail('phase de panique sans transitions automatiques prouvées');continue;}
  if(triggerOffset===undefined||triggers.some(([,value])=>!sourceClass(value,'TriggerData_TicksPassed'))){fail('indexation des compteurs du graphe non résolue');continue;}
  const hunt=data.find(([key])=>num(key)===0)?.[1];
  if(!sourceClass(hunt,'LordToilData_HuntEnemies')){fail('données de chasse du graphe absentes');continue;}
  // UpdateAllDuties may have replaced the job's invalid fallback. The toil
  // payload is authoritative and must never be replaced by a newly drawn cell.
  const fallback=cell(text(hunt,'fallbackLocation'));
  if(!fallback){fail('position de repli effective absente ou hors carte');continue;}
  const phaseAtCore=now-ticks;
  let startedAtCore:number|undefined,exit:Cell|undefined,defense:Cell|undefined,lastHarmAtCore:number|undefined;
  if(phase==='hunt'){
   const elapsed=triggerClock(triggers,triggerOffset+5);
   if(elapsed===undefined||elapsed!==ticks||elapsed>25000){fail('compteur initial de chasse absent ou différent de la durée du toil');continue;}
   startedAtCore=phaseAtCore;
  }
  if(phase==='travel'||phase==='defend'){
   const travel=data.find(([key])=>num(key)===1)?.[1];
   exit=sourceClass(travel,'LordToilData_Travel')?cell(text(travel,'dest')):undefined;
   if(!exit||!border(exit)){fail('destination réelle de sortie non résolue sur la bordure');continue;}
  }
  if(phase==='defend'){
   const defend=data.find(([key])=>num(key)===2)?.[1],elapsed=triggerClock(triggers,triggerOffset+1),harm=num(lord,'lastPawnHarmTick');
   defense=sourceClass(defend,'LordToilData_DefendPoint')?cell(text(defend,'defendPoint')):undefined;
   if(!defense||(num(defend,'defendRadius')??28)!==28||text(defend,'wanderRadius')!==undefined||
      refs.some(ref=>{const radius=num(candidates.get(ref!)?.node,'mindState/duty/radius');return radius!==undefined&&radius!==28;})||
      elapsed===undefined||elapsed>ticks||elapsed>1200||!integer(harm,Math.max(0,phaseAtCore-1),now)||Math.abs(harm-(now-elapsed))>1){
    fail('position, rayon ou compteurs de défense temporaire non représentables');continue;
   }
   lastHarmAtCore=now-elapsed;
   if(lastHarmAtCore!==harm)notes.adapted('colonists',`Lord de renforts ${lordId} : le compteur sans dommage (${elapsed} ticks) conserve son échéance ; le tick de dommage enregistré (${harm}) diffère d’un Core de son ancre locale.`);
  }
  if(phase==='exit'||phase==='dig'){
   const leaving=data.find(([key])=>num(key)===index)?.[1];
   if(!sourceClass(leaving,'LordToilData_ExitMap')||text(leaving,'interruptCurrentJob')==='True'||
      (text(leaving,'canDig')==='True')!==(phase==='dig')||
      (text(leaving,'locomotion')??'None')!==(phase==='dig'?'Jog':'None')){
    fail('données de sortie distinctes du graphe AssistColony ordinaire');continue;
   }
  }
  const gained=num(lord,'numPawnsEverGained')??0,lost=num(lord,'numPawnsLostViolently')??0;
  if(phase==='panic'&&(!integer(gained,refs.length,2147483647)||!integer(lost,0,gained-refs.length)||data.some(([key])=>num(key)===5))){fail('panique sans compteurs historiques cohérents ou avec données de toil inattendues');continue;}
  const group:AssistColonyGroup482={id:w.nextId++,factionId,members:[],origin:'rws',lordId,phase,phaseAtCore,fallback,
   ...startedAtCore!==undefined?{startedAtCore}:{},...exit?{exit}:{},...defense?{defense,lastHarmAtCore}:{} };

  if(w.schemaVersion>=489&&integer(gained,refs.length,2147483647)&&integer(lost,0,gained-refs.length)){
   group.panic489={lordId,everGained:gained,violentLosses:lost,enabled:triggerOffset===5,mental:[]};
  }else if(phase==='panic'){fail('panique sans compteurs historiques cohérents');continue;}
  groups.push({group,refs:refs as string[]});for(const ref of refs)byPawn.set(ref!,group);
  notes.adapted('colonists',`Lord de renforts ${lordId} : ${refs.length} originaux repris en phase ${phase}, durée Core ${ticks}. Les décisions tactiques et les chemins reprennent dans le moteur local.`);
  if(triggerOffset&&!group.panic489)fail('transitions futures de panique automatique du Lord sans équivalent local');
  if(phase==='panic')notes.adapted('colonists',`Lord de renforts ${lordId} : état PanicFlee brut repris ; sortie locale par navigation existante, sans le choix Core Best/canBash ni les tirages de WanderAnywhere.`);
  if(phase!=='hunt')notes.lost('colonists',`Lord de renforts ${lordId} : date initiale non sérialisée après la chasse ; seule la date de sa phase courante est reprise, sans date de création inventée.`);
  if(!group.panic489&&(gained!==refs.length||lost))fail(`compteurs historiques d’effectif (${gained}) et de pertes violentes (${lost}) sans champs locaux`);
  if(items(lord,'ownedBuildings').length||items(lord,'ownedCorpses').length)fail('références historiques aux bâtiments et cadavres du Lord non reprises');
  if(text(lord,'inSignalLeave')||items(lord,'questTags').length)fail('signaux de quête du Lord non repris');
 }
 if(!groups.length)return;
 return {
  byPawn,
  attach(p,t){
   const group=byPawn.get(t.id)!;
   const raw=rawPanic489(at(t.node,'mindState/mentalStateHandler/curState'));
   if(group.phase==='panic'&&raw)group.panic489!.mental.push({pawnId:p.id,...raw});
   p.faction='outlanders';p.worldAffiliation259={revision:1,factionId:group.factionId,hostFactionId:null,guestStatus:'Guest'};p.assist482=group.id;
   if(!isNull(at(t.node,'jobs/curJob'))||text(t.node,'pather/moving')==='True')notes.lost('colonists',`${t.id} : travail ou trajet individuel du renfort repris à la prochaine décision locale.`);
  },
  publish(){
   w.assistColony482??={groups:[]};
   for(const {group,refs} of groups){
    group.members=refs.map(ref=>{const id=ctx.thingIds.get(ref);if(id===undefined)throw Error('Original du Lord AssistColony absent après conversion.');return id;});
    w.assistColony482.groups.push(group);
   }
  },
 };
}

function validDictionary(node:XmlNode|undefined):boolean {
 if(!node||isNull(node))return false;
 const keys=items(node,'keys'),values=items(node,'values');
 return keys.length===values.length&&keys.every(k=>integer(num(k),0,2147483647))&&new Set(keys.map(k=>num(k))).size===keys.length;
}
function triggerClock(rows:readonly [XmlNode,XmlNode][],index:number):number|undefined {
 const timer=rows.find(([key])=>num(key)===index)?.[1];
 if(!sourceClass(timer,'TriggerData_TicksPassed'))return;
 const elapsed=num(timer,'ticksPassed')??0;return integer(elapsed,0,2147483647)?elapsed:undefined;
}

/** Strict raw source: PanicFlee has no subclass fields. Other causes/references
 * require their own owner and are refused, never rewritten as a mood break. */
function rawPanic489(node:XmlNode|undefined):{age:number;forceRecoverAfterTicks:number}|undefined {
 if(!node||isNull(node)||text(node,'def')!=='PanicFlee'||!sourceClass(node,'MentalState_PanicFlee'))return;
 const age=num(node,'age')??0,forceRecoverAfterTicks=num(node,'forceRecoverAfterTicks')??0;
 if(!integer(age,0,99999999)||!integer(forceRecoverAfterTicks,-1,2147483647)||
    ['causedByMood','causedByDamage','causedByPsycast'].some(key=>text(node,key)!==undefined&&text(node,key)!=='False')||
    ['causedByPawn','sourceFaction'].some(key=>!isNull(at(node,key))))return;
 const keys=['def','age','forceRecoverAfterTicks','causedByMood','causedByDamage','causedByPsycast','causedByPawn','sourceFaction'];
 if(node.children.some(child=>!keys.includes(child.name)))return;
 return {age,forceRecoverAfterTicks};
}
