import {FLORA_DEFINITIONS} from './biome-flora.ts';
import {footprintCells} from './definitions.ts';
import {captureStandability} from './furniture-travel.ts';
import {RoomTopologyCache} from './room-topology.ts';
import {roofCells} from './roof-rules.ts';
import {soilFertility} from './soil.ts';
import {outdoorTemperature,TemperatureView} from './temperature.ts';
import {createWildPlantResource256} from './wild-plant-acquisition-v256.ts';
import {damageResource} from './thing-damage.ts';
import {resourceMaxHp} from './thing-damage-rules.ts';
import {markResourceArrayChanged} from './resource-mutation-journal.ts';
import {journalLetter352,cell352} from './letter-producers-352.ts';
import {VerseRand} from './verse-rand.ts';
import type {Resource,World} from './types.ts';

const validBiomes=new Set(['tropical-rainforest','tropical-swamp','temperate-forest','temperate-swamp','boreal-forest','arid-shrubland']);
const definition=FLORA_DEFINITIONS.ambrosia;
const warm=(temp:number)=>temp>0&&temp<definition.maxGrowthTemperature;
interface SproutAdmission383 {
 readonly roots:readonly number[];readonly candidates:Uint8Array;
 readonly plants:ReadonlyMap<number,Resource>;readonly standable:(cell:{x:number;z:number})=>boolean;
}
/** Core IncidentWorker_AmbrosiaSprout: legal biome, growth season, a root at
 * least ten cells from the edge in a ≥64-cell psychologically outdoor room.
 * The masks exist only for a real Misc opportunity, never for a game tick.
 * A crop/job/packed Thing remains untouched where our map lacks the full
 * GenSpawn wipe contract; a small ordinary wild plant can be replaced. */
export function prepareAmbrosiaSprout383(world:World):SproutAdmission383|undefined {
 if(world.schemaVersion<383||!world.flora||!world.climate||!validBiomes.has(world.site?.biome??'temperate-forest')||!warm(outdoorTemperature(world))||world.width<=20||world.height<=20||!Number.isSafeInteger(world.nextId+20))return;
 const {width,height}=world,size=width*height,topology=new RoomTopologyCache().read(world),covered=new Map<number,number>();
 for(const i of roofCells(world)){const label=topology.labelAt(i);if(label!==undefined&&label>0)covered.set(label,(covered.get(label)??0)+1);}
 const outdoors=new Set<number>(),large=new Set<number>();
 for(const room of topology.allSpaces()){const open=room.cellCount-(covered.get(room.id)??0);if(open>=300||room.touchesMapEdge&&open>=room.cellCount*.5){outdoors.add(room.id);if(room.cellCount>=64)large.add(room.id);}}
 if(!large.size)return;
 const blocked=new Uint8Array(size),key=(cell:{x:number;z:number})=>cell.z*width+cell.x;
 for(const s of world.structures)for(const c of footprintCells(s))blocked[key(c)]=1;
 for(const j of world.jobs)for(const c of footprintCells(j))blocked[key(c)]=1;
 for(const p of world.piles)if(p.owner.type==='ground')blocked[key(p.owner)]=1;
 for(const p of world.packed)if(p.owner.type==='ground')blocked[key(p.owner)]=1;
 for(const zone of world.growingZones)for(const i of zone.cells)blocked[i]=1;
 const plants=new Map<number,Resource>();for(const p of world.resources){const i=key(p);plants.set(i,p);if(p.kind==='rock'||p.kind==='tree'||!p.species||p.species==='ambrosia'||p.sown291||FLORA_DEFINITIONS[p.species].growDays>10||!resourceMaxHp(p))blocked[i]=1;}
 const standable=captureStandability(world),temperatures=new TemperatureView(world),candidates=new Uint8Array(size),roots:number[]=[];
 for(let i=0;i<size;i++){
  const tile=world.tiles[i]!,label=topology.labelAt(i)!;
  if(blocked[i]||!outdoors.has(label)||tile.floor||tile.bridge||tile.fogged||soilFertility(tile.terrain)<definition.minFertility)continue;
  const c={x:i%width,z:Math.floor(i/width)};if(!standable(c)||!warm(temperatures.at(world,c)))continue;
  candidates[i]=1;if(large.has(label)&&c.x>=10&&c.z>=10&&c.x<width-10&&c.z<height-10)roots.push(i);
 }
 if(roots.length)return {roots,candidates,plants,standable};
}

/** A real grove of up to 10–20 unique plants within six cells of one legal
 * root. The bounded connected walk mask approximates Core's closewalk region
 * sampling without routing repeatedly to each candidate. All additions are
 * actual Resource owners and one resource-journal membership change. */
export function resolveSelectedAmbrosiaSprout383(world:World,seed:number):boolean {
 // Re-read the actual world, not an earlier externally mutable admission.
 const admission=prepareAmbrosiaSprout383(world);if(!admission)return false;
 const random=new VerseRand(seed|0),root=admission.roots[random.range(0,admission.roots.length)]!,width=world.width,rx=root%width,rz=Math.floor(root/width);
 const seen=new Set<number>([root]),queue=[root],possible:number[]=[];
 for(let head=0;head<queue.length;head++){
  const i=queue[head]!,x=i%width,z=Math.floor(i/width);if(admission.candidates[i])possible.push(i);
  for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]] as const){const xx=x+dx,zz=z+dz,n=zz*width+xx;
   if((xx-rx)**2+(zz-rz)**2>36||seen.has(n)||!admission.standable({x:xx,z:zz}))continue;seen.add(n);queue.push(n);
  }
 }
 const count=Math.min(random.rangeInclusive(10,20),possible.length);if(count<1)return false;
 const born:Resource[]=[],replaced:Resource[]=[];let nextId=world.nextId;
 for(let n=0;n<count;n++){
  const at=possible.splice(random.range(0,possible.length),1)[0]!,plant=createWildPlantResource256(world,nextId++,at%width,Math.floor(at/width),'ambrosia',Math.fround(.15),true);if(!plant)return false;
  const previous=admission.plants.get(at);if(previous)replaced.push(previous);born.push(plant);
 }
 for(const previous of replaced)if(!damageResource(world,previous,resourceMaxHp(previous),'replacement'))throw Error('Ambrosia incident lost its preflighted wild plant');
 const before=world.resources;world.resources=[...before,...born];markResourceArrayChanged(world,before,born,[]);world.nextId=nextId;
 // The old biome preset owns a fixed flora capacity rather than Core's
 // growing density calculation. Admit the actual new wild plants there too;
 // geographic maps use their existing renewal owner unmodified.
 if(world.flora?.revision===1)world.flora.capacity=Math.min(world.width*world.height,world.flora.capacity+born.length-replaced.length);
 world.events.push({tick:world.tick,type:'need',message:`${born.length} buissons d’ambroisie ont poussé. Laissez-les grandir pour récolter leurs fruits.`});if(world.events.length>80)world.events.splice(0,world.events.length-80);
 journalLetter352(world,'positive','Pousses d’ambroisie',[cell352(born[0]!)]);return true;
}
