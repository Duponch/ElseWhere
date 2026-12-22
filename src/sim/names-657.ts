import {registeredMapId} from './world-map-context.ts';
import {campHasActiveThreat260} from './camp-reform-threats-260.ts';
import {isColonist} from './affiliation.ts';
import {validPawnNameInput378} from './pawn-identity-state-378.ts';
import {playerHomeMap648} from './roaming-648.ts';
import {stockpileZoneId} from './stockpile-zones.ts';
import type {CommandResult,Structure,World} from './types.ts';

/** Schema 657: the names a player gives. One authority for the campaign, by
 * identity: the settlements (map id), then zones and bills (campaign ids).
 * The faction keeps its name in the registry; `faction` only says the player
 * chose it (Core Faction.HasName), as an entry of `settlements` says the
 * settlement was named (Settlement.namedByPlayer). */
export const NAMES_SCHEMA_657=657;
export interface Names657 {faction?:true;settlements?:{id:number;name:string}[];labels?:{id:number;name:string}[]}
export interface NamesOwner657 {names657?:Names657}
/** NamePlayerFactionDialogUtility.CharacterLimit and Dialog_Rename.MaxNameLength
 * (a text of fewer than 28 characters is accepted). */
export const COLONY_NAME_LIMIT_657=64,LABEL_LIMIT_657=27;

const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype
 &&Reflect.ownKeys(v).every(k=>{const d=Object.getOwnPropertyDescriptor(v,k);return typeof k==='string'&&!!d&&d.enumerable&&'value'in d;});
const storedName=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=COLONY_NAME_LIMIT_657&&v.trim()===v&&!/[\u0000-\u001f\u007f-\u009f]/.test(v);
const rows=(v:unknown,min:number,below:number):boolean=>{
 if(!Array.isArray(v)||!v.length||Reflect.ownKeys(v).length!==v.length+1)return false;
 let last=min-1;
 return v.every(row=>{
  if(!plain(row)||Object.keys(row).length!==2||!Number.isSafeInteger(row.id)||Number(row.id)<=last||Number(row.id)>=below||!storedName(row.name))return false;
  last=Number(row.id);return true;
 });
};
/** Strict: absent, or a non-empty record from schema 657 (a map view forwards
 * the campaign value by an accessor). Rows are in ascending identity order. */
export function validNames657(input:Record<string,unknown>,version:number):boolean {
 const descriptor=Object.getOwnPropertyDescriptor(input,'names657'),value=descriptor&&'value'in descriptor?descriptor.value:input.names657;
 if(value===undefined)return !descriptor||!('value'in descriptor);
 if(version<NAMES_SCHEMA_657||descriptor&&'value'in descriptor&&!descriptor.enumerable||!plain(value))return false;
 const keys=Object.keys(value);
 return keys.length>0&&keys.every(k=>k==='faction'||k==='settlements'||k==='labels')
  &&(!('faction'in value)||value.faction===true)
  &&(!('settlements'in value)||rows(value.settlements,0,Number.MAX_SAFE_INTEGER))
  &&(!('labels'in value)||rows(value.labels,1,Number(input.nextId)));
}

/** GenText.IsValidFilename and GrammarResolver.ContainsSpecialChars. */
export function validColonyName657(value:unknown):value is string {
 return typeof value==='string'&&storedName(value.trim())&&!/[\\/:*?"<>|[\]{}]/.test(value);
}
const read=(list:{id:number;name:string}[]|undefined,id:number):string|undefined=>list?.find(row=>row.id===id)?.name;
const write=(list:{id:number;name:string}[]|undefined,id:number,name:string):{id:number;name:string}[]=>
 [...(list??[]).filter(row=>row.id!==id),{id,name}].sort((a,b)=>a.id-b.id);
export const settlementName657=(w:NamesOwner657,mapId:number):string|undefined=>read(w.names657?.settlements,mapId);
export const factionNamed657=(w:NamesOwner657):boolean=>w.names657?.faction===true;

type ZoneWorld=Pick<World,'stockpiles'|'growingZones'>&NamesOwner657;
const zoneIds=(w:ZoneWorld,kind:'stockpile'|'growing'):number[]=>kind==='stockpile'?[...new Set(w.stockpiles.map(stockpileZoneId))].sort((a,b)=>a-b):w.growingZones.filter(z=>z.basinId===undefined).map(z=>z.id).sort((a,b)=>a-b);
/** Zone.label: the player's name, else « Zone de stockage 2 » (Core
 * ZoneManager.NewZoneName; the number is the rank of the zone on its map). */
export function zoneLabel657(w:ZoneWorld,kind:'stockpile'|'growing',id:number):string {
 const named=read(w.names657?.labels,id);if(named)return named;
 const base=kind==='stockpile'?'Zone de stockage':'Zone de culture',rank=zoneIds(w,kind).indexOf(id);
 return rank<0?base:`${base} ${rank+1}`;
}
/** ZoneManager.NewZoneName of a dumping stockpile (StorageSettingsPreset
 * PresetName): « Dépotoir 1 », the first number no zone of the map carries.
 * Its base name cannot be read back from the zone, so the label is stored. */
export function nameDumpingZones657(world:World,root:World,ids:readonly number[]):void {
 if(Number(root.schemaVersion)<NAMES_SCHEMA_657||!ids.length)return;
 const view=():ZoneWorld=>({stockpiles:world.stockpiles,growingZones:world.growingZones,names657:root.names657});
 for(const id of ids){
  const taken=new Set((['stockpile','growing'] as const).flatMap(kind=>zoneIds(view(),kind).filter(z=>z!==id).map(z=>zoneLabel657(view(),kind,z))));
  let n=1;while(taken.has(`Dépotoir ${n}`))n++;
  root.names657={...root.names657,labels:write(pruned(root,world,root.names657?.labels??[]),id,`Dépotoir ${n}`)};
 }
}
/** Bill_Production.RenamableLabel: the player's name, else the recipe's. */
export const billLabel657=(w:NamesOwner657,billId:number,base:string):string=>read(w.names657?.labels,billId)??base;

export type NameCommand657=
 |{type:'rename-657';target:'stockpile'|'growing'|'bill'|'animal';id:number;name:string}
 |{type:'colony-names-657';faction?:string;settlement?:string};
export const isNameCommand657=(c:{type:string}):c is NameCommand657=>c.type==='rename-657'||c.type==='colony-names-657';
const no=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
const billOf=(structures:readonly Structure[],id:number)=>{for(const s of structures){const bill=s.bills?.find(b=>b.id===id);if(bill)return bill;}return undefined;};

/** Names of zones and bills that no longer exist on any map are forgotten. */
function pruned(root:World,world:World,labels:{id:number;name:string}[]):{id:number;name:string}[] {
 const alive=new Set<number>();
 for(const map of [root,world,...(root.worldMaps?.sites??[]).flatMap(site=>site.map?[site.map]:[])] as Pick<World,'stockpiles'|'growingZones'|'structures'>[]){
  for(const cell of map.stockpiles)alive.add(stockpileZoneId(cell));
  for(const zone of map.growingZones)alive.add(zone.id);
  for(const s of map.structures)for(const bill of s.bills??[])alive.add(bill.id);
 }
 return labels.filter(row=>alive.has(row.id));
}
export function applyNameCommand657(world:World,root:World,c:NameCommand657):CommandResult {
 if(Number(root.schemaVersion)<NAMES_SCHEMA_657)return no('Cette sauvegarde ne prend pas en charge les noms.');
 if(c.type==='colony-names-657'){
  if(c.faction===undefined&&c.settlement===undefined||c.faction!==undefined&&!validColonyName657(c.faction)||c.settlement!==undefined&&!validColonyName657(c.settlement))
   return no('Un nom compte de 1 à 64 caractères, sans \\ / : * ? " < > | ni crochets.');
  const registry=root.worldFactions,player=registry?.factions.find(f=>f.id===registry.playerFactionId),mapId=registeredMapId(world)??0;
  if(c.faction!==undefined&&!player)return no('Aucune faction à nommer dans cette partie.');
  if(c.settlement!==undefined&&!playerHomeMap648(world))return no('Affichez la carte d’une de vos colonies pour la nommer.');
  const names:Names657={...root.names657};
  if(c.faction!==undefined){player!.name=c.faction.trim();names.faction=true;}
  if(c.settlement!==undefined)names.settlements=write(names.settlements,mapId,c.settlement.trim());
  root.names657=names;return {ok:true};
 }
 if(!Number.isSafeInteger(c.id)||typeof c.name!=='string')return no('Nom invalide.');
 const name=c.name.trim();
 if(c.target==='animal'){
  const animal=world.wildlife?.animals.find(a=>a.id===c.id);
  if(!animal?.domestic||animal.state==='dead'||animal.health?.death)return no('Seul un animal vivant de la colonie peut être renommé.');
  if(!name||!validPawnNameInput378(name))return no('Saisissez un nom de 1 à 16 lettres ou chiffres, espaces, apostrophes, points ou tirets.');
  // NameSingle(name): no longer numerical, so a later bond keeps it.
  const pet={...(animal.startingPet??{revision:1 as const}),name};delete (pet as {numerical?:true}).numerical;
  animal.startingPet=pet;return {ok:true};
 }
 if(!storedName(name)||name.length>LABEL_LIMIT_657)return no(`Un nom compte de 1 à ${LABEL_LIMIT_657} caractères.`);
 if(c.target==='bill'){if(!billOf(world.structures,c.id))return no('Cette facture n’existe plus.');}
 else if(c.target==='stockpile'||c.target==='growing'){
  if(!zoneIds(world,c.target).includes(c.id))return no('Cette zone n’existe plus.');
  // Dialog_RenameZone.NameIsValid: no other zone, no storage group has it.
  for(const kind of ['stockpile','growing'] as const)for(const id of zoneIds(world,kind))if(id!==c.id&&zoneLabel657({stockpiles:world.stockpiles,growingZones:world.growingZones,names657:root.names657},kind,id)===name)return no('Ce nom est déjà pris.');
  if(root.linkedStorage286?.groups.some(group=>group.name===name))return no('Ce nom est déjà pris.');
 }else return no('Nom invalide.');
 root.names657={...root.names657,labels:write(pruned(root,world,root.names657?.labels??[]),c.id,name)};
 return {ok:true};
}

/** A name carried by an imported game; an automatic « Stockpile zone 2 » (its
 * base label and a number) is not one. */
export function importName657(w:World,id:number,label:string|undefined,base?:string):boolean {
 const name=(label??'').replace(/[\u0000-\u001f\u007f-\u009f]/g,' ').trim().slice(0,COLONY_NAME_LIMIT_657).trim();
 if(!name||Number(w.schemaVersion)<NAMES_SCHEMA_657||base!==undefined&&name.startsWith(base)&&/^( \d+)?$/.test(name.slice(base.length)))return false;
 w.names657={...w.names657,labels:write(w.names657?.labels,id,name)};return true;
}
/** NamePlayerFactionAndSettlementUtility: 4.3 days after the arrival, on a
 * calm home map with at least two colonists; what is due within half a day is
 * asked together. A colony already older than ten days when it could first be
 * asked (a game of an earlier version) is left alone: it names itself from
 * the World tab. */
export const NAMING_AGE_657=4.3*6000,NAMING_SOON_657=3000,NAMING_LATEST_657=60000;
export function namingDue657(world:World):{faction:boolean;settlement:boolean}|undefined {
 if(Number(world.schemaVersion)<NAMES_SCHEMA_657||!playerHomeMap648(world))return;
 const mapId=registeredMapId(world)??0,named=settlementName657(world,mapId)!==undefined;
 const nameless=!!world.worldFactions&&!factionNamed657(world);if(named&&!nameless)return;
 const current=world.campaignMap?.revision===2?world.campaignMap.maps.find(map=>map.id===mapId):undefined;
 const age=world.tick-(current?.settledAt??current?.createdAt??0),played=world.tick;
 const faction=nameless&&played>=NAMING_AGE_657&&played<NAMING_LATEST_657,settlement=!named&&age>=NAMING_AGE_657&&age<NAMING_LATEST_657;
 if(!faction&&!settlement)return;
 if(world.pawns.filter(p=>isColonist(p)&&!p.prisoner&&p.state!=='dead'&&!p.health?.death).length<2||campHasActiveThreat260(world))return;
 return {faction:faction||nameless&&played+NAMING_SOON_657>=NAMING_AGE_657&&played<NAMING_LATEST_657,settlement:settlement||!named&&age+NAMING_SOON_657>=NAMING_AGE_657&&age<NAMING_LATEST_657};
}
