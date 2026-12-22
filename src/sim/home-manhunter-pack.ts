import {recordIncidentTale659,recordMajorThreat659} from './tales-659.ts';
import {prepareManhunterSpawn261} from './animal-scaria-261.ts';
import {animalSpecies} from './animal-species.ts';
import {manhunterWeight261} from './caravan-manhunter-261.ts';
import {freeColonist} from './colony-economy.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {captureStandability} from './furniture-travel.ts';
import {captureGeographicRenewalSpace262,type RenewalRandom262} from './geographic-renewal-space-262.ts';
import {HOME_PACK_KINDS,HOME_PACK_SCHEMA} from './home-pack-facts.ts';
import {constructFreshInitialWildAnimal256} from './initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256,type InitialAnimalFact256} from './initial-animal-data-256.ts';
import {actors352,journalLetter352} from './letter-producers-352.ts';
import {localBiomeRules256} from './local-biome-rules-v256.ts';
import {blockedCells} from './pathfinding.ts';
import {candidateAccess} from './candidate-access.ts';
import {isRoofed} from './roof-rules.ts';
import {climateTick,siteClimateDefinition,seasonTemperature} from './site-climate.ts';
import {outdoorTemperature} from './temperature.ts';
import type {Cell,Orientation,World} from './types.ts';
import {MAX_WILDLIFE,type WildAnimal} from './wildlife-state.ts';
import {roundWorldInteger} from './world-rivers.ts';

const facts:Readonly<Record<string,InitialAnimalFact256>>=INITIAL_ANIMAL_FACTS_256;
const f=Math.fround;
type Kind=typeof HOME_PACK_KINDS[number];
export const homePackCount452=(power:number,points:number):number=>Math.max(2,Math.min(100,roundWorldInteger(f(points/power))));

function weightedKind(rows:readonly Kind[],points:number,draw:()=>number):Kind|undefined {
 const weights=rows.map(kind=>manhunterWeight261(kind.power,points));
 const total=weights.reduce((sum,weight)=>f(sum+weight),0);
 if(total>0){
  if(rows.length===1)return rows[0];
  let roll=f(draw()*total);
  for(let i=0;i<rows.length;i++)if((roll=f(roll-weights[i]!))<=0)return rows[i];
 }
 if(rows.length&&points>Math.min(...rows.map(kind=>kind.power))*2)return rows.reduce((a,b)=>a.power>=b.power?a:b);
}

/** Without DLC all coastal-only additions are unavailable. Core attempts its
 * biome list, then the same available fauna in seasonally fitting temperatures. */
export function selectHomePackKind452(w:World,points:number,draw:()=>number):Kind|undefined {
 if(!Number.isFinite(points)||points<=0)return;
 const biome=localBiomeRules256(w.site?.biome??w.wildlife?.population?.biome??'temperate-forest',w.schemaVersion);
 if(!biome)return;
 const rows=HOME_PACK_KINDS.filter(kind=>biome.wildAnimals.some(animal=>animal.defId===kind.defId&&animal.commonality>0));
 const first=weightedKind(rows,points,draw);if(first)return first;
 const climate=siteClimateDefinition(w),season=seasonTemperature(climate.latitude,climate.meanTemperature,climateTick(w)),outdoor=outdoorTemperature(w);
 return weightedKind(rows.filter(kind=>season>kind.minimum&&season<kind.maximum&&outdoor>kind.minimum&&outdoor<kind.maximum),points,draw);
}

function legacyPackSpace(w:World){
 const {width,height}=w,stands=captureStandability(w),blocked=blockedCells(w,true),empty=new Set<number>();
 const access=w.pawns.filter(freeColonist).map(p=>candidateAccess(w,p,blocked,empty));
 const edges:Cell[]=[];
 for(let z=0;z<height;z++)for(let x=0;x<width;x++)if(x===0||z===0||x===width-1||z===height-1){
  const c={x,z},i=z*width+x;if(stands(c)&&!isRoofed(w,i)&&access.some(source=>source.has(i)))edges.push(c);
 }
 return {
  entry(random:RenewalRandom262,extra:(cell:number)=>boolean):Cell|undefined{
   const choices=edges.filter(c=>extra(c.z*width+c.x));return choices.length?choices[random.integer(0,choices.length)]:undefined;
  },
  nearby(root:Cell,radius:number,occupied:ReadonlySet<number>,random:RenewalRandom262):Cell|undefined{
   const reach=candidateAccess(w,root,blocked,empty),choices:Cell[]=[];
   for(let z=Math.max(0,root.z-radius);z<=Math.min(height-1,root.z+radius);z++)for(let x=Math.max(0,root.x-radius);x<=Math.min(width-1,root.x+radius);x++){
    const c={x,z},i=z*width+x;
    if((x-root.x)**2+(z-root.z)**2<=radius**2&&!occupied.has(i)&&stands(c)&&reach.has(i))choices.push(c);
   }
   return choices.length?choices[random.integer(0,choices.length)]:undefined;
  },
 };
}

const facingCentre=(w:World,at:Cell):Orientation=>{
 const x=Math.floor(w.width/2)-at.x,z=Math.floor(w.height/2)-at.z;
 return (Math.round(Math.atan2(x,z)/(Math.PI/2))+4)%4 as Orientation;
};

/** Own the entire burst at the storyteller decision. Birth precedes placement
 * and Scaria. A failed placement keeps every existing identity and pile intact. */
export function captureHomePack452(w:World,points:number,draw:()=>number){
 if(w.schemaVersion<HOME_PACK_SCHEMA||!w.wildlife||w.wildlife.animals.length+2>MAX_WILDLIFE)return;
 const random:RenewalRandom262={value:draw,integer:(min,max)=>max<=min?min:min+Math.floor(draw()*(max-min)),float:(min,max)=>max<=min?f(min):f(f(draw()*f(max-min))+min)};
 const choose=()=>selectHomePackKind452(w,points,draw);
 const entryKind=choose();if(!entryKind)return;
 const space=w.site?.revision===3?captureGeographicRenewalSpace262(w):legacyPackSpace(w),occupied=new Set<number>();
 for(const a of [...w.pawns,...w.wildlife.animals,...w.mechanoids??[]]){
  if(a.state==='dead')continue;
  occupied.add(a.z*w.width+a.x);
  if(a.motion&&a.motion.end>w.tick)occupied.add(a.motion.from.z*w.width+a.motion.from.x);
 }
 const enter=()=>space.entry(random,i=>!occupied.has(i)&&!w.tiles[i]!.fogged);
 if(!enter())return;
 return {fire():boolean{
  const kind=choose();if(!kind)return false;
  const entry=enter();if(!entry)return false;
  const count=homePackCount452(kind.power,points),born:WildAnimal[]=[],animals:WildAnimal[]=[];
  if(w.wildlife!.animals.length+count>MAX_WILDLIFE||!Number.isSafeInteger(w.nextId+count))return false;
  const fact=facts[kind.defId];if(!fact)throw Error('Missing Core pack generation definition');
  for(let i=0;i<count;i++){
   const result=constructFreshInitialWildAnimal256({fact,id:w.nextId+i,cell:entry,tick:w.tick,random});
   if(result.status==='blocked')return false;
   born.push(result.animal);
  }
  const core=effectiveCore297(w),arrivalRotation=facingCentre(w,entry);
  for(const a of born){
   const cell=space.nearby(entry,10,occupied,random);if(!cell)return false;
   a.x=cell.x;a.z=cell.z;a.arrivalRotation=arrivalRotation;occupied.add(cell.z*w.width+cell.x);
   const infected=prepareManhunterSpawn261(w,a,core);if(!infected)return false;
   infected.exitAtCore382=core+random.integer(60000,120000);animals.push(infected);
  }
  w.wildlife!.animals.push(...animals);w.nextId+=count;
  w.events.push({tick:w.tick,type:'need',message:`${count} animaux enragés (${animalSpecies(kind.species).label}) ont pénétré dans la région. La scaria les pousse à attaquer les personnes exposées.`});
  if(w.events.length>80)w.events.splice(0,w.events.length-80);
  journalLetter352(w,'threat-big','Meute enragée',actors352([animals[0]!.id]));recordIncidentTale659(w,'ManhunterPack');recordMajorThreat659(w,'Meute enragée');
  return true;
 }};
}
