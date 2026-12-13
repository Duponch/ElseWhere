/** Schema 591: the human of an ancient cryptosleep casket born as Core's
 * ThingSetMaker_MapGen_AncientPodContents asks PawnGenerator: AncientSoldier
 * (or Slave) of the Ancients, CertainlyBeenInCryptosleep, allowAddictions.
 * After the age, backstories, traits and skills of the caller, this gives
 * GenerateInitialHediffs (tech hediff, chemical addictions) then
 * GenerateGearFor (apparel, inventory: addiction doses then combat drugs,
 * weapon). Every draw is on the person's private stream, so the map
 * generation stream that the casket, its loot and its threat use is unmoved. */
import {WorldGenerationRandom} from './world-generation-random.ts';
import {drawAncientSoldierApparel591,drawSlaveApparel580} from './assist-villager-apparel-53.ts';
import {drawAncientSoldierWeapon591} from './assist-outlander-weapons-492.ts';
import {drawAssistGearState490} from './assist-gear-490.ts';
import {apparelMaximum525} from './apparel-durability-525.ts';
import {drawCombatDrugs574,drawCoreImplant574} from './raider-gear-574.ts';
import {captiveAddictionDoses588,drawCaptiveAddictions588} from './captive-addictions-588.ts';
import {WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import {backgroundSkillRefusal,violentWorkRefusal} from './colonist-backgrounds.ts';
import {pawnBody} from './health-rules.ts';
import {newWeaponState} from './equipment-rules.ts';
import {weaponCanBeBiocoded495} from './weapon-biocoding-495.ts';
import {outsiderArtInscription570,weaponBecomesArt561} from './weapon-art-kind-561.ts';
import {roundToInt} from './verse-rand.ts';
import type {AncientHeldPile256} from './ancient-casket-state-256.ts';
import type {MaterialPile,Pawn} from './types.ts';

/** The person's private stream, seeded by its own birth seed. */
export const ancientBirthRandom591=(seed:number):WorldGenerationRandom=>new WorldGenerationRandom((seed^0x0591a5c7)>>>0);

/** Hediffs and gear of the casket human; `allocate` gives each real Thing its
 * identity in Core's order (apparel, inventory, weapon). */
export function equipAncientHuman591(pawn:Pawn,slave:boolean,seed:number,tick:number,version:number,allocate:()=>number):AncientHeldPile256[] {
 const random=ancientBirthRandom591(seed),kind=slave?'Slave':'AncientSoldier',tech=WORLD_FACTION_TECH_LEVEL_259.Ancients;
 const w={schemaVersion:version,tick};
 // GenerateInitialHediffs: tech hediffs, then addictions and tolerances.
 drawCoreImplant574(w,pawn,kind,random);
 const addictions=drawCaptiveAddictions588(pawn,kind,random,tech,tick);
 const items:AncientHeldPile256[]=[];
 // GenerateStartingApparelFor.
 const wearing=slave?drawSlaveApparel580(pawn,{},random,version):drawAncientSoldierApparel591(pawn,random,version);
 for(const {item,maximum,apparel,wearable} of wearing){
  const id=allocate();
  if(!wearable)continue;
  const local=apparelMaximum525(item,apparel);
  if(local!==maximum)apparel.hitPoints=Math.max(1,Math.min(local,roundToInt(Math.fround(apparel.hitPoints/maximum*local))));
  items.push({id,kind:'apparel',item,quantity:1,owner:{type:'apparel',pawnId:pawn.id},apparel});
 }
 // GenerateInventoryFor: no inventory option nor food for these kinds;
 // GiveDrugsIfAddicted, then GiveCombatEnhancingDrugs.
 const inventory:MaterialPile[]=captiveAddictionDoses588(pawn,random,addictions,tech,tick,allocate);
 // The combat drugs join the inventory with identity zero: theirs follow.
 drawCombatDrugs574(w,pawn,kind,random,inventory);
 for(const p of inventory)items.push(p.id===0?{...p,id:allocate()}:p);
 // TryGenerateWeaponFor: the Slave has no weapon money.
 if(!slave){
  const capable=pawnBody(pawn).capacities.manipulation>0&&violentWorkRefusal(pawn)===undefined;
  const selected=capable?drawAncientSoldierWeapon591(()=>random.value(),backgroundSkillRefusal(pawn,'shooting')===undefined):undefined;
  if(selected){
   const id=allocate(),weapon=newWeaponState(selected);
   Object.assign(weapon,drawAssistGearState490('mercenary-elite',weapon.hitPoints,()=>random.value()));
   // biocodeWeaponChance 0.2, only for a biocodable weapon.
   if(Math.fround(random.value())<Math.fround(.2)&&weaponCanBeBiocoded495(selected))weapon.biocode495={pawnId:pawn.id,label:pawn.name};
   if(weaponBecomesArt561(version,selected,weapon.quality))weapon.art561={inscription391:outsiderArtInscription570(seed,id)};
   items.push({id,kind:'weapon',item:selected,quantity:1,owner:{type:'equipment',pawnId:pawn.id},weapon});
  }
 }
 return items;
}
