import {isNewMetalFlakHelmet503,METAL_FLAK_HELMET_DEFINITIONS_503} from './metal-flak-helmet-503.ts';
/** Core Thing.Smeltable / SmeltProducts and RecipeDef.WorkAmountTotal.
 * Only recyclable, non-intricate costs remain. Order is the adjusted Core
 * cost list: explicit costs first, then stuff (merged with an existing cost).
 * Undefined means destruction; an empty list is smeltable without salvage. */
export type ReclaimedMetal433='steel'|'plasteel'|'uranium'|'silver'|'gold';
export type SmeltCost433={item:ReclaimedMetal433;quantity:number};
const fixed:Readonly<Record<string,readonly SmeltCost433[]>>={
 revolver:[{item:'steel',quantity:30}],autopistol:[{item:'steel',quantity:30}],
 'machine-pistol':[{item:'steel',quantity:45}],
 'bolt-action-rifle':[{item:'steel',quantity:60}],'pump-shotgun':[{item:'steel',quantity:60}],
 'emp-launcher':[{item:'steel',quantity:75}],'incendiary-launcher':[{item:'steel',quantity:75}],
 'smoke-launcher':[{item:'steel',quantity:75}],'chain-shotgun':[{item:'steel',quantity:70}],
 'heavy-smg':[{item:'steel',quantity:75}],lmg:[{item:'steel',quantity:75}],
 'assault-rifle':[{item:'steel',quantity:60}],'sniper-rifle':[{item:'steel',quantity:60}],
 minigun:[{item:'steel',quantity:160}],'charge-rifle':[{item:'plasteel',quantity:50}],
 'charge-lance':[{item:'plasteel',quantity:60}],
 'frag-grenades':[{item:'steel',quantity:20}],'emp-grenades':[{item:'steel',quantity:20}],
 'flak-vest':[{item:'steel',quantity:60}],'flak-pants':[{item:'steel',quantity:60}],
 'flak-jacket':[{item:'steel',quantity:70}],
 'flak-helmet':[{item:'plasteel',quantity:10},{item:'steel',quantity:40}],
 'plasteel-flak-helmet':[{item:'plasteel',quantity:50}],
 'marine-armor':[{item:'plasteel',quantity:100},{item:'uranium',quantity:20}],
 'marine-helmet':[{item:'plasteel',quantity:40}],
 'recon-armor':[{item:'plasteel',quantity:80},{item:'uranium',quantity:10}],
 'recon-helmet':[{item:'plasteel',quantity:30}],
 'shield-belt':[{item:'steel',quantity:50},{item:'plasteel',quantity:20}],
 'smokepop-belt':[{item:'steel',quantity:20}],'firefoam-pack':[{item:'steel',quantity:20}],
};
const stuffUnits:Readonly<Record<string,number>>={
 knife:30,mace:50,'breach-axe':50,gladius:50,ikwa:50,club:40,longsword:100,spear:75,
 'plate-armor':170,'simple-helmet':40,
};
export function smeltCosts433(item:string):readonly SmeltCost433[]|undefined {
 if(Object.hasOwn(fixed,item))return fixed[item];
 if(isNewMetalFlakHelmet503(item)){
  const definition=METAL_FLAK_HELMET_DEFINITIONS_503[item];
  return [{item:'plasteel',quantity:10},{item:definition.stuff,quantity:definition.units}];
 }
 const match=/^(steel|plasteel|uranium|silver|gold)-(.+)$/.exec(item);
 if(!match)return;
 const units=stuffUnits[match[2]!];if(units===undefined)return;
 const metal=match[1] as ReclaimedMetal433;
 return [{item:metal,quantity:units*(metal==='silver'||metal==='gold'?10:1)}];
}
/** Local work scale is 1,000 per Core work unit. */
export const smeltOrDestroyTotal433=(item:string):number=>(smeltCosts433(item)===undefined?400:1600)*1000;
export const smeltOrDestroyDefault433=(item:string):boolean=>!['doomsday-rocket-launcher','triple-rocket-launcher','tornado-generator','orbital-power-beam-targeter','orbital-bombardment-targeter'].includes(item);
export const smeltOrDestroyDescription433='Fond ou détruit une arme ou un vêtement par opération. Les objets métalliques rendent 25 % des métaux non complexes ; les autres sont détruits. Les filtres d’état et de qualité s’appliquent aux deux.';
