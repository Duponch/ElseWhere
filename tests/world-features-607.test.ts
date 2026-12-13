import {readFileSync} from 'node:fs';
import {beforeAll,describe,expect,it} from 'vitest';
import {generateGeographicWorldDraft256,type GeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {generateCoreWorldFeaturesNow607,CORE_WORLD_FEATURE_DEFS_607} from '../src/sim/world-features-generation-607.ts';
import {generateWorldFeatureName607,WORLD_FEATURE_NAMERS_607} from '../src/sim/world-feature-names-607.ts';
import {WORLD_FEATURE_DEFS_607,validStoredWorldFeatures607,validWorldFeaturesHidden607,applyWorldFeaturesMode607,worldFeaturesShown607,type StoredWorldFeatures607} from '../src/sim/world-features-607.ts';
import {captureGeneratedGeography256,restoreCampaignGeography256,validCampaignGeographyShape256} from '../src/sim/world-geography-owner-256.ts';
import {geographyFeaturesAllowed607} from '../src/sim/planet-geography-256.ts';
import {grammarRandomOf} from '../src/sim/world-faction-core-names.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {isMaplessCampaign} from '../src/sim/world-map-state.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {validateWorld} from '../src/sim/serialization.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {importWorldFeatures607} from '../src/import/rimworld/import-world-features.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {featureEffectiveDrawSize,featureGoodAtAltitude,globeCameraAltitude,wrapFeatureName} from '../src/ui3d/native-globe-feature-labels.ts';

/** Schema 607: the planet's named regions (Core `WorldGenStep_Features`),
 * their French names, their save, their import and their display rules. The
 * planet is a real default generation; the RimWorld save is the hand-made
 * fixture with the region nodes written in. */
const f=Math.fround;
describe('named regions of a generated planet',()=>{
  let draft:GeographicWorldDraft256;
  beforeAll(()=>{
    const run=generateGeographicWorldDraft256({seed:'Elsewhere',settings:defaultWorldGenerationSettings(),tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Colonie'});
    let next=run.next();while(!next.done)next=run.next();draft=next.value;
  },120_000);

  it('runs the twenty Core defs and gives every region its id, name, tiles, centre and size',()=>{
    const features=draft.features!,tiles=draft.surface.tiles;
    expect(CORE_WORLD_FEATURE_DEFS_607.map(d=>d.def)).toEqual([...WORLD_FEATURE_DEFS_607]);
    expect(validStoredWorldFeatures607(features,tiles.length)).toBe(true);
    expect(features.features.length).toBeGreaterThan(20);
    expect(features.features.map(r=>r.id)).toEqual(features.features.map((_,i)=>i));
    expect(features.nextId).toBe(features.features.length);
    expect(new Set(features.features.map(r=>r.name)).size).toBe(features.features.length);
    // Defs come in the game's order; an ocean planet always has its oceans.
    const order=features.features.map(r=>WORLD_FEATURE_DEFS_607.indexOf(r.def));
    expect(order).toEqual([...order].sort((a,b)=>a-b));
    expect(features.features.some(r=>r.def==='Ocean'||r.def==='OuterOcean')).toBe(true);
    const held=new Map<number,number>();features.tiles.forEach(i=>{if(i>=0)held.set(i,(held.get(i)??0)+1);});
    features.features.forEach((region,i)=>{
      expect(held.get(i),region.def).toBeGreaterThan(0);
      // The centre is a tile's own centre; the size twice its depth × 1.2.
      expect(tiles.some(t=>t.center[0]===region.drawCenter[0]&&t.center[1]===region.drawCenter[1]&&t.center[2]===region.drawCenter[2])).toBe(true);
      const depth=Math.round(region.maxDrawSizeInTiles/f(2.4));expect(region.maxDrawSizeInTiles).toBe(f(depth*2*f(1.2)));
      expect(region.name).not.toMatch(/[[\]]/);expect(region.name[0]).toBe(region.name[0]!.toLocaleUpperCase('fr'));
    });
    // Biome regions hold only their own and accepted biomes.
    const facts=new Map(CORE_WORLD_FEATURE_DEFS_607.map(d=>[d.def,d]));
    features.tiles.forEach((i,t)=>{
      if(i<0)return;const d=facts.get(features.features[i]!.def)!;
      if(d.worker==='biome')expect([...d.rootBiomes,...d.acceptableBiomes]).toContain(tiles[t]!.biome);
    });
  });

  it('is deterministic and draws only from its own stream',()=>{
    const again=generateCoreWorldFeaturesNow607(draft.surface.tiles,draft.surface.generationSeed);
    expect(again).toEqual(draft.features);
    const other=generateCoreWorldFeaturesNow607(draft.surface.tiles,draft.surface.generationSeed+1);
    // Same tiles, other seed: same regions, other names.
    expect(other.tiles).toEqual(draft.features!.tiles);
    expect(other.features.map(r=>r.drawCenter)).toEqual(draft.features!.features.map(r=>r.drawCenter));
    expect(other.features.map(r=>r.name)).not.toEqual(draft.features!.features.map(r=>r.name));
  });

  it('travels in the campaign geography, refused before schema 607',()=>{
    const owner=captureGeneratedGeography256(draft);
    expect(owner.definition.features).toEqual(draft.features);
    const raw=structuredClone(owner.definition);
    expect(validCampaignGeographyShape256(raw)).toBe(true);
    expect(restoreCampaignGeography256(raw).definition.features).toEqual(draft.features);
    expect(geographyFeaturesAllowed607(raw,SCHEMA_VERSION)).toBe(true);
    expect(geographyFeaturesAllowed607(raw,606)).toBe(false);
    const older=structuredClone(raw);delete older.features;
    expect(geographyFeaturesAllowed607(older,606)).toBe(true);expect(validCampaignGeographyShape256(older)).toBe(true);
    const broken=structuredClone(raw);broken.features!.tiles.pop();expect(validCampaignGeographyShape256(broken)).toBe(false);
  });
});

describe('stored regions',()=>{
  const sample=():StoredWorldFeatures607=>({revision:1,features:[{def:'Island',id:0,name:'Île du Héron',drawCenter:[f(1.5),f(2.25),f(-3)],maxDrawSizeInTiles:f(4.8)},
    {def:'Bay',id:3,name:'Baie Noire',drawCenter:[0,1,0],maxDrawSizeInTiles:f(9.6),drawAngle:12}],tiles:[0,-1,1,1],nextId:4});
  it('accept only an exact, dense and consistent record',()=>{
    expect(validStoredWorldFeatures607(sample(),4)).toBe(true);
    const cases:((s:StoredWorldFeatures607)=>unknown)[]=[
      s=>s.tiles.push(-1),s=>{s.tiles[0]=2;},s=>{s.nextId=3;},s=>{s.features[1]!.id=0;},s=>{(s.features[0] as {def:string}).def='Volcano';},
      s=>{s.features[0]!.drawCenter[0]=-0;},s=>{s.features[0]!.drawCenter[0]=1.1;},s=>{s.features[1]!.drawAngle=0;},s=>{s.features[0]!.name='';},
      s=>{(s as unknown as Record<string,unknown>).extra=1;},s=>{(s.features[0] as unknown as Record<string,unknown>).alpha=1;},
    ];
    for(const mutate of cases){const s=sample();mutate(s);expect(validStoredWorldFeatures607(s,4),String(mutate)).toBe(false);}
  });
  it('display setting: absent shows the names, the toggle stores only « hidden »',()=>{
    const root={schemaVersion:SCHEMA_VERSION} as {schemaVersion:number;worldFeaturesHidden607?:true};
    expect(worldFeaturesShown607(root)).toBe(true);
    expect(applyWorldFeaturesMode607(root,{type:'world-features-mode',shown:false}).ok).toBe(true);
    expect(root.worldFeaturesHidden607).toBe(true);expect(worldFeaturesShown607(root)).toBe(false);
    expect(applyWorldFeaturesMode607(root,{type:'world-features-mode',shown:true}).ok).toBe(true);
    expect(Object.hasOwn(root,'worldFeaturesHidden607')).toBe(false);
    expect(applyWorldFeaturesMode607(root,{type:'world-features-mode',shown:'yes'} as never).ok).toBe(false);
    expect(applyWorldFeaturesMode607({schemaVersion:606},{type:'world-features-mode',shown:false}).ok).toBe(false);
    expect(validWorldFeaturesHidden607({worldFeaturesHidden607:true},607)).toBe(true);
    expect(validWorldFeaturesHidden607({worldFeaturesHidden607:true},606)).toBe(false);
    expect(validWorldFeaturesHidden607({worldFeaturesHidden607:false},607)).toBe(false);
  });
  it('a mapless campaign keeps the setting from schema 607',()=>{
    const campaign=(schemaVersion:number)=>({schemaVersion,tick:42,rng:1,nextId:1,worldFeaturesHidden607:true,
      worldMaps:{revision:1,rootMapId:null,selectedMapId:null,nextMapId:1,campaignSeed:42,mapSize:{width:250,height:250},sites:[],retired:[]},
      worldGroups:{revision:1,selectedGroupId:null,groups:[],losses:[],legacyTravellers:[],events:[],abandonedPawns:[],abandonedContents:[]}});
    expect(isMaplessCampaign(campaign(607))).toBe(true);
    expect(isMaplessCampaign(campaign(606))).toBe(false);
  });
});

describe('region names',()=>{
  it('every namer gives French names with its words resolved, distinct from the names already taken',()=>{
    for(const def of WORLD_FEATURE_DEFS_607){
      expect(WORLD_FEATURE_NAMERS_607[def]).toBeTruthy();
      const random=new WorldGenerationRandom(607+WORLD_FEATURE_DEFS_607.indexOf(def)),taken=new Set<string>();
      for(let i=0;i<12;i++){
        const name=generateWorldFeatureName607(def,taken,grammarRandomOf(random));
        expect(name).not.toMatch(/[[\]]|\bde [aeiouéèê]|\bde le\b|\bde les\b/i);
        expect(taken.has(name)).toBe(false);taken.add(name);
      }
    }
  });
});

describe('regions of a RimWorld save',()=>{
  const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
  const column=(values:number[])=>Buffer.from(Uint16Array.from(values).buffer).toString('base64');
  const save=()=>readRwsSave(fixture
    .replace('</tickManager>','</tickManager><uniqueIDsManager><nextWorldFeatureID>5</nextWorldFeatureID></uniqueIDsManager>')
    .replace('</worldObjects></worldObjects>',`</worldObjects></worldObjects>
      <grid><layers><keys><li>0</li></keys><values><li><def>Surface</def><tileBiome>${column([0,0,0,0])}</tileBiome><tileFeature>${column([0,0xffff,1,3])}</tileFeature></li></values></layers></grid>
      <features><features>
        <li><def>Island</def><name>Îlot d’essai</name><drawCenter>(50.4438019, 50.204586, -70.2483902)</drawCenter><maxDrawSizeInTiles>9.60000038</maxDrawSizeInTiles><layer>PlanetLayer_0</layer></li>
        <li><def>Bay</def><uniqueID>1</uniqueID><name>Baie des essais</name><drawCenter>(1, 2, 3)</drawCenter><drawAngle>12</drawAngle><layer>PlanetLayer_0</layer></li>
        <li><def>Volcano</def><uniqueID>3</uniqueID><name>Mont inconnu</name><drawCenter>(1, 2, 3)</drawCenter><layer>PlanetLayer_0</layer></li>
      </features></features>`));
  it('reads the regions, their tiles and the next id as the game wrote them',()=>{
    const world=save().world!;
    expect(world.nextWorldFeatureID).toBe(5);expect(world.features?.map(r=>[r.def,r.uniqueID])).toEqual([['Island',0],['Bay',1],['Volcano',3]]);
    expect(Array.from(world.grid!.feature!)).toEqual([0,0xffff,1,3]);
    const notes=new ImportNotes(),imported=importWorldFeatures607(world,4,notes)!;
    expect(imported).toEqual({revision:1,nextId:5,tiles:[0,-1,1,-1],features:[
      {def:'Island',id:0,name:'Îlot d’essai',drawCenter:[f(50.4438019),f(50.204586),f(-70.2483902)],maxDrawSizeInTiles:f(9.60000038)},
      {def:'Bay',id:1,name:'Baie des essais',drawCenter:[1,2,3],maxDrawSizeInTiles:0,drawAngle:12}]});
    expect(validStoredWorldFeatures607(imported,4)).toBe(true);
    expect(notes.messages.some(m=>m.kind==='lost'&&/définition absente/.test(m.text))).toBe(true);
  });
  it('keeps the display setting, saved by the game only when on',()=>{
    const off=convertRwsSave(readRwsSave(fixture),{planet:false}).world;
    expect(off.worldFeaturesHidden607).toBe(true);expect(validateWorld(off)).toEqual([]);
    const on=convertRwsSave(readRwsSave(fixture.replace('<playSettings>','<playSettings><showWorldFeatures>True</showWorldFeatures>')),{planet:false}).world;
    expect(Object.hasOwn(on,'worldFeaturesHidden607')).toBe(false);expect(validateWorld(on)).toEqual([]);
  });
});

describe('region names on the globe',()=>{
  it('follow the game’s size curve, word wrap and camera altitudes',()=>{
    expect(featureEffectiveDrawSize(4.8)).toBe(15);expect(featureEffectiveDrawSize(9.6)).toBe(15);
    expect(featureEffectiveDrawSize(105.6)).toBeCloseTo(152.8,5);expect(featureEffectiveDrawSize(300)).toBe(200);
    const width=(text:string)=>text.length*10;
    expect(wrapFeatureName('Lac Bleu',150,width)).toEqual(['Lac Bleu']);
    expect(wrapFeatureName('Océan des tempêtes lointaines',150,width)).toEqual(['Océan des tempêtes','lointaines']);
    expect(wrapFeatureName('Supercalifragilistique',150,width)).toEqual(['Supercalifragilistique']);
    // The narrowest globe is the game's highest camera, a near globe its lowest.
    expect(globeCameraAltitude(.5)).toBe(1100);expect(globeCameraAltitude(20)).toBe(125);
    // An islet shows only close up, an ocean only from afar, never at the very closest.
    expect(featureGoodAtAltitude(15,700)).toBe(false);expect(featureGoodAtAltitude(15,150)).toBe(true);
    expect(featureGoodAtAltitude(200,125)).toBe(false);expect(featureGoodAtAltitude(152.8,700)).toBe(true);
  });
});
