import type {Command,World} from '../sim/types';
import {COLONY_NAME_LIMIT_657,namingDue657,validColonyName657} from '../sim/names-657';
import {isColonist} from '../sim/affiliation';
import {registeredMapId} from '../sim/world-map-context';
import {suggestFactionName657,suggestSettlementName657,type NameRandom657} from '../ui/colony-name-suggestions-657';
import type {NativeControl,NativePage,NativeRow,NativeUiActions,NativeUiState} from './native-contract';

const INVALID='Ce nom n’est pas valable : 1 à 64 caractères, sans \\ / : * ? " < > | ni crochets.';
async function run(command:(command:Command)=>Promise<unknown>,order:Command):Promise<void> {
 const result=await command(order);
 if(result&&typeof result==='object'&&'ok'in result&&result.ok===false)throw Error('reason'in result?String(result.reason):'La commande a été refusée.');
}

/** Core Dialog_Rename: one text field and OK. It holds a draft only; the
 * Worker decides, and its refusal stays readable in the window. */
export function createRenameDialog657(initial:NativeUiState,options:{id:string;title:string;value:string;maxLength:number;hint?:string;order:(name:string)=>Command},
 actions:NativeUiActions,close:()=>void,repaint:()=>void,isCurrent:()=>boolean=()=>true):(state:NativeUiState)=>NativePage {
 const epoch=initial.epoch,mapId=registeredMapId(initial.world!),seed=initial.world!.seed;
 let draft=options.value,error='',pending=false;
 const accept=async():Promise<void>=>{
  if(pending||!isCurrent())return;error='';
  try{
   const state=actions.readState?.()??initial,world=state.world;
   if(!world||state.epoch!==epoch||world.seed!==seed||registeredMapId(world)!==mapId)throw Error('La carte a changé.');
   if(!draft.trim())throw Error('Saisissez un nom.');
   pending=true;await run(actions.command,options.order(draft.trim()));close();actions.refresh();return;
  }catch(cause){error=cause instanceof Error?cause.message:String(cause);}finally{pending=false;}
  repaint();
 };
 return state=>{
  const rows:NativeRow[]=[{id:`${options.id}-input`,label:'Nom',hint:options.hint,input:{value:draft,maxLength:options.maxLength,onCommit:value=>{if(pending)return false;draft=value;error='';repaint();}}}];
  if(error)rows.push({id:`${options.id}-error`,label:error});
  return {id:options.id,title:options.title,rows,layout:'dialog',modal:true,forcePause:true,width:480,closeOwnsNavigation:true,onClose:close,onCancel:close,onAccept:accept,
   actions:[{id:`${options.id}-cancel`,label:'Annuler',disabled:pending,onActivate:close},{id:`${options.id}-accept`,label:'OK',disabled:pending||state.busy,onActivate:accept}]};
 };
}

export const COLONY_NAMING_ID_657='colony-names-657';
export interface ColonyNamingHost657 {
 readState:()=>{world?:World;epoch?:number;blocked:boolean};
 command:(command:Command)=>Promise<unknown>;
 show:(page:NativePage)=>void;remove:(id:string)=>void;repaint:()=>void;notify:(message:string)=>void;random?:NameRandom657;
}
/** Dialog_NamePlayerFaction, Dialog_NamePlayerSettlement or the window with
 * both: a colonist suggests it, the game waits, and only OK closes it. */
export function createColonyNaming657(host:ColonyNamingHost657):{update:()=>void} {
 const random=host.random??Math.random;
 let session:{epoch:number|undefined;map:number;speaker:string;tribe:boolean;faction?:string;settlement?:string;error:string;pending:boolean}|undefined;
 const button=(id:string,label:string,onActivate:NativeControl['onActivate'],disabled=false):NativeControl=>({id,label,disabled,onActivate});
 const accept=async():Promise<void>=>{
  const open=session;if(!open||open.pending)return;open.error='';
  if(open.faction!==undefined&&!validColonyName657(open.faction)||open.settlement!==undefined&&!validColonyName657(open.settlement))open.error=INVALID;
  else{
   open.pending=true;
   try{
    await run(host.command,{type:'colony-names-657',...open.faction!==undefined?{faction:open.faction.trim()}:{},...open.settlement!==undefined?{settlement:open.settlement.trim()}:{}});
    if(session===open){session=undefined;host.remove(COLONY_NAMING_ID_657);}
    host.notify(open.faction!==undefined&&open.settlement!==undefined?`Votre faction s’appelle désormais ${open.faction.trim()}, et votre colonie ${open.settlement.trim()}.`:open.faction!==undefined?`Votre faction s’appelle désormais ${open.faction.trim()}.`:`Votre colonie s’appelle désormais ${open.settlement!.trim()}.`);
   }catch(cause){open.error=cause instanceof Error?cause.message:String(cause);}finally{open.pending=false;}
  }
  host.repaint();
 };
 const page=():NativePage=>{
  const open=session!,rows:NativeRow[]=[];
  const field=(key:'faction'|'settlement',message:string,label:string,suggest:(tribe:boolean,random:NameRandom657)=>string):void=>{
   rows.push({id:`colony-name-${key}-message`,label:message,presentation:'plain'},
    {id:`colony-name-${key}`,label,input:{value:open[key]!,maxLength:COLONY_NAME_LIMIT_657,onCommit:value=>{if(open.pending)return false;open[key]=value;open.error='';host.repaint();}},
     controls:[button(`colony-name-${key}-random`,'Au hasard',()=>{open[key]=suggest(open.tribe,random);open.error='';host.repaint();},open.pending)]});
  };
  if(open.faction!==undefined)field('faction',`${open.speaker} pense que votre groupe devrait se donner un nom. Comment s’appelle-t-il ?`,'Votre faction',suggestFactionName657);
  if(open.settlement!==undefined)field('settlement',open.faction!==undefined?'Et cet endroit, comment s’appelle-t-il ?':`${open.speaker} pense que cet endroit mérite un nom. Comment l’appeler ?`,'Votre colonie',suggestSettlementName657);
  if(open.error)rows.push({id:'colony-name-error',label:open.error});
  return {id:COLONY_NAMING_ID_657,title:open.faction!==undefined?'Un nom pour votre faction':'Un nom pour votre colonie',rows,layout:'dialog',modal:true,forcePause:true,closable:false,windowLayer:'dialog',width:640,onAccept:accept,
   actions:[button('colony-name-accept','OK',accept,open.pending)]};
 };
 return {update(){
  const {world,epoch,blocked}=host.readState();
  if(session&&(!world||session.epoch!==epoch||session.map!==(registeredMapId(world)??0))){session=undefined;host.remove(COLONY_NAMING_ID_657);}
  if(!session){
   if(!world||blocked)return;
   const due=namingDue657(world);if(!due)return;
   const people=world.pawns.filter(p=>isColonist(p)&&!p.prisoner&&p.state!=='dead'&&!p.health?.death),registry=world.worldFactions;
   const tribe=registry?.factions.find(f=>f.id===registry.playerFactionId)?.def==='PlayerTribe';
   session={epoch,map:registeredMapId(world)??0,speaker:people[Math.min(people.length-1,Math.floor(random()*people.length))]!.name,tribe,error:'',pending:false,
    ...due.faction?{faction:suggestFactionName657(tribe,random)}:{},...due.settlement?{settlement:suggestSettlementName657(tribe,random)}:{}};
  }
  host.show(page());
 }};
}
