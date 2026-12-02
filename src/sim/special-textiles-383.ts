/** Core 1.6 stuff identities missing from the finite textile catalogue. Numeric
 * facts from Items_Resource_Stuff.xml and Items_Resource_Stuff_Leather.xml,
 * including inherited LeatherBase stats. No spacer-fabric manufacture exists
 * in Core: these textiles can be obtained via trade/loot, not a new recipe. */
export const SPECIAL_TEXTILE_MATERIALS_383=['synthread','hyperweave','thrumbofur','patchleather','humanleather'] as const;
export type SpecialTextileMaterial383=typeof SPECIAL_TEXTILE_MATERIALS_383[number];
export const SPACER_FABRICS_383=['synthread','hyperweave'] as const;
export type SpacerFabric383=typeof SPACER_FABRICS_383[number];
export const isSpecialTextileMaterial383=(v:unknown):v is SpecialTextileMaterial383=>typeof v==='string'&&(SPECIAL_TEXTILE_MATERIALS_383 as readonly string[]).includes(v);
export const isSpacerFabric383=(v:unknown):v is SpacerFabric383=>v==='synthread'||v==='hyperweave';

const fact=(label:string,color:number,marketValue:number,massGrams:number,maxHitPoints:number,flammability:number,deteriorationRate:number,sharp:number,blunt:number,heat:number,coldInsulation:number,heatInsulation:number,hitPointsFactor:number,beautyFactor:number,category:'fabric'|'leathery')=>
 Object.freeze({label,color,marketValue,massGrams,maxHitPoints,flammability,deteriorationRate,armor:Object.freeze({sharp,blunt,heat}),coldInsulation,heatInsulation,hitPointsFactor,beautyFactor,category});
export const SPECIAL_TEXTILE_FACTS_383=Object.freeze({
 synthread:fact('tissu synthétique',0xaedbe4,4,25,150,.7,3,.94,.26,.9,22,22,1.3,2.3,'fabric'),
 hyperweave:fact('hypertissu',0x006a7e,9,38,200,.4,1,2,.54,2.88,26,26,2.4,5.5,'fabric'),
 thrumbofur:fact('fourrure de thrumbo',0xe9e9e9,14,30,60,1,2,2.08,.36,1.5,34,22,2,8,'leathery'),
 patchleather:fact('cuir rapiécé',0x5a4b3c,1.5,30,60,1,2,.45,.19,.9,9,9,1,1,'leathery'),
 humanleather:fact('cuir humain',0xd3c28f,4.2,30,60,1,2,.64,.24,1.5,12,12,1,1,'leathery'),
});
const BASE_FAMILIES=['tribalwear','shirt','pants','duster','parka','tshirt','jacket','cowboy-hat','bowler-hat'] as const;
export type SpecialApparelItem383=`${SpecialTextileMaterial383}-${typeof BASE_FAMILIES[number]}`|`${SpacerFabric383}-tuque`;
export const SPECIAL_APPAREL_ITEMS_383:readonly SpecialApparelItem383[]=Object.freeze([
 ...SPECIAL_TEXTILE_MATERIALS_383.flatMap(material=>BASE_FAMILIES.map(f=>`${material}-${f}` as SpecialApparelItem383)),
 ...SPACER_FABRICS_383.map(material=>`${material}-tuque` as const),
]);
const SPECIAL_APPAREL_SET_383=new Set<unknown>(SPECIAL_APPAREL_ITEMS_383);
export const isSpecialApparel383=(v:unknown):v is SpecialApparelItem383=>SPECIAL_APPAREL_SET_383.has(v);
/** Raw thrumbofur has been admitted since schema 382; its use as apparel
 * stuff and the two raw spacer fabrics are prospective. */
export const isPatchleather403=(v:unknown):boolean=>typeof v==='string'&&(v==='patchleather'||v.startsWith('patchleather-'));
export const isHumanLeather422=(v:unknown):boolean=>typeof v==='string'&&(v==='humanleather'||v.startsWith('humanleather-'));
export const isFutureSpecialTextileItem383=(v:unknown):boolean=>isSpacerFabric383(v)||isSpecialApparel383(v)||v==='patchleather'||v==='humanleather';
const rawTextiles=[...SPACER_FABRICS_383,'patchleather','humanleather'] as const;
export const SPECIAL_FABRIC_ITEM_DEFINITIONS_383=Object.freeze(Object.fromEntries(rawTextiles.map(material=>{
 const f=SPECIAL_TEXTILE_FACTS_383[material];return [material,Object.freeze({label:f.label,kind:'textile' as const,stackLimit:material==='patchleather'?100:75,nutrition:0,maxIngest:0,color:f.color})];
}))) as Readonly<Record<SpacerFabric383|'patchleather'|'humanleather',Readonly<{label:string;kind:'textile';stackLimit:number;nutrition:0;maxIngest:0;color:number}>>>;

/** Cold historical transport check: a renumbered save may not acquire future
 * material permissions or Things just by migrating. Current worlds return
 * immediately; no simulation pass walks this graph. */
export function validSpecialTextileTransport383(raw:unknown,version:number):boolean {
 if(version>=422)return true;
 const textileItem=(v:unknown)=>version<383&&isFutureSpecialTextileItem383(v)||isHumanLeather422(v);
 const textileMaterial=(v:unknown)=>version<383&&isSpecialTextileMaterial383(v)||isHumanLeather422(v);
 const visit=(v:unknown):boolean=>{
  if(Array.isArray(v))return v.every(visit);
  if(!v||typeof v!=='object')return true;
  const o=v as Record<string,unknown>;
  if(textileMaterial(o.material)||textileItem(o.item)||version<383&&Object.hasOwn(o,'material')&&(o.kind==='sandbags'&&o.material!=='cloth'||o.kind==='armchair'&&o.material!=='cloth'&&o.material!=='light-leather'))return false;
  for(const [key,child] of Object.entries(o)){
   if(key==='allowedItems'&&Array.isArray(child)&&child.some(textileItem)||key==='allowedMaterials'&&Array.isArray(child)&&child.some(textileMaterial))return false;
   if(['items','filters','bought','sold','lost','lostTextiles'].includes(key)&&child&&typeof child==='object'&&!Array.isArray(child)&&Object.keys(child).some(k=>textileItem(k)||key==='lostTextiles'&&textileMaterial(k)||key==='filters'&&typeof o.recipe==='string'&&textileMaterial(k)))return false;
   if(!visit(child))return false;
  }
  return true;
 };
 return visit(raw);
}
