import type {ModelBuilder} from './model-builder';
import {ANCIENT_RUINS_630,ANCIENT_RUIN_KINDS_630,type AncientDecorFamily628,type AncientRuinKind630} from '../../sim/ancient-decor-data-628';

/** Schema 628: original low-poly models of the ruined Ancient* buildings, one
 * procedure per family sized from the Def's own footprint (x across, z along,
 * +z front, one unit per cell). Faded chalk and rust pigments, no texture, no
 * emitter: every part is a resident primitive of the furniture batches. */
const RUST=0x9a6a4a,RUST_DARK=0x6f5242,RUST_LIGHT=0xb88a62,STEEL=0x7c8588,STEEL_DARK=0x555d62,STEEL_LIGHT=0xa4adb0,CHALK=0xc9c3b3,TYRE=0x35363a,GLASS=0x8fa6ad;
const BLUE=0x6f8693,RED=0x9b5b52,GREEN=0x7a8a6a,SAND=0xb9a77f,BONE=0xd2cdbd;

type Frame={b:ModelBuilder;w:number;d:number;kind:AncientRuinKind630};
const wheel=(b:ModelBuilder,x:number,z:number,r:number)=>b.cyl(r,r,r*.7,8,TYRE,{pos:[x,r,z],rot:[0,0,Math.PI/2]});
const body=(f:Frame,hull:number,height:number,lift=.3)=>{
  const {b,w,d}=f;
  b.box(w*.86,height,d*.9,hull,{pos:[0,lift+height/2,0],mat:'metal'});
  b.box(w*.9,.07,d*.94,RUST_DARK,{pos:[0,lift+height,0],mat:'metal'});
};

function vehicle(f:Frame):void {
  const {b,w,d,kind}=f;
  const tall=kind==='ancient-apc'||kind==='ancient-rusted-jeep'?.62:.5;
  if(kind==='ancient-apc'){
    // Armoured carrier: long along x (5 wide), a sloped hull, a small turret and four tyres per side.
    b.taper(w*.80,d*.70,w*.94,d*.88,.62,STEEL,{pos:[0,.66,0],mat:'metal'});
    b.box(w*.5,.28,d*.5,STEEL_DARK,{pos:[-.4,1.1,0],mat:'metal'});b.cyl(.05,.05,.9,6,STEEL_DARK,{pos:[.9,1.12,0],rot:[0,0,Math.PI/2],mat:'metal'});
    for(const sx of [-1.8,-.6,.6,1.8])for(const sz of [-1,1])wheel(b,sx,sz*d*.46,.3);
    b.box(.5,.12,d*.5,RUST,{pos:[-1.6,.98,.2]});return;
  }
  if(kind==='ancient-pod-car'){
    b.ico(.5,1,STEEL_LIGHT,{pos:[0,.68,0],scale:[w*.8,.7,d*.8]});
    b.box(w*.5,.08,d*.5,GLASS,{pos:[0,1.12,.1],mat:'glass'});
    for(const sx of [-1,1])b.cyl(.3,.3,.18,8,TYRE,{pos:[sx*w*.42,.3,0],rot:[0,0,Math.PI/2]});return;
  }
  const hull=kind==='ancient-rusted-truck'?BLUE:kind==='ancient-rusted-jeep'?GREEN:RED;
  body(f,hull,tall,.28);
  const cabZ=kind==='ancient-rusted-truck'?d*.28:-d*.05;
  b.box(w*.78,.46,d*(kind==='ancient-rusted-truck'?.3:.38),hull,{pos:[0,.28+tall+.23,cabZ],mat:'metal'});
  b.box(w*.7,.2,d*(kind==='ancient-rusted-truck'?.24:.32),GLASS,{pos:[0,.28+tall+.3,cabZ],mat:'glass'});
  if(kind==='ancient-rusted-truck')b.box(w*.8,.5,d*.5,RUST_LIGHT,{pos:[0,.28+tall+.1,-d*.2]});
  for(const sx of [-1,1])for(const sz of d>3.5?[-.32,.32]:[-.3,.3])wheel(b,sx*w*.5,sz*d,.28);
  b.box(w*.5,.1,.2,RUST,{pos:[0,.52,d*.46]});
}

function frame(f:Frame):void {
  const {b,w,d}=f;
  for(const sx of [-1,1])b.box(.1,.12,d*.92,RUST_DARK,{pos:[sx*w*.3,.32,0],mat:'metal'});
  for(const z of [-.4,0,.4])b.box(w*.7,.08,.1,RUST,{pos:[0,.34,z*d],mat:'metal'});
  b.box(w*.6,.5,.12,RUST_DARK,{pos:[0,.6,-d*.3],mat:'metal'});
  b.box(w*.5,.12,.5,STEEL_DARK,{pos:[0,.45,d*.3],mat:'metal'});
  for(const sx of [-1,1])wheel(b,sx*w*.5,d*.28,.26);
}

function crate(f:Frame):void {
  const {b,kind}=f;
  const [sx,sy,sz,color]=kind==='ancient-large-crate'?[.88,.8,.88,SAND] as const:kind==='ancient-long-crate'?[.5,.42,.92,SAND] as const:kind==='ancient-small-crate'?[.56,.5,.56,RUST_LIGHT] as const
    :kind==='ancient-military-crate'?[.8,.55,.6,GREEN] as const:kind==='ancient-spacer-crate'?[.74,.5,.74,STEEL_LIGHT] as const:[.78,.6,.78,STEEL] as const;
  b.box(sx,sy,sz,color,{pos:[0,sy/2,0],mat:kind==='ancient-spacer-crate'||kind==='ancient-crate'?'metal':'matte'});
  b.box(sx+.04,.06,sz+.04,RUST_DARK,{pos:[0,sy,0],mat:'metal'});
  b.box(sx+.02,.07,.1,RUST_DARK,{pos:[0,sy*.5,sz*.2],mat:'metal'});b.box(sx+.02,.07,.1,RUST_DARK,{pos:[0,sy*.5,-sz*.2],mat:'metal'});
  if(kind==='ancient-military-crate')b.box(.2,.12,.01,CHALK,{pos:[0,sy*.6,sz/2+.01]});
}

function machine(f:Frame):void {
  const {b,kind}=f;
  if(kind==='ancient-vending-machine'){b.box(.72,1.7,.62,RED,{pos:[0,.85,0],mat:'metal'});b.box(.5,.9,.04,GLASS,{pos:[0,1.15,.32],mat:'glass'});b.box(.55,.12,.05,STEEL_DARK,{pos:[0,.3,.32]});return;}
  if(kind==='ancient-atm'){b.box(.62,1.4,.5,STEEL,{pos:[0,.7,0],mat:'metal'});b.box(.4,.3,.04,GLASS,{pos:[0,1.0,.27],mat:'glass'});b.box(.4,.05,.2,STEEL_DARK,{pos:[0,.78,.3]});return;}
  if(kind==='ancient-postbox'){b.box(.14,1.0,.14,STEEL_DARK,{pos:[0,.5,0],mat:'metal'});b.box(.6,.48,.4,BLUE,{pos:[0,1.2,0],mat:'metal'});b.box(.4,.05,.02,STEEL_DARK,{pos:[0,1.25,.21]});return;}
  if(kind==='ancient-air-conditioner'){b.box(.84,.7,.72,STEEL_LIGHT,{pos:[0,.38,0],mat:'metal'});b.cyl(.28,.28,.05,10,STEEL_DARK,{pos:[0,.5,.37],rot:[Math.PI/2,0,0],mat:'metal'});b.box(.9,.06,.8,RUST_DARK,{pos:[0,.05,0]});return;}
  b.box(.74,.82,.7,CHALK,{pos:[0,.45,0],mat:'metal'});b.cyl(.22,.22,.06,10,GLASS,{pos:[0,.45,.36],rot:[Math.PI/2,0,0],mat:'glass'});b.box(.74,.05,.7,STEEL_DARK,{pos:[0,.88,0]});
}

function appliance(f:Frame):void {
  const {b,kind}=f;
  if(kind==='ancient-microwave'){b.box(.62,.38,.46,CHALK,{pos:[0,.19,0],mat:'metal'});b.box(.34,.24,.02,GLASS,{pos:[-.08,.2,.24],mat:'glass'});return;}
  if(kind==='ancient-kitchen-sink'){b.box(.8,.7,.6,CHALK,{pos:[0,.35,0]});b.box(.56,.06,.36,STEEL_LIGHT,{pos:[0,.72,.02],mat:'metal'});b.cyl(.025,.025,.34,5,STEEL,{pos:[0,.88,-.2],mat:'metal'});return;}
  if(kind==='ancient-refrigerator'){b.box(.7,1.6,.66,STEEL_LIGHT,{pos:[0,.8,0],mat:'metal'});b.box(.04,.5,.04,STEEL_DARK,{pos:[.28,1.1,.34]});b.box(.68,.02,.02,RUST_DARK,{pos:[0,1.0,.34]});return;}
  b.box(.78,.78,.7,kind==='ancient-oven'?STEEL:CHALK,{pos:[0,.4,0],mat:'metal'});b.box(.6,.34,.02,GLASS,{pos:[0,.42,.36],mat:'glass'});
  if(kind==='ancient-stove')for(const sx of [-.2,.2])for(const sz of [-.15,.15])b.cyl(.09,.09,.03,8,STEEL_DARK,{pos:[sx,.82,sz],mat:'metal'});
}

function toilet(f:Frame):void {
  const {b}=f;
  b.cyl(.2,.16,.4,8,BONE,{pos:[0,.2,.05]});b.box(.4,.42,.18,BONE,{pos:[0,.6,-.22]});b.cyl(.2,.2,.05,8,CHALK,{pos:[0,.43,.07]});
}

function cannon(f:Frame):void {
  const {b,kind}=f;
  if(kind==='ancient-mega-cannon-barrel'){b.cyl(.28,.32,1.9,9,STEEL_DARK,{pos:[0,.4,0],rot:[Math.PI/2,0,0],mat:'metal'});b.cyl(.34,.34,.18,9,RUST,{pos:[0,.4,.7],rot:[Math.PI/2,0,0],mat:'metal'});b.box(.9,.12,.5,RUST_DARK,{pos:[0,.06,-.5]});return;}
  for(const a of [0,2.094,4.188])b.box(.16,.16,1.35,STEEL_DARK,{pos:[Math.sin(a)*.8,.28,Math.cos(a)*.8],rot:[0,a+Math.PI,0],mat:'metal'});
  b.cyl(.34,.5,.7,8,STEEL,{pos:[0,.75,0],mat:'metal'});b.cyl(.22,.22,.5,8,RUST,{pos:[0,1.3,0],mat:'metal'});
}

function engine(f:Frame):void {
  const {b,w,d,kind}=f;
  if(kind==='ancient-jet-engine'||kind==='ancient-dropship-engine'){
    const r=kind==='ancient-jet-engine'?.62:.55;
    b.cyl(r,r,w*.8,10,STEEL,{pos:[0,.8,0],rot:[0,0,Math.PI/2],mat:'metal'});b.cyl(r*1.1,r*.8,.4,10,RUST_DARK,{pos:[w*.44,.8,0],rot:[0,0,Math.PI/2],mat:'metal'});
    b.cyl(.2,.2,w*.7,8,STEEL_DARK,{pos:[-.1,.8,0],rot:[0,0,Math.PI/2],mat:'metal'});
    b.box(w*.5,.2,d*.5,RUST,{pos:[0,.1,0]});
    if(kind==='ancient-dropship-engine')for(const sz of [-1,1])b.cyl(.3,.4,.5,8,RUST_DARK,{pos:[w*.4,.6,sz*.5],rot:[0,0,Math.PI/2],mat:'metal'});
    return;
  }
  const big=w>1.5;
  b.box(big?1.7:.8,.5,.7,RUST_DARK,{pos:[0,.28,0],mat:'metal'});
  for(let i=0;i<(big?4:2);i++)b.cyl(.11,.11,.3,6,RUST,{pos:[(i-(big?1.5:.5))*(big?.42:.38),.62,0],mat:'metal'});
  b.box(big?1.6:.7,.12,.5,STEEL_DARK,{pos:[0,.82,0],mat:'metal'});
}

function fence(f:Frame):void {
  const {b,kind}=f;
  if(kind==='ancient-razor-wire'){
    for(let i=0;i<3;i++)b.tor(.2,.025,6,6,STEEL_DARK,{pos:[-.3+i*.3,.24,0],rot:[0,Math.PI/2,0],mat:'metal'});
    b.cyl(.02,.02,1.0,5,STEEL_DARK,{pos:[0,.2,0],rot:[0,0,Math.PI/2],mat:'metal'});return;
  }
  for(const sx of [-.46,.46])b.box(.08,1.2,.08,RUST_DARK,{pos:[sx,.6,0],mat:'metal'});
  for(const y of [.35,.7,1.05])b.box(1.0,.03,.03,STEEL,{pos:[0,y,0],mat:'metal'});
  for(const sx of [-.3,-.1,.1,.3])b.box(.02,1.0,.02,STEEL_DARK,{pos:[sx,.55,0],mat:'metal'});
}

function tank(f:Frame):void {
  const {b,w,d}=f;
  b.box(w*.9,.5,d*.52,STEEL_DARK,{pos:[0,.55,0],mat:'metal'});b.taper(w*.8,d*.4,w*.9,d*.5,.2,STEEL,{pos:[0,.9,0],mat:'metal'});
  for(const sz of [-1,1])b.box(w*.98,.45,.4,TYRE,{pos:[0,.28,sz*d*.4],mat:'metal'});
  b.cyl(.4,.5,.4,8,STEEL,{pos:[-.4,1.2,0],mat:'metal'});b.cyl(.09,.09,2.4,6,RUST_DARK,{pos:[1.2,1.25,.2],rot:[0,0,Math.PI/2+.08],mat:'metal'});
  b.box(.9,.4,.02,RUST,{pos:[-.4,.7,d*.27]});
}

function trap(f:Frame):void {
  const {b}=f;
  for(const a of [[0,0,0],[Math.PI/2,0,.75],[0,Math.PI/2,.75]] as const)b.box(.12,1.5,.12,STEEL_DARK,{pos:[0,.72,0],rot:[a[0],a[1],a[2]],mat:'metal'});
}

function cart(f:Frame):void {
  const {b}=f;
  b.box(.56,.32,.84,STEEL_LIGHT,{pos:[0,.58,0],mat:'metal'});b.box(.6,.04,.1,STEEL_DARK,{pos:[0,.98,-.4],mat:'metal'});b.box(.5,.03,.8,RUST_DARK,{pos:[0,.34,0],mat:'metal'});
  for(const sx of [-.2,.2])for(const sz of [-.34,.34])b.cyl(.05,.05,.04,6,TYRE,{pos:[sx,.06,sz],rot:[0,0,Math.PI/2]});
}

function hydrant(f:Frame):void {
  const {b}=f;
  b.cyl(.18,.2,.7,8,RED,{pos:[0,.35,0],mat:'metal'});b.ico(.2,1,RED,{pos:[0,.78,0]});b.cyl(.08,.08,.5,6,RUST_DARK,{pos:[0,.5,0],rot:[0,0,Math.PI/2],mat:'metal'});b.box(.1,.1,.1,STEEL_DARK,{pos:[0,.98,0],mat:'metal'});
}

function wheelFamily(f:Frame):void {
  const {b,kind}=f;
  const r=kind==='ancient-giant-wheel'?.85:.38;
  const y=r*1.15+.05;b.tor(r,r*.3,6,8,TYRE,{pos:[0,y,0],rot:[0,Math.PI/2,0]});b.cyl(r*.45,r*.45,r*.3,8,STEEL_DARK,{pos:[0,y,0],rot:[0,0,Math.PI/2],mat:'metal'});
}

function walker(f:Frame):void {
  const {b,w,d,kind}=f;
  if(kind==='ancient-warwalker-torso'){
    b.taper(w*.6,d*.5,w*.85,d*.7,1.4,STEEL,{pos:[0,1.0,0],mat:'metal'});b.box(w*.5,.5,d*.4,STEEL_DARK,{pos:[0,1.9,.2],mat:'metal'});
    b.box(w*.3,.25,.1,GLASS,{pos:[0,1.9,d*.4],mat:'glass'});for(const sx of [-1,1])b.box(.5,.7,1.4,RUST_DARK,{pos:[sx*w*.42,.7,-.4],mat:'metal'});
    b.box(w*.6,.2,d*.5,RUST,{pos:[0,.15,.2]});return;
  }
  if(kind==='ancient-warwalker-leg'){
    b.box(.55,.45,d*.6,STEEL,{pos:[0,.6,-d*.15],rot:[.35,0,0],mat:'metal'});b.box(.45,.4,d*.5,STEEL_DARK,{pos:[0,.3,d*.2],rot:[-.2,0,0],mat:'metal'});b.cyl(.28,.28,.4,8,RUST_DARK,{pos:[0,.9,-d*.35],rot:[0,0,Math.PI/2],mat:'metal'});return;
  }
  if(kind==='ancient-warwalker-claw'){
    b.box(.3,.3,.9,STEEL_DARK,{pos:[0,.4,-.3],mat:'metal'});for(const sx of [-1,1])b.box(.09,.1,.7,STEEL,{pos:[sx*.22,.32,.6],rot:[0,sx*.35,0],mat:'metal'});return;
  }
  if(kind==='ancient-warwalker-foot'){
    b.box(w*.9,.3,d*.9,STEEL_DARK,{pos:[0,.2,0],mat:'metal'});b.cyl(.35,.4,.7,8,STEEL,{pos:[0,.7,-.2],mat:'metal'});for(const sx of [-.5,.5])b.cone(.15,.35,5,RUST,{pos:[sx,.3,.7],rot:[Math.PI/2,0,0]});return;
  }
  if(kind==='ancient-warwalker-shell'){
    b.ico(.5,1,STEEL,{pos:[0,.8,0],scale:[w*.75,1.0,d*.75]});b.box(w*.5,.15,d*.2,RUST_DARK,{pos:[0,1.5,0],mat:'metal'});b.box(w*.9,.25,d*.8,RUST_DARK,{pos:[0,.2,0],mat:'metal'});return;
  }
  if(kind==='ancient-warspider-remains'){
    b.ico(1.0,1,STEEL_DARK,{pos:[0,1.0,0],scale:[1.3,.8,1.3]});
    for(const a of [0,1,2,3,4,5])b.box(.18,.18,1.7,a%2?STEEL:RUST_DARK,{pos:[Math.sin(a*1.05)*1.5,.7+(a%2)*.2,Math.cos(a*1.05)*1.5],rot:[.2,a*1.05+Math.PI,0],mat:'metal'});return;
  }
  // Mini walker remains.
  b.box(w*.5,.7,d*.55,STEEL,{pos:[0,.55,0],mat:'metal'});b.box(w*.2,.5,.2,STEEL_DARK,{pos:[-w*.35,.5,0],rot:[0,0,.7],mat:'metal'});b.box(w*.3,.3,d*.3,RUST,{pos:[w*.2,.2,d*.2]});
}

function dropship(f:Frame):void {
  const {b,w,d}=f;
  b.taper(w*.55,d*.6,w*.8,d*.8,1.2,STEEL,{pos:[0,.85,0],mat:'metal'});b.box(w*.9,.14,d*.35,RUST_DARK,{pos:[0,.55,-.3],mat:'metal'});
  b.box(w*.3,.3,d*.2,GLASS,{pos:[0,1.35,d*.3],mat:'glass'});for(const sx of [-1,1])b.box(w*.2,.12,d*.5,STEEL_DARK,{pos:[sx*w*.4,.5,-.2],rot:[0,sx*.3,0],mat:'metal'});
}

function pipe(f:Frame):void {
  const {b,w,kind}=f;
  if(kind==='ancient-pipes'){for(const sz of [-.2,.2])b.cyl(.14,.14,.9,8,sz>0?STEEL:RUST,{pos:[0,.16,sz],rot:[0,0,Math.PI/2],mat:'metal'});b.cyl(.12,.12,.8,8,RUST_DARK,{pos:[0,.38,0],rot:[0,0,Math.PI/2],mat:'metal'});return;}
  b.cyl(.38,.38,w*.96,10,STEEL,{pos:[0,.42,0],rot:[0,0,Math.PI/2],mat:'metal'});for(const sx of [-.7,.7])b.cyl(.42,.42,.1,10,RUST_DARK,{pos:[sx,.42,0],rot:[0,0,Math.PI/2],mat:'metal'});
  b.box(.14,.1,.7,RUST_DARK,{pos:[0,.04,0]});
}

function lamp(f:Frame):void {
  const {b}=f;
  b.cyl(.1,.12,.1,6,STEEL_DARK,{pos:[0,.05,0],mat:'metal'});b.cyl(.025,.025,1.3,5,STEEL,{pos:[0,.75,0],mat:'metal'});b.cyl(.2,.1,.2,8,SAND,{pos:[0,1.5,0],mat:'emissive'});
}

function rack(f:Frame):void {
  const {b,w,d,kind}=f;
  const along=w>d;const n=3;
  for(let i=0;i<n;i++){
    const o=(i-1)*.9,x=along?o:0,z=along?0:o;
    b.box(along?.84:.7,1.5,along?.7:.84,kind==='ancient-locker-bank'?STEEL:kind==='ancient-display-bank'?STEEL_DARK:RUST_DARK,{pos:[x,.75,z],mat:'metal'});
    b.box(along?.7:.02,.46,along?.02:.7,kind==='ancient-display-bank'?GLASS:STEEL_LIGHT,{pos:[x+(along?0:.36),1.0,z+(along?.36:0)],mat:kind==='ancient-display-bank'?'screen':'metal'});
  }
}

function barrel(f:Frame):void {
  const {b}=f;
  b.cyl(.28,.28,.8,10,RUST_LIGHT,{pos:[0,.4,0],mat:'metal'});for(const y of [.2,.6])b.cyl(.3,.3,.05,10,RUST_DARK,{pos:[0,y,0],mat:'metal'});b.cyl(.22,.22,.03,10,STEEL_DARK,{pos:[0,.81,0],mat:'metal'});
}

function table(f:Frame):void {
  const {b}=f;
  b.box(.62,.1,1.6,STEEL_LIGHT,{pos:[0,.78,0],mat:'metal'});b.cyl(.1,.14,.7,6,STEEL_DARK,{pos:[0,.38,0],mat:'metal'});b.box(.5,.08,.9,STEEL_DARK,{pos:[0,.05,0]});
  b.cyl(.025,.025,1.2,5,STEEL,{pos:[.2,1.4,-.5],mat:'metal'});b.cyl(.2,.1,.14,8,STEEL_LIGHT,{pos:[.2,2.0,-.5],mat:'metal'});
}

function bigMachine(f:Frame):void {
  const {b,w,d,kind}=f;
  b.box(w*.9,.9,d*.8,kind==='ancient-machine'?STEEL:STEEL_DARK,{pos:[0,.5,0],mat:'metal'});b.box(w*.6,.6,d*.5,RUST_DARK,{pos:[-w*.1,1.2,0],mat:'metal'});
  for(let i=0;i<3;i++)b.cyl(.14,.14,.8,6,RUST,{pos:[w*(.25-i*.22),1.4,d*.15],mat:'metal'});
  b.box(w*.4,.35,.06,GLASS,{pos:[w*.15,.7,d*.41],mat:'glass'});
}

function generator(f:Frame):void {
  const {b,w,d}=f;
  b.box(w*.85,.8,d*.7,GREEN,{pos:[0,.45,0],mat:'metal'});b.cyl(.08,.08,.7,6,STEEL_DARK,{pos:[w*.28,1.1,-d*.2],mat:'metal'});b.box(w*.5,.15,.04,STEEL_DARK,{pos:[0,.55,d*.36]});
  for(const sx of [-1,1])b.box(.1,.12,d*.8,RUST_DARK,{pos:[sx*w*.4,.06,0]});
}

function recharger(f:Frame):void {
  const {b,w,d,kind}=f;
  const rows=kind==='ancient-standard-recharger'?2:1;
  for(let r=0;r<rows;r++)for(let i=0;i<3;i++){
    const z=rows===1?0:(r-.5)*.9;
    b.box(.76,.7,.5,STEEL,{pos:[(i-1)*.95,.4,z],mat:'metal'});b.box(.5,.08,.2,RUST_DARK,{pos:[(i-1)*.95,.83,z]});b.cyl(.05,.05,.3,6,RUST,{pos:[(i-1)*.95,1.0,z],mat:'metal'});
  }
  void w;void d;
}

function turret(f:Frame):void {
  const {b}=f;
  b.cyl(.28,.34,.3,8,STEEL_DARK,{pos:[0,.15,0],mat:'metal'});b.box(.4,.32,.46,STEEL,{pos:[0,.47,0],mat:'metal'});b.cyl(.04,.04,.55,5,STEEL_DARK,{pos:[0,.5,.45],rot:[Math.PI/2,0,0],mat:'metal'});
}

function beacon(f:Frame):void {
  const {b,kind}=f;
  b.cyl(.05,.07,1.0,6,STEEL_DARK,{pos:[0,.5,0],mat:'metal'});
  if(kind==='ancient-ship-beacon'){b.cyl(.34,.05,.2,8,STEEL_LIGHT,{pos:[0,1.1,0],mat:'metal'});b.box(.1,.1,.1,RED,{pos:[0,1.25,0]});}
  else{b.box(.3,.25,.3,RED,{pos:[0,1.12,0],mat:'metal'});b.ico(.07,1,RUST_LIGHT,{pos:[0,1.34,0]});}
  b.box(.5,.06,.5,RUST_DARK,{pos:[0,.03,0]});
}

function gestator(f:Frame):void {
  const {b,w,d,kind}=f;
  const n=kind==='ancient-mech-gestator-tank'?1:kind==='ancient-large-mech-gestator'?3:2;
  b.box(w*.92,.2,d*.9,STEEL_DARK,{pos:[0,.1,0],mat:'metal'});
  for(let i=0;i<n;i++)b.cyl(.34,.38,1.2,8,i%2?GLASS:STEEL_LIGHT,{pos:[(i-(n-1)/2)*.85,.8,0],mat:i%2?'glass':'metal'});
  b.box(w*.8,.12,d*.3,RUST_DARK,{pos:[0,1.5,-d*.25],mat:'metal'});
}

function cylinder(f:Frame):void {
  const {b,w}=f;
  b.cyl(.38,.38,w*.9,10,STEEL_LIGHT,{pos:[0,.55,0],rot:[0,0,Math.PI/2],mat:'metal'});for(const sx of [-.55,.55])b.box(.1,.5,.7,RUST_DARK,{pos:[sx,.25,0],mat:'metal'});
}

function container(f:Frame):void {
  const {b,w,d}=f;
  b.box(w*.9,1.7,d*.94,BLUE,{pos:[0,.9,0],mat:'metal'});
  for(let i=0;i<7;i++)b.box(w*.94,1.7,.07,STEEL_DARK,{pos:[0,.9,(i-3)*d*.14],mat:'metal'});
  b.box(w*.9,.08,d*.96,RUST_DARK,{pos:[0,1.77,0],mat:'metal'});b.box(w*.5,.9,.06,RUST,{pos:[0,.7,d*.48]});
}


/** Schema 630: the hermetic crate (1x2, +z front). Closed, it glows along its seam like the Def's
 * CompGlower (239,133,50); opened and emptied (CompEmptyStateGraphic) the lid stands up and the
 * glow is gone. */
const GLOW=0xe58a3c;
function hermeticBody(f:Frame):void {
  const {b,w,d}=f;
  b.box(w*.88,.5,d*.9,STEEL_DARK,{pos:[0,.32,0],mat:'metal'});
  b.box(w*.94,.07,d*.96,STEEL,{pos:[0,.07,0],mat:'metal'});
  for(const sz of [-.38,.38])b.box(w*.96,.5,.09,RUST_DARK,{pos:[0,.32,sz*d],mat:'metal'});
  for(const sx of [-1,1])for(const sz of [-.44,.44])b.box(.1,.56,.1,STEEL_LIGHT,{pos:[sx*w*.42,.32,sz*d],mat:'metal'});
}
export function hermeticCrateModel630(b:ModelBuilder,opened:boolean,w=1,d=2):void {
  const f:Frame={b,w,d,kind:'ancient-hermetic-crate'};
  hermeticBody(f);
  if(!opened){
    b.box(w*.9,.1,d*.92,STEEL,{pos:[0,.62,0],mat:'metal'});
    b.box(w*.5,.045,d*.7,GLOW,{pos:[0,.69,0],mat:'glass'});
    b.box(w*.9,.05,.05,GLOW,{pos:[0,.45,d*.46],mat:'glass'});
  }else{
    b.box(w*.78,.04,d*.8,0x3a3a3c,{pos:[0,.58,0]});
    b.box(w*.9,.1,d*.92,STEEL,{pos:[0,.78,-d*.44],rot:[-1.15,0,0],mat:'metal'});
  }
}
function hermetic(f:Frame):void {hermeticCrateModel630(f.b,false,f.w,f.d);}
/** The fuel node: a squat chemfuel drum on a base plate with a warning band, a valve and a fuse fitting. */
function fuelnode(f:Frame):void {
  const {b}=f;
  b.box(.92,.1,.92,RUST_DARK,{pos:[0,.05,0],mat:'metal'});
  b.cyl(.34,.38,.62,10,STEEL,{pos:[0,.41,0],mat:'metal'});
  b.cyl(.355,.355,.1,10,0xd9b24a,{pos:[0,.45,0],mat:'metal'});
  b.cyl(.26,.3,.1,10,STEEL_LIGHT,{pos:[0,.78,0],mat:'metal'});
  b.cyl(.06,.06,.28,6,RED,{pos:[.14,.98,.05],mat:'metal'});b.ico(.06,1,GLOW,{pos:[.14,1.14,.05]});
  b.cyl(.05,.05,.4,6,STEEL_DARK,{pos:[-.34,.34,.34],rot:[Math.PI/2,0,0],mat:'metal'});b.box(.14,.14,.14,RED,{pos:[-.34,.34,.55]});
}

const FAMILIES:Readonly<Record<AncientDecorFamily628,(f:Frame)=>void>>={
  hermetic,fuelnode,container,beacon,crate,machine,toilet,cannon,engine,fence,tank,trap,cart,hydrant,wheel:wheelFamily,vehicle,frame,walker,dropship,pipe,wire:fence,lamp,rack,barrel,appliance,table,bigmachine:bigMachine,generator,recharger,turret,gestator,cylinder,
};

/** One model builder per ruined kind. */
export const ANCIENT_DECOR_MODELS_628:Readonly<Record<AncientRuinKind630,(b:ModelBuilder)=>void>>=Object.freeze(Object.fromEntries(ANCIENT_RUIN_KINDS_630.map(kind=>{
  const facts=ANCIENT_RUINS_630[kind],draw=FAMILIES[facts.family];
  return [kind,(b:ModelBuilder)=>draw({b,w:facts.width,d:facts.depth,kind})];
})) as Record<AncientRuinKind630,(b:ModelBuilder)=>void>);
