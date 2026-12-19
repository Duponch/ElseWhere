import {VANOMETRIC_GLOW_641} from './special-buildings-data-641.ts';
import {lampColor434} from './advanced-lights-434.ts';
import {ancientCrateLit630,ANCIENT_CRATE_GLOW_630} from './ancient-crate-630.ts';
import {ANCIENT_LAMP_GLOW_628} from './ancient-decor-data-628.ts';
import {WALL_TORCH_413} from './wall-torch-413.ts';
import {WALL_LAMP_GLOW_363} from './wall-lamp-363.ts';
import {caveLightSources256} from './cave-flora-256.ts';
import { isPowerActive } from './power-rules.ts';
import { SUN_LAMP_RADIUS,SUN_LAMP_OVERLIGHT_RADIUS,sunLampActive } from './sun-lamp.ts';
import type { Structure, World } from './types.ts';
import { peekStructureMembershipToken } from './structure-navigation.ts';
import {structureFamily379} from './structure-family-379.ts';
import {terrainJournalReadOwner} from './terrain-read-scope.ts';

export interface LightSource {cell:number;radius:number;red:number;green:number;blue:number;overlightRadius?:number;colored?:true}

/** Core 1.6.4871 glower channels. Warm sources share a red maximum, allowing
 * the scalar fast path; the powered machining table is blue-dominant. */
const memberKinds=new Set<Structure['kind']>(['ancient-lamp','glow-pod','torch-lamp','wall-torch','campfire','electric-crematorium','electric-smelter','wood-generator','chemfuel-generator','standing-lamp','wall-lamp','flood-light','sun-lamp','machining-table','ancient-hermetic-crate','vanometric-power-cell']);
export const isStructureLightMember=(kind:Structure['kind']):boolean=>memberKinds.has(kind);
/** Same predicates and stable source ordering, with already selected members. */
function structureLightSources(world:World,members:readonly Structure[]):LightSource[] {
  return members.flatMap(s=>{
    const cell=s.z*world.width+s.x;
    if(s.kind==='glow-pod')return [{cell,radius:6,red:113,green:141,blue:117}];
    if(s.kind==='ancient-lamp')return [{cell,...ANCIENT_LAMP_GLOW_628}];
    if(s.kind==='wall-torch'&&s.fuel?.ticks)return [{cell,...WALL_TORCH_413.glow}];
    if(s.kind==='torch-lamp'&&s.fuel?.ticks)return [{cell,radius:10,red:184,green:136,blue:83}];
    if(s.kind==='campfire'&&s.fuel?.ticks)return [{cell,radius:10,red:252,green:187,blue:113}];
    if(s.kind==='electric-crematorium'&&isPowerActive(s))return [{cell,radius:6,red:217,green:112,blue:33}];
    if(s.kind==='electric-smelter'&&isPowerActive(s))return [{cell,radius:6,red:217,green:112,blue:33}];
    if(s.kind==='wood-generator'&&isPowerActive(s))return [{cell,radius:6,red:217,green:112,blue:33}];
    if(s.kind==='chemfuel-generator'&&isPowerActive(s))return [{cell,radius:6,red:80,green:112,blue:180}];
    if((s.kind==='standing-lamp'||s.kind==='wall-lamp'||s.kind==='flood-light')&&isPowerActive(s))return [{cell,radius:s.kind==='flood-light'?24:s.kind==='wall-lamp'?WALL_LAMP_GLOW_363.radius:12,...lampColor434(s),...(s.lightColor?{colored:true as const}:{})}];
    if(s.kind==='sun-lamp'&&sunLampActive(world,s))return [{cell,radius:SUN_LAMP_RADIUS,red:370,green:370,blue:370,overlightRadius:SUN_LAMP_OVERLIGHT_RADIUS}];
    if(s.kind==='machining-table'&&isPowerActive(s))return [{cell,radius:5,red:73,green:123,blue:138}];
    // Schema 630: the hermetic crate's IThingGlower, lit while it holds any Thing.
    if(s.kind==='ancient-hermetic-crate'&&ancientCrateLit630(s))return [{cell,...ANCIENT_CRATE_GLOW_630}];
    // Schema 641: the vanometric cell's CompGlower, lit while its plant is on.
    if(s.kind==='vanometric-power-cell'&&isPowerActive(s))return [{cell,...VANOMETRIC_GLOW_641}];
    return [];
  });
}
export function lightSourcesFromMembers(world:World,members:readonly Structure[],caves:readonly LightSource[]):LightSource[] {return structureLightSources(world,members).concat([...caves]).sort((a,b)=>a.cell-b.cell);}
/* Light member structures in source order, cached by the shared structure
 * membership token (kinds/positions are immutable). Activity (fuel, power,
 * sun lamp state) is still evaluated live on every call. Non-member kinds
 * contribute no source, so the result is identical to scanning every
 * structure, including the stable order of equal cells after sorting. */
const membersByToken=new WeakMap<object,readonly Structure[]>();
function lightMembers(world:World):readonly Structure[] {
  if(terrainJournalReadOwner()){
    const resident=structureFamily379(world,'light-source-owners',isStructureLightMember);
    if(resident!==world.structures)return resident;
  }
  // Only an existing index is used (see peekStructureMembershipToken).
  const token=peekStructureMembershipToken(world);if(!token)return world.structures.filter(s=>memberKinds.has(s.kind));
  let members=membersByToken.get(token);
  if(!members){members=world.structures.filter(s=>memberKinds.has(s.kind));membersByToken.set(token,members);}
  return members;
}
/** Whether a member emits now: exactly the predicate of structureLightSources. */
function memberActive(world:World,s:Structure):boolean {
  switch(s.kind){
    case 'glow-pod':case 'ancient-lamp':return true;
    case 'torch-lamp':case 'wall-torch':case 'campfire':return !!s.fuel?.ticks;
    case 'sun-lamp':return sunLampActive(world,s);
    case 'ancient-hermetic-crate':return ancientCrateLit630(s);
    default:return isPowerActive(s);
  }
}
/* The sorted sources of one member list, kept while every member keeps its
 * kind, cell and activity, and the cave sources keep their identity. A
 * source's fields depend only on those three, so the result is the array a
 * fresh computation would give. The array is frozen and shared: readers only
 * read it, and an identical array lets the light caches skip their
 * field-by-field comparison. */
interface SourcesMemo {kinds:Structure['kind'][];cells:Float64Array;active:Uint8Array;colors:(Structure['lightColor'])[];channels:Float64Array;caves:readonly LightSource[];sources:readonly LightSource[]}
const sourceMemos=new WeakMap<readonly Structure[],{caves?:SourcesMemo;plain?:SourcesMemo}>();
const NO_CAVES:readonly LightSource[]=Object.freeze([]);
export function lightSources(world:World,includeCavePlants=true):readonly LightSource[] {
  if(!peekStructureMembershipToken(world))return structureLightSources(world,lightMembers(world)).concat(includeCavePlants?[...caveLightSources256(world)]:[]).sort((a,b)=>a.cell-b.cell);
  const members=lightMembers(world),caves=includeCavePlants?caveLightSources256(world):NO_CAVES,width=world.width;
  let slot=sourceMemos.get(members);if(!slot){slot={};sourceMemos.set(members,slot);}
  const memo=includeCavePlants?slot.caves:slot.plain;
  if(memo&&memo.caves===caves){
    let same=true;
    for(let i=0;i<members.length;i++){const s=members[i]!;
      const c=s.lightColor;
      if(s.kind!==memo.kinds[i]||s.z*width+s.x!==memo.cells[i]||(memberActive(world,s)?1:0)!==memo.active[i]||c!==memo.colors[i]||c&&(c.red!==memo.channels[i*3]||c.green!==memo.channels[i*3+1]||c.blue!==memo.channels[i*3+2])){same=false;break;}
    }
    if(same)return memo.sources;
  }
  const kinds:Structure['kind'][]=[],cells=new Float64Array(members.length),active=new Uint8Array(members.length),colors:(Structure['lightColor'])[]=[],channels=new Float64Array(members.length*3);
  for(let i=0;i<members.length;i++){const s=members[i]!;kinds.push(s.kind);cells[i]=s.z*width+s.x;active[i]=memberActive(world,s)?1:0;colors.push(s.lightColor);if(s.lightColor){channels[i*3]=s.lightColor.red;channels[i*3+1]=s.lightColor.green;channels[i*3+2]=s.lightColor.blue;}}
  const sources=Object.freeze(structureLightSources(world,members).concat([...caves]).sort((a,b)=>a.cell-b.cell));
  const next={kinds,cells,active,colors,channels,caves,sources};if(includeCavePlants)slot.caves=next;else slot.plain=next;
  return sources;
}
