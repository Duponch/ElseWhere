import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {resolveSelectedPodRescue} from '../src/sim/pod-rescue.ts';
import {selectPodRescueOrigin} from '../src/sim/pod-rescue-joining.ts';
import {ARRIVAL_NAMES} from '../src/sim/arrival-state.ts';
import {
 ARRIVAL_RELATIVES_SCHEMA_637,JOINER_COLONIST_FACTOR_637,REFUGEE_COLONIST_FACTOR_637,
 arrivalRelationPlans637,chooseArrivalRelation637,coreBaseGenerationFactor637,drawArrivalRelation637,relationNobodyWeight637,
} from '../src/sim/arrival-relatives-637.ts';
import {coreTechKind574,drawCoreImplant574} from '../src/sim/raider-gear-574.ts';
import {coreRandom574} from '../src/sim/combat-gear-570.ts';
import {generateQuestRewards611,type RewardRequest611} from '../src/sim/quest-rewards-611.ts';
import {campaignLetters352,type Letter352} from '../src/sim/letters-352.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import {relationshipIndex} from '../src/sim/relationship-runtime.ts';
import {controlledInjury,medicalCamp} from './scenarios/health.ts';
import {malariaGeographicCamp454} from './scenarios/malaria-geography-v454.ts';
import {adoptStrangerInBlack} from '../src/sim/stranger-in-black.ts';
import {NEW_WANDERERS_DELAY_TICKS,GAME_ENDER_COUNTDOWN_TICKS} from '../src/sim/game-ender-627.ts';
import type {Pawn,World} from '../src/sim/types.ts';
import type {WorldFactionRegistry256} from '../src/sim/world-faction-state.ts';

/* Schema 637: the people who arrive are born with Core's blood relations
 * (PawnGenerator.GeneratePawnRelations) and the tech hediffs of their kind;
 * the capsule's person is downed by DamageUntilDowned and has a faction with
 * the chance 0.6; the reward preferences remove goodwill rewards. */

const registry=(hostile:boolean)=>({playerFactionId:1,factions:[],settlements:[],leaders:[],
 relations:[{aId:1,bId:5,kind:hostile?'hostile':'neutral',goodwill:hostile?-80:0}]}) as unknown as WorldFactionRegistry256;
const person=(faction:Pawn['faction'],factionId?:number|null)=>({faction,...factionId===undefined?{}:{worldAffiliation259:{revision:1,factionId,hostFactionId:null,guestStatus:'Guest'}}}) as unknown as Pawn;

test('BaseGenerationChanceFactor: faction, hostility, the player\'s faction and the producer\'s colonist factor',()=>{
 const colonist=person('colony'),stranger=person('outlanders',null),outlander=person('outlanders',5);
 // A refugee without a faction (pod, site, quest joiner) toward a colonist: 0.65 × 0.5 × factor.
 expect(coreBaseGenerationFactor637(registry(false),{faction:null,colonistFactor:REFUGEE_COLONIST_FACTOR_637},colonist)).toBeCloseTo(.65*.5*20,10);
 expect(coreBaseGenerationFactor637(registry(false),{faction:null,colonistFactor:JOINER_COLONIST_FACTOR_637},colonist)).toBeCloseTo(.325,10);
 // Two people without a faction share it; two different factions do not.
 expect(coreBaseGenerationFactor637(registry(false),{faction:null,colonistFactor:20},stranger)).toBe(1);
 expect(coreBaseGenerationFactor637(registry(false),{faction:null,colonistFactor:20},outlander)).toBeCloseTo(.65,10);
 // A refugee of a hostile faction toward a colonist: also × 0.7.
 expect(coreBaseGenerationFactor637(registry(true),{faction:5,colonistFactor:20},colonist)).toBeCloseTo(.65*.7*.5*20,10);
 // A new wanderer (the player's faction) toward a colonist, dead or alive: only the factor.
 expect(coreBaseGenerationFactor637(registry(false),{faction:'player',colonistFactor:20},colonist)).toBe(20);
 expect(relationNobodyWeight637(0)).toBe(45);expect(relationNobodyWeight637(10)).toBeCloseTo(72,10);
 // The default weight wins against nothing, and one candidate is chosen in proportion.
 const plans=[{relationship:{kind:'sibling' as const,otherId:7},weight:45}];
 let hits=0;for(let seed=1;seed<=4000;seed++)if(chooseArrivalRelation637(plans,45,{rng:seed*2654435761>>>0||1}))hits++;
 expect(hits/4000).toBeGreaterThan(.46);expect(hits/4000).toBeLessThan(.54);
 expect(chooseArrivalRelation637([],45,{rng:1})).toBeUndefined();
});

test('the capsule\'s person has a faction with the chance 0.6 (GetRandomFactionForRefugee)',()=>{
 let outlander=0;for(let seed=1;seed<=6000;seed++)if(selectPodRescueOrigin(seed,ARRIVAL_RELATIVES_SCHEMA_637)==='outlander')outlander++;
 expect(outlander/6000).toBeGreaterThan(.58);expect(outlander/6000).toBeLessThan(.62);
 // An older game keeps the historical half.
 let old=0;for(let seed=1;seed<=6000;seed++)if(selectPodRescueOrigin(seed,636)==='outlander')old++;
 expect(old/6000).toBeGreaterThan(.48);expect(old/6000).toBeLessThan(.52);
});

function openedPod(seed:number):World {
 const w=medicalCamp(4);
 if(!resolveSelectedPodRescue(w,seed))throw Error('No capsule for seed '+seed);
 stepWorld(w,w.podRescues!.pending!.openAt-w.tick);
 if(w.podRescues!.pending)throw Error('The capsule did not open for seed '+seed);
 return w;
}
const refugeeOf=(w:World)=>w.pawns.find(p=>p.id===w.podRescues!.incidents.at(-1)!.pawnId)!;

test('a capsule opens on a named person downed by DamageUntilDowned, sometimes born the relative of a colonist',()=>{
 let related:number|undefined,alone:number|undefined,otherWounds=false;
 for(let seed=1;seed<=60&&(related===undefined||alone===undefined||!otherWounds);seed++){
  const w=openedPod(seed),p=refugeeOf(w);
  expect(ARRIVAL_NAMES).toContain(p.name);expect(p.state).toBe('downed');
  // Core's wounds are anywhere on the body, not the four cut limbs of the local profile.
  if(p.health!.injuries.some(i=>!['left-arm','right-arm','left-leg','right-leg','torso'].includes(i.part)||i.kind!=='cut'&&i.kind!=='bruise'))otherWounds=true;
  const links=(w.relationships?.links??[]).filter(l=>l.aId===p.id||l.bId===p.id);
  expect(links.length).toBeLessThanOrEqual(1);
  if(links.length){
   const other=links[0]!.aId===p.id?links[0]!.bId:links[0]!.aId;
   expect(w.pawns.some(q=>q.id===other&&isColonist(q))).toBe(true);
   expect(['parent','sibling']).toContain(links[0]!.kind);
   related??=seed;
  }else alone??=seed;
  expect(validateWorld(w)).toEqual([]);
 }
 if(related===undefined||alone===undefined)throw Error(`Relation draw not weighted (related ${related}, alone ${alone})`);
 expect(otherWounds).toBe(true);
 // Save, reload and replay give the same capsule.
 const w=openedPod(related),saved=serializeWorld(w);
 expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 expect(serializeWorld(openedPod(related))).toBe(saved);
 expect(relationshipIndex(w).kinds(refugeeOf(w).id,(w.relationships!.links.find(l=>l.aId===refugeeOf(w).id||l.bId===refugeeOf(w).id)!.aId===refugeeOf(w).id?w.relationships!.links.find(l=>l.aId===refugeeOf(w).id)!.bId:w.relationships!.links.find(l=>l.bId===refugeeOf(w).id)!.aId)).length).toBe(1);
});

test('implants of a Colonist (0.03) and a SpaceRefugee (0.08), drawn as Core\'s GenerateTechHediffsFor',()=>{
 expect(coreTechKind574('Colonist')).toEqual([.03,50,800,['Poor','Simple','ImplantEmpireCommon']]);
 expect(coreTechKind574('SpaceRefugee')![0]).toBe(.08);
 const w=medicalCamp(1),base=w.pawns[0]!;
 let installed=0;
 for(let seed=1;seed<=3000;seed++){
  const pawn=structuredClone(base);let n=seed;
  const draw=()=>{n^=n<<13;n^=n>>>17;n^=n<<5;n>>>=0;return n/4294967296;};
  if(drawCoreImplant574(w,pawn,'Colonist',coreRandom574(draw)))installed++;
 }
 expect(installed/3000).toBeGreaterThan(.018);expect(installed/3000).toBeLessThan(.042);
});

test('reward preferences: a faction whose goodwill box is unchecked gives no goodwill reward',()=>{
 const make=(allow:boolean,seed:number):RewardRequest611=>{let n=seed;const draw=()=>{n^=n<<13;n^=n>>>17;n^=n<<5;n>>>=0;return Math.min(n/4294967296,1-Number.EPSILON);};
  return {rewardValue:1500,difficultyFactor:null,giver:{factionId:5,goodwill:0,hostile:false,permanentEnemy:false,canEverGiveGoodwill:true,...allow?{}:{allowGoodwillRewards:false as const}},
   allowGoodwill:true,populationIntent:1,autoAccept:false,addCampLoot:false,itemsOnly:true,daysSincePsylink:0,
   random:{draw,float:(a,b)=>a+(b-a)*draw(),integer:(a,b)=>a+Math.floor(draw()*(b-a)),integerInclusive:(a,b)=>a+Math.floor(draw()*(b-a+1))},
   items:(value:number)=>({items:[{id:1,kind:'resource',item:'silver',quantity:Math.max(1,Math.floor(value)),owner:{type:'ground',x:0,z:0}} as never],value:Math.max(1,Math.floor(value))}),
   filler:(_item,count)=>({items:[],value:count}),pawn:()=>{throw Error('no pawn');},unitValue:()=>1};};
 let allowedGoodwill=0;
 for(let k=1;k<=40;k++)if(generateQuestRewards611(make(true,k*7919)).some(c=>c.some(r=>r.kind==='goodwill')))allowedGoodwill++;
 expect(allowedGoodwill).toBeGreaterThan(0);
 for(let k=1;k<=40;k++){
  const refused=generateQuestRewards611(make(false,k*7919));
  expect(refused.some(c=>c.some(r=>r.kind==='goodwill'))).toBe(false);
  expect(refused.length).toBeGreaterThan(0);
 }
});

const gameEnded=(w:World):Letter352[]=>(campaignLetters352(w)?.archive??[]).filter((e):e is Letter352=>'cls'in e&&e.offer?.kind==='game-ended');
function fallenCamp():World {
 const w=malariaGeographicCamp454('temperate-forest',2).w;
 adoptStrangerInBlack(w);w.strangerInBlack!.greatestPopulation=2;
 for(const p of w.pawns.filter(isColonist))controlledInjury(w,p,'head',50000);
 stepWorld(w,10-w.tick%10);stepWorld(w,GAME_ENDER_COUNTDOWN_TICKS+NEW_WANDERERS_DELAY_TICKS);
 return w;
}
test('new wanderers: Core relations with the dead colonists and with each other, Colonist implants, save and replay',()=>{
 const w=fallenCamp(),letter=gameEnded(w).at(-1)!;
 expect(letter.offer).toMatchObject({kind:'game-ended',choice:true});
 // The dead colonists stay candidates of GeneratePawnRelations (alive or dead, the player's faction).
 const dead=w.pawns.filter(p=>isColonist(p)&&(p.state==='dead'||p.health?.death));
 expect(dead.length).toBe(2);
 const age={biologicalTicks:30*3600000,chronologicalTicks:30*3600000};
 const {plans,nobody}=arrivalRelationPlans637(w,age,{faction:'player',colonistFactor:REFUGEE_COLONIST_FACTOR_637});
 expect(plans.length).toBeGreaterThan(0);expect(plans.every(p=>dead.some(d=>d.id===p.relationship.otherId))).toBe(true);
 const total=plans.reduce((n,p)=>n+p.weight,0);
 let hits=0;for(let seed=1;seed<=3000;seed++)if(drawArrivalRelation637(w,age,{faction:'player',colonistFactor:20},seed*0x9e3779b1>>>0))hits++;
 expect(Math.abs(hits/3000-total/(total+nobody))).toBeLessThan(.04);
 expect(nobody).toBeCloseTo(45+2.7*dead.length,10);
 const before=w.pawns.length;
 expect(applyCommand(w,{type:'game-ended-wanderers',letterId:letter.id})).toEqual({ok:true});
 const wanderers=w.pawns.slice(before);expect(wanderers).toHaveLength(3);
 const ids=new Set(w.pawns.map(p=>p.id));
 for(const link of w.relationships?.links??[])if(wanderers.some(p=>p.id===link.aId||p.id===link.bId)){
  expect(['parent','sibling']).toContain(link.kind);expect(ids.has(link.aId)&&ids.has(link.bId)).toBe(true);
 }
 expect(validateWorld(w)).toEqual([]);
 const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 // Replay: the same fall, the same choice, the same wanderers and relations.
 const replay=fallenCamp();
 expect(applyCommand(replay,{type:'game-ended-wanderers',letterId:gameEnded(replay).at(-1)!.id})).toEqual({ok:true});
 expect(serializeWorld(replay)).toBe(saved);
},240000);
