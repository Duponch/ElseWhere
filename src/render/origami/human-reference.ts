import * as THREE from 'three/webgpu';

/** Paint inherited from the cardboard reference; anatomy is authored in bind space. */
export const HUMAN_PAINT_PROFILES = {
  skin:0,shirt:1,outerwear:2,pants:3,hair:4,hat:5,charcoal:6,wood:7,steel:8,
} as const;
export type HumanPaintProfile=typeof HUMAN_PAINT_PROFILES[keyof typeof HUMAN_PAINT_PROFILES];
export const HUMAN_REFERENCE_PIGMENTS=Object.freeze([
  {baseColor:'#e0b18d',secondaryColor:'#c99773',strokeStyle:'directional',strokeCount:220},
  {baseColor:'#3b6e8c',secondaryColor:'#2c556e',strokeStyle:'wavy',strokeCount:320},
  {baseColor:'#70482c',secondaryColor:'#57361f',strokeStyle:'coarse',strokeCount:360},
  {baseColor:'#3c424a',secondaryColor:'#2b3036',strokeStyle:'directional',strokeCount:260},
  {baseColor:'#4a3222',secondaryColor:'#332115',strokeStyle:'wavy',strokeCount:240},
  {baseColor:'#8c5832',secondaryColor:'#6e4323',strokeStyle:'directional',strokeCount:260},
  {baseColor:'#1a1917',secondaryColor:'#2c2926',strokeStyle:'coarse',strokeCount:180},
  {baseColor:'#7d4e2d',secondaryColor:'#5c371e',strokeStyle:'directional',strokeCount:180},
  {baseColor:'#6c767d',secondaryColor:'#4c5459',accentColor:'#909ca3',strokeStyle:'directional',strokeCount:220},
] as const);
export type HumanPoint=readonly [number,number,number];
export interface OrigamiHumanPart {
  id:string;geometry:THREE.BufferGeometry;at:HumanPoint;bone:number;pivot:HumanPoint;
  dye:number;profile:HumanPaintProfile;color:number;roll?:number;
}
export const HUMAN_REFERENCE_BIND=Object.freeze({
  hipY:.615,headY:1.22,shoulderY:1.12,shoulderX:.31,hipX:.13,
  handY:.77,handZ:0,kneeY:.37,footY:.08,
});
export const HUMAN_HEAD_SCALE=[.91,.88,.91] as const;
export const HUMAN_THIGH_DEPTH=.105;

/** Planar cardboard panels, with one UV square per panel. Sections are listed
 * from bottom to top, and their corners start at the front left. */
export type HumanSection=readonly [HumanPoint,HumanPoint,HumanPoint,HumanPoint];
export function humanSection(y:number,frontWidth:number,backWidth:number,front:number,back:number,x=0):HumanSection {
  return [[x-frontWidth,y,front],[x+frontWidth,y,front],[x+backWidth,y,back],[x-backWidth,y,back]];
}
export function humanPanels(sections:readonly HumanSection[],sides:readonly number[]=[0,1,2,3],capBottom=true,capTop=true):THREE.BufferGeometry {
  const positions:number[]=[],uvs:number[]=[];
  type UV=readonly [number,number];
  const triangle=(a:HumanPoint,b:HumanPoint,c:HumanPoint,u:UV,v:UV,w:UV)=>{
    positions.push(...a,...b,...c);uvs.push(...u,...v,...w);
  };
  const lo=sections[0]!,hi=sections[sections.length-1]!;
  for(const side of sides){
    const next=(side+1)%4;
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1]!,b=sections[i]!;
      // The shared human stroke shader packs exact full- and half-face bounds.
      triangle(a[side]!,a[next]!,b[next]!,[0,0],[1,0],[1,1]);
      triangle(a[side]!,b[next]!,b[side]!,[0,0],[1,1],[0,1]);
    }
  }
  if(capBottom){
    triangle(lo[0],lo[2],lo[1],[0,0],[1,1],[1,0]);
    triangle(lo[0],lo[3],lo[2],[0,0],[0,1],[1,1]);
  }
  if(capTop){
    triangle(hi[0],hi[1],hi[2],[0,0],[1,0],[1,1]);
    triangle(hi[0],hi[2],hi[3],[0,0],[1,1],[0,1]);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.computeVertexNormals();
  return geometry;
}

/** Successive garment envelopes use the same pelvis, waist, chest and
 * shoulder sections. The chest plane sits forward of the back. */
export function humanTorsoSections(clearance=0,hem:number=HUMAN_REFERENCE_BIND.hipY,neckline=1.17):HumanSection[] {
  const collar=(neckline-1.105)/(1.17-1.105);
  return [
    humanSection(hem,.237+clearance,.242+clearance,.145+clearance,-.153-clearance),
    humanSection(.79,.185+clearance,.193+clearance,.113+clearance,-.125-clearance),
    humanSection(1.105,.259+clearance,.27+clearance,.162+clearance,-.147-clearance),
    humanSection(neckline+clearance*.36,.259-.040*collar+clearance,.27-.045*collar+clearance,.162-.046*collar+clearance,-.147+.018*collar-clearance),
  ];
}

/** Literal createVerticalPrismGeometry algorithm from the reference. It starts
 * with one box and changes only the top/bottom extents, then recomputes the
 * six flat face normals. There is no old anatomical ring-shell involved. */
export function humanVerticalPrism(topX:number,topZ:number,bottomX:number,bottomZ:number,heightY:number,shearX=0,shearZ=0):THREE.BufferGeometry {
  const source=new THREE.BoxGeometry(1,heightY,1),position=source.getAttribute('position');
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    position.setX(i,x*(y>0?topX:bottomX)+(y>0?shearX:0));
    position.setZ(i,z*(y>0?topZ:bottomZ)+(y>0?shearZ:0));
  }
  const geometry=source.toNonIndexed();source.dispose();geometry.computeVertexNormals();return geometry;
}

export function humanBox(x:number,y:number,z:number):THREE.BufferGeometry {
  const source=new THREE.BoxGeometry(x,y,z),geometry=source.toNonIndexed();source.dispose();return geometry;
}

function trouserHalf(sections:readonly HumanSection[],upper:boolean):THREE.BufferGeometry {
  const geometry=humanPanels(sections),normal=geometry.getAttribute('normal'),uv=geometry.getAttribute('uv');
  // The painted trouser leg runs continuously across its rig split.
  for(let i=0;i<uv.count;i++)if(Math.abs(normal.getY(i))<.9)uv.setY(i,uv.getY(i)*.5+(upper?.5:0));
  return geometry;
}

/** The knee sections meet in bind pose. Caps cover the joint during a bend. */
export function buildOrigamiHumanReference():OrigamiHumanPart[] {
  const parts:OrigamiHumanPart[]=[],profile=HUMAN_PAINT_PROFILES;
  const add=(id:string,geometry:THREE.BufferGeometry,at:HumanPoint,bone:number,pivot:HumanPoint,dye:number,paint:HumanPaintProfile,color=0xffffff,roll?:number)=>parts.push({id,geometry,at,bone,pivot,dye,profile:paint,color,roll});
  const {hipY,headY,shoulderX,shoulderY,hipX,handY,kneeY}=HUMAN_REFERENCE_BIND;
  const origin:HumanPoint=[0,0,0],head:HumanPoint=[0,headY,0],hip:HumanPoint=[0,hipY,0];
  add('reference-torso',humanPanels(humanTorsoSections()),origin,0,hip,1,profile.shirt);
  add('reference-neck',humanPanels([
    humanSection(1.138,.072,.076,.064,-.068),humanSection(1.305,.063,.072,.055,-.064),
  ],undefined,false,false),origin,1,head,2,profile.skin);
  add('reference-head',humanPanels([
    humanSection(1.245,.102,.113,.108,-.122),
    humanSection(1.43,.157,.174,.177,-.175),
    humanSection(1.614,.119,.131,.134,-.138),
  ]),origin,1,head,2,profile.skin);
  // The nose is a folded tab planted inside the front face.
  const nose=new THREE.BufferGeometry();
  nose.setAttribute('position',new THREE.Float32BufferAttribute([
    0,.043,-.020, -.029,-.031,-.042, 0,-.021,.044,
    0,.043,-.020, 0,-.021,.044, .029,-.031,-.042,
    -.029,-.031,-.042, .029,-.031,-.042, 0,-.021,.044,
  ],3));
  nose.setAttribute('uv',new THREE.Float32BufferAttribute([.5,1,0,0,.5,.5,.5,1,.5,.5,1,0,0,0,1,0,.5,.5],2));
  nose.computeVertexNormals();
  add('reference-nose',nose,[0,1.411,.181],1,head,2,profile.skin);
  for(const side of [-1,1]){
    const name=side<0?'left':'right',arm=side<0?2:3,leg=side<0?4:5,calf=side<0?6:7;
    const ax=side*shoulderX,lx=side*hipX;
    const shoulder:HumanPoint=[ax,shoulderY,0],legPivot:HumanPoint=[lx,hipY,0];
    add(`reference-${name}-eye`,humanEye(.039,.035),[side*.082,1.445,.181],1,head,60,profile.charcoal,0x1a1917);
    add(`reference-${name}-ear`,humanPanels([
      humanSection(1.373,.015,.014,.018,-.026,side*.171),humanSection(1.462,.027,.018,.032,-.025,side*.169),
    ],side<0?[0,2,3]:[0,1,2],false,false),origin,1,head,2,profile.skin);
    add(`reference-${name}-upper-arm`,humanPanels([
      humanSection(handY+.035,.046,.046,.043,-.046,ax),
      humanSection(.955,.058,.061,.052,-.064,ax+side*.006),
      humanSection(1.143,.079,.076,.077,-.069,ax-side*.015),
    ],undefined,false),origin,arm,shoulder,1,profile.shirt);
    add(`reference-${name}-hand`,humanPanels([
      humanSection(handY-.047,.039,.037,.043,-.035,ax),
      humanSection(handY+.047,.048,.045,.052,-.045,ax),
    ],undefined,true,false),origin,arm,shoulder,2,profile.skin);
    const knee=humanSection(kneeY,.083,.087,.094,-.087,lx);
    add(`reference-${name}-trouser-upper`,trouserHalf([knee,humanSection(hipY,.101,.102,HUMAN_THIGH_DEPTH,-.105,lx)],true),origin,leg,legPivot,0,profile.pants,0x3c424a);
    add(`reference-${name}-trouser-lower`,trouserHalf([humanSection(.135,.068,.071,.069,-.070,lx),knee],false),origin,calf,legPivot,0,profile.pants,0x3c424a);
    add(`reference-${name}-boot`,humanPanels([
      humanSection(.009,.079,.066,.159,-.082,lx),
      humanSection(.154,.061,.064,.066,-.075,lx),
    ],undefined,true,false),origin,calf,legPivot,3,profile.charcoal,0x1a1917);
  }
  return parts;
}

export function humanEye(width:number,height:number):THREE.BufferGeometry {
  const plane=new THREE.PlaneGeometry(width,height),geometry=plane.toNonIndexed();
  plane.dispose();
  return geometry;
}
