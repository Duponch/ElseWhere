import {drawAssistGearState490} from './assist-gear-490.ts';
import {ASSIST_BASIC_WEAPONS_SCHEMA_502,drawClosedBasicWeapon502,hasClosedBasicWeaponSet502} from './assist-basic-weapons-502.ts';
import {isNeolithicWeapon403,neolithicWeapon403} from './neolithic-weapons-403.ts';
import {ASSIST_TRIBAL_WEAPONS_SCHEMA_491,drawClosedTribalWeapon491,hasClosedTribalWeaponSet491} from './assist-tribal-weapons-491.ts';
import {newWeaponState,type WeaponItem} from './equipment-rules.ts';
import {ASSIST_OUTLANDER_WEAPONS_SCHEMA_492,drawClosedOutlanderWeapon492,hasClosedOutlanderWeaponSet492} from './assist-outlander-weapons-492.ts';
import {drawClosedMercenaryWeapon495} from './assist-outlander-weapons-492.ts';
import {WEAPON_BIOCODING_SCHEMA_495} from './weapon-biocoding-495.ts';
import {ASSIST_TOWN_APPAREL_SCHEMA_504,ASSIST_TRIBAL_APPAREL_SCHEMA_505,ASSIST_VILLAGER_APPAREL_SCHEMA_498,drawClosedTribalApparel55,drawCouncilmanApparel54,drawMercenaryGunnerApparel54,drawTownGuardApparel54,drawVillagerApparel53,hasClosedTribalApparel55,type VillagerApparelEnvironment53} from './assist-villager-apparel-53.ts';
import {apparelMaximum525} from './apparel-durability-525.ts';
import {calendarTick} from './calendar.ts';
import {initialSnowTwelfthMean256} from './initial-snow-256.ts';
import {siteClimateDefinition,TICKS_PER_YEAR} from './site-climate.ts';
import {roundToInt} from './verse-rand.ts';
import {backgroundSkillRefusal,violentWorkRefusal} from './colonist-backgrounds.ts';
import {pawnBody} from './health-rules.ts';
import {makeAssistRation490} from './assist-rations-490.ts';
import {openPreparedAssist490} from './assist-prepared-490.ts';
import {raidRandom} from './raid-state.ts';
import {isRaidKind331} from './raid-factions-331.ts';
import {advanceAssistPanic489,processAssistPanic489} from './assist-panic-489.ts';
import {activeThreat,distanceSquared,isColonist} from './affiliation.ts';
import {markActorRecordSource297} from './actor-record-source-297.ts';
import {assistPursuitTarget482,processAssistCombat482} from './assist-combat-482.ts';
import {ASSIST_COLONY_SCHEMA_482,assistGroupOf482,type AssistColonyGroup482,type AssistColonyPhase482} from './assist-colony-state-482.ts';
import {civilianAdmissionFits} from './civilian-away.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {humanById379} from './human-roster-379.ts';
import {HEAT_UNIT} from './heat-severity.ts';
import {actors352,cell352,journalLetter352} from './letter-producers-352.ts';
import {cancelMelee} from './melee-state.ts';
import {cancelShooting} from './shooting-state.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {RaidArrivalSpace333,drawRaidArrivalMode333,layoutRaidArrival333,raidArrivalPointsFactor333,resolveRaidArrivalCenter333} from './raid-arrival-333.ts';
import {RAID_FAMILY_MIN_POINTS_331,chooseRaidComposition331,raidFamilyOfFaction331} from './raid-factions-331.ts';
import {advancePersonDropPods333} from './raid-pods-333.ts';
import {atMapEdge,raidEntries} from './raid-space.ts';
import {makeRaider,raidRoleWeapon} from './raid-spawn.ts';
import {processBreachContact390,visitorBreachPlan390} from './visitor-digging-390.ts';
import {visitorExit} from './visitor-navigation.ts';
import {registeredCampaign,registeredMapId} from './world-map-context.ts';
import type {LightReader} from './light-environment.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,Pawn,World} from './types.ts';
import type {NavigationGrid,SearchBudget} from './work-planner.ts';

const alive=(p:Pawn):boolean=>!p.prisoner&&!isColonist(p)&&!p.health?.death&&p.state!=='dead'&&p.state!=='downed';
const sameCell=(a:Cell,b:Cell):boolean=>a.x===b.x&&a.z===b.z;
const crossed=(core:number,period:number):boolean=>Math.floor(core/period)!==Math.floor((core-10)/period);
const name=(w:World,id:number):string=>registeredCampaign(w).worldFactions?.factions.find(f=>f.id===id)?.name??'les alliés';
const outlanderApparel={villager:drawVillagerApparel53,'town-guard':drawTownGuardApparel54,'town-councilman':drawCouncilmanApparel54,'mercenary-gunner':drawMercenaryGunnerApparel54};
const usesNativeApparel=(version:number,kind:string):boolean=>kind==='villager'?version>=ASSIST_VILLAGER_APPAREL_SCHEMA_498:
  version>=ASSIST_TOWN_APPAREL_SCHEMA_504&&Object.hasOwn(outlanderApparel,kind)||version>=ASSIST_TRIBAL_APPAREL_SCHEMA_505&&hasClosedTribalApparel55(kind);

export const ASSIST_SHARED_STREAM_SCHEMA_510=510;

function assistMessage(w:World,message:string):void {
  w.events.push({tick:w.tick,type:'command',message});
  if(w.events.length>80)w.events.shift();
}

function body(w:World,g:AssistColonyGroup482,cell:Cell,index:number,id:number,nextId:number,rationDraw?:()=>number,apparelEnvironment?:VillagerApparelEnvironment53){
  const kind=g.roster!.roster[index]!,tribe=raidFamilyOfFaction331(w,g.factionId)==='tribe';
  const mercenaryWeapon=w.schemaVersion>=WEAPON_BIOCODING_SCHEMA_495&&kind==='mercenary-gunner';
  const basicWeapon=w.schemaVersion>=ASSIST_BASIC_WEAPONS_SCHEMA_502&&hasClosedBasicWeaponSet502(kind);
  const closedWeapon=w.schemaVersion>=ASSIST_TRIBAL_WEAPONS_SCHEMA_491&&rationDraw&&isRaidKind331(kind)
    &&(basicWeapon||hasClosedTribalWeaponSet491(kind)||w.schemaVersion>=ASSIST_OUTLANDER_WEAPONS_SCHEMA_492&&hasClosedOutlanderWeaponSet492(kind)||mercenaryWeapon);
  const nativeApparel=apparelEnvironment!==undefined&&usesNativeApparel(w.schemaVersion,kind);
  const roleWeapon=closedWeapon?undefined:raidRoleWeapon(kind,{world:w,pawnId:id});
  const made=makeRaider(w,{groupId:g.id,index,pawnId:id,nextId,cell,factionId:g.factionId,tribe,kind,
    weapon:nativeApparel?undefined:roleWeapon,skipApparel:nativeApparel,exiting:false});
  if(!made)return null;
  delete made.pawn.raid;
  made.pawn.faction='outlanders';
  made.pawn.assist482=g.id;
  made.pawn.name=`Renfort ${g.id}.${index+1}`;
  if(w.schemaVersion>=490&&rationDraw&&isRaidKind331(kind)){
    // GenerateGearFor gives/postprocesses apparel, then inventory, then weapon.
    if(nativeApparel){
      const value=()=>Math.fround(rationDraw());
      const random={value,float:(min:number,max:number)=>min===max?min:Math.fround(Math.fround(value()*Math.fround(max-min))+min),
        integerValue:()=>Math.trunc(rationDraw()*0x100000000)|0};
      const outlander=outlanderApparel[kind as keyof typeof outlanderApparel];
      const wearing=outlander?outlander(made.pawn,apparelEnvironment,random,w.schemaVersion):
        hasClosedTribalApparel55(kind)?drawClosedTribalApparel55(kind,made.pawn,apparelEnvironment,random,w.schemaVersion):[];
      for(const {item,maximum,apparel,wearable} of wearing){
        const apparelId=made.nextId++;
        if(!wearable)continue;
        const localMaximum=apparelMaximum525(item,apparel);
        if(localMaximum!==maximum)apparel.hitPoints=Math.max(1,Math.min(localMaximum,roundToInt(Math.fround(apparel.hitPoints/maximum*localMaximum))));
        made.piles.push({id:apparelId,kind:'apparel',item,quantity:1,owner:{type:'apparel',pawnId:id},apparel});
      }
    }else for(const item of made.piles)if(item.apparel)Object.assign(item.apparel,drawAssistGearState490(kind,item.apparel.hitPoints,rationDraw));
    const weaponIndex=made.piles.findIndex(item=>item.owner.type==='equipment');
    const rationId=weaponIndex<0?made.nextId:made.piles[weaponIndex]!.id;
    const ration=makeAssistRation490(kind,id,rationId,w.tick,rationDraw);
    if(ration){
      // The local gear constructor has no weapon-stream draw; reserve the
      // real food Thing before its weapon, matching GenerateGearFor order.
      if(weaponIndex<0)made.piles.push(ration);
      else {for(let i=weaponIndex;i<made.piles.length;i++)made.piles[i]!.id++;made.piles.splice(weaponIndex,0,ration);}
      made.nextId++;
    }
    if(closedWeapon){
      const capable=pawnBody(made.pawn).capacities.manipulation>0&&violentWorkRefusal(made.pawn)===undefined;
      const canUseRanged=backgroundSkillRefusal(made.pawn,'shooting')===undefined;
      let selected:WeaponItem|undefined;
      if(capable&&hasClosedTribalWeaponSet491(kind))selected=drawClosedTribalWeapon491(kind,rationDraw,canUseRanged);
      else if(capable&&hasClosedOutlanderWeaponSet492(kind))selected=drawClosedOutlanderWeapon492(kind,rationDraw,canUseRanged);
      else if(capable&&mercenaryWeapon)selected=drawClosedMercenaryWeapon495(rationDraw,canUseRanged);
      else if(capable&&basicWeapon)selected=drawClosedBasicWeapon502(kind,rationDraw,canUseRanged);
      if(selected)made.piles.push({id:made.nextId++,kind:'weapon',item:selected,quantity:1,owner:{type:'equipment',pawnId:id},weapon:newWeaponState(selected)});
    }else if(nativeApparel&&roleWeapon)made.piles.push({id:made.nextId++,kind:'weapon',item:roleWeapon,quantity:1,owner:{type:'equipment',pawnId:id},weapon:newWeaponState(roleWeapon)});
    for(const item of made.piles)if(item.weapon){
      const hasQuality=!(basicWeapon&&isNeolithicWeapon403(item.item)&&neolithicWeapon403(item.item).family==='club');
      Object.assign(item.weapon,drawAssistGearState490(kind,item.weapon.hitPoints,rationDraw,hasQuality));
      // PawnWeaponGenerator tests Value even with zero chance. The closed
      // tribal/town kinds inherit zero; the mercenary branch uses 0.2.
      if(closedWeapon){
        const code=Math.fround(rationDraw());
        if(mercenaryWeapon&&code<Math.fround(.2))item.weapon.biocode495={pawnId:id,label:made.pawn.name};
      }
    }
  }
  return made;
}

/** Prepare with the combat group maker and physical arrival, then publish the
 * allies under their own owner. No hostile calendar or visitor is mutated. */
export function createAssistGroup482(w:World,factionId:number,points:number,draw:()=>number,kind:'natural'|'radio'):boolean {
  const root=registeredCampaign(w),factions=root.worldFactions;
  if(w.schemaVersion<ASSIST_COLONY_SCHEMA_482||!root.worldPawns||registeredMapId(w)===undefined||!factions||!w.foodPolicies[0]||!Number.isFinite(points)||points<=0)return false;
  const family=raidFamilyOfFaction331(w,factionId),faction=factions.factions.find(f=>f.id===factionId);
  const relation=factions.relations.find(r=>r.aId===Math.min(factionId,factions.playerFactionId)&&r.bId===Math.max(factionId,factions.playerFactionId));
  if(!faction||faction.hidden||faction.lifecycle259?.temporary||faction.lifecycle259?.defeated||!relation||relation.kind==='hostile'||family!=='tribe'&&family!=='outlander')return false;
  const anchor=w.pawns.find(p=>isColonist(p)&&activeThreat(p));
  if(!anchor)return false;
  // RaidFriendly runs inside the incident's random state. PawnGroupMaker only
  // pushes a private state when an explicit maker seed is supplied.
  const shared=w.schemaVersion>=ASSIST_SHARED_STREAM_SCHEMA_510;
  const random=shared?{rng:0,draw}:{rng:Math.floor(draw()*0x100000000)>>>0||1};
  const nextDraw=shared?draw:()=>raidRandom(random);
  const mode=kind==='radio'?(draw()<.6?'edge-drop':'center-drop'):drawRaidArrivalMode333(points,family,false,draw);
  const space=new RaidArrivalSpace333(w),resolved=resolveRaidArrivalCenter333(space,mode,random);
  const budget=Math.min(10000,Math.max(Math.fround(points*raidArrivalPointsFactor333(resolved.mode,points)),RAID_FAMILY_MIN_POINTS_331[family]*1.05));
  const roster=chooseRaidComposition331(budget,family,random,nextDraw),count=roster.roster.length;
  const nativeApparel=roster.roster.some(member=>usesNativeApparel(w.schemaVersion,member));
  let apparelEnvironment:VillagerApparelEnvironment53|undefined;
  if(nativeApparel){
    apparelEnvironment={};
    if(w.climate?.revision===4){
      const definition=siteClimateDefinition(w),year=((calendarTick(w)%TICKS_PER_YEAR)+TICKS_PER_YEAR)%TICKS_PER_YEAR;
      const twelfth=Math.floor(year/(TICKS_PER_YEAR/12));
      apparelEnvironment.twelfthTemperatures=[initialSnowTwelfthMean256(definition,twelfth),initialSnowTwelfthMean256(definition,(twelfth+1)%12)];
    }
  }
  if(!count||!civilianAdmissionFits(w,count,nativeApparel?0:count*3)||!Number.isSafeInteger(w.nextId+count*(nativeApparel?12:4)+1))return false;
  const walkSites=resolved.mode==='edge-walk-in'?raidEntries(w,shared?Math.floor(draw()*0x100000000)>>>0:random.rng,count):[];
  if(!walkSites)return false;
  const core=effectiveCore297(w);
  // The local pathing anchor is a real reachable colonist. Core's exterior
  // colony-region sampler is not part of the Elsewhere arrival planner.
  const group:AssistColonyGroup482={id:w.nextId,factionId,members:[],origin:kind,startedAtCore:core,
    phase:'hunt',phaseAtCore:core,fallback:{x:anchor.x,z:anchor.z},roster,
    ...w.schemaVersion>=489?{panic489:{lordId:w.nextId,everGained:count,violentLosses:0,enabled:true,mental:[]}}:{}};
  let next=w.nextId+1;
  const people:Pawn[]=[],goods:World['piles']=[];
  // Prospective generation precedes arrival layout/departure. Closed tribal
  // weapon and apparel pools use their Core requests.
  const prepared=w.schemaVersion>=490?[] as NonNullable<AssistColonyGroup482['prepared490']>:undefined;
  if(prepared)for(let i=0;i<count;i++){
    const made=body(w,group,anchor,i,next,next+1,nextDraw,apparelEnvironment);if(!made)return false;
    delete made.pawn.assist482;prepared.push({heldAtCore:core,pawn:made.pawn,items:made.piles});next=made.nextId;
  }
  if(nativeApparel&&prepared&&!civilianAdmissionFits(w,count,prepared.reduce((total,row)=>total+row.items.length,0)))return false;
  const layout=layoutRaidArrival333(space,resolved,count,core,random,walkSites);if(!layout)return false;
  if(layout.sites){
    for(let i=0;i<layout.sites.length;i++){
      if(prepared){
        const row=prepared[i]!;row.pawn.x=layout.sites[i]!.x;row.pawn.z=layout.sites[i]!.z;row.pawn.assist482=group.id;
        people.push(row.pawn);goods.push(...row.items);
      }else{
        const made=body(w,group,layout.sites[i]!,i,next,next+1);if(!made)return false;
        people.push(made.pawn);goods.push(...made.piles);next=made.nextId;
      }
    }
    group.members=people.map(p=>p.id);
    delete group.roster;
  }else if(layout.pods){
    group.members=prepared?prepared.map(row=>row.pawn.id):layout.pods.map(()=>next++);
    if(prepared){group.prepared490=prepared;for(const [i,row] of prepared.entries())Object.assign(row.pawn,layout.pods[i]!.cell);}
    group.arrival={mode:resolved.mode,atCore:core,factionId,centers:layout.centers,
      ...(layout.memberGroups?{memberGroups:layout.memberGroups}:{}),...(resolved.fallbackFrom?{fallbackFrom:resolved.fallbackFrom}:{}),
      pods:layout.pods.map((pod,i)=>({...pod,pawnId:group.members[i]!}))};
  }else return false;
  w.nextId=next;
  (w.assistColony482??={groups:[]}).groups.push(group);
  w.pawns.push(...people);appendPileEntries(w.piles,...goods);
  const title=`Renforts de ${faction.name}`;
  assistMessage(w,`${title} : ${count} combattant(s) ${layout.pods?'arrivent en capsule':'arrivent à pied'} pour secourir la colonie.`);
  journalLetter352(w,'positive',title,layout.pods?layout.pods.map(pod=>cell352(pod.cell)):actors352(group.members));
  return true;
}

function resetOrder(p:Pawn):void {
  cancelShooting(p);cancelMelee(p);delete p.tactics;
  p.path=[];p.planCooldown=0;
  markActorRecordSource297('human',p);
}

function changePhase(g:AssistColonyGroup482,people:readonly Pawn[],phase:AssistColonyPhase482,core:number):void {
  g.phase=phase;g.phaseAtCore=core;
  if(phase!=='dig')delete g.breaches;
  if(phase!=='defend'){delete g.defense;delete g.lastHarmAtCore;}
  for(const p of people)resetOrder(p);
}

/** Called only by real physical injuries, and only for a travelling Lord. */
export function noteAssistHarm482(w:World,p:Pawn,core:number):void {
  const g=assistGroupOf482(w,p);
  if(!g||g.phase!=='travel'&&g.phase!=='defend')return;
  if(g.phase==='travel'){
    const people=g.members.flatMap(id=>{const actor=humanById379(w.pawns,id);return actor&&alive(actor)?[actor]:[];});
    changePhase(g,people,'defend',core);
    g.defense={x:p.x,z:p.z};
  }
  g.lastHarmAtCore=core;
}

/** The owner is silent when absent. Transport, phase transitions and edge
 * exits are processed only while its groups are alive on this map. */
export function advanceAssistColony482(w:World):void {
  const state=w.assistColony482;if(!state)return;
  const core=effectiveCore297(w);
  for(const g of state.groups){
    if(g.arrival){
      advancePersonDropPods333(w,g.arrival,(pod,i,cell)=>g.prepared490?openPreparedAssist490(w,g,pod,cell):body(w,g,cell,i,pod.pawnId,w.nextId));
      if(g.arrival.pods!.every(pod=>pod.openedAtCore!==undefined&&core>=pod.openedAtCore+30)){delete g.arrival;delete g.roster;}
    }
    const people:Pawn[]=[],pending=g.arrival&&new Set(g.arrival.pods!.filter(pod=>pod.openedAtCore===undefined).map(pod=>pod.pawnId));
    for(const id of g.members){
      const p=humanById379(w.pawns,id);
      if(!p||p.assist482!==g.id)continue;
      if(alive(p))people.push(p);
      else {delete p.assist482;resetOrder(p);}
    }
    if(people.length+(pending?.size??0)!==g.members.length)g.members=g.members.filter(id=>pending?.has(id)||people.some(p=>p.id===id));
    advanceAssistPanic489(w,g);
    if(!people.length||g.phase==='panic')continue;
    if(g.breaches?.some(row=>!g.members.includes(row.pawnId)))g.breaches=g.breaches.filter(row=>g.members.includes(row.pawnId));
    const thermal=g.phase==='hunt'&&crossed(core,197)&&people.some(p=>(p.health?.heatstroke??0)>HEAT_UNIT*.15||(p.health?.hypothermia??0)>HEAT_UNIT*.15);
    const timeout=g.phase==='hunt'&&core>g.phaseAtCore+25000;
    const regrouped=g.phase==='defend'&&core>(g.lastHarmAtCore??g.phaseAtCore)+1200;
    if(thermal||timeout||regrouped){
      const edge=visitorExit(w,people[0]!);
      if(edge){g.exit=edge;changePhase(g,people,'travel',core);}
      else {delete g.exit;changePhase(g,people,'dig',core);}
      if(thermal||timeout)assistMessage(w,thermal?`${name(w,g.factionId)} se retirent à cause de la température.`:`Les renforts de ${name(w,g.factionId)} repartent.`);
    }
    if(g.phase==='dig'&&crossed(core,193)){
      const edge=visitorExit(w,people[0]!);
      if(edge&&people.every(p=>visitorExit(w,p)!==null)){g.exit=edge;changePhase(g,people,'travel',core);}
    }
    if(g.phase!=='dig'&&crossed(core,197)&&people.some(p=>visitorExit(w,p)===null)){
      delete g.exit;changePhase(g,people,'dig',core);
      assistMessage(w,`Les renforts de ${name(w,g.factionId)} dégagent une sortie.`);
    }
    if(g.phase==='travel'&&g.exit&&crossed(core,205)&&people.every(p=>distanceSquared(p,g.exit!)<=100&&visitorExit(w,p)!==null)){
      changePhase(g,people,'exit',core);
    }
  }
  if(state.groups.some(g=>!g.members.length&&!g.arrival))state.groups=state.groups.filter(g=>g.members.length>0||g.arrival!==undefined);
  if(!state.groups.length)delete w.assistColony482;
}

export function processAssistActor482(w:World,p:Pawn,ctx:NeedContext,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader):void {
  const g=assistGroupOf482(w,p);
  if(!g)return;
  if(g.phase==='panic'){processAssistPanic489(w,p,ctx,budget);return;}
  if(p.melee?.strike||p.shooting?.stance?.phase==='cooldown'){p.state='idle';return;}
  if((g.phase==='hunt'||g.phase==='defend')&&processAssistCombat482(w,p,getBlocked,budget,getLight))return;
  if(g.phase==='dig'){
    if(!g.breaches?.some(row=>row.pawnId===p.id)){
      if(p.planCooldown||!budget.remaining)return;
      budget.remaining--;
      const plan=visitorBreachPlan390(w,p,getBlocked());
      if(!plan){p.planCooldown=20;return;}
      (g.breaches??=[]).push({pawnId:p.id,plan});
      p.path=[];
    }
    const row=g.breaches!.find(entry=>entry.pawnId===p.id)!;
    if(processBreachContact390(w,p,ctx,row.plan,()=>g.breaches!.some(entry=>entry.pawnId<p.id&&sameCell(entry.plan.target,row.plan.target)))){
      g.breaches=g.breaches!.filter(entry=>entry!==row);
    }
    return;
  }
  if(g.phase==='exit'&&atMapEdge(w,p))return;
  const planned=p.path.at(-1);
  if(planned){ctx.move(planned,true);return;}
  if(p.planCooldown||budget.remaining<(g.phase==='hunt'?2:1))return;
  if(g.phase==='hunt')budget.remaining--;
  const target=g.phase==='hunt'?assistPursuitTarget482(w,p)??g.fallback:g.phase==='defend'?g.defense:g.exit??visitorExit(w,p);
  if(target)ctx.move(target,g.phase==='exit'||g.phase==='travel');
  if(!p.path.length&&p.moveCooldown===0){p.planCooldown=20;p.state='idle';}
}
