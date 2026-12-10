import type {BlowbackRanged340} from './blowback-340.ts';
import type {GunRequirement} from './firearms-401.ts';

type Damage='bomb'|'flame'|'emp'|'smoke';
type RecipeResearch='machining'|'gunsmithing'|'microelectronics';
interface Ordnance402Facts {
  readonly label:string;
  readonly massGrams:number;
  readonly baseValue:number;
  readonly color:number;
  readonly ranged:BlowbackRanged340;
  readonly radius:number;
  readonly damage:Damage;
  readonly fuse:number;
  readonly arc:number;
  readonly scatter:number;
  readonly singleUse?:true;
  readonly recipe?:GunRequirement&{readonly research:RecipeResearch;readonly workTicks:number};
}

const grenadeProfile=(damage:number,armorPenetration:number):BlowbackRanged340=>({
  damage,armorPenetration,accuracy:[1,1,1,1],range:12.9,warmupCoreTicks:90,
  cooldownCoreTicks:160,projectileTilesPerCoreTick:.2,stoppingPower:0,
});
const rocketProfile:BlowbackRanged340={
  damage:50,armorPenetration:.1,accuracy:[1,1,1,1],range:35.9,warmupCoreTicks:270,
  cooldownCoreTicks:270,projectileTilesPerCoreTick:50/60,stoppingPower:0,
};

/** Core weapon and projectile defs. Work is recorded at Elsewhere's local
 * scale. Grenade packs are reusable. A rocket launcher owns just one salvo. */
export const ORDNANCE_402={
  'frag-grenades':{label:'Grenades à fragmentation',massGrams:1000,baseValue:20*1.9+80*2.3+12000*.0036,color:0x67725b,
    damage:'bomb',radius:1.9,fuse:100,arc:2,scatter:1.9,ranged:grenadeProfile(50,.1),
    recipe:{research:'machining',parts:{steel:20,chemfuel:80},skill:0,workTicks:1200}},
  'emp-grenades':{label:'Grenades IEM',massGrams:1000,baseValue:20*1.9+6*32+24000*.0036,color:0x6a9dab,
    damage:'emp',radius:3.5,fuse:100,arc:2,scatter:1.9,ranged:grenadeProfile(50,0),
    recipe:{research:'microelectronics',parts:{steel:20,component:6},skill:0,workTicks:2400}},
  molotovs:{label:'Cocktails Molotov',massGrams:1000,baseValue:25*1.5+80*2.3+6000*.0036,color:0xb18156,
    damage:'flame',radius:1.1,fuse:0,arc:2,scatter:1.9,ranged:grenadeProfile(10,0),
    recipe:{research:'machining',parts:{cloth:25,chemfuel:80},skill:0,workTicks:600}},
  'incendiary-launcher':{label:'Lance-flammes incendiaire',massGrams:3400,baseValue:75*1.9+4*32+20000*.0036,color:0x9b704c,
    damage:'flame',radius:1.1,fuse:0,arc:.2,scatter:1.9,
    ranged:{damage:10,armorPenetration:0,accuracy:[1,1,1,1],range:23.9,warmupCoreTicks:210,
      cooldownCoreTicks:210,projectileTilesPerCoreTick:40/60,stoppingPower:0},
    recipe:{research:'gunsmithing',parts:{steel:75,component:4},skill:4,workTicks:2000}},
  'smoke-launcher':{label:'Lance-fumigènes',massGrams:3400,baseValue:75*1.9+4*32+30000*.0036,color:0x8b879c,
    damage:'smoke',radius:2.4,fuse:0,arc:.2,scatter:1.9,
    ranged:{damage:0,armorPenetration:0,accuracy:[1,1,1,1],range:23.9,warmupCoreTicks:210,
      cooldownCoreTicks:270,projectileTilesPerCoreTick:40/60,stoppingPower:0},
    recipe:{research:'gunsmithing',parts:{steel:75,component:4},skill:4,workTicks:3000}},
  'triple-rocket-launcher':{label:'Lance-roquettes triple',massGrams:7000,baseValue:1000,color:0x647764,
    damage:'bomb',radius:3.9,fuse:0,arc:0,scatter:2.9,singleUse:true,
    ranged:{...rocketProfile,burst:{shots:3,ticksBetween:20}}},
  'doomsday-rocket-launcher':{label:'Lance-roquette apocalyptique',massGrams:8000,baseValue:1000,color:0x816a67,
    damage:'bomb',radius:7.8,fuse:0,arc:0,scatter:1.9,singleUse:true,ranged:rocketProfile},
} as const satisfies Readonly<Record<string,Ordnance402Facts>>;

export type Ordnance402=keyof typeof ORDNANCE_402;
export type MadeOrdnance402={ [Item in Ordnance402]: 'recipe' extends keyof typeof ORDNANCE_402[Item]?Item:never }[Ordnance402];
export type OrdnanceRecipe402=`make-${MadeOrdnance402}`;
export const ORDNANCE_ITEMS_402=Object.keys(ORDNANCE_402) as Ordnance402[];
export const isOrdnance402=(v:unknown):v is Ordnance402=>typeof v==='string'&&Object.hasOwn(ORDNANCE_402,v);
/** Core: both launchers derive from BaseHumanMakeableGun (CompQuality);
 * grenades (BaseMakeableGrenade) and rocket launchers (BaseGun) have none.
 * The smoke launcher had no quality here before schema 571. */
export const ordnanceHasQuality402=(v:Ordnance402,version:number):boolean=>v==='incendiary-launcher'||v==='smoke-launcher'&&version>=571;
export const ordnance402=(v:unknown):Ordnance402Facts|undefined=>isOrdnance402(v)?ORDNANCE_402[v]:undefined;
export const isOrdnanceRecipe402=(v:unknown):v is OrdnanceRecipe402=>typeof v==='string'&&v.startsWith('make-')&&!!ordnance402(v.slice(5))?.recipe;
export const ordnanceProduct402=(recipe:OrdnanceRecipe402):MadeOrdnance402=>recipe.slice(5) as MadeOrdnance402;
