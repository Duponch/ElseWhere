/** Schema 574: the Core birth implants and combat drugs of the people a
 * hostile, allied or site group generates (raiders, reinforcements, site
 * defenders, caravan guards), and the drug they take in a fight.
 *
 * PawnTechHediffsGenerator.GenerateTechHediffsFor (GenerateInitialHediffs,
 * before the gear): partsMoney = techHediffsMoney.RandomInRange, then
 * techHediffsMaxAmount (1 for every Core kind used here) tries of
 * Rand.Value <= techHediffsChance, a part weighted by BaseMarketValue among
 * the isTechHediff items sharing a tag and worth at most partsMoney, one of
 * its install recipes and one of the recipe's free body parts.
 * PawnInventoryGenerator.GiveCombatEnhancingDrugs (end of the inventory):
 * Rand.Value < combatEnhancingDrugsChance and not a teetotaler, then
 * combatEnhancingDrugsCount drugs, each a random isCombatEnhancingDrug item
 * (GoJuice, Yayo) of the faction's tech level.
 * JobGiver_TakeCombatEnhancingDrug: AssaultColony takes one from the
 * inventory every 20 000 Core ticks; Defend and DefendBase only once enough
 * of the Lord was harmed in the last 2 500 ticks. */
import {CORE_DRUGS_395} from './core-drugs-395.ts';
import {finishCoreDrug395} from './drug-intake-395.ts';
import {coreDrugPiles395} from './pile-index.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {pileById,splicePileEntries} from './pile-identity-directory.ts';
import {installArtificialPart,artificialPartInstallReason} from './artificial-parts.ts';
import {ARTIFICIAL_PARTS} from './artificial-parts-rules.ts';
import {MEDICAL_PARTS_405,isMedicalPart405} from './medical-parts-405.ts';
import {tradeCatalogueEntry} from './trade-catalogue.ts';
import {createMedicalRecord} from './injury-state.ts';
import {pawnBody} from './health-rules.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {cancelShooting} from './shooting-state.ts';
import {cancelMelee} from './melee-state.ts';
import type {ArtificialPartKind} from './artificial-parts-types.ts';
import type {ItemId} from './items.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

export const RAIDER_GEAR_SCHEMA_574=574;
/** Verse.Rand as the caller's stream exposes it: Value, and Range(int, int). */
export interface CoreRandom574 {value():number;integer(min:number,max:number):number}

type Tag574='Poor'|'Simple'|'Advanced'|'AdvancedWeapon'|'ImplantEmpireCommon';
const POOR:readonly Tag574[]=['Poor'],POOR_SIMPLE:readonly Tag574[]=['Poor','Simple','ImplantEmpireCommon'];
const SIMPLE_ADVANCED:readonly Tag574[]=['Simple','Advanced','ImplantEmpireCommon'],POOR_TO_ADVANCED:readonly Tag574[]=['Poor','Simple','Advanced','ImplantEmpireCommon'],ADVANCED:readonly Tag574[]=['Advanced','ImplantEmpireCommon'];
/** Core PawnKindDefs (inherited values): techHediffsChance, techHediffsMoney
 * min~max and techHediffsTags. Kinds absent here have no tags or a zero
 * chance; techHediffsRequired and techHediffsDisallowTags are empty. */
const TECH_574:Readonly<Record<string,readonly [chance:number,min:number,max:number,tags:readonly Tag574[]]>>=Object.freeze({
  Drifter:[.15,50,50,POOR],Thrasher:[.04,50,50,POOR],Scavenger:[.04,50,50,POOR],Pirate:[.04,50,800,POOR_SIMPLE],
  Tribal_Penitent:[.15,50,50,POOR],Tribal_Archer:[.03,50,50,POOR],
  Villager:[.06,50,600,POOR_SIMPLE],Town_Guard:[.04,200,700,POOR_SIMPLE],Town_Councilman:[.15,600,1500,SIMPLE_ADVANCED],Town_Trader:[.15,600,1500,POOR_TO_ADVANCED],
  // Schema 576: SpaceRefugeeBase (techHediffsChance 0.08, 50~800, Poor/Simple).
  SpaceRefugee:[.08,50,800,['Poor','Simple']],
  // Schema 637: Colonist (PawnKinds_Player.xml; its PainCauser exclusion
  // removes no part of this list), for the new wanderers.
  Colonist:[.03,50,800,POOR_SIMPLE],
  // Schema 580: Slave and WildMan (PawnKinds_Special.xml).
  Slave:[.03,50,800,POOR],WildMan:[.03,50,50,POOR],
  Mercenary_Gunner:[.15,700,1200,SIMPLE_ADVANCED],Mercenary_Heavy:[.15,700,1200,SIMPLE_ADVANCED],
  Mercenary_Slasher:[.15,700,1200,SIMPLE_ADVANCED],Mercenary_Sniper:[.15,700,1200,SIMPLE_ADVANCED],
  Grenadier_Destructive:[.05,500,500,POOR_SIMPLE],Grenadier_EMP:[.05,500,500,POOR_SIMPLE],Grenadier_Smoke:[.05,500,500,POOR_SIMPLE],
  Mercenary_Elite:[.35,1000,1200,ADVANCED],PirateBoss:[.35,1000,1200,ADVANCED],
  // Schema 591: AncientSoldier (PawnKinds_Spacer.xml).
  AncientSoldier:[.4,2000,3000,['Advanced','AdvancedWeapon']],
});
/** combatEnhancingDrugsChance and combatEnhancingDrugsCount min~max. */
const DRUGS_574:Readonly<Record<string,readonly [chance:number,min:number,max:number]>>=Object.freeze({
  Mercenary_Gunner:[.05,0,2],Mercenary_Heavy:[.15,0,2],Mercenary_Slasher:[.15,0,2],Mercenary_Sniper:[.15,0,2],
  Grenadier_Destructive:[.15,0,2],Grenadier_EMP:[.15,0,2],Grenadier_Smoke:[.15,0,2],
  Mercenary_Elite:[.8,1,2],PirateBoss:[.8,1,2],
  AncientSoldier:[.5,1,2],
});
/** The isTechHediff items in DefDatabase<ThingDef> order (HediffDefs/BodyParts
 * Bionic, then Prosthetic, then the wood log of ThingDefs_Items), each with
 * its install recipes in DefDatabase<RecipeDef> order. */
const TECH_ITEMS_574:readonly {item:ItemId;tags:readonly Tag574[];installs:readonly ArtificialPartKind[]}[]=Object.freeze([
  ...(['bionic-eye','bionic-arm','bionic-leg','bionic-spine','bionic-heart','bionic-stomach','bionic-ear','bionic-tongue','bionic-jaw'] as const)
    .map(item=>({item,tags:['Advanced'] as const,installs:[item]})),
  {item:'prosthetic-leg',tags:['Simple'],installs:['prosthetic-leg']},
  {item:'prosthetic-arm',tags:['Simple'],installs:['prosthetic-arm']},
  {item:'simple-prosthetic-heart',tags:['Simple'],installs:['simple-prosthetic-heart']},
  {item:'cochlear-implant',tags:['Simple'],installs:['cochlear-implant']},
  {item:'power-claw',tags:['Advanced','AdvancedWeapon'],installs:['power-claw']},
  {item:'joywire',tags:['Advanced'],installs:['joywire']},
  {item:'painstopper',tags:['Advanced'],installs:['painstopper']},
  {item:'wood',tags:['Poor'],installs:['peg-leg','wooden-hand','wooden-foot']},
]);
/** BaseMarketValue of a tech hediff item (catalogue, else its part facts). */
export function techItemMarket574(item:ItemId):number {
  const listed=tradeCatalogueEntry(item)?.baseMarketValue;
  if(listed!==undefined)return Math.fround(listed);
  if(isMedicalPart405(item))return Math.fround(MEDICAL_PARTS_405[item].market);
  throw Error(`Valeur marchande inconnue pour ${item}.`);
}
export const coreTechKind574=(core:string)=>TECH_574[core];
export const coreDrugKind574=(core:string)=>DRUGS_574[core];

/** GenerateTechHediffsFor on an adult humanlike birth; returns the part
 * installed, if any. The draws follow Core even when nothing fits. */
export function drawCoreImplant574(w:{readonly schemaVersion:number;readonly tick:number},pawn:Pawn,core:string,random:CoreRandom574):{item:ItemId;kind:ArtificialPartKind;site:string}|undefined {
  if(w.schemaVersion<RAIDER_GEAR_SCHEMA_574)return undefined;
  const tech=TECH_574[core];if(!tech)return undefined;
  const [chance,min,max,tags]=tech;
  let money=max<=min?Math.fround(min):Math.fround(Math.fround(random.value()*Math.fround(max-min))+min);
  if(Math.fround(random.value())>Math.fround(chance))return undefined;
  const fits=TECH_ITEMS_574.filter(t=>t.tags.some(tag=>tags.includes(tag))&&techItemMarket574(t.item)<=money);
  if(!fits.length)return undefined;
  const total=fits.reduce((s,t)=>Math.fround(s+techItemMarket574(t.item)),0);
  const target=Math.fround(Math.fround(random.value())*total);
  let sum=0,chosen=fits.at(-1)!;
  for(const t of fits){sum=Math.fround(sum+techItemMarket574(t.item));if(sum>=target){chosen=t;break;}}
  money=Math.fround(money-techItemMarket574(chosen.item));
  const kind=chosen.installs[random.integer(0,chosen.installs.length)]!;
  const record=pawn.health??=createMedicalRecord(w.tick);
  const sites=ARTIFICIAL_PARTS[kind].sites.filter(site=>!artificialPartInstallReason(record,site,kind,w.schemaVersion));
  if(!sites.length)return undefined;
  const site=sites[random.integer(0,sites.length)]!;
  if(!installArtificialPart(record,site,kind,w.schemaVersion))throw Error('La pièce générée n’a pas pu être posée.');
  return {item:chosen.item,kind,site};
}

/** GiveCombatEnhancingDrugs: appended to the inventory being built. */
export function drawCombatDrugs574(w:{readonly schemaVersion:number},pawn:Pawn,core:string,random:CoreRandom574,inventory:MaterialPile[]):void {
  if(w.schemaVersion<RAIDER_GEAR_SCHEMA_574)return;
  const [chance,min,max]=DRUGS_574[core]??[0,0,0];
  if(Math.fround(random.value())>=Math.fround(chance)||pawn.traits?.includes('teetotaler'))return;
  if(inventory.some(p=>p.kind==='drug'&&(p.item==='go-juice'||p.item==='yayo')))return;
  const count=max<=min?min:random.integer(min,max+1);
  for(let j=0;j<count;j++){
    // GoJuice and Yayo are Industrial: every faction using them is too.
    const item=(['go-juice','yayo'] as const)[random.integer(0,2)]!;
    const stack=inventory.find(p=>p.kind==='drug'&&p.item===item);
    if(stack)stack.quantity++;
    else inventory.push({id:0,kind:'drug',item,quantity:1,owner:{type:'inventory',pawnId:pawn.id}});
  }
}

export const TAKE_EVERY_CORE_574=20000,HARMED_RECENTLY_CORE_574=2500;
const combatDrugOf=(w:World,pawn:Pawn):MaterialPile|undefined=>
  coreDrugPiles395(w).find(p=>p.owner.type==='inventory'&&p.owner.pawnId===pawn.id&&p.quantity>0&&(p.item==='go-juice'||p.item==='yayo'));
/** Pawn_MindState.Notify_DamageTaken for external violence. */
export function noteHarm574(w:World,pawn:Pawn,core=effectiveCore297(w)):void {
  if(w.schemaVersion>=RAIDER_GEAR_SCHEMA_574)pawn.harmAt574=core;
}
/** Defend/DefendBase's onlyIfInDanger: enough of the Lord harmed recently. */
export function lordInDanger574(w:World,pawn:Pawn,lord:readonly Pawn[]):boolean {
  const core=effectiveCore297(w);
  if(!lord.length)return pawn.harmAt574!==undefined&&core-pawn.harmAt574<HARMED_RECENTLY_CORE_574;
  const needed=Math.min(4,Math.max(1,Math.floor(lord.length/2)));
  let harmed=0;
  for(const q of lord)if(q.harmAt574!==undefined&&core-q.harmAt574<HARMED_RECENTLY_CORE_574&&++harmed>=needed)return true;
  return false;
}
/** One decision of JobGiver_TakeCombatEnhancingDrug then JobDriver_Ingest;
 * true while the pawn is busy taking its drug. */
export function takeCombatDrug574(w:World,pawn:Pawn,inDanger:()=>boolean):boolean {
  if(w.schemaVersion<RAIDER_GEAR_SCHEMA_574){delete pawn.combatDrugIngest574;return false;}
  const ingest=pawn.combatDrugIngest574;
  if(ingest){
    const pile=pileById(w,ingest.pileId);
    if(!pile||pile.kind!=='drug'||(pile.item!=='go-juice'&&pile.item!=='yayo')||pile.owner.type!=='inventory'||pile.owner.pawnId!==pawn.id||pile.quantity<1){delete pawn.combatDrugIngest574;return false;}
    pawn.path=[];pawn.state='idle';
    if(++ingest.progress<CORE_DRUGS_395[pile.item].ingestTicks)return true;
    delete pawn.combatDrugIngest574;
    const item=pile.item;
    if(pile.quantity>1)markPileContentWrite379(pile).quantity--;else splicePileEntries(w.piles,w.piles.indexOf(pile),1);
    finishCoreDrug395(w,pawn,item);
    // CompDrug.PostIngested of a combat-enhancing drug.
    if(!pawn.health?.death)pawn.combatDrugAt574=effectiveCore297(w);
    return true;
  }
  if(pawn.traits?.includes('teetotaler'))return false;
  if(pawn.combatDrugAt574!==undefined&&effectiveCore297(w)-pawn.combatDrugAt574<TAKE_EVERY_CORE_574)return false;
  const pile=combatDrugOf(w,pawn);
  if(!pile||!inDanger())return false;
  const {eating,manipulation}=pawnBody(pawn).capacities;
  if(eating<=0||manipulation<=0)return false;
  cancelShooting(pawn);cancelMelee(pawn);pawn.path=[];pawn.state='idle';
  pawn.combatDrugIngest574={pileId:pile.id,progress:0};
  return true;
}

/** Save shape of the three mind-state fields; the drug's pile is checked
 * when the ingestion goes on (an owner change simply ends it). */
export function validRaiderDrugFields574(item:Record<string,unknown>,version:number,coreNow:number,nextId:number):boolean {
  const has=(key:string)=>Object.hasOwn(item,key);
  if(version<RAIDER_GEAR_SCHEMA_574)return !has('combatDrugAt574')&&!has('harmAt574')&&!has('combatDrugIngest574');
  const tick=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=coreNow;
  if(has('combatDrugAt574')&&!tick(item.combatDrugAt574)||has('harmAt574')&&!tick(item.harmAt574))return false;
  if(!has('combatDrugIngest574'))return true;
  const g=item.combatDrugIngest574 as Record<string,unknown>;
  return !!g&&typeof g==='object'&&!Array.isArray(g)&&Object.getPrototypeOf(g)===Object.prototype&&Object.keys(g).length===2
    &&Number.isSafeInteger(g.pileId)&&(g.pileId as number)>=1&&(g.pileId as number)<nextId
    &&Number.isSafeInteger(g.progress)&&(g.progress as number)>=0&&(g.progress as number)<CORE_DRUGS_395.yayo.ingestTicks;
}
