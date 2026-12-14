/** Market value of a corpse, as in Core.
 *
 * ThingDefGenerator_Corpses.CalculateMarketValue gives each corpse ThingDef a
 * base MarketValue from its race: 0.6 x (RoundToInt(abstract MeatAmount) x
 * meat MarketValue + RoundToInt(abstract LeatherAmount) x leather MarketValue
 * + every butcher product's BaseMarketValue x count). The abstract amounts read
 * no Thing: the stat base (140 meat, the race's leather) times the race's
 * baseBodySize, through the yield post-process curve; the butchering parts that
 * need a corpse (missing parts, careless kill, malnutrition) do not apply.
 *
 * The corpse Thing then goes through the MarketValue stat parts: StatPart_Health
 * (hit points over the corpse's 100) and StatPart_IsCorpseFresh (nothing once
 * the corpse is no longer fresh), then the stat rounds to five above 200.
 * A mechanoid corpse does not rot, so it is always fresh. */
import {CORPSE_ROT_TICKS} from './corpses.ts';
import {rotAge} from './food-preservation.ts';
import {humanCorpseAge} from './human-corpses.ts';
import {animalSpecies} from './animal-species.ts';
import {tradeCatalogueEntry} from './trade-catalogue.ts';
import {APPAREL_TRADE_MATERIAL_VALUES_279} from './apparel-trade-279.ts';
import {roundTradeSilver,tradeHealthFactor} from './trade-prices.ts';
import {simpleCurveEvaluate,type CurvePoints} from './verse-rand.ts';
import {retainedCorpseDamage256} from './retained-corpse-damage-256.ts';
import {toxicCorpseRot256} from './toxic-victim-256.ts';
import {SCHEMA_VERSION} from './types.ts';
import type {AnimalSpeciesId} from './animal-species.ts';
import type {MechanoidKind} from './mechanoid-definition.ts';
import type {ItemId} from './items.ts';
import type {MaterialPile,Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

const f=Math.fround;

/** The factor of ThingDefGenerator_Corpses.CalculateMarketValue. */
export const CORPSE_VALUE_FACTOR=.6;
/** ThingDefGenerator_Corpses: MaxHitPoints is the race's BaseMaxHitPoints, 100. */
export const CORPSE_MAX_HIT_POINTS=100;
/** StatDef MeatAmount: defaultBaseValue. */
export const CORPSE_MEAT_STAT_BASE=140;
/** The post-process curve of MeatAmount and LeatherAmount. */
export const BUTCHER_YIELD_CURVE:CurvePoints=[[0,0],[5,14],[40,40],[100000,100000]];
/** RaceProperties.meatMarketValue: 2 by default, 0.5 for BaseInsect, 0.8 for Human. */
export const DEFAULT_MEAT_MARKET_VALUE=2;
export const MEAT_MARKET_VALUES:Readonly<Partial<Record<ItemId,number>>>=Object.freeze({'megaspider-meat':.5,'human-meat':.8});
/** Human: LeatherAmount 75, baseBodySize 1, Leather_Human. */
export const HUMAN_CORPSE_RACE=Object.freeze({bodySize:1,leatherAmount:75,meatItem:'human-meat' as const,leatherItem:'humanleather' as const});
/** The butcherProducts of Core's mechanoid races: the walkers (lancer, scyther,
 * pikeman), the centipedes and the termite. */
export const MECH_BUTCHER_PRODUCTS:Readonly<Record<MechanoidKind,readonly {readonly item:ItemId;readonly count:number}[]>>=Object.freeze({
 lancer:[{item:'steel',count:15}],scyther:[{item:'steel',count:15}],pikeman:[{item:'steel',count:15}],
 'centipede-burner':[{item:'steel',count:30},{item:'plasteel',count:10}],
 // Schema 612: MechCentipede and Mech_Termite, Steel 30 and Plasteel 10.
 'centipede-blaster':[{item:'steel',count:30},{item:'plasteel',count:10}],'centipede-gunner':[{item:'steel',count:30},{item:'plasteel',count:10}],
 termite:[{item:'steel',count:30},{item:'plasteel',count:10}],
});

const itemValue=(item:ItemId):number=>tradeCatalogueEntry(item,SCHEMA_VERSION)?.baseMarketValue
 ??(APPAREL_TRADE_MATERIAL_VALUES_279 as Readonly<Partial<Record<ItemId,number>>>)[item]??0;
const meatValue=(item:ItemId):number=>MEAT_MARKET_VALUES[item]??DEFAULT_MEAT_MARKET_VALUE;
/** Mathf.RoundToInt(GetStatValueAbstract(MeatAmount or LeatherAmount)). */
const abstractAmount=(statBase:number,bodySize:number):number=>roundTradeSilver(simpleCurveEvaluate(BUTCHER_YIELD_CURVE,f(f(statBase)*f(bodySize))));

function butcheredRaceValue(meatAmount:number,meatItem:ItemId,leatherAmount:number,leatherItem:ItemId|null,products:readonly {item:ItemId;count:number}[]=[]):number {
 let num=0;
 // Every flesh race of Core has a meatDef; a mechanoid has none (mechCorpseBaseMarketValue).
 num=f(num+f(meatAmount*f(meatValue(meatItem))));
 if(leatherItem)num=f(num+f(leatherAmount*f(itemValue(leatherItem))));
 for(const product of products)num=f(num+f(f(itemValue(product.item))*product.count));
 return f(num*f(CORPSE_VALUE_FACTOR));
}

/** The corpse ThingDef's base MarketValue for an animal species. */
export function animalCorpseBaseMarketValue(species:AnimalSpeciesId):number {
 const s=animalSpecies(species);
 return butcheredRaceValue(abstractAmount(CORPSE_MEAT_STAT_BASE,s.bodySize),s.meatItem as ItemId,
  s.leatherItem?abstractAmount(s.rawLeather/s.bodySize,s.bodySize):0,s.leatherItem as ItemId|null);
}
/** Corpse_Human's base MarketValue. */
export function humanCorpseBaseMarketValue():number {
 const h=HUMAN_CORPSE_RACE;
 return butcheredRaceValue(abstractAmount(CORPSE_MEAT_STAT_BASE,h.bodySize),h.meatItem,abstractAmount(h.leatherAmount,h.bodySize),h.leatherItem);
}
/** A mechanoid has neither meat nor leather: only its butcher products. */
export function mechCorpseBaseMarketValue(kind:MechanoidKind):number {
 let num=0;for(const product of MECH_BUTCHER_PRODUCTS[kind])num=f(num+f(f(itemValue(product.item))*product.count));
 return f(num*f(CORPSE_VALUE_FACTOR));
}

/** The MarketValue parts and finalization of a corpse Thing. */
export function finalizeCorpseMarketValue(base:number,damage:number,fresh:boolean):number {
 let v=f(base*(fresh?1:0));
 v=f(v*f(tradeHealthFactor((CORPSE_MAX_HIT_POINTS-damage)/CORPSE_MAX_HIT_POINTS)));
 if(Math.abs(v)>200)v=f(roundTradeSilver(f(v/5))*5);
 return Math.max(0,v);
}

const freshAge=(age:number):boolean=>age<CORPSE_ROT_TICKS;

/** A corpse pile's MarketValue at this tick, or undefined for any other pile. */
export function corpsePileMarketValue(pile:MaterialPile,tick:number):number|undefined {
 const damage=pile.damage??0;
 if(!Number.isFinite(damage)||damage<0)return undefined;
 if(pile.mechCorpse)return finalizeCorpseMarketValue(mechCorpseBaseMarketValue(pile.mechCorpse.mechKind),damage,true);
 if(pile.humanCorpse&&pile.item==='human-corpse')return finalizeCorpseMarketValue(humanCorpseBaseMarketValue(),damage,freshAge(rotAge(pile,tick)));
 if(pile.kind==='corpse'&&pile.corpse)return finalizeCorpseMarketValue(animalCorpseBaseMarketValue(pile.corpse.species),damage,freshAge(rotAge(pile,tick)));
 return undefined;
}
/** A dead person still lying where it fell, before its corpse pile exists. */
export function retainedHumanBodyMarketValue(world:World,p:Pawn):number {
 return finalizeCorpseMarketValue(humanCorpseBaseMarketValue(),p.body?.damage??0,freshAge(humanCorpseAge(world,p)));
}
/** A dead animal still lying where it fell, before its corpse pile exists. */
export function retainedAnimalBodyMarketValue(tick:number,a:WildAnimal):number {
 const rot=a.corpseRot??toxicCorpseRot256(a.health,{progress:0,atTick:tick});
 const age=rot.progress+(tick-rot.atTick)*(rot.rate??1);
 return finalizeCorpseMarketValue(animalCorpseBaseMarketValue(a.species),retainedCorpseDamage256(a),freshAge(age));
}
