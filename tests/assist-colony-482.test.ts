import {expect,test} from 'vitest';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createAssistGroup482} from '../src/sim/assist-colony-482.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {captureStandability} from '../src/sim/furniture-travel.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {HEAT_UNIT} from '../src/sim/heat-severity.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {validHumanAgeForPawn256,validNativeHumanField256} from '../src/sim/native-human-identity-256.ts';
import {appendPileEntries} from '../src/sim/pile-identity-directory.ts';
import {makeRaider,raidRoleWeapon} from '../src/sim/raid-spawn.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {createStartingCandidateRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {asOldSchema,withHistoricalVersion,withoutSleepClamor545} from './scenarios/old-schema.ts';

const drain=<T,>(iter:Generator<unknown,T,void>):T=>{let s=iter.next();while(!s.done)s=iter.next();return s.value;};

/** These late schemas change only the number. Compare with the input bytes
 * under the new header so the expected value doesn't replay the whole chain. */
function fromHistorical(json:string){
  const world=deserializeWorld(json);
  expect(serializeWorld(world)).toBe(withHistoricalVersion(JSON.parse(json),SCHEMA_VERSION));
  return world;
}

test('allied fighters fight with a separate Lord and preserve an original and his goods through actual withdrawal',()=>{
  const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
  const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Secours'}));
  const geography=captureGeneratedGeography256(draft),scenario='naked-brutality';
  const startingParty=startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017),scenario);
  const w=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario,startingParty},{shrines750:ACTUAL_SHRINES_750_256}));
  stepWorld(w,35);
  const registry=w.worldFactions!,ally=registry.factions.find(f=>f.def==='OutlanderCivil')!,pirate=registry.factions.find(f=>f.def==='Pirate')!;
  const relation=registry.relations.find(r=>r.aId===Math.min(ally.id,registry.playerFactionId)&&r.bId===Math.max(ally.id,registry.playerFactionId))!;
  relation.kind='ally';relation.goodwill=75;
  const base=asOldSchema(withoutSleepClamor545(serializeWorld(w)),481);
  const historical=JSON.parse(base) as typeof w;
  const bornLeader=registry.leaders.find(l=>l.pawn.nativeHuman?.startingName496)?.pawn;
  expect(bornLeader).toBeDefined();
  const historicalLeader=historical.worldFactions!.leaders.find(l=>l.pawn.id===bornLeader!.id)!.pawn;
  expect(validNativeHumanField256(bornLeader,481)).toBe(false);
  expect(validHumanAgeForPawn256(bornLeader,481)).toBe(false);
  expect(validNativeHumanField256(historicalLeader,481)).toBe(true);
  expect(validHumanAgeForPawn256(historicalLeader,481)).toBe(true);
  expect(historicalLeader.age).toEqual(bornLeader!.age);
  fromHistorical(base);

  const agenda=structuredClone(w.raids);
  expect(createAssistGroup482(w,ally.id,215,()=>.25,'natural')).toBe(true);
  const owner=w.assistColony482!.groups[0]!,member=w.pawns.find(p=>p.id===owner.members[0])!;
  expect(owner.members.length).toBeGreaterThan(1);
  expect(member).toMatchObject({assist482:owner.id,faction:'outlanders',worldAffiliation259:{factionId:ally.id}});
  expect(w.raids).toEqual(agenda);
  expect(member.visitor).toBeUndefined();expect(member.raid).toBeUndefined();
  expect(()=>deserializeWorld(asOldSchema(withoutSleepClamor545(serializeWorld(w)),481))).toThrow(/Invalid version481 save/);
  const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
  const checkpoint=structuredClone(encoder.encode(w,0,0));
  expect(decoder.adopt(checkpoint).status).toBe('applied');

  // Prepared opponent with a real Core-style combat body. Factions, attack
  // orders, melee contact and impact all go through the ordinary simulation.
  const stand=captureStandability(w);
  const spot=[{x:member.x+1,z:member.z},{x:member.x-1,z:member.z},{x:member.x,z:member.z+1},{x:member.x,z:member.z-1}]
    .find(c=>stand(c)&&!w.pawns.some(p=>p.x===c.x&&p.z===c.z))!;
  expect(spot).toBeDefined();
  const born=makeRaider(w,{groupId:1,index:0,pawnId:w.nextId,nextId:w.nextId+1,cell:spot,factionId:pirate.id,tribe:false,weapon:undefined,exiting:false,kind:'drifter'})!;
  delete born.pawn.raid;
  w.pawns.push(born.pawn);appendPileEntries(w.piles,...born.piles);w.nextId=born.nextId;refreshStock(w);
  const before=serializeWorld(w),copy=deserializeWorld(before);
  let played=0;
  while(played<150&&!born.pawn.health?.injuries.length){stepWorld(w);played++;}
  expect(born.pawn.health?.injuries.length).toBeGreaterThan(0);
  stepWorld(copy,played);expect(serializeWorld(copy)).toBe(serializeWorld(w));
  expect(decoder.adopt(structuredClone(encoder.encode(w,0,0))).status).toBe('applied');

  // The clinical input is prepared. The Lord chooses the departure, walks
  // and transfers its actual member through the campaign WorldPawns pass.
  const retreating=w.pawns.find(p=>p.assist482===owner.id&&p.state!=='dead'&&p.state!=='downed')!;
  expect(retreating).toBeDefined();
  retreating.health??=createMedicalRecord(w.tick);retreating.health.heatstroke=Math.round(.22*HEAT_UNIT);
  const clothing=w.piles.find(p=>p.owner.type==='apparel'&&p.owner.pawnId===retreating.id)!;
  expect(clothing).toBeDefined();
  for(let i=0;i<450&&w.pawns.includes(retreating);i++)stepWorld(w);
  const moved=w.worldPawns!.owners.find(row=>row.actor===retreating);
  expect(moved).toMatchObject({entryKind261:'map-exit',factionId:ally.id});
  expect(moved?.items).toContain(clothing);
  expect(retreating.assist482).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
  expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));

  // The travelling originals keep the existing policy. Prepare a distinct
  // default for the new foreign cohort, without altering any person's choice.
  expect(applyCommand(w,{type:'food-policy-create',name:'Régime provisoire des renforts'})).toEqual({ok:true});
  w.foodPolicies.unshift(w.foodPolicies.pop()!);
  const beforeRadio=serializeWorld(w);
  fromHistorical(asOldSchema(withoutSleepClamor545(beforeRadio),489));
  const oldOutlander=deserializeWorld(asOldSchema(withoutSleepClamor545(beforeRadio),491));
  Object.assign(oldOutlander,{schemaVersion:491});
  expect(createAssistGroup482(oldOutlander,ally.id,215,()=>.25,'radio')).toBe(true);
  const oldOutlanderPods=oldOutlander.assistColony482!.groups.find(group=>group.origin==='radio')!;
  expect(oldOutlanderPods.prepared490?.length).toBe(oldOutlanderPods.roster!.roster.length);
  for(const [index,row] of oldOutlanderPods.prepared490!.entries()){
    expect(row.items.find(item=>item.kind==='weapon')?.item).toBe(raidRoleWeapon(oldOutlanderPods.roster!.roster[index]!,{world:oldOutlander,pawnId:row.pawn.id}));
  }
  const historicalRadio=asOldSchema(JSON.stringify(oldOutlander),491);
  fromHistorical(historicalRadio);
  expect(createAssistGroup482(w,ally.id,215,()=>.25,'radio')).toBe(true);
  const sent=w.assistColony482!.groups.find(group=>group.origin==='radio')!;
  let gunRequests=0;
  for(const [index,row] of sent.prepared490!.entries()){
    const kind=sent.roster!.roster[index]!,weapon=row.items.find(item=>item.kind==='weapon');
    if(kind==='town-councilman'){
      expect(weapon?.item).toMatch(/^(revolver|autopistol)$/);gunRequests++;
    }else if(kind==='town-guard'){
      expect(weapon?.item).toMatch(/^(revolver|autopistol|machine-pistol|bolt-action-rifle|pump-shotgun|incendiary-launcher|heavy-smg)$/);gunRequests++;
    }
    if(weapon)expect(weapon.owner).toEqual({type:'equipment',pawnId:row.pawn.id});
  }
  expect(gunRequests).toBeGreaterThan(0);
  const prepared=sent.prepared490?.find(row=>row.items.some(item=>item.kind==='food'));
  expect(prepared).toBeDefined();
  const original=prepared!.pawn,food=prepared!.items.find(item=>item.kind==='food')!;
  expect(w.pawns).not.toContain(original);expect(w.piles).not.toContain(food);
  expect(food.owner).toEqual({type:'inventory',pawnId:original.id});
  const retiringPolicy=original.foodPolicyId,replacement=w.foodPolicies.find(policy=>policy.id!==retiringPolicy)!;
  expect(applyCommand(w,{type:'food-policy-delete',policyId:retiringPolicy})).toEqual({ok:true});
  expect(original.foodPolicyId).toBe(replacement.id);
  const held=serializeWorld(w),reloaded=deserializeWorld(held);
  expect(serializeWorld(reloaded)).toBe(held);
  expect(()=>deserializeWorld(asOldSchema(held,489))).toThrow(/Invalid version489 save/);
  for(let i=0;i<60&&!w.pawns.includes(original);i++){stepWorld(w);stepWorld(reloaded);}
  expect(w.pawns).toContain(original);expect(w.piles).toContain(food);
  expect(serializeWorld(reloaded)).toBe(serializeWorld(w));

  const tribe=registry.factions.find(f=>f.def==='TribeCivil')!;
  const tribalRelation=registry.relations.find(r=>r.aId===Math.min(tribe.id,registry.playerFactionId)&&r.bId===Math.max(tribe.id,registry.playerFactionId))!;
  tribalRelation.kind='ally';tribalRelation.goodwill=75;
  // The historical policy keeps its original catalogue. New metallic
  // helmet filter choices are projected out before the number-only migration.
  const preTribal=serializeWorld(w),oldTribal=fromHistorical(asOldSchema(withoutSleepClamor545(preTribal),490));
  Object.assign(oldTribal,{schemaVersion:490});
  expect(createAssistGroup482(oldTribal,tribe.id,350,()=>.25,'radio')).toBe(true);
  const oldGroup=oldTribal.assistColony482!.groups.find(g=>g.factionId===tribe.id)!;
  expect(oldGroup.prepared490?.length).toBe(oldGroup.roster!.roster.length);
  for(const [index,row] of oldGroup.prepared490!.entries()){
    const expected=raidRoleWeapon(oldGroup.roster!.roster[index]!,{world:oldTribal,pawnId:row.pawn.id});
    expect(row.items.find(item=>item.kind==='weapon')?.item).toBe(expected);
  }
  const historicalTribal=asOldSchema(JSON.stringify(oldTribal),490);
  fromHistorical(historicalTribal);
  const oldEquipment=oldGroup.prepared490!.flatMap(row=>row.items).find(item=>item.kind==='weapon')!;
  expect(oldEquipment).toBeDefined();oldEquipment.quantity=2;
  expect(()=>deserializeWorld(asOldSchema(JSON.stringify(oldTribal),490))).toThrow(/Invalid version490 save/);

  expect(createAssistGroup482(w,tribe.id,350,()=>.25,'radio')).toBe(true);
  const tribal=w.assistColony482!.groups.find(g=>g.factionId===tribe.id)!;
  const pools=new Map<string,RegExp>([
    ['tribal-warrior',/^(steel|wood)-ikwa$/],['tribal-archer',/^short-bow$/],['tribal-hunter',/^recurve-bow$/],
    ['tribal-heavy-archer',/^(pila|greatbow)$/],['tribal-berserker',/^(steel|wood)-spear$/],
    ['tribal-chief-ranged',/^greatbow$/],['tribal-chief-melee',/^(steel|wood|plasteel|uranium|silver)-(spear|longsword)$/],
  ]);
  expect(tribal.prepared490?.length).toBe(tribal.roster!.roster.length);
  let equipped=0;
  for(const [index,row] of tribal.prepared490!.entries()){
    const kind=tribal.roster!.roster[index]!,pool=pools.get(kind),weapon=row.items.find(item=>item.kind==='weapon');
    if(pool&&weapon){expect(weapon.item).toMatch(pool);expect(weapon.owner).toEqual({type:'equipment',pawnId:row.pawn.id});equipped++;}
  }
  expect(equipped).toBeGreaterThan(0);
  expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
  // This journey validates every intermediate schema of several full-map saves.
},330_000);
