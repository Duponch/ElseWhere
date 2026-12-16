/** Schema 631: the melee weapons of Core's `Orbital_CombatSupplier` (the
 * `StockGenerator_Category` of WeaponsMelee: `thingDefCountRange` 5~6 distinct
 * defs, `countRange` 2~3 items of each). Facts only, no code copied.
 *
 * `StockGenerator_Category.GenerateThings` picks, without replacement and
 * uniformly, a def whose tradeability lets a trader sell it; every def of the
 * Core melee family qualifies (BreachAxe, Mace, Gladius, LongSword, Club,
 * Knife, Ikwa, Spear). `StockGeneratorUtility.TryMakeForStock` then makes
 * `count` separate items for a def made from stuff, each with its own stuff,
 * chosen by `stuffProps.commonality` among the stuffs the def accepts, leaving
 * out the ones `PawnWeaponGenerator.IsDerpWeapon` calls derp: a weapon whose
 * primary damage (its most powerful tool) is sharp is not made of a stuff
 * whose sharp-damage multiplier is under 0.7 (wood 0.4, stone and jade 0.6).
 * Clubs, maces and breach axes strike with blunt force and keep every stuff.
 * Each item gets its trader quality right after it is made, except the club,
 * which has no `CompQuality` in Core (Elsewhere keeps it at normal).
 *
 * The draws come last in the ship's own stream, after the armour, so a ship
 * made before this schema keeps every earlier value. */
export const SCHEMA_ORBITAL_MELEE_631=631;
/** Core `thingDefCountRange` 5~6 and `countRange` 2~3, both inclusive. */
export const ORBITAL_MELEE_DEF_RANGE_631=[5,6] as const;
export const ORBITAL_MELEE_COUNT_RANGE_631=[2,3] as const;
const f=Math.fround;
type Category631='metallic'|'woody'|'stony';
type Stuff631={readonly id:string;readonly category:Category631;readonly commonality:number;readonly sharp:number};
/** Core def order of the stuffs a melee weapon can be made of. */
const STUFFS_631:readonly Stuff631[]=Object.freeze([
  {id:'silver',category:'metallic',commonality:.05,sharp:.85},{id:'gold',category:'metallic',commonality:.02,sharp:.75},
  {id:'steel',category:'metallic',commonality:1,sharp:1},{id:'plasteel',category:'metallic',commonality:.05,sharp:1.1},
  {id:'wood',category:'woody',commonality:1,sharp:.4},{id:'uranium',category:'metallic',commonality:.05,sharp:1.1},
  {id:'jade',category:'stony',commonality:.05,sharp:.6},{id:'sandstone-blocks',category:'stony',commonality:.2,sharp:.6},
  {id:'granite-blocks',category:'stony',commonality:.2,sharp:.6},{id:'limestone-blocks',category:'stony',commonality:.2,sharp:.6},
  {id:'slate-blocks',category:'stony',commonality:.2,sharp:.6},{id:'marble-blocks',category:'stony',commonality:.2,sharp:.6},
]);
export interface OrbitalMeleeDef631 {readonly name:string;readonly suffix:string;readonly categories:readonly Category631[];readonly sharpPrimary:boolean;readonly quality:boolean}
const def=(name:string,suffix:string,categories:readonly Category631[],sharpPrimary:boolean,quality=true):OrbitalMeleeDef631=>Object.freeze({name,suffix,categories,sharpPrimary,quality});
/** Core database order (Breach, MeleeMedieval, MeleeNeolithic files). */
export const ORBITAL_MELEE_DEFS_631:readonly OrbitalMeleeDef631[]=Object.freeze([
  def('BreachAxe','breach-axe',['metallic'],false),
  def('Mace','mace',['metallic','woody'],false),
  def('Gladius','gladius',['metallic','woody'],true),
  def('LongSword','longsword',['metallic','woody'],true),
  def('Club','club',['metallic','woody','stony'],false,false),
  def('Knife','knife',['metallic'],true),
  def('Ikwa','ikwa',['metallic','woody'],true),
  def('Spear','spear',['metallic','woody'],true),
]);
const stuffsOf=(d:OrbitalMeleeDef631)=>STUFFS_631.filter(s=>d.categories.includes(s.category));
/** The stuffs a def is made of in a trader's stock, with their weight. */
export function meleeStuffs631(d:OrbitalMeleeDef631):readonly {item:string;weight:number}[] {
  return stuffsOf(d).filter(s=>!(d.sharpPrimary&&s.sharp<.7)).map(s=>({item:`${s.id}-${d.suffix}`,weight:f(s.commonality)}));
}
/** Every melee item a combat supplier can buy or hold: it buys any item of a def
 * it handles, the stuffs it never stocks included (a wooden gladius). */
export const ORBITAL_MELEE_ITEMS_631:ReadonlySet<string>=new Set(ORBITAL_MELEE_DEFS_631.flatMap(d=>stuffsOf(d).map(s=>`${s.id}-${d.suffix}`)));
export const isOrbitalMelee631=(item:string):boolean=>ORBITAL_MELEE_ITEMS_631.has(item);
/** `integer(min,max)` is inclusive on both ends, `random()` is in [0,1). `make`
 * is called once per item, as soon as its stuff is drawn, so the caller can draw
 * its quality next in the same stream (`quality` false: no draw, no CompQuality). */
export function drawOrbitalMelee631(integer:(min:number,max:number)=>number,random:()=>number,make:(item:string,quality:boolean)=>void):void {
  const remaining=[...ORBITAL_MELEE_DEFS_631];
  for(let n=integer(...ORBITAL_MELEE_DEF_RANGE_631);n>0&&remaining.length;n--){
    const d=remaining.splice(Math.min(remaining.length-1,Math.floor(random()*remaining.length)),1)[0]!;
    const stuffs=meleeStuffs631(d),total=stuffs.reduce((sum,s)=>f(sum+s.weight),0);
    for(let count=integer(...ORBITAL_MELEE_COUNT_RANGE_631);count>0;count--){
      let ticket=f(random()*total),chosen=stuffs.at(-1)!;
      for(const s of stuffs){ticket=f(ticket-s.weight);if(ticket<0){chosen=s;break;}}
      make(chosen.item,d.quality);
    }
  }
}
