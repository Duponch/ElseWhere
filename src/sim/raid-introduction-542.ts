import {apparelMaximum525} from './apparel-durability-525.ts';
import {drawClosedBasicWeapon502} from './assist-basic-weapons-502.ts';
import {drawAssistGearState490} from './assist-gear-490.ts';
import {drawClosedTribalApparel55} from './assist-villager-apparel-53.ts';
import {violentWorkRefusal} from './colonist-backgrounds.ts';
import {newWeaponState} from './equipment-rules.ts';
import {pawnBody} from './health-rules.ts';
import {raidBirthApparelEnvironment} from './raid-drifter-529.ts';
import {isNeolithicWeapon403,neolithicWeapon403} from './neolithic-weapons-403.ts';
import {roundToInt} from './verse-rand.ts';
import type {MaterialPile,Pawn,World} from './types.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';

export const RAID_INTRODUCTION_SCHEMA_542=542;
const kind='tribal-penitent';

/** GenerateGearFor for Tribal_Penitent. Core allocates clothing before inventory
 * and weapons. This kind has zero inventory nutrition and cannot biocode. */
export function makeIntroPenitentGear542(world:World,pawn:Pawn,random:Pick<WorldGenerationRandom,'value'|'float'|'integerValue'>,allocate:()=>number):MaterialPile[] {
 const piles:MaterialPile[]=[];
 for(const {item,maximum,apparel,wearable} of drawClosedTribalApparel55(kind,pawn,raidBirthApparelEnvironment(world),random,world.schemaVersion)){
  const id=allocate();
  if(!wearable)continue;
  const localMaximum=apparelMaximum525(item,apparel);
  if(localMaximum!==maximum)apparel.hitPoints=Math.max(1,Math.min(localMaximum,roundToInt(Math.fround(apparel.hitPoints/maximum*localMaximum))));
  piles.push({id,kind:'apparel',item,quantity:1,owner:{type:'apparel',pawnId:pawn.id},apparel});
 }
 if(pawnBody(pawn).capacities.manipulation<=0||violentWorkRefusal(pawn)!==undefined)return piles;
 const draw=()=>random.value(),item=drawClosedBasicWeapon502(kind,draw);
 if(item){
  const weapon=newWeaponState(item),hasQuality=!(isNeolithicWeapon403(item)&&neolithicWeapon403(item).family==='club');
  Object.assign(weapon,drawAssistGearState490(kind,weapon.hitPoints,draw,hasQuality));
  draw();
  piles.push({id:allocate(),kind:'weapon',item,quantity:1,owner:{type:'equipment',pawnId:pawn.id},weapon});
 }
 return piles;
}
