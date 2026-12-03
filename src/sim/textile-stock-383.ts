import {APPAREL_TRADE_MATERIAL_VALUES_279} from './apparel-trade-279.ts';
import type {ApparelMaterial} from './apparel-definitions.ts';
import {NEUROTRAINER_ITEMS_400,type NeurotrainerItem400} from './neurotrainers-400.ts';

/** Core Textiles descendants. The unrepresented Sheep wool, human leather
 * and patchleather still take their own draw; they are never relabelled. */
const POOL:readonly (ApparelMaterial|null)[]=Object.freeze(['cloth','synthread','devilstrand','hyperweave',null,
 'alpaca-wool','megasloth-wool','muffalo-wool','bison-wool','plainleather','dog-leather','wolf-leather','panthera-fur','camelhide','bluefur','bear-leather','guinea-pig-fur',null,
 'pig-leather','light-leather','bird-leather','chinchilla-fur','foxfur','lizard-leather','elephant-leather','heavy-fur','rhinoceros-leather','thrumbofur',null]);
const even=(v:number)=>Math.floor(v)+(v-Math.floor(v)===.5?Math.floor(v)%2:v-Math.floor(v)>.5?1:0);
/** Orbital BulkGoods, StockGenerator_Category Textiles: 1-2 distinct defs,
 * uniforms, totalPriceRange 2200-4000 for each. The actual stock is split by
 * the ordinary orbital owner. Current private RNG/ordering, not Core's RNG. */
export function orbitalTextileStock383(draw:()=>number,version=383):{item:ApparelMaterial;quantity:number}[] {
 const remaining=POOL.map((item,index)=>index===4&&version>=454?'sheep-wool' as const:item),count=draw()<.5?1:2,stock:{item:ApparelMaterial;quantity:number}[]=[];
 for(let i=0;i<count;i++){
  const item=remaining.splice(Math.floor(draw()*remaining.length),1)[0],value=Math.fround(2200+Math.fround(1800*Math.fround(draw())));
  if(item)stock.push({item,quantity:Math.max(0,even(Math.fround(value/Math.fround(APPAREL_TRADE_MATERIAL_VALUES_279[item]))))});
 }return stock;
}
/** ExoticMisc generator's eligible Core defs after exclusions. Hyperweave,
 * ThrumboHorn, ElephantTusk, the two disposable ranged defs and, for a local
 * caravan, Luciferium. Only Hyperweave is made by this textile owner. Other
 * selected defs retain the unrepresented stock behavior. */
export function exoticHyperweaveStock383(draw:()=>number,orbital:boolean):number {
 const remaining=Array.from({length:orbital?5:6},(_,i)=>i),count=orbital?3+Math.floor(draw()*3):3;
 let out=0;
 for(let i=0;i<count;i++){
  const index=remaining.splice(Math.floor(draw()*remaining.length),1)[0];
  if(index===0)out=(orbital?50:40)+Math.floor(draw()*(orbital?151:81));
  else if(orbital||index===5)draw();
 }return out;
}

/** Equal-weight Core ExoticMisc draws, without replacement. Entries with no
 * local item still occupy a draw. Hyperweave and luciferium have custom ranges. */
export function exoticStock400(draw:()=>number,orbital:boolean,version=400):{hyperweave:number;tusks?:number;trainers:{item:NeurotrainerItem400;quantity:number}[]} {
 const remaining=['hyperweave','thrumbo-horn','elephant-tusk','triple-rocket','doomsday-rocket',...orbital?[]:['luciferium'],...NEUROTRAINER_ITEMS_400];
 const count=orbital?3+Math.floor(draw()*3):3,result:{hyperweave:number;tusks?:number;trainers:{item:NeurotrainerItem400;quantity:number}[]}={hyperweave:0,trainers:[]};
 for(let i=0;i<count;i++){
  const picked=remaining.splice(Math.floor(draw()*remaining.length),1)[0]!;
  if(picked==='hyperweave')result.hyperweave=(orbital?50:40)+Math.floor(draw()*(orbital?151:81));
  else {
   const quantity=orbital?1+Math.floor(draw()*2):1;
   if(picked==='luciferium')draw();
   if(picked==='elephant-tusk'&&version>=412)result.tusks=quantity;
   if(picked.startsWith('neurotrainer-'))result.trainers.push({item:picked as NeurotrainerItem400,quantity});
  }
 }
 return result;
}
