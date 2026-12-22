import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {TERMITE_612,TERMITE_BODY_612,CENTIPEDE_BLASTER_612,CENTIPEDE_GUNNER_612,mechKindSchema612} from '../src/sim/mech-defenders-612.ts';
import {CENTIPEDE_BURNER_428} from '../src/sim/centipede-burner-428.ts';
import {mechanoidDefinition} from '../src/sim/mechanoid-definition.ts';
import {mechaAssessment,createMechaMedicalRecord} from '../src/sim/mechanoid-health.ts';
import {mechanoidMeleeTools} from '../src/sim/mechanoid-combat.ts';
import {validMechanoidShape} from '../src/sim/mechanoid-save.ts';
import {mechanoidRangedProfile,THUMP_EXPLOSION_612} from '../src/sim/mechanoid-ranged-profile.ts';
import {projectileProfile,rangedWeaponProfile} from '../src/sim/ranged-statistics.ts';
import {createBulletFlight} from '../src/sim/bullet-flight.ts';
import {registerWorldProjectile} from '../src/sim/projectile-system.ts';
import {validBombWaveShape} from '../src/sim/bomb-state.ts';
import {stepWorld,createWorld,applyCommand} from '../src/sim/engine.ts';
import {damageMechanoidWithBullet,delayMechanoidImpact} from '../src/sim/mechanoid-impact.ts';
import {advanceMechanoidCorpses} from '../src/sim/mechanoid-corpse.ts';
import {validateWorld,serializeWorld,deserializeWorld} from '../src/sim/serialization.ts';
import {chooseMechanoidComposition,validMechanoidComposition,mechMaxPawnCost} from '../src/sim/mechanoid-raid-composition.ts';
import {drawCrashedShipDefenders462} from '../src/sim/crashed-ship-runtime-462.ts';
import {MECH_BUTCHER_PRODUCTS} from '../src/sim/corpse-market-value.ts';
import {structureMaxHp} from '../src/sim/thing-damage-rules.ts';
import {mechanoidPartIndex} from '../src/sim/mechanoid-presentation.ts';
import {CENTIPEDE_BLASTER_VISUAL_PARTS,CENTIPEDE_GUNNER_VISUAL_PARTS,TERMITE_VISUAL_PARTS} from '../src/render/ranged-mech-geometry.ts';
import {coreMechanoidPart,importRwsMechanoids,RWS_MECH_KIND} from '../src/import/rimworld/convert-mechanoids.ts';
import {filterItemIds} from '../src/import/rimworld/colony-filters.ts';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {validateMechanoids} from '../src/sim/mechanoid-save.ts';
import type {MechanoidKind} from '../src/sim/mechanoid-definition.ts';
import type {Structure,World} from '../src/sim/types.ts';
import {medicalCamp} from './scenarios/health.ts';
import {fixtureMechanoid} from './scenarios/mechanoid-combat-v213.ts';
import {rangedMechanoidCamp,prepareRangedDecision} from './scenarios/ranged-mechanoid-v219.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

const fail=(errors:readonly string[])=>{if(errors.length)throw Error(errors.join(' | '));};
/** A ranged camp whose raid group is a roster Core's centipede maker draws:
 * at 1922 points the cap reaches 400 and four centipedes leave 322. */
function centipedeCamp(kind:'centipede-blaster'|'centipede-gunner'){
 const {w,m,victim}=rangedMechanoidCamp(kind);
 const others=[0,1,2].map(i=>{const o=fixtureMechanoid(w,2,4+i*3);o.mechKind='centipede-burner';o.raid={group:1,goal:null};return o;});
 w.raids!.mechActive!.members=[m.id,...others.map(o=>o.id)];
 w.raids!.mechActive!.composition={budget:1922,roster:[kind,'centipede-burner','centipede-burner','centipede-burner']};
 return {w,m,victim};
}

describe('schema 612 centipede blaster, centipede gunner and termite',()=>{
 it('reads Core race, body and weapon values',()=>{
  for(const def of [CENTIPEDE_BLASTER_612,CENTIPEDE_GUNNER_612])
   expect(def).toMatchObject({bodySize:3,healthScale:4.32,moveSpeed:1.9,mass:180,combatPower:400,psychicSensitivity:.75,armor:{sharp:.72,blunt:.22,heat:2},headPart:CENTIPEDE_BURNER_428.headPart});
  expect(mechanoidDefinition('termite')).toBe(TERMITE_612);
  expect(TERMITE_612).toMatchObject({bodySize:1.6,healthScale:2.16,moveSpeed:2.1,mass:96,combatPower:110,armor:{sharp:.56,blunt:.22,heat:2}});
  // MechanicalTermite pre-order, HP × 2.16 rounded up through float32.
  expect(TERMITE_BODY_612.map(p=>[p.id.slice(8),p.parent?.slice(8)??null,p.hp])).toEqual([
   ['thorax',null,109],['head','thorax',65],['brain','head',22],['left-sight-sensor','head',22],['right-sight-sensor','head',22],
   ['left-hearing-sensor','head',22],['right-hearing-sensor','head',22],['smell-sensor','head',22],['ring-2','thorax',87],['reactor','ring-2',44],
   ['ring-3','ring-2',76],['fluid-reprocessor','ring-3',33]]);
  expect(mechanoidRangedProfile('centipede-blaster')).toMatchObject({damage:15,armorPenetration:.225,range:26.9,warmupCoreTicks:75,cooldownCoreTicks:444,projectileTilesPerCoreTick:.9,burst:{shots:24,ticksBetween:5}});
  expect(mechanoidRangedProfile('centipede-gunner')).toMatchObject({damage:10,armorPenetration:.15,range:30.9,warmupCoreTicks:150,cooldownCoreTicks:90,projectileTilesPerCoreTick:.7,burst:{shots:25,ticksBetween:5}});
  expect(mechanoidRangedProfile('termite')).toMatchObject({damage:9,armorPenetration:0,range:24.9,warmupCoreTicks:60,cooldownCoreTicks:240,projectileTilesPerCoreTick:.5});
  expect(mechanoidRangedProfile('termite')!.burst).toBeUndefined();
  expect(THUMP_EXPLOSION_612).toMatchObject({radius:1.9,damage:9,forcedMissRadius:1.9,buildingImpassable:15,buildingPassable:7.5,plant:4});
  for(const gun of ['heavy-charge-blaster','mech-minigun','thump-cannon'] as const){
   expect(projectileProfile(gun,'normal')).toBeDefined();expect(projectileProfile(gun,'good')).toBeUndefined();expect(rangedWeaponProfile(gun,'normal')).toBeUndefined();
  }
  expect(MECH_BUTCHER_PRODUCTS.termite).toEqual([{item:'steel',count:30},{item:'plasteel',count:10}]);
  expect(MECH_BUTCHER_PRODUCTS['centipede-gunner']).toEqual(MECH_BUTCHER_PRODUCTS['centipede-burner']);
  expect(['scyther','lancer','pikeman','centipede-burner','centipede-blaster','termite'].map(mechKindSchema612)).toEqual([194,197,197,428,612,612]);
 });
 it('walks on two of three termite rings and keeps the head and the thump cannon barrel tools',()=>{
  const h=createMechaMedicalRecord(0,'termite'),owner={mechKind:'termite' as const,health:h};
  expect(mechaAssessment(owner).capacities).toMatchObject({moving:1,manipulation:1,breathing:1,bloodFiltration:1});
  h.missing=[{part:'termite-ring-3',bornAt:0}];
  const lame=mechaAssessment(owner);expect(lame.capacities.moving).toBeGreaterThan(0);expect(lame.capacities.moving).toBeLessThan(1);expect(lame.capacities.bloodFiltration).toBe(0);
  const w=medicalCamp(),m=fixtureMechanoid(w,5,5);m.mechKind='termite';
  const tools=mechanoidMeleeTools(m);
  expect(tools.map(t=>t.id).sort()).toEqual(['barrel','barrel-poke','head']);
  expect(tools.find(t=>t.id==='head')).toMatchObject({damage:17,cooldownCore:156});
  expect(tools.find(t=>t.id==='barrel-poke')).toMatchObject({damage:9,kind:'poke',cooldownCore:156});
  m.mechKind='centipede-gunner';expect(mechanoidMeleeTools(m).map(t=>t.id).sort()).toEqual(['barrel','head']);
  for(const kind of ['centipede-blaster','centipede-gunner','termite'] as const){m.mechKind=kind;
   expect(validMechanoidShape(m,611,w.tick,undefined,w.tick*10)).toBe(false);expect(validMechanoidShape(m,612,w.tick,undefined,w.tick*10)).toBe(true);}
 });
 it.each(['centipede-blaster','centipede-gunner'] as const)('%s fires its whole Core burst, then the full cooldown, and replays exactly',kind=>{
  const {w,m,victim}=centipedeCamp(kind),profile=mechanoidRangedProfile(kind)!;
  fail(validateWorld(w));
  prepareRangedDecision(w,m,0);
  expect(m.ranged?.stance).toMatchObject({phase:'warmup',remainingCore:profile.warmupCoreTicks});
  const copy=deserializeWorld(serializeWorld(w)),seen=new Map<number,number>();
  const record=()=>{for(const p of w.projectiles??[])if(p.flight.launcherKey===`mech:${m.id}`&&!seen.has(p.id))seen.set(p.id,p.emittedAtCore);};
  let burstSeen=false;
  for(let i=0;i<60&&m.ranged?.stance?.phase!=='cooldown';i++){
   stepWorld(w);stepWorld(copy);expect(copy).toEqual(w);fail(validateWorld(w));record();
   const stance=m.ranged?.stance;if(stance?.phase==='burst'){burstSeen=true;expect(stance.shotsLeft).toBeLessThan(profile.burst!.shots);}
  }
  for(let i=0;i<3;i++){stepWorld(w);stepWorld(copy);record();}
  expect(burstSeen).toBe(true);
  const times=[...seen.values()].sort((a,b)=>a-b);
  // Core TryCastNextBurstShot: a dead target ends the burst at once (the
  // blaster kills here); a living one takes every shot (the gunner's).
  if(victim.state==='dead')expect(times.length).toBeLessThan(profile.burst!.shots);
  else expect(times).toHaveLength(profile.burst!.shots);
  expect(kind==='centipede-blaster'?victim.state==='dead':victim.state!=='dead').toBe(true);
  // Core: the first gap is one tick shorter, then TicksBetweenBurstShots.
  expect(times.slice(1).map((t,i)=>t-times[i]!)).toEqual([4,...Array(times.length-2).fill(5)]);
  expect(seen.size&&[...w.projectiles??[]].every(p=>p.weaponItem!==undefined)).toBe(true);
  // The full cooldown starts with the last shot, or at the next shot's tick
  // when that one finds its target dead.
  const last=times.at(-1)!+(victim.state==='dead'?profile.burst!.ticksBetween:0);
  expect(m.ranged?.stance).toMatchObject({phase:'cooldown',startedAtCore:last});
  fail(validateWorld(w));expect(deserializeWorld(serializeWorld(w))).toEqual(w);
 });
 it('rejects a burst stance below 612 and a shot count beyond the gun',()=>{
  const {w,m}=centipedeCamp('centipede-blaster');prepareRangedDecision(w,m,0);
  for(let i=0;i<20&&m.ranged?.stance?.phase!=='burst';i++)stepWorld(w);
  expect(m.ranged?.stance?.phase).toBe('burst');fail(validateWorld(w));
  const broken=structuredClone(w);(broken.mechanoids!.find(x=>x.id===m.id)!.ranged!.stance as {shotsLeft:number}).shotsLeft=24;
  expect(validateWorld(broken).length).toBeGreaterThan(0);
  const raw=JSON.parse(serializeWorld(w)) as {schemaVersion:number};raw.schemaVersion=611;
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
 });
 it('draws the new defenders through the Core group makers of raids and crashed ship parts',()=>{
  const kinds=new Set<MechanoidKind>();
  for(let seed=1;seed<12000;seed++){
   const rng=(Math.imul(seed,2654435761)>>>0)||1,budget=200+(seed*37)%5000,result=chooseMechanoidComposition(budget,{rng},true,612);
   // Core keeps only the makers this budget can pay: a mechanoid raid always comes.
   if(!result)throw Error(`no group at ${budget} points`);
   for(const k of result.roster)kinds.add(k);
   expect(validMechanoidComposition(result,true,612)).toBe(true);
   const cap=mechMaxPawnCost(budget);expect(result.roster.every(k=>mechanoidDefinition(k).combatPower<=cap)).toBe(true);
   if(result.roster.some(k=>k==='centipede-blaster'||k==='centipede-gunner'||k==='termite'||k==='centipede-burner'))expect(validMechanoidComposition(result,true,611)).toBe(false);
   const old=chooseMechanoidComposition(budget,{rng},true,611);
   if(old)expect(old.roster.every(k=>k==='scyther'||k==='pikeman'||k==='lancer')).toBe(true);
  }
  for(const kind of ['centipede-blaster','centipede-gunner','centipede-burner','termite','pikeman','lancer','scyther'] as const)expect(kinds.has(kind),kind).toBe(true);
  // A centipede maker below 1922 points has no option under the cap: it is not drawn.
  expect(validMechanoidComposition({budget:1500,roster:['centipede-blaster']},true,612)).toBe(false);
  expect(validMechanoidComposition({budget:110,roster:['termite']},true,612)).toBe(true);
  expect(validMechanoidComposition({budget:110,roster:['termite']},true,611)).toBe(false);
  const draws=()=>{const values=[.94,.2];return ()=>values.shift()??.2;};
  expect(drawCrashedShipDefenders462(10000,draws(),611)?.unrepresented).toBe('Mech_CentipedeBlaster');
  const group=drawCrashedShipDefenders462(10000,draws(),612)!;
  expect(group.unrepresented).toBeUndefined();expect(group.roster).toContain('centipede-blaster');
  expect(group.roster.every(k=>['centipede-blaster','centipede-gunner','centipede-burner'].includes(k))).toBe(true);
 });
 it('lands a thump shell that crushes a pawn and takes Core Thump ×15 from an impassable wall',()=>{
  const w=medicalCamp(),victim=w.pawns[0]!,m=fixtureMechanoid(w,5,12);m.mechKind='termite';
  Object.assign(victim,{x:14,z:12,hostilityResponse:'ignore'});w.resources=[];w.structures=[];w.jobs=[];
  const wall:Structure={id:w.nextId++,kind:'wall',x:15,z:12,orientation:0,footprint:'standard',material:'steel'};w.structures.push(wall);
  const flight=createBulletFlight({launcherKey:`mech:${m.id}`,equipmentKey:null,intendedKey:`pawn:${victim.id}`,usedKey:`pawn:${victim.id}`,flags:1,preventFriendlyFire:false,origin:{x:m.x+.5,z:m.z+.5},destination:{x:victim.x+.5,z:victim.z+.5},speedPerCoreTick:.5});
  registerWorldProjectile(w,flight,'normal',{friendlyPawnIds:[],friendlyFireFactor:1},w.rng,w.tick*10,'thump-cannon');
  fail(validateWorld(w));expect(deserializeWorld(serializeWorld(w))).toEqual(w);
  for(let n=0;n<10&&!w.bombWaves?.some(b=>b.thump612);n++)stepWorld(w);
  const wave=w.bombWaves?.find(b=>b.thump612)!;expect(wave).toBeDefined();
  expect(validBombWaveShape(wave,611)).toBe(false);expect(validBombWaveShape(wave,612)).toBe(true);
  expect(wave.instigatorKey).toBe(`mech:${m.id}`);fail(validateWorld(w));expect(deserializeWorld(serializeWorld(w))).toEqual(w);
  for(let n=0;n<10&&w.bombWaves?.length;n++)stepWorld(w);
  const max=structureMaxHp(wall);expect(max).toBeGreaterThan(135);
  expect(w.structures.find(s=>s.id===wall.id)?.damage).toBe(THUMP_EXPLOSION_612.damage*THUMP_EXPLOSION_612.buildingImpassable);
  expect(victim.health?.injuries.some(i=>i.kind==='crush'||i.kind==='crack')).toBe(true);
  expect(victim.health?.injuries.some(i=>i.kind==='shredded')).toBe(false);
  fail(validateWorld(w));expect(deserializeWorld(serializeWorld(w))).toEqual(w);
 });
 it('imports the three Core races, their bodies and their corpse filters',()=>{
  expect(RWS_MECH_KIND).toMatchObject({Mech_CentipedeBlaster:'centipede-blaster',Mech_CentipedeGunner:'centipede-gunner',Mech_Termite:'termite'});
  for(const [index,suffix] of [[0,'thorax'],[2,'brain'],[5,'left-hearing-sensor'],[8,'ring-2'],[10,'ring-3'],[11,'fluid-reprocessor']] as const)
   expect(coreMechanoidPart('termite','MechanicalTermite',index)).toBe(`termite-${suffix}`);
  expect(coreMechanoidPart('centipede-gunner','MechanicalCentipede',9)).toBe('centipede-burner-reactor');
  expect(coreMechanoidPart('termite','MechanicalCentipede',0)).toBeUndefined();
  expect(filterItemIds('Corpse_Mech_Termite')).toEqual(['termite-corpse']);
  expect(filterItemIds('Corpse_Mech_CentipedeBlaster')).toEqual(['centipede-blaster-corpse']);
  expect(filterItemIds('Corpse_Mech_CentipedeBurner')).toEqual(['centipede-burner-corpse']);
  const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'),save=readRwsSave(fixture),w=createWorld(17,20,20);
  w.pawns=[];w.structures=[];w.worldMaps={nextLordId:9} as World['worldMaps'];
  const ctx=new ImportContext(save,save.maps[0]!,w,new ImportNotes(),true);
  const thing=(def:string,id:string,extra:string,pos:string)=>readThing(parseXml(`<thing Class="Pawn"><def>${def}</def><id>${id}</id><pos>${pos}</pos>${extra}</thing>`));
  ctx.map.things.push(thing('Mech_CentipedeBlaster','Blaster1','','(4, 0, 4)'),thing('Mech_CentipedeGunner','Gunner1','','(8, 0, 4)'),
   thing('Mech_Termite','Termite1',`<healthTracker><healthState>Mobile</healthState><hediffSet><hediffs>
   <li Class="Hediff_Injury"><def>Crush</def><part><body>MechanicalTermite</body><index>8</index></part><severity>4</severity></li>
   </hediffs></hediffSet></healthTracker>`,'(12, 0, 4)'));
  for(const x of [4,8,12])w.tiles[15*20+x]={terrain:'soil-natural'};
  importRwsMechanoids(ctx);
  expect(w.mechanoids?.map(m=>m.mechKind)).toEqual(['centipede-blaster','centipede-gunner','termite']);
  expect(w.mechanoids![2]!.health?.injuries).toMatchObject([{part:'termite-ring-2',kind:'crush'}]);
  fail(validateMechanoids(w));
 });
 it('saves the new actors and corpses, and strips them below 612',()=>{
  const w=medicalCamp();
  for(const [i,kind] of (['centipede-blaster','centipede-gunner','termite'] as const).entries()){const m=fixtureMechanoid(w,4+i*4,20);m.mechKind=kind;}
  fail(validateWorld(w));
  const save=serializeWorld(w);expect(deserializeWorld(save)).toEqual(w);
  const raw=JSON.parse(save) as {schemaVersion:number};raw.schemaVersion=611;
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  const old=deserializeWorld(asOldSchema(save,611));
  expect(old.mechanoids?.some(m=>m.mechKind==='termite'||m.mechKind==='centipede-blaster'||m.mechKind==='centipede-gunner')??false).toBe(false);
 });
 it('leaves a termite corpse that the colony smashes into 30 steel and 10 plasteel',()=>{
  const w=medicalCamp(),p=w.pawns[0]!;p.x=12;p.z=15;delete p.background;
  p.priorities.craft=1;p.skills.crafting={level:10,xp:0,dailyXp:0,passion:1};
  const m=fixtureMechanoid(w,15,16);m.mechKind='termite';
  damageMechanoidWithBullet(w,m,{damage:100,part:'termite-brain'},w.tick*10,3);advanceMechanoidCorpses(w);
  expect(w.piles.find(q=>q.id===m.id)?.item).toBe('termite-corpse');
  fail(validateWorld(w));const save=serializeWorld(w);expect(deserializeWorld(save)).toEqual(w);
  expect(deserializeWorld(asOldSchema(save,611)).piles.some(q=>q.item==='termite-corpse')).toBe(false);
  expect(applyCommand(w,{type:'designate',kind:'crafting-spot',x:16,z:16}).ok).toBe(true);
  const station=w.structures.find(s=>s.kind==='crafting-spot')!;
  expect(applyCommand(w,{type:'bill-add',structureId:station.id,recipe:'smash-mechanoid'}).ok).toBe(true);
  station.bills![0]!.destination='drop';
  for(let n=0;n<800&&!w.mechSalvage;n++)stepWorld(w);
  expect(w.mechSalvage).toEqual({completed:1,steel:30,heavyCompleted428:1,plasteel428:10});
  fail(validateWorld(w));expect(deserializeWorld(serializeWorld(w))).toEqual(w);
 });
 it('leaves a slag chunk beside a dead centipede half of the time',()=>{
  let dropped=0,clean=0;
  for(let seed=1;seed<=12;seed++){
   const w=medicalCamp();w.rng=(Math.imul(seed,2654435761)>>>0)||1;
   const m=fixtureMechanoid(w,15,16);m.mechKind=seed%2?'centipede-blaster':'centipede-gunner';
   damageMechanoidWithBullet(w,m,{damage:100,part:'centipede-burner-brain'},w.tick*10,3);
   const before=w.piles.filter(q=>q.item==='slag-steel-chunk').length;advanceMechanoidCorpses(w);
   const slag=w.piles.filter(q=>q.item==='slag-steel-chunk');
   expect(w.piles.find(q=>q.id===m.id)?.owner).toEqual({type:'ground',x:15,z:16});
   if(slag.length>before){dropped++;const q=slag.at(-1)!.owner as {x:number;z:number};expect(Math.max(Math.abs(q.x-15),Math.abs(q.z-16))).toBe(1);}else clean++;
   fail(validateWorld(w));
  }
  expect(dropped).toBeGreaterThan(0);expect(clean).toBeGreaterThan(0);
 });
 it('loses the rest of a burst to a stun, then aims again after the gap',()=>{
  const {w,m}=centipedeCamp('centipede-gunner');prepareRangedDecision(w,m,0);
  for(let i=0;i<30&&m.ranged?.stance?.phase!=='burst';i++)stepWorld(w);
  const stance=m.ranged!.stance as {phase:string;shotsLeft:number;remainingCore:number};expect(stance.phase).toBe('burst');
  const fired=(w.projectiles??[]).length,core=w.tick*10;
  delayMechanoidImpact(w,m,core,true);expect(m.stun?.untilCore).toBe(core+120);
  stepWorld(w);fail(validateWorld(w));
  expect(m.ranged?.stance).toMatchObject({phase:'burst',shotsLeft:0});
  for(let i=0;i<14;i++)stepWorld(w);
  expect(m.ranged?.stance?.phase).toBe('warmup');
  expect((w.projectiles??[]).filter(p=>p.emittedAtCore>core).length).toBe(0);expect(fired).toBeGreaterThan(0);
  fail(validateWorld(w));expect(deserializeWorld(serializeWorld(w))).toEqual(w);
 });
 it('draws each new race with its own rig and maps every box to a body part',()=>{
  for(const [kind,parts] of [['centipede-blaster',CENTIPEDE_BLASTER_VISUAL_PARTS],['centipede-gunner',CENTIPEDE_GUNNER_VISUAL_PARTS],['termite',TERMITE_VISUAL_PARTS]] as const){
   expect(parts.length).toBeLessThanOrEqual(20);
   for(const part of parts)expect(mechanoidPartIndex(kind,part.part),`${kind} ${part.part}`).toBeGreaterThanOrEqual(0);
  }
 });
});
