import {expect,test} from 'vitest';
import {combatTargetKey} from '../src/sim/combat-target.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {captureHumanOwners} from '../src/sim/human-owners.ts';
import {campaignLivingObservers} from '../src/sim/campaign-people.ts';
import {commitSpikeTrapImpact,planSpikeTrapImpact} from '../src/sim/spike-trap-impact.ts';
import {spikeTrapImpactProjection} from '../src/sim/spike-trap-impact-projection.ts';
import {deserializeCampaign,serializeCampaign,validateWorld} from '../src/sim/serialization.ts';
import {flushRegisteredMap,registeredMap,registeredMapId} from '../src/sim/world-map-context.ts';
import {campaignAuthority} from '../src/sim/secondary-site-context.ts';
import {preparedMap,registryCamp} from './helpers/world-maps-v255.ts';

/** Declared fixture: a home map and a second registered map holding one
 * colonist, as on the escape ship site. Nothing here is a played arrival. */
function secondaryCamp(){
 const root=registryCamp(),map=preparedMap(root),home=registeredMap(root,root.worldMaps!.rootMapId!)!;
 return {root,map,home,person:map.pawns[0]!};
}

test('a spike trap on a secondary map hurts its victim without a campaign ownership crash',()=>{
 const {root,map,person}=secondaryCamp();
 // The local view and the campaign registry agree before the trap fires.
 expect(()=>captureHumanOwners(map)).not.toThrow();
 const before=person.health,plan=planSpikeTrapImpact(map,combatTargetKey(person),'wood',effectiveCore297(map));
 expect(plan).toBeDefined();
 expect(person.health).toBe(before);
 expect(commitSpikeTrapImpact(map,plan!)).toBe(true);
 expect(map.pawns[0]).toBe(person);
 expect(person.health).toEqual(plan!.record);
 expect(person.health!.injuries.some(i=>i.kind==='stab')).toBe(true);
 flushRegisteredMap(map);
 expect(validateWorld(root)).toEqual([]);
 const saved=serializeCampaign(root);
 expect(serializeCampaign(deserializeCampaign(saved))).toBe(saved);
});

test('the secondary-map projection keeps the home people as campaign knowledge, not as duplicates',()=>{
 const {map,home,person}=secondaryCamp();
 const projection=spikeTrapImpactProjection(map),owners=captureHumanOwners(projection.view);
 expect(owners.byId.get(person.id)?.kind).toBe('map');
 expect(owners.byId.get(person.id)?.pawn).not.toBe(person);
 for(const other of home.pawns)expect(owners.people.get(other.id)?.status).toBe('away');
 expect(owners.people.size).toBe(home.pawns.length+map.pawns.length);
 // Death witnesses: the site person is the draft, home people stay actual.
 const observers=campaignLivingObservers(projection.view);
 expect(observers.filter(o=>o.pawn.id===person.id).map(o=>o.pawn)).toEqual([projection.view.pawns[0]]);
 expect(observers.find(o=>o.pawn.id===person.id)!.pawn).toBe(projection.view.pawns[0]);
 for(const other of home.pawns)expect(observers.find(o=>o.pawn.id===other.id)!.pawn).toBe(other);
 expect(registeredMapId(projection.view)).toBe(registeredMapId(map));
 expect(campaignAuthority(projection.view)).not.toBe(campaignAuthority(map));
});

test('a schema579 world fires the same trap on a secondary map instead of crashing',()=>{
 const {root,map,person}=secondaryCamp();
 (root as {schemaVersion:number}).schemaVersion=579;
 expect(map.schemaVersion).toBe(579);
 const plan=planSpikeTrapImpact(map,combatTargetKey(person),'wood',effectiveCore297(map));
 expect(plan).toBeDefined();
 expect(commitSpikeTrapImpact(map,plan!)).toBe(true);
 expect(person.health).toEqual(plan!.record);
});

test('the root-map projection keeps its previous unbound path',()=>{
 const {root,home}=secondaryCamp(),person=home.pawns[0]!;
 const projection=spikeTrapImpactProjection(home);
 expect(campaignAuthority(projection.view)).toBe(projection.view);
 expect(registeredMapId(projection.view)).toBe(root.worldMaps!.rootMapId);
 const plan=planSpikeTrapImpact(home,combatTargetKey(person),'wood',effectiveCore297(home));
 expect(plan).toBeDefined();
 expect(commitSpikeTrapImpact(home,plan!)).toBe(true);
 expect(validateWorld(root)).toEqual([]);
});
