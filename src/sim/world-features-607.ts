/** Schema 607: the named regions of the planet (RimWorld `WorldFeature`,
 * `WorldFeatures`, `PlaySettings.showWorldFeatures`, Core 1.6.4871),
 * rewritten from the decompiled code; no code copied.
 *
 * A region has the game's def (one of the twenty Core `FeatureDef`), its
 * unique id (`uniqueID`, drawn from `nextWorldFeatureID`), its name, the
 * centre where its name is drawn (`drawCenter`, a tile centre on the
 * radius-100 sphere), the largest size of that name in tiles
 * (`maxDrawSizeInTiles`) and, only when a save carries one, its angle
 * (`drawAngle`; the game never sets it). Every tile belongs to at most one
 * region (`Tile.feature`, saved by the game as the ushort column
 * `tileFeature`).
 *
 * Regions are part of the immutable campaign geography: generated with the
 * planet (step 1000, `world-features-generation-607.ts`) or read from an
 * imported save, never changed in play, saved with the geography columns.
 * A game older than schema 607 keeps no region: nothing is invented when it
 * migrates. The display setting (`showWorldFeatures`, on by default) is a
 * campaign field holding only « hidden ». */
import type {CommandResult} from './types.ts';

export const WORLD_FEATURES_SCHEMA_607=607;
/** The Core defs, in the game's generation order (`order`, then `index`). */
export const WORLD_FEATURE_DEFS_607=['Island','Archipelago','Peninsula','Bay','Lake','Sea','OceanBay','Ocean','OuterOcean','MountainRange',
 'Desert','TemperateSwamp','TropicalSwamp','ColdBog','TemperateForest','TropicalRainforest','BorealForest','AridShrubland','IceSheet','Tundra'] as const;
export type WorldFeatureDef607=typeof WORLD_FEATURE_DEFS_607[number];
const DEF_SET:ReadonlySet<string>=new Set(WORLD_FEATURE_DEFS_607);
export const isWorldFeatureDef607=(value:unknown):value is WorldFeatureDef607=>typeof value==='string'&&DEF_SET.has(value);
/** French label of each def (inspection and documentation only). */
export const WORLD_FEATURE_LABELS_607:Readonly<Record<WorldFeatureDef607,string>>={Island:'île',Archipelago:'archipel',Peninsula:'péninsule',Bay:'baie',Lake:'lac',Sea:'mer',
 OceanBay:'golfe océanique',Ocean:'océan',OuterOcean:'océan extérieur',MountainRange:'chaîne de montagnes',Desert:'désert',TemperateSwamp:'marais tempéré',
 TropicalSwamp:'marais tropical',ColdBog:'tourbière froide',TemperateForest:'forêt tempérée',TropicalRainforest:'forêt tropicale',BorealForest:'forêt boréale',
 AridShrubland:'brousse aride',IceSheet:'inlandsis',Tundra:'toundra'};

/** One region. Floats are the game's float32 values (never −0). */
export interface StoredWorldFeature607 {
 def:WorldFeatureDef607;id:number;name:string;
 drawCenter:[number,number,number];maxDrawSizeInTiles:number;
 /** Present only when not zero (a save may carry one; generation never). */
 drawAngle?:number;
}
/** The planet's regions. `tiles[t]` is the index in `features` of the region
 * holding tile t, or −1. `nextId` is the game's `nextWorldFeatureID`. */
export interface StoredWorldFeatures607 {revision:1;features:StoredWorldFeature607[];tiles:number[];nextId:number}

/** Largest region id the game can store per tile (ushort, 0xFFFF = none). */
export const WORLD_FEATURE_MAX_ID_607=0xfffe;
const NAME_LIMIT=256;
const float32=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.fround(v)===v&&!Object.is(v,-0);
const data=(d:PropertyDescriptor|undefined)=>!!d&&Object.hasOwn(d,'value')&&d.enumerable===true;
function exact(v:unknown,required:readonly string[],optional:readonly string[]=[]):v is Record<string,unknown> {
 if(!v||typeof v!=='object'||Array.isArray(v)||![Object.prototype,null].includes(Object.getPrototypeOf(v)))return false;
 const own=Reflect.ownKeys(v);
 if(!required.every(k=>own.includes(k)))return false;
 return own.every(k=>typeof k==='string'&&(required.includes(k)||optional.includes(k))&&data(Object.getOwnPropertyDescriptor(v,k)));
}
function denseArray(v:unknown):v is unknown[] {
 if(!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||Reflect.ownKeys(v).length!==v.length+1)return false;
 for(let i=0;i<v.length;i++)if(!data(Object.getOwnPropertyDescriptor(v,String(i))))return false;
 return true;
}
const integer=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;

/** Strict shape and ranges, for a planet of `tileCount` tiles. */
export function validStoredWorldFeatures607(value:unknown,tileCount:number):value is StoredWorldFeatures607 {
 if(!exact(value,['revision','features','tiles','nextId'])||value.revision!==1||!integer(value.nextId,0,0x7fffffff))return false;
 const features=value.features,tiles=value.tiles;
 if(!denseArray(features)||features.length>WORLD_FEATURE_MAX_ID_607+1||!denseArray(tiles)||tiles.length!==tileCount)return false;
 const ids=new Set<number>();
 for(const feature of features){
  if(!exact(feature,['def','id','name','drawCenter','maxDrawSizeInTiles'],['drawAngle']))return false;
  if(!isWorldFeatureDef607(feature.def)||!integer(feature.id,0,WORLD_FEATURE_MAX_ID_607)||feature.id>=value.nextId||ids.has(feature.id))return false;
  ids.add(feature.id);
  if(typeof feature.name!=='string'||!feature.name.length||feature.name.length>NAME_LIMIT)return false;
  const center=feature.drawCenter;
  if(!denseArray(center)||center.length!==3||!center.every(float32))return false;
  if(!float32(feature.maxDrawSizeInTiles)||feature.maxDrawSizeInTiles<0)return false;
  if(Object.hasOwn(feature,'drawAngle')&&(!float32(feature.drawAngle)||feature.drawAngle===0))return false;
 }
 for(const t of tiles)if(!integer(t,-1,features.length-1))return false;
 return true;
}

/** Normalized float32 (no −0), as stored. */
export const storedFloat607=(value:number):number=>{const v=Math.fround(value);return v===0?0:v;};

/** Regions of each tile: the region index (or −1) as an Int32Array. */
export function worldFeatureOfTiles607(features:StoredWorldFeatures607):Int32Array {return Int32Array.from(features.tiles);}

// ---- Display setting (PlaySettings.showWorldFeatures) ------------------------
export interface WorldFeaturesOwner607 {schemaVersion:unknown;worldFeaturesHidden607?:true}
/** Core default: names shown. The campaign keeps only « hidden ». */
export const worldFeaturesShown607=(w:WorldFeaturesOwner607):boolean=>Number(w.schemaVersion)>=WORLD_FEATURES_SCHEMA_607&&w.worldFeaturesHidden607!==true;
/** Strict: absent, or exactly `true` from schema 607 as an own enumerable
 * data property (a map view forwards the campaign value by an accessor). */
export function validWorldFeaturesHidden607(input:Record<string,unknown>,version:number):boolean {
 const descriptor=Object.getOwnPropertyDescriptor(input,'worldFeaturesHidden607');
 const value=descriptor&&'value'in descriptor?descriptor.value:input.worldFeaturesHidden607;
 if(value===undefined)return true;
 if(version<WORLD_FEATURES_SCHEMA_607||value!==true)return false;
 return !descriptor||!('value'in descriptor)||descriptor.enumerable===true;
}
export type WorldFeaturesCommand607={type:'world-features-mode';shown:boolean};
/** The world view's toggle (`PlaySettings` row): the campaign setting only. */
export function applyWorldFeaturesMode607(root:{schemaVersion:number;worldFeaturesHidden607?:true},command:WorldFeaturesCommand607):CommandResult {
 if(root.schemaVersion<WORLD_FEATURES_SCHEMA_607)return {ok:false,code:'invalid-command',reason:'Commande inconnue.'};
 const keys=Reflect.ownKeys(command);
 if(keys.length!==2||!keys.includes('type')||!keys.includes('shown')||typeof command.shown!=='boolean')return {ok:false,code:'invalid-command',reason:'Réglage des noms de régions invalide.'};
 if(command.shown)delete root.worldFeaturesHidden607;else root.worldFeaturesHidden607=true;
 return {ok:true};
}
