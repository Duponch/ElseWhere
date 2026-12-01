import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {importStoredHumanMedicalState} from '../src/import/rimworld/import-human-medical-state.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {advanceInfections} from '../src/sim/infection-evolution.ts';
import {advanceMedical} from '../src/sim/injury-evolution.ts';
import {addResolvedInjury,createMedicalRecord} from '../src/sim/injury-state.ts';
import {acquireImmuneDisease,tendImmuneDisease} from '../src/sim/immune-diseases-state.ts';
import {minorBreakThreshold} from '../src/sim/traits.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {medicalCamp} from './scenarios/health.ts';

const flux={phase:0,posture:'standing' as const,starving:false};

describe('Core scaria infection',()=>{
  it('imports systemic scaria infection with the saved immunity and dressing',()=>{
    const world=medicalCamp(),person=world.pawns[0]!;
    person.health=createMedicalRecord(world.tick);
    const fixture=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),map=fixture.maps[0]!;
    const context=new ImportContext(fixture,map,world,new ImportNotes(),false);
    const source=parseXml(`<pawn><healthTracker><hediffSet><hediffs>
      <li><def>ScariaInfection</def><severity>0.42</severity><ageTicks>2200</ageTicks>
        <tendQuality>0.8</tendQuality><tendTicksLeft>32000</tendTicksLeft></li>
      </hediffs></hediffSet><immunity><imList><li><hediffDef>ScariaInfection</hediffDef>
        <immunity>0.38</immunity></li></imList></immunity></healthTracker></pawn>`);
    importStoredHumanMedicalState(context,person,source);
    expect(person.health?.immuneDiseases?.['scaria-infection']).toMatchObject({
      severity:420_000_000,immunity:380_000_000,tend:{quality:800},
    });
    expect(minorBreakThreshold(person)).toBe(minorBreakThreshold({traits:person.traits})+4);
    const save=serializeWorld(world);
    expect(serializeWorld(deserializeWorld(save))).toBe(save);
    expect(()=>deserializeWorld(save.replace(`"schemaVersion":${SCHEMA_VERSION}`,'"schemaVersion":420'))).toThrow();
  });

  it('gives immunity and treatment their own race against loss of control',()=>{
    const disease='scaria-infection',record=createMedicalRecord(0);
    expect(acquireImmuneDisease(record,disease,1_000_000)).toBe(true);
    record.immuneDiseases![disease]!.severity=600_000_000;
    const untreated=structuredClone(record);
    expect(tendImmuneDisease(record,disease,1000)).toBe(true);
    advanceMedical(record,3600,flux,()=>.5);
    advanceMedical(untreated,3600,flux,()=>.5);
    expect(record.immuneDiseases?.[disease]?.severity).toBeLessThan(800_000_000);
    expect(record.scaria261).toBeUndefined();
    expect(untreated.scaria261).toBeDefined();
    expect(untreated.death).toBeUndefined();
  });

  it('resolves a scaria exposure into its own episode rather than wound infection',()=>{
    const record=createMedicalRecord(0);
    const wound=addResolvedInjury(record,'torso','bite',10_000,()=>.99)!;
    wound.infection={dueCore:15000,roomFactor:1000,scaria421:true};
    record.tick=1500;
    advanceInfections(record,flux,()=>0);
    expect(wound.infection).toBeUndefined();
    expect(record.immuneDiseases?.['scaria-infection']?.severity).toBe(1_000_000);
    expect(record.infections).toBeUndefined();
  });

  it('replaces late infection by a permanent berserk, then exhaustion',()=>{
    const world=medicalCamp(1,32,40000),person=world.pawns[0]!,record=person.health=createMedicalRecord(world.tick);
    acquireImmuneDisease(record,'scaria-infection',1_000_000);
    record.immuneDiseases!['scaria-infection']!.severity=999_000_000;
    stepWorld(world,25);
    expect(person.health?.scaria261).toBeDefined();
    expect(person.mental?.crisis).toMatchObject({kind:'berserk',notMood362:true,scaria421:true});
    const save=serializeWorld(world),restored=deserializeWorld(save);
    expect(serializeWorld(restored)).toBe(save);
    const original=restored.pawns.find(p=>p.id===person.id)!;
    original.health!.scaria261!.manhunterCore=restored.tick*10-300_000;
    stepWorld(restored,1);
    expect(original.health?.death?.cause).toBe('scaria');
    expect(validateWorld(restored)).toEqual([]);
  });
});
