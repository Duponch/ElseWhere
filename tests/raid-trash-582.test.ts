import {expect,test} from 'vitest';
import {createScenarioWorld} from '../src/sim/new-game.ts';
import {createMechanoidRaid,enableMechanoidRaids} from '../src/sim/mechanoid-raids.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {damageMechanoidWithBullet} from '../src/sim/mechanoid-impact.ts';
import {releaseStructureMelee} from '../src/sim/melee-state.ts';
import {startMechTrash582} from '../src/sim/mech-trash-582.ts';
import {applyPsychicLance417} from '../src/sim/psychic-lance-targets-417.ts';
import {cleanMapRemovedMechanical259} from '../src/sim/world-pawn-mechanical-259.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';
import type {MechanoidKind} from '../src/sim/mechanoid-definition.ts';
import type {Mechanoid} from '../src/sim/mechanoid-state.ts';
import {SCHEMA_VERSION,type Structure,type World} from '../src/sim/types.ts';

// A new crash-landed game (64 x 64): the colonists sealed in a steel room
// (neither visible nor reachable), one building of the colony outside it and
// a mechanoid raid of one mech on the far edge, already at the assault.
const setVersion=(x:World,v:number)=>{(x as {schemaVersion:number}).schemaVersion=v;};
function clearCell(w:World,x:number,z:number):void {
 w.tiles[z*w.width+x]={terrain:'grass'};
 w.resources=w.resources.filter(r=>r.x!==x||r.z!==z);
 w.piles=w.piles.filter(p=>p.owner.type!=='ground'||p.owner.x!==x||p.owner.z!==z);
 w.structures=w.structures.filter(s=>s.x!==x||s.z!==z);
}
function mechColony(version:number,kind:MechanoidKind='scyther'):{w:World;m:Mechanoid;target:Structure} {
 const w=createScenarioWorld(42,64,'crashlanded');setVersion(w,version);
 for(let x=6;x<=14;x++)for(let z=29;z<=35;z++)clearCell(w,x,z);
 w.pawns.filter(isColonist).forEach((p,i)=>{p.x=9+i;p.z=32;p.path=[];p.state='idle';delete p.motion;});
 for(let x=7;x<=13;x++)for(const z of [30,34])Object.assign(fixtureBuilding(w,'wall',x,z),{material:'steel' as const});
 for(let z=31;z<=33;z++)for(const x of [7,13])Object.assign(fixtureBuilding(w,'wall',x,z),{material:'steel' as const});
 for(let x=34;x<=39;x++)for(let z=22;z<=27;z++)clearCell(w,x,z);
 const target:Structure=Object.assign(fixtureBuilding(w,'table-square',36,24),{material:'wood' as const});
 // A faction registry, so the mechanoids are born in the mechanoid faction
 // (storyteller-fidelity-341's colony).
 const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
 const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:3,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
 if(!foreign.ok)throw Error(foreign.reason);
 const registry=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
 if(!registry.ok)throw Error(registry.reason);
 w.worldFactions=registry.registry;w.nextId=foreign.nextThingId;
 expect(enableMechanoidRaids(w)).toBe(true);
 let group:ReturnType<typeof createMechanoidRaid>=null;
 for(let z=20;z<w.height-8&&!group;z++)group=createMechanoidRaid(w,{budget:150,roster:[kind]},{rng:50},[{x:w.width-1,z}]);
 if(!group)throw Error('No mechanoid raid');
 const m=w.mechanoids!.find(x=>x.id===group!.members[0])!;
 // This small test map has no geographic campaign: the registry served the
 // birth only, and the mech keeps no faction instance (as a historical one).
 delete w.worldFactions;delete m.worldFaction259;
 // The group stages near its edge, then assaults.
 for(let i=0;i<1600&&group.phase!=='assault';i++)stepWorld(w);
 expect(group.phase).toBe('assault');
 if(version===SCHEMA_VERSION)expect(validateWorld(w)).toEqual([]);
 return {w,m,target};
}

test('582: an assaulting mechanoid trashes a colony building by melee, never by fire',()=>{
 const {w,m,target}=mechColony(SCHEMA_VERSION);
 let firstJob:string|undefined,resumed=false,held=0;
 for(let i=0;i<2000&&m.state!=='dead';i++){
  stepWorld(w);
  const job=m.trash582;
  if(job){
   held++;firstJob??=`${job.giver}:${job.targetId===target.id?'target':'other'}`;
   if(!job.due)expect(m.melee?.order).toMatchObject({targetId:job.targetId,structure:true});
   if(!resumed&&held>20){resumed=true;const copy=deserializeWorld(serializeWorld(w));stepWorld(w,60);stepWorld(copy,60);expect(serializeWorld(copy)).toBe(serializeWorld(w));}
  }
  if(i%100===0)expect(validateWorld(w)).toEqual([]);
  if(!w.structures.includes(target))break;
 }
 expect(firstJob).toBe('distant:target');
 expect(resumed).toBe(true);
 // Struck down by melee: no fire anywhere (Core gives mechanoids no ignite verb).
 expect(w.structures.includes(target)?target.damage??0:Infinity).toBeGreaterThan(0);
 expect(w.fires?.items.length??0).toBe(0);
 expect(validateWorld(w)).toEqual([]);
});

test('581: the same mechanoid never trashes',()=>{
 const {w,m,target}=mechColony(581);
 for(let i=0;i<600&&m.state!=='dead';i++){stepWorld(w);expect(m.trash582).toBeUndefined();}
 expect(target.damage).toBeUndefined();
});

test('582: a damage re-thinks the job at most every 180 ticks; the same think keeps it',()=>{
 const {w,m,target}=mechColony(SCHEMA_VERSION);
 for(let i=0;i<1500&&!m.trash582;i++)stepWorld(w);
 const job=m.trash582!;expect(job.targetId).toBe(target.id);
 const start=job.startCore;
 damageMechanoidWithBullet(w,m,{damage:5,part:'scyther-thorax'},w.tick*10,1);
 expect(m.trash582?.due).toBe(true);expect(m.melee?.order??null).toBeNull();
 expect(validateWorld(w)).toEqual([]);
 // A due job saves and reloads exactly.
 const copy=deserializeWorld(serializeWorld(w));stepWorld(w,30);stepWorld(copy,30);expect(serializeWorld(copy)).toBe(serializeWorld(w));
 // Thought again: nothing else to do, the same job (target, giver) is kept.
 expect(m.trash582?.due).toBeUndefined();expect(m.trash582?.startCore).toBe(start);
 const check=m.trash582!.damageCheckCore!;
 // A second damage within 180 ticks of the check does not re-think.
 if(w.tick*10<check+180){damageMechanoidWithBullet(w,m,{damage:5,part:'scyther-thorax'},w.tick*10,1);expect(m.trash582?.due).toBeUndefined();}
 expect(validateWorld(w)).toEqual([]);
});

test('582: a berserk mech or a lost target ends the job; validation guards the job',()=>{
 const {w,m,target}=mechColony(SCHEMA_VERSION);
 for(let i=0;i<1500&&!m.trash582;i++)stepWorld(w);
 expect(m.trash582).toBeDefined();
 // An older save of this world (job, order and strike recovery on the
 // building stripped) is admitted, walking or striking.
 const strikes=new Set<boolean>();
 for(let i=0;i<120&&m.trash582&&w.structures.includes(target);i++){
  stepWorld(w);strikes.add(!!m.melee?.strike);
  if(i%4===0)expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),581))).not.toThrow();
 }
 expect(strikes.has(true)).toBe(true);
 for(let i=0;i<1500&&!m.trash582;i++)stepWorld(w);
 expect(m.trash582).toBeDefined();
 // Leaving the map (a world pawn) drops the job.
 const left=deserializeWorld(serializeWorld(w)),lm=left.mechanoids!.find(x=>x.id===m.id)!;
 cleanMapRemovedMechanical259(lm,left.tick);expect(lm.trash582).toBeUndefined();
 // The target removed (uninstalled, launched): the job ends with its order.
 const copy=deserializeWorld(serializeWorld(w)),cm=copy.mechanoids!.find(x=>x.id===m.id)!;
 releaseStructureMelee(copy,cm.trash582!.targetId);
 expect(cm.trash582).toBeUndefined();expect(cm.melee?.order??null).toBeNull();
 // Validation: a job below 582, a job beside a ranged order, a due job holding its order.
 const bad=(edit:(x:World,mx:Mechanoid)=>void)=>{const x=deserializeWorld(serializeWorld(w)),mx=x.mechanoids!.find(y=>y.id===m.id)!;edit(x,mx);return validateWorld(x);};
 expect(bad((x)=>setVersion(x,581)).length).toBeGreaterThan(0);
 expect(bad((_,mx)=>{mx.trash582!.due=true;})).toContain('Invalid mechanoid trash job.');
 expect(bad((_,mx)=>{mx.trash582!.interval=449;})).toContain('Invalid or future mechanoid population.');
 expect(bad((x,mx)=>{const other=x.structures.find(s=>s.kind==='wall'&&s.id!==mx.trash582!.targetId)!;mx.trash582!.targetId=other.id;})).toContain('Invalid mechanoid trash job.');
 // Psychic berserk (the lance): Core's berserk mental state ends the job at
 // once, and the stunned berserk mech saves.
 applyPsychicLance417(w,m,false);
 expect(m.trash582).toBeUndefined();
 expect(validateWorld(w)).toEqual([]);
 stepWorld(w);expect(m.trash582).toBeUndefined();
 expect(validateWorld(w)).toEqual([]);
},120_000);

test('582: startMechTrash582 refuses a plant or a non-melee act',()=>{
 const {w,m,target}=mechColony(SCHEMA_VERSION);
 expect(()=>startMechTrash582(w,m,{targetId:target.id,giver:'close',act:'ignite',interval:450})).toThrow();
 expect(()=>startMechTrash582(w,m,{targetId:target.id,plant:true,giver:'close',act:'melee',interval:450})).toThrow();
});

// ---- Thrown frag grenades. The same sealed colony with a human raid of one
// raider; its weapon is changed into frag grenades (Grenadier_Destructive's
// gun) before the raid walks in. Prepared scenario, then real transitions.
import {createRaidGroup} from '../src/sim/raid-spawn.ts';
import {equippedWeapon} from '../src/sim/equipment-rules.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {structureMaxHp} from '../src/sim/thing-damage-rules.ts';
import {tacticalClaims} from '../src/sim/tactical-positions.ts';
import type {Pawn} from '../src/sim/types.ts';
function grenadierColony(shift:number,version:number=SCHEMA_VERSION):{w:World;raider:Pawn}|undefined {
 for(let seed=1;seed<=80;seed++){
  const w=createScenarioWorld(42,64,'crashlanded');(w as {schemaVersion:number}).schemaVersion=version;
  for(let x=6;x<=14;x++)for(let z=29;z<=35;z++)clearCell(w,x,z);
  w.pawns.filter(isColonist).forEach((p,i)=>{p.x=9+i;p.z=32;p.path=[];p.state='idle';delete p.motion;});
  for(let x=7;x<=13;x++)for(const z of [30,34])Object.assign(fixtureBuilding(w,'wall',x,z),{material:'steel' as const});
  for(let z=31;z<=33;z++)for(const x of [7,13])Object.assign(fixtureBuilding(w,'wall',x,z),{material:'steel' as const});
  for(let x=34;x<=39;x++)for(let z=22;z<=27;z++)clearCell(w,x,z);
  Object.assign(fixtureBuilding(w,'table-square',36,24),{material:'wood' as const});
  let group:ReturnType<typeof createRaidGroup>=null;
  for(let z=1;z<w.height-1&&!group;z++)group=createRaidGroup(w,{count:1,sites:[{x:w.width-1,z}],random:{rng:seed}});
  if(!group||group.stage330)continue;
  const raider=w.pawns.find(p=>p.id===group.members[0])!,weapon=equippedWeapon(w,raider);
  if(weapon)weapon.item='frag-grenades';else addMaterial(w,'weapon',1,{type:'equipment',pawnId:raider.id},'frag-grenades');
  if(equippedWeapon(w,raider)?.item!=='frag-grenades')continue;
  w.rng=(w.rng+shift)>>>0||1;
  if(version===SCHEMA_VERSION)expect(validateWorld(w)).toEqual([]);
  return {w,raider};
 }
}
function firstThrow():{w:World;raider:Pawn}{
 for(let k=0;k<24;k++){
  const c=grenadierColony(k);if(!c)continue;
  for(let i=0;i<400&&!c.raider.raid?.trash581;i++)stepWorld(c.w);
  if(c.raider.raid?.trash581?.act==='throw')return c;
 }
 throw Error('No grenade trash job');
}
const colonyHp=(w:World)=>w.structures.reduce((n,s)=>n+structureMaxHp(s)-(s.damage??0),0);

test('582: a raider holding frag grenades walks to a cast position and throws one at a colony building',()=>{
 const {w,raider}=firstThrow(),job=raider.raid!.trash581!,s=w.structures.find(x=>x.id===job.targetId)!;
 const hp=colonyHp(w),count=w.structures.length;
 let walked=false,warm=false,cooling=false,thrown=false,resumed=false,ended=false,overridden=false;
 for(let i=0;i<1500&&!ended;i++){
  stepWorld(w);
  const j=raider.raid?.trash581;
  if(j&&j.startCore===job.startCore){
   if(j.post){
    walked=true;expect((j.post.x-s.x)**2+(j.post.z-s.z)**2).toBeLessThanOrEqual(12.9**2);
    // The cast position is reserved against every other pawn's choice.
    const other=w.pawns.find(q=>q!==raider&&q.state!=='dead')!;
    expect(tacticalClaims(w,other).has(j.post.z*w.width+j.post.x)).toBe(true);
   }
   if(j.stanceCore!==undefined){
    expect(raider.x).toBe(j.post!.x);expect(raider.z).toBe(j.post!.z);expect(raider.melee?.order).toBeFalsy();expect(raider.shooting).toBeUndefined();
    if(j.cast)cooling=true;else warm=true;
    if(!resumed){resumed=true;const copy=deserializeWorld(serializeWorld(w));expect(copy).toEqual(w);stepWorld(w,2);stepWorld(copy,2);expect(serializeWorld(copy)).toBe(serializeWorld(w));}
    // Hurt during the warmup: CheckForJobOverride keeps the busy stance, so
    // the grenade still flies; the due think waits for the cooldown's end.
    if(!j.cast&&!overridden){
     overridden=true;const copy=deserializeWorld(serializeWorld(w)),cp=copy.pawns.find(q=>q.id===raider.id)!;
     cp.harmAt574=copy.tick*10;let cast=false;
     for(let k=0;k<80&&cp.raid?.trash581?.startCore===job.startCore;k++){stepWorld(copy);if(cp.raid?.trash581?.cast){cast=true;expect(cp.raid.trash581.due).toBe(true);}}
     expect(cast).toBe(true);expect(validateWorld(copy)).toEqual([]);
    }
   }
  }else if(thrown||cooling)ended=true;
  // The grenade flies (a projectile aimed at the building) or has already
  // burst (a bomb wave of the raider) by the end of the tick.
  if(w.projectiles?.some(q=>q.flight.launcherKey===`pawn:${raider.id}`&&q.flight.intendedKey===`structure:${s.id}`)||w.bombWaves?.some(b=>b.instigatorKey===`pawn:${raider.id}`))thrown=true;
  if(i%50===0)expect(validateWorld(w)).toEqual([]);
 }
 expect(walked).toBe(true);expect(warm).toBe(true);expect(thrown).toBe(true);expect(cooling).toBe(true);expect(ended).toBe(true);
 expect(validateWorld(w)).toEqual([]);
 // The explosions damage the colony as the raider goes on trashing.
 for(let i=0;i<1500&&colonyHp(w)===hp&&w.structures.length===count;i++)stepWorld(w);
 expect(colonyHp(w)<hp||w.structures.length<count).toBe(true);
});

test('582: the throw job is strict in a save; 581 raiders never throw',()=>{
 const {w,raider}=firstThrow();
 for(let i=0;i<1500&&raider.raid?.trash581?.stanceCore===undefined;i++)stepWorld(w);
 const job=raider.raid?.trash581;expect(job?.act).toBe('throw');expect(job?.stanceCore).toBeDefined();
 expect(validateWorld(w)).toEqual([]);
 const bad=(edit:(x:World,p:Pawn)=>void)=>{const x=deserializeWorld(serializeWorld(w)),p=x.pawns.find(q=>q.id===raider.id)!;edit(x,p);return validateWorld(x);};
 const invalid=['Invalid raider trash job.'];
 expect(bad((x,p)=>{p.raid!.trash581!.post={x:(p.x+1)%x.width,z:p.z};})).toEqual(expect.arrayContaining(invalid));
 expect(bad((_,p)=>{delete p.raid!.trash581!.post;})).toEqual(expect.arrayContaining(invalid));
 expect(bad((x,p)=>{p.raid!.trash581!.post={x:x.width,z:0};})).toEqual(expect.arrayContaining(invalid));
 expect(bad((_,p)=>{p.raid!.trash581!.act='melee';})).toEqual(expect.arrayContaining(invalid));
 // Below 582 the grenade is no building destroyer: no raider throws.
 for(let k=0;k<6;k++){
  const c=grenadierColony(k,581);if(!c)continue;
  for(let i=0;i<500;i++){stepWorld(c.w);expect(c.raider.raid?.trash581?.act).not.toBe('throw');}
 }
});
