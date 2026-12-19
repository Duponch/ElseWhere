import {bodySizeAtAge} from './animal-life.ts';
import {corpseStage} from './corpses.ts';
import {footprintCells} from './definitions.ts';
import {START_STRUCTURE_PHYSICS_256} from './player-start-physics-256.ts';
import {isRoofed} from './roof-rules.ts';
import {SCHEMA_632} from './schema-632.ts';
import {TemperatureView} from './temperature.ts';
import {VENT_INTERVAL,ventFaces} from './vent.ts';
import type {RotState} from './food-preservation.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';
import {toxicEnvironmentResistance294} from './toxic-fallout-dose-294.ts';
import type {WildAnimal} from './wildlife-state.ts';

/* Schema 632: the rot stink gas of Core (Verse.GasGrid restricted to RotStink,
 * GasUtility, CompRottable). One density 0..255 per cell, kept only for the
 * cells that hold some, in the same shape as the blinding smoke of schema 402.
 * Core walks every cell of the map in one random order, dissipating each once
 * per 64 Core ticks and diffusing it once per 32; here only the cells that hold
 * gas are walked, at the moment their rank in that order falls due. */
export const ROT_STINK_MAX632=255;
/** GasGrid.TryDiffuseGases: a density under 17 does not spread, and a move of
 * less than 17 units is not made. */
export const ROT_STINK_DIFFUSION_MIN632=17;
/** GasGrid.TryDissipateGases: RotStink loses 4 per visit, half under a roof. */
export const ROT_STINK_DISSIPATION632=4;
export const ROT_STINK_DIFFUSION_PERIOD_CORE632=32,ROT_STINK_DISSIPATION_PERIOD_CORE632=64;
/** GasGrid.AddGas overflow: at most the cells of a radius of 40. */
export const ROT_STINK_OVERFLOW_CELLS632=5025;
/** Verse.Corpse.TickRare and CompProperties_Rottable. */
export const ROT_STINK_RARE_CORE632=250;
export const ROT_STINK_CORPSE_AMOUNT632=52,ROT_STINK_HUMAN_FACTOR632=1.15,ROT_STINK_MEAT_AMOUNT632=2;

export type RotStinkGrid632=Record<number,number>;

function mix(a:number,b:number,c=0):number {
  let n=Math.imul((a^0x632c0de5)>>>0,0x9e3779b1)^Math.imul(b+0x7f4a7c15|0,0x85ebca6b)^Math.imul(c+0x165667b1|0,0xc2b2ae35);
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
}

export const rotStinkAt632=(w:Pick<World,'rotStink632'>,index:number):number=>w.rotStink632?.[index]??0;

interface GasBlocks {
  /** Full edifices and rock: they hold no gas at all. */
  solid:Set<number>;
  /** Closed doors: nothing moves into them, what is inside stays. */
  closed:Set<number>;
}
/** GasGrid.GasCanMoveTo: an edifice of full fillage stops the gas, except an
 * open door. Natural rock is such an edifice. */
function gasBlocks(w:World):GasBlocks {
  const solid=new Set<number>(),closed=new Set<number>();
  for(const s of w.structures){
    const facts=START_STRUCTURE_PHYSICS_256[s.kind];
    if(!facts?.fullFill||facts.door&&s.door?.open)continue;
    const into=facts.door?closed:solid;
    for(const c of footprintCells(s))into.add(c.z*w.width+c.x);
  }
  return {solid,closed};
}
const rock=(w:World,index:number):boolean=>{const tile=w.tiles[index]!;return tile.terrain==='rock'||!!tile.collapsedRock;};
const canMove=(w:World,blocks:GasBlocks,index:number):boolean=>!blocks.solid.has(index)&&!blocks.closed.has(index)&&!rock(w,index);
/** Cardinal neighbours in Core's order (north, east, south, west). */
function neighbour(w:World,index:number,direction:number):number {
  const x=index%w.width;
  if(direction===0)return index+w.width<w.width*w.height?index+w.width:-1;
  if(direction===1)return x+1<w.width?index+1:-1;
  if(direction===2)return index>=w.width?index-w.width:-1;
  return x>0?index-1:-1;
}

/** GasGrid.AddGas: the cell takes up to 255 and the excess floods outwards. */
export function addRotStink632(w:World,index:number,amount:number,blocks?:GasBlocks):void {
  if(!Number.isFinite(amount)||amount<=0||Number(w.schemaVersion)<SCHEMA_632||!w.tiles[index])return;
  const walls=blocks??gasBlocks(w);
  if(!canMove(w,walls,index))return;
  const grid:RotStinkGrid632=w.rotStink632??={};
  const total=(grid[index]??0)+Math.round(amount);
  grid[index]=Math.min(ROT_STINK_MAX632,total);
  let rest=total-ROT_STINK_MAX632;
  if(rest<=0)return;
  const queue=[index],seen=new Set(queue);
  for(let at=0;at<queue.length&&rest>0&&at<ROT_STINK_OVERFLOW_CELLS632;at++){
    const cell=queue[at]!,add=Math.min(rest,ROT_STINK_MAX632-(grid[cell]??0));
    if(add>0){grid[cell]=(grid[cell]??0)+add;rest-=add;}
    for(let d=0;d<4;d++){
      const next=neighbour(w,cell,d);
      if(next>=0&&!seen.has(next)&&canMove(w,walls,next)){seen.add(next);queue.push(next);}
    }
  }
}

/** The thing's rare tick (every 250 Core ticks, bucketed by identity) falls in
 * the ten Core ticks of this local tick. */
export function rotStinkRareDue632(id:number,tick:number):boolean {
  const bucket=Math.abs(id)%ROT_STINK_RARE_CORE632,end=tick*10;
  return Math.floor((end-bucket)/ROT_STINK_RARE_CORE632)!==Math.floor((end-10-bucket)/ROT_STINK_RARE_CORE632);
}
/** GasUtility.RotStinkToSpawnForCorpse for a corpse already known to rot.
 * RotRateAtTemperature of the rounded temperature must be above zero; Unity
 * rounds a half to the even value, so 0.5 degrees gives nothing. */
export function rotStinkForCorpse632(bodySize:number,humanlike:boolean,temperature:number):number {
  return temperature>.5?Math.ceil(bodySize*(humanlike?ROT_STINK_HUMAN_FACTOR632:1)*ROT_STINK_CORPSE_AMOUNT632):0;
}

interface Emitter {cell:Cell;bodySize:number;human:boolean}
const rottingAt=(rot:RotState|undefined,tick:number):boolean=>!!rot&&corpseStage({rot} as MaterialPile,tick)==='rotting';
/** Spawned rotting corpses due this tick: piles on the ground, and the bodies
 * still waiting for a free floor cell. Carried and buried bodies emit nothing;
 * a mechanoid does not rot. */
function corpseEmitters(w:World):Emitter[] {
  const out:Emitter[]=[];
  for(const pile of w.piles){
    if(pile.kind!=='corpse'||pile.owner.type!=='ground'||!rotStinkRareDue632(pile.id,w.tick)||!rottingAt(pile.rot,w.tick))continue;
    if(pile.corpse)out.push({cell:pile.owner,bodySize:bodySizeAtAge(pile.corpse.species,pile.corpse.ageTicks,pile.corpse.growthTracker?.value),human:false});
    else if(pile.humanCorpse)out.push({cell:pile.owner,bodySize:1,human:true});
  }
  for(const animal of w.wildlife?.animals??[])if(animal.state==='dead'&&rotStinkRareDue632(animal.id,w.tick)&&rottingAt(animal.corpseRot,w.tick))
    out.push({cell:animal,bodySize:bodySizeAtAge(animal.species,animal.ageTicks,animal.growthTracker?.value),human:false});
  for(const person of w.pawns)if(person.state==='dead'&&person.body&&person.body.pileId===undefined&&person.body.lostAt===undefined
    &&rotStinkRareDue632(person.id,w.tick)&&rottingAt(person.body.rot,w.tick))out.push({cell:person,bodySize:1,human:true});
  return out;
}
function emit(w:World):void {
  const emitters=corpseEmitters(w);if(!emitters.length)return;
  const view=new TemperatureView(w),blocks=gasBlocks(w);
  for(const {cell,bodySize,human} of emitters)addRotStink632(w,cell.z*w.width+cell.x,rotStinkForCorpse632(bodySize,human,view.at(w,cell)),blocks);
}
/** CompRottable with rotDestroys (raw meat): the rotten stack leaves twice its
 * count of gas where it lay. */
export function emitRottenMeat632(w:World,pile:MaterialPile):void {
  if(pile.owner.type==='ground')addRotStink632(w,pile.owner.z*w.width+pile.owner.x,ROT_STINK_MEAT_AMOUNT632*pile.quantity);
}

/** Building_Vent.TickRare: the two faces of an open vent share their average. */
function equalizeVents(w:World,blocks:GasBlocks):void {
  const grid=w.rotStink632!;
  for(const s of w.structures){
    if(s.kind!=='vent'||!s.vent?.open||w.tick%VENT_INTERVAL!==s.id%VENT_INTERVAL)continue;
    const cells:number[]=[];
    for(const face of ventFaces(s)){
      const index=face.z*w.width+face.x;
      if(face.x>=0&&face.z>=0&&face.x<w.width&&face.z<w.height&&canMove(w,blocks,index))cells.push(index);
    }
    if(cells.length<2)continue;
    const value=Math.floor(cells.reduce((sum,cell)=>sum+(grid[cell]??0),0)/cells.length);
    for(const cell of cells)if(value>0)grid[cell]=value;else delete grid[cell];
  }
}

/** Walk the gas cells through the ten Core ticks of this local tick. */
function spread(w:World,blocks:GasBlocks):void {
  const grid=w.rotStink632!,area=w.width*w.height;
  const perDissipation=Math.ceil(area/ROT_STINK_DISSIPATION_PERIOD_CORE632),perDiffusion=Math.ceil(area/ROT_STINK_DIFFUSION_PERIOD_CORE632);
  const first=w.tick*10-9;
  const fading:number[][]=Array.from({length:10},()=>[]),moving:{cell:number;rank:number}[][]=Array.from({length:10},()=>[]);
  const enrolled=new Set<number>();
  const enrol=(cell:number,after:number):void=>{
    if(enrolled.has(cell))return;
    enrolled.add(cell);
    const rank=mix(w.seed,cell)%area;
    const fade=(Math.floor(rank/perDissipation)-first%64+64)%64;
    if(fade<10&&fade>after)fading[fade]!.push(cell);
    for(let step=(Math.floor(rank/perDiffusion)-first%32+32)%32;step<10;step+=ROT_STINK_DIFFUSION_PERIOD_CORE632)
      if(step>after)moving[step]!.push({cell,rank});
  };
  for(const key of Object.keys(grid)){
    const cell=Number(key);
    if(blocks.solid.has(cell)||rock(w,cell))delete grid[cell];else enrol(cell,-1);
  }
  for(let step=0;step<10;step++){
    const core=first+step;
    for(const cell of fading[step]!){
      const density=grid[cell];if(density===undefined)continue;
      const left=density-(isRoofed(w,cell)?ROT_STINK_DISSIPATION632/2:ROT_STINK_DISSIPATION632);
      if(left>0)grid[cell]=left;else delete grid[cell];
    }
    const due=moving[step]!;
    if(due.length>1)due.sort((a,b)=>a.rank-b.rank||a.cell-b.cell);
    for(const {cell} of due){
      let density=grid[cell]??0;
      if(density<ROT_STINK_DIFFUSION_MIN632)continue;
      // Core shuffles the four directions before each diffusion.
      const order=[0,1,2,3];let draw=mix(w.seed,cell,core);
      for(let i=3;i>0;i--){const j=draw%(i+1);draw=Math.floor(draw/(i+1));const held=order[i]!;order[i]=order[j]!;order[j]=held;}
      for(const direction of order){
        const next=neighbour(w,cell,direction);
        if(next<0||!canMove(w,blocks,next))continue;
        const there=grid[next]??0,move=Math.floor((density-there)/2);
        if(density<=there||move<ROT_STINK_DIFFUSION_MIN632)continue;
        density-=move;grid[cell]=density;grid[next]=there+move;
        if(!there)enrol(next,step);
        if(density<ROT_STINK_DIFFUSION_MIN632)break;
      }
    }
  }
}

/** One local tick: corpses due emit, open vents even out, then the gas fades
 * and spreads. A map without corpse or gas costs one pass over its piles. */
export function advanceRotStink632(w:World):void {
  if(Number(w.schemaVersion)<SCHEMA_632)return;
  emit(w);
  if(!w.rotStink632)return;
  const blocks=gasBlocks(w);
  equalizeVents(w,blocks);
  spread(w,blocks);
  for(const _ in w.rotStink632)return;
  delete w.rotStink632;
}

/** Core RCellFinder.CanWanderToCell (careAboutRotStink): a wanderer whose
 * ToxicEnvironmentResistance is under 1 (person) or 0.5 (animal) refuses a
 * cell holding rot stink during the first 20 of its 35 tries. */
export const ROT_STINK_WANDER_TRIES632=20;
export function rotStinkWanderAvoid632(w:World,actor:Pawn|WildAnimal):((index:number)=>boolean)|undefined {
  const grid=w.rotStink632;
  if(!grid||toxicEnvironmentResistance294(w,actor)>=('species'in actor?.5:1))return;
  return index=>!!grid[index];
}
export function validRotStink632(world:Pick<World,'rotStink632'|'width'|'height'>,version:number):boolean {
  const grid=world.rotStink632;
  if(grid===undefined)return true;
  if(version<SCHEMA_632||!grid||typeof grid!=='object'||Array.isArray(grid))return false;
  const entries=Object.entries(grid),area=world.width*world.height;
  return entries.length>0&&entries.every(([key,value])=>{
    const index=Number(key);
    return String(index)===key&&Number.isInteger(index)&&index>=0&&index<area&&Number.isInteger(value)&&value>0&&value<=ROT_STINK_MAX632;
  });
}
