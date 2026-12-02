import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {ITEM_DEFINITIONS} from '../src/sim/items';
import {toolDefinitions} from '../src/ui3d/native-catalog';
import {PICTOGRAM_IDS,modelIconUrl} from '../src/ui/pictograms';
import {researchProjects} from '../src/ui/research-projects';
import {pictoArtwork,pictoSvg} from '../src/ui/picto-artwork';

describe('Adult hand pictogram catalogue',()=>{
 it('ships authored floodlight and lamp color command pictograms',()=>{
  for(const id of ['flood-light','light-color','light-color-copy','light-color-paste']){
   expect(pictoSvg(id),id).toBeDefined();
   expect(readFileSync('public/assets/ui/elsewhere/pictograms-20261107/'+id+'.svg','utf8'),id).toBe(pictoSvg(id)+'\n');
  }
  expect(pictoArtwork('flood-light')!.strokes[0]!.points).not.toEqual(pictoArtwork('standing-lamp')!.strokes[0]!.points);
 });
 it('has authored artwork for every delivered object, tool and UI pictogram',()=>{
  const missing=[...toolDefinitions.map(x=>x.id),...researchProjects.map(x=>x.id),...Object.keys(ITEM_DEFINITIONS).map(x=>'item-'+x),...PICTOGRAM_IDS].filter(id=>!pictoArtwork(id));
  expect(missing, missing.join(', ')).toEqual([]);
 });
 it('ships exact hand-authored pictograms for utility apparel and its workpieces',()=>{
  const ids=['smokepop-belt','item-firefoam-pack','item-smokepop-belt','item-psychic-shock-lance','item-psychic-insanity-lance','item-unfinished-firefoam-pack','item-unfinished-smokepop-belt'];
  for(const id of ids){
    const artwork=pictoSvg(id);
    expect(artwork,id).toBeDefined();
    expect(readFileSync(new URL('../public/assets/ui/elsewhere/pictograms-20261107/'+id+'.svg',import.meta.url),'utf8'),id).toBe(artwork+'\n');
  }
 });
 it('ships the authored resurrector serum and death acidifier pictograms',()=>{
  for(const id of ['item-resurrector-mech-serum','item-death-acidifier']){
   expect(pictoSvg(id)).toBeDefined();
   expect(readFileSync(new URL('../public/assets/ui/elsewhere/pictograms-20261107/'+id+'.svg',import.meta.url),'utf8')).toBe(pictoSvg(id)+'\n');
  }
 });
 it('ships the drafted flak jacket and its armor workpiece',()=>{
  for(const id of ['item-flak-jacket','item-unfinished-flak-jacket']){
    expect(pictoSvg(id),id).toBeDefined();
    expect(readFileSync('public/assets/ui/elsewhere/pictograms-20261107/'+id+'.svg','utf8'),id).toBe(pictoSvg(id)+'\n');
  }
 });
 it('ships the authored orbital targeters',()=>{
  for(const id of ['item-orbital-power-beam-targeter','item-orbital-bombardment-targeter','item-tornado-generator']){
    expect(pictoSvg(id),id).toBeDefined();
    expect(readFileSync('public/assets/ui/elsewhere/pictograms-20261107/'+id+'.svg','utf8'),id).toBe(pictoSvg(id)+'\n');
  }
 });
 it('keeps useful variants distinguishable in monochrome',()=>{
  const ink=(id:string)=>pictoArtwork(id)!.strokes.map(s=>s.points);
  for(const pair of [['bed','double-bed'],['door','autodoor'],['heater','cooler'],['table','table-long'],['table','table-square'],['shelf','small-shelf'],['wind-turbine','wood-generator'],['faune','animaux'],['recherches','drug-lab'],['ground-scanner','orbital-beacon'],['item-steel-longsword','item-steel-spear'],['item-plasteel-knife','item-steel-longsword'],['item-survival-meal','item-simple-meal'],['item-nutrient-paste-meal','item-simple-meal'],['item-ambrosia','item-berries'],['item-novel','item-textbook'],['item-textbook','item-schematic']])expect(ink(pair[0]!)).not.toEqual(ink(pair[1]!));
 });
 it('uses each weapon material pigment instead of painting wooden blades as metal',()=>{
  for(const family of ['longsword','spear','mace','club','gladius','ikwa'])for(const material of ['wood','steel','gold']){
   const id=`${material}-${family}`,definition=ITEM_DEFINITIONS[id as keyof typeof ITEM_DEFINITIONS];
   const pigment='#'+definition.color.toString(16).padStart(6,'0');
   expect(pictoArtwork('item-'+id)!.strokes.some(s=>s.fill===pigment),id).toBe(true);
  }
 });
 it('distinguishes the new catalogue subjects at the silhouette level',()=>{
  const families=[
   ['psychite-refining','go-juice-production','psychoid-brewing','wake-up-production'],
   ['rocket-swarm-turret','mortars','watermill-generator','transport-pods'],
   ['item-psychic-animal-pulser','item-psychic-soothe-pulser','item-techprof-subpersona-core','item-healer-mech-serum'],
   ['item-heart','item-lung','item-kidney','item-liver','item-simple-prosthetic-heart'],
   ['item-steel-breach-axe','item-steel-gladius','item-steel-ikwa','item-steel-club','item-pila'],
   ['item-cloth-hood','item-cloth-tribal-headdress','item-cloth-cloth-mask','item-cloth-war-veil'],
  ];
  for(const ids of families){
   const silhouettes=ids.map(id=>JSON.stringify(pictoArtwork(id)!.strokes[0]!.points));
   expect(new Set(silhouettes).size,ids.join(', ')).toBe(ids.length);
  }
 });
 it('delivers every item, tool and research URL as authored SVG',()=>{
  for(const id of [...toolDefinitions.map(x=>x.id),...researchProjects.map(x=>x.id),...Object.keys(ITEM_DEFINITIONS).map(x=>'item-'+x)]){
   const url=modelIconUrl(id),inline='data:image/svg+xml;charset=utf-8,';
   const svg=url.startsWith(inline)
     ? decodeURIComponent(url.slice(inline.length))
     : readFileSync(new URL('../public'+url,import.meta.url),'utf8');
   expect(svg,id).toContain(`data-pictogram="${id}"`);expect(svg,id).toContain('data-art="adult-hand-20261107"');expect(svg,id).toContain('<path');
   expect(svg.trimEnd(),id).toBe(pictoSvg(id));
  }
 });
 it('exports transparent deterministic vector ink with finite, bounded coordinates',()=>{
  for(const id of ['mine','architecte','bed','remove-growing','item-rice','item-ambrosia','item-dye','item-textbook','item-schematic','item-thrumbo-horn','electricity']){
   expect(pictoSvg(id)).toBe(pictoSvg(id));expect(pictoSvg(id)).toContain('data-art="adult-hand-20261107"');
   for(const s of pictoArtwork(id)!.strokes)for(const [x,y]of s.points){expect(Number.isFinite(x+y)).toBe(true);expect(x).toBeGreaterThanOrEqual(0);expect(x).toBeLessThanOrEqual(64);expect(y).toBeGreaterThanOrEqual(0);expect(y).toBeLessThanOrEqual(64);}
  }
  for(const id of ['__proto__','constructor','future-unknown'])expect(pictoArtwork(id)).toBeUndefined();
 });
});
