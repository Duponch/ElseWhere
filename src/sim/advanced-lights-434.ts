import {advancedLightsUnlocked430} from './advanced-lights-430.ts';
import {targetBuildingPlayerUse263} from './world-target-building-263.ts';
import {roundToInt} from './verse-rand.ts';
import type {CommandResult,Structure,World} from './types.ts';

/** Core LampBase/FloodLight and CompGlower. The UI changes hue/saturation,
 * retaining each individual emitter's intensity (ColorInt.SetHueSaturation). */
export interface LampColor434 {red:number;green:number;blue:number}
export const DEFAULT_LAMP_COLOR_434:Readonly<LampColor434>=Object.freeze({red:214,green:148,blue:94});
export const FLOOD_LIGHT_434=Object.freeze({steel:50,coreWork:600,hp:120,mass:10,beauty:-5,radius:24,baseWatts:100});
export const isColorLamp434=(kind:unknown):boolean=>kind==='standing-lamp'||kind==='wall-lamp'||kind==='flood-light';
export const colorLampPlayerUse434=(w:World,s:Structure):boolean=>isColorLamp434(s.kind)&&targetBuildingPlayerUse263(w,s)&&(!Object.hasOwn(s,'factionId')||s.factionId===w.worldFactions?.playerFactionId);
export const lampColor434=(s:Pick<Structure,'lightColor'>):Readonly<LampColor434>=>s.lightColor??DEFAULT_LAMP_COLOR_434;
export function validLampColor434(s:Record<string,unknown>,version:number):boolean {
 if(s.kind==='flood-light'&&version<434)return false;
 const field=Object.getOwnPropertyDescriptor(s,'lightColor');
 if(!field)return !('lightColor'in s);
 if(field.enumerable!==true||!Object.hasOwn(field,'value'))return false;
 const c=field.value;
 return version>=434&&isColorLamp434(s.kind)&&!!c&&typeof c==='object'&&!Array.isArray(c)
  &&Object.getPrototypeOf(c)===Object.prototype&&Reflect.ownKeys(c).length===3
  &&['red','green','blue'].every(k=>{const d=Object.getOwnPropertyDescriptor(c,k);return d?.enumerable===true&&Object.hasOwn(d,'value')&&Number.isSafeInteger(d.value)&&d.value>=0&&d.value<=65535;});
}
export function lampHueSaturation434(color:Readonly<LampColor434>):{hue:number;saturation:number} {
 const {red:r,green:g,blue:b}=color,max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;
 const h=!delta?0:max===r?((g-b)/delta+6)%6:max===g?(b-r)/delta+2:(r-g)/delta+4;
 return {hue:h/6,saturation:max?delta/max:0};
}
export function lampColorFromHue434(hue:number,saturation:number,value=214):LampColor434 {
 const f=Math.fround,h=f(hue),s=f(saturation),v=f(value/255),sector=f(h*6),i=Math.floor(sector),t=f(sector-i);
 const p=f(v*f(1-s)),q=f(v*f(1-f(s*t))),u=f(v*f(1-f(s*f(1-t))));
 const rgb=[[v,u,p],[q,v,p],[p,v,u],[p,q,v],[u,p,v],[v,p,q]][i%6]!;
 return {red:roundToInt(f(rgb[0]!*255)),green:roundToInt(f(rgb[1]!*255)),blue:roundToInt(f(rgb[2]!*255))};
}
/** Authored display colors normalize brightness; the actual light keeps it. */
export function lampDisplayColor434(color:Readonly<LampColor434>):number {
 const max=Math.max(color.red,color.green,color.blue)||1;
 return (Math.round(color.red/max*255)<<16)|(Math.round(color.green/max*255)<<8)|Math.round(color.blue/max*255);
}
export const LAMP_PRESETS_434=Object.freeze(Array.from({length:18},(_,sector)=>[1,.5,.33].map((saturation,index)=>({hue:sector/18,saturation:sector===0&&index===0?0:saturation}))).flat());
/** Core GenColor.FromColorTemperature, normalized by the picker's fixed value. */
export function lampTemperature434(kelvin:number):{hue:number;saturation:number} {
 const f=Math.fround,t=f(kelvin/100),clamp=(n:number)=>Math.max(0,Math.min(1,n));
 const red=t<=66?1:f(f(1.2929362)*f(Math.pow(f(t-60),f(-.13320476))));
 const green=t<=66?f(f(f(.39008158)*f(Math.log(t)))-f(.6318414)):f(f(1.1298909)*f(Math.pow(f(t-60),f(-.075514846))));
 const blue=t<=19?0:t<=66?f(f(f(.5432068)*f(Math.log(f(t-10))))-f(1.1962541)):1;
 return lampHueSaturation434({red:clamp(red)*255,green:clamp(green)*255,blue:clamp(blue)*255});
}
export function applyLampColor434(world:World,ids:unknown,hue:unknown,saturation:unknown):CommandResult {
 const refuse=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
 if(world.schemaVersion<434||!Array.isArray(ids)||ids.length===0||ids.length>32768||ids.some(id=>!Number.isSafeInteger(id)||id<1)||new Set(ids).size!==ids.length
  ||typeof hue!=='number'||!Number.isFinite(hue)||hue<0||hue>1||typeof saturation!=='number'||!Number.isFinite(saturation)||saturation<0||saturation>1)return refuse('Couleur de lumière invalide.');
 if(!advancedLightsUnlocked430(world))return refuse('La recherche Éclairage avancé est nécessaire.');
 const byId=new Map(world.structures.map(s=>[s.id,s])),lamps:Structure[]=[];
 for(const id of ids){const s=byId.get(id);if(!s||!colorLampPlayerUse434(world,s))return refuse('Cette lampe ne peut plus être réglée.');lamps.push(s);}
 // Validate the entire selection before writing any member.
 for(const s of lamps){const c=lampColor434(s);s.lightColor=lampColorFromHue434(hue,saturation,Math.max(c.red,c.green,c.blue));}
 return {ok:true};
}
