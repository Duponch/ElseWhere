import {isColonist} from './affiliation.ts';
import {worldGoodwillChange274,worldNaturalGoodwill274} from './world-diplomacy-274.ts';
import {visitorGroupDanger} from './visitors.ts';
import type {Pawn,World} from './types.ts';

/** Use the actual foreign faction instance, never the coarse local
 * 'outlanders' bucket. Historical maps may have no world faction registry. */
function visitorRelation(w:World,p:Pawn){
 const registry=w.worldFactions,id=p.worldAffiliation259?.factionId;
 if(!registry||id==null||id===registry.playerFactionId)return;
 const faction=registry.factions.find(f=>f.id===id),a=Math.min(id,registry.playerFactionId),b=Math.max(id,registry.playerFactionId);
 const relation=registry.relations.find(r=>r.aId===a&&r.bId===b);
 if(faction&&relation)return {faction,relation};
}
export function visitorHostile384(w:World,p:Pawn):boolean {
 return w.schemaVersion>=384&&!!p.visitor&&(visitorRelation(w,p)?.relation.kind==='hostile'||!!w.visitors?.groups.find(g=>g.id===p.visitor!.group)?.hostile);
}
function affectVisitor384(w:World,p:Pawn,requested:(before:number)=>number,reason:string):void {
 const owner=visitorRelation(w,p);if(!owner)return;
 const {faction,relation}=owner;if(faction.hidden||faction.lifecycle259?.temporary||faction.lifecycle259?.defeated||relation.kind==='hostile')return;
 const natural=worldNaturalGoodwill274(faction);if(natural===undefined)return;
 const change=worldGoodwillChange274(relation.goodwill,relation.kind,natural,requested(relation.goodwill));
 if(!change||change.goodwillAfter===relation.goodwill)return;
 const before=relation.goodwill;relation.goodwill=change.goodwillAfter;relation.kind=change.kindAfter;
 w.events.push({tick:w.tick,type:'command',message:`Relations avec ${faction.name} : ${before} → ${relation.goodwill} (${reason}).`});
 if(w.events.length>80)w.events.splice(0,w.events.length-80);
}
/** Core Pawn.CheckAcceptArrest notifies the home faction before the roll;
 * GuestTracker.CapturedBy does so on actual detention, including Capture. */
export function notifyVisitorDetention384(w:World,p:Pawn):void {
 if(w.schemaVersion<384||!p.visitor||p.prisoner)return;
 affectVisitor384(w,p,before=>-75-before,'arrestation ou capture');
 visitorGroupDanger(w,p,'hostile');
}
/** Faction.Notify_MemberTookDamage: reputation changes on actual harm, not
 * when the player merely chooses a target. Existing visit departure is the
 * local adverse response; the real faction relationship is saved separately. */
export function notifyVisitorHarm384(w:World,p:Pawn,attacker:Pawn|undefined,damage:number):void {
 if(w.schemaVersion<384||!p.visitor||p.prisoner||!attacker||!isColonist(attacker)||attacker.prisoner||attacker.mental?.crisis?.kind==='berserk'||damage<=0)return;
 affectVisitor384(w,p,()=>Math.trunc(-1.3*Math.min(100,damage)),'membre attaqué');
 visitorGroupDanger(w,p,visitorRelation(w,p)?.relation.kind==='hostile'?'hostile':'danger');
}
