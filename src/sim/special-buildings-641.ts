import {addMaterial} from './materials.ts';
import {groundPilesAt} from './ground-placement.ts';
import {blockedCells} from './pathfinding.ts';
import {shelfAt} from './shelf-storage.ts';
import {isPowerActive} from './power-rules.ts';
import {structuresOfKind} from './structure-navigation.ts';
import {psychicSensitivityWithFoil408} from './psychic-foil-408.ts';
import {footprintCells} from './definitions.ts';
import type {MoodThought} from './mood.ts';
import type {Cell,MaterialPile,Pawn,Structure,World} from './types.ts';
import {SPECIAL_BUILDINGS_SCHEMA_641,PSYCHIC_EMANATOR_RADIUS_641,PSYCHIC_EMANATOR_MOOD_641,CHEMREACTOR_SPAWN_641,newChemreactorCountdown641} from './special-buildings-data-641.ts';
export * from './special-buildings-data-641.ts';

/* Schema 641: the special buildings of Core 1.6 (Buildings_Special.xml),
 * acquired as quest rewards (thingSetMakerTags RewardStandardCore) and
 * bought by exotic traders (tradeTags ExoticBuilding), never built: none has
 * a designation category or a research prerequisite. Facts read in the defs
 * and in ThoughtWorker_PsychicEmanatorSoothe, CompPowerPlant, CompGlower and
 * CompSpawner; the code is rewritten, never copied. */

/** ThoughtWorker_PsychicEmanatorSoothe: a spawned pawn within 15 cells
 * (IntVec3.InHorDistOf, through walls) of any emanator of its map whose power
 * is on; the mood is multiplied by PsychicSensitivity (effectMultiplyingStat). */
export function psychicEmanatorThought641(w:World,p:Pawn,worn?:readonly MaterialPile[]):MoodThought|undefined {
 if(Number(w.schemaVersion)<SPECIAL_BUILDINGS_SCHEMA_641||p.state==='dead'||!w.pawns.includes(p)||p.cryptosleepHeldAt271!==undefined||p.shipCryptosleepHeldAt277!==undefined)return;
 const list=structuresOfKind(w,'psychic-emanator');if(!list.length)return;
 const r2=PSYCHIC_EMANATOR_RADIUS_641*PSYCHIC_EMANATOR_RADIUS_641;
 if(!list.some(s=>isPowerActive(s)&&(p.x-s.x)**2+(p.z-s.z)**2<=r2))return;
 const sensitivity=psychicSensitivityWithFoil408(p,w.schemaVersion,worn??[]);
 return {id:'psychic-emanator-soothe',label:'Apaisé par l’émetteur psychique',offset:PSYCHIC_EMANATOR_MOOD_641*sensitivity,kind:'situation',
  description:'L’émetteur psychique tout proche donne une impression étrange, mais très reposante.'};
}

export const validChemreactorCountdown641=(value:unknown):boolean=>Number.isSafeInteger(value)&&(value as number)>=0&&(value as number)<=CHEMREACTOR_SPAWN_641.intervalCore;
/** Strict save check of the field: only an installed chemreactor holds it, from 641. */
export function validChemreactorField641(item:Record<string,unknown>,version:number,installed:boolean):boolean {
 const has=Object.hasOwn(item,'chemfuelSpawn641');
 if(item.kind==='infinite-chemreactor'&&installed&&version>=SPECIAL_BUILDINGS_SCHEMA_641)return has&&validChemreactorCountdown641(item.chemfuelSpawn641);
 return !has;
}

/** A private stream for GenAdj.CellsAdjacent8Way(...).InRandomOrder: a pure
 * hash of the building and the date, never a shared world stream. */
function shuffled641<T>(items:T[],seed:number):T[] {
 let h=(Math.imul(seed^0x641c0de,0x9e3779b1)>>>0)||1;
 const next=()=>{h^=h<<13;h^=h>>>17;h^=h<<5;h>>>=0;return h/4294967296;};
 for(let i=items.length-1;i>0;i--){const j=Math.floor(next()*(i+1));const t=items[i]!;items[i]=items[j]!;items[j]=t;}
 return items;
}
/** GenAdj.CellsAdjacent8Way of a footprint: the ring of cells around it. */
export function adjacentRing641(s:Structure):Cell[] {
 const cells=footprintCells(s),own=new Set(cells.map(c=>c.x+','+c.z)),ring=new Map<string,Cell>();
 for(const c of cells)for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const x=c.x+dx,z=c.z+dz,k=x+','+z;if(!own.has(k)&&!ring.has(k))ring.set(k,{x,z});}
 return [...ring.values()].sort((a,b)=>a.z-b.z||a.x-b.x);
}
/** CompSpawner.TryFindSpawnCell for chemfuel: a walkable adjacent cell with
 * no shelf (IHaulDestination) or door, whose items are only chemfuel stacks
 * that can still take the whole spawn. The chemreactor is impassable, so no
 * line of sight is tested (GenSight is skipped for Impassable parents). */
export function chemreactorSpawnCell641(w:World,s:Structure,blocked=blockedCells(w)):Cell|undefined {
 const limit=150-CHEMREACTOR_SPAWN_641.count;
 for(const c of shuffled641(adjacentRing641(s),s.id*31+w.tick)){
  if(c.x<0||c.z<0||c.x>=w.width||c.z>=w.height||blocked[c.z*w.width+c.x])continue;
  if(shelfAt(w,c)||w.structures.some(o=>(o.kind==='door'||o.kind==='autodoor'||o.kind==='ornate-door')&&footprintCells(o).some(f=>f.x===c.x&&f.z===c.z)))continue;
  if(w.packed.some(p=>p.owner.type==='ground'&&p.owner.x===c.x&&p.owner.z===c.z))continue;
  if(groundPilesAt(w,c).some(p=>p.item!==CHEMREACTOR_SPAWN_641.item||p.quantity>limit))continue;
  return c;
 }
}
/** CompSpawner.CompTick (requiresPower): the countdown runs while the reactor
 * is spawned and its power is on, ten Core ticks per Elsewhere tick; at zero it
 * is reset and 75 chemfuel are placed on an adjacent cell, if one is free. */
export function advanceChemreactors641(w:World):void {
 if(Number(w.schemaVersion)<SPECIAL_BUILDINGS_SCHEMA_641)return;
 const list=structuresOfKind(w,'infinite-chemreactor');if(!list.length)return;
 let blocked:Uint8Array|undefined;
 for(const s of list){
  if(s.chemfuelSpawn641===undefined||!isPowerActive(s))continue;
  s.chemfuelSpawn641=Math.max(0,s.chemfuelSpawn641-10);
  if(s.chemfuelSpawn641>0)continue;
  s.chemfuelSpawn641=newChemreactorCountdown641();
  const cell=chemreactorSpawnCell641(w,s,blocked??=blockedCells(w));
  if(!cell||w.piles.length>=32768||!Number.isSafeInteger(w.nextId+1))continue;
  addMaterial(w,'chemfuel',CHEMREACTOR_SPAWN_641.count,{type:'ground',...cell},'chemfuel');
  if(s.factionId===undefined||s.factionId===null){
   w.events.push({tick:w.tick,type:'job',message:`Nouvel objet produit : ${CHEMREACTOR_SPAWN_641.count} biocarburant.`});
   if(w.events.length>80)w.events.shift();
  }
 }
}
/** Inspection line of CompSpawner (writeTimeLeftToSpawn), shown only while powered. */
export function chemreactorInspection641(s:Structure):string|undefined {
 if(s.kind!=='infinite-chemreactor'||s.chemfuelSpawn641===undefined||!isPowerActive(s))return;
 const days=s.chemfuelSpawn641/60000;
 return `Prochain objet (${CHEMREACTOR_SPAWN_641.count} biocarburant) dans ${days>=1?days.toFixed(1).replace('.',',')+' jours':Math.ceil(s.chemfuelSpawn641/2500)+' heures'}`;
}
/** The inspection line of a special building: its state, power and effect. */
export function specialBuildingInspection641(s:Structure):string {
 const state=s.breakdown?'En panne':s.power?.switchOn===false?'Arrêt manuel':isPowerActive(s)?'En marche':'Sans alimentation';
 if(s.kind==='vanometric-power-cell')return 'Production électrique : 1 000 W, sans combustible ni entretien · lumière douce sur 3 cases';
 if(s.kind==='psychic-emanator')return `${state} · 200 W · humeur +${PSYCHIC_EMANATOR_MOOD_641} (× sensibilité psychique) dans un rayon de ${PSYCHIC_EMANATOR_RADIUS_641} cases`;
 if(s.kind==='infinite-chemreactor')return `${state} · 300 W${chemreactorInspection641(s)?` · ${chemreactorInspection641(s)}`:''}`;
 return '';
}
