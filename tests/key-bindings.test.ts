import {existsSync,readFileSync} from 'node:fs';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {KEY_BINDINGS,KEY_BINDING_CATEGORIES,assignKey,cameraDollyDirection,checkedKeyPreferences,clearKey,conflictingBindings,defaultKeyPreferences,keyBound,mainKeyCode,mainKeyLabel,parseKeyPreferences,resetKey,serializeKeyPreferences,setKeyPreferences,withKeyNames,withRotationKeys} from '../src/ui/key-bindings';
import {mainTabForKey,paletteToolForKey,toolKeyLabel} from '../src/ui/main-tab-hotkeys';
import {toolDefinitions} from '../src/ui/layout';
import {createKeyBindingPages} from '../src/ui3d/native-key-bindings';
import type {NativeControl,NativePage} from '../src/ui3d/native-contract';

afterEach(()=>setKeyPreferences(defaultKeyPreferences()));
const key=(code:string)=>({code});

describe('Core KeyBindings.xml',()=>{
  it('every command has the category and the default keys of Core',()=>{
    const root='E:/Steam/steamapps/common/RimWorld/Data/Core/Defs/Misc/KeyBindings/';
    if(!existsSync(root))return;
    const unity:Record<string,string>={UpArrow:'ArrowUp',DownArrow:'ArrowDown',LeftArrow:'ArrowLeft',RightArrow:'ArrowRight',KeypadMultiply:'NumpadMultiply',LeftAlt:'AltLeft',RightAlt:'AltRight',LeftControl:'ControlLeft',RightControl:'ControlRight'};
    const code=(name:string)=>unity[name]??(/^[A-Z]$/.test(name)?`Key${name}`:/^Alpha\d$/.test(name)?`Digit${name.slice(5)}`:name);
    const text=readFileSync(`${root}KeyBindings.xml`,'utf8'),parents:Record<string,string>={GameMapKeyBinding:'GameMapCamera',GameKeyBinding:'Game',MiscKeyBinding:'SelectionMisc',SelectionSpecialKeyBinding:'SelectionSpecial',ArchitectBase:'Architect'};
    const tag=(body:string,name:string)=>new RegExp(`<${name}>([^<]*)</${name}>`).exec(body)?.[1];
    const core=new Map([...text.matchAll(/<KeyBindingDef ParentName="(\w+)">([\s\S]*?)<\/KeyBindingDef>/g)].map(m=>[tag(m[2]!,'defName')!,{category:tag(m[2]!,'category')??parents[m[1]!],a:code(tag(m[2]!,'defaultKeyCodeA')??''),b:code(tag(m[2]!,'defaultKeyCodeB')??'')}]));
    for(const def of KEY_BINDINGS.filter(def=>def.category!=='MainTabs'))expect({id:def.id,category:def.category,a:def.a,b:def.b??''}).toEqual({id:def.id,...core.get(def.id)});
    // What Core lists and Elsewhere does not offer yet: named, never silent.
    const missing=[...core].filter(([id,def])=>def.category&&!KEY_BINDINGS.some(row=>row.id===id)).map(([id])=>id);
    expect(missing).toEqual(['Accept','Cancel','TimeSpeed_Ultrafast','ShowEyedropper','Designator_ShapeSnap']);
    const categories=readFileSync(`${root}KeyBindingCategories.xml`,'utf8');
    for(const [id,row] of Object.entries(KEY_BINDING_CATEGORIES)){
      const body=[...categories.matchAll(/<KeyBindingCategoryDef>([\s\S]*?)<\/KeyBindingCategoryDef>/g)].map(m=>m[1]!).find(text=>tag(text,'defName')===id)!;
      const checks=[...body.matchAll(/<li>(\w+)<\/li>/g)].map(m=>m[1]!).filter(name=>name!=='Development');
      expect([...row.checks].sort()).toEqual(checks.sort());
    }
  });
  it('the defaults have no conflict of their own but the shared rotation keys',()=>{
    const data=defaultKeyPreferences();
    for(const def of KEY_BINDINGS)for(const code of [def.a,def.b??''])expect(conflictingBindings(data,def.id,code)).toEqual([]);
    expect(checkedKeyPreferences(data)).toEqual(data);
  });
});

describe('Core KeyPrefsData',()=>{
  it('a key taken by a conflicting command leaves it; a command of an unchecked category keeps it',()=>{
    // G shows the room statistics (Game). The camera checks Game: G leaves it.
    const taken=assignKey(defaultKeyPreferences(),'MapDolly_Up','b','KeyG');
    expect(taken.erased).toEqual(['ToggleRoomStatsDisplay']);expect(taken.data.ToggleRoomStatsDisplay).toEqual({a:'',b:''});expect(taken.data.MapDolly_Up).toEqual({a:'KeyW',b:'KeyG'});
    // Architect does not check SelectionMisc: B stays on Misc1.
    const shared=assignKey(defaultKeyPreferences(),'Designator_Cancel','a','KeyB');
    expect(shared.erased).toEqual([]);expect(shared.data.Misc1.a).toBe('KeyB');
    // Default and clear, the right-click menu.
    expect(resetKey(taken.data,'ToggleRoomStatsDisplay','a').ToggleRoomStatsDisplay.a).toBe('KeyG');expect(clearKey(shared.data,'Misc1','a').Misc1.a).toBe('');
    // ErrorCheck: the key put back by hand conflicts, the changed one returns to its default.
    const checked=checkedKeyPreferences(resetKey(taken.data,'ToggleRoomStatsDisplay','a'));
    expect(checked.MapDolly_Up.b).toBe('ArrowUp');expect(checked.ToggleRoomStatsDisplay.a).toBe('KeyG');
  });
  it('keeps only the differences and survives a damaged record',()=>{
    const changed=assignKey(defaultKeyPreferences(),'TogglePause','b','KeyG').data,text=serializeKeyPreferences(changed);
    expect(JSON.parse(text)).toEqual({TogglePause:{b:'KeyG'},ToggleRoomStatsDisplay:{a:''}});
    expect(parseKeyPreferences(text)).toEqual(changed);expect(serializeKeyPreferences(defaultKeyPreferences())).toBe('{}');
    for(const bad of [null,'','{','[]','3','{"TogglePause":4}','{"TogglePause":{"a":"<b>"}}','{"Unknown":{"a":"KeyA"}}'])expect(parseKeyPreferences(bad)).toEqual(defaultKeyPreferences());
  });
});

describe('the game reads the player’s keys',()=>{
  it('camera, tabs, palettes, commands and printed keys follow the choice',()=>{
    expect(cameraDollyDirection('KeyW')).toBe('up');expect(mainTabForKey(key('F1'))).toBe('work');expect(paletteToolForKey('orders',key('KeyL'))).toBe('mine');expect(paletteToolForKey('zones',key('KeyB'))).toBe('stockpile');
    let data=assignKey(defaultKeyPreferences(),'MapDolly_Up','a','Numpad8').data;
    data=assignKey(data,'MainTab_Work','a','Numpad1').data;data=assignKey(data,'Misc10','a','Numpad5').data;data=assignKey(data,'Misc10','b','Numpad0').data;
    setKeyPreferences(data);
    expect(cameraDollyDirection('KeyW')).toBeUndefined();expect(cameraDollyDirection('Numpad8')).toBe('up');expect(cameraDollyDirection('ArrowUp')).toBe('up');
    expect(mainTabForKey(key('F1'))).toBeUndefined();expect(mainTabForKey(key('Numpad1'))).toBe('work');
    expect(paletteToolForKey('orders',key('KeyL'))).toBeUndefined();expect(paletteToolForKey('orders',key('Numpad0'))).toBe('mine');
    expect(toolKeyLabel('orders','mine')).toBe('Pavé 5');expect(mainKeyCode('Misc10')).toBe('Numpad5');expect(keyBound('Misc10',key('Numpad0'))).toBe(true);
    expect(withKeyNames('Miner ({touche:Misc10}), {touche:Rien}')).toBe('Miner (Pavé 5), {touche:Rien}');
    setKeyPreferences(clearKey(clearKey(data,'Misc10','a'),'Misc10','b'));expect(mainKeyLabel('Misc10')).toBe('');expect(withKeyNames('{touche:Misc10}')).toBe('sans touche');
  });
  it('every palette letter of the tool list is a real binding',()=>{
    for(const tool of toolDefinitions)if((tool.category==='orders'||tool.category==='zones')&&/^[A-Z]$/.test(tool.key))expect([tool.id,toolKeyLabel(tool.category,tool.id)]).toEqual([tool.id,tool.key]);
    expect(withRotationKeys('Lit · Q / E pour tourner')).toBe('Lit · Q / E pour tourner');
  });
});

describe('Dialog_KeyBindings and Dialog_DefineBinding',()=>{
  const fixture=()=>{
    const save=vi.fn();let page:NativePage|undefined;
    const control=(id:string,label:string,action:()=>unknown):NativeControl=>({id,label,onActivate:async()=>{await action();paint();}});
    const paint=():void=>{page=pages.isOpen()?pages.render():undefined;};
    const pages=createKeyBindingPages({control,paint,current:defaultKeyPreferences,save});pages.open();paint();
    const find=(id:string)=>[...page!.rows.flatMap(row=>row.controls??[]),...page!.actions??[]].find(row=>row.id===id)!;
    return {save,page:()=>page,find,click:async(id:string)=>{await find(id).onActivate();},right:async(id:string)=>{await find(id).onSecondary!();}};
  };
  it('lists every command, waits for a key and saves only on OK',async()=>{
    const f=fixture();expect(f.page()).toMatchObject({title:'Configuration du clavier',width:700,height:760});
    expect(f.page()!.rows.filter(row=>row.controls?.length===2)).toHaveLength(KEY_BINDINGS.length);expect(f.page()!.rows.filter(row=>row.emphasis==='heading')).toHaveLength(6);
    await f.click('key-TogglePause-b');expect(f.page()!.layout).toBe('message');
    f.page()!.captureKey!('KeyG');expect(f.find('key-TogglePause-b').label).toBe('G');expect(f.find('key-ToggleRoomStatsDisplay-a').label).toBe('—');
    expect(f.page()!.rows[0]!.label).toBe('Touche retirée de : Statistiques des pièces.');expect(f.save).not.toHaveBeenCalled();
    // Escape keeps the current key; the right click offers the default and no key.
    await f.click('key-TogglePause-b');f.page()!.captureKey!('Escape');expect(f.find('key-TogglePause-b').label).toBe('G');
    await f.right('key-ToggleRoomStatsDisplay-a');await f.click('key-default');expect(f.find('key-ToggleRoomStatsDisplay-a').label).toBe('G');
    await f.right('key-ToggleRoomStatsDisplay-a');await f.click('key-clear');expect(f.find('key-ToggleRoomStatsDisplay-a').label).toBe('—');
    await f.click('keys-accept');expect(f.page()).toBeUndefined();expect(f.save).toHaveBeenCalledTimes(1);
    expect(f.save.mock.calls[0]![0]).toMatchObject({TogglePause:{a:'Space',b:'KeyG'},ToggleRoomStatsDisplay:{a:'',b:''}});
  });
  it('Annuler forgets the copy, Réinitialiser brings every default back',async()=>{
    const f=fixture();await f.click('key-Misc1-a');f.page()!.captureKey!('Numpad3');await f.click('keys-reset');expect(f.find('key-Misc1-a').label).toBe('B');
    await f.click('keys-cancel');expect(f.page()).toBeUndefined();expect(f.save).not.toHaveBeenCalled();
  });
});
