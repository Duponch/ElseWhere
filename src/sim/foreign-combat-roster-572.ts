/** Schema 572: the combat people met off the home raid calendar (temporary
 * map raids, caravan ambushes and pressure, world site defenders) are a Core
 * Combat group of their actual faction: its group makers and point spending
 * (pirate-raids-571.ts, raid-factions-331.ts), each kind's birth (backstory,
 * skills, traits) and its PawnApparelGenerator, PawnInventoryGenerator and
 * PawnWeaponGenerator gear (combat-gear-570.ts). Before 572 every such group
 * was the historical four-kind pirate projection, shirt and fixed weapon. */
import {startingPawn} from './starting-pawns.ts';
import {generateBornBackground} from './background-generation.ts';
import {giveBornTraits361} from './trait-generation-361.ts';
import {bindBornHumanFaction259} from './world-affiliation-259.ts';
import {newApparelState} from './apparel-rules.ts';
import {newWeaponState} from './equipment-rules.ts';
import {RAID_FAMILY_MIN_POINTS_331,RAID_KINDS_331,chooseRaidComposition331,isRaidKind331,raidFamilyOfFaction331} from './raid-factions-331.ts';
import {choosePirateComposition571} from './pirate-raids-571.ts';
import {combatApparelEnvironment490,combatGearPlan490,equipCombatPawn490,usesPirateGear571} from './combat-gear-570.ts';
import {makeRaidDrifterGear529} from './raid-drifter-529.ts';
import {drawCoreImplant574} from './raider-gear-574.ts';
import {raidRoleWeapon} from './raid-spawn.ts';
import {raidRandom,type RaidComposition,type RaidRole} from './raid-state.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

export const FOREIGN_COMBAT_CORE_SCHEMA_572=572;
export interface CoreCombatPeople572 {people:Pawn[];items:MaterialPile[];nextId:number;composition:RaidComposition;kinds:RaidRole[]}

/** Undefined: the faction is not a human raid family or the points are below
 * its minimum (a 35-point site guard of a tribe), the historical producer
 * stays. Null: the Core group could not be generated. `chosen` is a group
 * another maker already composed (schema 651: a faction settlement's). */
export function draftCoreCombatPeople572(w:World,factionId:number,points:number,random:{rng:number},chosen?:RaidComposition):CoreCombatPeople572|null|undefined {
  const family=raidFamilyOfFaction331(w,factionId);
  if(family===undefined||family==='mechanoid'||!Number.isFinite(points)||points<RAID_FAMILY_MIN_POINTS_331[family]||points>10000)return undefined;
  const composition=chosen??(family==='pirate'?choosePirateComposition571(points,random):chooseRaidComposition331(points,family,random));
  // Core: a maker whose options all exceed the maximum pawn cost makes nobody.
  if(!composition.roster.length||composition.roster.length>256||!Number.isSafeInteger(w.nextId+composition.roster.length*64))return null;
  const people:Pawn[]=[],items:MaterialPile[]=[],tribe=family==='tribe';
  const draw=()=>raidRandom(random);
  const birthRandom={
    value:()=>Math.fround(draw()),
    float(min:number,max:number){min=Math.fround(min);max=Math.fround(max);return max<=min?min:Math.fround(Math.fround(this.value()*Math.fround(max-min))+min);},
    integerValue(){draw();return random.rng|0;},
    integer(min:number,max:number){return max<=min?min:min+Math.abs(this.integerValue()%(max-min));},
  };
  let environment:ReturnType<typeof combatApparelEnvironment490>|undefined;
  const apparelEnvironment=()=>environment??=combatApparelEnvironment490(w);
  let nextId=w.nextId;
  for(const [i,role] of composition.roster.entries()){
    const p=startingPawn(nextId++,`Assaillant ${w.nextId}.${i+1}`,0,0,0,55,w.seed,w.tick,w.schemaVersion);
    p.faction='outlaws';
    if(!bindBornHumanFaction259(w,p,factionId))return null;
    p.foodPolicyId=w.foodPolicies[0]!.id;p.skills.shooting.level=4;p.skills.melee.level=4;
    // Core's draw for the kind (raid-spawn.ts makeRaider): backstory, skills, traits.
    const coreKind=isRaidKind331(role)?RAID_KINDS_331[role].core:role.charAt(0).toUpperCase()+role.slice(1);
    generateBornBackground(w,p,w.seed,true,false,{kind:coreKind,violent:true,fallbackFaction:tribe?'TribeRough':'Pirate'});
    giveBornTraits361(w,p,true,w.seed,coreKind);
    const drifter=role==='drifter',combatKind=isRaidKind331(role)||usesPirateGear571(w.schemaVersion,role)?role:undefined;
    const plan=combatKind?combatGearPlan490(w,combatKind,true,apparelEnvironment()):undefined;
    const roleWeapon=plan?.closedWeapon?undefined:raidRoleWeapon(role,{world:w,pawnId:p.id});
    const weapon=drifter?undefined:plan?plan.nativeApparel?undefined:roleWeapon:roleWeapon;
    const made={pawn:p,piles:[] as MaterialPile[],nextId};
    if(!drifter&&!plan?.nativeApparel){const apparel=tribe?'cloth-tribalwear':'cloth-shirt';made.piles.push({id:made.nextId++,kind:'apparel',item:apparel,quantity:1,owner:{type:'apparel',pawnId:p.id},apparel:newApparelState(apparel,undefined,w.schemaVersion)});}
    if(weapon)made.piles.push({id:made.nextId++,kind:'weapon',item:weapon,quantity:1,owner:{type:'equipment',pawnId:p.id},weapon:newWeaponState(weapon)});
    if(plan&&combatKind)equipCombatPawn490(w,made,combatKind,plan,roleWeapon,draw,apparelEnvironment());
    if(drifter){drawCoreImplant574(w,p,'Drifter',birthRandom);made.piles.push(...makeRaidDrifterGear529(w,p,birthRandom,()=>made.nextId++));}
    nextId=made.nextId;people.push(p);items.push(...made.piles);
  }
  if(!Number.isSafeInteger(nextId))return null;
  return {people,items,nextId,composition,kinds:[...composition.roster]};
}
