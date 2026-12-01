/** An actual saved CompColorable state. It records the active pigment, not
 * the (normally unobservable) history of how the item acquired it. */
export interface ActiveApparelColor383 {r:number;g:number;b:number;a:number}

const channels=['r','g','b','a'] as const;
const validChannel=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1&&Math.fround(v)===v&&!Object.is(v,-0);

export function validActiveApparelColor383(apparel:object,version:number):boolean {
 const d=Object.getOwnPropertyDescriptor(apparel,'activeColor383');
 if(!d)return !('activeColor383' in apparel);
 if(version<383||!d.enumerable||!Object.hasOwn(d,'value')||!d.value||typeof d.value!=='object'||Object.getPrototypeOf(d.value)!==Object.prototype||Reflect.ownKeys(d.value).length!==4)return false;
 return channels.every(key=>{const value=Object.getOwnPropertyDescriptor(d.value,key);return !!value?.enumerable&&Object.hasOwn(value,'value')&&validChannel(value.value);});
}

/** Unity's Color parser reads four single-precision values from the save.
 * Preserve those as such; no nearest material palette or inferred dye event. */
export function parseActiveApparelColor383(raw:string|undefined):ActiveApparelColor383|undefined {
 if(!raw)return;
 const m=/^RGBA\(\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?),\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?),\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?),\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*\)$/.exec(raw);
 if(!m)return;
 const values=m.slice(1).map(Number);
 if(values.some(v=>!Number.isFinite(v)||v<0||v>1))return;
 const [r,g,b,a]=values.map(n=>Math.fround(n)||0);
 return {r:r!,g:g!,b:b!,a:a!};
}

/** Opaque pigment projection (the complete RGBA remains in the simulation).
 * Shared painted models already use 24-bit sRGB colour keys. */
export function activeApparelColorHex383(color:ActiveApparelColor383):number {
 const srgb=(v:number)=>Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055));
 return (srgb(color.r)<<16)|(srgb(color.g)<<8)|srgb(color.b);
}

// Core Cloth explicitly allows the Def's color generator. Other apparel
// stuff does not, and must not consume its draws. The no-stuff armor Defs
// below have their own generator. These are the numerical core palettes.
type ColorOption383=readonly [weight:number, r:number,g:number,b:number,max?:number];
const gray=(weight:number,n:number):ColorOption383=>[weight,n,n,n];
const range=(weight:number,lo:number,hi:number):ColorOption383=>[weight,lo,lo,lo,hi];
const jacket:readonly ColorOption383[]=[gray(10,.33),gray(10,.65),[10,.4,.3,.15],range(15,.3,.5),range(6,.5,1)];
const cowboy:readonly ColorOption383[]=[[10,.9,.54,.15],[15,.9,.6,.18],[20,.9,.42,.23]];
const recon:readonly ColorOption383[]=[gray(10,.9),gray(10,.33),gray(10,.65),range(6,.3,.5)];
const OPTIONS:Readonly<Record<string,readonly ColorOption383[]>>=Object.freeze({
 'cloth-tribalwear':[[10,.4,.3,.15],[15,.6,.45,.18],[20,.8,.6,.23]],
 'cloth-parka':jacket,'cloth-jacket':jacket,
 'cloth-duster':[gray(10,.33),gray(10,.65),[30,.4,.3,.15],range(6,.3,.5),range(2,.5,1)],
 'cloth-cowboy-hat':cowboy,'cloth-bowler-hat':cowboy,'cloth-tuque':[gray(10,.33),gray(10,.65),range(6,.3,.5),gray(10,.9)],
 'flak-vest':[gray(1,.33),gray(1,.65),range(.5,.3,.5)],'flak-pants':[gray(1,.44),gray(1,.62)],'flak-jacket':[gray(1,.44),gray(1,.62)],
 'recon-armor':recon,'recon-helmet':recon,'marine-armor':recon,'marine-helmet':recon,
});
const f=Math.fround;
const rgb=(r:number,g:number,b:number):ActiveApparelColor383=>({r:f(r),g:f(g),b:f(b),a:1});

/** Native manufacture: ColorGenerator_Options and StandardApparel, using
 * the existing producer's random owner. The whole world RNG is not yet
 * Verse.Rand; the local draws/arithmetic and material gate are explicit. */
export function drawManufacturedApparelColor383(item:string,random:()=>number):ActiveApparelColor383|undefined {
 const options=Object.hasOwn(OPTIONS,item)?OPTIONS[item]:undefined;
 if(options){
  let remaining=f(f(random())*f(options.reduce((sum,option)=>sum+option[0],0))),option=options.at(-1)!;
  for(const candidate of options){remaining=f(remaining-f(candidate[0]));if(remaining<=0){option=candidate;break;}}
  const [,r,g,b,max]=option;
  if(max===undefined)return rgb(r,g,b);
  const draw=()=>f(f(f(random())*f(f(max)-f(r)))+f(r));return rgb(draw(),draw(),draw());
 }
 if(item!=='cloth-shirt'&&item!=='cloth-tshirt'&&item!=='cloth-pants')return;
 if(f(random())<f(.1))return; // CompColorable starts white: setting white leaves it inactive.
 if(f(random())<f(.1))return rgb(.4,.4,.4);
 const amplitude=f(f(random())*f(.6));
 const component=()=>f(1-f(amplitude*f(random())));
 let r=component(),g=component(),b=component();
 if(f(random())<f(.2)){r=f(r*f(.4));g=f(g*f(.4));b=f(b*f(.4));}
 if((1-r)**2+(1-g)**2+(1-b)**2<1e-10)return;
 return rgb(r,g,b);
}
