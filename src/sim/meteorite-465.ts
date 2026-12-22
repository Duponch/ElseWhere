import {throwShrapnel659} from './skyfaller-shrapnel-659.ts';
import type {World} from './types.ts';
import {recordIncidentTale659} from './tales-659.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {healthRandom} from './health.ts';
import {captureMeteoriteCells465,findMeteoriteCell465} from './meteorite-cells-465.ts';
import {METEORITE_POOLS_465,meteoriteFootprint465,type MeteoriteIncoming465,type MeteoriteWorld465} from './meteorite-state-465.ts';
import {meteoritePlaceCell465,placeMeteoriteRock465} from './meteorite-placement-465.ts';
import {captureBombCells} from './bomb-cells.ts';
import {hitSkyfallerRoof256} from './roofing.ts';
import {sendLetter352} from './letters-352.ts';
import type {MiniTurretBombWave} from './bomb-state.ts';
import type {MineableDef256} from './local-mineable-owner-256.ts';

/** Count is drawn BEFORE category and uniform Def selection. Geological
 * commonality/ore-scattering weights do not participate in this maker. */
export function drawMeteoriteContents465(draw:()=>number):{count:number;def:MineableDef256}{
 const count=8+Math.floor(draw()*13),category=draw(),pool=METEORITE_POOLS_465[category<.4?0:category<.75?1:2]!;
 return {count,def:pool[Math.floor(draw()*pool.length)]!};
}
/** Called for the selected Misc opportunity only. Core CanFireNow and
 * TryExecute each perform their independent landing search. */
export function captureMeteorite465(w:MeteoriteWorld465,draw:()=>number):{fire():boolean}|undefined {
 if(w.schemaVersion<465||w.site?.revision!==3||w.planet?.revision!==3||!findMeteoriteCell465(w,draw))return;
 return {fire(){
  const cell=findMeteoriteCell465(w,draw,captureMeteoriteCells465(w));if(!cell)return false;
  const contents=drawMeteoriteContents465(draw),bornAtCore=effectiveCore297(w);
  if(!Number.isSafeInteger(w.nextId+contents.count+2)||!Number.isSafeInteger(bornAtCore+200))return false;
  const rocks=Array.from({length:contents.count},(_,i)=>({id:w.nextId+i,def:contents.def})),id=w.nextId+contents.count;
  const incoming:MeteoriteIncoming465={id,bornAtCore,impactCore:bornAtCore+120+Math.floor(draw()*81),roofHit:false,cell,rocks,impactLetter:true};
  w.nextId=id+1;(w.meteorites465??={revision:1,incoming:[]}).incoming.push(incoming);recordIncidentTale659(w as World,'MeteoriteImpact');return true;
 }};
}
const LABELS:Readonly<Record<MineableDef256,string>>={Sandstone:'grès',Granite:'granite',Limestone:'calcaire',Slate:'ardoise',Marble:'marbre',MineableSteel:'acier compacté',MineableSilver:'argent',MineableGold:'or',MineableUranium:'uranium',MineablePlasteel:'plastacier compacté',MineableJade:'jade',MineableComponentsIndustrial:'machines compactées'};
/** No per-tick map, material, actor or health scan when no skyfaller exists.
 * A deadline owns roof and impact work; implicit flight time is never copied. */
export function advanceMeteorites465(w:MeteoriteWorld465,core=effectiveCore297(w)):{incomingChanged:boolean;terrainChanged:boolean;unrepresented:number}{
 const result={incomingChanged:false,terrainChanged:false,unrepresented:0},state=w.meteorites465;if(!state?.incoming.length)return result;
 if(core!==effectiveCore297(w))throw Error('Meteorite outside its actual Core frontier');
 for(const p of [...state.incoming]){
  if(!p.roofHit&&core>=p.impactCore-15){if(!hitSkyfallerRoof256(w,p.cell,core,meteoriteFootprint465(p.cell,p.reflected)))continue;p.roofHit=true;result.incomingChanged=true;result.terrainChanged=true;}
  if(!p.roofHit||core<p.impactCore)continue;
  if(!Number.isSafeInteger(w.nextId+1))throw Error('Meteorite impact exhausted its real identity space');
  // GenMath.RoundRandom consumes a Value even for the integer damage 50.
  healthRandom(w);
  const wave:MiniTurretBombWave&{meteorite465:true}={id:w.nextId++,sourceId:p.id,center:{...p.cell},startedAtCore:core,advancedAtCore:core,cells:captureBombCells(w,p.cell,4,true),nextCell:0,damagedThingKeys:[],meteorite465:true};
  (w.bombWaves??=[]).push(wave);w.bombWaves.sort((a,b)=>a.id-b.id);
  for(let i=p.rocks.length-1;i>=0;i--){const rock=p.rocks[i]!,cell=meteoritePlaceCell465(w,p.cell);if(!cell||!placeMeteoriteRock465(w,rock,cell,p.cell)){result.unrepresented++;continue;}result.terrainChanged=true;}
  throwShrapnel659(w,p.cell,'meteorite',p.id);
  if(p.impactLetter){const def=p.rocks[0]!.def;sendLetter352(w,{cls:def.startsWith('Mineable')?'positive':'neutral',title:'Météorite',text:`Une météorite s’est écrasée et a laissé un gisement de ${LABELS[def]}.`,targets:[{kind:'cell',...p.cell}]});}
  state.incoming=state.incoming.filter(candidate=>candidate!==p);result.incomingChanged=true;
 }
 if(!state.incoming.length)delete w.meteorites465;
 return result;
}
