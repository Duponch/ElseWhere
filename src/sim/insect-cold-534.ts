/** OrganicStandard uses a separate, non-lethal hediff for insect flesh. */
export const INSECT_COLD_SCHEMA_534=534;
export const INSECT_COLD_MAX_534=Math.fround(3.4028234663852886e38);
export const INSECT_COLD_LABELS_534=['latent','mineur','modéré','grave','extrême'] as const;
const f=Math.fround;

export function isInsectColdSpecies534(species:unknown):boolean {
 return species==='megascarab'||species==='spelopede'||species==='megaspider';
}
export function validInsectColdSeverity534(value:unknown):value is number {
 return typeof value==='number'&&Number.isFinite(value)&&value>0&&value<=INSECT_COLD_MAX_534&&f(value)===value;
}
/** HediffDef stage comparisons use the stored Single thresholds. */
export function insectColdStage534(severity=0):number {
 return severity>=f(.62)?4:severity>=f(.35)?3:severity>=f(.2)?2:severity>=f(.04)?1:0;
}
const modifiers=[
 Object.freeze({consciousnessOffset:0,consciousnessMax:Infinity,movingOffset:0,manipulationOffset:0,hungerFactor:1}),
 Object.freeze({consciousnessOffset:f(-.05),consciousnessMax:Infinity,movingOffset:f(-.08),manipulationOffset:0,hungerFactor:1}),
 Object.freeze({consciousnessOffset:f(-.2),consciousnessMax:Infinity,movingOffset:f(-.2),manipulationOffset:f(-.2),hungerFactor:f(1+f(-.1))}),
 Object.freeze({consciousnessOffset:f(-.4),consciousnessMax:Infinity,movingOffset:f(-.4),manipulationOffset:f(-.5),hungerFactor:f(1+f(-.4))}),
 Object.freeze({consciousnessOffset:0,consciousnessMax:f(.1),movingOffset:0,manipulationOffset:0,hungerFactor:f(1+f(-.95))}),
] as const;
export function insectColdModifiers534(severity=0):typeof modifiers[number] {
 return modifiers[insectColdStage534(severity)]!;
}
/** One HediffGiver_Hypothermia opportunity. The pre-existing hediff controls
 * recovery after exposure. Severity has the native positive Single range,
 * with no lethalSeverity or frostbite branch for insect flesh. */
export function nextInsectColdSeverity534(severity:number,temperature:number,minimum:number,unspawned=false):number {
 const air=f(temperature),comfortable=f(minimum),safe=f(comfortable-f(10));
 let next=severity;
 if(air<safe){
  const increase=Math.max(f(Math.abs(f(air-safe))*f(.0000645)),f(.00075));
  next=Math.min(INSECT_COLD_MAX_534,f(next+increase));
 }
 if(severity>0&&(air>comfortable||unspawned)){
  const decrease=Math.max(f(.0015),Math.min(f(.015),f(next*f(.027))));
  next=Math.max(0,f(next-decrease));
 }
 return next;
}
