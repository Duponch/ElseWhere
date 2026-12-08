import {leavesRoughHewn557,ROUGH_HEWN_STONE_557} from './rough-hewn-stone-557.ts';
import {removedMineableTile256} from './local-mineable-owner-256.ts';
import {collapsedRockAt256,excavatedCollapsedRock256,isNaturalRockTile256} from './collapsed-rocks-256.ts';
import {retainExplorationCell256} from './exploration-state-256.ts';
import type { Tile, World } from './types.ts';

/** Core resource rock; it inherits natural-rock pick damage (80), not 40. */
export const ORE_DEFINITIONS = Object.freeze({
  jade:Object.freeze({hp:1500,yield:40,item:'jade',label:'Gisement de jade',color:0x78a28c}),
  steel: Object.freeze({hp:1500,yield:40,item:'steel',label:'Acier compacté',color:0x725c53}),
  machinery: Object.freeze({hp:2000,yield:2,item:'component',label:'Machines compactées',color:0xb38d53}),
  silver: Object.freeze({hp:1500,yield:40,item:'silver',label:'Minerai d’argent',color:0x8f918f}),
  gold: Object.freeze({hp:1500,yield:40,item:'gold',label:"Minerai d'or",color:0xb4a344}),
  uranium:Object.freeze({hp:4000,yield:40,item:'uranium',label:'Minerai d’uranium',color:0x777d73}),
  plasteel: Object.freeze({hp:8000,yield:40,item:'plasteel',label:'Plastacier compacté',color:0x839f9f}),
} as const);
export const STEEL_ORE = ORE_DEFINITIONS.steel;
export function validOre(tile: {terrain:unknown;ore?:unknown}, version:number):boolean {
  return tile.ore===undefined || tile.terrain==='rock' && (version>=256 && tile.ore==='jade' || version>=243 && tile.ore==='silver' || version>=241 && tile.ore==='uranium' || version>=29 && tile.ore==='steel' || version>=41 && tile.ore==='machinery' || version>=123 && (tile.ore==='gold'||tile.ore==='plasteel'));
}

function sample(seed:number,cell:number):number {
  let n=seed^Math.imul(cell+1,0x1f123bb5)^0x452a9937;
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
/** Generation-only streams: connected steel (30–40) and machinery (3–6) deposits.
 * Exposed seeds, compact growth, one-cell separation; no topology/RNG changes.
 * Density is a local valley preset, not a recreation of Core's world generator. */
type GenerationWorld=Pick<World,'tiles'|'width'|'height'|'seed'>;
export const generateSteel=(world:GenerationWorld):void=>generateDeposit(world,'steel',30,40,0);
export const generateMachinery=(world:GenerationWorld):void=>generateDeposit(world,'machinery',3,6,0x55c741);
function generateDeposit(world:GenerationWorld,ore:NonNullable<Tile['ore']>,min:number,max:number,salt:number):void {
  const {tiles,width,height}=world,seed=world.seed^salt;
  const neighbors=(i:number):number[]=>{
    const x=i%width,z=Math.floor(i/width),out:number[]=[];
    if(x)out.push(i-1);if(x+1<width)out.push(i+1);if(z)out.push(i-width);if(z+1<height)out.push(i+width);
    return out;
  };
  const rocks=tiles.reduce((n,t)=>n+(isNaturalRockTile256(t)?1:0),0);
  if(rocks<min)return;
  const candidates=tiles.flatMap((t,i)=>isNaturalRockTile256(t)&&neighbors(i).some(j=>tiles[j]!.terrain!=='rock'&&tiles[j]!.terrain!=='water')?[i]:[])
    .sort((a,b)=>sample(seed,a)-sample(seed,b)||a-b);
  const budget=Math.max(1,Math.floor(rocks/500));
  let deposits=0,attempts=0;
  for(const origin of candidates) {
    if(deposits>=budget||attempts++>=budget*24)break;
    const eligible=(i:number)=>isNaturalRockTile256(tiles[i]!)&&!tiles[i]!.ore&&!neighbors(i).some(j=>tiles[j]!.ore);
    if(!eligible(origin))continue;
    const target=min+Math.floor(sample(seed^0x3391,origin)*(max-min+1)),chosen:number[]=[],seen=new Set<number>([origin]),frontier=[origin];
    const ox=origin%width,oz=Math.floor(origin/width);
    const score=(i:number)=>Math.hypot(i%width-ox,Math.floor(i/width)-oz)+sample(seed^0x1271,i)*1.7;
    while(frontier.length&&chosen.length<target) {
      let best=0;for(let k=1;k<frontier.length;k++)if(score(frontier[k]!)<score(frontier[best]!))best=k;
      const i=frontier.splice(best,1)[0]!;chosen.push(i);
      for(const j of neighbors(i))if(!seen.has(j)&&eligible(j)){seen.add(j);frontier.push(j);}
    }
    if(chosen.length<min)continue;
    for(const i of chosen)tiles[i]={...tiles[i]!,ore};
    deposits++;
  }
}

/** Building.DeSpawn while playing: a natural stone rock leaves its Core
 * leaveTerrain (schema 557, rough-hewn); ores and collapsed rocks keep the
 * substrate. Generation-time Vanish uses removedMineableTile256 directly. */
export function minedFloor(tile:Tile,version:number):Tile {
 if(tile.mineable){
  const actual=removedMineableTile256(tile,tile.mineable.id);if(!actual)throw Error('Invalid actual Mineable original');
  return leavesRoughHewn557(version,tile)?{...actual,terrain:ROUGH_HEWN_STONE_557,stone:tile.stone!}:actual;
 }
 if(collapsedRockAt256(tile))return retainExplorationCell256(tile,excavatedCollapsedRock256(tile));
 return retainExplorationCell256(tile,{terrain:leavesRoughHewn557(version,tile)?ROUGH_HEWN_STONE_557:'rough-stone',...tile.stone?{stone:tile.stone}:{}});
}
