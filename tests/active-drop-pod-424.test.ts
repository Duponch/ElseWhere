import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {ImportContext,convertRwsSave} from '../src/import/rimworld/convert.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {importNullActivePod424} from '../src/import/rimworld/import-active-pods-424.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {medicalCamp} from './scenarios/health.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {validNullActivePod424} from '../src/sim/active-drop-pod-424.ts';
import {damageStructure,structureMaxHp} from '../src/sim/thing-damage.ts';
import {structureFlammability} from '../src/sim/thing-damage-rules.ts';
import {canStandAt,FURNITURE_TRAVEL} from '../src/sim/furniture-travel.ts';
import {STRUCTURE_SHOT_FILL} from '../src/sim/combat-content.ts';
import {roadPropCanRepair256,roadPropCanDeconstruct256,roadPropCanClaim256} from '../src/sim/local-road-prop-ownership-256.ts';
import {minifiable} from '../src/sim/furniture-rules.ts';
import {WIND_BLOCKERS} from '../src/sim/wind-rules.ts';
import {habitatParts} from '../src/render/habitat-parts.ts';
import {appendStructureEntries} from '../src/sim/structure-navigation.ts';
import {spawnMovesNullPods424} from '../src/sim/active-drop-pod-spawn-424.ts';
import type {Structure} from '../src/sim/types.ts';

const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
const source=(fields='<contents IsNull="True" />')=>readThing(parseXml(`<thing Class="ActiveTransporter">
  <def>ActiveDropPodMechanoid</def><id>ActiveDropPodMechanoid901</id><pos>(10,0,9)</pos>${fields}
</thing>`));
function context(){
  const save=readRwsSave(fixture),w=medicalCamp(1,20);
  w.structures=[];w.jobs=[];w.resources=[];w.piles=[];
  w.tiles=w.tiles.map(()=>({terrain:'grass'}));
  return new ImportContext(save,save.maps[0]!,w,new ImportNotes(),false);
}

describe('Core ActiveTransporter with null contents',()=>{
  it('imports the original special Thing through the ground-item pipeline',()=>{
    const save=readRwsSave(fixture);save.maps[0]!.things.push(source());
    const {world,notes,thingIds}=convertRwsSave(save,{planet:false});
    const pod=world.structures.find(s=>s.id===thingIds.get('ActiveDropPodMechanoid901'))!;
    expect(pod).toMatchObject({kind:'active-mech-drop-pod',x:10,z:10,activePod424:{age:0,contents:null}});
    expect(structureMaxHp(pod)).toBe(500);
    expect(world.piles.some(p=>p.item==='slag-steel-chunk')).toBe(false);
    expect([...notes.tallies.get('items')!.values()].find(t=>t.def==='ActiveDropPodMechanoid')).toMatchObject({status:'adapted',count:1});
    expect(validateWorld(world)).toEqual([]);
  });

  it('retains the saved age, health and identity across simulation and reload, without opening',()=>{
    const ctx=context(),t=source('<age>720</age><health>371</health><contents IsNull="True" />');
    importNullActivePod424(ctx,t);const pod=ctx.w.structures[0]!,id=pod.id;
    expect(pod.damage).toBe(129);expect(ctx.thingIds.get(t.id)).toBe(id);
    const before=JSON.stringify(pod),mechs=ctx.w.mechanoids?.length??0;
    stepWorld(ctx.w,20);
    expect(JSON.stringify(ctx.w.structures.find(s=>s.id===id))).toBe(before);
    expect(ctx.w.piles.some(p=>p.item==='slag-steel-chunk')).toBe(false);
    expect(ctx.w.mechanoids?.length??0).toBe(mechs);
    const save=serializeWorld(ctx.w),loaded=deserializeWorld(save);
    expect(serializeWorld(loaded)).toBe(save);
    expect(loaded.structures.find(s=>s.id===id)?.activePod424).toEqual({age:720,contents:null});
  });

  it('keeps the pod targetable and standable without inventing build, repair or transport actions',()=>{
    const ctx=context();importNullActivePod424(ctx,source());const pod=ctx.w.structures[0]!;
    expect(canStandAt(ctx.w,pod)).toBe(true);
    expect(FURNITURE_TRAVEL[pod.kind]).toEqual({delay:0,stand:true,repeat:false});
    expect(STRUCTURE_SHOT_FILL[pod.kind]).toBe(0);
    expect(structureFlammability(pod)).toBe(0);expect(WIND_BLOCKERS.has(pod.kind)).toBe(true);
    expect(roadPropCanRepair256(ctx.w,pod)).toBe(false);
    expect(roadPropCanDeconstruct256(ctx.w,pod)).toBe(false);
    expect(roadPropCanClaim256(ctx.w,pod)).toBe(false);
    expect(minifiable(pod.kind)).toBe(false);
    expect(habitatParts(ctx.w).filter(p=>p.targetId===pod.id)).toHaveLength(6);
  });

  it('leaves exactly one slag chunk on a fatal hit, independently of the null contents',()=>{
    const ctx=context();importNullActivePod424(ctx,source());const pod=ctx.w.structures[0]!;
    expect(damageStructure(ctx.w,pod,499,'bullet')).toBe(true);
    expect(pod.damage).toBe(499);expect(ctx.w.piles).toHaveLength(0);
    expect(damageStructure(ctx.w,pod,1,'bullet')).toBe(true);
    expect(ctx.w.structures.includes(pod)).toBe(false);
    expect(ctx.w.destroyed).toBeUndefined();
    expect(ctx.w.piles.map(p=>[p.item,p.quantity])).toEqual([['slag-steel-chunk',1]]);
    expect(damageStructure(ctx.w,pod,1,'bullet')).toBe(false);
    expect(validateWorld(ctx.w)).toEqual([]);
  });

  it('moves the original Item aside at a building spawn and vanishes without slag if Near fails',()=>{
    for(const noSpace of [false,true]){
      const ctx=context();importNullActivePod424(ctx,source('<age>17</age><health>371</health><contents IsNull="True" />'));
      const pod=ctx.w.structures[0]!,original=structuredClone(pod);
      if(noSpace)ctx.w.tiles=ctx.w.tiles.map(()=>({terrain:'rock'}));
      const wall:Structure={id:ctx.w.nextId++,kind:'wall',x:pod.x,z:pod.z,orientation:0,footprint:'standard',material:'wood'};
      appendStructureEntries(ctx.w,wall);
      const moved=ctx.w.structures.find(s=>s.id===pod.id);
      if(noSpace)expect(moved).toBeUndefined();
      else{
        expect(moved).toMatchObject({id:pod.id,activePod424:original.activePod424,damage:129});
        expect([moved!.x,moved!.z]).not.toEqual([original.x,original.z]);
        expect(validateWorld(ctx.w)).toEqual([]);
        expect(serializeWorld(deserializeWorld(serializeWorld(ctx.w)))).toBe(serializeWorld(ctx.w));
      }
      expect(ctx.w.piles.some(p=>p.item==='slag-steel-chunk')).toBe(false);
      expect(spawnMovesNullPods424({...wall,kind:'table'})).toBe(false);
      expect(spawnMovesNullPods424({...wall,kind:'sleeping-spot'})).toBe(false);
    }
  });

  it('refuses non-null manifests and invalid states without consuming an identity',()=>{
    for(const fields of ['<contents><openDelay>110</openDelay><innerContainer><innerList /></innerContainer></contents>',
      '<age>-1</age><contents IsNull="True" />','<health>501</health><contents IsNull="True" />']){
      const ctx=context(),next=ctx.w.nextId;importNullActivePod424(ctx,source(fields));
      expect(ctx.w.nextId).toBe(next);expect(ctx.w.structures).toHaveLength(0);
      expect(ctx.notes.summary('items').dropped).toBe(1);
    }
  });

  it('validates the prospective owner strictly and rejects forged contents and foreign fields',()=>{
    const ctx=context();importNullActivePod424(ctx,source());const pod=ctx.w.structures[0]!;
    expect(validNullActivePod424(pod as unknown as Record<string,unknown>,423,true)).toBe(false);
    expect(validNullActivePod424({...pod},424,false)).toBe(false);
    for(const activePod424 of [{age:0,contents:{}},{age:0},{age:0,contents:null,openDelay:110},{age:NaN,contents:null}])
      expect(validNullActivePod424({...pod,activePod424},424,true)).toBe(false);
    expect(validNullActivePod424({kind:'transport-pod',activePod424:{age:0,contents:null}},424,true)).toBe(false);
  });
});
