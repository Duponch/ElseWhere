import {factionsHostile,hostileTo,isColonist,playerCombatFaction} from './affiliation.ts';
import {worldGoodwillChange274,worldNaturalGoodwill274} from './world-diplomacy-274.ts';
import {groupOf,signalVisitorHarm389,visitorGroupDanger} from './visitors.ts';
import {actors352,journalLetter352} from './letter-producers-352.ts';
import {registeredMapId} from './world-map-context.ts';
import {humanById379} from './human-roster-379.ts';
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
 return w.schemaVersion>=384&&!!p.visitor&&(visitorRelation(w,p)?.relation.kind==='hostile'||(w.schemaVersion<389||!w.worldFactions)&&!!groupOf(w,p)?.hostile);
}
function affectVisitor384(w:World,p:Pawn,requested:(before:number)=>number,reason:string,allowHostile=false):void {
 const owner=visitorRelation(w,p);if(!owner)return;
 const {faction,relation}=owner;if(faction.hidden||faction.lifecycle259?.temporary||faction.lifecycle259?.defeated||!allowHostile&&relation.kind==='hostile')return;
 const natural=worldNaturalGoodwill274(faction);if(natural===undefined)return;
 const change=worldGoodwillChange274(relation.goodwill,relation.kind,natural,requested(relation.goodwill));
 if(!change||change.goodwillAfter===relation.goodwill)return;
 const before=relation.goodwill,previous=relation.kind;relation.goodwill=change.goodwillAfter;relation.kind=change.kindAfter;
 if(w.schemaVersion>=389&&relation.kind==='hostile'&&(!allowHostile||previous!=='hostile')){
   journalLetter352(w,'negative',`${faction.name} devient hostile`,actors352([p.id]));
   for(const member of w.pawns){
     if(member.visitor&&member.worldAffiliation259?.factionId===faction.id&&!groupOf(w,member)?.hostile)visitorGroupDanger(w,member,'hostile');
   }
   return;
 }
 w.events.push({tick:w.tick,type:'command',message:`Relations avec ${faction.name} : ${before} → ${relation.goodwill} (${reason}).`});
 if(w.events.length>80)w.events.splice(0,w.events.length-80);
}
export function notifyHarmfulPsychicUse416(w:World,p:Pawn):void {
 if(w.schemaVersion>=416)affectVisitor384(w,p,()=>-200,'utilisation d’une lance psychique');
}
export function notifyEuthanasiaViolation458(w:World,patient:Pawn):void {
 if(w.schemaVersion>=458)affectVisitor384(w,patient,()=>-100,'euthanasie',true);
}
export function notifyOrganViolation405(w:World,patient:Pawn):void {
 if(w.schemaVersion>=405)affectVisitor384(w,patient,()=>-70,'prélèvement d’organe',true);
}
/** Core Pawn.CheckAcceptArrest notifies the home faction before the roll;
 * GuestTracker.CapturedBy does so on actual detention, including Capture. */
export function notifyVisitorDetention384(w:World,p:Pawn):void {
 if(w.schemaVersion<384||!p.visitor||p.prisoner)return;
 if(w.schemaVersion>=389)signalVisitorHarm389(w,p);
 affectVisitor384(w,p,before=>-75-before,'arrestation ou capture');
 if(w.schemaVersion<389||!w.worldFactions)visitorGroupDanger(w,p,'hostile');
}
/** Faction.Notify_MemberTookDamage: reputation changes on actual harm, not
 * when the player merely chooses a target. Existing visit departure is the
 * local adverse response; the real faction relationship is saved separately. */
export function notifyVisitorHarm384(w:World,p:Pawn,attacker:Pawn|undefined,damage:number,intended?:Pawn,playerStructure=false,atCore=w.tick*10):void {
 if(w.schemaVersion<384||!p.visitor||p.prisoner||damage<=0)return;
 if(w.schemaVersion>=389)signalVisitorHarm389(w,p,atCore);
 if(!playerStructure&&(!attacker||!isColonist(attacker)||attacker.prisoner||attacker.mental?.crisis?.kind==='berserk'))return;
 if(w.schemaVersion>=389&&(p.mental?.crisis?.kind==='berserk'||intended&&intended!==p
   &&(hostileTo(intended,p,w)&&hostileTo(intended,attacker??playerCombatFaction,w)
      ||factionsHostile(intended,p,w)&&factionsHostile(intended,attacker??playerCombatFaction,w))))return;
 if(w.schemaVersion>=389){
   const penalty=Math.trunc(Math.fround(Math.fround(-1.3)*Math.fround(Math.min(100,damage))));
   affectVisitor384(w,p,()=>penalty,'membre attaqué');
   if(!w.worldFactions&&!groupOf(w,p)?.caravan332)visitorGroupDanger(w,p,'danger');
   return;
 }
 affectVisitor384(w,p,()=>Math.trunc(-1.3*Math.min(100,damage)),'membre attaqué');
 visitorGroupDanger(w,p,visitorRelation(w,p)?.relation.kind==='hostile'?'hostile':'danger');
}

/** Core distinguishes hostile-on-death pawn kinds from ordinary visitors.
 * Generated human visitors and traders use ordinary kinds. Environmental
 * damage with an identified source category still carries its own penalty. */
export function notifyVisitorDeath389(w:World,p:Pawn,source:'collapse'|'unaffiliated'|undefined):void {
 if(w.schemaVersion<389||!p.visitor||!source)return;
 if(w.worldMaps&&!w.worldMaps.sites.some(site=>site.id===registeredMapId(w)&&site.kind==='settlement'))return;
 affectVisitor384(w,p,()=>source==='collapse'?-25:-5,source==='collapse'?'membre écrasé':'membre mort sur la carte');
}

export function notifyVisitorImpact389(w:World,p:Pawn,damage:number,core:number,key?:string,intendedKey?:string|null):'unaffiliated'|undefined {
 if(w.schemaVersion<389||!p.visitor)return;
 const attacker=key?.startsWith('pawn:')?humanById379(w.pawns,Number(key.slice(5))):undefined;
 const structure=key?.startsWith('structure:')?w.structures.find(s=>s.id===Number(key.slice(10))):undefined;
 const intended=intendedKey?.startsWith('pawn:')?humanById379(w.pawns,Number(intendedKey.slice(5))):undefined;
 // Turret and trap definitions with no override belong to the local colony.
 const playerStructure=!!structure&&(structure.factionId===undefined||structure.factionId===w.worldFactions?.playerFactionId);
 notifyVisitorHarm384(w,p,attacker,damage,intended,playerStructure,core);
 if(!key)return 'unaffiliated';
}
