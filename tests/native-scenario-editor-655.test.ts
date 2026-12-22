import {expect,test} from 'vitest';
import {CLASSIC_SCENARIOS_655} from '../src/sim/scenario-classics-655';
import {SCENARIO_PART_DEFS_655,SCENARIO_PART_FACTS_655,validScenario655,type Scenario655} from '../src/sim/scenario-model-655';
import {randomPart655} from '../src/sim/scenario-random-655';
import type {StartSelection655} from '../src/sim/scenario-start-655';
import {VerseRand} from '../src/sim/verse-rand';
import {encodeScenarioFile655,readScenarioLibrary655} from '../src/ui/scenario-library-655';
import type {NativeControl,NativePage,NativeRow} from '../src/ui3d/native-contract';
import {layoutNativePage} from '../src/ui3d/native-layout';
import {presentNativeFront} from '../src/ui3d/native-front-presentation';
import {createScenarioPages655} from '../src/ui3d/native-scenario-editor-655';
import {scenarioStartDialog655} from '../src/ui3d/native-scenario-start-655';

function editor(first:StartSelection655='crashlanded'){
 const kept=new Map<string,string>(),storage={getItem:(k:string)=>kept.get(k)??null,setItem:(k:string,v:string)=>void kept.set(k,v)};
 let selected=first,opened='scenario',question:Parameters<Parameters<typeof createScenarioPages655>[0]['ask']>[0]|undefined,file:((text:string)=>void)|undefined,seeds=0;const downloads:string[][]=[];
 const control=(id:string,label:string,action:()=>unknown,disabled=false,active=false):NativeControl=>({id,label,disabled,active,onActivate:async()=>{if(!disabled)await action();}});
 const pages=createScenarioPages655({control,input:(id,label,value,commit,kind='text',maxLength)=>({id,label,input:{value,kind,maxLength,onCommit:(text:string)=>commit(text)}} as NativeRow),storage:()=>storage,seed:()=>`graine ${++seeds}`,
  selected:()=>selected,choose:next=>{selected=next;},open:page=>{opened=page;},back:()=>control('front-back','Retour',()=>undefined),ask:value=>{question=value;},download:(name,text)=>downloads.push([name,text]),pickFile:use=>{file=use;}});
 const page=():NativePage=>opened==='scenario-editor'?pages.renderEditor():pages.renderSelect();
 const all=()=>[...page().rows.flatMap(row=>row.controls??[]),...page().actions??[]];
 const find=(id:string)=>{const found=all().find(c=>c.id===id);if(!found)throw Error('Missing '+id);return found;};
 return {storage,downloads,page,find,click:async(id:string)=>{const c=find(id);expect(c.disabled,id).not.toBe(true);await c.onActivate();},pick:async(id:string,value:string)=>{await find(id).select!.onChange(value);},
  type:async(id:string,value:string)=>{await page().rows.find(row=>row.id===id)!.input!.onCommit(value);},get selected(){return selected;},get opened(){return opened;},get question(){return question;},answer:async(other=false)=>{const q=question!;question=undefined;await (other?q.other!.run():q.accept());},file:(text:string)=>file!(text)};
}

test('a built-in scenario is edited as a copy, saved in the library, listed, exported and removed',async()=>{
 const f=editor();await f.click('scenario-editor');expect(f.opened).toBe('scenario-editor');expect(f.page().title).toBe('Éditeur de scénario');
 await f.click('editor-mode');const parts=()=>f.page().rows.filter(row=>/^part-\d+-heading$/.test(row.id)).map(row=>row.label);
 expect(parts()).toHaveLength(CLASSIC_SCENARIOS_655.crashlanded.parts.length);
 await f.type('part-0-count','2');expect(f.page().title).toBe('Éditeur de scénario *');await expect(f.type('part-0-count','40')).rejects.toThrow(/entre/);
 await f.type('editor-name','Mon atterrissage');const before=parts();
 await f.pick('editor-add','NoPossessions');expect(parts()).toHaveLength(before.length+1);
 const last=before.length;expect(f.find(`part-${last}-down`).disabled).toBe(true);await f.click(`part-${last}-up`);expect(parts().at(-1)).toBe(before.at(-1));
 await f.click(`part-${last-1}-remove`);expect(parts()).toEqual(before);
 expect(f.page().rows.find(row=>row.id==='part-0-heading')?.controls).toBeUndefined();
 await f.click('editor-save');expect(f.page().title).toBe('Éditeur de scénario');expect(readScenarioLibrary655(f.storage).map(s=>s.name)).toEqual(['Mon atterrissage']);
 await f.click('editor-next');expect(f.opened).toBe('story');expect((f.selected as Scenario655).parts[0]).toMatchObject({count:2});expect(CLASSIC_SCENARIOS_655.crashlanded.parts[0]).toMatchObject({count:3});
 await editorBack(f);
 expect(f.find('custom-0')).toMatchObject({label:'Mon atterrissage',active:true});await f.click('scenario-export');
 expect(f.downloads[0]![0]).toBe('mon-atterrissage.scenario.json');await f.click('scenario-delete');await f.answer();expect(f.selected).toBe('crashlanded');expect(readScenarioLibrary655(f.storage)).toEqual([]);
 await f.click('scenario-import');f.file(f.downloads[0]![1]!);expect((f.selected as Scenario655).name).toBe('Mon atterrissage');
 await f.click('scenario-import');expect(()=>f.file('{"run":"alert(1)"}')).toThrow();
});
const editorBack=async(f:ReturnType<typeof editor>)=>{await f.click('scenario-editor').catch(()=>undefined);if(f.opened==='scenario-editor')await f.click('front-back');};

test('every part has fields that keep it valid, and the page lays out',()=>{
 const random=new VerseRand(655);
 for(const def of SCENARIO_PART_DEFS_655){
  if(!SCENARIO_PART_FACTS_655[def].removable)continue;
  for(let n=0;n<4;n++){
   const scenario:Scenario655={name:'Essai',summary:'',description:'',faction:'PlayerColony',parts:[...structuredClone(CLASSIC_SCENARIOS_655['naked-brutality'].parts.slice(0,2)) as Scenario655['parts'],randomPart655(def,random,'PlayerColony')]};
   expect(validScenario655(scenario),def).toBe(true);
   const f=editor(scenario);void f.find('scenario-editor').onActivate();const rows=f.page().rows;expect(rows.some(row=>row.id==='part-2-heading'),def).toBe(true);
   for(const row of rows)for(const c of row.controls??[]){if(c.select&&row.id.startsWith('part-'))expect(c.select.options.some(o=>o.value===c.select!.value),`${def} ${c.id}`).toBe(true);}
   const page=f.page();page.id='front-scenario-editor';presentNativeFront(page,'scenario-editor',{} as never);
   expect(()=>layoutNativePage(page,{width:1440,height:900},true,(text,size)=>text.length*size*.53)).not.toThrow();
  }
 }
});

test('a random scenario follows its seed, asks to be saved before going on, and can be played once',async()=>{
 const f=editor();await f.click('scenario-editor');await f.click('editor-randomize');const seen=f.page().rows.filter(row=>row.region!=='catalogue').map(row=>row.label+row.detail);
 await f.type('editor-seed','autre');expect(f.page().rows.filter(row=>row.region!=='catalogue').map(row=>row.label+row.detail)).not.toEqual(seen);
 await f.type('editor-seed','graine 1');expect(f.page().rows.filter(row=>row.region!=='catalogue').map(row=>row.label+row.detail)).toEqual(seen);
 await f.click('editor-next');expect(f.opened).toBe('scenario-editor');expect(f.question?.title).toBe('Enregistrer le scénario ?');await f.answer(true);
 expect(f.opened).toBe('story');expect(validScenario655(f.selected)).toBe(true);expect(readScenarioLibrary655(f.storage)).toEqual([]);
 const g=editor();await g.click('scenario-editor');await g.click('editor-import');g.file(encodeScenarioFile655(f.selected as Scenario655));await g.click('front-back');expect(g.question?.title).toBe('Quitter l’éditeur');
});

test('the start text opens on a new game with any scenario but the tutorial',()=>{
 const world=(extra:object)=>({tick:0,schemaVersion:657,scenario:{id:'crashlanded'},...extra}) as never;
 expect(scenarioStartDialog655(world({}),()=>undefined)?.rows[0]?.label.length).toBeGreaterThan(80);
 const own:Scenario655={name:'Essai',summary:'',description:'',faction:'PlayerColony',parts:[...structuredClone(CLASSIC_SCENARIOS_655.crashlanded.parts.slice(0,2)) as Scenario655['parts'],{def:'GameStartDialog',text:'<b>Bonjour</b>'}]};
 const page=scenarioStartDialog655(world({scenario:{id:'custom'},gameProfile:{scenario655:own}}),()=>undefined);expect(page).toMatchObject({title:'Essai',modal:true,forcePause:true,rows:[{label:'<b>Bonjour</b>'}]});
 expect(scenarioStartDialog655(world({scenario:{id:'custom'},gameProfile:{scenario655:{...own,parts:own.parts.slice(0,2)}}}),()=>undefined)).toBeUndefined();
 expect(scenarioStartDialog655(world({gameProfile:{storyteller:'tutor'}}),()=>undefined)).toBeUndefined();
});
