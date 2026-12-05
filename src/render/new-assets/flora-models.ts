import type {Resource} from '../../sim/types';
import type {Placement} from '../primitives';

/** Trees of the new asset set, after the reference oak: a stouter trunk,
 * spreading roots and a crown in several faceted masses. They use only the
 * tree catalogue's own primitives (trunk, crown, cone), so wind, growth,
 * felling, painting and the fixed tree atlas stay those of the game. Each
 * tree keeps at most four distinct part shapes (the atlas allows 100
 * triangles of distinct shapes per tree), shapes being repeated in place. */

type Add=(items:Placement[],p:Omit<Placement,'x'|'z'> & {dx?:number;dz?:number})=>void;
interface Parts {trunks:Placement[];crowns:Placement[];cones:Placement[]}

const shade=(color:number,f:number)=>{const c=(s:number)=>Math.min(255,Math.round((color>>s&255)*f));return c(16)<<16|c(8)<<8|c(0);};

/** Appends the new tree to the parts; false when the species keeps its
 * historical composition (saguaro cactus). */
export function appendNewTree(parts:Parts,add:Add,r:Resource,turn:number,height:number,color:number):boolean {
  const species=r.species,trunk=species==='birch'?0xd8d6c4:0x6b472b,dark=shade(color,.84),light=shade(color,1.14),key=r.id;
  const roots=(spread:number)=>{for(const a of [turn+.4,turn+2.5,turn+4.4])add(parts.trunks,{dx:.22*Math.sin(a)*spread,dz:.22*Math.cos(a)*spread,y:.05,sx:.9,sy:.1,sz:1.5,ry:a,color:0x5c3c24,key});};
  const body=(scale:number,share:number,c=trunk)=>add(parts.trunks,{y:height*share/2,sx:scale,sy:height*share,sz:scale,color:c,key});
  // Three masses around the crown's centre and one on top, two shapes only.
  const masses=(at:number,big:number,small:number,tall:number,spread:number)=>{
    add(parts.crowns,{y:height*at,sx:big,sy:height*tall,sz:big,ry:turn,color});
    for(const [i,a] of [turn+.9,turn+3.0,turn+5.0].entries())add(parts.crowns,{dx:Math.sin(a)*spread,dz:Math.cos(a)*spread,y:height*(at-.06+i*.03),sx:small,sy:height*tall*.7,sz:small,ry:a,color:i===1?dark:light});
    add(parts.crowns,{dx:.08,dz:.06,y:height*(at+tall*.55),sx:small,sy:height*tall*.7,sz:small,ry:turn+1.7,color:light});
  };
  switch(species){
    case 'saguaro':return false;
    case 'pine':case 'cypress':{
      const w=species==='pine'?1.1:.72;body(1.15,.42);roots(.8);
      for(const [i,at] of [.40,.58,.76].entries())add(parts.cones,{y:height*at,sx:w*(1-i*.22),sy:height*.34,sz:w*(1-i*.22),ry:turn+i*.4,color:i===1?dark:color});
      return true;
    }
    case 'poplar':{
      body(1.05,.55);roots(.7);
      for(const [i,at] of [.48,.66,.84].entries())add(parts.crowns,{y:height*at,sx:.62,sy:height*.20,sz:.62,ry:turn+i*.5,color:i===1?light:color});
      return true;
    }
    case 'palm':{
      body(.9,.86);
      // Fronds: flattened crowns fanned around the top of the trunk.
      for(let i=0;i<5;i++){const a=turn+i*1.257;add(parts.crowns,{dx:Math.sin(a)*.42,dz:Math.cos(a)*.42,y:height*.86,sx:.70,sy:height*.05,sz:.34,ry:a,color:i%2?dark:color});}
      add(parts.crowns,{y:height*.90,sx:.38,sy:height*.08,sz:.38,ry:turn,color:light});
      return true;
    }
    case 'bamboo':{
      for(const [dx,dz] of [[0,0],[.22,.12],[-.16,.20],[.10,-.22]] as const){
        add(parts.trunks,{dx,dz,y:height*.45,sx:.45,sy:height*.9,sz:.45,color:0x9cae5a,key});
        add(parts.crowns,{dx,dz,y:height*.86,sx:.40,sy:height*.14,sz:.40,ry:turn+dx*9,color});
      }
      return true;
    }
    case 'drago':{
      body(1.7,.70,0x8a7a62);roots(1);
      add(parts.crowns,{y:height*.78,sx:1.45,sy:height*.14,sz:1.45,ry:turn,color});
      for(const a of [turn+.6,turn+2.7,turn+4.8])add(parts.crowns,{dx:Math.sin(a)*.55,dz:Math.cos(a)*.55,y:height*.70,sx:.62,sy:height*.10,sz:.62,ry:a,color:dark});
      return true;
    }
    case 'cecropia':{
      body(.95,.70);roots(.8);
      for(const [i,a] of [turn,turn+2.1,turn+4.2].entries())add(parts.crowns,{dx:Math.sin(a)*.35,dz:Math.cos(a)*.35,y:height*(.70+i*.08),sx:.85,sy:height*.08,sz:.85,ry:a,color:i===1?light:color});
      return true;
    }
    case 'willow':{
      body(1.2,.48);roots(1);
      add(parts.crowns,{y:height*.66,sx:1.15,sy:height*.26,sz:1.15,ry:turn,color});
      // Drooping skirts of foliage around and below the main mass.
      for(const a of [turn+.5,turn+2.6,turn+4.7])add(parts.crowns,{dx:Math.sin(a)*.62,dz:Math.cos(a)*.62,y:height*.45,sx:.66,sy:height*.30,sz:.66,ry:a,color:dark});
      return true;
    }
    case 'birch':body(.85,.56);roots(.7);masses(.70,.78,.56,.20,.40);return true;
    case 'maple':body(1.15,.50);roots(1);masses(.66,1.15,.78,.22,.58);return true;
    case 'teak':body(1.05,.62);roots(.9);masses(.76,1.0,.66,.17,.52);return true;
    default:body(1.2,.50);roots(1);masses(.64,1.0,.70,.22,.50);return true;
  }
}
