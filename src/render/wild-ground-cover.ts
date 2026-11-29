import * as THREE from 'three/webgpu';
import type {PlantSpecies} from '../sim/biome-flora';
import type {NaturalPaintMotif} from './natural-surface-art';

type Point=readonly [number,number,number];
type Triangle=readonly [Point,Point,Point];
type Panel={color:number;motif:NaturalPaintMotif;triangles:readonly Triangle[]};
const fan=(root:Point,...rim:Point[]):Triangle[]=>
  rim.slice(1).map((end,i)=>[root,rim[i]!,end]);

/** Folded ribbons and leaves with a modeled silhouette from either side.
 * All dimensions are in cell units. Each recipe replaces one 20-triangle
 * ground-cover crown inside the existing opaque resource chunk. */
const groundCover:Partial<Record<PlantSpecies,readonly Panel[]>>={
  brambles:[
    {color:0x76604b,motif:'bark',triangles:[
      ...fan([-.05,.008,.02],[-.25,.21,-.08],[-.25,.27,-.11],[.02,.031,.06]),
      [[-.25,.21,-.08],[-.44,.126,-.23],[-.25,.27,-.11]],
      ...fan([.02,.025,-.02],[.19,.29,-.14],[.21,.35,-.10],[.05,.008,.05]),
      [[.19,.29,-.14],[.43,.184,.21],[.21,.35,-.10]],
      [[-.28,.24,-.13],[-.32,.31,-.16],[-.33,.196,-.16]],
      [[.28,.28,-.02],[.33,.34,-.01],[.34,.24,.08]],
    ]},
    {color:0x648453,motif:'leaf',triangles:[
      [[-.28,.21,-.13],[-.46,.225,-.05],[-.35,.27,.005]],
      [[.33,.245,.06],[.41,.272,-.055],[.48,.23,.055]],
    ]},
  ],
  chokevine:[
    {color:0x6e7450,motif:'bark',triangles:[
      ...fan([-.54,.035,-.18],[-.16,.06,-.12],[.14,.024,.078],[.49,.08,.16],[.12,.04,.12],[-.17,.045,-.065]),
    ]},
    {color:0x85935b,motif:'leaf',triangles:[
      ...fan([-.13,.058,-.08],[-.30,.075,.16],[-.09,.16,.09],[.034,.085,.18]),
      [[.17,.036,.08],[.12,.085,-.19],[.34,.09,.001]],
      [[.40,.073,.15],[.39,.115,.32],[.55,.085,.162]],
    ]},
  ],
  astragalus:[
    {color:0x8b9b67,motif:'leaf',triangles:[
      [[-.25,.025,.11],[-.05,.21,.03],[-.14,.06,.15]],
      [[.25,.04,.08],[.075,.26,-.08],[.13,.08,.09]],
      [[-.22,.03,-.18],[-.04,.24,-.12],[.11,.05,-.23]],
    ]},
    {color:0xb79ac7,motif:'wash',triangles:[
      ...fan([-.04,.20,-.02],[-.14,.23,-.02],[-.13,.31,.03],[-.031,.30,.10],[.023,.21,.09]),
      ...fan([.071,.23,-.08],[.01,.29,-.17],[.07,.38,-.18],[.15,.34,-.12],[.14,.24,-.09]),
    ]},
  ],
  'low-shrub':[
    {color:0x91a077,motif:'leaf',triangles:[
      ...fan([.01,.09,0],[-.35,.045,.05],[-.22,.14,.18],[-.10,.16,.07],[-.13,.12,-.12],[-.30,.056,-.13]),
      ...fan([.02,.07,.02],[.17,.11,-.19],[.30,.14,-.13],[.39,.064,.04],[.21,.12,.13],[.10,.15,.12]),
    ]},
  ],
  alocasia:[
    {color:0x779b88,motif:'leaf',triangles:[-1,.9,2.9].flatMap(angle=>{
      const point=(x:number,y:number,z:number):Point=>[x*Math.cos(angle)+z*Math.sin(angle),y,z*Math.cos(angle)-x*Math.sin(angle)];
      return fan(point(0,.125,0),point(-.17,.30,.16),point(0,.42,.38),point(.15,.28,.17),point(.04,.22,.09));
    })},
  ],
  clivia:[
    {color:0x698758,motif:'leaf',triangles:[
      ...fan([0,.018,0],[-.30,.25,-.08],[-.13,.27,-.07],[-.045,.39,-.14],[.045,.16,-.04]),
      ...fan([.015,.019,0],[.13,.29,.22],[.15,.22,.04],[.31,.31,.05],[.12,.102,-.04]),
      [[0,.02,.04],[-.07,.43,0],[.046,.22,.03]],
    ]},
    {color:0xd99561,motif:'wash',triangles:[
      ...fan([-.03,.32,-.004],[-.15,.435,.05],[-.045,.45,.09],[.09,.43,.03],[.07,.43,-.076]),
    ]},
  ],
  rafflesia:[
    {color:0xb46f6d,motif:'wash',triangles:Array.from({length:5},(_,i)=>{
      const angle=i*2*Math.PI/5,point=(angle:number,r:number,y:number):Point=>[Math.cos(angle)*r,y,Math.sin(angle)*r];
      return [point(angle-Math.PI/5,.12,.114),point(angle+Math.PI/5,.12,.114),point(angle,.31,.16)];
    })},
    {color:0x7b464e,motif:'wash',triangles:Array.from({length:5},(_,i)=>{
      const point=(i:number):Point=>[Math.cos((i+.5)*2*Math.PI/5)*.12,.114,Math.sin((i+.5)*2*Math.PI/5)*.12];
      return [[0,.077,0],point(i),point(i+1)];
    })},
  ],
};

export const groundCoverPanels=(species:PlantSpecies|undefined):readonly Panel[]|undefined=>species&&groundCover[species];
export const groundCoverKey=(species:string,panel:number):string=>`ground-${species}-${panel}`;
export function createGroundCoverModels():[string,THREE.BufferGeometry][] {
  return Object.entries(groundCover).flatMap(([species,panels])=>panels.map(({triangles,motif},index)=>{
    const positions:number[]=[],uvs:number[]=[];
    for(const [a,b,c] of triangles){
      positions.push(...a,...b,...c,...a,...c,...b);
      uvs.push(0,0,1,0,.5,1,0,0,.5,1,1,0);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    geometry.computeVertexNormals();
    geometry.userData.naturalPaintMotif=motif;
    return [groundCoverKey(species,index),geometry];
  }));
}
