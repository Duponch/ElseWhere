/** Original suggestions for the naming window (Core draws from the player
 * faction's factionNameMaker and settlementNameMaker: one lexicon for a
 * colony, another for a tribe). Presentation only: nothing here touches the
 * simulation's generators, and the player may write anything else. */
const COLONY_KINDS=['Compagnie','Commune','Société','Fédération','Mission','Coopérative','Ligue','Concession'] as const;
const COLONY_OF=['de l’Étoile basse','du Second Départ','des Trois Lunes','du Grand Large','des Hautes Terres','de la Balise','du Dernier Convoi','de l’Horizon clair','des Mains libres','du Point fixe','de l’Aube lente','des Naufragés'] as const;
const PLACE_FIRST=['Val','Mont','Roche','Clair','Haut','Belle','Fon','Pierre','Brise','Gris','Vert','Long'] as const;
const PLACE_LAST=['lande','brume','rive','champ','fort','source','combe','plaine','font','mare','crête','bois'] as const;
const TRIBE_KINDS=['Clan','Peuple','Tribu','Cercle','Foyer','Marche'] as const;
const TRIBE_OF=['du Cerf blanc','de la Rivière haute','des Pierres dressées','du Vent d’est','de l’Ours dormant','des Braises','de la Longue Marche','du Pin fendu','des Deux Corbeaux','de l’Herbe rouge','du Premier Feu','de la Lune basse'] as const;
const CAMP_FIRST=['Trois','Deux','Quatre','Sept'] as const;
const CAMP_THING=['Feux','Pierres','Sources','Corbeaux','Pins','Gués','Collines','Racines'] as const;

export type NameRandom657=()=>number;
const pick=<T>(list:readonly T[],random:NameRandom657):T=>list[Math.min(list.length-1,Math.floor(random()*list.length))]!;
export function suggestFactionName657(tribe:boolean,random:NameRandom657=Math.random):string {
  return tribe?`${pick(TRIBE_KINDS,random)} ${pick(TRIBE_OF,random)}`:`${pick(COLONY_KINDS,random)} ${pick(COLONY_OF,random)}`;
}
export function suggestSettlementName657(tribe:boolean,random:NameRandom657=Math.random):string {
  return tribe?`${pick(CAMP_FIRST,random)}-${pick(CAMP_THING,random)}`:pick(PLACE_FIRST,random)+pick(PLACE_LAST,random);
}
