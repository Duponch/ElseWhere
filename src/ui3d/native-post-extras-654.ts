import type {PostExtraGood654} from '../sim/post-extras-trade-654';
import {animalSpecies} from '../sim/animal-species';
import {structureMaxHp} from '../sim/thing-damage-rules';
import type {Structure,World} from '../sim/types';
import {travelPackLabel256} from '../ui/group-travel-readers-256';
import type {NativeInfoSource} from './native-info-card';
import type {WorldTradeGood} from './native-world-trade-draft';
import {buildingCard,hasBuildingCard} from './native-stat-card';

const kilograms=(grams:number)=>`${(grams/1000).toLocaleString('fr-FR',{maximumFractionDigits:3})} kg`;
/** What `MinifiedThing.GetInspectString` and the trade row say of a packed
 * building besides its name, material and quality. */
export function packedBuildingDetail654(building:Structure,grams?:number,version?:number):string {
  const art=building.art as {title?:string;inscription391?:{title?:string;author?:string}}|undefined,title=art?.inscription391?.title,author=art?.inscription391?.author,maximum=structureMaxHp(building,version);
  return [grams===undefined?undefined:kilograms(grams),building.damage&&maximum?`${Math.max(0,maximum-building.damage)}/${maximum} PV`:undefined,title?`« ${title} »`:undefined,author?`Auteur ${author}`:undefined].filter(Boolean).join(' · ');
}
/** Schema 654: one trade line for a packed building, a person or an animal of
 * a settlement or of the caravan. Read only; the kernel quote owns the price. */
export function postExtraTradeGood654(extra:PostExtraGood654,world:World,open:(card:NativeInfoSource)=>void):WorldTradeGood {
  const b=extra.pack?.building,{line}=extra;
  const label=b?travelPackLabel256({building:b,owner:{type:'inventory',pawnId:0}}):extra.kind==='animal'&&extra.species?`${animalSpecies(extra.species as Parameters<typeof animalSpecies>[0]).label}${extra.sex?` · ${extra.sex==='female'?'femelle':'mâle'}`:''}`:extra.label;
  const detail=b?packedBuildingDetail654(b,line.grams,world.schemaVersion)
    :line.side==='sell'?'Quitte la caravane ; son inventaire passe aux autres.'
    :extra.kind==='slave'?'Rejoint la caravane et la colonie, libre, avec ses affaires.':`Rejoint la caravane${line.capacityGrams?` · porte ${kilograms(line.capacityGrams)}`:''}`;
  return {id:line.id,label,side:line.side,available:1,unitPrice:line.unitPrice,...line.refusal?{refusal:line.refusal}:{},...b?{icon:b.kind}:{},detail:detail||undefined,
    ...b&&hasBuildingCard(b.kind)?{info:()=>open(buildingCard({...b},world))}:{}};
}
