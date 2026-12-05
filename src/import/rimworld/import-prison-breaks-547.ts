import {civilianAdmissionFits} from '../../sim/civilian-away.ts';
import {effectiveCore297} from '../../sim/core-phase-297.ts';
import {captureStandability} from '../../sim/furniture-travel.ts';
import {PRISON_BREAK_RWS_SCHEMA_547,type PrisonBreakSource547} from '../../sim/prison-break-rws-547.ts';
import type {PrisonBreakLord538} from '../../sim/prison-break-lord-538.ts';
import {seedPrisonBreak} from '../../sim/prison-break-state.ts';
import {prisonDay,type PrisonerMode} from '../../sim/prisoner-state.ts';
import {isWorldFactionDef256,WORLD_FACTION_DEFINITIONS_256} from '../../sim/world-faction-catalog.ts';
import type {Cell,Pawn} from '../../sim/types.ts';
import type {ImportContext} from './convert.ts';
import {parseCell,referencedThingId,type RwsThing} from './rws-save.ts';
import {at,dictionary,isNull,items,num,text,type XmlNode} from './xml.ts';

const phases=['gather','escape','exit'] as const;
const modes:ReadonlyMap<string,PrisonerMode>=new Map([['MaintainOnly','maintain'],['ReduceResistance','reduce'],['AttemptRecruit','recruit'],['Release','release'],['Execution','execute']]);
const supportedJobs=new Set(['Wait','Wait_Wander','Goto','Flee']);
const integer=(n:unknown,min:number,max:number):n is number=>Number.isSafeInteger(n)&&Number(n)>=min&&Number(n)<=max;
const sourceClass=(node:XmlNode|undefined,name:string)=>node?.attrs?.Class?.split('.').at(-1)===name;
const same=(a:Cell|undefined,b:Cell)=>a?.x===b.x&&a?.z===b.z;

interface Member {thing:RwsThing;mode:PrisonerMode;resistance:number;last:number;pawn?:Pawn}
interface Cohort {
 factionId:number;members:Member[];sapper?:Member;gathering:Cell;exit:Cell;phase:PrisonBreakLord538['phase'];source:PrisonBreakSource547;
}

/** Admit a whole Lord or keep the entire unresolved source cohort declared.
 * The import is deliberately limited to the represented, unarmed drivers. */
export function preparePrisonBreaks547(ctx:ImportContext,reserved=0){
 const {w,map,save,notes}=ctx,registry=w.worldFactions;
 if(w.schemaVersion<PRISON_BREAK_RWS_SCHEMA_547||!ctx.factionIds||!registry)return;
 const rows=items(map.node,'lordManager/lords');
 if(!rows.some(lord=>sourceClass(at(lord,'lordJob'),'LordJob_PrisonBreak')))return;
 const things=new Map<string,RwsThing|undefined>(),owners=new Map<string,number>(),ids=new Map<number,number>();
 for(const t of map.things)if(t.cls==='Pawn'&&t.def==='Human')things.set(t.id,things.has(t.id)?undefined:t);
 for(const lord of rows){
  const id=num(lord,'loadID');if(id!==undefined)ids.set(id,(ids.get(id)??0)+1);
  for(const entry of items(lord,'ownedPawns')){const ref=referencedThingId(text(entry));if(ref)owners.set(ref,(owners.get(ref)??0)+1);}
 }
 const now=effectiveCore297(w),stand=captureStandability(w),groups:Cohort[]=[],people=new Map<string,{group:Cohort;member:Member}>();
 const cell=(input:string|undefined)=>{const parsed=parseCell(input);if(parsed){const result=ctx.coordinates.cell(parsed);if(ctx.inside(result))return result;}};
 const memberFor=(ref:string|undefined,faction:string,index:number):Member|undefined=>{
  const thing=ref===undefined?undefined:things.get(ref),n=thing?.node;
  if(!thing?.pos||owners.get(thing.id)!==1||thing.faction!==faction||text(n,'guest/guestStatus')!=='Prisoner'||text(n,'guest/hostFaction')!==save.playerFaction||
   text(n,'guest/released')==='True'||text(n,'kindDef')==='WildMan'||!isNull(at(n,'mindState/mentalStateHandler/curState'))||!stand(ctx.coordinates.cell(thing.pos)))return;
  const health=text(n,'healthTracker/healthState');if(health&&health!=='Mobile')return;
  const duty=text(n,'mindState/duty/def');
  if(!(index===0?duty==='TravelOrLeave':index===1?duty==='PrisonerEscape'||duty==='PrisonerEscapeSapper':duty==='ExitMapBest'))return;
  const job=text(n,'jobs/curJob/def');
  if(job&&!supportedJobs.has(job)||!isNull(at(n,'carryTracker/innerContainer/innerList/li'))||items(n,'equipment/equipment/innerList').length||items(n,'inventory/innerContainer/innerList').length)return;
  const mode=modes.get(text(n,'guest/interactionMode')??'MaintainOnly'),resistance=num(n,'guest/resistance'),last=num(n,'guest/lastPrisonBreakTicks');
  if(!mode||resistance===undefined||resistance<0||resistance>Number.MAX_SAFE_INTEGER||!integer(last,0,save.ticksGame))return;
  return {thing,mode,resistance:Math.fround(resistance),last};
 };
 for(const lord of rows){
  const job=at(lord,'lordJob');if(!sourceClass(job,'LordJob_PrisonBreak'))continue;
  const id=num(lord,'loadID'),index=num(lord,'curLordToilIdx')??0,ticks=num(lord,'ticksInToil')??0;
  const fail=(reason:string)=>notes.lost('colonists',`Révolte Core ${id??'sans identifiant'} : ${reason}.`);
  const faction=text(lord,'faction'),factionId=faction?ctx.factionIds.get(faction):undefined,definition=registry.factions.find(f=>f.id===factionId);
  if(!integer(id,0,2147483647)||ids.get(id)!==1||!faction||faction===save.playerFaction||factionId===undefined||!definition||
   !isWorldFactionDef256(definition.def)||!WORLD_FACTION_DEFINITIONS_256[definition.def].humanlike||!integer(index,0,2)||!integer(ticks,0,now)){
   fail('identité, faction ou phase de fuite hors du répertoire pris en charge');continue;
  }
  const gathering=cell(text(job,'groupUpLoc')),exit=cell(text(job,'exitPoint'));
  const phaseData=dictionary(at(lord,'lordToilData')).filter(([key])=>num(key)===index);
  if(!gathering||!exit||!(exit.x===0||exit.z===0||exit.x===w.width-1||exit.z===w.height-1)||
   index<2&&(phaseData.length!==1||!sourceClass(phaseData[0]?.[1],'LordToilData_Travel')||!same(cell(text(phaseData[0]?.[1],'dest')),index===0?gathering:exit))){
   fail('destination ou données de déplacement du groupe illisibles');continue;
  }
  const members=items(lord,'ownedPawns').map(row=>memberFor(referencedThingId(text(row)),faction,index));
  if(!members.length||!members.every(member=>!!member)||!civilianAdmissionFits(w,reserved+people.size+members.length)){
   fail('groupe incomplet, partagé, armé, chargé ou tâche individuelle non reprise');continue;
  }
  const sapperId=num(job,'sapperThingID')??-1;
  const sapper=sapperId===-1?undefined:members.find(member=>member.thing.id===`Human${sapperId}`);
  const phaseAtCore=now-ticks,startedAtCore=now-(save.ticksGame-members[0]!.last);
  if(sapperId!==-1&&!sapper||!integer(startedAtCore,0,phaseAtCore)||members.some(member=>member.last!==members[0]!.last)){
   fail('sapeur ou horloge de départ non résolu');continue;
  }
  const group:Cohort={factionId,members,sapper,gathering,exit,phase:phases[index]!,source:{lordId:id,startedAtCore,phaseAtCore}};
  groups.push(group);for(const member of members)people.set(member.thing.id,{group,member});
 }
 return {
  has:(thing:RwsThing)=>people.has(thing.id),
  attach(p:Pawn,thing:RwsThing){
   const {group,member}=people.get(thing.id)!;member.pawn=p;
   p.faction='outlanders';p.worldAffiliation259={revision:1,factionId:group.factionId,hostFactionId:registry.playerFactionId,guestStatus:'Prisoner'};
   delete p.hostilityResponse;
   if(text(thing.node,'pather/moving')==='True'||text(thing.node,'jobs/curJob/def'))notes.adapted('active-jobs',`${p.name} reprend la fuite depuis sa position enregistrée, avec un nouvel itinéraire.`);
  },
  publish(){
   for(const g of groups){
    const id=w.nextId++,startedAt=Math.floor(g.source.startedAtCore/10),initiator=g.sapper?.pawn?.id??null;
    const lord:PrisonBreakLord538={id,startedAt,initiatorId:initiator,memberIds:g.members.map(m=>m.pawn!.id),sapperId:initiator,phase:g.phase,gathering:g.gathering,exit:g.exit,rwsSource547:g.source};
    for(const member of g.members){
     const p=member.pawn!,rng=seedPrisonBreak(w.seed,p.id,startedAt);
     p.prisoner={capturedAt:-1,initialResistance:-1,resistance:member.resistance,mode:member.mode,chatDay:prisonDay(w),chatCount:0,rng,rwsCapture547:true,
      breakout:{rng:seedPrisonBreak(w.seed^g.source.lordId,p.id,startedAt),lastAt:startedAt,active:{startedAt,initiatorId:initiator,lordId538:id}}};
    }
    (w.prisonBreakLords538??=[]).push(lord);
    notes.adapted('colonists',`Révolte Core ${g.source.lordId} reprise avec ${g.members.length} détenu(s), la phase enregistrée et les deux destinations. La date de capture et la résistance initiale sont inconnues.`);
   }
  },
 };
}
