import {closedMechPodIds657,raidStages657,validMechArrival657} from './mech-arrival-657.ts';
import {validBreachLord614} from './raid-breach-save-614.ts';
import {validMechLoot650} from './raid-loot-650.ts';
import {shipCasketMechanicalReferences277,shipCasketTerminalParticipant277} from './ship-casket-notifications-277.ts';
import {isSchema275OrLater} from './schema-compatibility-257.ts';
import {isConcurrentRaids341} from './concurrent-raids-341.ts';
import {isSchema263OrLater} from '../sim/schema-compatibility-257.ts';
import {multiRaid261} from './mechanical-raid-groups-261.ts';
import {registeredCampaign,registeredMapId} from './world-map-context.ts';
import { validMechanoidComposition } from './mechanoid-raid-composition.ts';
import {validShipReactorRaidSource275} from './ship-reactor-threat-save-275.ts';
import {validWaterRaidArrival481,validateWaterSpawns481} from './raid-water-save-481.ts';
import type { World } from './types.ts';
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const keys=(v:Record<string,unknown>,allowed:string[])=>Object.keys(v).every(k=>allowed.includes(k));
export const validMechComposition=(value:unknown,ranged=false,version=0):boolean=>validMechanoidComposition(value,ranged,version);
export function validateMechanoidRaids(w:World,version:number=w.schemaVersion,registeredIds?:Iterable<number>):string[] {
  const s=w.raids,errors:string[]=[];
  if(!s)return (w.mechanoids??[]).some(m=>m.raid)?['Mechanoid mandate without calendar.']:[];
  const waterErrors=validateWaterSpawns481(w,version,registeredIds);if(waterErrors.length)return waterErrors;
  const p:unknown=s.mechanoid;const multi=(version===261||(Number(version)===262||isSchema263OrLater(Number(version))))&&multiRaid261(w);const groups:unknown[]=[...s.mechActive!==undefined?[s.mechActive]:[],...Array.isArray(s.extraMechActive261)?s.extraMechActive261:[]];
  if(version<194&&(p!==undefined||groups.length>0||s.last?.mechanoid!==undefined||s.last?.mechComposition!==undefined))return ['Future mechanoid raid state.'];
  if(p!==undefined&&(!object(p)||!keys(p,['adoptedAt','rng','lastFaction',...(version>=197?['ranged']:[])])||!int(p.adoptedAt,0,w.tick)||!int(p.rng,1,0xffffffff)
    ||p.lastFaction!==undefined&&(typeof p.lastFaction!=='string'||!['outlaws','mechanoid'].includes(p.lastFaction))||(s.profile!=='cassandra-raids-v1'&&!(version>=260&&s.profile==='camp-pressure-v1')&&!(isSchema275OrLater(version)&&w.shipReactorThreats275))
    ||p.ranged!==undefined&&(!object(p.ranged)||Object.keys(p.ranged).length!==1||!keys(p.ranged,['adoptedAt'])||!int(p.ranged.adoptedAt,p.adoptedAt,w.tick))))errors.push('Invalid mechanoid raid policy.');
  const rangedAt=version>=197&&object(p)&&object(p.ranged)&&int(p.ranged.adoptedAt)?p.ranged.adoptedAt:undefined;
  for(const g of groups){
    const cell=(v:unknown)=>object(v)&&Object.keys(v).length===2&&keys(v,['x','z'])&&int(v.x,0,w.width-1)&&int(v.z,0,w.height-1);
    if(!p||!multi&&s.active||!object(g)||!keys(g,['id','startedAt','members','lost','phase','stage','composition',...version>=260?['source260']:[],...(isSchema275OrLater(version)?['shipReactor275']:[]),...(isConcurrentRaids341(version)?['concurrent341']:[]),...version>=481?['water481']:[],...version>=484?['vanished484']:[],...version>=614?['breach614']:[],...version>=650?['loot650']:[],...raidStages657(version)?['arrival657']:[]])||object(g)&&Object.hasOwn(g,'concurrent341')&&(g.concurrent341!==true||!multi||(s.mechActive as unknown)===g||s.profile!=='cassandra-raids-v1'||g.source260!==undefined||g.shipReactor275!==undefined)||object(g)&&Object.hasOwn(g,'source260')&&g.source260!=='camp-pressure'||object(g)&&Object.hasOwn(g,'shipReactor275')&&(!validShipReactorRaidSource275(g.shipReactor275,w,w.tick,'mechanoid')||g.source260!==undefined||g.shipReactor275.atCore!==Number(g.startedAt)*10)||(multi?!int(g.id,1,s.serial):g.id!==s.serial)||!int(g.startedAt,object(p)&&int(p.adoptedAt)?p.adoptedAt:0,w.tick)
      ||!validMechComposition(g.composition,rangedAt!==undefined&&Number(g.startedAt)>=rangedAt,version)||!Array.isArray(g.members)||!object(g.composition)||!Array.isArray(g.composition.roster)||g.members.length!==g.composition.roster.length
      ||!g.members.every(id=>int(id,1,w.nextId-1))||new Set(g.members).size!==g.members.length||!Array.isArray(g.lost)
      ||!g.lost.every((id,i)=>Array.isArray(g.members)&&g.members.includes(id)&&(i===0||Number(id)>Number((g.lost as unknown[])[i-1])))
      ||typeof g.phase!=='string'||!['staging','assault'].includes(g.phase)||!object(g.stage)||Object.keys(g.stage).length!==3||!keys(g.stage,['point','activatedAtCore','delayCore'])
      ||!cell(g.stage.point)||g.stage.activatedAtCore!==Number(g.startedAt)*10||(Object.hasOwn(g,'water481')?g.phase!=='assault'||g.stage.delayCore!==0||g.source260!==undefined||g.shipReactor275!==undefined||!validWaterRaidArrival481(g.water481,version,w,Number(g.startedAt))
        // Schema 614: a breach Lord attacks at once.
        :Object.hasOwn(g,'breach614')?g.phase!=='assault'||g.stage.delayCore!==0||g.source260!==undefined||g.shipReactor275!==undefined||!validBreachLord614(w,g.breach614,g.members as number[])
        :!int(g.stage.delayCore,5000,14999)))return [...errors,'Invalid mechanoid raid group.'];
    // Schema 657: only a plain staged raid lands in pods or enters in groups.
    if(Object.hasOwn(g,'arrival657')&&(Object.hasOwn(g,'water481')||Object.hasOwn(g,'breach614')||g.source260!==undefined||!validMechArrival657(w,g.arrival657,g as unknown as import('./mechanoid-raid-state.ts').MechanoidRaidGroup)))return [...errors,'Invalid mechanoid raid arrival.'];
    if(Object.hasOwn(g,'loot650')&&!validMechLoot650(g.loot650,g.members as number[]))return [...errors,'Invalid mechanoid raid loot.'];
    const group=g as unknown as import('./mechanoid-raid-state.ts').MechanoidRaidGroup;if(group.shipReactor275&&s.mechActive===group)errors.push('Ship reactor raid borrowed an ordinary mechanical slot.');if(s.profile==='camp-pressure-v1'&&group.source260!=='camp-pressure'&&!group.shipReactor275)errors.push('Camp pressure owner requires its real forced provenance.');if(group.source260){const id=registeredMapId(w),root=registeredCampaign(w);if(root.worldMaps?!root.worldMaps.sites.some(m=>m.id===id&&(m.kind==='camp'||m.kind==='settlement'||(version===261||(Number(version)===262||isSchema263OrLater(Number(version))))&&m.kind==='battlefield')):!w.campaignMap||!('maps'in w.campaignMap)||!w.campaignMap.maps.some(m=>w.campaignMap?.revision===2&&m.id===w.campaignMap.activeMapId&&(m.kind==='camp'||m.kind==='settlement'||(version===261||(Number(version)===262||isSchema263OrLater(Number(version))))&&m.kind==='battlefield')))errors.push('Forced raid without its actual Camp owner.');}
    if(Object.hasOwn(group,'vanished484')){
      const d=Object.getOwnPropertyDescriptor(group,'vanished484'),v=d?.value;
      if(version<484||!d?.enumerable||!Object.hasOwn(d,'value')||!group.water481||!Array.isArray(v)||!v.length||v.length>group.members.length||Object.keys(v).length!==v.length||
        !v.every((id,i)=>int(id,1,w.nextId-1)&&group.lost.includes(id)&&(i===0||id>v[i-1]!)))return [...errors,'Invalid water-spawn disappearance receipt.'];
    }
    if(group.phase==='staging'&&(w.tick*10>group.stage.activatedAtCore+group.stage.delayCore||group.lost.length*10>=group.members.length*3))errors.push('Stale mechanoid staging.');
    if(group.phase==='assault'&&!group.water481&&!group.breach614&&w.tick*10<=group.stage.activatedAtCore+group.stage.delayCore&&group.lost.length*10<group.members.length*3)errors.push('Premature mechanoid assault.');
    const incompatible=new Set(registeredIds);
    for(const owners of [w.pawns,w.wildlife?.animals??[],w.piles,w.jobs,w.resources,w.structures,w.stockpiles,w.growingZones,w.filth?.items??[],w.fires?.items??[],w.fires?.embers??[],w.projectiles??[],w.bombWaves??[]])for(const owner of owners)incompatible.add(owner.id);
    for(const pack of w.packed)incompatible.add(pack.building.id);
    const queued=group.water481?new Map(s.deferredWater481?.requests.flatMap(r=>'raidId'in r.owner&&r.owner.raidId===group.id?r.pending.map(p=>[p.actor.id,p.actor] as const):[])):undefined;
    const closed=new Set(closedMechPodIds657([group]));
    for(const [index,id] of group.members.entries()){
      const held=queued?.get(id);
      // Schema 657: a machine still in its pod is only a reserved identity.
      if(closed.has(id)){
        if(incompatible.has(id)||[...w.mechanoids??[],...shipCasketMechanicalReferences277(w)].some(m=>m.id===id))errors.push('Closed mechanoid pod identity already has an owner.');
        continue;
      }
      if(group.vanished484?.includes(id)){
        const row=registeredCampaign(w).worldPawns?.owners.find(r=>r.actor.id===id);
        if(held||w.mechanoids?.some(m=>m.id===id)||shipCasketMechanicalReferences277(w).some(m=>m.id===id)||w.piles.some(p=>p.id===id)||
          row&&(row.kind!=='mechanical'||row.destroyed!==true||row.actor.mechKind!==group.composition.roster[index]))errors.push('Vanished water original retains a physical owner or wrong terminal kind.');
      }
      if(held){if(held.mechKind!==group.composition.roster[index])errors.push('Water original kind disagrees with its roster.');continue;}
      const actor=[...w.mechanoids??[],...shipCasketMechanicalReferences277(w)].find(m=>m.id===id),terminal=shipCasketTerminalParticipant277(w,id,'mechanical',group.id),corpse=w.piles.find(i=>i.id===id&&i.mechCorpse);
      if(!actor&&!corpse&&!terminal&&incompatible.has(id))errors.push('Mechanical historical identity reused by another owner.');
      if(actor&&actor.mechKind!==group.composition.roster[index]||corpse&&corpse.mechCorpse!.mechKind!==group.composition.roster[index])errors.push('Mechanical participant kind disagrees with its roster.');
      if(actor?actor.raid?.group!==group.id||group.lost.includes(id)!==(actor.state==='dead'):terminal?!group.lost.includes(id)||(terminal.kind!=='mechanical'||terminal.actor.mechKind!==group.composition.roster[index]):!group.lost.includes(id)||corpse?.mechCorpse&&!corpse.mechCorpse.health.death)errors.push('Missing or inconsistent mechanoid raid participant.');
    }
  }
  const last=s.last;
  if(last?.mechanoid!==undefined||last?.mechComposition!==undefined){
    if(version<194||!p||last!.tick<(s.mechanoid?.adoptedAt??0)||last?.mechanoid!==true||!validMechComposition(last.mechComposition,rangedAt!==undefined&&last!.tick>=rangedAt,version)||last.composition!==undefined||last.originQuestId!==undefined
      ||last.reason!=='defended'||last.downed!==0||last.escaped!==0||last.captured!==undefined||last.killed+(last.destroyed277??0)!==last.mechComposition?.roster.length)errors.push('Invalid mechanoid raid outcome.');
  }
  return errors;
}
