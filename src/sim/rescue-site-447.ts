import type {MaterialPile,Pawn,World} from './types.ts';
import {equipCivilian575} from './civilian-gear-575.ts';
import {withSpaceRefugeeChemicals621} from './space-refugee-addictions-621.ts';
import {combatApparelEnvironment490} from './combat-gear-570.ts';
import {SOLO_BIRTH_GEAR_SCHEMA_576} from './trader-kinds-575.ts';
import {equipPrisonerJoiner580} from './prisoner-joiner-gear-580.ts';
import {prisonerJoinerGear580} from './prisoner-joiner-held-580.ts';
import {visitorRandom} from './visitor-state.ts';
import type {CampaignState} from './world-map-state.ts';
import type {ItemStash263,ItemStashThreat263} from './world-sites-state-263.ts';
import {VerseRand,roundToInt} from './verse-rand.ts';
import {distantFightPoints} from './quest-site-parts.ts';
import {chooseItemStashAsker,itemStashAskerRecord621} from './item-stash-quest.ts';
import {questGenerationRandom447} from './quest-generation-random-447.ts';
import {registeredMap} from './world-map-context.ts';
import {isColonist} from './affiliation.ts';
import {siteTile263} from './world-site-producer-263.ts';
import {WORLD_FACTION_DEFINITIONS_256,WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import {startingPawn} from './starting-pawns.ts';
import {ARRIVAL_NAMES} from './arrival-state.ts';
import {drawStartingHumanAge446} from './starting-candidate-age-446.ts';
import {birthFactionDef370,backstoryFiltersFor370,drawAdmittedCoreBackground370} from './core-backstory-draw-370.ts';
import {assignOfferedBackground} from './background-generation.ts';
import {giveBornTraits361} from './trait-generation-361.ts';
import {createPawnAppearance} from './pawn-appearance.ts';
import {bindBornHumanFaction259} from './world-affiliation-259.ts';
import {createPrisonerState} from './prisoner-state.ts';
import {newApparelState} from './apparel-rules.ts';
import {cryptosleepDamageUntilDowned271} from './cryptosleep-removal-271.ts';
import {addResolvedInjury,assessMedical,createMedicalRecord,medicalBleed,medicalStatus,remainingPartHealth,partMissing} from './injury-state.ts';
import {medicalModel} from './body-model.ts';
import {HP_UNIT} from './injury-rules.ts';
import {generateRescueRelative625} from './rescue-relatives-625.ts';

export type RescueRoot447='downed-refugee'|'prisoner-joiner';
/** SitePart.things owns this original until actual map admission. pawnId is
 * only a reference after transfer, including when its old Site is retired. */
export interface RescueSite447 {
 kind:RescueRoot447;pawnId:number;name:string;
 held?:{pawn:Pawn;items:MaterialPile[];context:import('./world-map-state.ts').WorldGroupRecord['context']};
 spawnedAtCore?:number;
 helpedAtCore?:number;
 helperId?:number;
 passedAtCore?:number;
 /** Schema 625: the colonist or prisoner related to the downed refugee (Core relativeInvolvedInRescueQuest), until the rescue or its failure. */
 relative625?:number;
}
const no=(reason:string)=>({ok:false as const,reason});
function rescueSiteInputs447(root:CampaignState){
 const registry=root.worldSites263,maps=root.worldMaps,factions=root.worldFactions;
 if(root.schemaVersion<447||!registry||registry.entries.length>=4096||!Number.isSafeInteger(registry.nextId+1)||!Number.isSafeInteger(root.nextId+2)||!factions||!maps||!root.worldPawns)return;
 const homes=maps.sites.flatMap(site=>{
  if(site.kind!=='settlement'||site.tile===null)return [];
  const map=registeredMap(root,site.id);
  if(!map?.foodPolicies.length||!map.pawns.some(p=>isColonist(p)&&!p.prisoner&&!p.visitor&&p.state!=='dead'&&!p.health?.death))return [];
  return [{id:site.id,tile:site.tile,map}];
 });
 return {registry,maps,factions,homes};
}
function rescueEnemies447(factions:NonNullable<CampaignState['worldFactions']>){
 const player=factions.playerFactionId;
 return factions.factions.filter(f=>f.id!==player&&!f.hidden&&!f.lifecycle259?.defeated&&WORLD_FACTION_DEFINITIONS_256[f.def].humanlike&&factions.relations.some(r=>r.aId===Math.min(f.id,player)&&r.bId===Math.max(f.id,player)&&r.kind==='hostile'));
}
/** TestRun's challenge and optional asker pick their first admitted node.
 * GetMap and GetSiteTile then make their real integer choices on the caller's
 * stream. Site-part selection still uses the available local controllers. */
export function testRescueSite447(root:CampaignState,kind:RescueRoot447,random:VerseRand):boolean {
 const input=rescueSiteInputs447(root);
 if(!input)return false;
 const home=random.randomElement(input.homes);
 if(!home||siteTile263(root,home.tile,questGenerationRandom447(random))===undefined)return false;
 return kind==='downed-refugee'||rescueEnemies447(input.factions).length>0;
}
/** DamageUntilDowned(false), then damage the two moving-limb cores without
 * bleeding or destroyed legs. The existing integer clinical kernel and local
 * human construction remain explicit adaptations of full PawnGenerator. */
export function woundRescueRefugee447(pawn:Pawn,random:VerseRand,tick=0):boolean {
 pawn.health=cryptosleepDamageUntilDowned271(pawn.health??createMedicalRecord(tick),()=>random.value,false).record;
 const record=pawn.health;
 for(let attempt=0;attempt<300&&assessMedical(record).movingCapable;attempt++){
  const choices=(['left-leg','right-leg'] as const).filter(part=>!partMissing(record,part)&&remainingPartHealth(record,part)>=2*HP_UNIT);
  if(!choices.length)break;
  const part=random.randomElement(choices)!,maximum=medicalModel(record).byId[part].hp,remaining=Math.floor(remainingPartHealth(record,part)/HP_UNIT);
  const low=Math.max(1,Math.min(remaining-1,roundToInt(Math.fround(maximum*.12)))),high=Math.max(1,Math.min(remaining-1,roundToInt(Math.fround(maximum*.27))));
  const amount=random.rangeInclusive(low,high),prediction=structuredClone(record);
  addResolvedInjury(prediction,part,'bruise',amount*HP_UNIT,()=>.999999999);if(prediction.death)break;
  addResolvedInjury(record,part,'bruise',amount*HP_UNIT,()=>random.value);
 }
 pawn.state=medicalStatus(record)==='downed'?'downed':'idle';
 return pawn.state==='downed'&&!record.death&&medicalBleed(record)===0&&!assessMedical(record).movingCapable;
}
/** Root preparation has no source mutations. The caller owns a private Verse
 * draft and commits its frontier for every selected ticket, even on failure. */
export function prepareRescueSite447(root:CampaignState,kind:RescueRoot447,points:number,random:VerseRand):
 {ok:false;reason:string}|{ok:true;site:ItemStash263;current():boolean;commit():void} {
 const input=rescueSiteInputs447(root);
 if(!input||!Number.isFinite(points)||points<0||points>10000)return no('Actual rescue Site, home and human ownership registries required');
 const {registry,maps,factions,homes}=input;
 const tick=root.tick,nextId=root.nextId,nextSiteId=registry.nextId,entries=registry.entries,before=JSON.stringify([entries,factions,maps.sites.map(s=>[s.id,s.tile])]);
 let factor=1;if(random.rangeFloat(0,Math.fround(.85))>=Math.fround(.6))factor=1.5;if(random.rangeFloat(0,1)>=Math.fround(.85))factor=2;
 const threatPoints=Math.max(0,Math.min(10000,distantFightPoints(Math.fround(points*factor))));
 const origin=random.randomElement(homes);
 if(!origin)return no('No inhabited home for the rescue quest');
 const home=origin.map;
 // Schema 621: Script_DownedRefugee's asker node (nobody, or the leader of a
 // faction at peace). The prisoner's script has none: the prisoner asks.
 const asker=kind==='downed-refugee'&&root.schemaVersion>=621?chooseItemStashAsker(factions,{value:()=>random.value,range:(min,max)=>random.range(min,max),chance:c=>c<=0?false:c>=1?true:random.value<c}):null;
 const tile=siteTile263(root,origin.tile,questGenerationRandom447(random));if(tile===undefined)return no('No reachable rescue Site tile');
 const enemy=rescueEnemies447(factions);
 let threat:ItemStashThreat263={kind:'none'},factionId:number|null=null;
 // Existing Site threat controllers provide the executable Core-only parts.
 // Their finite roster/content and placement retain their documented adapters.
 if(kind==='prisoner-joiner'||random.chance(.7)){
  const kinds=kind==='prisoner-joiner'?['outpost','turrets'] as const:['ambush-edge','ambush-hidden','manhunters',...threatPoints>=300?['outpost' as const,'turrets' as const]:[],...threatPoints>=400?['sleeping-mechanoids' as const]:[]] as const;
  const selected=random.randomElement(kinds)!;
  if(selected==='outpost'||selected==='turrets'){
   const candidates=enemy.filter(f=>selected!=='turrets'||WORLD_FACTION_TECH_LEVEL_259[f.def]>=4),chosen=random.randomElement(candidates);if(!chosen)return no('Selected rescue Site controller lacks an actual faction');
   factionId=chosen.id;threat={kind:selected,factionId,points:threatPoints};
  }else threat={kind:selected,points:threatPoints};
 }
 // The Core DownedRefugee root leaves refugeeFactionChance unset.
 // Its SitePartWorker consequently requests zero chance of a faction, and
 // Rand.Chance(0) consumes no draw. The prisoner belongs to its captor.
 const personFaction=kind==='prisoner-joiner'?factionId:null;
 const name=random.randomElement(ARRIVAL_NAMES)!,profile=random.range(0,3) as 0|1|2;
 const pawn=startingPawn(nextId,name,0,0,profile,55,maps.campaignSeed,tick,root.schemaVersion);
 const sex=random.value<.5?'male':'female';
 const age=drawStartingHumanAge446({float:(a,b)=>random.rangeFloat(a,b),value:()=>random.value,integer:(a,b)=>random.range(a,b)},'crashlanded',5500+Math.floor(tick/360000),kind==='downed-refugee'?1:.1);
 const factionDef=personFaction===null?birthFactionDef370(home,()=>random.value,'random',undefined):factions.factions.find(f=>f.id===personFaction)!.def;
 const background=drawAdmittedCoreBackground370(()=>random.value,age.biologicalTicks,backstoryFiltersFor370(kind==='downed-refugee'?'SpaceRefugee':'Slave',factionDef));
 pawn.appearance=createPawnAppearance(maps.campaignSeed,pawn.id,name,sex);
 assignOfferedBackground(pawn,{age,background},maps.campaignSeed,tick,root.schemaVersion);
 giveBornTraits361(home,pawn);pawn.faction=personFaction===null?'outlanders':WORLD_FACTION_DEFINITIONS_256[factions.factions.find(f=>f.id===personFaction)!.def].permanentEnemy?'outlaws':'outlanders';
 if(!bindBornHumanFaction259(home,pawn,personFaction))return no('Actual rescue human faction binding refused');
 pawn.foodPolicyId=home.foodPolicies[0]!.id;pawn.apparelPolicyId=home.apparelPolicies?.[0]?.id??1;
 if(kind==='prisoner-joiner'){
  if(factionId===null)return no('Prisoner requires its real captor');
  pawn.prisoner=createPrisonerState(home,pawn);pawn.worldAffiliation259={revision:1,factionId:personFaction,hostFactionId:factionId,guestStatus:'Prisoner'};
 }
 // Schema 576: the downed refugee is a Core SpaceRefugee born with its gear
 // (DownedRefugeeQuestUtility), before DamageUntilDowned, on a private
 // stream of the Site. Schema 580: the captive is a Core Slave born with its
 // gear on its own private stream (below 580 it keeps its historical shirt).
 const captorDef=factionId===null?undefined:factions.factions.find(f=>f.id===factionId)?.def;
 const gear=kind==='downed-refugee'&&root.schemaVersion>=SOLO_BIRTH_GEAR_SCHEMA_576?withSpaceRefugeeChemicals621({schemaVersion:root.schemaVersion,tick},pawn,maps.campaignSeed^Math.imul(pawn.id,0x9e3779b1),equipCivilian575(home,pawn,'space-refugee',nextId+1,(r=>()=>visitorRandom(r))({rng:(maps.campaignSeed^Math.imul(pawn.id,0x9e3779b1)^0x002e5c0e)>>>0||1}),combatApparelEnvironment490(home)))
  :kind==='prisoner-joiner'&&captorDef&&prisonerJoinerGear580(root.schemaVersion)?equipPrisonerJoiner580(root,home,pawn,nextId+1,maps.campaignSeed,tile,captorDef,tick):undefined;
 if(kind!=='prisoner-joiner'&&!woundRescueRefugee447(pawn,random,tick))return no('Refugee nonbleeding clinical downing refused');
 const items:MaterialPile[]=gear?gear.piles:[{id:nextId+1,kind:'apparel',item:'cloth-shirt',quantity:1,owner:{type:'apparel',pawnId:pawn.id},apparel:newApparelState('cloth-shirt',undefined,root.schemaVersion)}];
 const expiresAtCore=tick*10+random.rangeInclusive(kind==='downed-refugee'?7:12,kind==='downed-refugee'?15:28)*60000;
 if(!Number.isSafeInteger(expiresAtCore))return no('Rescue Site deadline exceeds safe time');
 const context={seed:home.seed,width:home.width,height:home.height,...home.climate?{climate:structuredClone(home.climate)}:{},...home.site?{site:structuredClone(home.site)}:{},...home.scenario?{scenario:structuredClone(home.scenario)}:{}};
 const site:ItemStash263={kind:'item-stash',id:nextSiteId,tile,factionId,createdAtCore:tick*10,mapId:null,expiresAtCore,heldAtCore:tick*10,items:[],threat,rescue447:{kind,pawnId:pawn.id,name,held:{pawn,items,context}},...asker?{asker621:itemStashAskerRecord621(asker)!}:{}};
 const stamp=JSON.stringify(site);let used=false;
 const current=()=>!used&&root.tick===tick&&root.nextId===nextId&&root.worldSites263===registry&&registry.entries===entries&&registry.nextId===nextSiteId&&root.worldMaps===maps&&registeredMap(root,origin.id)===home&&root.worldFactions===factions&&JSON.stringify([entries,factions,maps.sites.map(s=>[s.id,s.tile])])===before&&JSON.stringify(site)===stamp&&Object.isExtensible(entries)&&Object.getOwnPropertyDescriptor(entries,'length')?.writable===true;
 return {ok:true,site,current,commit(){if(!current())throw Error('Actual rescue Site birth changed before commit');used=true;entries.push(site);registry.nextId++;root.nextId=gear?gear.nextId:root.nextId+2;
  // Schema 625: relatives of the downed refugee, on a private stream of the Site, once it is a registered person.
  if(root.schemaVersion>=625&&kind==='downed-refugee')generateRescueRelative625(home,site,pawn,maps.campaignSeed);}};
}
