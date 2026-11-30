import {MACE_MATERIALS_269} from './mace-content-269.ts';
import {LONGSWORD_DEFINITIONS_270} from './longsword-content-270.ts';

export const STONE_CLUB_STUFF_403=['granite-blocks','limestone-blocks','sandstone-blocks','slate-blocks','marble-blocks','jade'] as const;
type StoneClubStuff=typeof STONE_CLUB_STUFF_403[number];
export const CLUB_STUFF_403=[...MACE_MATERIALS_269,...STONE_CLUB_STUFF_403] as const;
export type ClubStuff403=typeof CLUB_STUFF_403[number];
export type NeolithicWeaponRecipe403='make-club'|'make-gladius'|'make-ikwa';
export type NeolithicWeapon403=`${ClubStuff403}-club`|`${typeof MACE_MATERIALS_269[number]}-${'gladius'|'ikwa'}`;
const stone={
  'granite-blocks':{label:'granit',color:0x695f61,hitPoints:170,work:1.3},
  'limestone-blocks':{label:'calcaire',color:0x9e9987,hitPoints:155,work:1.3},
  'sandstone-blocks':{label:'grès',color:0x7e685e,hitPoints:140,work:1.1},
  'slate-blocks':{label:'ardoise',color:0x464646,hitPoints:130,work:1.3},
  'marble-blocks':{label:'marbre',color:0x848784,hitPoints:120,work:1.15},
  jade:{label:'jade',color:0x557645,hitPoints:50,work:1.4},
};
const facts={
  club:{label:'Massue',units:40,work:120,mass:2000,tools:[['poke',9],['blunt',14]]},
  gladius:{label:'Glaive',units:50,work:1200,mass:850,tools:[['blunt',9],['stab',16],['cut',16]]},
  ikwa:{label:'Ikwa',units:50,work:500,mass:1100,tools:[['blunt',9],['poke',9],['stab',15],['cut',15]]},
} as const;
type Family=keyof typeof facts;
export const isNeolithicWeaponRecipe403=(v:unknown):v is NeolithicWeaponRecipe403=>v==='make-club'||v==='make-gladius'||v==='make-ikwa';
export const neolithicWeaponFamily403=(recipe:NeolithicWeaponRecipe403):Family=>recipe.slice(5) as Family;
export const neolithicWeaponMaterials403=(recipe:NeolithicWeaponRecipe403):readonly ClubStuff403[]=>recipe==='make-club'?CLUB_STUFF_403:MACE_MATERIALS_269;
const isStone=(v:ClubStuff403):v is StoneClubStuff=>Object.hasOwn(stone,v);
const workFactor=(m:ClubStuff403)=>isStone(m)?stone[m].work:LONGSWORD_DEFINITIONS_270[m].workTicks/1800;
export const neolithicWeaponWork403=(recipe:NeolithicWeaponRecipe403,m:ClubStuff403)=>facts[neolithicWeaponFamily403(recipe)].work*workFactor(m);
export const neolithicWeaponUnits403=(recipe:NeolithicWeaponRecipe403,m:ClubStuff403)=>facts[neolithicWeaponFamily403(recipe)].units*(m==='silver'||m==='gold'?10:1);
const definitions=new Map((['make-club','make-gladius','make-ikwa'] as const).flatMap(recipe=>{
  const family=neolithicWeaponFamily403(recipe),base=facts[family];
  return neolithicWeaponMaterials403(recipe).map(material=>{
    const common=isStone(material)?{...stone[material],price:material==='jade'?5:.9,flammability:0,
      bluntMultiplier:material==='jade'?1.5:1,cooldownMultiplier:material==='jade'?1.3:1,sharpMultiplier:.6}:LONGSWORD_DEFINITIONS_270[material];
    const item=`${material}-${family}` as NeolithicWeapon403;
    return [item,{...common,family,material,label:`${base.label} en ${common.label}`,mass:base.mass,
      baseValue:neolithicWeaponUnits403(recipe,material)*common.price+neolithicWeaponWork403(recipe,material)*.036,
      tools:base.tools.map(([kind,power])=>({kind,damage:power*(kind==='cut'||kind==='stab'?common.sharpMultiplier:common.bluntMultiplier),
        cooldownCore:Math.round(120*common.cooldownMultiplier)})),
    }] as const;
  });
}));
export const NEOLITHIC_WEAPONS_403=[...definitions.keys()];
export const isNeolithicWeapon403=(v:unknown):v is NeolithicWeapon403=>typeof v==='string'&&definitions.has(v as NeolithicWeapon403);
export const neolithicWeapon403=(item:NeolithicWeapon403)=>definitions.get(item)!;
export type NeolithicTool403=`${NeolithicWeapon403}-tool-${number}`;
const tools=new Map(NEOLITHIC_WEAPONS_403.flatMap(item=>neolithicWeapon403(item).tools.map((tool,index)=>[`${item}-tool-${index}` as const,tool] as const)));
export const isNeolithicTool403=(v:unknown):v is NeolithicTool403=>typeof v==='string'&&tools.has(v as NeolithicTool403);
export const neolithicTool403=(id:NeolithicTool403)=>tools.get(id)!;
