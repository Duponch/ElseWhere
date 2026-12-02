import {HAIR_COLORS,SKIN_COLORS} from './pawn-appearance.ts';
import {tryRandomElementByWeight} from './verse-rand.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';

type HairGene447=typeof HAIR_COLORS[number];
type Rgb447=readonly [number,number,number];
const f=Math.fround;
/** These XML colours use normalized floats, rather than integer bytes. Their
 * pre-variation values cannot be reconstructed from the old RGB24 swatches. */
const floatBases:Readonly<Record<string,Rgb447>>=Object.freeze({
 Hair_Gray:[f(.65),f(.65),f(.65)] as const,
 Hair_MidBlack:[f(.31),f(.28),f(.26)] as const,
 Hair_DarkReddish:[f(.25),f(.2),f(.15)] as const,
});
function geneRgb(gene:HairGene447):Rgb447 {
 return floatBases[gene.id]??[f(((gene.color>>>16)&255)/255),f(((gene.color>>>8)&255)/255),f((gene.color&255)/255)];
}
/** GenColor.ClampToValueRange uses a real RGB→HSV→RGB round trip, even when
 * the original value already lies in range. Re-expressed using a dominant
 * channel and the six cyclic hue sectors; stores round like Unity's Mono.
 * Primary math reference: UnityCsReference Runtime/Export/Math/Color.cs. */
function clampHairValue(rgb:Rgb447):Rgb447 {
 const dominant=rgb[2]>rgb[1]&&rgb[2]>rgb[0]?2:rgb[1]>rgb[0]?1:0;
 const maximum=rgb[dominant],one=rgb[(dominant+1)%3]!,two=rgb[(dominant+2)%3]!;
 const delta=f(maximum-Math.min(one,two)),saturation=maximum===0?0:f(delta/maximum);
 const hueBeforeDivision=maximum===0?0:f(delta===0?dominant*2+one-two:dominant*2+(one-two)/delta);
 let hue=f(hueBeforeDivision/6);
 if(hue<0)hue=f(hue+1);
 const value=Math.max(f(.1),Math.min(f(.98),maximum));
 if(saturation===0)return [value,value,value];
 const hueSector=f(hue*6),whole=Math.floor(hueSector),fraction=f(hueSector-whole);
 const low=f(value*(1-saturation)),falling=f(value*(1-saturation*fraction)),rising=f(value*(1-saturation*(1-fraction)));
 const sectors:readonly Rgb447[]=[[value,rising,low],[falling,value,low],[low,value,rising],[low,falling,value],[rising,low,value],[value,low,falling]];
 return sectors[(whole+6)%6]!;
}
/** Explicit local projection of a Core float colour: channels are clamped to
 * [0,1], multiplied by255 and rounded to the nearest byte, exact halves up.
 * This loses at most .5/255 per channel; no float-colour parity is claimed. */
function rgb24(rgb:Rgb447):number {
 const channel=(value:number)=>Math.round(Math.max(0,Math.min(1,value))*255);
 return channel(rgb[0])*65536+channel(rgb[1])*256+channel(rgb[2]);
}

/** GenerateGenes' hair-colour substep, without any DLC installed, for the
 * actual four starter requests (no forced hair colour, no prior colour gene).
 * Reuses all18 Core colour definitions in their XML order, not UI display
 * order. A dark skin suppresses just the two blonde genes. The selected gene
 * is added via the real one-element endogene selector (one Int), then its
 * brightness is varied, HSV value clamped, and age-dependent greying applied.
 * Installed-but-disabled Biotech's extra conflict selector is outside this
 * contract, just as in the preceding melanin substep.
 */
export function drawStartingHairColor447(random:Pick<WorldGenerationRandom,'value'|'integer'>,skinColor:number,ageYears:number):number {
 const skin=SKIN_COLORS.findIndex(entry=>entry.color===skinColor);
 if(skin<0||!Number.isSafeInteger(ageYears)||ageYears<14)throw Error('Initial hair colour requires an actual Core starter age and melanin');
 // Rand.Range(float) returns one float. Keep the product/sum in Mono's
 // intermediate precision instead of rounding the offset separately.
 const range=(min:number,max:number)=>f(random.value()*(f(max)-f(min))+f(min));
 const chosen=tryRandomElementByWeight({get value(){return random.value();},rangeFloat:range},HAIR_COLORS,gene=>skin>=3&&'darkSkinFactor'in gene?0:gene.weight);
 if(!chosen.found)throw Error('Core starter hair colour pool is empty');
 const gene=chosen.value;
 random.integer(0,1); // Notify_GenesChanged.SelectGene, even with one endogene.
 const base=geneRgb(gene),factor=gene.id==='Hair_SnowWhite'||gene.id==='Hair_InkBlack'?1:f(1+range(-.12,.12));
 const varied=base.map(channel=>f(channel*factor)) as unknown as Rgb447;
 let result=clampHairValue(varied);
 if(ageYears>40){
  const ageFraction=f(Math.max(0,Math.min(1,(ageYears-40)/35)));
  const chance=f(ageFraction*ageFraction*ageFraction*(ageFraction*(ageFraction*6-15)+10));
  if(random.value()<chance){const grey=range(.65,.85);result=[grey,grey,grey];}
 }
 return rgb24(result);
}
