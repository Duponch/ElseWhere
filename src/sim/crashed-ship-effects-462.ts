import {defoliatorAge462,defoliatorRadius462,type ActualCrashedShip462} from './crashed-ship-state-462.ts';
import {healthRandom} from './health.ts';
import {resourceAt} from './farming.ts';
import {plantLeafless} from './plant-life.ts';
import {isPlant} from './plants.ts';
import {isDeadStump382} from './native-special-plants-382.ts';
import {damageResource} from './thing-damage.ts';
import {markResourceChanged} from './resource-mutation-journal.ts';
import {startAnimalManhunter} from './animal-manhunter.ts';
import {sendLetter352} from './letters-352.ts';
import {structuresOfKind} from './structure-navigation.ts';
import type {World,Resource} from './types.ts';
import type {PsychicLevel350} from './psychic-state-350.ts';

const F=Math.fround;
/** Core Rand.InsideUnitCircle uses rejection in a square. Both components and
 * the multiplication retain the installed game's Single storage precision. */
export function drawDefoliatorCell462(part:{x:number;z:number},radius:number,draw:()=>number){
 let x:number,z:number;
 do{x=F(F(F(draw())-.5)*2);z=F(F(F(draw())-.5)*2);}while(F(F(x*x)+F(z*z))>1);
 return {x:part.x+Math.floor(F(x*radius)),z:part.z+Math.floor(F(z*radius))};
}
const roundRandom=(value:number,draw:()=>number)=>Math.floor(value)+(draw()<F(value%1)?1:0);
// Resolved leaflessGraphicPath from the installed Core definitions. Cold
// tolerance and dieIfLeafless are separate rules, so neither substitutes here.
const LEAFLESS_GRAPHICS_462:ReadonlySet<string>=new Set(['ambrosia','saguaro','grass','bush','brambles','willow','cypress','maple','chokevine','moss','berry-bush','oak','poplar','birch','alocasia','teak','cecropia','bamboo']);
function hasLeaflessGraphic(plant:Resource):boolean {
 return plant.species!==undefined?LEAFLESS_GRAPHICS_462.has(plant.species):plant.kind==='berries';
}
/** True means the original was killed. Poison first removes leaves where a
 * leafless graphic exists; a repeated pulse can kill that leafless original. */
export function harmDefoliatorPlant462(world:World,plant:Resource,core:number,draw:()=>number):boolean {
 if(isDeadStump382(plant.species)||!isPlant(plant))return false;
 if(plantLeafless(world,plant))return draw()<.05&&damageResource(world,plant,99999,'rotting');
 if(!hasLeaflessGraphic(plant))return damageResource(world,plant,99999,'rotting');
 if(!plant.plantLife)return damageResource(world,plant,99999,'rotting');
 plant.plantLife.poisonLeaflessCore462=core;markResourceChanged(world,plant);return false;
}
/** This is invoked only on a due harm deadline. Empty cells still consume
 * their spatial draw and the next deadline, as in CompPlantHarmRadius. */
export function advanceDefoliator462(world:World,part:ActualCrashedShip462,core:number):boolean {
 const state=part.crashedShip462;if(state.kind!=='defoliator'||core<state.nextHarmCore)return false;
 const radius=defoliatorRadius462(defoliatorAge462(state,core)),frequency=F(F(F(F(Math.PI)*radius)*radius)*F(.011)),interval=F(60/frequency);
 const draw=()=>healthRandom(world),count=interval>=1?1:roundRandom(F(1/interval),draw);
 state.nextHarmCore=core+(interval>=1?Math.max(1,roundRandom(interval,draw)):1);
 let changed=false;
 for(let i=0;i<count;i++){
  const c=drawDefoliatorCell462(part,radius,draw);if(c.x<0||c.z<0||c.x>=world.width||c.z>=world.height)continue;
  const plant=resourceAt(world,c.z*world.width+c.x);if(!plant)continue;
  const before=plant.plantLife?.poisonLeaflessCore462;
  const crop=!plant.species||plant.species==='cocoa';
  const killed=harmDefoliatorPlant462(world,plant,core,draw);if(killed||before!==plant.plantLife?.poisonLeaflessCore462)changed=true;
  if(killed&&crop){
   world.events.push({tick:world.tick,type:'need',message:'Une culture a succombé au rayonnement défoliateur.'});if(world.events.length>80)world.events.splice(0,world.events.length-80);
  }
 }
 return changed;
}
export function advancePsychicShip462(world:World,part:ActualCrashedShip462,core:number):boolean {
 const state=part.crashedShip462;if(state.kind!=='psychic')return false;
 let changed=false;
 if(core>=state.nextIncreaseCore){
  state.nextIncreaseCore=core+150000;
  if(state.level<5){state.level=(state.level+1) as 3|4|5;changed=true;sendLetter352(world,{cls:'negative',title:'Le bourdonnement psychique s’intensifie',text:`Le fragment affecte plus fortement les ${state.gender==='male'?'hommes':'femmes'} de cette carte. Détruisez sa source pour faire cesser cette émission.`,targets:[{kind:'cell',x:part.x,z:part.z}]});}
 }
 if(core>=state.nextPulseCore){
  let affected=false;
  // CompAnimalInsanityPulser: each spawned animal within 25 cells, tame ones
  // included, tries MentalStateDefOf.Manhunter, neither forced nor force-woken:
  // a sleeping animal stays asleep. The ordinary manhunter hunts people (not
  // the psychic rage of a lance). On a tame animal it carries medical417, the
  // marker of a manhunter not caused by harm, which a tame animal may hold.
  for(const animal of world.wildlife?.animals??[])if((animal.x-part.x)**2+(animal.z-part.z)**2<=625&&animal.state!=='sleeping'&&animal.shipCryptosleepHeldAt277===undefined
   &&startAnimalManhunter(world,animal,core,false,false,animal.domestic?'medical':undefined))affected=true;
  state.nextPulseCore=core+60000+Math.floor(healthRandom(world)*90001);
  if(affected){changed=true;world.events.push({tick:world.tick,type:'command',message:'Une impulsion du fragment psychique a rendu des animaux agressifs.'});if(world.events.length>80)world.events.splice(0,world.events.length-80);}
 }
 return changed;
}
export const hasCrashedShipDrone462=(world:World):boolean=>world.shipCrashHistory462!==undefined&&structuresOfKind(world,'psychic-droner-ship-part').length>0;
const psychicLevel:Readonly<Record<number,PsychicLevel350>>={2:'low',3:'moderate',4:'high',5:'extreme'};
/** Kind membership uses the existing structure index. Mood evaluation never
 * scans the whole map, and destruction removes the causer from this view. */
export function crashedShipDroneLevel462(world:World,gender:'male'|'female'|'none'):PsychicLevel350|undefined {
 if(world.shipCrashHistory462===undefined||gender==='none')return;
 let level=0;
 for(const part of structuresOfKind(world,'psychic-droner-ship-part')){const state=part.crashedShip462;if(state?.kind==='psychic'&&state.gender===gender)level=Math.max(level,state.level);}
 return psychicLevel[level];
}
