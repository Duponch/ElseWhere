import {describe,expect,it} from 'vitest';
import type {NativeControl,NativePage} from '../src/ui3d/native-contract';
import {layoutNativePage,NATIVE_UI,type TextMeasure} from '../src/ui3d/native-layout';
const measure:TextMeasure=(text,size)=>text.length*size*.52;
const button=(id:string):NativeControl=>({id,label:id,onActivate:()=>{}});
const architect=(count:number,selected=false):NativePage=>({id:'architect',title:'Architecte',layout:'architect',width:1420,height:900,rows:[
 {id:'categories',label:'',region:'navigation',controlStyle:'navigation',controls:Array.from({length:8},(_,i)=>button('category-'+i))},
 {id:'catalogue',label:'',region:'catalogue',controlStyle:'tile',controls:Array.from({length:count},(_,i)=>button('construction-'+i))},
 {id:'details',label:selected?'Mur en pierre':'Choisir une construction',detail:selected?'Matériau, orientation et coût réel de construction.':'Choisissez une carte.',region:'details'},
]});
const rects=(box:ReturnType<typeof layoutNativePage>)=>({x:box.x,y:box.y,width:box.width,height:box.height,regions:Object.fromEntries(Object.entries(box.regions).map(([name,region])=>[name,{x:region!.x,y:region!.y,width:region!.width,height:region!.height}]))});

describe('native V485 presentation spacing',()=>{
 it('sizes the Architect for each category, with the same panes when selecting a designator',()=>{
  const sizes=[{width:1440,height:1000,widths:[667,1067,1067]},{width:960,height:800,widths:[667,928,928]},{width:480,height:322,widths:[448,448,448]}];
  for(const viewport of sizes){
   const counts=[5,15,45];
   const boxes=counts.map(count=>layoutNativePage(architect(count),viewport,false,measure));
   expect(boxes.map(box=>box.width)).toEqual(viewport.widths);
   for(const [index,box] of boxes.entries()){
    const selected=layoutNativePage(architect(counts[index]!,true),viewport,false,measure);
    expect(rects(selected)).toEqual(rects(box));
    expect(box.rows.find(row=>row.row.id==='catalogue')!.controls).toHaveLength(counts[index]!);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y+box.height).toBe(viewport.height-NATIVE_UI.bottom-12);
    expect(box.regions.details!.width).toBe(box.regions.navigation!.width);
    expect(box.regions.details!.height).toBeLessThanOrEqual(270);
    expect(box.regions.navigation!.height).toBeGreaterThanOrEqual(32);
   }
   expect(boxes[0]!.regions.catalogue!.width).toBeLessThanOrEqual(boxes[2]!.regions.catalogue!.width);
   if(viewport.height===322)expect(boxes[2]!.regions.catalogue!.contentHeight).toBeGreaterThan(boxes[2]!.regions.catalogue!.height);
  }
 });
 it('keeps every front-menu row while adding12 logical pixels between its groups',()=>{
  const page:NativePage={id:'front-options',title:'Options',layout:'front',rows:Array.from({length:5},(_,i)=>({id:'row-'+i,label:'Réglage '+i,controls:[button('action-'+i)]}))};
  const box=layoutNativePage(page,{width:1440,height:1000},true,measure);
  expect(box.rows.map(row=>row.row.id)).toEqual(page.rows.map(row=>row.id));
  for(let i=1;i<box.rows.length;i++)expect(box.rows[i]!.top-box.rows[i-1]!.top-box.rows[i-1]!.height).toBe(12);
 });
 it('keeps the wider dossier footprint stable across content while enlarging its portrait-action strip',()=>{
  const make=(count:number):NativePage=>({id:'inspect-pawn',title:'Eden',layout:'inspector',portrait:{url:'data:,',label:'Eden'},rows:[{id:'pawn-tabs',label:'',controls:['Journal','Matériel','Social','Bio','Besoins','Santé'].map(button)},...Array.from({length:count},(_,i)=>({id:'fact-'+i,label:'Valeur '+i}))],actions:['Mobiliser','Effacer les ordres','Travail','Fermer'].map(button)});
  for(const viewport of[{width:1440,height:1000},{width:960,height:800}]){
   const boxes=[0,12,50].map(count=>layoutNativePage(make(count),viewport,false,measure));
   // Core's inspect pane keeps 432 × 165 whatever the inspected content.
   for(const box of boxes){expect(box.inspectorParts?.summary).toMatchObject({width:432,height:165});expect(box.inspectorParts).toEqual(boxes[0]!.inspectorParts);expect([box.width,box.height]).toEqual([boxes[0]!.width,boxes[0]!.height]);}
  }
 });
});
