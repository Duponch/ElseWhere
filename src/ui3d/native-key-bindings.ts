import type {NativeControl,NativePage,NativeRow} from './native-contract';
import {KEY_BINDINGS,KEY_BINDING_CATEGORIES,assignKey,checkedKeyPreferences,clearKey,defaultKeyCode,defaultKeyPreferences,resetKey,type KeyBindingId,type KeyPreferences,type KeySlot} from '../ui/key-bindings';
import {physicalKeyLabel} from '../ui/physical-keys';

/** Core `Dialog_KeyBindings` (700 × 760, two keys a command, Cancel, Reset,
 * OK) and `Dialog_DefineBinding` (400 × 200, the next key pressed). A copy of
 * the choices is edited; only OK keeps it. */
export interface KeyBindingPages {isOpen():boolean;open():void;close():void;render():NativePage;}
export function createKeyBindingPages(host:{
  control:(id:string,label:string,action:()=>unknown,disabled?:boolean,active?:boolean)=>NativeControl;
  paint:()=>void;
  current:()=>KeyPreferences;
  save:(data:KeyPreferences)=>unknown;
}):KeyBindingPages {
  let draft:KeyPreferences|undefined,asking:{id:KeyBindingId;slot:KeySlot;menu?:true}|undefined,message='';
  const name=(id:KeyBindingId)=>KEY_BINDINGS.find(def=>def.id===id)!.label,keyName=(code:string)=>code?physicalKeyLabel(code):'—';
  const close=():void=>{draft=undefined;asking=undefined;message='';};
  const slotName=(slot:KeySlot)=>slot==='a'?'première touche':'seconde touche';
  function list(data:KeyPreferences):NativePage {
    const rows:NativeRow[]=[];if(message)rows.push({id:'keys-message',label:message});
    let category='';
    for(const def of KEY_BINDINGS){
      if(def.category!==category){category=def.category;rows.push({id:`keys-category-${category}`,label:KEY_BINDING_CATEGORIES[def.category].label,emphasis:'heading'});}
      rows.push({id:`keys-${def.id}`,label:def.label,labelWidth:330,dense:true,controls:(['a','b'] as const).map(slot=>({
        ...host.control(`key-${def.id}-${slot}`,keyName(data[def.id][slot]),()=>{asking={id:def.id,slot};message='';}),
        hint:`${def.label} · ${slotName(slot)}\nClic : choisir une autre touche. Clic droit : revenir à la touche d’origine ou l’effacer.`,
        onSecondary:()=>{asking={id:def.id,slot,menu:true};message='';host.paint();}}))});
    }
    return {id:'key-bindings',title:'Configuration du clavier',layout:'dialog',width:700,height:760,modal:true,forcePause:true,closeOwnsNavigation:true,rows,
      actions:[host.control('keys-cancel','Annuler',close),host.control('keys-reset','Réinitialiser',()=>{draft=defaultKeyPreferences();message='';}),
        host.control('keys-accept','OK',()=>{const chosen=checkedKeyPreferences(draft!);close();return host.save(chosen);})],
      onClose:()=>{close();host.paint();}};
  }
  function question(data:KeyPreferences,{id,slot,menu}:NonNullable<typeof asking>):NativePage {
    const back=():void=>{asking=undefined;host.paint();},keep=host.control('key-keep','Annuler',()=>{asking=undefined;});
    const common={id:`key-define-${menu?'menu':'key'}`,title:`${name(id)} · ${slotName(slot)}`,layout:'message' as const,width:400,height:200,modal:true,forcePause:true,closeOwnsNavigation:true as const,onClose:back};
    if(menu)return {...common,rows:[{id:'key-menu',label:`Touche actuelle : ${keyName(data[id][slot])}. Touche d’origine : ${keyName(defaultKeyCode(id,slot))}.`}],
      actions:[keep,host.control('key-default','Touche d’origine',()=>{draft=resetKey(draft!,id,slot);asking=undefined;}),host.control('key-clear','Effacer',()=>{draft=clearKey(draft!,id,slot);asking=undefined;})]};
    return {...common,rows:[{id:'key-press',label:'Appuyez sur une touche, ou sur Échap pour garder la touche actuelle.'}],actions:[keep],
      captureKey:code=>{
        if(code!=='Escape'){const next=assignKey(draft!,id,slot,code);draft=next.data;message=next.erased.length?`Touche retirée de : ${next.erased.map(name).join(', ')}.`:'';}
        asking=undefined;host.paint();
      }};
  }
  return {isOpen:()=>!!draft,open(){draft=host.current();asking=undefined;message='';},close,render:()=>asking?question(draft!,asking):list(draft!)};
}
