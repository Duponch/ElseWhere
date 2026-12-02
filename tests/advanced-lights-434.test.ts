import {readFileSync} from 'node:fs';
import {expect,it,vi} from 'vitest';
import {powerFixture,fixturePower} from './scenarios/power';
import {applyCommand,canDesignate} from '../src/sim/engine';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization';
import {newPowerState,powerDemand} from '../src/sim/power-rules';
import {grantFoundationalResearch382} from '../src/sim/foundational-research-382';
import {RESEARCH_SCALE} from '../src/sim/research';
import {lightSources} from '../src/sim/light-sources';
import {LocalLightCache} from '../src/sim/local-light';
import {RoomTopologyCache} from '../src/sim/room-topology';
import {constructionRecipe,validConstructionMaterial} from '../src/sim/construction-materials';
import {structureMaxHp,structureFlammability} from '../src/sim/thing-damage-rules';
import {structureBeauty} from '../src/sim/room-beauty';
import {groupPackedMassGrams258} from '../src/sim/group-freight-mass-258';
import {minifiable} from '../src/sim/furniture-rules';
import {validatePackedFurnitureRecords} from '../src/sim/furniture-transfer-save';
import {EnvironmentLightField} from '../src/render/EnvironmentLightField';
import {electricalParts} from '../src/render/electrical-parts';
import {StructurePresentationSignature} from '../src/render/presentation-signatures';
import {ConfirmedStructurePresentationSignature} from '../src/render/ConfirmedStructurePresentationSignature';
import {ConfirmedStructurePhaseReader} from '../src/render/ConfirmedStructurePhases';
import {furnitureStructureValues} from '../src/render/furniture-zones';
import {lampColorFromHue434,lampHueSaturation434,validLampColor434,LAMP_PRESETS_434} from '../src/sim/advanced-lights-434';
import {buildNativeInspector,resetNativeInspectorSession} from '../src/ui3d/native-inspector';
import type {NativePage,NativeUiActions,NativeUiState} from '../src/ui3d/native-contract';
import type {Structure} from '../src/sim/types';
import {readRwsSave} from '../src/import/rimworld/rws-save';
import {convertRwsSave} from '../src/import/rimworld/convert';

function fixture(){const w=powerFixture();applyCommand(w,{type:'research-project',project:null});grantFoundationalResearch382(w.research);return w;}
function unlock(w:ReturnType<typeof fixture>){w.research!.advancedLights={points:300*RESEARCH_SCALE,completedAt:w.tick};}
function flood(w:ReturnType<typeof fixture>,x=20,z=16):Structure {const s:Structure={id:w.nextId++,kind:'flood-light',x,z,orientation:0,footprint:'standard',material:'steel',power:newPowerState('flood-light')};w.structures.push(s);return s;}
function ui(w:ReturnType<typeof fixture>,ids:number[]){
 resetNativeInspectorSession();let page:NativePage|undefined;
 const state:NativeUiState={world:w,epoch:434,panel:null,category:'furniture',tool:'select',orientation:0,selectedPawnIds:[],selectedObjects:ids.map(id=>({kind:'structure',id})),constructionMaterial:'steel',creationStorage:{priority:3,filters:{wood:true,food:true}},speed:0,hasGame:true,busy:false,saves:[]};
 const noop=()=>{},actions:NativeUiActions={readState:()=>state,command:vi.fn(async c=>applyCommand(w,c)),panel:noop,category:noop,tool:noop,selectPawn:noop,speed:noop,rotate:noop,material:noop,creationStorage:noop,front:noop,save:noop,exportSave:noop,showPage:p=>{page=p;},refresh:noop};
 return {state,actions,read:()=>page??buildNativeInspector(state,actions)!};
}

it('gates native construction and color commands behind actual completed research',()=>{
 const w=fixture(),lamp=fixturePower(w,'standing-lamp',20,16);
 expect(applyCommand(w,{type:'light-color',structureIds:[lamp.id],hue:.5,saturation:1}).ok).toBe(false);
 expect(canDesignate(w,{type:'designate',kind:'flood-light',x:20,z:20,material:'steel',orientation:0}).ok).toBe(false);
 unlock(w);
 expect(canDesignate(w,{type:'designate',kind:'flood-light',x:20,z:20,material:'steel',orientation:0}).ok).toBe(true);
 expect(canDesignate(w,{type:'designate',kind:'flood-light',x:20,z:20,material:'steel',orientation:1}).ok).toBe(false);
 expect(applyCommand(w,{type:'light-color',structureIds:[lamp.id],hue:.5,saturation:1}).ok).toBe(true);
 expect(lamp.lightColor).toEqual({red:0,green:214,blue:214});
 expect(validateWorld(w)).toEqual([]);
});
it('keeps individual intensity, validates the whole group before changing it and excludes sun lamps',()=>{
 const w=fixture();unlock(w);const a=fixturePower(w,'standing-lamp',20,16),b=flood(w,22,16);b.lightColor={red:100,green:40,blue:20};
 expect(applyCommand(w,{type:'light-color',structureIds:[a.id,b.id],hue:2/3,saturation:1}).ok).toBe(true);
 expect(a.lightColor).toEqual({red:0,green:0,blue:214});expect(b.lightColor).toEqual({red:0,green:0,blue:100});
 const before=JSON.stringify(w);for(const command of [
  {structureIds:[a.id,999999],hue:0,saturation:1},{structureIds:[a.id,a.id],hue:0,saturation:1},
  {structureIds:[a.id],hue:NaN,saturation:1},{structureIds:[a.id],hue:0,saturation:1.01},
 ])expect(applyCommand(w,{type:'light-color',...command}).ok).toBe(false);
 expect(JSON.stringify(w)).toBe(before);b.kind='sun-lamp';expect(applyCommand(w,{type:'light-color',structureIds:[a.id,b.id],hue:0,saturation:1}).ok).toBe(false);expect(a.lightColor?.blue).toBe(214);
});
it('keeps Core floodlight costs, durability, mass, beauty and upgraded watts',()=>{
 const w=fixture(),s=flood(w);
 expect(constructionRecipe({kind:s.kind,material:'steel'})).toMatchObject({ingredients:[{item:'steel',quantity:50}],coreWork:600,work:60});
 expect(validConstructionMaterial('flood-light','steel',433)).toBe(false);expect(validConstructionMaterial('flood-light','steel',434)).toBe(true);
 expect(structureMaxHp(s)).toBe(120);expect(structureFlammability(s)).toBe(0);expect(structureBeauty(s)).toBe(-5);
 expect(minifiable(s.kind)).toBe(true);expect(groupPackedMassGrams258({building:s,owner:{type:'ground',x:20,z:16}},w.schemaVersion)).toBe(10000);
 expect(powerDemand(s,w)).toBe(100);unlock(w);expect(powerDemand(s,w)).toBe(50);
});
it('saves chosen colors on installed and minified originals and rejects future or malformed fields',()=>{
 const w=fixture();unlock(w);const s=flood(w);s.lightColor={red:17,green:214,blue:33};
 const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);
 w.structures=w.structures.filter(b=>b!==s);w.packed.push({building:s,owner:{type:'ground',x:20,z:16}});
 expect(validatePackedFurnitureRecords(w.packed,w,w.schemaVersion,new Set(),false)).toEqual([]);
 expect(validatePackedFurnitureRecords(w.packed,w,433,new Set(),false)).not.toEqual([]);
 for(const lightColor of [{red:214,green:-1,blue:0},{red:214,green:0,blue:.5},{red:214,green:0,blue:0,other:1},null])expect(validLampColor434({kind:'standing-lamp',lightColor},434)).toBe(false);
 expect(validLampColor434({kind:'sun-lamp',lightColor:{red:1,green:2,blue:3}},434)).toBe(false);
 expect(validLampColor434({kind:'standing-lamp',lightColor:{red:1,green:2,blue:3}},433)).toBe(false);
});
it('extends the real glow flood to radius24, preserving obstructions and source color cache invalidation',()=>{
 const w=fixture();w.width=60;w.height=60;w.tiles=Array.from({length:3600},()=>({terrain:'soil' as const}));w.structures=[];w.resources=[];
 const s=flood(w,30,30);s.power!.on=true;s.lightColor={red:0,green:0,blue:214};
 const rooms=new RoomTopologyCache(),topology=rooms.read(w),cache=new LocalLightCache(),sources=lightSources(w),light=cache.read(w,topology);
 expect(sources).toContainEqual({cell:1830,radius:24,red:0,green:0,blue:214,colored:true});
 expect(light[30*w.width+50]).toBeGreaterThan(0);expect(light[30*w.width+55]).toBe(0);
 s.lightColor={red:214,green:0,blue:0};expect(lightSources(w)[0]!.red).toBe(214);
 const field=new EnvironmentLightField();expect(field.update(w)).toBe(true);const color=field.colorData!,revision=field.revision;expect(color[1830*4]).toBe(255);expect(color[1830*4+2]).toBe(0);
 const layers=field.textureData;expect(layers.subarray(0,color.length)).toEqual(field.data);expect(layers.subarray(color.length)).toEqual(color);
 expect(color[1830*4+3]).toBe(255);expect(color[(30*w.width+55)*4+3]).toBe(0);
 expect(field.update(w)).toBe(false);expect(field.colorData).toBe(color);expect(field.revision).toBe(revision);
 s.lightColor.blue=214;s.lightColor.red=0;expect(field.update(w)).toBe(true);expect(field.colorData![1830*4+2]).toBe(255);
 expect(field.textureData).toBe(layers);expect(layers.subarray(color.length)).toEqual(field.colorData);
 delete s.lightColor;expect(field.update(w)).toBe(true);expect(field.colorData).toBeUndefined();
});
it('refreshes only the fixture parts and local light after changing its emitted color',()=>{
 const w=fixture(),s=flood(w);s.power!.on=true;const signature=new StructurePresentationSignature(),before=signature.read(w.structures,'','');
 const confirmed=new ConfirmedStructurePresentationSignature(),phases=new ConfirmedStructurePhaseReader(),beforeConfirmed=confirmed.read(w.structures,'',''),beforePhases=phases.read(w),parts=furnitureStructureValues(s);
 s.lightColor={red:0,green:0,blue:214};expect(signature.read(w.structures,'','')).not.toBe(before);
 expect(confirmed.read(w.structures,'','')).not.toBe(beforeConfirmed);expect(phases.read(w)).not.toBe(beforePhases);expect(furnitureStructureValues(s)).not.toEqual(parts);
 expect(electricalParts(w).filter(p=>p.targetId===s.id&&p.color===0x0000ff)).toHaveLength(2);
});
it('offers the Core54 presets, arbitrary hue/saturation and copy/paste for eligible multi-selection',async()=>{
 expect(LAMP_PRESETS_434).toHaveLength(54);expect(LAMP_PRESETS_434[0]).toEqual({hue:0,saturation:0});
 const w=fixture(),a=fixturePower(w,'standing-lamp',20,16),b=flood(w,22,16),f=ui(w,[a.id,b.id]);
 expect(f.read().actions!.find(c=>c.id==='light-color-change')!.disabled).toBe(true);unlock(w);const page=buildNativeInspector(f.state,f.actions)!;
 await page.actions!.find(c=>c.id==='light-color-change')!.onActivate();let dialog=f.read();expect(dialog.id).toBe('light-color-picker');
 const presets=dialog.rows.flatMap(r=>r.controls??[]).filter(c=>c.id.startsWith('light-color-preset-'));expect(presets).toHaveLength(54);
 await presets[36]!.onActivate();dialog=f.read();await dialog.actions!.find(c=>c.id==='light-color-apply')!.onActivate();
 expect(a.lightColor).toEqual({red:0,green:0,blue:214});expect(b.lightColor).toEqual(a.lightColor);
 await buildNativeInspector(f.state,f.actions)!.actions!.find(c=>c.id==='light-color-copy')!.onActivate();
 applyCommand(w,{type:'light-color',structureIds:[a.id,b.id],hue:0,saturation:1});
 await buildNativeInspector(f.state,f.actions)!.actions!.find(c=>c.id==='light-color-paste')!.onActivate();
 expect(a.lightColor).toEqual({red:0,green:0,blue:214});expect(b.lightColor).toEqual(a.lightColor);
 expect(lampHueSaturation434(lampColorFromHue434(.25,.5))).toMatchObject({saturation:.5});
});
it('imports actual floodlight identity and serialized HDR RGB without forcing research or watts',()=>{
 const xml=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8').replace('</things>','<thing Class="Building"><def>FloodLight</def><id>FloodLight9001</id><pos>(10,0,10)</pos><rot>0</rot><faction>Faction_1</faction><health>120</health><glowColorOverride>0, 0, 214, 0</glowColorOverride></thing></things>');
 const {world}=convertRwsSave(readRwsSave(xml),{planet:false}),s=world.structures.find(s=>s.kind==='flood-light')!;
 expect(s).toBeDefined();expect(s.lightColor).toEqual({red:0,green:0,blue:214});expect(powerDemand(s,world)).toBe(100);expect(validateWorld(world)).toEqual([]);
});
