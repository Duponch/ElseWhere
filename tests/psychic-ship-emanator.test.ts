import {expect,it} from 'vitest';
import {malariaGeographicCamp454} from './scenarios/malaria-geography-v454.ts';
import {actualMechanicalBirthFaction259} from '../src/sim/mechanoid-world-faction-259.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {appearanceOf} from '../src/sim/pawn-appearance.ts';
import {captureCrashedShip462} from '../src/sim/crashed-ship-runtime-462.ts';
import {CRASHED_SHIP_CORE_DEFS_462,crashedShipDroneConditions462,type ActualCrashedShip462} from '../src/sim/crashed-ship-state-462.ts';
import {advancePsychicShip462} from '../src/sim/crashed-ship-effects-462.ts';
import {damageStructure} from '../src/sim/thing-damage.ts';
import {healthRandom} from '../src/sim/health.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {weatherConditionInspection,weatherConditionLabel} from '../src/ui/weather-inspection.ts';
import {readNativeDomainAlerts} from '../src/ui3d/native-domain-alerts.ts';
import {constructFreshInitialWildAnimal256} from '../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../src/sim/initial-animal-data-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {enableWildlife} from '../src/sim/wildlife.ts';
import {TAMENESS_DECAY} from '../src/sim/animal-handling.ts';
import type {World} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';

/** The V454 geographic camp (declared flat-soil control landscape, actual
 * Core mechanoid faction). The psychic part is installed away from the beds. */
function arena(){return malariaGeographicCamp454('temperate-forest',1).w;}
function psychicPart(w:World):ActualCrashedShip462 {
 const faction=actualMechanicalBirthFaction259(w.worldFactions);if(!faction)throw Error('Acquired camp requires its Core mech faction');
 w.shipCrashHistory462??={};
 const core=effectiveCore297(w),part:ActualCrashedShip462={id:w.nextId++,kind:'psychic-droner-ship-part',x:130,z:130,orientation:0,footprint:'standard',factionId:faction.factionId,
  crashedShip462:{revision:1,kind:'psychic',landedAtCore:core,gender:'male',level:2,nextIncreaseCore:core+150000,nextPulseCore:core+60000}};
 w.structures.push(part);return part;
}
/** One normal creation stream per animal, never rerolled. */
function animal(w:World,x:number,z:number,extra:Partial<WildAnimal>={}):WildAnimal {
 const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256.Muffalo,id:w.nextId,cell:{x,z},tick:w.tick,random:new WorldGenerationRandom(w.seed+w.nextId)});
 if(made.status!=='ready')throw Error('Declared muffalo construction blocked: '+made.reason);
 w.nextId++;const a=Object.assign(made.animal,extra);if(!w.wildlife)enableWildlife(w,0);w.wildlife!.animals.push(a);return a;
}
const checkpoint=(w:World)=>{expect(validateWorld(w)).toEqual([]);const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);};

it('names the Core incident, building and condition of each crashed part',()=>{
 expect(CRASHED_SHIP_CORE_DEFS_462['psychic-droner-ship-part']).toEqual({incident:'PsychicEmanatorShipPartCrash',building:'PsychicDronerShipPart',condition:'PsychicDroner'});
 expect(CRASHED_SHIP_CORE_DEFS_462['defoliator-ship-part']).toEqual({incident:'DefoliatorShipPartCrash',building:'DefoliatorShipPart'});
});

it('drives awake animals within 25 cells, tame ones included, into the ordinary Core manhunter state',()=>{
 const w=arena(),part=psychicPart(w),state=part.crashedShip462;if(state.kind!=='psychic')throw Error('Psychic part required');
 const wild=animal(w,part.x+25,part.z),tame=animal(w,part.x,part.z+7,{domestic:{since:w.tick,care:'herbal',tameness:5,nextDecay:w.tick+TAMENESS_DECAY,productFullness:0}});
 const asleep=animal(w,part.x-6,part.z,{state:'sleeping'}),far=animal(w,part.x+25,part.z+1);
 const core=effectiveCore297(w);state.nextPulseCore=core;
 expect(advancePsychicShip462(w,part,core)).toBe(true);
 expect(wild.manhunter).toMatchObject({startedAtCore:core});expect(wild.manhunter).not.toHaveProperty('psychic417');expect(wild.manhunter).not.toHaveProperty('medical417');
 expect(tame.manhunter).toMatchObject({medical417:true,startedAtCore:core});expect(tame.manhunter).not.toHaveProperty('psychic417');
 expect(asleep.manhunter).toBeUndefined();expect(far.manhunter).toBeUndefined();
 expect(state.nextPulseCore-core).toBeGreaterThanOrEqual(60000);expect(state.nextPulseCore-core).toBeLessThanOrEqual(150000);
 expect(w.events.at(-1)?.message).toContain('impulsion');
 checkpoint(w);
});

it('lists the PsychicDroner condition with its level, gender and source until the part is destroyed',()=>{
 const w=arena(),part=psychicPart(w),state=part.crashedShip462;if(state.kind!=='psychic')throw Error('Psychic part required');
 const p=w.pawns[0]!;p.appearance={...appearanceOf(p,w.seed),sex:'male'};
 expect(crashedShipDroneConditions462(w)).toEqual([{partId:part.id,cell:{x:part.x,z:part.z},gender:'male',level:'low',landedAtCore:state.landedAtCore}]);
 let condition=weatherConditionInspection(w).find(c=>c.kind==='psychic-ship');
 expect(condition).toMatchObject({title:'Émetteur psychique : faible (hommes)',source:{structureId:part.id,cell:{x:part.x,z:part.z}}});
 expect(weatherConditionLabel(w)).toContain('Émetteur psychique');
 const alert=readNativeDomainAlerts(w).find(row=>row.key===`domain:psychic-ship:${part.id}`);
 expect(alert?.title).toBe('Émetteur psychique : faible (hommes)');
 expect(alert?.targets).toEqual([{key:`structure:${part.id}`,kind:'object',object:{kind:'structure',id:part.id},cell:{x:part.x,z:part.z}}]);
 state.nextIncreaseCore=effectiveCore297(w);advancePsychicShip462(w,part,effectiveCore297(w));
 condition=weatherConditionInspection(w).find(c=>c.kind==='psychic-ship');expect(condition?.title).toBe('Émetteur psychique : modéré (hommes)');
 expect(damageStructure(w,part,1200,'bullet',w.rng)).toBe(true);
 expect(weatherConditionInspection(w).some(c=>c.kind==='psychic-ship')).toBe(false);expect(weatherConditionLabel(w)).not.toContain('Émetteur psychique');
 expect(w.events.some(e=>e.message==='Fragment à émission psychique a été détruit : son émission psychique cesse.')).toBe(true);
 checkpoint(w);
});

it('records the ShipPartCrash tale after the incident letter, on a free colonist drawn from the incident stream',()=>{
 const w=arena(),random={rng:25337},tales=()=>w.history407?.tales??[],before=tales().length;
 const plan=captureCrashedShip462(w,'psychic-droner-ship-part',400,()=>healthRandom(random));
 expect(plan?.unrepresented).toBeUndefined();expect(plan!.fire()).toBe(true);
 const tale=tales().at(-1)!;expect(tales()).toHaveLength(before+1);
 expect(tale).toMatchObject({def:'ShipPartCrash',actors:[{name:w.pawns[0]!.name,reference:`Pawn_${w.pawns[0]!.id}`,kind:'Human'}]});
 checkpoint(w);
});
