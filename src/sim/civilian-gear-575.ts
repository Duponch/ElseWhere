/** Schema 575: Core Peaceful pawn groups and the gear of the people born
 * outside a combat group (visitors, travelers, trader caravans). */
import {RAID_KINDS_331} from './raid-factions-331.ts';
import {caravanMaxGuardCost332,type CaravanFamily332} from './trader-caravans-332.ts';
import {costFractionWeight} from './pirate-raids-571.ts';
import {visitorRandom} from './visitor-state.ts';
import {combatGearPlan490,combatKindCore574,equipCombatPawn490} from './combat-gear-570.ts';
import type {VillagerApparelEnvironment53} from './assist-villager-apparel-53.ts';
import type {GearKind575} from './trader-kinds-575.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

export type PeacefulKind575='villager'|'town-guard'|'town-councilman'|'tribal-warrior'|'tribal-archer'|'tribal-hunter'
  |'tribal-heavy-archer'|'tribal-berserker'|'tribal-chief-ranged'|'tribal-chief-melee';
/** Core Peaceful PawnGroupMakers (Factions_Misc.xml), adult options with
 * their selection weights; costs and faction leaders (Town_Councilman and
 * the two tribal chiefs) are the PawnKinds' combatPower and factionLeader. */
const PEACEFUL_575:Readonly<Record<CaravanFamily332,readonly (readonly [PeacefulKind575,number])[]>>=Object.freeze({
  outlander:[['villager',20],['town-guard',10],['town-councilman',10]],
  tribe:[['tribal-warrior',20],['tribal-archer',10],['tribal-hunter',10],['tribal-heavy-archer',10],['tribal-berserker',5],['tribal-chief-ranged',3],['tribal-chief-melee',1.5]],
});
/** MinPointsToGeneratePawnGroup(Peaceful): the cheapest fighter of the
 * options (Villager and Town_Councilman are not fighters). */
const MIN_FIGHTER_575:Readonly<Record<CaravanFamily332,number>>=Object.freeze({outlander:60,tribe:45});
const LABEL_575:Readonly<Record<PeacefulKind575,string>>=Object.freeze({
  villager:'Villageois','town-guard':'Garde','town-councilman':'Conseiller','tribal-warrior':'Guerrier','tribal-archer':'Archer',
  'tribal-hunter':'Chasseur','tribal-heavy-archer':'Archer lourd','tribal-berserker':'Berserker','tribal-chief-ranged':'Chef','tribal-chief-melee':'Chef',
});
export const peacefulLabel575=(kind:PeacefulKind575):string=>LABEL_575[kind];
/** PawnKindDef.isFighter: false only for Villager and Town_Councilman. */
export const peacefulFighter575=(kind:PeacefulKind575):boolean=>kind!=='villager'&&kind!=='town-councilman';
/** The minimum points a Peaceful group of the family needs. */
export const peacefulMinimum575=(family:CaravanFamily332):number=>MIN_FIGHTER_575[family];

/** ChoosePawnGenOptionsByPoints over a Peaceful maker: options within the
 * points left and MaxPawnCost (the faction curve, floored by 1.2 times the
 * minimum points), weighted by their cost fraction of the most expensive
 * option seen; one faction leader at most. */
export function peacefulRoster575(family:CaravanFamily332,random:{rng:number},points:number):PeacefulKind575[] {
  if(!Number.isFinite(points))return [];
  const options=PEACEFUL_575[family],cost=(kind:PeacefulKind575)=>RAID_KINDS_331[kind].cost,leader=(kind:PeacefulKind575)=>RAID_KINDS_331[kind].leader;
  const maximum=Math.max(caravanMaxGuardCost332(family,points),Math.fround(MIN_FIGHTER_575[family]*1.2));
  const out:PeacefulKind575[]=[];let remaining=points,leaderChosen=false,highest=-1;
  while(out.length<12){
    const eligible=options.filter(([kind])=>cost(kind)<=remaining&&cost(kind)<=maximum&&!(leaderChosen&&leader(kind)));
    for(const [kind] of eligible)highest=Math.max(highest,cost(kind));
    if(!eligible.length)break;
    const weight=([kind,selection]:readonly [PeacefulKind575,number])=>selection*costFractionWeight(cost(kind)/highest);
    let ticket=visitorRandom(random)*eligible.reduce((sum,option)=>sum+weight(option),0),chosen=eligible.at(-1)!;
    for(const option of eligible){ticket-=weight(option);if(ticket<0){chosen=option;break;}}
    out.push(chosen[0]);remaining-=cost(chosen[0]);if(leader(chosen[0]))leaderChosen=true;
  }
  return out;
}

/** GenerateGearFor of a person born outside a combat group, with the same
 * producer as the allied and hostile bodies of that kind: tech hediffs,
 * apparel, inventory food (the personal provisions), weapon. */
export function equipCivilian575(w:World,pawn:Pawn,kind:GearKind575,nextId:number,draw:()=>number,environment:VillagerApparelEnvironment53):{piles:MaterialPile[];nextId:number;foodIds:number[]} {
  const made={pawn,piles:[] as MaterialPile[],nextId};
  equipCombatPawn490(w,made,kind,combatGearPlan490(w,kind,true,environment),undefined,draw,environment);
  return {piles:made.piles,nextId:made.nextId,foodIds:made.piles.filter(pile=>pile.kind==='food'&&pile.owner.type==='inventory').map(pile=>pile.id)};
}
/** The Core PawnKindDef of a peaceful, trader or combat kind. */
export const civilianCore575=(kind:GearKind575):string=>combatKindCore574(kind);
