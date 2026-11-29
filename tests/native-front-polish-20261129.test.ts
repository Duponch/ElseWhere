import {describe,expect,it,vi} from 'vitest';
import {createStartingCandidateRoster} from '../src/sim/starting-candidates';
import {createPawnsUiHarness,PAWNS_UI_SEED} from './helpers/native-pregame-pawns-harness';
import {layoutNativePage,type NativePageBox} from '../src/ui3d/native-layout';
import type {NativeControl,NativePage,NativeRow} from '../src/ui3d/native-contract';
import {buildNativeLaunchPage} from '../src/ui3d/native-launch';
import {LaunchProgress} from '../src/ui/launch-progress';
import {NATIVE_FRONT_SPACING,NATIVE_HOME,NATIVE_LAUNCH} from '../src/ui3d/native-front-metrics';
import {NATIVE_MESSAGE} from '../src/ui3d/native-dialog-metrics';
import {NATIVE_WINDOW} from '../src/ui3d/native-ui-scale';

// Pregame polish of 29 November: layout-only contracts and the real starting
// candidate controller. No World, generation or save is touched.
const measure=(text:string,size:number)=>text.length*size*.53;
const button=(id:string,label=id):NativeControl=>({id,label,onActivate:vi.fn()});
const viewport={width:1600,height:900};
const candidates=(page:NativePage)=>page.rows.filter(row=>/^candidate-\d+$/.test(row.id)).map(row=>row.controls![0]!);

describe('starting candidates are reordered by dragging, as Core ReorderableWidget',()=>{
  it('declares one reorderable group whose split is the three starting places',async()=>{
    const f=createPawnsUiHarness();await f.enterPawns();
    const controls=candidates(f.page!);
    expect(controls.map(control=>control.reorder?.index)).toEqual([0,1,2,3,4,5,6,7]);
    expect(controls.every(control=>control.reorder?.group==='starting-pawns'&&control.reorder.split===3)).toBe(true);
    expect(controls.every(control=>control.hint?.includes('Glisser'))).toBe(true);
  });
  it('moves a left-behind candidate into the starting group at its final index, keeping the group sizes',async()=>{
    const f=createPawnsUiHarness();await f.enterPawns();const roster=createStartingCandidateRoster(PAWNS_UI_SEED),moved=roster[5]!.serial;
    await candidates(f.page!)[5]!.reorder!.onReorder(5,1);
    const expected=[...roster];expected.splice(1,0,expected.splice(5,1)[0]!);
    expect(f.order()).toEqual(expected.map(person=>person.serial));
    // The moved candidate is shown, and the old third candidate now stays behind.
    expect(f.page!.detailsKey).toBe(String(moved));
    const boundary=f.page!.rows.findIndex(row=>row.id==='party-reserve-heading');
    expect(f.page!.rows.filter((row,index)=>/^candidate-\d+$/.test(row.id)&&index<boundary)).toHaveLength(3);
    expect(f.backend.start).not.toHaveBeenCalled();expect(f.sourceUnchanged()).toBe(true);
  });
  it('ignores a stale drag whose index no longer names the dragged candidate',async()=>{
    const f=createPawnsUiHarness();await f.enterPawns();const before=f.order(),stale=candidates(f.page!)[2]!.reorder!;
    await candidates(f.page!)[0]!.reorder!.onReorder(0,4);const after=f.order();expect(after).not.toEqual(before);
    await stale.onReorder(2,7);expect(f.order()).toEqual(after);
  });
});

describe('the loading screen has no window',()=>{
  const view=()=>{const model=new LaunchProgress('load',0,false);model.report('scene',120,290);return model.view(12_000);};
  it('places the title, one large centred bar and the step line on the illustration',()=>{
    const page=buildNativeLaunchPage(view(),undefined,'Une astuce.');
    expect(page.layout).toBe('launch');
    const box=layoutNativePage(page,viewport,true,measure),parts=box.launchParts!;
    expect([box.x,box.y,box.width,box.height]).toEqual([0,0,viewport.width,viewport.height]);
    expect(box.rows).toEqual([]);expect(box.actions).toEqual([]);
    expect(parts.bar.width).toBe(NATIVE_LAUNCH.barWidth);expect(parts.bar.x*2+parts.bar.width).toBe(viewport.width);
    expect(parts.title.y+parts.title.height).toBeLessThan(parts.bar.y);expect(parts.bar.y+parts.bar.height).toBeLessThan(parts.line.y);
    expect(parts.tip!.y).toBeGreaterThan(parts.line.y+parts.line.height);expect(parts.message).toBeUndefined();
  });
  it('shows a stalled load with its message and its stop action under the bar',()=>{
    const stop=vi.fn(),page=buildNativeLaunchPage(view(),{message:'La simulation ne signale plus d’avancement.',onStop:stop});
    const box=layoutNativePage(page,{width:900,height:600},true,measure),parts=box.launchParts!;
    expect(parts.message!.y).toBeGreaterThan(parts.line.y);expect(box.actions.map(action=>action.control.id)).toEqual(['launch-stop']);
    expect(box.actions[0]!.y).toBeGreaterThan(parts.message!.y+parts.message!.height-1);expect(box.actions[0]!.y+box.actions[0]!.height).toBeLessThanOrEqual(600);
  });
});

describe('pregame pages keep their margins and shared sizes',()=>{
  const importPage=():NativePage=>({id:'front-rimworld',title:'Importer',layout:'setup',setupCatalogueWidth:240,
    rows:[...['Résumé','Monde','Date et saison','Colons et autres personnes'].map((label,index):NativeRow=>({id:'view-'+index,label:'',region:'catalogue',controls:[button('view-'+index,label)]})),
      {id:'heading-a',label:'Colonie',emphasis:'heading',region:'details'},
      ...Array.from({length:8},(_,index):NativeRow=>({id:'fact-'+index,label:'Fait '+index,value:'Valeur',dense:true,region:'details'})),
      {id:'heading-b',label:'Bilan',emphasis:'heading',region:'details'},{id:'fact-last',label:'Dernier',value:'Valeur',dense:true,region:'details'}],
    actions:[button('cancel','Annuler'),button('report','Télécharger le rapport'),button('play','Jouer cette colonie')]});
  it('gives a navigation column one width and one height, clear of the dossier and its scroll bar',()=>{
    const box=layoutNativePage(importPage(),viewport,true,measure),catalogue=box.regions.catalogue!,details=box.regions.details!;
    const buttons=box.rows.filter(row=>row.row.region==='catalogue').map(row=>row.controls[0]!);
    expect(new Set(buttons.map(control=>control.width)).size).toBe(1);expect(new Set(buttons.map(control=>control.height)).size).toBe(1);
    expect(buttons[0]!.height).toBe(NATIVE_FRONT_SPACING.navigationHeight);
    expect(details.x-(catalogue.x+catalogue.width)).toBeGreaterThanOrEqual(NATIVE_WINDOW.scrollbar+12);
    // The second heading has air above the facts before it.
    const fact=box.rows.find(row=>row.row.id==='fact-7')!,heading=box.rows.find(row=>row.row.id==='heading-b')!;
    expect(heading.top-(fact.top+fact.height)).toBeGreaterThanOrEqual(NATIVE_FRONT_SPACING.headingBefore);
    // Footer actions share the creation pages' minimum width and one height.
    expect(box.actions.every(action=>action.width>=150&&action.height===box.actions[0]!.height)).toBe(true);
    expect(box.actions.at(-1)!.x+box.actions.at(-1)!.width).toBeCloseTo(box.width-18-12,5);
  });
  it('fits the home paper and short confirmations to their content, keeping the home anchor',()=>{
    const home:NativePage={id:'front-home',title:'Elsewhere',subtitle:'Trois vies.',layout:'home',setupAnchor:'right',width:NATIVE_HOME.width,height:NATIVE_HOME.height,
      rows:['Tutoriel','Nouvelle partie','Charger','Options'].map((label,index):NativeRow=>({id:'home-'+index,label:'',region:'catalogue',controls:[button('home-'+index,label)]}))};
    const box:NativePageBox=layoutNativePage(home,viewport,true,measure);
    expect(box.height).toBeLessThan(NATIVE_HOME.height);expect(box.y).toBe((viewport.height-NATIVE_HOME.height)/2+NATIVE_HOME.offsetY);
    expect(box.displayTitle).toBeDefined();expect(box.displayTitle!.x+box.displayTitle!.width).toBeLessThan(0);
    const last=box.rows.at(-1)!.controls[0]!;expect(box.header+last.y+last.height).toBeLessThanOrEqual(box.height-box.footer);
    const message=layoutNativePage({id:'confirm',title:'Confirmer',layout:'message',modal:true,rows:[{id:'text',label:'Confirmer la case 12 ?'}],actions:[button('no'),button('yes')]},viewport,true,measure);
    expect(message.height).toBeLessThan(NATIVE_MESSAGE.height);expect(message.width).toBe(NATIVE_MESSAGE.width);
    expect(message.header+message.actions[0]!.y).toBeGreaterThan(message.body.y+message.contentHeight);
  });
});
