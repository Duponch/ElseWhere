import {newApparelState,isApparelItem} from './apparel-rules.ts';
import {apparelMaximum525} from './apparel-durability-525.ts';
import {newWeaponState,isWeaponItem} from './equipment-rules.ts';
import {drawDrifterGear518} from './drifter-gear-518.ts';
import {freshRot} from './food-preservation.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {calendarTick} from './calendar.ts';
import {siteClimateDefinition,TICKS_PER_YEAR} from './site-climate.ts';
import {initialSnowTwelfthMean256} from './initial-snow-256.ts';
import type {MaterialPile,Pawn,World} from './types.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {VillagerApparelEnvironment53} from './assist-villager-apparel-53.ts';

export const RAID_DRIFTER_GEAR_SCHEMA_529=529;
type BirthRandom529=Pick<WorldGenerationRandom,'value'|'float'|'integer'|'integerValue'>;

export function raidBirthApparelEnvironment(world:World):VillagerApparelEnvironment53 {
 if(world.climate?.revision!==4)return {};
 const definition=siteClimateDefinition(world),year=((calendarTick(world)%TICKS_PER_YEAR)+TICKS_PER_YEAR)%TICKS_PER_YEAR;
 const twelfth=Math.floor(year/(TICKS_PER_YEAR/12));
 return {twelfthTemperatures:[initialSnowTwelfthMean256(definition,twelfth),initialSnowTwelfthMean256(definition,(twelfth+1)%12)]};
}

/** Ordinary Drifter gear uses the same complete Core item pools as the
 * starting author's Drifter request. The raid owns its existing incident
 * stream. Birth of the surrounding body remains its historical producer. */
export function makeRaidDrifterGear529(world:World,pawn:Pawn,random:BirthRandom529,allocate:()=>number):MaterialPile[] {
 const environment=raidBirthApparelEnvironment(world);
 // The existing ordinary raider birth produces no addiction. Its broader
 // health lottery remains open, so this frontier has an empty accepted order.
 const things=drawDrifterGear518(pawn,random,[],allocate,4,environment),items:MaterialPile[]=[];
 for(const thing of things){
  if(!Object.hasOwn(ITEM_DEFINITIONS,thing.item))throw Error('Le vagabond a reçu un objet absent du catalogue.');
  const item=thing.item as ItemId;
  if(thing.slot==='apparel'){
   if(!isApparelItem(item))throw Error('Le vêtement du vagabond est invalide.');
   if(!thing.worn)continue;
   const apparel=newApparelState(item,undefined,world.schemaVersion);
   if(thing.maximum!==apparelMaximum525(item,apparel))throw Error('Le maximum du vêtement du vagabond diverge du catalogue.');
   apparel.hitPoints=thing.hitPoints!;
   apparel.quality=thing.quality!;
   if(thing.color)apparel.activeColor383=thing.color;
   items.push({id:thing.id,item,kind:'apparel',quantity:1,owner:{type:'apparel',pawnId:pawn.id},apparel});
  }else if(thing.slot==='equipment'){
   if(!isWeaponItem(item))throw Error('L’arme du vagabond est invalide.');
   const weapon=newWeaponState(item);
   if(thing.quality)weapon.quality=thing.quality;
   weapon.hitPoints=thing.hitPoints!;
   items.push({id:thing.id,item,kind:'weapon',quantity:1,owner:{type:'equipment',pawnId:pawn.id},weapon});
  }else items.push({id:thing.id,item,kind:ITEM_DEFINITIONS[item].kind,quantity:thing.quantity,owner:{type:'inventory',pawnId:pawn.id},...freshRot(item,world.tick)});
 }
 return items;
}
