import {WORN_UTILITY_DYE_417} from '../pawn-apparel-bits';
import * as THREE from 'three/webgpu';
import {APPAREL} from '../../sim/apparel-rules';
import {PAWN_MODEL_SCALE} from '../../world/scale';
import {RESIDENT_WEAPON_VISUALS269,LONG_GUNS_342} from '../weapon-shape';
import {buildOrigamiHumanReference,humanBox,humanVerticalPrism,HUMAN_REFERENCE_BIND,HUMAN_REFERENCE_PIGMENTS,HUMAN_PAINT_PROFILES as P,type HumanPoint,type OrigamiHumanPart,type HumanPaintProfile} from './human-reference';
import {registerReferencePaintProfile} from './reference-profiles';
import {createReferenceEdgeGeometry,createPhysicalEdgeWearGeometry} from './reference-edges';
import {WORK_TOOL} from './work-tools';
import {HUMAN_CHEST_LOWER_Y,HUMAN_CHEST_PEAK_X,HUMAN_CHEST_UPPER_Y,HUMAN_CHEST_Y,humanChestRise,humanTorsoFraction} from '../human-bind-fit';
import {HUMAN_HEADGEAR_CLEARANCE,HUMAN_OPEN_HEADGEAR_RIMS,HUMAN_HAIR_BOXES,HUMAN_HAIR_SWEEP_SLOPE,humanHairFitTag} from '../human-headgear-fit';
import {currentAssetSet} from '../asset-set';
import {newHeldWeaponColor} from '../new-assets/held-weapons';
const heldColor=(color:number)=>currentAssetSet()==='new'?newHeldWeaponColor(color):color;

/** A uniform change of model units, never a remapping of the old anatomy. */
export const HUMAN_REFERENCE_SCALE=1.04/1.22;
export const ORIGAMI_HUMAN_BIND:Readonly<Record<keyof typeof HUMAN_REFERENCE_BIND,number>>=Object.freeze({
  hipY:.56*HUMAN_REFERENCE_SCALE,headY:1.22*HUMAN_REFERENCE_SCALE,shoulderY:1.12*HUMAN_REFERENCE_SCALE,
  shoulderX:.32*HUMAN_REFERENCE_SCALE,hipX:.13*HUMAN_REFERENCE_SCALE,handY:.82*HUMAN_REFERENCE_SCALE,
  handZ:0,kneeY:.35*HUMAN_REFERENCE_SCALE,footY:.08*HUMAN_REFERENCE_SCALE,
});
// Disjoint from all current resident weapon and work-prop tags. The original
// recon tag -9 is also the EMP launcher, so the new rig gives armor its own tag.
export const ORIGAMI_DUSTER_DYE=-40;
export const ORIGAMI_PARKA_DYE=-41;
export const ORIGAMI_RECON_ARMOR_DYE=-42;
/** Schema 353 hats, parts of the rig only once a hat is worn (worn codes 12, 14). */
export const COWBOY_HAT_DYE353=-43;
export const BOWLER_HAT_DYE353=-44;
/** The visible envelopes are separated in bind space, before any camera or
 * bone transform. Expand the thin caps less than the standing sides. */
const APPAREL_CLEARANCE={middle:.006,shell:.012,headgear:HUMAN_HEADGEAR_CLEARANCE} as const;

/** Registration is metadata only; rasterization is owned by the renderer. */
export function humanReferencePaintProfiles():Readonly<Record<keyof typeof P,number>> {
  return Object.fromEntries(Object.entries(P).map(([name,index])=>{
    const config=HUMAN_REFERENCE_PIGMENTS[index];return [name,registerReferencePaintProfile(`human:${name}:${config.baseColor}`,config)];
  })) as Record<keyof typeof P,number>;
}

/** Actual appearance masks still select their original 15 hair and five beard
 * identities. The crown and bun use the reference's exact hair dimensions;
 * the other existing identities are cut around that same new reference head. */
function appearanceParts():OrigamiHumanPart[] {
  const parts:OrigamiHumanPart[]=[],head:HumanPoint=[0,1.22,0];
  HUMAN_HAIR_BOXES.forEach(([size,at],index)=>{
    const geometry=humanBox(...size);
    if(index===3){
      // Only the side-swept family uses this sloped hem. The full-width
      // fringe has no adjoining coplanar plates or centre seam.
      const vertices=geometry.getAttribute('position');
      for(let i=0;i<vertices.count;i++)if(vertices.getY(i)<0)vertices.setY(i,vertices.getY(i)+vertices.getX(i)*HUMAN_HAIR_SWEEP_SLOPE);
      geometry.computeVertexNormals();
    }
    parts.push({id:`identity-hair-${index}`,geometry,at,bone:1,pivot:head,dye:100+index,profile:P.hair,color:0xffffff});
  });
  // The lower beard is the reference miner's tapered beard. The other pieces
  // retain the game's moustache/goatee/chops/full/stubble mask semantics.
  parts.push({id:'identity-beard-0',geometry:humanVerticalPrism(.36,.24,.26,.16,.18,0,.03),at:[0,1.30,.11],bone:1,pivot:head,dye:200,profile:P.hair,color:0xffffff});
  const beard:readonly (readonly [HumanPoint,HumanPoint])[]=[
    [[.20,.045,.055],[0,1.37,.205]],[[.105,.18,.075],[0,1.25,.22]],
    [[.085,.20,.28],[-.175,1.34,.07]],[[.085,.20,.28],[.175,1.34,.07]],
  ];
  beard.forEach(([size,at],index)=>parts.push({id:`identity-beard-${index+1}`,geometry:humanBox(...size),at,bone:1,pivot:head,dye:201+index,profile:P.hair,color:0xffffff}));
  return parts;
}

/** Resident genuine apparel, not the source demo's role/loadout presets. */
export function origamiHumanParts(includeSmithing=false,includeMace=false,includeLongsword=false,includeSpear=false,includeHats353=false,includeUtility417=false):OrigamiHumanPart[] {
  const parts=[...buildOrigamiHumanReference(),...appearanceParts()];
  const hip:HumanPoint=[0,.56,0],head:HumanPoint=[0,1.22,0];
  const add=(id:string,geometry:THREE.BufferGeometry,at:HumanPoint,bone:number,pivot:HumanPoint,dye:number,profile:HumanPaintProfile,color=0xffffff,roll?:number)=>{
    if(id.startsWith('apparel-')&&dye!==-3){
      const clearance=dye===-2?APPAREL_CLEARANCE.middle:bone===1?APPAREL_CLEARANCE.headgear:APPAREL_CLEARANCE.shell;
      geometry.computeBoundingBox();
      const {min,max}=geometry.boundingBox!;
      geometry.scale(1+2*clearance/(max.x-min.x),1+clearance*.5/(max.y-min.y),1+2*clearance/(max.z-min.z));
    }
    parts.push({id,geometry,at,bone,pivot,dye,profile,color,roll});
  };
  const box=(id:string,size:HumanPoint,at:HumanPoint,bone:number,pivot:HumanPoint,dye:number,profile:HumanPaintProfile,color=0xffffff,roll?:number)=>add(id,humanBox(...size),at,bone,pivot,dye,profile,color,roll);
  const prism=(id:string,dims:readonly [number,number,number,number,number],at:HumanPoint,bone:number,pivot:HumanPoint,dye:number,profile:HumanPaintProfile,color=0xffffff)=>add(id,humanVerticalPrism(...dims),at,bone,pivot,dye,profile,color);
  const headgearRim=(code:number,dye:number,profile:HumanPaintProfile,color=0xffffff)=>{
    const rim=HUMAN_OPEN_HEADGEAR_RIMS.find(row=>row.code===code)!;
    box(rim.id,rim.size,rim.at,1,head,dye,profile,color);
  };
  for(const side of [-1,1]){
    const name=side<0?'left':'right';
    box(`identity-${name}-closed-eye`,[.07,.015,.03],[side*.09,1.44,.181],1,head,61,P.charcoal,0x1a1917);
    for(const [index,roll]of [-Math.PI/4,Math.PI/4].entries())box(`identity-${name}-dead-eye-${index}`,[.07,.015,.03],[side*.09,1.44,.182+index*.001],1,head,62,P.charcoal,0x1a1917,roll);
    // Leave the centre and collar open. The shell's faces sit beyond the
    // middle layer in depth and above the shirt shoulder, including its cap.
    // The front stands at the most forward point of the historical slanted
    // front over the chest (z .281): on a slim body it must clear a female
    // chest crest over a flak vest. Equal top and bottom depths keep it
    // exactly vertical, so its chest cuts merge back into one face. The back
    // edge (z -.159) runs into the back panel, so no slit shows in profile.
    prism(`apparel-duster-${name}`,[.126,.44,.16,.44,.724],[side*.19,.841,.061],0,hip,ORIGAMI_DUSTER_DYE,P.outerwear);
  }
  if(includeUtility417){
    box('apparel-utility-shell',[.29,.34,.15],[0,1.00,-.272],0,hip,WORN_UTILITY_DYE_417,P.steel,0xae7a62);
    box('apparel-utility-clasp',[.15,.064,.035],[0,1.09,-.36],0,hip,WORN_UTILITY_DYE_417,P.charcoal,0x776b63);
  }
  prism('apparel-duster-back',[.492,.068,.535,.086,.724],[0,.839,-.167],0,hip,ORIGAMI_DUSTER_DYE,P.outerwear);
  prism('apparel-tribal-hem',[.52,.35,.57,.385,.28],[0,.618,0],0,hip,-3,P.shirt);
  prism('apparel-parka-coat',[.56,.43,.60,.45,.80],[0,.819,0],0,hip,ORIGAMI_PARKA_DYE,P.outerwear);
  prism('apparel-flak-vest',[.49,.363,.50,.379,.482],[0,.901,0],0,hip,-2,P.outerwear,APPAREL['flak-vest'].color);
  // Open helmets and tuque retain the real equipment tags, with silhouettes
  // rebuilt around the larger source head rather than the old jaw rings.
  prism('apparel-flak-helmet',[.36,.38,.44,.44,.24],[0,1.64,-.01],1,head,-7,P.hat,APPAREL['flak-helmet'].color);
  headgearRim(2,-7,P.hat,APPAREL['flak-helmet'].color);
  prism('apparel-tuque-crown',[.24,.26,.43,.44,.25],[0,1.67,-.01],1,head,-10,P.hat,APPAREL['cloth-tuque'].color);
  headgearRim(6,-10,P.hat,APPAREL['cloth-tuque'].color);
  prism('apparel-recon-helmet',[.35,.38,.44,.44,.30],[0,1.64,-.01],1,head,-8,P.hat,APPAREL['recon-helmet'].color);
  box('apparel-recon-visor',[.38,.08,.06],[0,1.50,.20],1,head,-8,P.charcoal,0x344a57);
  box('apparel-recon-faceguard',[.18,.13,.045],[0,1.36,.205],1,head,-8,P.steel,0x536a74);
  for(const side of [-1,1])box(`apparel-recon-cheek-${side}`,[.06,.21,.27],[side*.20,1.40,.02],1,head,-8,P.steel,0x637c84);
  prism('apparel-recon-body',[.55,.39,.55,.40,.546],[0,.925,0],0,hip,ORIGAMI_RECON_ARMOR_DYE,P.outerwear,APPAREL['recon-armor'].color);
  box('apparel-recon-breastplate',[.20,.26,.045],[0,.99,.235],0,hip,ORIGAMI_RECON_ARMOR_DYE,P.steel,0x536a74);
  for(const side of [-1,1]){
    const arm=side<0?2:3,leg=side<0?4:5,calf=side<0?6:7,pivot:HumanPoint=[side*.32,1.12,0],legPivot:HumanPoint=[side*.13,.56,0];
    box(`apparel-recon-shoulder-${side}`,[.20,.14,.32],[side*.32,1.137,0],arm,pivot,ORIGAMI_RECON_ARMOR_DYE,P.outerwear,APPAREL['recon-armor'].color,-side*.2);
    prism(`apparel-recon-sleeve-${side}`,[.18,.19,.15,.17,.292],[side*.32,.993,0],arm,pivot,ORIGAMI_RECON_ARMOR_DYE,P.steel,0x657c84);
    prism(`apparel-recon-thigh-${side}`,[.22,.25,.205,.235,.206],[side*.13,.455,0],leg,legPivot,ORIGAMI_RECON_ARMOR_DYE,P.outerwear,APPAREL['recon-armor'].color);
    prism(`apparel-recon-calf-${side}`,[.205,.235,.19,.22,.208],[side*.13,.244,0],calf,legPivot,ORIGAMI_RECON_ARMOR_DYE,P.steel,0x657c84);
  }
  // Hood wraps the back, sides and crown, leaving the source eyes/nose
  // unobscured. Hair is hidden under it, so the crown must be closed or the
  // bare scalp shows through the top.
  box('apparel-parka-hood-back',[.44,.40,.12],[0,1.46,-.19],1,head,-6,P.outerwear);
  for(const side of [-1,1])box(`apparel-parka-hood-${side}`,[.07,.40,.28],[side*.225,1.46,-.015],1,head,-6,P.outerwear);
  // Its sides and back end inside the side and back panels (no coplanar face
  // with them); only its top and a short front lip show.
  box('apparel-parka-hood-crown',[.50,.07,.385],[0,1.655,-.0525],1,head,-6,P.outerwear);
  if(includeSmithing){
    prism('apparel-plate-breast',[.56,.41,.55,.40,.559],[0,.923,0],0,hip,-11,P.steel);
    box('apparel-plate-plackart',[.14,.30,.045],[0,.96,.24],0,hip,-11,P.steel);
    prism('apparel-plate-collar',[.30,.28,.32,.30,.07],[0,1.22,0],0,hip,-11,P.steel);
    for(const side of [-1,1]){
      const arm=side<0?2:3,leg=side<0?4:5,calf=side<0?6:7,pivot:HumanPoint=[side*.32,1.12,0],legPivot:HumanPoint=[side*.13,.56,0];
      prism(`apparel-plate-pauldron-${side}`,[.20,.24,.24,.27,.20],[side*.32,1.11,0],arm,pivot,-11,P.steel);
      prism(`apparel-plate-vambrace-${side}`,[.17,.19,.15,.17,.253],[side*.32,.95,0],arm,pivot,-11,P.steel);
      prism(`apparel-plate-thigh-${side}`,[.23,.26,.21,.24,.206],[side*.13,.455,0],leg,legPivot,-11,P.steel);
      prism(`apparel-plate-calf-${side}`,[.21,.24,.19,.22,.208],[side*.13,.244,0],calf,legPivot,-11,P.steel);
    }
    prism('apparel-simple-helmet',[.08,.14,.44,.44,.26],[0,1.67,0],1,head,-12,P.hat);
    headgearRim(10,-12,P.hat);
  }
  if(includeHats353){
    // Cowboy hat: a tapered crown and a wide brim; bowler: a fuller crown and a
    // narrow brim. Both take the hat pigment, with a dark band.
    prism('apparel-cowboy-crown',[.30,.30,.42,.42,.22],[0,1.71,-.01],1,head,COWBOY_HAT_DYE353,P.hat,0x9b6a3c);
    box('apparel-cowboy-band',[.43,.04,.43],[0,1.625,-.01],1,head,COWBOY_HAT_DYE353,P.charcoal,0x2f2a26);
    headgearRim(12,COWBOY_HAT_DYE353,P.hat,0x9b6a3c);
    prism('apparel-bowler-crown',[.34,.34,.43,.43,.22],[0,1.72,-.01],1,head,BOWLER_HAT_DYE353,P.hat,0x3d3832);
    box('apparel-bowler-band',[.44,.035,.44],[0,1.625,-.01],1,head,BOWLER_HAT_DYE353,P.charcoal,0x2f2a26);
    headgearRim(14,BOWLER_HAT_DYE353,P.hat,0x3d3832);
  }
  // Keep the actual resident weapon geometry in its original game bind units:
  // its shaders use these dimensions when aiming, slinging or striking.
  for(const variant of RESIDENT_WEAPON_VISUALS269)if((variant.item!=='mace-family'||includeMace)&&(variant.item!=='longsword-family'||includeLongsword)&&(variant.item!=='spear-family'||includeSpear))for(const [i,part]of variant.parts.entries()){
    const inv=1/HUMAN_REFERENCE_SCALE;
    const long=variant.item==='bolt-action-rifle'||variant.item==='emp-launcher'||variant.item==='short-bow'||variant.item==='recurve-bow'||variant.item==='greatbow'||variant.item==='pump-shotgun'||(LONG_GUNS_342 as readonly string[]).includes(variant.item)||variant.item==='mace-family'||variant.item==='longsword-family'||variant.item==='spear-family';
    box(`weapon-${variant.item}-${i}`,[part.size[2]*inv/PAWN_MODEL_SCALE,part.size[0]*inv/PAWN_MODEL_SCALE,part.size[1]*inv/PAWN_MODEL_SCALE],[(.205+part.center[2]/PAWN_MODEL_SCALE)*inv,(.68+(long?1:-1)*part.center[0]/PAWN_MODEL_SCALE)*inv,part.center[1]*inv/PAWN_MODEL_SCALE],0,[0,.61*inv,0],variant.dye,P.steel,heldColor(part.color));
  }
  const hand:HumanPoint=[HUMAN_REFERENCE_BIND.shoulderX,HUMAN_REFERENCE_BIND.handY,HUMAN_REFERENCE_BIND.handZ];
  const shoulder:HumanPoint=[hand[0],HUMAN_REFERENCE_BIND.shoulderY,0];
  // +along follows the hanging forearm. +edge points towards the target,
  // in the plane swept by the arm. Bake the basis around the grip so the
  // shader only needs the existing arm pitch and final actor yaw.
  const tool=(id:string,size:HumanPoint,along:number,edge:number,dye:number,profile:HumanPaintProfile,color:number,bevel=0)=>{
    const geometry=humanBox(...size);
    geometry.rotateZ(bevel).rotateY(Math.PI/2).rotateX(Math.PI);
    // The axe's leading edge crosses the trunk sideways. Its handle still
    // shares the same palm and longitudinal axis as the vertical tools.
    const sideCut=dye===WORK_TOOL.axe;
    if(sideCut)geometry.rotateY(-Math.PI/2);
    add(id,geometry,[hand[0]-(sideCut?edge:0),hand[1]-along,hand[2]+(sideCut?0:edge)],3,shoulder,dye,profile,color);
  };
  for(const [name,length]of [['axe',.55],['pickaxe',.55],['sickle',.37],['hammer',.31]] as const)
    tool(`work-${name}-handle`,[.045,length,.047],length*.40,0,WORK_TOOL[name],P.wood,0x7d4e2d);
  tool('work-axe-blade',[.215,.19,.054],.48,.08,WORK_TOOL.axe,P.steel,0x6c767d);
  tool('work-axe-poll',[.075,.10,.062],.48,-.057,WORK_TOOL.axe,P.steel,0x4c5459);
  tool('work-pickaxe-adze',[.19,.060,.062],.478,-.062,WORK_TOOL.pickaxe,P.steel,0x6c767d,.27);
  tool('work-pickaxe-point',[.23,.058,.048],.510,.128,WORK_TOOL.pickaxe,P.steel,0x6c767d,.27);
  tool('work-sickle-heel',[.175,.048,.034],.32,.061,WORK_TOOL.sickle,P.steel,0x6c767d,-.20);
  tool('work-sickle-hook',[.168,.041,.031],.322,.196,WORK_TOOL.sickle,P.steel,0x6c767d,.71);
  tool('work-hammer-head',[.195,.096,.085],.27,.023,WORK_TOOL.hammer,P.steel,0x666c72);
  return parts;
}

// Top depth of the thigh becomes the support depth at a quarter turn.
// The two hard shells use the larger toothed edge of the same thigh section.
export const SEATED_THIGH_DEPTH={base:.11,recon:.25/2+APPAREL_CLEARANCE.shell,plate:.26/2+APPAREL_CLEARANCE.shell} as const;

/** Faces entirely inside another part on the same bone stay buried for every
 * pose and morphology. Omit their triangles from the resident surface. */
function buriedFace(part:OrigamiHumanPart):((nx:number,ny:number,nz:number)=>boolean)|undefined {
  if(part.id==='reference-nose'||part.dye>=60&&part.dye<=62)return (_nx,_ny,nz)=>nz<-.9;
  if(part.id.endsWith('-ear'))return nx=>nx*part.at[0]<-.1;
  if(part.id.endsWith('-hand'))return (_nx,ny)=>ny>.9;
}

const apparelDepth=(part:OrigamiHumanPart)=>part.dye===-2?2:part.dye===-3?1:part.id.startsWith('apparel-')?3:0;
const chestParts=new Set([
  'reference-torso','apparel-flak-vest','apparel-duster-left','apparel-duster-right','apparel-parka-coat',
  'apparel-recon-body','apparel-recon-breastplate','apparel-plate-breast','apparel-plate-plackart',
]);
// The bare torso also cuts its side quads at the crests: otherwise the sculpted
// front meets their long edges in T-junctions and the closed body opens.
const chestEdgeParts=new Set(['reference-torso','apparel-duster-left','apparel-duster-right','apparel-recon-breastplate','apparel-plate-plackart']);
const HUMAN_VERTEX_STRIDE=18;

/** Cut the front at the two crests, sternum and taper lines. Apply the same
 * profile to cloth, lapels and armour using the actual bind coordinates. */
function fitChestFace(data:number[],start:number,fitFrontEdges:boolean):void {
  const stride=HUMAN_VERTEX_STRIDE,triangles:number[][][]=[],corners:number[][]=[];
  for(let i=start;i<data.length;i+=stride*3){
    const triangle=[0,1,2].map(j=>data.slice(i+j*stride,i+(j+1)*stride));
    triangles.push(triangle);
    if(triangle[0]![5]!>.9)corners.push(...triangle);
  }
  const samePoint=(a:number[],b:number[])=>a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2];
  const front=(p:number[])=>corners.some(v=>samePoint(p,v));
  type Point={values:number[];torsoX:number;front:boolean};
  const scale=HUMAN_REFERENCE_SCALE,planesY=[HUMAN_CHEST_LOWER_Y,HUMAN_CHEST_Y,HUMAN_CHEST_UPPER_Y];
  const planesX=[-HUMAN_CHEST_PEAK_X,0,HUMAN_CHEST_PEAK_X];
  const lowerY=HUMAN_CHEST_LOWER_Y*scale,upperY=HUMAN_CHEST_UPPER_Y*scale,epsilon=1e-8;
  const torsoX=(values:number[])=>values[0]!*humanTorsoFraction(values[1]!/scale);
  const intersection=(a:Point,b:Point,axis:0|1,line:number)=>{
    const t=(line-a.values[axis]!)/(b.values[axis]!-a.values[axis]!);
    const point={values:a.values.map((value,k)=>value+(b.values[k]!-value)*t),
      torsoX:a.torsoX+(b.torsoX-a.torsoX)*t,front:a.front&&b.front};
    point.values[axis]=line;
    return point;
  };
  function cut(polygons:Point[][],axis:0|1,plane:number):Point[][] {
    const line=plane*scale,next:Point[][]=[];
    for(const polygon of polygons){
      if(!polygon.some(p=>p.values[axis]!<line-epsilon)||!polygon.some(p=>p.values[axis]!>line+epsilon)){
        next.push(polygon);continue;
      }
      const lower:Point[]=[],upper:Point[]=[];
      for(const [i,a] of polygon.entries()){
        const b=polygon[(i+1)%polygon.length]!,da=a.values[axis]!-line,db=b.values[axis]!-line;
        if(da<=epsilon)lower.push(a);
        if(da>=-epsilon)upper.push(a);
        if(!((da< -epsilon&&db>epsilon)||(da>epsilon&&db< -epsilon)))continue;
        const point=intersection(a,b,axis,line);lower.push(point);upper.push(point);
      }
      next.push(lower,upper);
    }
    return next;
  }
  function extendCreaseBoundary(polygon:Point[],boundary:number):Point[] {
    // Outside the sculpted band the panel is planar. Keep just the matching
    // edge subdivisions, so the adjacent sculpted quads share their chart.
    const anchor=polygon.findIndex(p=>Math.abs(p.values[1]!-boundary)>epsilon);
    if(anchor<0)return polygon;
    const perimeter:Point[]=[];
    for(let i=0;i<polygon.length;i++){
      const a=polygon[(anchor+i)%polygon.length]!,b=polygon[(anchor+i+1)%polygon.length]!;
      perimeter.push(a);
      if(Math.abs(a.values[1]!-boundary)>epsilon||Math.abs(b.values[1]!-boundary)>epsilon)continue;
      const xs=a.values[0]!<b.values[0]!?planesX:[...planesX].reverse();
      const low=Math.min(a.values[0]!,b.values[0]!),high=Math.max(a.values[0]!,b.values[0]!);
      for(const x of xs){const line=x*scale;if(line>low+epsilon&&line<high-epsilon)perimeter.push(intersection(a,b,0,line));}
    }
    return perimeter;
  }
  data.length=start;
  for(const [index,triangle] of triangles.entries()){
    const face=triangle.map(values=>({values,torsoX:torsoX(values),front:front(values)}));
    const frontFace=face.every(p=>p.front);
    // Both halves of a side quad must share their exact subdivision. Cutting
    // just the half with the forward edge leaves a T-junction across its UV.
    const sideFit=fitFrontEdges&&(face.some(p=>p.front)||triangles[index^1]?.some(front));
    // Side quads cut at the crests also split their back edge: the flat back
    // takes the same horizontal cuts so the closed surface keeps no T-junction.
    const backFace=fitFrontEdges&&triangle.every(v=>v[5]!< -.9);
    if(!frontFace&&!sideFit&&!backFace){data.push(...triangle.flat());continue;}
    let rows=[face];
    for(const plane of planesY)rows=cut(rows,1,plane);
    const polygons=backFace?rows:rows.flatMap(row=>{
      if(row.every(p=>p.values[1]!<=lowerY+epsilon))return [extendCreaseBoundary(row,lowerY)];
      if(row.every(p=>p.values[1]!>=upperY-epsilon))return [extendCreaseBoundary(row,upperY)];
      let cells=[row];
      for(const plane of planesX)cells=cut(cells,0,plane);
      return cells;
    });
    const vertex=(p:Point)=>{
      const values=p.values.slice();
      const rise=p.front?humanChestRise(values[0]!/scale,values[1]!/scale):0;
      values[15]=1+p.torsoX-torsoX(values)+2*rise;
      return values;
    };
    for(const polygon of polygons){
      const a=vertex(polygon[0]!);
      for(let i=1;i<polygon.length-1;i++){
        const b=vertex(polygon[i]!),c=vertex(polygon[i+1]!);
        const area=(b[0]!-a[0]!)*(c[1]!-a[1]!)-(b[1]!-a[1]!)*(c[0]!-a[0]!);
        // A cut coinciding with the authored diagonal can leave a zero-area
        // wedge. It has no surface, UV chart or geometric normal to submit.
        if(frontFace&&Math.abs(area)<1e-10)continue;
        data.push(...a,...b,...c);
      }
    }
  }
}

/** Flatten once into the existing resident pawn batch. Flat face normals and
 * source box UVs survive the transform; all actual identity masks remain GPU
 * selected. No per-pawn object, mesh, texture or material is created here. */
/** includeWear defaults true for independent canonical/component callers.
 * This factory retains no module-level geometry cache: every returned body,
 * line and optional wear companion belongs to its adopting renderer. */
export function origamiHumanGeometry(includeSmithing=false,includeMace=false,includeLongsword=false,includeSpear=false,includeWear=true,includeContours=true,includeHats353=false,includeUtility417=false):THREE.InstancedBufferGeometry {
  if(includeWear&&!includeContours)throw Error('Physical human wear requires its contour preparation');
  const registered=humanReferencePaintProfiles(),profileIds=Object.keys(P).map(name=>registered[name as keyof typeof P]);
  const data:number[]=[],lineData:number[]=[],wearData:number[]=[],wearBase:number[]=[],wearExpand:number[]=[],ranges:{id:string;start:number;count:number;bone:number;dye:number;profile:number}[]=[],lineRanges:{id:string;start:number;count:number}[]=[],wearRanges:{id:string;start:number;count:number}[]=[];
  const parts=origamiHumanParts(includeSmithing,includeMace,includeLongsword,includeSpear,includeHats353,includeUtility417),scale=HUMAN_REFERENCE_SCALE;
  // In the resident opaque batch, let outer layers establish depth before
  // the expensive shading of any covered cloth or skin. Contour authoring
  // keeps its reference order.
  if(!includeContours)parts.sort((a,b)=>apparelDepth(b)-apparelDepth(a));
  const append=(target:number[],source:THREE.BufferGeometry,part:OrigamiHumanPart,base?:number[],expand?:number[])=>{
    const start=target.length;
    const position=source.getAttribute('position'),normal=source.getAttribute('normal'),uv=source.getAttribute('uv'),tint=new THREE.Color(part.color),c=Math.cos(part.roll??0),s=Math.sin(part.roll??0);
    const fit=humanHairFitTag(part.dye);
    const omit=source===part.geometry?buriedFace(part):undefined;
    const authoredBase=source.userData.basePosArray as Float32Array|undefined,authoredExpand=source.userData.expandDirArray as Float32Array|undefined;
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i),nx=normal?.getX(i)??0,ny=normal?.getY(i)??1,nz=normal?.getZ(i)??0;
      if(omit?.(nx,ny,nz))continue;
      target.push((x*c-y*s+part.at[0])*scale,(x*s+y*c+part.at[1])*scale,(z+part.at[2])*scale,nx*c-ny*s,nx*s+ny*c,nz,tint.r,tint.g,tint.b,part.bone,part.dye,profileIds[part.profile],part.pivot[0]*scale,part.pivot[1]*scale,part.pivot[2]*scale,fit,uv?.getX(i)??0,uv?.getY(i)??0);
      if(base&&expand&&authoredBase&&authoredExpand){
        const bx=authoredBase[i*3],by=authoredBase[i*3+1],bz=authoredBase[i*3+2],ex=authoredExpand[i*3],ey=authoredExpand[i*3+1],ez=authoredExpand[i*3+2];
        base.push((bx*c-by*s+part.at[0])*scale,(bx*s+by*c+part.at[1])*scale,(bz+part.at[2])*scale);
        expand.push((ex*c-ey*s)*scale,(ex*s+ey*c)*scale,ez*scale);
      }
    }
    if(source===part.geometry&&chestParts.has(part.id))fitChestFace(target,start,chestEdgeParts.has(part.id));
  };
  for(const part of parts){
    if(!includeContours){
      const start=data.length/HUMAN_VERTEX_STRIDE;
      append(data,part.geometry,part);
      ranges.push({id:part.id,start,count:data.length/HUMAN_VERTEX_STRIDE-start,bone:part.bone,dye:part.dye,profile:part.profile});
      part.geometry.dispose();continue;
    }
    const geometry=part.geometry,start=data.length/HUMAN_VERTEX_STRIDE,reference=createReferenceEdgeGeometry(geometry,22,includeWear);
    if(part.id.includes('-trouser-')){
      // There is no authored seam around the source's single trouser prism.
      // Remove the horizontal boundary introduced solely by the rig split.
      const atKnee=part.id.endsWith('-upper')?-.105:.105,points=reference.lines.getAttribute('position'),kept:number[]=[];
      for(let i=0;i<points.count;i+=2){
        if(Math.abs(points.getY(i)-atKnee)<1e-6&&Math.abs(points.getY(i+1)-atKnee)<1e-6)continue;
        kept.push(points.getX(i),points.getY(i),points.getZ(i),points.getX(i+1),points.getY(i+1),points.getZ(i+1));
      }
      reference.lines.setAttribute('position',new THREE.BufferAttribute(new Float32Array(kept),3));
      reference.wear?.dispose();reference.wear=includeWear?createPhysicalEdgeWearGeometry(reference.surface,reference.lines):null;
    }
    const lineStart=lineData.length/HUMAN_VERTEX_STRIDE,wearStart=wearData.length/HUMAN_VERTEX_STRIDE;
    append(data,geometry,part);append(lineData,reference.lines,part);
    if(reference.wear)append(wearData,reference.wear,part,wearBase,wearExpand);
    lineRanges.push({id:part.id,start:lineStart,count:lineData.length/HUMAN_VERTEX_STRIDE-lineStart});if(includeWear)wearRanges.push({id:part.id,start:wearStart,count:wearData.length/HUMAN_VERTEX_STRIDE-wearStart});
    ranges.push({id:part.id,start,count:data.length/HUMAN_VERTEX_STRIDE-start,bone:part.bone,dye:part.dye,profile:part.profile});
    geometry.dispose();reference.surface.dispose();reference.lines.dispose();reference.wear?.dispose();
  }
  const compiled=(packed:number[],indexed:boolean)=>{
    const vertices=new THREE.InterleavedBuffer(new Float32Array(packed),HUMAN_VERTEX_STRIDE),geometry=new THREE.InstancedBufferGeometry();
    for(const [name,size,offset]of [['position',3,0],['normal',3,3],['color',3,6],['boneId',1,9],['dye',1,10],['origamiMaterialProfile',1,11],['bindPivot',4,12],['pawnRigTraits',3,9]] as const)geometry.setAttribute(name,new THREE.InterleavedBufferAttribute(vertices,size,offset));
    const uv=new THREE.InterleavedBufferAttribute(vertices,2,16);geometry.setAttribute('uv',uv);geometry.setAttribute('origamiPaintUv',uv);
    // Retain the body's ordinary portrait/index contract; companions use
    // source triangle and line order directly.
    if(indexed)geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(Array.from({length:packed.length/HUMAN_VERTEX_STRIDE},(_,i)=>i)),1));
    geometry.instanceCount=0;geometry.userData.origami=true;geometry.userData.origamiHumanReference=true;return geometry;
  };
  const geometry=compiled(data,true);
  if(includeWear){const wear=compiled(wearData,false);wear.userData.referenceWearBasePositions=new Float32Array(wearBase);wear.userData.referenceWearExpandDirections=new Float32Array(wearExpand);geometry.userData.origamiWear=wear;geometry.userData.origamiHumanWearParts=Object.freeze(wearRanges.map(range=>Object.freeze(range)));}
  if(includeContours){geometry.userData.origamiLines=compiled(lineData,false);geometry.userData.origamiHumanLineParts=Object.freeze(lineRanges.map(range=>Object.freeze(range)));}
  geometry.userData.origamiReferenceScale=scale;geometry.userData.origamiHumanParts=Object.freeze(ranges.map(range=>Object.freeze(range)));return geometry;
}
