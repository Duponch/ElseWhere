import type {Cell} from '../sim/types';

export const DRAW_STYLE_LABELS = {
  line:'Ligne droite', angled:'Ligne coudée', rectangle:'Rectangle plein',
  perimeter:'Rectangle vide', oval:'Ovale plein', ring:'Ovale vide',
} as const;
export type DrawStyle = keyof typeof DRAW_STYLE_LABELS;
const linear = ['line','angled','perimeter','ring'] as const;
const surface = ['rectangle','perimeter','oval','ring','line','angled'] as const;
const fill = ['rectangle','oval'] as const;
export const DRAW_STYLE_CATEGORIES = {
  walls:linear, conduits:linear, defenses:linear, zones:surface, areas:surface,
  orders:surface, mine:surface, plans:surface, removePlans:surface,
  removeZones:fill, foundations:surface, floors:surface, cancel:surface,
  plants:fill, rectangle:['rectangle'],
} as const satisfies Record<string,readonly DrawStyle[]>;
export type DrawStyleCategory = keyof typeof DRAW_STYLE_CATEGORIES;

const toolCategories:Readonly<Record<string,DrawStyleCategory>> = {
  wall:'walls', 'power-conduit':'conduits', 'hidden-conduit':'conduits', 'waterproof-conduit':'conduits',
  fence:'defenses', sandbags:'defenses', barricade:'defenses',
  'lay-floor':'floors', 'remove-floor':'floors', 'build-bridge':'foundations', 'remove-bridge':'floors',
  stockpile:'zones', 'dumping-stockpile':'zones', growing:'zones', 'remove-stockpile':'removeZones', 'remove-growing':'removeZones',
  home:'areas', 'remove-home':'areas', 'allowed-expand':'areas', 'allowed-shrink':'areas',
  'build-roof':'areas', 'remove-roof':'areas', 'ignore-roof':'areas', 'snow-clear':'areas', 'remove-snow-clear':'areas',
  'paint-building':'orders','paint-floor':'orders','remove-building-paint':'orders','remove-floor-paint':'orders',
  deconstruct:'orders', 'smooth-surface':'orders', 'smooth-wall':'orders', 'smooth-floor':'orders',
  'fill-in':'plants','open-container':'plants', mine:'mine', 'mine-vein':'plants', chop:'plants', cut:'plants', harvest:'plants', cancel:'cancel', plan:'plans', 'remove-plan':'removePlans',
  'haul-chunks':'rectangle', allow:'rectangle', forbid:'rectangle', strip:'rectangle', uninstall:'rectangle',
  hunt:'rectangle', tame:'rectangle', slaughter:'rectangle', claim:'rectangle',
};
export const drawStyleCategory = (tool:string):DrawStyleCategory|undefined => Object.hasOwn(toolCategories,tool)?toolCategories[tool]:undefined;

export const DRAW_STYLE_PREFERENCE = 'elsewhere.designator-draw-styles.v1';
export type DrawStyleMemory = Partial<Record<DrawStyleCategory,DrawStyle>>;
export function readDrawStyleMemory(raw:string|null):DrawStyleMemory {
  const memory:DrawStyleMemory={};
  try {
    const saved:unknown=JSON.parse(raw??'null');
    if(!saved||typeof saved!=='object')return memory;
    for(const key of Object.keys(DRAW_STYLE_CATEGORIES) as DrawStyleCategory[]){
      const style=(saved as DrawStyleMemory)[key];
      if(style&&(DRAW_STYLE_CATEGORIES[key] as readonly DrawStyle[]).includes(style))memory[key]=style;
    }
  }catch{/* Older or unreadable preferences use the category defaults. */}
  return memory;
}

export function cycleDrawStyle(category:DrawStyleCategory,style:DrawStyle,delta:-1|1):DrawStyle {
  const styles:readonly DrawStyle[]=DRAW_STYLE_CATEGORIES[category];
  return styles[(styles.indexOf(style)+styles.length+delta)%styles.length]!;
}

/** Core snaps each axis along its sign, using the greater displacement. A
 * zero displacement takes the positive sign. The caller clips to the map. */
export function drawStyleEnd(style:DrawStyle,from:Cell,to:Cell,snap:boolean):Cell {
  if(!snap||style==='line')return to;
  const dx=to.x-from.x,dz=to.z-from.z,length=Math.max(Math.abs(dx),Math.abs(dz));
  return {x:from.x+(dx<0?-length:length),z:from.z+(dz<0?-length:length)};
}

/** Row-major cells for areas, ordered perimeter and connected stairway for
 * strokes. Map clipping follows rasterization, including for Ctrl at an edge. */
export function drawStyleCells(style:DrawStyle,from:Cell,to:Cell,mapWidth:number,mapHeight:number):{cells:number[];count:number} {
  const cells:number[]=[];
  let count=0;
  const add=(x:number,z:number)=>{count++;if(x>=0&&x<mapWidth&&z>=0&&z<mapHeight)cells.push(z*mapWidth+x);};
  const left=Math.min(from.x,to.x),right=Math.max(from.x,to.x),top=Math.min(from.z,to.z),bottom=Math.max(from.z,to.z);
  const width=right-left+1,height=bottom-top+1;
  if(style==='line'){
    if(width>=height)for(let x=left;x<=right;x++)add(x,from.z);
    else for(let z=top;z<=bottom;z++)add(from.x,z);
  }else if(style==='angled'){
    // Take a single cardinal step at a time. Core breaks ties on the longer
    // axis and starts designation at the midpoint of the completed path.
    let x=from.x,z=from.z,error=width-height;
    const sx=Math.sign(to.x-x),sz=Math.sign(to.z-z),length=width+height-1;
    const path:number[]=[];
    for(let i=0;i<length;i++){
      path.push(x,z);
      if(error>0||error===0&&width>=height){x+=sx;error-=2*(height-1);}
      else {z+=sz;error+=2*(width-1);}
    }
    const middle=Math.floor((length-1)/2);
    const visit=(i:number)=>add(path[i*2]!,path[i*2+1]!);
    visit(middle);
    for(let i=1;i<=middle;i++){visit(middle-i);visit(middle+i);}
    if(length%2===0)visit(length-1);
  }else if(style==='perimeter'){
    for(let x=left;x<=right;x++)add(x,top);
    for(let z=top+1;z<=bottom;z++)add(right,z);
    if(bottom>top)for(let x=right-1;x>=left;x--)add(x,bottom);
    if(right>left)for(let z=bottom-1;z>top;z--)add(left,z);
  }else if(style==='oval'||style==='ring'){
    const f=Math.fround,ratio=f(width/height),radius=f(width/2+f(.4)),limit=f(radius*radius);
    const centerX=(left+right)/2,centerZ=(top+bottom)/2;
    // Distance increases monotonically outward on each row. Retain only its
    // left edge, then reflect it. An interior ring cell needs all 8 neighbours.
    const edge=(z:number)=>{
      const depth=f((z-centerZ)*ratio),depthSq=f(depth*depth);
      let lo=left,hi=Math.floor(centerX)+1;
      while(lo<hi){
        const mid=(lo+hi)>>1,dx=mid-centerX;
        if(f(depthSq+f(dx*dx))<=limit)hi=mid;else lo=mid+1;
      }
      return lo;
    };
    let before=edge(top-1),current=edge(top);
    for(let z=top;z<=bottom;z++){
      const after=style==='ring'?edge(z+1):0;
      const inner=style==='ring'?Math.max(before,current,after)+1:right+1;
      const end=left+right-current,innerEnd=left+right-inner;
      for(let x=current;x<=end;x++){
        if(x>=inner&&x<=innerEnd)x=innerEnd;
        else add(x,z);
      }
      before=current;current=style==='ring'?after:edge(z+1);
    }
  }else{
    for(let z=top;z<=bottom;z++)for(let x=left;x<=right;x++)add(x,z);
  }
  return {cells,count};
}
