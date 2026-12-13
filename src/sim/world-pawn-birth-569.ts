import type {CampaignState} from './world-map-state.ts';
import type {World} from './types.ts';
import type {WorldPawnOwner256,WorldPawnsState256} from './world-pawn-state-256.ts';
import type {WorldPawnBirth569} from './world-pawn-life-256.ts';
import {preparePassedToWorld256,type WorldPawnFactionCondition256} from './world-pawn-transition-256.ts';
import {WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import {newbornGroupAnimal256} from './group-animal-biological-256.ts';
import {generateNecessaryName606} from './animal-bonds.ts';
import {drawAnimalLitter256,drawLegacyLitter593} from './animal-reproduction-v256.ts';
import {SCHEMA_593} from './schema-593.ts';
import {isAnimalSpecies256} from './animal-core-v256.ts';
import {geographicLongitudeOffsetCore256} from './site-climate.ts';
import {healthRandom} from './health.ts';

/** Off-map birth witness of a WorldPawn newborn (schema 569). Core's
 * Hediff_Pregnant.DoBirthSpawn generates the litter with the mother's faction;
 * TrySpawnHatchedOrBornPawn finds a world pawn mother and calls PassToWorld.
 * The newborn has no map of origin: its proof is its mother and birth frontier. */
export interface WorldPawnBirthWitness569 {motherId:number;atCore:number}

/** Absolute GenTicks of a row's own geographic clock at a local frontier. */
export function worldPawnBirthAbsCore569(row:WorldPawnOwner256,atCore:number):number {
 const c=row.context.climate;
 if(c?.revision!==4)throw Error('WorldPawn birth lacks its actual geographic clock');
 const abs=(c.calendarOrigin-c.adoptedAt)*10+atCore-geographicLongitudeOffsetCore256(c.definition.longitude);
 if(!Number.isSafeInteger(abs)||abs<0)throw Error('WorldPawn birth absolute clock exhausted');
 return abs;
}

/** After the committed life step: one litter per birth, drawn with the
 * campaign RNG, each newborn really passed to the world as Free. */
export function passWorldPawnBirths569(root:CampaignState,state:WorldPawnsState256,births:readonly WorldPawnBirth569[]):void {
 if(!births.length)return;
 const factions=root.worldFactions;if(!factions)throw Error('WorldPawn birth requires its actual faction registry');
 const conditions:WorldPawnFactionCondition256[]=factions.factions.map(f=>{if(!f.lifecycle259)throw Error('WorldPawn birth faction lacks its lifecycle authority');return {factionId:f.id,...f.lifecycle259,techLevel:WORLD_FACTION_TECH_LEVEL_259[f.def]};});
 const random={rng:root.rng},draw=()=>healthRandom(random);
 for(const birth of births){
  const mother=state.owners.find(r=>r.kind==='animal'&&r.actor.id===birth.motherId);
  if(!mother||mother.kind!=='animal'||mother.mode!=='active')throw Error('WorldPawn birth lost its actual mother');
  const count=isAnimalSpecies256(birth.species)?drawAnimalLitter256(birth.species,draw):birth.species==='hare'||birth.species==='snow-hare'?1+(draw()<.75?1:0):root.schemaVersion>=SCHEMA_593?drawLegacyLitter593(birth.species,draw):1;
  const abs=worldPawnBirthAbsCore569(mother,state.atCore);
  for(let n=0;n<count;n++){
   if(!Number.isSafeInteger(root.nextId+1))throw Error('WorldPawn birth identities exhausted');
   const baby=newbornGroupAnimal256(root.nextId,state.atCore/10,birth.species,draw,{x:mother.actor.x,z:mother.actor.z},{motherId:birth.motherId,fatherId:birth.fatherId},mother.actor.domestic,root.schemaVersion);
   generateNecessaryName606(root as World,baby);
   const row:WorldPawnOwner256={kind:'animal',actor:baby,factionId:mother.factionId,originMapId:null,context:structuredClone(mother.context),clockCore:state.atCore,enteredAtAbsCore:abs,mode:'active',items:[],packed:[],worldBirth569:{motherId:birth.motherId,atCore:state.atCore}};
   const entry=preparePassedToWorld256(state,row,factions,{float:(min,max)=>min+draw()*(max-min)},{version:root.schemaVersion,situation:'Free',conditions});
   if(!entry.ok)throw Error(entry.reason);
   root.nextId++;entry.commit();
  }
 }
 root.rng=random.rng;
}

const BIRTH_EXCLUSIVE_569=['originUnrecorded391','questBirth464','encounterBirth261','entryKind259','entryKind261','captivity261','startingPawnLeftBehind'] as const;
/** Header proof of an off-map newborn: its mother's identity and its birth
 * frontier. It replaces, never accompanies, a map or encounter provenance. */
export function validWorldPawnBirth569(row:Record<string,unknown>,version:number,atCore:number,nextId:number):boolean {
 const b=row.worldBirth569,actor=row.actor as {id?:unknown}|undefined;
 if(version<569||!b||typeof b!=='object'||Array.isArray(b))return false;
 const keys=Reflect.ownKeys(b);if(keys.length!==2||!keys.includes('motherId')||!keys.includes('atCore'))return false;
 const {motherId,atCore:born}=b as Record<string,unknown>;
 if(typeof motherId!=='number'||!Number.isSafeInteger(motherId)||motherId<1||motherId>=nextId||motherId===actor?.id)return false;
 if(typeof born!=='number'||!Number.isSafeInteger(born)||born<0||born%10||born>atCore||born>Number(row.clockCore))return false;
 return row.kind==='animal'&&row.originMapId===null&&!BIRTH_EXCLUSIVE_569.some(k=>Object.hasOwn(row,k));
}
