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
    case 'birch':body(.85,.62);roots(.7);masses(.70,.78,.56,.20,.40);return true;
    case 'maple':body(1.15,.57);roots(1);masses(.66,1.15,.78,.22,.58);return true;
    case 'teak':body(1.05,.69);roots(.9);masses(.76,1.0,.66,.17,.52);return true;
    default:body(1.2,.55);roots(1);masses(.64,1.0,.70,.22,.50);return true;
  }
}

interface PlantParts extends Parts {bushes:Placement[];blades:Placement[];cacti:Placement[];fruit:Placement[]}
/** Wild plants of the new asset set, from the same primitives as their
 * historical forms (bush masses, blades, berries, cactus). False keeps the
 * historical composition (flowers, mushrooms, crops of the zones). */
export function appendNewPlant(parts:PlantParts,add:Add,r:Resource,turn:number,color:number,medicinal:boolean,blighted:boolean):boolean {
  const key=r.id,fruit=-r.id*2-1,dark=shade(color,.84),light=shade(color,1.14);
  const masses=(height:number,width:number)=>{
    add(parts.bushes,{y:height*.55,sx:width,sy:height,sz:width*.95,ry:turn,key});
    for(const [i,a] of [turn+1.1,turn+3.4].entries())add(parts.bushes,{dx:Math.sin(a)*width*.45,dz:Math.cos(a)*width*.45,y:height*.42,sx:width*.62,sy:height*.72,sz:width*.6,ry:a,color:i?dark:light});
  };
  if(medicinal){
    // The reference healroot: a rosette of six leaves around a green bud.
    for(let i=0;i<6;i++){const a=turn+i*Math.PI/3;add(parts.bushes,{dx:Math.sin(a)*.20,dz:Math.cos(a)*.20,y:.16,sx:.12,sy:.07,sz:.28,ry:a,color:blighted?0xa26b32:0x2f7d4e});}
    add(parts.bushes,{y:.30,sx:.16,sy:.18,sz:.16,ry:turn,color:blighted?0x68513a:0x45e088});
    add(parts.fruit,{y:.42,sx:.9,sy:.9,sz:.9,color:blighted?0x68513a:0x6effb5,key:fruit});
    return true;
  }
  switch(r.species){
    case 'agave':for(let i=0;i<8;i++){const a=turn+i*Math.PI/4;add(parts.blades,{dx:Math.sin(a)*.12,dz:Math.cos(a)*.12,y:.22,sx:.14,sy:.44-(i%2)*.08,sz:.62,ry:a,color:i%2?dark:color});}return true;
    case 'pincushion-cactus':
      add(parts.cacti,{y:.20,sx:.36,sy:.40,sz:.36,key});
      for(const a of [turn+.8,turn+3.6])add(parts.cacti,{dx:Math.sin(a)*.24,dz:Math.cos(a)*.24,y:.11,sx:.20,sy:.22,sz:.20,key});
      return true;
    case 'dandelion':
      for(const a of [turn,turn+2.1,turn+4.2])add(parts.blades,{dx:Math.sin(a)*.08,dz:Math.cos(a)*.08,y:.05,sx:.06,sy:.04,sz:.22,ry:a,color:0x5c8053,key});
      add(parts.blades,{y:.09,sx:.03,sy:.16,sz:.03,color:0x5c8053,key});
      add(parts.bushes,{y:.18,sx:.13,sy:.08,sz:.13,ry:turn});
      return true;
    case 'moss':for(const [i,a] of [turn,turn+2.2,turn+4.1].entries())add(parts.bushes,{dx:Math.sin(a)*.16,dz:Math.cos(a)*.16,y:.03,sx:.34-i*.06,sy:.05,sz:.30-i*.05,ry:a,color:i===1?light:color});return true;
    case 'brambles':case 'chokevine':case 'astragalus':case 'low-shrub':masses(.20,.46);return true;
    case 'ambrosia':
      masses(.46,.34);
      for(let i=0;i<5;i++){const a=turn+i*1.257;add(parts.fruit,{dx:Math.sin(a)*.16,dz:Math.cos(a)*.16,y:.40+(i%2)*.06,sx:1.2,sy:1.2,sz:1.2,color:0xe87aa6,key:fruit});}
      return true;
  }
  switch(r.kind){
    case 'daylily':
      for(let i=0;i<5;i++){const a=turn+i*1.257;add(parts.blades,{dx:.07*Math.sin(a),dz:.07*Math.cos(a),y:.18,sx:.07,sy:.32,sz:.36,ry:a,color:0x5ca848,key});}
      for(let i=0;i<6;i++){const a=turn+i*Math.PI/3;add(parts.bushes,{dx:.10*Math.sin(a),dz:.10*Math.cos(a),y:.50,sx:.12,sy:.05,sz:.24,ry:a,color:i%2?0xe8bd42:0xf2c94c});}
      add(parts.bushes,{y:.53,sx:.08,sy:.06,sz:.08,color:0xc9592c});
      return true;
    case 'rose':
      add(parts.blades,{y:.22,sx:.05,sy:.40,sz:.05,color:0x458c3c,key});
      for(let i=0;i<4;i++){const a=turn+i*1.57;add(parts.bushes,{dx:.14*Math.sin(a),dz:.14*Math.cos(a),y:.18,sx:.18,sy:.06,sz:.10,ry:a,color:0x5ca848});}
      for(let i=0;i<6;i++){const a=turn+i*1.047;add(parts.bushes,{dx:.06*Math.sin(a),dz:.06*Math.cos(a),y:.43+(i%2)*.03,sx:.12,sy:.07,sz:.12,ry:a,color:blighted?0x68513a:i%2?0xc93b4a:0xa82a3a});}
      return true;
    case 'strawberry':
      masses(.12,.32);
      for(let i=0;i<5;i++){const a=turn+i*2.4;add(parts.fruit,{dx:.18*Math.sin(a),dz:.18*Math.cos(a),y:.16+(i%2)*.04,sx:.95,sy:1.2,sz:.95,color:blighted?0x68513a:0xd63c38,key:fruit});}
      return true;
    case 'tinctoria':case 'psychoid':case 'smokeleaf':{
      const flower=r.kind==='tinctoria'?0xb885be:r.kind==='psychoid'?0x9cc85a:0x7fb054;
      for(let i=0;i<4;i++){const a=turn+i*1.57,dx=.16*Math.sin(a),dz=.16*Math.cos(a);
        add(parts.blades,{dx,dz,y:.20,sx:.08,sy:.40,sz:.18,color:i%2?dark:color,ry:a});
        add(parts.fruit,{dx:dx*.8,dz:dz*.8,y:.40,sx:1.2,sy:1,sz:1.2,color:blighted?0x68513a:flower,key:fruit});}
      return true;
    }
  }
  if(r.species==='glowstool'||r.species==='agarilux'||r.species==='bryolux'){
    const h=r.species==='agarilux'?.62:r.species==='bryolux'?.3:.42;
    for(const [i,[dx,dz,f]] of ([[0,0,1],[.16,.10,.6],[-.12,.14,.5]] as const).entries()){
      add(parts.trunks,{dx,dz,y:h*f*.42,sx:.12*f+.04,sy:h*f*.8,sz:.12*f+.04,color:0xe8dfd0,key});
      add(parts.crowns,{dx,dz,y:h*f*.86,sx:h*f*.9,sy:h*f*.24,sz:h*f*.9,ry:turn+i,color:i?light:color});
    }
    return true;
  }
  if(r.kind==='berries'){
    masses(.40,.44);
    for(let i=0;i<8;i++){const a=turn+i*2.4;add(parts.fruit,{dx:Math.sin(a)*(.18+(i%3)*.04),dz:Math.cos(a)*(.18+(i%3)*.04),y:.30+(i%3)*.08,sx:1,sy:1,sz:1,color:blighted?0x68513a:0xb96f63,key:fruit});}
    return true;
  }
  if(r.kind==='wild-plant'){masses(.40,.44);return true;}
  return false;
}

/** Stumps of the new asset set: a cut trunk with spreading roots and, when
 * felled, its pale ringed top; burned stumps stay dark and taller. */
export function appendNewStump(parts:Parts&{bushes:Placement[]},add:Add,r:Resource,turn:number):void {
  const burned=r.species==='burned-stump',h=burned?.5:.28,key=r.id;
  add(parts.trunks,{y:h/2,sx:1.5,sy:h,sz:1.5,ry:turn,color:burned?0x2c2420:0x6b472b,key});
  for(let i=0;i<4;i++){const a=turn+i*1.57+.3;add(parts.trunks,{dx:.18*Math.sin(a),dz:.18*Math.cos(a),y:.05,sx:.6,sy:.1,sz:1.7,ry:a,color:burned?0x2c2420:0x5c3c24,key});}
  if(r.species==='chopped-stump'){add(parts.bushes,{y:h,sx:.25,sy:.03,sz:.25,color:0xd8bf8a,key});add(parts.bushes,{y:h+.012,sx:.12,sy:.02,sz:.12,color:0xb59c6e,key});}
}
