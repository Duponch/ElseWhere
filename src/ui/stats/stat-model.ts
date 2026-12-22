/** Common model of the information card (Core StatDef, StatCategoryDef,
 * StatDrawEntry and StatsReportUtility), schema 652.
 *
 * Everything here is derived on demand from the world shown: no statistic is
 * saved, cached per image or computed per tick. The value of an entry always
 * comes from the function the simulation applies; the lines of explanation
 * follow the order of Core's StatWorker, and a remainder is written in full
 * when they do not account for the whole value. */

/** Core StatCategoryDef.displayOrder. The four « Basics » categories carry the
 * same label in Core, so they form a single group on the card. */
export const STAT_CATEGORIES={
  BasicsImportant:{label:'Général',order:1},BasicsPawnImportant:{label:'Général',order:2},BasicsNonPawnImportant:{label:'Général',order:2},
  Basics:{label:'Général',order:10},BasicsPawn:{label:'Général',order:11},BasicsNonPawn:{label:'Général',order:12},
  Terrain:{label:'Terrain',order:13},Mechanoid:{label:'Mécanoïde',order:13},
  PawnResistances:{label:'Résistances et sensibilités',order:15},PawnHealth:{label:'Santé',order:17},PawnFood:{label:'Alimentation',order:18},
  Animals:{label:'Animal',order:25},AnimalProductivity:{label:'Productivité animale',order:26},
  Apparel:{label:'Vêtement',order:30},Implant:{label:'Implant',order:30},Drug:{label:'Drogue',order:30},
  Weapon_Ranged:{label:'Arme à distance',order:44},Weapon_Melee:{label:'Arme de mêlée',order:48},Building:{label:'Bâtiment',order:50},
  EquippedStatOffsets:{label:'Effets une fois équipé',order:70},
  StuffStatFactors:{label:'Multiplicateurs de la matière',order:74},StuffStatOffsets:{label:'Décalages de la matière',order:77},
  Plant:{label:'Plante',order:60},
  PawnCombat:{label:'Combat',order:110},PawnSocial:{label:'Social',order:120},PawnMisc:{label:'Divers',order:130},PawnWork:{label:'Travail',order:140},
} as const satisfies Record<string,{label:string;order:number}>;
export type StatCategory=keyof typeof STAT_CATEGORIES;

/** Core ToStringStyle, with formatString folded into the ones that need it. */
export type StatFormat='percent'|'percent1'|'percent2'|'integer'|'float1'|'float2'|'speed'|'mass'|'seconds'|'money'|'temperature'|'temperatureOffset'|'perDay'|'work'|'days'|'cells'|'watts'|'percentPerSecond';
const number=(value:number,min:number,max:number):string=>value.toLocaleString('fr-FR',{minimumFractionDigits:min,maximumFractionDigits:max});
export function formatStat(value:number,format:StatFormat):string {
  // -0 would be written « -0 ».
  const v=Object.is(value,-0)?0:value;
  switch(format){
    case 'percent':return `${number(Math.round(v*100),0,0)} %`;
    case 'percent1':return `${number(v*100,1,1)} %`;
    case 'percent2':return `${number(v*100,2,2)} %`;
    case 'integer':return number(Math.round(v),0,0);
    case 'float1':return number(v,1,1);
    case 'float2':return number(v,0,2);
    case 'speed':return `${number(v,2,2)} c/s`;
    case 'mass':return `${number(v,0,Math.abs(v)<.1?3:2)} kg`;
    case 'seconds':return `${number(v,0,2)} s`;
    case 'money':return `${number(v,0,v<10?2:0)} argent`;
    case 'temperature':return `${number(v,0,1)} °C`;
    case 'temperatureOffset':return `${v>0?'+':''}${number(v,0,1)} °C`;
    case 'perDay':return `${number(v,0,2)} / jour`;
    // StatDef work amounts are Core ticks; the card shows them divided by 60.
    case 'work':return number(Math.ceil(v/60),0,0);
    case 'days':return `${number(v,0,1)} jour${v>=2?'s':''}`;
    case 'percentPerSecond':return `${number(Math.round(v*100),0,0)} %/s`;
    case 'watts':return `${number(v,0,0)} W`;
    case 'cells':return `${number(v,0,1)} case${v>=2?'s':''}`;
  }
}
export const factorText=(value:number):string=>`×${formatStat(value,'percent')}`;
export const signedText=(value:number,format:StatFormat):string=>`${value>=0?'+':''}${formatStat(value,format)}`;

/** One line of the card. `raw` is the simulation value behind the text (null
 * for a description, or a statistic the person can never use). */
export interface StatEntry {
  id:string;category:StatCategory;priority:number;label:string;value:string;raw:number|null;explanation:string;
}
/** The explanation text in Core's order: description, base, groups of
 * factors, final value. */
export class StatExplanation {
  private readonly blocks:string[]=[];
  constructor(description:string){this.blocks.push(description);}
  line(text:string):this {this.blocks.push(text);return this;}
  group(title:string,lines:readonly string[]):this {
    if(lines.length)this.blocks.push([title,...lines.map(line=>`    ${line}`)].join('\n'));return this;
  }
  /** What the listed factors do not explain, so no difference stays silent. */
  remainder(value:number,explained:number):this {
    if(explained&&Math.abs(value/explained-1)>.0005)this.blocks.push(`Autres effets : ${factorText(value/explained)}`);return this;
  }
  final(text:string):this {this.blocks.push(`Valeur finale : ${text}`);return this;}
  toString():string {return this.blocks.join('\n\n');}
}

/** A statistic whose value needs no more than a description. */
export const simpleStat=(id:string,category:StatCategory,priority:number,label:string,raw:number,format:StatFormat,description:string,base?:number|string):StatEntry=>{
  const value=formatStat(raw,format),text=new StatExplanation(description);
  if(base!==undefined)text.line(`Valeur de base : ${typeof base==='number'?formatStat(base,format):base}`).final(value);
  return {id,category,priority,label,raw,value,explanation:String(text)};
};
export const textStat=(id:string,category:StatCategory,priority:number,label:string,value:string,description:string):StatEntry=>({id,category,priority,label,value,raw:null,explanation:description});

/** StatsReportUtility.DrawStatsWorker: category order, then priority within
 * the category from the highest, then the label. */
export function sortStats(entries:readonly StatEntry[]):StatEntry[] {
  return [...entries].sort((a,b)=>STAT_CATEGORIES[a.category].order-STAT_CATEGORIES[b.category].order
    ||a.category.localeCompare(b.category)||b.priority-a.priority||a.label.localeCompare(b.label,'fr'));
}
