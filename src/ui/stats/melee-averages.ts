import type {MeleeTool} from '../../sim/melee-statistics.ts';
import {formatStat} from './stat-model.ts';

const TOOL_KIND:Readonly<Record<MeleeTool['kind'],string>>={'toxic-bite':'morsure toxique',blunt:'choc',poke:'coup de pointe',bite:'morsure',scratch:'griffure',cut:'coupure',stab:'estoc'};
/** StatWorker_MeleeDPS, MeleeAverageDPS and MeleeArmorPenetration: every
 * attack weighted by its chance of being chosen. Seconds for the recovery. */
export function meleeToolAverages(tools:readonly MeleeTool[]) {
  const total=tools.reduce((sum,t)=>sum+t.weight,0)||1,mean=(of:(t:MeleeTool)=>number)=>tools.reduce((sum,t)=>sum+of(t)*t.weight,0)/total;
  const used=tools.filter(t=>t.weight>0),share=(t:MeleeTool)=>`${formatStat(t.weight/total,'percent')} des coups`;
  return {damage:mean(t=>t.damage),cooldown:mean(t=>t.cooldownCore)/60,penetration:mean(t=>t.penetration),
    lines:used.map(t=>`${TOOL_KIND[t.kind]} : ${formatStat(t.damage,'float1')} dégâts, ${formatStat(t.cooldownCore/60,'seconds')} de récupération, ${share(t)}`),
    penetrationLines:used.map(t=>`${TOOL_KIND[t.kind]} : ${formatStat(t.penetration,'percent')}, ${share(t)}`)};
}
