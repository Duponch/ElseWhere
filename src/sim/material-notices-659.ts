import {actors352,cell352} from './letter-producers-352.ts';
import {sendLetter352} from './letters-352.ts';
import {markMessage659,sendMessage659} from './messages-659.ts';
import {buildingName659,itemName659,noticed659,notices659} from './notices-659.ts';
import {climateDate,climateTick,siteClimateDefinition,TICKS_PER_YEAR,type ClimateDefinition} from './site-climate.ts';
import {averageInitialTwelfthTemperature256} from './initial-calendar-256.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import {storageAt} from './shelf-storage.ts';
import {isCrop,PLANT_DEFINITIONS,plantGrowth} from './plants.ts';
import {FLORA_DEFINITIONS} from './biome-flora.ts';
import type {ItemId} from './items.ts';
import {TICKS_PER_DAY,type Cell,type MaterialPile,type Pawn,type Resource,type Structure,type World} from './types.ts';

/* Core's messages about things that are lost to time, weather and use, and
 * the change of season (schema 659). */

/** Verse.MessagesRepeatAvoider: 240 real seconds for the same key. The journal
 * is the memory: four minutes of game at speed 1. */
export const REPEAT_KEY_TICKS_659=1440;
function saidLately(world:World,text:string,ticks:number):boolean {
  for(let i=world.events.length-1;i>=0;i--){const row=world.events[i]!;if(row.tick<=world.tick-ticks)return false;if(row.message===text)return true;}
  return false;
}
export const cropName659=(plant:Resource):string=>(plant.species?FLORA_DEFINITIONS[plant.species].label:isCrop(plant)?PLANT_DEFINITIONS[plant.kind as keyof typeof PLANT_DEFINITIONS]?.label??'plante':'plante').toLocaleLowerCase('fr-FR');
export type CropLoss659='frost'|'rot'|'unharvested'|'poison'|'blight';
const CROP_TEXT:Readonly<Record<CropLoss659,(name:string)=>string>>={
  frost:name=>`Culture morte de froid : ${name}.`,rot:name=>`Culture pourrie sur pied : ${name}.`,
  unharvested:name=>`Culture pourrie sur pied, faute d’être récoltée : ${name}.`,
  poison:name=>`Culture morte empoisonnée : ${name}.`,blight:name=>`Culture morte du fléau : ${name}.`,
};
/** Plant.MakeLeafless, Plant.TickLong, Blight: one message per kind of crop
 * and per cause every four minutes. */
export function cropLoss659(world:World,plant:Resource,loss:CropLoss659):void {
  if(!notices659(world))return;
  const text=CROP_TEXT[loss](cropName659(plant));
  if(!saidLately(world,text,REPEAT_KEY_TICKS_659))sendMessage659(world,'NegativeEvent',text,cell352(plant));
}

/** Plant.IsCrop and CurrentlyCultivated: the plant of a growing zone or basin
 * that asks for it. Only a plant that yields a harvest rots with a message. */
export function cropDied659(world:World,plant:Resource,reason:'frost'|'age'|'darkness'|'rotting'|'blight'|'fallout'):void {
  if(!notices659(world)||!isCrop(plant)&&!plant.species)return;
  const at=plant.z*world.width+plant.x,wanted=plant.species??plant.kind;
  if(!world.growingZones.some(zone=>zone.plant===wanted&&zone.cells.includes(at)))return;
  if(reason==='frost'||reason==='blight')return cropLoss659(world,plant,reason);
  if(reason==='fallout')return cropLoss659(world,plant,'poison');
  if(!(PLANT_DEFINITIONS[plant.kind as keyof typeof PLANT_DEFINITIONS]?.yield>0))return;
  cropLoss659(world,plant,plantGrowth(world,plant)>=.65?'unharvested':'rot');
}

/** SteadyEnvironmentEffects.DoDeteriorationDamage: a stored thing that falls to
 * pieces, at most once a day. */
const DETERIORATED='Objet perdu, usé par le temps et les intempéries';
export function deterioratedAway659(world:World,pile:MaterialPile):void {
  if(!notices659(world)||pile.owner.type!=='ground'||!storageAt(world,pile.owner))return;
  for(let i=world.events.length-1;i>=0;i--){const row=world.events[i]!;if(row.tick<=world.tick-TICKS_PER_DAY)break;if(row.message.startsWith(DETERIORATED))return;}
  sendMessage659(world,'NegativeEvent',`${DETERIORATED} : ${itemName659(pile.item)}.`,cell352(pile.owner));
}
/** CompRottable.TickInterval: only what rots inside a stockpile or a shelf. */
export function rottedInStorage659(world:World,pile:MaterialPile):Cell|undefined {
  return notices659(world)&&pile.owner.type==='ground'&&storageAt(world,pile.owner)?{x:pile.owner.x,z:pile.owner.z}:undefined;
}
export const markRotted659=(world:World,cell:Cell|undefined):void=>{if(cell)markMessage659(world,'NegativeEvent',cell352(cell));};
/** Pawn_ApparelTracker.TakeWearoutDamageForDay. */
export function wornOut659(world:World,wearer:Pawn,item:ItemId):boolean {
  if(!notices659(world)||!noticed659(wearer))return false;
  sendMessage659(world,'NegativeEvent',`Vêtement usé jusqu’à la corde : ${itemName659(item)}, porté par ${wearer.name}.`,actors352([wearer.id])[0]);return true;
}
/** Building_Bed.RemoveAllOwners. */
export function bedLost659(world:World,bed:Structure,destroyed:boolean):void {
  if(!notices659(world))return;
  for(const owner of world.pawns)if(owner.bedId===bed.id&&owner.state!=='dead'&&noticed659(owner))
    sendMessage659(world,'CautionInput',destroyed?`${owner.name} n’a plus de lit : ${buildingName659(bed.kind)} détruit.`:`${owner.name} n’a plus de lit attitré.`,actors352([owner.id])[0]);
}
/** CompSpawnerHives.CompTickInterval. */
export const hiveReproduced659=(world:World,cell:Cell):void=>sendMessage659(world,'NegativeEvent','Une nouvelle ruche d’insectes vient d’apparaître.',cell352(cell));

/* ---------------------------------------------------------------- seasons */
export const WINTER_WARNING_CELSIUS_659=8;
const SEASON_TEXT:Readonly<Record<string,string>>={Printemps:'Le printemps commence.','Été':'L’été commence.',Automne:'L’automne commence.',Hiver:'L’hiver commence.'};
const averages=new WeakMap<ClimateDefinition,readonly number[]>();
function twelfths(definition:ClimateDefinition):readonly number[] {
  let known=averages.get(definition);
  if(!known){known=Array.from({length:12},(_,i)=>averageInitialTwelfthTemperature256(definition,i));averages.set(definition,known);}
  return known;
}
/** MapTemperature.LocalSeasonsAreMeaningful: some months freeze, some do not. */
export const seasonsMatter659=(definition:ClimateDefinition):boolean=>{const all=twelfths(definition);return all.some(t=>t>0)&&all.some(t=>t<0);};
/** DateNotifier.DateNotifierTick. The last season is not kept: today's season
 * is compared with yesterday's when the local day changes. */
export function advanceSeasons659(world:World):void {
  if(!notices659(world)||!world.climate||climateTick(world)%TICKS_PER_DAY!==0||campaignAuthority(world)!==world||world.tick<TICKS_PER_DAY)return;
  const season=climateDate(world).season,before=climateDate({...world,climate:{...world.climate,calendarOrigin:world.climate.calendarOrigin-TICKS_PER_DAY}} as World).season;
  if(season===before)return;
  const definition=siteClimateDefinition(world);
  if(!seasonsMatter659(definition))return;
  // Season.Winter.GetMiddleTwelfth: the eleventh twelfth in the north, the fifth in the south.
  const winter=twelfths(definition)[definition.latitude>=0?10:4]!;
  if(world.tick<TICKS_PER_YEAR&&season==='Été'&&winter<WINTER_WARNING_CELSIUS_659)sendLetter352(world,{cls:'neutral',title:'Préparer l’hiver',
    text:'L’été commence, et l’hiver sera froid ici. Rien ne poussera plus dehors : faites des réserves de nourriture, cousez des vêtements chauds et prévoyez de quoi chauffer les chambres avant l’arrivée du gel.',targets:[]});
  else if(world.tick>=6*TICKS_PER_DAY)sendMessage659(world,'NeutralEvent',SEASON_TEXT[season]!);
}
