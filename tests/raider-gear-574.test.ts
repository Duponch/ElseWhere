import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {enableRaids} from '../src/sim/raids.ts';
import {createRaidGroup} from '../src/sim/raid-spawn.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {initializeDeclaredFixtureTick297} from './scenarios/initial-core-clock-v492.ts';
import {createDeteriorationState} from '../src/sim/deterioration-content.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {artificialPartInstallReason} from '../src/sim/artificial-parts.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {drawCombatDrugs574,drawCoreImplant574,lordInDanger574,takeCombatDrug574,techItemMarket574,type CoreRandom574} from '../src/sim/raider-gear-574.ts';
import {SCHEMA_VERSION,type MaterialPile,type World} from '../src/sim/types.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {adoptColonyEconomy} from '../src/sim/colony-economy.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {draftForeignRoster261} from '../src/sim/caravan-foreign-roster-261.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';

/** Verse.Rand stand-in replaying fixed Value and Range(int,int) results. */
function scripted(values:number[],integers:number[]):CoreRandom574&{left:()=>number} {
  return {value:()=>{const v=values.shift();if(v===undefined)throw Error('Value non prévu');return v;},
    integer:(min,max)=>{if(max<=min)return min;const v=integers.shift();if(v===undefined)throw Error('Range non prévu');expect(v).toBeGreaterThanOrEqual(min);expect(v).toBeLessThan(max);return v;},
    left:()=>values.length+integers.length};
}
function camp():World {
  const w=deconstructionCamp(1,64);initializeDeclaredFixtureTick297(w,2000);w.deterioration=createDeteriorationState(w.seed,w.tick);
  expect(w.schemaVersion).toBe(SCHEMA_VERSION);
  return w;
}

test('a Core kind receives its tech hediff weighted by market value, bionics included (schema 574)',()=>{
  const w=camp(),p=w.pawns[0]!;delete p.health;
  // Mercenary_Elite: money 1000~1200, chance .35, Advanced tags.
  const r=scripted([.5,.1,0],[0,1]);
  expect(drawCoreImplant574(w,p,'Mercenary_Elite',r)).toEqual({item:'bionic-eye',kind:'bionic-eye',site:'right-eye'});
  expect(r.left()).toBe(0);
  expect(p.health!.artificialParts).toEqual([{part:'right-eye',kind:'bionic-eye',installedAt:w.tick}]);
  // A failed chance draws Value and stops, no record created.
  const q=w.pawns[0]!;delete q.health;const miss=scripted([.5,.36],[]);
  expect(drawCoreImplant574(w,q,'Mercenary_Elite',miss)).toBeUndefined();expect(q.health).toBeUndefined();expect(miss.left()).toBe(0);
  // A kind with neither tags nor chance draws nothing.
  expect(drawCoreImplant574(w,q,'Tribal_Warrior',scripted([],[]))).toBeUndefined();
  expect(techItemMarket574('bionic-arm')).toBe(Math.fround(1028.6));
  expect(techItemMarket574('joywire')).toBe(Math.fround(220));
  expect(techItemMarket574('wood')).toBe(Math.fround(1.2));
});

test('a penitent\'s Poor part is a wooden limb replacing a healthy one (schema 574)',()=>{
  const w=camp(),p=w.pawns[0]!;p.health=createMedicalRecord(w.tick);
  // Fixed money 50: chance, weight, then one of the three wood recipes and its part.
  const r=scripted([.1,.7],[0,0]);
  expect(drawCoreImplant574(w,p,'Tribal_Penitent',r)).toEqual({item:'wood',kind:'peg-leg',site:'left-leg'});
  expect(r.left()).toBe(0);
  expect(p.health.artificialParts?.map(a=>`${a.part}:${a.kind}`)).toEqual(['left-leg:peg-leg']);
  expect(p.health.missing.some(m=>m.part==='left-foot'&&m.nonFresh)).toBe(true);
  // Core Recipe_InstallArtificialBodyPart: present parts are replaceable from 574 only.
  const healthy=createMedicalRecord(w.tick);
  expect(artificialPartInstallReason(healthy,'right-leg','peg-leg',574)).toBeUndefined();
  expect(artificialPartInstallReason(healthy,'right-leg','peg-leg',573)).toBe('Cette partie doit être manquante pour recevoir une prothèse.');
  expect(artificialPartInstallReason(healthy,'jaw','denture',574)).toBeUndefined();
});

test('GiveCombatEnhancingDrugs: chance, teetotaler, count and stacked drugs (schema 574)',()=>{
  const w=camp(),p=w.pawns[0]!;delete p.traits;
  const inventory:MaterialPile[]=[];
  const r=scripted([.5],[2,0,0]);
  drawCombatDrugs574(w,p,'Mercenary_Elite',r,inventory);
  expect(r.left()).toBe(0);
  expect(inventory).toEqual([{id:0,kind:'drug',item:'go-juice',quantity:2,owner:{type:'inventory',pawnId:p.id}}]);
  // Every kind tests Value first, even with a zero chance.
  const none:MaterialPile[]=[],zero=scripted([.01],[]);
  drawCombatDrugs574(w,p,'Tribal_Warrior',zero,none);expect(zero.left()).toBe(0);expect(none).toEqual([]);
  p.traits=['teetotaler'];const sober=scripted([.01],[]),kept:MaterialPile[]=[];
  drawCombatDrugs574(w,p,'PirateBoss',sober,kept);expect(sober.left()).toBe(0);expect(kept).toEqual([]);
});

test('an assaulting raider takes its go-juice once, which survives a save mid-dose (schema 574)',()=>{
  const w=camp(),target=w.pawns[0]!;target.x=12;target.z=16;
  expect(applyCommand(w,{type:'draft',pawnIds:[target.id],enabled:true}).ok).toBe(true);
  enableRaids(w);
  expect(createRaidGroup(w,{count:1,sites:[{x:63,z:16}],random:{rng:81733}})).not.toBeNull();
  const enemy=w.pawns.find(p=>p.raid)!;delete enemy.traits;
  addMaterial(w,'weapon',1,{type:'equipment',pawnId:enemy.id},'revolver');
  addMaterial(w,'drug',1,{type:'inventory',pawnId:enemy.id},'go-juice');
  expect(validateWorld(w)).toEqual([]);
  let copied=false;
  for(let i=0;i<40&&enemy.combatDrugAt574===undefined;i++){
    stepWorld(w);expect(validateWorld(w)).toEqual([]);
    if(enemy.combatDrugIngest574&&!copied){copied=true;const copy=deserializeWorld(serializeWorld(w));stepWorld(copy);stepWorld(w);expect(serializeWorld(copy)).toBe(serializeWorld(w));}
  }
  expect(copied).toBe(true);
  expect(enemy.combatDrugAt574).toBeTypeOf('number');
  expect(enemy.health?.drugs395?.highs?.['go-juice']).toBeTruthy();
  expect(w.piles.some(p=>p.item==='go-juice')).toBe(false);
  // Twenty thousand Core ticks pass before another dose.
  addMaterial(w,'drug',1,{type:'inventory',pawnId:enemy.id},'yayo');
  expect(takeCombatDrug574(w,enemy,()=>true)).toBe(false);
  enemy.combatDrugAt574=effectiveCore297(w)-20000;
  expect(takeCombatDrug574(w,enemy,()=>true)).toBe(true);expect(enemy.combatDrugIngest574?.progress).toBe(0);
});

test('Defend duties take a drug only with enough of the Lord harmed recently (schema 574)',()=>{
  const w=camp(),core=effectiveCore297(w),lord=w.pawns.slice(0,1);
  expect(lordInDanger574(w,lord[0]!,lord)).toBe(false);
  lord[0]!.harmAt574=core-100;expect(lordInDanger574(w,lord[0]!,lord)).toBe(true);
  lord[0]!.harmAt574=core-2500;expect(lordInDanger574(w,lord[0]!,lord)).toBe(false);
  const many=Array.from({length:6},(_,i)=>({...lord[0]!,id:1000+i,harmAt574:i<2?core:undefined}));
  expect(lordInDanger574(w,many[0]!,many)).toBe(false);
  many[2]!.harmAt574=core;expect(lordInDanger574(w,many[0]!,many)).toBe(true);
});

test('the mind-state fields are future fields and checked in a save (schema 574)',()=>{
  const w=camp(),p=w.pawns[0]!,core=effectiveCore297(w);
  p.harmAt574=core;p.combatDrugAt574=core;p.combatDrugIngest574={pileId:1,progress:3};
  expect(validateWorld(w)).toEqual([]);
  p.combatDrugIngest574={pileId:1,progress:15};expect(validateWorld(w).join(' ')).toContain('combat drug');
  p.combatDrugIngest574={pileId:1,progress:3};p.harmAt574=core+1;expect(validateWorld(w).join(' ')).toContain('combat drug');
});

// Declared fixture as foreign-combat-572: the real default faction registry.
function registryColony():World {
  const w=deconstructionCamp(3,48);
  w.scenario={id:'crashlanded',revision:1,landing:{x:16,z:16}};
  w.gameProfile=crashlandedProfile();adoptColonyEconomy(w);
  const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
  const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:3,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
  if(!foreign.ok)throw Error(foreign.reason);
  const registry=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
  if(!registry.ok)throw Error(registry.reason);
  w.worldFactions=registry.registry;w.nextId=foreign.nextThingId;
  return w;
}

test('generated pirate and tribal groups carry Core drugs and tech hediffs (schema 574)',()=>{
  const w=registryColony(),id=(def:string)=>w.worldFactions!.factions.find(f=>f.def===def)!.id;
  let drugs=0,bionic=0,wooden=0,people=0;
  for(let seed=1;seed<=40;seed++)for(const def of ['Pirate','TribeSavage']){
    const roster=draftForeignRoster261(w,'combat',id(def),def==='Pirate'?3000:1200,seed*7919)!;
    for(const p of roster.people){
      people++;
      drugs+=roster.items.filter(i=>i.owner.type==='inventory'&&i.owner.pawnId===p.id&&(i.item==='go-juice'||i.item==='yayo')).length;
      for(const a of p.health?.artificialParts??[]){if(a.kind.startsWith('bionic-'))bionic++;if(a.kind==='peg-leg'||a.kind==='wooden-hand'||a.kind==='wooden-foot')wooden++;}
    }
  }
  expect(people).toBeGreaterThan(200);
  expect(drugs).toBeGreaterThan(0);expect(bionic).toBeGreaterThan(0);expect(wooden).toBeGreaterThan(0);
});
