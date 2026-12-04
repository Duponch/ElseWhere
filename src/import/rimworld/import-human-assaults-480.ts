import {civilianAdmissionFits} from '../../sim/civilian-away.ts';
import {effectiveCore297} from '../../sim/core-phase-297.ts';
import {RWS_ASSAULT_SCHEMA_480,rwsAssaultRelation480,rwsAssaultStageEnd480,rwsAssaultTimeout480,rwsAssaultTimeoutDuration480,validRwsAssaultSource480,type RwsAssault480} from '../../sim/raid-rws-assault-480.ts';
import type {RaidGroup} from '../../sim/raid-state.ts';
import type {Pawn} from '../../sim/types.ts';
import type {ImportContext} from './convert.ts';
import {parseCell,referencedThingId,type RwsThing} from './rws-save.ts';
import {at,dictionary,isNull,items,num,text,type XmlNode} from './xml.ts';

/** Prepare only complete cohorts. Phase 0 of a sapper Lord does not mean
 * AssaultColony, and mixed/missing membership cannot supply a smaller raid. */
export function prepareHumanAssaults480(ctx:ImportContext):{
  byPawn:ReadonlyMap<string,RaidGroup>;
  attach(p:Pawn,t:RwsThing):void;
  publish():void;
}|undefined {
  const {w,map,save,notes}=ctx,calendar=w.raids;
  if(w.schemaVersion<RWS_ASSAULT_SCHEMA_480||!ctx.factionIds||!w.worldPawns||calendar?.profile!=='cassandra-raids-v1')return;
  const lords=items(map.node,'lordManager/lords');
  if(!lords.some(lord=>assaultJob(lord)))return;
  const candidates=new Map<string,RwsThing|undefined>();
  for(const thing of map.things)if(thing.cls==='Pawn'&&thing.def==='Human'&&thing.id){
    candidates.set(thing.id,candidates.has(thing.id)?undefined:thing);
  }
  const allOwnership=new Map<string,number>(),lordIds=new Map<number,number>();
  for(const lord of lords){
    const id=num(lord,'loadID')??0;lordIds.set(id,(lordIds.get(id)??0)+1);
    for(const n of items(lord,'ownedPawns')){
      const ref=referencedThingId(text(n));if(ref)allOwnership.set(ref,(allOwnership.get(ref)??0)+1);
    }
  }
  const byPawn=new Map<string,RaidGroup>(),groups:{group:RaidGroup;refs:string[]}[]=[];
  const importedAtCore=effectiveCore297(w);
  for(const lord of lords){
    const refs=items(lord,'ownedPawns').map(n=>referencedThingId(text(n)));
    if(!refs.some(ref=>ref&&candidates.has(ref)))continue;
    const job=at(lord,'lordJob'),kind=assaultJob(lord),phase=num(lord,'curLordToilIdx');
    if(!kind)continue;
    const staged=kind==='stage-then-attack',exit=phase===(staged?2:1),gathering=staged&&phase===0;
    const faction=text(lord,'faction'),factionId=faction&&ctx.factionIds.get(faction),lordId=num(lord,'loadID')??0;
    const relation=factionId?rwsAssaultRelation480(w,factionId):undefined;
    const fail=(why:string)=>notes.lost('colonists',`Lord humain ${lordId} : ${why}.`);
    if(!factionId||faction===save.playerFaction||text(job,staged?'faction':'assaulterFaction')!==faction||!relation||!exit&&relation.kind!=='hostile'||lordIds.get(lordId)!==1){
      fail('faction ou identité de groupe non résolue');continue;
    }
    if((phase!==0&&phase!==1&&!(staged&&phase===2))||!falseFlag(job,'sappers')||!falseFlag(job,'breaching')){
      fail('phase distincte de l’assaut ordinaire ou de sa sortie');continue;
    }
    const validMembers=refs.every(ref=>{
      const t=ref?candidates.get(ref):undefined;
      if(!t?.pos||allOwnership.get(t.id)!==1||t.faction!==faction||text(t.node,'kindDef')==='WildMan'||text(t.node,'guest/hostFaction')!==undefined||
         text(t.node,'guest/guestStatus')==='Prisoner'||text(t.node,'healthTracker/healthState')==='Dead')return false;
      const c=ctx.coordinates.cell(t.pos);
      return ctx.inside(c)&&w.tiles[ctx.index(c)]?.terrain!=='rock';
    });
    if(!validMembers||!civilianAdmissionFits(w,byPawn.size+refs.length)){
      fail('cohorte source incomplète, partagée ou hors carte');continue;
    }
    const ticksInToil=num(lord,'ticksInToil')??0;
    const timeoutOn=!exit&&!falseFlag(job,staged?'canTimeoutFlee':'canTimeoutOrFlee',!staged);
    const triggers=dictionary(at(lord,'triggerData'));
    const stageKey=Number(timeoutOn)*2+Number(!falseFlag(job,'canKidnap',!staged))*2+Number(!falseFlag(job,'canSteal',!staged))*2+1;
    const stageTimer=gathering?triggerClock(triggers,stageKey):undefined;
    const sourcePoint=gathering?parseCell(text(dictionary(at(lord,'lordToilData')).find(([key])=>num(key)===0)?.[1],'stagingPoint')??text(job,'stageLoc')):undefined;
    const point=sourcePoint?ctx.coordinates.cell(sourcePoint):undefined,range=/^(\d+)(?:~(\d+))?$/.exec(text(job,'delay')??'');
    if(gathering&&(!point||!ctx.inside(point)||!range||stageTimer===undefined)){
      fail('position ou compteur de regroupement absent');continue;
    }
    const elapsed=timeoutOn&&!gathering?triggerClock(triggers,0):undefined;
    const source:RwsAssault480={lordId,factionId,importedAtCore,sourceJob:kind,sourceToil:phase,ticksInToil,
      everGained:num(lord,'numPawnsEverGained')??0,violentLosses:num(lord,'numPawnsLostViolently')??0,
      smart:!staged&&text(job,'useAvoidGridSmart')==='True',
      ...(gathering?{staging:{seed:num(job,'raidSeed')??0,min:Number(range![1]),max:Number(range![2]??range![1]),elapsed:stageTimer!}}:{}),
      ...(gathering&&timeoutOn?{afterStageTimeoutCore:rwsAssaultTimeoutDuration480(lordId)}:{}),
      ...(elapsed!==undefined?{timeoutElapsed:elapsed,timeoutDueCore:rwsAssaultTimeout480(lordId,importedAtCore,elapsed)}:{})};
    if(!validRwsAssaultSource480(source,w,w.schemaVersion,w.tick,refs.length)){
      fail('compteurs Core invalides');continue;
    }
    const id=calendar.serial+groups.length+1;
    const group:RaidGroup={id,startedAt:Math.floor((importedAtCore-ticksInToil)/10),deadline:null,lossPermille:null,members:[],lost:[],
      phase:exit?'withdraw':'assault',...(exit?{reason:'source-exit' as const}:{}),
      ...(source.staging?{stage330:{point:point!,untilCore:rwsAssaultStageEnd480(importedAtCore,source.staging)}}:{}),rwsAssault480:source};
    groups.push({group,refs:refs as string[]});
    for(const ref of refs)byPawn.set(ref!,group);
    notes.adapted('colonists',`Lord humain ${lordId} : ${refs.length} membres repris ${exit?'en sortie':gathering?'en regroupement':'dans l’assaut'}. La tactique locale reprend l’ordre collectif.`);
    if(!exit){
      if(timeoutOn&&!gathering&&elapsed===undefined)fail('compteur individuel du délai absent');
      if(timeoutOn)fail('abandon après dégâts à la colonie sans équivalent');
      if(!falseFlag(job,'canKidnap',!staged))fail('transition de kidnapping sans équivalent pour ce Lord');
      if(!falseFlag(job,'canSteal',!staged))fail('transition de vol sans équivalent');
      if(!falseFlag(job,'canPickUpOpportunisticWeapons'))fail('ramassage opportuniste d’armes sans équivalent');
      fail('transition de panique du Lord non reprise');
    }
  }
  if(!groups.length)return;
  return {
    byPawn,
    attach(p,t){
      const group=byPawn.get(t.id)!;
      p.faction='outlaws';p.worldAffiliation259={revision:1,factionId:group.rwsAssault480!.factionId,hostFactionId:null,guestStatus:'Guest'};
      p.raid={group:group.id,exiting:group.phase==='withdraw',goal:null};
      const duty=text(t.node,'mindState/duty/def');
      if(duty&&duty!==(group.stage330?'Defend':group.phase==='assault'?'AssaultColony':'ExitMapBest'))notes.lost('colonists',`${t.id} : mission individuelle ${duty} différente de la phase du Lord.`);
      if(!isNull(at(t.node,'jobs/curJob'))||text(t.node,'pather/moving')==='True')notes.lost('colonists',`${t.id} : travail ou trajet individuel repris à la prochaine décision tactique.`);
    },
    publish(){
      calendar.extraActive261??=[];
      calendar.extraResults261??=calendar.last?[structuredClone(calendar.last)]:[];
      for(const {group,refs} of groups){
        group.members=refs.map(ref=>{
          const id=ctx.thingIds.get(ref);if(id===undefined)throw Error('Membre original du Lord absent après conversion.');return id;
        });
        calendar.extraActive261.push(group);
      }
      calendar.serial+=groups.length;
      calendar.nextCheck=null;
    },
  };
}

function falseFlag(job:XmlNode|undefined,name:string,defaultTrue=false):boolean {
  const value=text(job,name);
  return value==='False'||value===undefined&&!defaultTrue;
}

function assaultJob(lord:XmlNode):RwsAssault480['sourceJob']|undefined {
  const kind=at(lord,'lordJob')?.attrs?.Class;
  return kind==='LordJob_AssaultColony'?'assault-colony':kind==='LordJob_StageThenAttack'?'stage-then-attack':undefined;
}

function triggerClock(triggers:readonly [XmlNode,XmlNode][],index:number):number|undefined {
  const rows=triggers.filter(([key])=>num(key)===index),timer=rows[0]?.[1];
  if(rows.length===1&&timer?.attrs?.Class==='TriggerData_TicksPassed')return num(timer,'ticksPassed')??0;
}
