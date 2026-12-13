import {arrivalEntry} from './arrival-entry.ts';
import {startingPawn} from './starting-pawns.ts';
import {createPawnAppearance} from './pawn-appearance.ts';
import {assignOfferedBackground,offeredBornBackground} from './background-generation.ts';
import {giveBornTraits361} from './trait-generation-361.ts';
import {enableAndInitializeWork} from './work-initialization.ts';
import {bindBornHumanFaction259} from './world-affiliation-259.ts';
import {registeredCampaign} from './world-map-context.ts';
import {WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import {sendLetter352} from './letters-352.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {notePopulationGain320} from './population-intent-320.ts';
import {isColonist} from './affiliation.ts';
import {chooseOfferedRelationship,prepareRelationshipAdmission,relationshipOfferCandidates} from './relationship-generation.ts';
import {campaignLivingObservers} from './campaign-people.ts';
import {combatApparelEnvironment490} from './combat-gear-570.ts';
import {drawStrangerInBlackApparel598} from './assist-villager-apparel-53.ts';
import {generateStartingAddictions447,type StartingChemical447} from './starting-addictions-447.ts';
import {captiveAddictionDoses588,captiveBirthRandom588} from './captive-addictions-588.ts';
import {newWeaponState} from './equipment-rules.ts';
import {outsiderArtInscription570,weaponBecomesArt561} from './weapon-art-kind-561.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {freshRot} from './food-preservation.ts';
import {homeIncidentsBlocked261,tempMapModern261} from './temp-map-incidents-261.ts';
import {isSecondaryContext} from './secondary-site-context.ts';
import {storytellerIncidents347} from './game-profile.ts';
import {
  STRANGER_DELAY_TICKS,STRANGER_MIN_GREATEST_POPULATION,STRANGER_POPULATION_LIMIT,STRANGER_REFIRE_TICKS,
  isStrangerInBlackSchema,type StrangerInBlackState,
} from './stranger-in-black-state.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

export * from './stranger-in-black-state.ts';

/* Core 1.6.4871: StorytellerComp_Triggered (Cassandra, Phoebe and Randy:
 * StrangerInBlackJoin, delayTicks 180), IncidentQueue, Storyteller.TryFire,
 * IncidentWorker.CanFireNow (minRefireDays 60, minGreatestPopulation 3),
 * IncidentWorker_WandererJoin and PawnKindDef StrangerInBlack.
 * - When a player humanlike colonist is downed, dies or is kidnapped and no
 *   other non-prisoner humanlike of the player faction (every map, caravan
 *   and transporter) stands, the incident is queued 180 ticks later, if it
 *   could fire now. It tries once at that tick.
 * - It fires on a player home map only: not within 60 days of the last one,
 *   not before the colony ever had three colonists, and only with an entry
 *   cell (TryFindRandomEdgeCellWith: reachable colony, not fogged).
 * - The man in black is born into the player faction (male, 20 to 55, able
 *   to fight, Violent and Caring work, Offworld/Outlander/Outsider
 *   backstories, shooting 8 to 16), wears his five dark garments, carries five
 *   industrial medicines and about ten nutrition of meals, and holds a good
 *   revolver. He walks in at the edge and a positive letter announces him.
 *
 * Elsewhere notices the event at the end of a step as the transition from
 * "someone stands" (saved) to "nobody stands" instead of a per-pawn
 * notification: the same moment for the last standing colonist, without a
 * second chance on a later event of an already fallen colony. */
const NAMES=['Émile','Jules','Basile','Yanis','Maël','Abel','Gaspard','Octave'] as const;
const f=Math.fround;
const event=(w:World,message:string)=>{w.events.push({tick:w.tick,type:'command',message});if(w.events.length>80)w.events.splice(0,w.events.length-80);};
function random(state:{rng:number}):number {
  let v=state.rng>>>0||1;v^=v<<13;v^=v>>>17;v^=v<<5;state.rng=v>>>0||1;return state.rng/0x100000000;
}
const homeTarget=(w:World)=>!tempMapModern261(w)&&!isSecondaryContext(w);

const counted=(p:Pawn)=>isColonist(p)&&p.state!=='dead'&&!p.health?.death&&!p.prisoner;
/** The player's living humanlikes outside prison, on every map and away. */
export function strangerInBlackWatch(world:World):{colonists:number;standing:boolean} {
  let colonists=0,standing=false;
  for(const {pawn:p} of campaignLivingObservers(world)){if(!counted(p))continue;colonists++;if(p.state!=='downed')standing=true;}
  return {colonists,standing};
}
/** The per-step reading: this map first; the whole campaign (every map,
 * caravan and transporter) only when nobody stands here, and every 100
 * ticks for the greatest population. */
function watch(world:World):{colonists:number;standing:boolean} {
  let colonists=0,standing=false;
  for(const p of world.pawns){if(!counted(p))continue;colonists++;if(p.state!=='downed')standing=true;}
  return standing&&world.tick%100!==0?{colonists,standing}:strangerInBlackWatch(world);
}

export function adoptStrangerInBlack(world:World):void {
  if(!isStrangerInBlackSchema(world.schemaVersion)||world.strangerInBlack||!world.gameProfile||!homeTarget(world))return;
  const {colonists,standing}=strangerInBlackWatch(world);
  // A new game counts its arrivals; an older game has no record, which Core
  // reads as StatsRecord's default greatest population of three.
  world.strangerInBlack={revision:1,rng:((world.seed^0x6b1ac4e0)>>>0)||1,greatestPopulation:Math.min(STRANGER_POPULATION_LIMIT,world.tick===0?colonists:Math.max(colonists,STRANGER_MIN_GREATEST_POPULATION)),standing};
}

/** IncidentWorker.CanFireNow for StrangerInBlackJoin on this home map. */
export function strangerInBlackCanFire(world:World,state:StrangerInBlackState):boolean {
  if(!homeTarget(world)||!storytellerIncidents347(world)||homeIncidentsBlocked261(world))return false;
  if(state.lastFiredTick!==undefined&&world.tick-state.lastFiredTick<STRANGER_REFIRE_TICKS)return false;
  if(state.greatestPopulation<STRANGER_MIN_GREATEST_POPULATION)return false;
  return !!world.gameProfile&&arrivalEntry(world,world.nextId)!==null;
}

/** At the end of each step: the greatest population, then the fall of the
 * last one standing (whatever made it, a step or a command before it). */
export function noticeStrangerInBlack(world:World):void {
  const state=world.strangerInBlack;if(!state)return;
  const now=watch(world);
  if(now.colonists>state.greatestPopulation)state.greatestPopulation=Math.min(STRANGER_POPULATION_LIMIT,now.colonists);
  if(state.standing&&!now.standing&&state.queuedFireTick===undefined&&strangerInBlackCanFire(world,state))
    state.queuedFireTick=world.tick+STRANGER_DELAY_TICKS;
  if(state.standing!==now.standing)state.standing=now.standing;
}

/** IncidentQueueTick: the single queued try at its tick. */
export function advanceStrangerInBlack(world:World):void {
  const state=world.strangerInBlack;if(!state||state.queuedFireTick===undefined||world.tick<state.queuedFireTick)return;
  delete state.queuedFireTick;
  if(strangerInBlackCanFire(world,state))fireStrangerInBlack(world,state);
}

/** TryExecuteWorker: the man in black walks in and joins at once. */
export function fireStrangerInBlack(world:World,state:StrangerInBlackState):boolean {
  const root=registeredCampaign(world),factions=root.worldFactions??world.worldFactions;
  const entry=arrivalEntry(world,world.nextId);if(!entry||!world.foodPolicies[0])return false;
  const draw=()=>random(state),seed=Math.floor(draw()*0x100000000)>>>0,id=world.nextId;
  const name=NAMES[Math.floor(draw()*NAMES.length)]!,profile=Math.floor(draw()*3);
  const pawn=startingPawn(id,name,entry.x,entry.z,profile,55,seed,world.tick,world.schemaVersion);
  pawn.appearance=createPawnAppearance(seed,id,name,'male');
  const background=offeredBornBackground(world,seed,id,{kind:'StrangerInBlack',faction:'random',violent:true});
  assignOfferedBackground(pawn,background,seed,world.tick,world.schemaVersion);
  giveBornTraits361(world,pawn,false,world.seed,'StrangerInBlack');
  if(factions&&!bindBornHumanFaction259({schemaVersion:world.schemaVersion,worldFactions:factions},pawn,factions.playerFactionId))return false;
  const playerDef=factions?.factions.find(row=>row.id===factions.playerFactionId)?.def;
  const techLevel=playerDef!==undefined&&Object.hasOwn(WORLD_FACTION_TECH_LEVEL_259,playerDef)?WORLD_FACTION_TECH_LEVEL_259[playerDef as keyof typeof WORLD_FACTION_TECH_LEVEL_259]:4;
  const gearRandom={rng:Math.floor(draw()*0x100000000)>>>0||1},gearDraw=()=>random(gearRandom),birth=captiveBirthRandom588(gearDraw);
  // GenerateInitialHediffs: addictions (chemicalAddictionChance 0.05).
  const addictions:StartingChemical447[]=[];
  generateStartingAddictions447(pawn,'crashlanded',birth,techLevel,chemical=>addictions.push(chemical),'StrangerInBlack',world.tick);
  const piles=strangerInBlackGear(world,pawn,gearDraw,addictions,techLevel);
  const relationship=chooseOfferedRelationship(relationshipOfferCandidates(world,pawn.age!),{rng:Math.floor(draw()*0x100000000)>>>0||1});
  const relationships=prepareRelationshipAdmission(world,pawn,relationship);if(relationships===null)return false;
  pawn.faction='colony';pawn.state='idle';pawn.path=[];pawn.hunger=75;pawn.rest=80;pawn.foodPolicyId=world.foodPolicies[0].id;
  enableAndInitializeWork(pawn);
  world.nextId=piles.nextId;if(relationships!==undefined)world.relationships=relationships;
  world.pawns.push(pawn);appendPileEntries(world.piles,...piles.piles);
  state.lastFiredTick=world.tick;notePopulationGain320(world);
  const after=strangerInBlackWatch(world);
  state.greatestPopulation=Math.min(STRANGER_POPULATION_LIMIT,Math.max(state.greatestPopulation,after.colonists));state.standing=after.standing;
  event(world,`Un homme en noir, ${name}, arrive et se joint à la colonie.`);
  sendLetter352(world,{cls:'positive',title:`Homme en noir : ${name}`,text:`Un inconnu vêtu de noir, ${name}, a senti que la colonie était en mauvaise posture et vient la tirer d’affaire. Il se joint à vous avec un revolver et des médicaments.${relationship?` Un lien familial existe avec ${world.pawns.find(p=>p.id===relationship.otherId)?.name??'une personne de la colonie'}.`:''}`,targets:[{kind:'actor',id:pawn.id}]});
  return true;
}

/** GenerateGearFor of the StrangerInBlack kind on its private stream:
 * apparel, inventory (options, food, doses, combat drugs), then weapon. */
export function strangerInBlackGear(world:World,pawn:Pawn,draw:()=>number,addictions:readonly StartingChemical447[],techLevel:number):{piles:MaterialPile[];nextId:number} {
  const value=()=>f(draw()),piles:MaterialPile[]=[];let nextId=pawn.id+1;
  const apparelRandom={value,float:(min:number,max:number)=>min===max?min:f(f(value()*f(max-min))+min),integerValue:()=>Math.trunc(draw()*0x100000000)|0};
  for(const {item,apparel,wearable} of drawStrangerInBlackApparel598(pawn,combatApparelEnvironment490(world),apparelRandom,world.schemaVersion)){
    const apparelId=nextId++;
    if(wearable)piles.push({id:apparelId,kind:'apparel',item,quantity:1,owner:{type:'apparel',pawnId:pawn.id},apparel});
  }
  // inventoryOptions: the option's zero skip chance, then its single
  // sub-option's own (RandomElementByWeight of one entry draws nothing);
  // MedicineIndustrial 5 (RangeInclusive(5, 5) draws nothing).
  value();value();
  piles.push({id:nextId++,kind:ITEM_DEFINITIONS.medicine.kind,item:'medicine',quantity:5,owner:{type:'inventory',pawnId:pawn.id},...freshRot('medicine',world.tick)});
  // GiveRandomFood: invNutrition 10, a meal of 0.9 nutrition, RoundRandom.
  const v=value(),meal=v<.5?'simple-meal':v<.75?'fine-meal':'survival-meal';
  const amount=f(f(10)/f(ITEM_DEFINITIONS[meal].nutrition/100)),quantity=Math.trunc(amount)+(value()<amount%1?1:0);
  // Adaptation: Core holds one Thing past the stack limit; Elsewhere splits it.
  for(let left=quantity;left>0;){const n=Math.min(left,ITEM_DEFINITIONS[meal].stackLimit);left-=n;
    piles.push({id:nextId++,kind:'food',item:meal,quantity:n,owner:{type:'inventory',pawnId:pawn.id},...freshRot(meal,world.tick)});}
  // GiveDrugsIfAddicted, whose helper ends with GiveCombatEnhancingDrugs'
  // Value; without addiction that Value (chance 0) is read here.
  const doses=captiveAddictionDoses588(pawn,captiveBirthRandom588(draw),addictions,techLevel,world.tick,()=>nextId++);
  if(doses.length)piles.push(...doses);else value();
  // TryGenerateWeaponFor: weaponMoney 500~500 (no draw), Revolver the only
  // candidate (no draw), quality Good within Awful..Excellent, gear health
  // 1~1 (no draw), then the biocode Value at chance zero.
  const weaponId=nextId++,weapon=newWeaponState('revolver'),q=value();
  weapon.quality=q<f(.1)?'normal':q<f(.2)?'excellent':'good';
  value();
  if(weaponBecomesArt561(world.schemaVersion,'revolver',weapon.quality))weapon.art561={inscription391:outsiderArtInscription570(world.seed,weaponId)};
  piles.push({id:weaponId,kind:'weapon',item:'revolver',quantity:1,owner:{type:'equipment',pawnId:pawn.id},weapon});
  return {piles,nextId};
}

export function validStrangerInBlack(input:unknown,version:number,w:Pick<World,'tick'>):boolean {
  if(!input||typeof input!=='object'||!Object.hasOwn(input,'strangerInBlack'))return true;
  const s=(input as {strangerInBlack?:unknown}).strangerInBlack;
  if(!isStrangerInBlackSchema(version)||!s||typeof s!=='object'||Array.isArray(s)||Object.getPrototypeOf(s)!==Object.prototype)return false;
  const o=s as Record<string,unknown>,keys=Object.keys(o);
  if(keys.some(k=>!['revision','rng','greatestPopulation','standing','lastFiredTick','queuedFireTick'].includes(k)))return false;
  const int=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
  if(o.revision!==1||!int(o.rng,1,0xffffffff)||!int(o.greatestPopulation,0,STRANGER_POPULATION_LIMIT)||typeof o.standing!=='boolean')return false;
  if(Object.hasOwn(o,'lastFiredTick')&&!int(o.lastFiredTick,0,w.tick))return false;
  if(Object.hasOwn(o,'queuedFireTick')&&!int(o.queuedFireTick,w.tick,w.tick+STRANGER_DELAY_TICKS))return false;
  return true;
}
