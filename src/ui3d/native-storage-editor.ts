import type {NativeControl, NativePage, NativeRow} from './native-contract';
import type {StorageControlSettings} from '../ui/storage-item-controls';
import {
  STORAGE_FILTER_TREE, storageTreeSelection, storageTreePermissions,
  storageBranchSpecials660, storageNodeSpecials660, storageSearchNodes, storageNodeState, storageNodeLeaves, STORAGE_LEAVES, type StorageFilterNode, type StorageLeafId,
} from '../ui/storage-filter-tree';
import {WEAPON_QUALITIES, QUALITY_LABELS} from '../sim/equipment-rules';
import {SPECIAL_FILTER_LABELS_660,withSpecialFilters660,type SpecialFilter660,type SpecialRefusals660} from '../sim/special-filters-660';

export interface NativeStorageEditorOptions {
  id:string;
  title:string;
  initial:StorageControlSettings;
  show:(page:NativePage)=>void;
  onApply:(settings:StorageControlSettings)=>void|Promise<unknown>;
  onBack:()=>void;
  applyLabel?:string;
  /** Physical exclusions of a building remain independent of copied policy. */
  fixedAllows?:(item:StorageLeafId)=>boolean;
}

export interface NativeStorageTreeOptions {
  id:string;
  selected:ReadonlySet<StorageLeafId>;
  expanded:ReadonlySet<string>;
  search:string;
  disabled?:boolean;
  fixedAllows?:(item:StorageLeafId)=>boolean;
  onExpand:(id:string)=>void;
  /** Special filters of schema 660 (state of the object, not its kind). */
  refused?:SpecialRefusals660;
  onSpecial?:(filters:readonly SpecialFilter660[],enabled:boolean)=>void|Promise<unknown>;
  onToggle:(node:StorageFilterNode,state:'all'|'none'|'mixed',allowed:readonly StorageLeafId[],specials:readonly SpecialFilter660[])=>void|Promise<unknown>;
  onSetAllowed?:(allowed:readonly StorageLeafId[],enabled:boolean,specials:readonly SpecialFilter660[])=>void|Promise<unknown>;
}

/** Pure projection: never writes to selected/expanded or sends a command.
 * The caller commits only allowed leaves against its own fresh policy. */
export function nativeStorageTreeRows(options:NativeStorageTreeOptions):NativeRow[] {
  const {selected,expanded}=options,rows:NativeRow[]=[];
  const searching=options.search.trim().length>0;
  const visible=searching?storageSearchNodes(options.search):undefined;
  const id=(suffix:string)=>`${options.id}-${suffix}`;
  function visit(node:StorageFilterNode,depth:number,path:string):void {
    if(visible&&!visible.has(node.id))return;
    const leaves=storageNodeLeaves(node),allowed=options.fixedAllows?leaves.filter(options.fixedAllows):leaves;
    const count=allowed.filter(leaf=>selected.has(leaf)).length;
    const kinds=options.fixedAllows?(count===0?'none':count===allowed.length?'all':'mixed'):storageNodeState(node,selected);
    const specials=options.onSpecial?storageBranchSpecials660(node,options.fixedAllows):[];
    // Listing_TreeThingFilter.AllowanceStateOf counts the special filters too.
    const state=kinds==='all'&&specials.some(filter=>options.refused?.[filter])?'mixed':kinds;
    const branch=!!node.children?.length,open=branch&&(searching||expanded.has(node.id));
    const unavailable=allowed.length===0,disabled=!!options.disabled||unavailable;
    const name=path?`${path} → ${node.label}`:node.label;
    const status=unavailable?'Exclusion physique de ce stockage':state==='all'?'Tout autorisé':state==='none'?'Tout interdit':'Partiellement autorisé';
    const controls:NativeControl[]=[];
    if(branch)controls.push({id:id(`node-${node.id}-expand`),label:`${open?'Replier':'Déplier'} ${name}`,glyph:open?'collapse':'expand',onActivate:()=>{if(!disabled&&!searching)options.onExpand(node.id);},
      disabled:disabled||searching,hint:searching?`${name} · déplié par la recherche`:`${open?'Replier':'Déplier'} ${name}`,active:open});
    controls.push({id:id(`node-${node.id}-permission`),label:`${state==='all'?'Interdire':'Autoriser'} ${name}`,glyph:state==='all'?'allow':state==='none'?'forbid':'mixed',onActivate:()=>{if(!disabled)return options.onToggle(node,state,allowed,specials);},
      ...(options.onSetAllowed?{paint:{group:`${options.id}-permissions`,value:state!=='all',apply:(value:string|number|boolean)=>{if(!disabled&&typeof value==='boolean')return options.onSetAllowed!(allowed,value,specials);}}}:{}),
      disabled,active:state==='all',hint:`${name} · ${status}${unavailable?'':` · ${state==='all'?'Interdire':'Autoriser'} ce groupe ou cet objet`}`});
    rows.push({id:id(`node-${node.id}`),label:node.label,hint:`${name} · ${status}`,region:'catalogue',compact:true,presentation:'plain',tree:{depth,state,branch,expanded:open},controls});
    if(open&&options.onSpecial)for(const filter of storageNodeSpecials660(node,options.fixedAllows)){
      const {label,hint}=SPECIAL_FILTER_LABELS_660[filter],ticked=options.refused?.[filter]!==true,toggleId=id(`node-${node.id}-special-${filter}`);
      rows.push({id:toggleId,label:`* ${label}`,hint:`${name} → ${label} · ${ticked?'Autorisé':'Interdit'} · ${hint}`,region:'catalogue',compact:true,presentation:'plain',tree:{depth:depth+1,state:ticked?'all':'none',branch:false,expanded:false},controls:[
        {id:`${toggleId}-permission`,label:`${ticked?'Interdire':'Autoriser'} ${label}`,glyph:ticked?'allow':'forbid',onActivate:()=>{if(!options.disabled)return options.onSpecial!([filter],!ticked);},
          paint:{group:`${options.id}-permissions`,value:!ticked,apply:(value:string|number|boolean)=>{if(!options.disabled&&typeof value==='boolean')return options.onSpecial!([filter],value);}},
          disabled:!!options.disabled,active:ticked,hint:`${label} · ${hint} Ce filtre s’ajoute à la liste des objets autorisés.`},
      ]});
    }
    if(open)for(const child of node.children??[])visit(child,depth+1,name);
  }
  for(const node of STORAGE_FILTER_TREE)visit(node,0,'');
  if(!rows.length)rows.push({id:id('empty'),label:'Aucun objet ni catégorie correspondant.',region:'catalogue',compact:true,presentation:'plain'});
  return rows;
}

/** Presentation draft only. The caller owns permission checks and any command.
 * Requires NativePage.layout:'storage' and NativeRow.tree in native-contract.
 * details/navigation/actions stay fixed; only catalogue is vertically scrolled.
 */
export function createNativeStorageEditor(options:NativeStorageEditorOptions):NativePage {
  const selected=storageTreeSelection(options.initial.filters,options.initial.items);
  const expanded=new Set<string>();
  let search='',priority=options.initial.priority;
  let allowFresh=options.initial.allowFresh!==false,allowRotten=options.initial.allowRotten!==false;
  let refused=options.initial.refused660;
  let qualityStored=!!options.initial.quality,hpStored=!!options.initial.hitPoints;
  let minQuality=options.initial.quality?.min??WEAPON_QUALITIES[0]!;
  let maxQuality=options.initial.quality?.max??WEAPON_QUALITIES[WEAPON_QUALITIES.length-1]!;
  let minHp=options.initial.hitPoints?.min??0,maxHp=options.initial.hitPoints?.max??100;
  let applying=false;
  const id=(suffix:string)=>`${options.id}-${suffix}`;
  const redraw=()=>options.show(make());
  const control=(suffix:string,label:string,onActivate:NativeControl['onActivate'],extra:Partial<NativeControl>={}):NativeControl=>({id:id(suffix),label,onActivate,...extra});
  const setAllowed=(allowed:readonly StorageLeafId[],enabled:boolean)=>{for(const leaf of allowed)if(!options.fixedAllows||options.fixedAllows(leaf)){if(enabled)selected.add(leaf);else selected.delete(leaf);}};
  function change(write:()=>void):void {if(applying)return;write();redraw();}
  function rangeBounds(low:number,high:number|undefined,max:number):readonly [number,number] {
    if(high===undefined||!Number.isInteger(low)||!Number.isInteger(high)||low<0||high>max||low>high)throw Error('Choisissez une plage valide.');
    return [low,high];
  }
  function settings():StorageControlSettings {
    if(!Number.isInteger(priority)||priority<1||priority>5)throw Error('Priorité entière de 1 à 5 requise.');
    if(qualityStored&&(WEAPON_QUALITIES.indexOf(minQuality)<0||WEAPON_QUALITIES.indexOf(maxQuality)<0||WEAPON_QUALITIES.indexOf(minQuality)>WEAPON_QUALITIES.indexOf(maxQuality)))throw Error('La qualité minimale doit être inférieure ou égale à la qualité maximale.');
    if(hpStored)rangeBounds(minHp,maxHp,100);
    return {
      ...storageTreePermissions(selected),priority,allowFresh,allowRotten,
      ...(qualityStored?{quality:{min:minQuality,max:maxQuality}}:{}),
      ...(hpStored?{hitPoints:{min:minHp,max:maxHp}}:{}),
      ...(refused||options.initial.refused660?{refused660:refused}:{}),
    };
  }
  function rangeControl(suffix:string,label:string,min:number,max:number,value:readonly [number,number],format:(value:number)=>string,update:(low:number,high:number)=>void):NativeControl {
    return control(suffix,label,()=>{}, {kind:'range',disabled:applying,slider:{min,max,step:1,value,format,update:(low,high)=>{
      if(applying)return;
      const bounds=rangeBounds(low,high,max);
      if(bounds[0]!==value[0]||bounds[1]!==value[1])change(()=>update(bounds[0],bounds[1]));
    }}});
  }
  function make():NativePage {
    const details=(suffix:string,label:string,controls:NativeControl[]):NativeRow=>({id:id(suffix),label,region:'details',compact:true,presentation:'plain',controls});
    const rows:NativeRow[]=[
      details('priority','Priorité',[control('priority-select',(['','Basse','Normale','Préférée','Importante','Critique'][priority]??String(priority)),()=>{}, {hint:'Priorité du stockage',disabled:applying,select:{value:String(priority),options:([[1,'Basse'],[2,'Normale'],[3,'Préférée'],[4,'Importante'],[5,'Critique']] as const).map(([value,label])=>({value:String(value),label})),onChange:value=>{
        const next=Number(value);if(!Number.isInteger(next)||next<1||next>5)throw Error('Priorité entière de 1 à 5 requise.');change(()=>{priority=next;});
      }}})]),
      details('freshness','Conservation',[
        control('fresh',allowFresh?'✓ Frais':'× Frais',()=>change(()=>{allowFresh=!allowFresh;}),{active:allowFresh,disabled:applying,hint:'Autoriser ou interdire les produits frais'}),
        control('rotten',allowRotten?'✓ Pourris':'× Pourris',()=>change(()=>{allowRotten=!allowRotten;}),{active:allowRotten,disabled:applying,hint:'Autoriser ou interdire les produits pourris'}),
      ]),
      details('quality','Qualité',[rangeControl('quality-range','Qualité',0,WEAPON_QUALITIES.length-1,[WEAPON_QUALITIES.indexOf(minQuality),WEAPON_QUALITIES.indexOf(maxQuality)],value=>QUALITY_LABELS[WEAPON_QUALITIES[value]!],(low,high)=>{qualityStored=true;minQuality=WEAPON_QUALITIES[low]!;maxQuality=WEAPON_QUALITIES[high]!;})]),
      details('hp','Points de vie',[rangeControl('hp-range','Points de vie',0,100,[minHp,maxHp],value=>`${value} %`,(low,high)=>{hpStored=true;minHp=low;maxHp=high;})]),
    ];
    rows.push(
      {id:id('search'),label:'Rechercher',region:'navigation',compact:true,presentation:'plain',input:{value:search,placeholder:'Objet ou catégorie…',maxLength:160,onCommit:value=>{if(!applying){search=value;redraw();}}}},
      {id:id('all'),label:`${selected.size} / ${STORAGE_LEAVES.length}`,hint:'Nombre d’objets autorisés dans le filtre',region:'navigation',compact:true,presentation:'plain',controls:[
        control('clear','Tout effacer',()=>change(()=>{setAllowed(STORAGE_LEAVES,false);refused=undefined;}),{disabled:applying}),
        control('allow','Tout autoriser',()=>change(()=>{setAllowed(STORAGE_LEAVES,true);refused=undefined;}),{disabled:applying}),
      ]},
    );
    rows.push(...nativeStorageTreeRows({id:options.id,selected,expanded,search,disabled:applying,fixedAllows:options.fixedAllows,refused,
      onSpecial:(filters,enabled)=>change(()=>{refused=withSpecialFilters660(refused,filters,enabled);}),
      onExpand:nodeId=>change(()=>{if(expanded.has(nodeId))expanded.delete(nodeId);else expanded.add(nodeId);}),
      onToggle:(_node,state,allowed,specials)=>change(()=>{setAllowed(allowed,state!=='all');refused=withSpecialFilters660(refused,specials,state!=='all');}),
      onSetAllowed:(allowed,enabled,specials)=>change(()=>{setAllowed(allowed,enabled);refused=withSpecialFilters660(refused,specials,enabled);}),
    }));
    return {id:options.id,title:options.title,contentKey:search,layout:'storage',width:480,height:760,rows,modal:true,forcePause:true,onClose:()=>{if(!applying)options.onBack();},actions:[
      control('apply',options.applyLabel??'Appliquer',async()=>{
        if(applying)return;
        const next=settings();applying=true;redraw();
        try {await options.onApply(next);options.onBack();}
        catch(error){applying=false;redraw();throw error;}
      },{disabled:applying}),
      control('back','Retour',()=>{if(!applying)options.onBack();},{disabled:applying}),
    ]};
  }
  return make();
}
