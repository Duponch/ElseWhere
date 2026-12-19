import type {Placement} from './primitives';
import type {World} from '../sim/types';
import {footprintCells} from '../sim/definitions';
import {isPowerActive} from '../sim/power-rules';
import {isSpecialBuilding641} from '../sim/special-buildings-data-641';

/** Schema 641: original box models of the special buildings for the classic
 * asset set (emanator, vanometric cell, chemreactor), in the shared furniture
 * batch. Pastel low-poly; the glowing parts dim while the power is off. */
export function specialBuildingParts641(w:Pick<World,'structures'>):Placement[] {
 const out:Placement[]=[];
 for(const s of w.structures){
  if(!isSpecialBuilding641(s.kind))continue;
  const cells=footprintCells(s);let cx=0,cz=0;for(const c of cells){cx+=c.x;cz+=c.z;}cx/=cells.length;cz/=cells.length;
  const lit=isPowerActive(s),ry=s.orientation*Math.PI/2,cos=Math.cos(ry),sin=Math.sin(ry);
  const box=(lx:number,lz:number,y:number,sx:number,sy:number,sz:number,color:number,turn=0)=>out.push({targetId:s.id,key:s.id,x:cx+lx*cos+lz*sin,z:cz+lz*cos-lx*sin,y,sx,sy,sz,color,ry:ry+turn});
  if(s.kind==='psychic-emanator'){
   box(0,0,.08,.86,.16,.86,0x5d6670,Math.PI/4);
   box(0,0,.42,.3,.52,.3,0x9aa4ae);
   for(let i=0;i<3;i++){const a=i*Math.PI*2/3;box(Math.sin(a)*.27,Math.cos(a)*.27,.62,.07,.62,.22,0x5d6670,a);}
   box(0,0,1.02,.34,.34,.34,lit?0xc6b4e8:0x7c7590,Math.PI/4);
   box(0,0,1.02,.7,.04,.7,0x9aa4ae,Math.PI/4);
  }else if(s.kind==='vanometric-power-cell'){
   box(0,0,.07,.8,.14,1.84,0x48525c);
   for(const z of [-.62,.62])box(0,z,.3,.66,.36,.14,0x48525c);
   box(0,0,.5,.52,.52,1.5,0xd9dccf);
   for(const z of [-.4,0,.4])box(0,z,.5,.58,.58,.1,lit?0xe3e9a8:0x8d8f78);
   for(const z of [-.8,.8])box(0,z,.5,.42,.42,.12,0x48525c);
  }else{
   box(0,0,.07,1.84,.14,1.84,0x3a4047);
   box(0,.93,.08,1.86,.06,.04,0xe0c04a);
   for(const x of [-.46,.08]){box(x,-.38,.74,.64,1.2,.64,0xe0915a,Math.PI/8);box(x,-.38,1.42,.5,.16,.5,0xe0915a,Math.PI/8);}
   box(.5,.42,.5,.62,.72,.7,0x6d7a86);
   box(-.19,-.38,1,1,.12,.12,0x2e343a);
   box(.62,.56,1.2,.2,.7,.2,0x2e343a);
   box(.5,.78,.7,.22,.06,.04,lit?0x52ff9b:0x3f5a4a);
  }
 }
 return out;
}
