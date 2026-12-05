import {lampColor434,lampDisplayColor434} from '../sim/advanced-lights-434';
import {isPowerActive} from '../sim/power-rules';
import {sunLampActive} from '../sim/sun-lamp';
import type {Structure,World} from '../sim/types';
import {WORLD_SCALE} from '../world/scale';
import {drawsNewModel} from './new-assets/catalog';
import {CLASSIC_FRONT,NEW_MODEL_FRONT,type RoomFacing} from './room-facing';

/** One unlit glow piece laid over the emitting surface of a lit lamp. A box
 * covers a box bulb; `ball` uses the new models' icosahedron bulb shape. */
export type LampGlow={x:number;y:number;z:number;sx:number;sy:number;sz:number;ry:number;rx?:number;color:number;ball?:true};

/** Every Core lamp kind with a visible emitting surface. The standing torch's
 * historical flame belongs to the fire layer, which already draws it lit. */
export const LAMP_GLOW_KINDS:ReadonlySet<Structure['kind']>=new Set<Structure['kind']>(['standing-lamp','wall-lamp','flood-light','sun-lamp','wall-torch','torch-lamp']);

/** Same lit state the lamp models read (power, sun-lamp schedule, fuel). */
export function lampGlowLit(world:object,s:Structure):boolean {
  if(s.kind==='sun-lamp')return 'tick' in world&&sunLampActive(world as World,s);
  if(s.kind==='wall-torch'||s.kind==='torch-lamp')return !!s.fuel?.ticks;
  return isPowerActive(s);
}

/** Glows hide the painted bulb: a few millimetres larger than a box bulb,
 * and the same icosahedron scaled up for a round one. */
const PAD=.012,BALL=1.08;
/** A lit surface reads as a light source: the lamp colour, lifted towards white. */
export function lampGlowColor(color:number):number {
  const lift=(shift:number)=>{const c=color>>shift&255;return Math.round(c+(255-c)*.45);};
  return lift(16)<<16|lift(8)<<8|lift(0);
}
const lightColor=(s:Structure)=>lampGlowColor(s.lightColor?lampDisplayColor434(lampColor434(s)):0xffdfa0);
const FLAME=0xffc46a,FLAME_CORE=0xffe7a0;

/** Glow pieces of one lit lamp, matching the asset set that draws it. The
 * flood light turns towards the room like its model; `facing` supplies that
 * turn (it reads the complete World, once per production). */
export function lampGlows(s:Structure,facing?:RoomFacing):LampGlow[] {
  const out:LampGlow[]=[],o=s.orientation??0,LH=WORLD_SCALE.lampHeight,wallY=LH+.35;
  if(drawsNewModel(s)){
    // New models: the turn is the model's own (none for these lamps) plus the
    // room-facing turn; local +Z is the authored front.
    const turn=s.kind==='flood-light'?facing?.turn(s,NEW_MODEL_FRONT)??0:0,a=(o+turn)*Math.PI/2,c=Math.cos(a),n=Math.sin(a);
    const at=(lx:number,ly:number,lz:number,sx:number,sy:number,sz:number,color:number,extra?:Partial<LampGlow>)=>
      out.push({x:s.x+lx*c+lz*n,y:ly,z:s.z-lx*n+lz*c,sx,sy,sz,ry:a,color,...extra});
    const ball=(lx:number,ly:number,lz:number,r:number,color:number)=>at(lx,ly,lz,r*2*BALL,r*2*BALL,r*2*BALL,color,{ball:true});
    switch(s.kind){
      case 'standing-lamp':ball(0,1.66,0,.22,lightColor(s));break;
      case 'sun-lamp':ball(0,.90,0,.26,lampGlowColor(0xfff0a8));break;
      case 'wall-lamp':ball(0,wallY-.04,.24,.10,lightColor(s));break;
      case 'flood-light':for(const x of [-.30,.30])at(x,1.92,.18,.24+PAD,.18+PAD,.03+PAD,lightColor(s),{rx:-.45});break;
      // Flames: an icosahedron stretched round the authored flame cone.
      case 'wall-torch':at(0,wallY+.28,.26,.38,.50,.38,FLAME,{ball:true});break;
      case 'torch-lamp':at(0,1.56,0,.42,.56,.42,FLAME,{ball:true});break;
    }
    return out;
  }
  const box=(x:number,y:number,z:number,sx:number,sy:number,sz:number,ry:number,color:number)=>out.push({x,y,z,sx:sx+PAD,sy:sy+PAD,sz:sz+PAD,ry,color});
  const d=([[0,1],[1,0],[0,-1],[-1,0]] as const)[o]!,ry=o*Math.PI/2;
  switch(s.kind){
    case 'standing-lamp':box(s.x,LH,s.z,.4,.24,.4,0,lightColor(s));break;
    case 'wall-lamp':box(s.x+d[0]*.24,wallY-.05,s.z+d[1]*.24,.3,.2,.3,ry,lightColor(s));break;
    case 'sun-lamp':for(const z of [-.2,.2])box(s.x,LH-.015,s.z+z,.76,.055,.12,0,lampGlowColor(0xf3f1cc));break;
    case 'flood-light':{
      // Same turn about the cell centre as the historical model's placements.
      const turn=facing?.turn(s,CLASSIC_FRONT)??0,a=turn*Math.PI/2,c=Math.round(Math.cos(a)),n=Math.round(Math.sin(a));
      for(const dx of [-.35,.35])box(s.x+dx*c+.16*n,2.25,s.z+.16*c-dx*n,.48,.25,.035,a,lightColor(s));
      break;
    }
    case 'wall-torch':{
      const x=s.x+d[0]*.28,z=s.z+d[1]*.28;
      box(x,wallY+.18,z,.19,.22,.17,ry+.32,FLAME);
      box(x+.027,wallY+.285,z,.096,.18,.10,ry,FLAME_CORE);
      break;
    }
  }
  return out;
}
