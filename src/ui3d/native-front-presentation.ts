import type {NativeControl,NativePage,NativeRow} from './native-contract';
import {NATIVE_CREATION,NATIVE_HOME} from './native-front-metrics';
import {NATIVE_WINDOW} from './native-ui-scale';

export type NativeFrontScreen='home'|'scenario'|'scenario-editor'|'story'|'world'|'site'|'pawns'|'load'|'tests'|'options'|'rimworld';
interface FrontPresentation {
  button:(id:string,label:string,action:()=>unknown,disabled?:boolean,active?:boolean)=>NativeControl;
  field:(id:string,label:string,value:string,commit:(value:string)=>unknown,kind?:'text'|'number',maxLength?:number)=>NativeRow;
  tests:{selected?:string;search:string};
}
const dimensions:Record<NativeFrontScreen,number>={home:NATIVE_HOME.width,scenario:NATIVE_CREATION.width,'scenario-editor':NATIVE_CREATION.width,story:NATIVE_CREATION.width,world:NATIVE_CREATION.width,site:1260,pawns:NATIVE_CREATION.width,load:900,tests:1100,options:900,rimworld:1000};
const normalize=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr');
/** Presentation only. The original guarded controls keep their callbacks;
 * selection, search and grouping never stand in for a generation/load ACK. */
export function presentNativeFront(page:NativePage,screen:NativeFrontScreen,context:FrontPresentation):NativePage {
  page.layout??='setup';page.width??=dimensions[screen];page.height??=764;
  page.rows=page.rows.map(row=>row.id==='front-error'||row.id==='front-status'?{...row,region:'navigation' as const}:row);
  page.contentKey??='front-'+screen;
  const notices=page.rows.filter(row=>row.region==='navigation'),content=page.rows.filter(row=>row.region!=='navigation');
  if(screen==='scenario-editor'){page.setupProfile='scenario';page.width=NATIVE_CREATION.width;page.height=NATIVE_CREATION.height;}
  if(screen==='scenario'||screen==='story'||screen==='world'||screen==='site'||screen==='pawns'){
    page.setupProfile=screen;
    if(screen!=='site'){page.width=NATIVE_CREATION.width;page.height=NATIVE_CREATION.height;}
  }
  if(screen==='home'){
    page.layout='home';page.setupAnchor='right';page.width=NATIVE_HOME.width;page.height=NATIVE_HOME.height;
    page.rows=[...notices,...content.map(row=>({...row,label:row.controls?.length?'':row.label,region:row.id==='home-help'?'details' as const:'catalogue' as const,controlStyle:'button' as const}))];
  }else if(screen==='scenario'||screen==='scenario-editor'){
    page.setupCatalogueWidth=Math.round((NATIVE_CREATION.width-NATIVE_WINDOW.margin*2)*NATIVE_CREATION.scenarioFraction);
    page.rows=[...notices,...content.map(row=>({...row,region:row.region??'details'}))];
  }else if(screen==='story'){
    page.setupCatalogueWidth=NATIVE_CREATION.storytellerWidth;
    const narrator=content.find(row=>row.id==='narrator'),difficulty=content.find(row=>row.id==='difficulty'),saving=content.find(row=>row.id==='saving');
    const selectedDifficulty=difficulty?.controls?.some(control=>control.active&&!control.disabled),selectedSaving=saving?.controls?.some(control=>control.active&&!control.disabled);
    const rows:NativeRow[]=[...notices];
    if(narrator){
      const choice=(id:string,label:string,disabled:boolean,active=false):NativeRow=>({id,region:'catalogue',label:'',controlStyle:'button',controls:[{...context.button(id==='narrator-choice'?'narrator-current':id,label,()=>undefined,disabled,active),icon:'people',caption:disabled?'Indisponible':'Disponible'}]});
      // Schema 646: Cassandra, Phoebe and Randy are all chosen here.
      const pick=(id:string,row:string)=>{const found=narrator.controls?.find(control=>control.id===id);return {id:row,region:'catalogue' as const,label:'',controlStyle:'button' as const,controls:[{...found!,icon:'people' as const,caption:'Disponible'}]} satisfies NativeRow;};
      if(narrator.controls?.length)rows.push(pick('narrator-current','narrator-choice'),pick('narrator-phoebe','narrator-phoebe'),pick('narrator-randy','narrator-randy'));
      else rows.push(choice('narrator-choice',narrator.label,false,true),choice('narrator-phoebe','Phoebe Amicale',true),choice('narrator-randy','Randy Aléatoire',true));
      const {controls:_controls,...description}=narrator;rows.push({...description,region:'details'});
    }
    for(const [row,column]of [[difficulty,0],[saving,1]] as const){
      if(!row)continue;rows.push({id:row.id+'-heading',label:row.label,region:'details',setupColumn:column,emphasis:'heading'});
      for(const [index,control]of (row.controls??[]).entries())rows.push({id:row.id+'-choice-'+index,label:'',region:'details',setupColumn:column,controlStyle:'button',controls:[{...control,presentation:'radio'}]});
      if(row.detail)rows.push({id:row.id+'-detail',label:row.detail,region:'details',setupColumn:column,emphasis:'muted'});
    }
    // Schema 646: the Custom difficulty's settings (StorytellerUI), under the save mode.
    for(const row of content)if(row.id.startsWith('difficulty-custom-'))rows.push({...row,region:'details',setupColumn:1,dense:true});
    page.rows=rows;page.actions=page.actions?.map(control=>control.id==='story-next'?{...control,disabled:!!control.disabled||!selectedDifficulty||!selectedSaving}:control);
  }else if(screen==='tests'){
    page.setupCatalogueWidth=460;
    const cards=content.filter(row=>row.id.startsWith('test-')&&row.controls?.some(control=>control.id.startsWith('load-test-')));
    if(!cards.some(row=>row.id===context.tests.selected))context.tests.selected=cards[0]?.id;
    const chosen=cards.find(row=>row.id===context.tests.selected),query=normalize(context.tests.search.trim());
    const matches=cards.filter(row=>!query||normalize(row.controls!.map(control=>[control.label,control.caption,control.description].join(' ')).join(' ')).includes(query));
    const search=context.field('test-catalogue-search','Rechercher une colonie de test',context.tests.search,value=>{context.tests.search=value;});search.region='navigation';search.labelWidth=230;
    const list:NativeRow[]=matches.map(row=>{const load=row.controls!.find(control=>control.id.startsWith('load-test-'))!,download=row.controls!.find(control=>control.id.startsWith('download-test-'));
      return{id:row.id,label:'',region:'catalogue',controlStyle:'button',controls:[context.button('inspect-'+row.id,load.label,()=>{context.tests.selected=row.id;},false,row.id===context.tests.selected),{...load,label:'Charger',presentation:'button',caption:undefined,description:undefined},...(download?[{...download,label:'Télécharger',presentation:'icon' as const,icon:'export',caption:undefined,description:undefined}]:[])]};
    });
    const selectedLoad=chosen?.controls?.find(control=>control.id.startsWith('load-test-'));
    page.rows=[...notices,search,{id:'test-catalogue-count',label:`${matches.length} / ${cards.length} colonies`,region:'navigation'},...list,
      ...(!matches.length?[{id:'test-no-match',label:'Aucune colonie ne correspond à cette recherche.',region:'catalogue' as const}]:[]),
      ...(selectedLoad?[{id:'test-current-details',label:selectedLoad.label,value:selectedLoad.caption,detail:selectedLoad.description,labelWidth:250,region:'details' as const}]:[]),
      ...content.filter(row=>row.id==='test-preservation').map(row=>({...row,region:'details' as const}))];
    page.contentKey='front-tests:'+context.tests.search+':'+context.tests.selected;
  }
  return page;
}
