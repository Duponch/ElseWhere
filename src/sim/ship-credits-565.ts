import {ANIMAL_SPECIES} from './animal-species.ts';
import {isColonist} from './affiliation.ts';
import {registeredMap} from './world-map-context.ts';
import {isShipCasket277} from './ship-casket-state-277.ts';
import type {EscapeCampaign298} from './ship-escape-state-298.ts';
import type {Pawn,World} from './types.ts';

/** Schema 565: the rest of GameVictoryUtility.MakeEndCredits. Besides the
 * people who left, Core names the other casket occupants, the colonists left
 * behind (free colonists on every map and in player caravans,
 * PawnsLeftBehind) and, "in memory of", every dead colonist. Animals have no
 * name here, so they are listed by species, as Core labels an unnamed one. */
export const SHIP_CREDITS_SCHEMA_565=565;
export interface ShipCreditsStory565 {others:string[];leftBehind:string[];remembered:string[]}
const capital=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1);
function campaignMaps(root:EscapeCampaign298):World[] {
 const maps=(root as {worldMaps?:{sites:{id:number}[]}}).worldMaps;
 if(!maps)return 'pawns'in root?[root as unknown as World]:[];
 return maps.sites.map(s=>registeredMap(root as never,s.id)).filter((w):w is World=>!!w);
}
export function shipCreditsStory565(root:EscapeCampaign298,parts:readonly {kind:string}[]):ShipCreditsStory565 {
 const others:string[]=[];
 for(const part of parts)if(isShipCasket277(part as never)){
  const o=(part as never as {shipCryptosleep277:{occupant:{kind:string;animal?:{species:keyof typeof ANIMAL_SPECIES}}|null}}).shipCryptosleep277.occupant;
  if(o?.kind==='animal'&&o.animal)others.push(capital(ANIMAL_SPECIES[o.animal.species]?.label??'animal'));
  else if(o?.kind==='mechanical')others.push('Mécanoïde');
 }
 const left=new Map<number,string>(),dead=new Map<number,string>();
 const read=(p:Pawn)=>{if(!isColonist(p))return;if(p.state==='dead')dead.set(p.id,p.name);else if(!p.prisoner&&!p.visitor)left.set(p.id,p.name);};
 for(const map of campaignMaps(root))for(const p of map.pawns)read(p);
 const groups=(root as {worldGroups?:{groups:{state:object}[]}}).worldGroups?.groups??[];
 for(const g of groups){const members=(g.state as {members?:Pawn[]}).members;if(Array.isArray(members))for(const p of members)if(p.state!=='dead')read(p);}
 const archived=(root as {worldPawns?:{owners?:{actor:Pawn}[]}}).worldPawns?.owners??[];
 for(const row of archived)if(row.actor&&'name'in row.actor&&row.actor.state==='dead'&&isColonist(row.actor))dead.set(row.actor.id,row.actor.name);
 const sorted=(m:Map<number,string>)=>[...m].sort((a,b)=>a[0]-b[0]).map(([,n])=>n);
 return {others,leftBehind:sorted(left),remembered:sorted(dead)};
}
