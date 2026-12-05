import type {ApparelItem,ApparelMaterial} from './apparel-definitions.ts';
import {drawManufacturedApparelColor383,validActiveApparelColor383,type ActiveApparelColor383} from './apparel-active-color-383.ts';
import {STARTING_WEAPON_STUFF_507,type StartingWeaponStuff507} from './starting-loose-content-507.ts';

export const STARTING_LOOSE_APPAREL_SCHEMA_512=512;
/** Fabric and Leathery StuffDefs in the installed Core database order.
 * RandomStuffFor uses the uniform enumeration, including human leather. */
export const STARTING_APPAREL_FABRICS_512=['cloth','synthread','devilstrand','hyperweave','sheep-wool','alpaca-wool','megasloth-wool','muffalo-wool','bison-wool'] as const;
export const STARTING_APPAREL_TEXTILES_512=[...STARTING_APPAREL_FABRICS_512,
 'plainleather','dog-leather','wolf-leather','panthera-fur','camelhide','bluefur','bear-leather','guinea-pig-fur','humanleather',
 'pig-leather','light-leather','bird-leather','chinchilla-fur','foxfur','lizard-leather','elephant-leather','heavy-fur','rhinoceros-leather','thrumbofur','patchleather',
] as const satisfies readonly ApparelMaterial[];
export type StartingApparelStuff512=typeof STARTING_APPAREL_TEXTILES_512[number]|StartingWeaponStuff507;
const families={Apparel_CowboyHat:'cowboy-hat',Apparel_BowlerHat:'bowler-hat',Apparel_ClothMask:'cloth-mask',Apparel_Duster:'duster',Apparel_Jacket:'jacket',Apparel_PlateArmor:'plate-armor',Apparel_Robe:'robe'} as const;
const labels={Apparel_CowboyHat:'Chapeau de cowboy',Apparel_BowlerHat:'Chapeau melon',Apparel_ClothMask:'Masque',Apparel_Duster:'Cache-poussière',Apparel_Jacket:'Blouson',Apparel_PlateArmor:'Armure de plaques',Apparel_Robe:'Robe'} as const;
export const startingLooseApparelLabel512=(def:string):string|undefined=>Object.hasOwn(labels,def)?labels[def as keyof typeof labels]:undefined;
export const isStartingLooseApparel512=(def:string):boolean=>Object.hasOwn(families,def);
export function startingLooseApparelStuffs512(def:string):readonly StartingApparelStuff512[]|undefined {
 if(!isStartingLooseApparel512(def))return;
 if(def==='Apparel_PlateArmor')return STARTING_WEAPON_STUFF_507;
 return def==='Apparel_ClothMask'?STARTING_APPAREL_FABRICS_512:STARTING_APPAREL_TEXTILES_512;
}
export function startingLooseApparelItem512(def:string,stuff:unknown):ApparelItem|undefined {
 if(!startingLooseApparelStuffs512(def)?.includes(stuff as StartingApparelStuff512))return;
 return `${stuff}-${families[def as keyof typeof families]}` as ApparelItem;
}

/** Only Cloth allows the ThingDef's generator. The robe's StandardApparel
 * generator is the same one already used by the plain cloth shirt. */
export function drawStartingLooseApparelColor512(def:string,stuff:StartingApparelStuff512,random:()=>number):ActiveApparelColor383|undefined {
 if(stuff!=='cloth')return;
 const item=startingLooseApparelItem512(def,stuff);
 const color=def==='Apparel_Robe'?drawManufacturedApparelColor383('cloth-shirt',random):item?drawManufacturedApparelColor383(item,random):undefined;
 // CompColorable begins white. Unity's colour comparison leaves it inactive
 // when a range outcome is equal to that white within its native tolerance.
 return color&&(1-color.r)**2+(1-color.g)**2+(1-color.b)**2>=1e-10?color:undefined;
}
export const startingLooseApparelColorRequired512=(def:string,stuff:unknown):boolean=>stuff==='cloth'&&(def==='Apparel_CowboyHat'||def==='Apparel_BowlerHat');
/** The receipt saves a real colour outcome. Validation only checks its
 * possible set, and never reruns the manufacture stream. */
export function validStartingLooseApparelColor512(def:string,stuff:unknown,color:unknown):color is ActiveApparelColor383 {
 if(stuff!=='cloth'||!validActiveApparelColor383({activeColor383:color},STARTING_LOOSE_APPAREL_SCHEMA_512))return false;
 const {r,g,b,a}=color as ActiveApparelColor383;if(a!==1)return false;
 if((1-r)**2+(1-g)**2+(1-b)**2<1e-10)return false;
 const f=Math.fround,gray=(value:number)=>r===f(value)&&g===f(value)&&b===f(value),rgb=(red:number,green:number,blue:number)=>r===f(red)&&g===f(green)&&b===f(blue);
 if(def==='Apparel_CowboyHat'||def==='Apparel_BowlerHat')return rgb(.9,.54,.15)||rgb(.9,.6,.18)||rgb(.9,.42,.23);
 if(def==='Apparel_Duster'||def==='Apparel_Jacket')return gray(.33)||gray(.65)||rgb(.4,.3,.15)
  ||[r,g,b].every(value=>value>=f(.3)&&value<=f(.5))||[r,g,b].every(value=>value>=f(.5)&&value<=1);
 if(def!=='Apparel_Robe')return false;
 const minimum=f(1-f(.6));
 return gray(.4)||[r,g,b].every(value=>value>=minimum&&value<=1)||[r,g,b].every(value=>value>=f(minimum*f(.4))&&value<=f(.4));
}
