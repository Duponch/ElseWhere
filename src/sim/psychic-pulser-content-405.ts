/** Core ArtifactBase and its two psychic pulser ThingDefs. */
export const PSYCHIC_PULSERS_405={
  'psychic-animal-pulser':{label:'Pulsateur psychique animal',market:700,color:0x899a75},
  'psychic-soothe-pulser':{label:'Pulsateur d’apaisement psychique',market:600,color:0x96a7ae},
} as const;
export type PsychicPulser405=keyof typeof PSYCHIC_PULSERS_405;
export const isPsychicPulser405=(item:unknown):item is PsychicPulser405=>typeof item==='string'&&Object.hasOwn(PSYCHIC_PULSERS_405,item);
export const PULSER_USE_CORE_405=132;
export const PULSER_ITEMS_405=Object.keys(PSYCHIC_PULSERS_405) as PsychicPulser405[];
export const PULSER_DEFINITIONS_405=Object.fromEntries(PULSER_ITEMS_405.map(item=>[item,{
  label:PSYCHIC_PULSERS_405[item].label,kind:'artifact' as const,color:PSYCHIC_PULSERS_405[item].color,stackLimit:1,nutrition:0,maxIngest:0
}])) as Record<PsychicPulser405,{label:string;kind:'artifact';color:number;stackLimit:number;nutrition:number;maxIngest:number}>;

/** The two represented Things keep their places alongside Core's two lances. */
type PsychicLance416='psychic-shock-lance'|'psychic-insanity-lance';
export function drawPulserStock405(draw:()=>number,min:number,max:number,version:number): (PsychicPulser405|PsychicLance416)[] {
  const remaining:(PsychicPulser405|PsychicLance416|null)[]=[...PULSER_ITEMS_405,
    version>=416?'psychic-shock-lance':null,version>=416?'psychic-insanity-lance':null];
  const stock:(PsychicPulser405|PsychicLance416)[]=[];
  for(let count=min+Math.floor(draw()*(max-min+1));count>0&&remaining.length;count--){
    const [item]=remaining.splice(Math.floor(draw()*remaining.length),1);
    if(item)stock.push(item);
  }
  return stock;
}
