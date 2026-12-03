import type {ImportContext} from './convert.ts';
import type {RwsThing} from './rws-save.ts';
import {referencedThingId} from './rws-save.ts';
import {items,num,text} from './xml.ts';
import type {Pawn} from '../../sim/types.ts';
import type {WildHuman470} from '../../sim/wild-man-state-470.ts';

/** A Human/WildMan with no faction is source evidence for this kind. Guest,
 * prisoner and active job custody must be adopted by their own proven readers. */
export function sourceWildHuman470(ctx:ImportContext,t:RwsThing):boolean {
 return ctx.w.schemaVersion>=470&&t.def==='Human'&&text(t.node,'kindDef')==='WildMan'&&(!t.faction||t.faction==='null')
  &&text(t.node,'guest/guestStatus')!=='Prisoner'&&(!text(t.node,'guest/hostFaction')||text(t.node,'guest/hostFaction')==='null');
}
export function adoptImportedWildHuman470(ctx:ImportContext,p:Pawn,t:RwsThing):void {
 const a=p as WildHuman470;
 a.faction='outlanders';
 // A plain local import has no faction registry. Its WildMan kind is still
 // authoritative; never invent a dangling global affiliation in that owner.
 if(ctx.w.worldFactions)a.worldAffiliation259={revision:1,factionId:null,hostFactionId:null,guestStatus:'Guest'};
 a.wildMan470={revision:1};a.bedId=null;delete a.bedSlot;a.apparelAutomation=false;
 for(const work of Object.keys(a.priorities) as (keyof Pawn['priorities'])[])a.priorities[work]=0;
 const last=num(t.node,'mindState/lastAssignedInteractTime');
 if(last!==undefined&&Number.isSafeInteger(last)&&last>=0&&last<=ctx.save.ticksGame){
  const translated=ctx.w.tick*10-(ctx.save.ticksGame-last);
  if(translated>=0)a.wildMan470.lastAttemptCore=translated;
 }
 if(items(ctx.map.node,'designationManager/allDesignations').some(d=>text(d,'def')==='Tame'&&referencedThingId(text(d,'target'))===t.id))a.wildMan470.designated=true;
 ctx.notes.def('colonists','WildMan','exact','humain sauvage sans faction');
 const job=text(t.node,'jobs/curJob/def');
 if(job)ctx.notes.def('pawn-state',`WildMan : travail ${job}`,'dropped',undefined,'La personne, ses besoins et ses biens sont repris ; ce pilote sauvage en cours ne possède pas encore de reprise prouvée.');
}
