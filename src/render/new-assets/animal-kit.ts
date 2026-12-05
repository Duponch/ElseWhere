import * as THREE from 'three/webgpu';
import type {BestiaryGroup,BestiaryMaterial,BestiaryMesh} from '../origami/bestiary-types';
import {BESTIARY_PAINT_DESCRIPTORS} from '../origami/bestiary-paint-descriptors';
import {bestiaryPaintProfile} from '../origami/reference-profiles';
import {animalCore256,isAnimalSpecies256} from '../../sim/animal-core-v256';
import {CORE_ANIMAL_BODIES_256} from '../../sim/animal-anatomy-data-v256';

/** Animals of the new asset set, in the blocky style of the reference page's
 * animals (pig, goat, husky, bison, grizzly, duck…): tapered torso, box head
 * and muzzle, block legs with hooves or paws, cone ears and horns. Each
 * species is a short recipe over one kit. The result has the shape the game's
 * animal compiler already reads (limb groups at the hips, head and tail
 * groups, named eyes, ears and tusks), so poses, walking, growth, wounds,
 * corpses, cargo and painting stay those of the game.
 * Frame: +x forward, +z the animal's left, y up, feet at 0, torso length 1. */

type Plan='hoof'|'paw'|'bird'|'insect'|'snake'|'monkey'|'turtle';
interface Recipe {
  readonly plan:Plan;readonly coat:number;readonly belly?:number;readonly leg?:number;readonly foot?:number;readonly head?:number;readonly muzzle?:number;
  /** Leg length, torso height and width, head size, all relative to the torso length. */
  readonly legs?:number;readonly height?:number;readonly width?:number;readonly headSize?:number;readonly neck?:number;
  readonly ears?:'up'|'down'|'round'|'long'|'none';readonly tail?:'short'|'long'|'bushy'|'curl'|'flat'|'none';
  readonly horns?:'goat'|'bison'|'ram'|'antler'|'rhino'|'thrumbo'|'nub';readonly hump?:boolean;readonly tusks?:boolean;readonly trunk?:boolean;readonly mane?:number;readonly spots?:number;
}

const R:Readonly<Record<string,Recipe>>={
  // Hoofed animals.
  cow:{plan:'hoof',coat:0xe9e4d8,belly:0xe9e4d8,spots:0x2c2926,head:0xe9e4d8,muzzle:0xd9a0a0,legs:.62,height:.5,width:.42,ears:'down',tail:'long',horns:'nub'},
  muffalo:{plan:'hoof',coat:0x7a6a56,belly:0x5c4a36,legs:.55,height:.58,width:.48,ears:'down',tail:'short',horns:'bison',mane:0x5c4a36,hump:true},
  bison:{plan:'hoof',coat:0x5c3e26,belly:0x4a3220,legs:.5,height:.6,width:.5,ears:'down',tail:'short',horns:'bison',mane:0x3b2618,hump:true},
  yak:{plan:'hoof',coat:0x3b2f2a,belly:0x2c2420,legs:.5,height:.58,width:.5,ears:'down',tail:'bushy',horns:'bison',mane:0x2c2420},
  sheep:{plan:'hoof',coat:0xf2ecdc,head:0x2c2926,leg:0x2c2926,legs:.55,height:.55,width:.5,ears:'down',tail:'short'},
  goat:{plan:'hoof',coat:0xe8e0cf,leg:0x9c866b,muzzle:0x9c866b,legs:.62,height:.48,width:.4,ears:'down',tail:'short',horns:'goat'},
  ibex:{plan:'hoof',coat:0x9c7a52,belly:0xe8e0cf,legs:.66,height:.46,width:.38,ears:'up',tail:'short',horns:'ram'},
  pig:{plan:'hoof',coat:0xe6a8a2,muzzle:0xd4857e,leg:0xd4857e,legs:.36,height:.52,width:.5,ears:'up',tail:'curl'},
  'wild-boar':{plan:'hoof',coat:0x5c4636,muzzle:0x3b2f2a,legs:.4,height:.55,width:.48,ears:'up',tail:'short',tusks:true,mane:0x2c2420},
  alpaca:{plan:'hoof',coat:0xe8d8b8,legs:.7,height:.45,width:.38,neck:.7,ears:'up',tail:'short'},
  dromedary:{plan:'hoof',coat:0xc9a36a,legs:.85,height:.45,width:.38,neck:.6,ears:'round',tail:'long',hump:true},
  donkey:{plan:'hoof',coat:0x8a8178,belly:0xd8d2c4,muzzle:0xd8d2c4,legs:.7,height:.48,width:.38,neck:.4,ears:'long',tail:'long'},
  horse:{plan:'hoof',coat:0x7a4e2c,legs:.8,height:.48,width:.36,neck:.5,ears:'up',tail:'long',mane:0x2c2018},
  deer:{plan:'hoof',coat:0x9c6a3e,belly:0xe8dcc4,legs:.85,height:.42,width:.34,neck:.4,ears:'up',tail:'short',horns:'antler'},
  elk:{plan:'hoof',coat:0x7a5a3a,belly:0xc9b48e,legs:.85,height:.45,width:.36,neck:.45,ears:'up',tail:'short',horns:'antler'},
  caribou:{plan:'hoof',coat:0x8a7a66,belly:0xe9e4d8,legs:.8,height:.45,width:.38,neck:.4,ears:'up',tail:'short',horns:'antler',mane:0xe9e4d8},
  gazelle:{plan:'hoof',coat:0xc99a5c,belly:0xf2ecdc,legs:.85,height:.38,width:.3,neck:.4,ears:'up',tail:'short',horns:'goat'},
  boomalope:{plan:'hoof',coat:0x9c8a6a,belly:0xd8d2c4,legs:.62,height:.48,width:.42,ears:'up',tail:'short',hump:true},
  thrumbo:{plan:'hoof',coat:0xe8eaee,belly:0xd0d4da,legs:.6,height:.58,width:.48,ears:'down',tail:'bushy',horns:'thrumbo',mane:0xd0d4da},
  rhinoceros:{plan:'hoof',coat:0x8a8a86,legs:.42,height:.6,width:.52,ears:'up',tail:'short',horns:'rhino'},
  elephant:{plan:'hoof',coat:0x8a8f94,legs:.62,height:.66,width:.56,ears:'round',tail:'short',tusks:true,trunk:true,headSize:1.25},
  // Paws.
  'grizzly-bear':{plan:'paw',coat:0x6b472b,muzzle:0xa07a52,legs:.42,height:.6,width:.5,ears:'round',tail:'none',headSize:1.1},
  'polar-bear':{plan:'paw',coat:0xf2f0ea,muzzle:0xd8d2c4,legs:.42,height:.6,width:.5,ears:'round',tail:'none',headSize:1.1},
  husky:{plan:'paw',coat:0x737e8a,belly:0xf0f2f5,leg:0xf0f2f5,muzzle:0xf0f2f5,legs:.55,height:.46,width:.38,ears:'up',tail:'curl'},
  'labrador-retriever':{plan:'paw',coat:0xd9b16a,muzzle:0xc99a5c,legs:.55,height:.46,width:.38,ears:'down',tail:'long'},
  'yorkshire-terrier':{plan:'paw',coat:0x6b5a4a,head:0xc99a5c,leg:0xc99a5c,legs:.45,height:.45,width:.38,ears:'up',tail:'short'},
  cat:{plan:'paw',coat:0x8a8178,belly:0xe9e4d8,legs:.5,height:.4,width:.34,ears:'up',tail:'long'},
  'timber-wolf':{plan:'paw',coat:0x7a7268,belly:0xd8d2c4,legs:.6,height:.46,width:.38,ears:'up',tail:'bushy'},
  'arctic-wolf':{plan:'paw',coat:0xe9e4d8,legs:.6,height:.46,width:.38,ears:'up',tail:'bushy'},
  warg:{plan:'paw',coat:0x3b3530,belly:0x5c4a36,legs:.6,height:.52,width:.44,ears:'up',tail:'bushy',headSize:1.15,mane:0x2c2420},
  'red-fox':{plan:'paw',coat:0xc9592c,belly:0xf2ecdc,leg:0x2c2420,legs:.5,height:.4,width:.34,ears:'up',tail:'bushy'},
  'arctic-fox':{plan:'paw',coat:0xf2f0ea,legs:.5,height:.4,width:.34,ears:'up',tail:'bushy'},
  'fennec-fox':{plan:'paw',coat:0xe0c08a,belly:0xf2ecdc,legs:.5,height:.4,width:.32,ears:'long',tail:'bushy'},
  cougar:{plan:'paw',coat:0xc9a06a,belly:0xe9e4d8,legs:.55,height:.42,width:.36,ears:'round',tail:'long'},
  panther:{plan:'paw',coat:0x2c2926,legs:.55,height:.42,width:.36,ears:'round',tail:'long'},
  lynx:{plan:'paw',coat:0xb59c6e,spots:0x6b5a4a,legs:.58,height:.42,width:.36,ears:'up',tail:'short'},
  megasloth:{plan:'paw',coat:0x7a6a56,legs:.5,height:.62,width:.52,ears:'none',tail:'short',headSize:.9},
  alphabeaver:{plan:'paw',coat:0x6b472b,legs:.3,height:.5,width:.46,ears:'round',tail:'flat',tusks:true},
  capybara:{plan:'paw',coat:0x9c6a3e,legs:.35,height:.55,width:.48,ears:'round',tail:'none'},
  raccoon:{plan:'paw',coat:0x8a8178,muzzle:0xe9e4d8,legs:.4,height:.45,width:.4,ears:'round',tail:'bushy',spots:0x2c2926},
  squirrel:{plan:'paw',coat:0x9c5a32,belly:0xe9e4d8,legs:.4,height:.42,width:.36,ears:'up',tail:'bushy'},
  chinchilla:{plan:'paw',coat:0xb8b8b4,legs:.35,height:.55,width:.48,ears:'round',tail:'bushy'},
  'guinea-pig':{plan:'paw',coat:0xc99a5c,spots:0xf2ecdc,legs:.25,height:.55,width:.5,ears:'round',tail:'none'},
  rat:{plan:'paw',coat:0x7a7268,legs:.3,height:.45,width:.4,ears:'round',tail:'long'},
  boomrat:{plan:'paw',coat:0x9c6a5a,legs:.3,height:.5,width:.44,ears:'round',tail:'long'},
  hare:{plan:'paw',coat:0xa08a6a,belly:0xe9e4d8,legs:.45,height:.5,width:.4,ears:'long',tail:'short'},
  'snow-hare':{plan:'paw',coat:0xf2f0ea,legs:.45,height:.5,width:.4,ears:'long',tail:'short'},
  iguana:{plan:'paw',coat:0x5c8a4a,belly:0x9cb86a,legs:.22,height:.3,width:.36,ears:'none',tail:'long',mane:0x3b5a2a},
  // Other plans.
  chicken:{plan:'bird',coat:0xf2ecdc,head:0xf2ecdc,muzzle:0xe8bd42,leg:0xe8bd42,mane:0xc94238},
  duck:{plan:'bird',coat:0xe8e2d5,head:0x266b4c,muzzle:0xe88b26,leg:0xe88b26},
  goose:{plan:'bird',coat:0xf2f0ea,head:0xf2f0ea,muzzle:0xe88b26,leg:0xe88b26,neck:.6},
  turkey:{plan:'bird',coat:0x5c4636,head:0xc94238,muzzle:0xd8b860,leg:0xc9a36a,mane:0xc94238},
  emu:{plan:'bird',coat:0x5c4a3a,head:0x3a4a5a,muzzle:0x2c2926,leg:0x5c5347,legs:1.3,neck:.9},
  ostrich:{plan:'bird',coat:0x2c2926,belly:0xf2ecdc,head:0xd8c0a8,muzzle:0xd8a070,leg:0xd8b8a0,legs:1.5,neck:1.1},
  cassowary:{plan:'bird',coat:0x1f1d1b,head:0x3a70a8,muzzle:0x2c2926,leg:0x5c5347,legs:1.2,neck:.6,mane:0xc94238},
  megascarab:{plan:'insect',coat:0x3a4a5a,head:0x2c3a48,leg:0x2c3238},
  spelopede:{plan:'insect',coat:0x6b5a3a,head:0x5c4a2a,leg:0x3b3020},
  megaspider:{plan:'insect',coat:0x4a3a2a,head:0x3b2f20,leg:0x2c2418,height:.5},
  cobra:{plan:'snake',coat:0x8a7a3a,belly:0xd8c890,head:0x6b5a2a},
  monkey:{plan:'monkey',coat:0x7a5a3a,muzzle:0xd8b898,tail:'long'},
  tortoise:{plan:'turtle',coat:0x6b5a3a,leg:0x8a8a6a,head:0x8a8a6a,spots:0x4a3a2a},
};
/** Species compiled by the bestiary from the kit: those with a recipe and
 * the native anatomy it reads. The seven oldest species (hares, deer,
 * muffalo, gazelle, dromedary, red fox) keep their original compiler, which
 * reads the same kit through its piece names. */
export const KIT_ANIMAL_SPECIES:ReadonlySet<string>=new Set(Object.keys(R).filter(species=>isAnimalSpecies256(species)));

const LEG_DEFS=new Set(['Leg','InsectLeg','BirdLeg','TurtleLeg']);
function nativeLimbs(species:string):{legs:number;arms:number} {
  if(!isAnimalSpecies256(species))return {legs:4,arms:0};
  const rows=CORE_ANIMAL_BODIES_256[animalCore256(species).race.body];
  return {legs:rows.filter(row=>row.depth==='outside'&&LEG_DEFS.has(row.defId)).length,arms:rows.filter(row=>row.depth==='outside'&&row.defId==='Arm').length};
}

/** Nearest painted gouache of the bestiary for an authored colour. */
const paints=BESTIARY_PAINT_DESCRIPTORS.map(d=>({key:d.sourceKey,color:parseInt(String(d.config.baseColor).slice(1),16)}));
const materials=new Map<number,BestiaryMaterial>();
function material(color:number):BestiaryMaterial {
  let found=materials.get(color);if(found)return found;
  const distance=(c:number)=>((c>>16&255)-(color>>16&255))**2+((c>>8&255)-(color>>8&255))**2+((c&255)-(color&255))**2;
  const paint=paints.reduce((best,p)=>distance(p.color)<distance(best.color)?p:best,paints[0]!);
  found=new THREE.MeshBasicMaterial({color}) as BestiaryMaterial;
  found.userData.referencePaintIndex=bestiaryPaintProfile(paint.key);found.userData.referencePaintProfileKey=`best46:${paint.key}`;
  materials.set(color,found);return found;
}
/** Names read by the original animal compiler (the bestiary reads roles). */
const NAMES:Readonly<Record<string,string>>={hoof:'hoofMesh',paw:'hoofMesh',foot:'hoofMesh',hand:'hoofMesh','left-eye':'eye','right-eye':'eye','left-ear':'ear','right-ear':'ear',
  jaw:'snout',nose:'nose',neck:'neck',hump:'hump','left-tusk':'tusk','right-tusk':'tusk',leg:'leg',arm:'leg'};
function mesh(geometry:THREE.BufferGeometry,color:number,at:readonly number[],role?:string,rot?:readonly number[]):BestiaryMesh {
  const flat=geometry.index?geometry.toNonIndexed():geometry;if(flat!==geometry)geometry.dispose();
  const m=new THREE.Mesh(flat,material(color)) as unknown as BestiaryMesh;m.position.set(at[0]!,at[1]!,at[2]!);
  if(rot)m.rotation.set(rot[0]!,rot[1]!,rot[2]!);if(role){m.userData.referenceAnatomyRole=role;m.name=NAMES[role]??role;}return m;
}
/** True when the kit has a recipe for the species, whichever compiler reads it. */
export const hasKitRecipe=(species:string):boolean=>Object.hasOwn(R,species);
const box=(w:number,h:number,d:number)=>new THREE.BoxGeometry(w,h,d);
const taper=(top:number,bottom:number,h:number,seg=4)=>new THREE.CylinderGeometry(top,bottom,h,seg).rotateY(Math.PI/4);
const shade=(color:number,f:number)=>{const c=(s:number)=>Math.min(255,Math.round((color>>s&255)*f));return c(16)<<16|c(8)<<8|c(0);};

/** The species' new-style source group, or undefined without a recipe. */
export function buildKitAnimal(species:string):BestiaryGroup|undefined {
  const recipe=R[species];if(!recipe)return;
  const {legs:legCount,arms}=nativeLimbs(species);
  const root=new THREE.Group() as BestiaryGroup,head=new THREE.Group(),limbs:THREE.Object3D[]=[];
  const coat=recipe.coat,legColor=recipe.leg??shade(coat,.86),foot=recipe.foot??shade(legColor,.55),headColor=recipe.head??coat,muzzle=recipe.muzzle??shade(headColor,.9);
  root.userData={headGroup:head,legs:limbs,primaryMaterial:material(coat),newAssetKit:true} as BestiaryGroup['userData'];
  const tailGroup=new THREE.Group();
  const limb=(x:number,z:number,hip:number,length:number,thick:number,footRole:string,kind?:string)=>{
    const g=new THREE.Group();g.position.set(x,hip,z);
    g.add(mesh(box(thick,length*.88,thick),legColor,[0,-length*.44,0],kind==='arm'?'arm':'leg'));
    g.add(mesh(box(thick*1.2,length*.14,thick*1.25),foot,[thick*.1,-length*.93,0],footRole));
    if(kind)g.userData.referenceLimbKind=kind;limbs.push(g);root.add(g);
  };
  const eyes=(x:number,y:number,half:number,size:number,color=0x1f1d1b)=>{for(const side of [-1,1])head.add(mesh(box(size,size,size*.6),color,[x,y,side*half],side>0?'left-eye':'right-eye'));};
  switch(recipe.plan){
    case 'hoof':case 'paw':{
      const L=recipe.legs??.55,H=recipe.height??.48,W=recipe.width??.4,hip=L,body=hip+H/2,headSize=(recipe.headSize??1)*H*.62,neck=recipe.neck??.15;
      root.add(mesh(taper(W*.55,W*.62,1,4).rotateZ(Math.PI/2),coat,[0,body,0]));
      if(recipe.belly)root.add(mesh(box(.7,H*.35,W*.9),recipe.belly,[0,body-H*.3,0]));
      if(recipe.spots)for(const [x,z] of [[.2,W*.36],[-.25,-W*.36],[-.05,W*.36]] as const)root.add(mesh(box(.16,H*.4,.02),recipe.spots,[x,body+.02,z]));
      if(recipe.hump)root.add(mesh(new THREE.IcosahedronGeometry(H*.42,0).scale(1.2,.7,1),shade(coat,.92),[recipe.plan==='hoof'&&neck>.3?-.05:.15,body+H*.42,0],'hump'));
      if(recipe.mane)root.add(mesh(box(.5,H*.3,W*.5),recipe.mane,[.32,body+H*.32,0]));
      for(const [x,side] of [[.36,1],[.36,-1],[-.36,1],[-.36,-1]] as const)if(limbs.length<legCount)limb(x,side*W*.3,hip,L,recipe.plan==='hoof'?.11:.13,recipe.plan==='hoof'?'hoof':'paw');
      // Neck, then the head group at its top.
      const neckTop:[number,number]=[.5+neck*.35,body+H*.3+neck*.55];
      root.add(mesh(taper(headSize*.32,headSize*.42,Math.max(.12,neck+.12)),coat,[.47+neck*.18,body+H*.15+neck*.28,0],'neck',[0,0,-.55]));
      head.position.set(neckTop[0],neckTop[1],0);
      head.add(mesh(box(headSize*.9,headSize*.8,headSize*.72),headColor,[headSize*.3,0,0],'head'));
      if(!recipe.trunk)head.add(mesh(box(headSize*.5,headSize*.42,headSize*.48),muzzle,[headSize*.86,-headSize*.15,0],'jaw'));
      head.add(mesh(box(headSize*.14,headSize*.12,headSize*.22),0x2c2926,[headSize*1.1,-headSize*.08,0],'nose'));
      eyes(headSize*.62,headSize*.12,headSize*.37,headSize*.12);
      const ear=recipe.ears??'up';
      if(ear!=='none')for(const side of [-1,1]){
        const g=ear==='round'?new THREE.CylinderGeometry(headSize*.16,headSize*.16,headSize*.06,6).rotateX(Math.PI/2):new THREE.ConeGeometry(headSize*.13,headSize*(ear==='long'?.62:.34),4);
        const tilt=ear==='down'?[side*1.2,0,.4]:ear==='round'?[0,0,0]:[side*-.2,0,-.15];
        head.add(mesh(g,ear==='round'?shade(headColor,.8):headColor,[headSize*.1,headSize*(ear==='down'?.18:.52),side*headSize*.34],side>0?'left-ear':'right-ear',tilt));
      }
      const horn=(color:number)=>{for(const side of [-1,1]){
        switch(recipe.horns){
          case 'goat':head.add(mesh(new THREE.ConeGeometry(headSize*.07,headSize*.55,5),color,[0,headSize*.62,side*headSize*.18],undefined,[side*.2,0,.75]));break;
          case 'ram':head.add(mesh(new THREE.TorusGeometry(headSize*.22,headSize*.07,4,8,Math.PI*1.4),color,[-headSize*.05,headSize*.4,side*headSize*.34],undefined,[0,Math.PI/2,0]));break;
          case 'bison':head.add(mesh(new THREE.ConeGeometry(headSize*.08,headSize*.4,5),color,[headSize*.1,headSize*.48,side*headSize*.42],undefined,[side*-.9,0,0]));break;
          case 'nub':head.add(mesh(new THREE.ConeGeometry(headSize*.06,headSize*.2,5),color,[headSize*.1,headSize*.48,side*headSize*.28],undefined,[side*-.5,0,0]));break;
          case 'antler':
            head.add(mesh(box(headSize*.06,headSize*.8,headSize*.06),color,[0,headSize*.78,side*headSize*.24],undefined,[side*-.3,0,0]));
            head.add(mesh(box(headSize*.38,headSize*.06,headSize*.06),color,[headSize*.08,headSize*1.0,side*headSize*.36],undefined,[side*-.3,0,.4]));
            break;
        }
      }
        if(recipe.horns==='rhino'||recipe.horns==='thrumbo')head.add(mesh(new THREE.ConeGeometry(headSize*.12,headSize*(recipe.horns==='thrumbo'?.9:.5),5),color,[headSize*(recipe.horns==='thrumbo'?.55:.95),headSize*(recipe.horns==='thrumbo'?.62:.25),0],undefined,[0,0,recipe.horns==='thrumbo'?-.45:-.35]));
      };
      if(recipe.horns)horn(recipe.horns==='thrumbo'?0xe3b448:0x4a423a);
      if(recipe.tusks)for(const side of [-1,1])head.add(mesh(new THREE.ConeGeometry(headSize*.05,headSize*.45,5),0xf2ecdc,[headSize*.95,-headSize*.32,side*headSize*.2],side>0?'left-tusk':'right-tusk',[0,0,-1.9]));
      if(recipe.trunk){const trunk=new THREE.Group();trunk.add(mesh(taper(headSize*.1,headSize*.16,headSize*1.1),coat,[headSize*.88,-headSize*.55,0],'trunk',[0,0,.25]));head.add(trunk);}
      root.add(head);
      const tail=recipe.tail??'short';
      if(tail!=='none'){
        tailGroup.position.set(-.5,body+H*.2,0);
        const g=tail==='bushy'?taper(.07,.1,.38):tail==='flat'?box(.32,.04,.18):taper(.025,.04,tail==='long'?.5:tail==='curl'?.18:.16);
        tailGroup.add(mesh(g,tail==='bushy'?(recipe.belly??coat):coat,[tail==='flat'?-.16:-.08,tail==='long'?-.2:0,0],'tail',tail==='flat'?[0,0,0]:[0,0,tail==='curl'?.9:tail==='long'?-.5:-.9]));
        root.add(tailGroup);
      }
      break;
    }
    case 'bird':{
      const L=recipe.legs??.6,body=L+.28,neck=recipe.neck??.3;
      root.add(mesh(new THREE.IcosahedronGeometry(.5,1).scale(1,.62,.66),coat,[0,body,0]));
      if(recipe.belly)root.add(mesh(new THREE.IcosahedronGeometry(.38,0).scale(1,.5,.6),recipe.belly,[.05,body-.12,0]));
      for(const side of [-1,1])root.add(mesh(box(.5,.18,.05),shade(coat,.85),[-.04,body+.02,side*.32],side>0?'left-wing':'right-wing',[0,0,-.15]));
      for(const side of [1,-1])if(limbs.length<legCount)limb(.02,side*.12,body-.2,L,.05,'foot');
      root.add(mesh(taper(.07,.1,neck+.1),recipe.head??coat,[.36,body+.18+neck*.4,0],'neck',[0,0,-.35]));
      head.position.set(.42+neck*.15,body+.25+neck*.8,0);
      head.add(mesh(new THREE.IcosahedronGeometry(.14,0),recipe.head??coat,[0,0,0],'head'));
      head.add(mesh(new THREE.ConeGeometry(.05,.18,4),muzzle,[.18,-.02,0],'beak',[0,0,-Math.PI/2]));
      eyes(.08,.04,.12,.04);
      if(recipe.mane)head.add(mesh(box(.12,.1,.04),recipe.mane,[.02,.14,0]));
      root.add(head);
      tailGroup.position.set(-.48,body+.08,0);tailGroup.add(mesh(box(.24,.08,.3),shade(coat,.8),[-.1,.06,0],'tail',[0,0,.5]));root.add(tailGroup);
      break;
    }
    case 'insect':{
      const body=.34,H=recipe.height??.4;
      root.add(mesh(new THREE.IcosahedronGeometry(.42,0).scale(1.2,H*1.6,.9),coat,[-.12,body,0]));
      root.add(mesh(new THREE.IcosahedronGeometry(.24,0).scale(1,.9,.9),shade(coat,.9),[.3,body,0]));
      for(let i=0;i<legCount;i++){const pair=Math.floor(i/2),side=i%2?-1:1,x=.38-pair*.3;
        const g=new THREE.Group();g.position.set(x,body,side*.2);
        g.add(mesh(box(.06,.3,.06),legColor,[0,-.06,side*.16],'leg',[side*.9,0,0]));
        g.add(mesh(box(.06,.34,.06),shade(legColor,.8),[0,-.2,side*.32],'foot',[side*-.35,0,0]));
        limbs.push(g);root.add(g);}
      head.position.set(.5,body,0);
      head.add(mesh(new THREE.IcosahedronGeometry(.16,0),recipe.head??coat,[.06,0,0],'head'));
      for(const side of [-1,1])head.add(mesh(new THREE.ConeGeometry(.04,.2,4),shade(recipe.head??coat,.7),[.24,-.04,side*.08],'jaw',[0,side*.3,-Math.PI/2]));
      eyes(.14,.08,.11,.06,0xc94238);
      root.add(head);
      break;
    }
    case 'snake':{
      for(let i=0;i<5;i++)root.add(mesh(taper(.09-i*.008,.1-i*.008,.26,6).rotateZ(Math.PI/2),i%2?coat:shade(coat,.9),[.32-i*.22,.09,Math.sin(i*1.4)*.1],undefined,[0,i%2?.4:-.4,0]));
      if(recipe.belly)root.add(mesh(box(.9,.03,.12),recipe.belly,[-.1,.02,0]));
      head.position.set(.56,.14,0);
      head.add(mesh(box(.2,.1,.16),recipe.head??coat,[.05,0,0],'head'));
      head.add(mesh(box(.12,.12,.34),shade(coat,.85),[-.06,.04,0],'neck'));
      eyes(.1,.04,.08,.03,0xe8bd42);
      root.add(head);
      tailGroup.position.set(-.6,.06,0);tailGroup.add(mesh(new THREE.ConeGeometry(.06,.3,6),coat,[-.12,0,.05],'tail',[0,0,Math.PI/2]));root.add(tailGroup);
      break;
    }
    case 'monkey':{
      const hip=.5,body=.75;
      root.add(mesh(taper(.24,.3,.62).rotateZ(.5),coat,[0,body,0]));
      limb(-.12,.16,hip,.5,.1,'foot');limb(-.12,-.16,hip,.5,.1,'foot');
      if(arms>0){limb(.22,.24,body+.18,.55,.08,'hand','arm');limb(.22,-.24,body+.18,.55,.08,'hand','arm');}
      head.position.set(.3,body+.38,0);
      head.add(mesh(box(.3,.28,.28),coat,[0,0,0],'head'));
      head.add(mesh(box(.12,.16,.22),muzzle,[.14,-.02,0],'jaw'));
      eyes(.15,.06,.08,.04);
      for(const side of [-1,1])head.add(mesh(new THREE.CylinderGeometry(.06,.06,.03,6).rotateX(Math.PI/2),muzzle,[0,.02,side*.16],side>0?'left-ear':'right-ear'));
      root.add(head);
      tailGroup.position.set(-.3,body-.1,0);tailGroup.add(mesh(taper(.025,.035,.6),coat,[-.2,.1,0],'tail',[0,0,-.9]));root.add(tailGroup);
      break;
    }
    case 'turtle':{
      const body=.3;
      root.add(mesh(new THREE.IcosahedronGeometry(.5,1).scale(1,.5,.82),coat,[0,body,0]));
      if(recipe.spots)for(const [x,z] of [[.12,.16],[-.14,-.12],[.0,0]] as const)root.add(mesh(box(.16,.06,.16),recipe.spots,[x,body+.22,z]));
      for(const [x,side] of [[.3,1],[.3,-1],[-.3,1],[-.3,-1]] as const)if(limbs.length<legCount)limb(x,side*.32,.2,.2,.1,'foot');
      head.position.set(.5,body,0);
      head.add(mesh(box(.18,.14,.16),recipe.head??legColor,[.06,0,0],'head'));
      head.add(mesh(taper(.06,.07,.14).rotateZ(Math.PI/2),recipe.head??legColor,[-.06,-.02,0],'neck'));
      eyes(.12,.03,.08,.03);
      root.add(head);
      tailGroup.position.set(-.5,body-.06,0);tailGroup.add(mesh(new THREE.ConeGeometry(.04,.12,5),legColor,[-.04,0,0],'tail',[0,0,Math.PI/2]));root.add(tailGroup);
      break;
    }
  }
  if(tailGroup.children.length)root.userData.tailGroup=tailGroup;
  root.updateMatrixWorld(true);
  return root;
}
