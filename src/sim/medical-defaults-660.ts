import {MEDICAL_CARE,medicalCare,type MedicalCare} from './medicine-rules.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import type {CommandResult,Pawn,World} from './types.ts';

/** Schema 660: Core PlaySettings.defaultCareFor* (Dialog_MedicalDefaults), the
 * care a newcomer receives. Only what differs from Core's own default is
 * stored. Wildlife is left out: nobody tends a wild animal in Elsewhere. */
export const MEDICAL_DEFAULTS_SCHEMA_660=660;
export type CareGroup660='colonist'|'prisoner'|'tame-animal'|'friendly'|'neutral'|'hostile'|'no-faction';
export type MedicalDefaults660=Partial<Record<CareGroup660,MedicalCare>>;
export interface CareGroupDefinition660 {readonly id:CareGroup660;readonly label:string;readonly hint:string;readonly care:MedicalCare;readonly setting:string}
export const CARE_GROUPS_660:readonly CareGroupDefinition660[]=Object.freeze([
 {id:'colonist',label:'Colons',hint:'Toute personne qui rejoint la colonie.',care:'best',setting:'defaultCareForColonist'},
 {id:'prisoner',label:'Prisonniers',hint:'Toute personne que la colonie capture.',care:'herbal',setting:'defaultCareForPrisoner'},
 {id:'tame-animal',label:'Animaux apprivoisés',hint:'Tout animal qui naît dans la colonie, est apprivoisé ou acheté.',care:'herbal',setting:'defaultCareForTamedAnimal'},
 {id:'friendly',label:'Factions alliées',hint:'Les visiteurs blessés d’une faction alliée.',care:'herbal',setting:'defaultCareForFriendlyFaction'},
 {id:'neutral',label:'Factions neutres',hint:'Les visiteurs blessés d’une faction neutre.',care:'herbal',setting:'defaultCareForNeutralFaction'},
 {id:'hostile',label:'Factions hostiles',hint:'Les ennemis soignés sans être capturés.',care:'herbal',setting:'defaultCareForHostileFaction'},
 {id:'no-faction',label:'Sans faction',hint:'Les personnes qui n’appartiennent à aucune faction.',care:'herbal',setting:'defaultCareForNoFaction'},
]);
const GROUPS:ReadonlyMap<string,CareGroupDefinition660>=new Map(CARE_GROUPS_660.map(group=>[group.id,group]));
/** MedicalCareCategory, the names of a RimWorld save. */
export const CORE_CARE_660:Readonly<Record<string,MedicalCare>>=Object.freeze({NoCare:'none',NoMeds:'dry',HerbalOrWorse:'herbal',NormalOrWorse:'industrial',Best:'best'});
export interface MedicalDefaultsOwner660 {medicalDefaults660?:MedicalDefaults660}
export const defaultCare660=(w:MedicalDefaultsOwner660,group:CareGroup660):MedicalCare=>w.medicalDefaults660?.[group]??GROUPS.get(group)!.care;
export const animalCare660=(w:MedicalDefaultsOwner660):MedicalCare=>defaultCare660(w,'tame-animal');

/** Strict: absent, or at least one group that leaves Core's default (a map
 * view forwards the campaign value by an accessor). */
export function validMedicalDefaults660(input:Record<string,unknown>,version:number):boolean {
 const descriptor=Object.getOwnPropertyDescriptor(input,'medicalDefaults660'),value=descriptor&&'value'in descriptor?descriptor.value:input.medicalDefaults660;
 if(value===undefined)return !descriptor||!('value'in descriptor);
 if(version<MEDICAL_DEFAULTS_SCHEMA_660||descriptor&&'value'in descriptor&&!descriptor.enumerable
  ||!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype)return false;
 const keys=Reflect.ownKeys(value);
 return keys.length>0&&keys.every(key=>typeof key==='string'&&GROUPS.has(key)&&Object.hasOwn(MEDICAL_CARE,String((value as Record<string,unknown>)[key]))&&(value as Record<string,unknown>)[key]!==GROUPS.get(key)!.care);
}

/** Pawn_PlayerSettings.ResetMedicalCare, the group a person belongs to. */
export function careGroup660(world:Pick<World,'worldFactions'>,p:Pawn):CareGroup660 {
 if(p.prisoner)return 'prisoner';
 if((p.faction??'colony')==='colony'&&!p.visitor&&!p.raid&&!p.podRescue)return 'colonist';
 const factionId=p.worldAffiliation259?.factionId;
 if(p.raid)return 'hostile';
 if(factionId===null)return 'no-faction';
 const registry=world.worldFactions,player=registry?.playerFactionId;
 const kind=factionId!==undefined&&registry?registry.relations.find(r=>r.aId===Math.min(factionId,player!)&&r.bId===Math.max(factionId,player!))?.kind:undefined;
 return kind==='ally'?'friendly':kind==='hostile'?'hostile':'neutral';
}
/** A newcomer takes the player's default. Costs nothing while every group
 * keeps Core's own value, which an absent care already means. */
export function applyMedicalDefaults660(world:World):void {
 const defaults=world.medicalDefaults660;if(!defaults)return;
 for(const p of world.pawns){
  if(p.medicalCare!==undefined||p.careDisabled||p.state==='dead')continue;
  const care=defaults[careGroup660(world,p)];if(care!==undefined)p.medicalCare=care;
 }
}

export type MedicalDefaultsCommand660={type:'medical-defaults-660';group:CareGroup660;care:MedicalCare};
/** Dialog_MedicalDefaults: only the newcomers follow. Everybody already met
 * keeps the present care, which is written down before the default moves. */
export function applyMedicalDefaultsCommand660(world:World,command:MedicalDefaultsCommand660):CommandResult {
 const root=campaignAuthority(world),definition=GROUPS.get(command.group);
 if(Number(root.schemaVersion)<MEDICAL_DEFAULTS_SCHEMA_660)return {ok:false,code:'invalid-command',reason:'Commande inconnue.'};
 if(Reflect.ownKeys(command).length!==3||!definition||typeof command.care!=='string'||!Object.hasOwn(MEDICAL_CARE,command.care))return {ok:false,code:'invalid-command',reason:'Soins par défaut invalides.'};
 if(defaultCare660(root,command.group)===command.care)return {ok:true,affected:0};
 const met=new Set<Pawn>();
 for(const map of [root,world,...(root.worldMaps?.sites??[]).flatMap(site=>site.map?[site.map]:[])] as Pick<World,'pawns'>[])for(const p of map.pawns)met.add(p);
 for(const p of met)if(p.medicalCare===undefined&&!p.careDisabled&&p.state!=='dead'&&careGroup660(root,p)===command.group)p.medicalCare=medicalCare(p);
 const next:MedicalDefaults660={};
 for(const group of CARE_GROUPS_660){const care=group.id===command.group?command.care:root.medicalDefaults660?.[group.id];if(care!==undefined&&care!==group.care)next[group.id]=care;}
 if(Object.keys(next).length)root.medicalDefaults660=next;else delete root.medicalDefaults660;
 return {ok:true,affected:1};
}
