import {validAssistPrepared490} from './assist-prepared-save-490.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {assistGroupOf482,type AssistColonyGroup482} from './assist-colony-state-482.ts';
import {isRaidArrivalMode333,raidPodOpenDelay333,RAID_POD_ROOF_CORE_333} from './raid-arrival-333.ts';
import {isRaidMaker331,RAID_MAKERS_331} from './raid-factions-331.ts';
import type {World} from './types.ts';

const integer=(n:unknown,min:number,max:number):n is number=>Number.isSafeInteger(n)&&Number(n)>=min&&Number(n)<=max;
const plain=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const exact=(value:unknown,keys:readonly string[],optional:readonly string[]=[]):value is Record<string,unknown>=>plain(value)&&keys.every(key=>Object.hasOwn(value,key))&&Reflect.ownKeys(value).every(key=>typeof key==='string'&&(keys.includes(key)||optional.includes(key))&&Object.getOwnPropertyDescriptor(value,key)?.enumerable===true&&Object.hasOwn(Object.getOwnPropertyDescriptor(value,key)!,'value'));
const dense=(value:unknown,max:number):value is unknown[]=>Array.isArray(value)&&value.length<=max&&Reflect.ownKeys(value).length===value.length+1&&Array.from(value.keys()).every(i=>Object.hasOwn(value,i));

export function validAssistColony482(w:World,version:number,occupied?:{add(id:number):unknown;has(id:number):boolean}):boolean {
  if(!Object.hasOwn(w,'assistColony482'))return true;
  const state=w.assistColony482,registry=w.worldFactions;
  if(version<482||!registry||!exact(state,['groups'])||!dense(state.groups,w.pawns.length+280)||!state.groups.length)return false;
  const core=effectiveCore297(w),memberIds=new Set<number>(),lords=new Set<number>(),newIds=new Set<number>();
  const local=new Map(w.pawns.map(p=>[p.id,p]));
  const point=(c:unknown):boolean=>exact(c,['x','z'])&&integer(c.x,0,w.width-1)&&integer(c.z,0,w.height-1);
  function claim(id:number):boolean {
    if(newIds.has(id)||occupied?.has(id)||local.has(id))return false;
    newIds.add(id);return true;
  }
  for(const entry of state.groups){
    if(!exact(entry,['id','factionId','members','origin','phaseAtCore','phase','fallback'],['startedAtCore','lordId','exit','defense','lastHarmAtCore','arrival','roster','breaches','panic489','prepared490']))return false;
    const g=entry as unknown as AssistColonyGroup482;
    if(!integer(g.id,1,w.nextId-1)||!claim(g.id)||!integer(g.factionId,1,registry.nextFactionId-1)||g.factionId===registry.playerFactionId||
       !registry.factions.some(f=>f.id===g.factionId&&!f.hidden&&!f.lifecycle259?.temporary)||!['natural','radio','rws'].includes(g.origin)||
       (g.origin!=='rws'||g.phase==='hunt'||Object.hasOwn(g,'startedAtCore'))&&!integer(g.startedAtCore,0,core)||
       !integer(g.phaseAtCore,g.startedAtCore??0,core)||!point(g.fallback)||
       !['hunt','travel','defend','exit','dig',...version>=489?['panic']:[]].includes(g.phase)||!dense(g.members,w.width*w.height)||!g.members.length&&!g.arrival)return false;
    if(g.origin==='rws'){
      if(!integer(g.lordId,0,2147483647)||lords.has(g.lordId)||Object.hasOwn(g,'arrival')||Object.hasOwn(g,'roster'))return false;
      lords.add(g.lordId);
    }else if(Object.hasOwn(g,'lordId'))return false;
    if(Object.hasOwn(g,'panic489')){
      const r=g.panic489;
      if(version<489||!exact(r,['lordId','everGained','violentLosses','enabled','mental'])||
         !integer(r.lordId,0,Number.MAX_SAFE_INTEGER)||g.origin==='rws'&&r.lordId!==g.lordId||g.origin!=='rws'&&r.lordId!==g.id||
         !integer(r.everGained,g.members.length,2147483647)||!integer(r.violentLosses,0,r.everGained-g.members.length)||
         typeof r.enabled!=='boolean'||!dense(r.mental,g.members.length)||g.phase!=='panic'&&r.mental.length||g.phase==='panic'&&!r.enabled)return false;
      const mentalIds=new Set<number>();
      for(const row of r.mental){
        if(!exact(row,['pawnId','age','forceRecoverAfterTicks'])||!g.members.includes(row.pawnId)||mentalIds.has(row.pawnId)||
           !integer(row.age,0,100000028)||!integer(row.forceRecoverAfterTicks,-1,2147483647))return false;
        const p=local.get(row.pawnId);if(!p||p.mental?.crisis||p.prisoner||p.state==='dead'||p.state==='downed')return false;
        mentalIds.add(row.pawnId);
      }
    }else if(g.phase==='panic')return false;
    const leaving=g.phase==='travel'||g.phase==='defend'||g.phase==='exit'&&Object.hasOwn(g,'exit');
    if(leaving?!point(g.exit)||g.exit!.x!==0&&g.exit!.z!==0&&g.exit!.x!==w.width-1&&g.exit!.z!==w.height-1:Object.hasOwn(g,'exit'))return false;
    if(g.phase==='defend'?!point(g.defense)||!integer(g.lastHarmAtCore,g.phaseAtCore,core):Object.hasOwn(g,'defense')||Object.hasOwn(g,'lastHarmAtCore'))return false;
    if(Object.hasOwn(g,'breaches')){
      if(g.phase!=='dig'||!dense(g.breaches,g.members.length))return false;
      const diggers=new Set<number>();
      for(const row of g.breaches!){
        if(!exact(row,['pawnId','plan'])||!g.members.includes(row.pawnId)||diggers.has(row.pawnId)||!exact(row.plan,['target','approach'],['hitAt'])||
           !point(row.plan.target)||!point(row.plan.approach)||Math.abs(row.plan.target.x-row.plan.approach.x)+Math.abs(row.plan.target.z-row.plan.approach.z)!==1||
           Object.hasOwn(row.plan,'hitAt')&&!integer(row.plan.hitAt,0,Number.MAX_SAFE_INTEGER))return false;
        diggers.add(row.pawnId);
      }
    }
    const waiting=new Set<number>();
    if(Object.hasOwn(g,'arrival')||Object.hasOwn(g,'roster')){
      const a=g.arrival,r=g.roster;
      if(!exact(a,['atCore','mode','centers','pods','factionId'],['memberGroups','fallbackFrom'])||!exact(r,['budget','roster','group331'])||
         !isRaidMaker331(r.group331)||typeof r.budget!=='number'||!Number.isFinite(r.budget)||r.budget<=0||r.budget>10000||!dense(r.roster,280)||
         !isRaidArrivalMode333(a.mode)||!['edge-drop','center-drop','edge-drop-groups','random-drop'].includes(a.mode)||a.factionId!==g.factionId||a.atCore!==g.startedAtCore||
         !dense(a.centers,3)||!a.centers.every(point)||!dense(a.pods,280)||!a.pods.length||a.pods.length!==r.roster.length)return false;
      const maker=RAID_MAKERS_331[r.group331];
      if(!r.roster.every(kind=>maker.options.some(row=>row.kind===kind)))return false;
      if(a.mode==='edge-drop-groups'?!dense(a.memberGroups,a.pods.length)||a.memberGroups.length!==a.pods.length||!a.memberGroups.every(i=>integer(i,0,a.centers.length-1)):Object.hasOwn(a,'memberGroups'))return false;
      if(Object.hasOwn(a,'fallbackFrom')&&(a.mode!=='edge-drop'||a.fallbackFrom!=='center-drop'))return false;
      const podIds=new Set<number>(),cells=new Set<number>();
      for(const row of a.pods){
        if(!exact(row,['pawnId','cell','landAtCore','openAtCore','roofHit'],['openedAtCore'])||!integer(row.pawnId,1,w.nextId-1)||podIds.has(row.pawnId)||!point(row.cell)||
           !integer(row.landAtCore,a.atCore+120,a.atCore+200)||row.openAtCore!==row.landAtCore+raidPodOpenDelay333(a)+1||typeof row.roofHit!=='boolean'||row.roofHit&&core<row.landAtCore-RAID_POD_ROOF_CORE_333)return false;
        const key=row.cell.z*w.width+row.cell.x;
        if(cells.has(key))return false;
        podIds.add(row.pawnId);cells.add(key);
        if(Object.hasOwn(row,'openedAtCore')){
          if(!row.roofHit||!integer(row.openedAtCore,row.openAtCore,core))return false;
        }else{
          if(!g.members.includes(row.pawnId)||!claim(row.pawnId))return false;
          waiting.add(row.pawnId);
        }
      }
      if(!waiting.size&&a.pods.every(pod=>core>=pod.openedAtCore!+30))return false;
    }
    if(!validAssistPrepared490(w,g,waiting,claim))return false;
    for(const id of g.members){
      if(!integer(id,1,w.nextId-1)||memberIds.has(id))return false;
      memberIds.add(id);
      if(waiting.has(id))continue;
      const p=local.get(id);
      if(!p||p.assist482!==g.id||p.faction!=='outlanders'||p.worldAffiliation259?.factionId!==g.factionId||p.visitor||p.raid||p.podRescue||p.wildMan470)return false;
    }
  }
  if(w.pawns.some(p=>Object.hasOwn(p,'assist482')&&!assistGroupOf482(w,p)))return false;
  if(occupied)for(const id of newIds)occupied.add(id);
  return true;
}
