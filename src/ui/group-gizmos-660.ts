import {isAnimalBedKind440} from '../sim/animal-bed-kinds-440';
import {isBedKind} from '../sim/bed-kinds';
import {minifiable} from '../sim/furniture-rules';
import type {GrowingPlant291} from '../sim/forestry-content-291';
import type {LocalOre256} from '../sim/local-ore-scattering-256';
import {SCAN_ORES_412,scanOreLabel412} from '../sim/long-range-scanner-412';
import {foreignMortar644} from '../sim/mortar-404';
import {isPowerConnector} from '../sim/power-grid';
import {FUEL_UNIT_TICKS} from '../sim/fuel';
import {POD_FUEL_CAPACITY_409} from '../sim/transport-pod-content-409';
import type {Command,GrowingZone,Structure,World} from '../sim/types';
import {targetBuildingPlayerUse263} from '../sim/world-target-building-263';
import {growingCultureChoices} from './growing-controls';
import {serviceInspectionActions439} from './service-order-ui-439';
import type {MapObjectSelection} from './map-object-selection';

/* Buttons shared by several selected things, as Core GizmoGridDrawer: the
 * gizmos with the same name, icon and key merge into one, and one click runs
 * it on each thing. For a switch (Command_Toggle), the group shows the first
 * inactive one when the states differ (activateIfAmbiguous), and the click
 * only runs those in the state shown (Command_Toggle.InheritInteractionsFrom).
 * The ids are those of the single buttons, which give the Core key. */
export interface GroupGizmo660 {
  id:string;label:string;hint:string;commands:Command[];
  /** Command_Toggle: the box in the corner. */
  active?:boolean;
  disabledReason?:string;
}
/** A choice made once for the whole group (a list or a level). */
export interface GroupChoice660 {
  id:string;label:string;hint:string;value?:string;
  options?:readonly {value:string;label:string}[];
  level?:{value:number;max:number};
  commands:(value:string)=>Command[];
}
interface Toggle {active:boolean;command:(active:boolean)=>Command}

const GATHER_KINDS:ReadonlySet<string>=new Set(['table','table-square','table-long','table-large','campfire']);

/** The selected buildings the colony may use, in the order of selection. */
export function groupStructures660(world:World,selected:readonly MapObjectSelection[]):Structure[] {
  const ids=new Set(selected.flatMap(o=>o.kind==='structure'?[o.id]:[]));if(!ids.size)return [];
  const byId=new Map(world.structures.filter(s=>ids.has(s.id)).map(s=>[s.id,s]));
  return [...ids].flatMap(id=>{const s=byId.get(id);return s&&targetBuildingPlayerUse263(world,s)?[s]:[];});
}

export function groupGizmos660(world:World,selected:readonly MapObjectSelection[]):GroupGizmo660[] {
  const things=groupStructures660(world,selected),out:GroupGizmo660[]=[],version=Number(world.schemaVersion);
  const toggles=new Map<string,{label:string;hint:string;facts:Toggle[]}>();
  const actions=new Map<string,GroupGizmo660>();
  const toggle=(id:string,label:string,hint:string,active:boolean,command:Toggle['command'])=>{
    let group=toggles.get(id);if(!group)toggles.set(id,group={label,hint,facts:[]});group.facts.push({active,command});
  };
  const act=(id:string,label:string,hint:string,command:Command)=>{
    let group=actions.get(id);if(!group)actions.set(id,group={id,label,hint,commands:[]});group.commands.push(command);
  };
  const removing=new Set(world.jobs.flatMap(j=>{const id=j.deconstruction?.structureId??j.furniture?.structureId;return id===undefined?[]:[id];}));
  for(const s of things){
    const structureId=s.id;
    if(isBedKind(s.kind)){
      toggle('special-prison-bed','Pour les prisonniers','Réserver ces lits aux prisonniers. Tous les lits de la même pièce changent ensemble.',!!s.prisoner,enabled=>({type:'prison-bed',bedId:s.id,enabled}));
      toggle('special-medical-bed','Médical','Réserver ces lits aux malades et aux blessés. Leurs propriétaires les perdent.',!!s.medical,enabled=>({type:'medical-bed',bedId:s.id,enabled}));
    }else if(isAnimalBedKind440(s.kind))
      toggle('special-medical-bed','Médical','Réserver ces lits aux malades et aux blessés. Leurs propriétaires les perdent.',!!s.medical,enabled=>({type:'animal-spot-medical',spotId:s.id,enabled}));
    if(s.door)toggle('door-hold','Maintenir ouverte','Laisser la porte ouverte après chaque passage.',!!s.door.holdOpen,value=>({type:'door-policy',structureId,setting:'holdOpen',value}));
    if(s.kind==='heater'||s.kind==='cooler')for(const offset of [-10,-1,null,1,10] as const)
      act(`climate-${offset}`,offset===null?'21 °C':`${offset>0?'+':'−'}${Math.abs(offset)} °C`,offset===null?'Remettre la température de consigne à 21 °C.':offset>0?'Monter la température de consigne.':'Baisser la température de consigne.',
        s.kind==='heater'?{type:'heater-adjust',structureId,offset}:{type:'cooler-adjust',structureId,offset});
    if(s.fuel&&s.fuel.autoRefuel!==undefined)toggle('refuel','Ravitaillement automatique','Laisser les colons apporter du combustible d’eux-mêmes.',s.fuel.autoRefuel,enabled=>({type:'refuel-policy',structureId,enabled}));
    if(GATHER_KINDS.has(s.kind))toggle('gather-spot','Point de rencontre','Laisser les colons s’y retrouver pendant leur temps libre.',s.gatherSpot!==false,enabled=>({type:'gather-spot',structureId,enabled}));
    if(s.turret){
      toggle('turret-hold-fire','Cesser le feu','Ne plus tirer, même sur un ennemi visible.',!!s.turret.holdFire,enabled=>({type:'turret-hold-fire',structureId,enabled}));
      toggle('turret-auto-reload','Réarmement automatique','Laisser les colons réarmer la tourelle d’eux-mêmes.',!!s.turret.autoReload,enabled=>({type:'turret-auto-reload',structureId,enabled}));
    }
    if(s.mortar404&&version>=649&&!foreignMortar644(world,s)){
      toggle('turret-hold-fire','Cesser le feu','Ne plus tirer, même sur un ennemi visible.',!!s.mortar404.holdFire649,enabled=>({type:'mortar-hold-fire',structureId,enabled}));
      if(s.mortar404.forced649||s.mortar404.order)act('mortar-cancel','Annuler la cible','Laisser le servant choisir ses cibles.',{type:'mortar-cancel',structureId});
      if(s.mortar404.shell)act('mortar-extract','Retirer l’obus','Sortir l’obus chargé et le poser à côté du mortier.',{type:'mortar-extract-660',structureId});
    }
    if(s.spikeTrap)toggle('spike-trap-auto-rebuild','Reconstruire automatiquement','Poser un nouveau plan quand le piège a servi.',!!s.spikeTrap.autoRebuild,on=>({type:'spike-trap-auto-rebuild',structureId,on}));
    if(s.firefoam290)toggle('firefoam-rebuild','Reconstruire automatiquement le diffuseur','Poser un nouveau plan quand le diffuseur a servi.',s.firefoam290.autoRebuild,on=>({type:'firefoam-auto-rebuild',structureId,on}));
    if(s.wind)toggle('wind-auto-cut','Couper ce qui gêne le vent','Faire couper les plantes qui gênent l’éolienne.',s.wind.autoCut,enabled=>({type:'wind-auto-cut',structureId,enabled}));
    if(isPowerConnector(s.kind)&&s.power&&s.power.parentId!==null)act('power-reconnect','Reconnecter','Relier l’appareil à un autre réseau électrique proche.',{type:'power-reconnect-660',structureId});
    // Openable, ejectable fuel, crater filling: an order and its withdrawal are two buttons.
    for(const service of serviceInspectionActions439(world,s))act(service.command.enabled?service.id:`${service.id}-cancel`,service.label,service.label,service.command);
    if(!s.ancientBed409&&minifiable(s.kind)&&!removing.has(s.id))act('uninstall','Désinstaller','Démonter et emballer pour poser ailleurs.',{type:'designate',kind:'uninstall',x:s.x,z:s.z,targetId:s.id});
  }
  const zones=world.growingZones.filter(z=>z.basinId===undefined&&selected.some(o=>o.kind==='growing'&&o.id===z.id));
  for(const z of zones){
    toggle('allow-sow','Autoriser les semis','Laisser les colons semer ici.',z.allowSow,allowSow=>({type:'growing-policy',zoneId:z.id,allowSow,allowCut:z.allowCut}));
    toggle('allow-cut','Couper les plantes indésirables','Laisser les colons couper ce qui pousse ici sans être semé.',z.allowCut,allowCut=>({type:'growing-policy',zoneId:z.id,allowSow:z.allowSow,allowCut}));
  }
  out.push(...actions.values());
  for(const [id,{label,hint,facts}] of toggles){
    const shown=facts.every(f=>f.active);
    out.push({id,label,hint,active:shown,commands:facts.filter(f=>f.active===shown).map(f=>f.command(!shown))});
  }
  return out;
}

const plantZones=(world:World,selected:readonly MapObjectSelection[],things:readonly Structure[]):GrowingZone[]=>{
  const basins=new Set(things.filter(s=>s.kind==='hydroponics-basin').map(s=>s.id)),zones=new Set(selected.flatMap(o=>o.kind==='growing'?[o.id]:[]));
  return world.growingZones.filter(z=>z.basinId===undefined?zones.has(z.id):basins.has(z.basinId));
};
/** Command_SetPlantToGrow, Command_SetTargetFuelLevel and the mineral of the
 * long-range scanners: one choice for all, limited to what suits them all. */
export function groupChoices660(world:World,selected:readonly MapObjectSelection[],plantLabel:(plant:GrowingPlant291)=>string):GroupChoice660[] {
  const things=groupStructures660(world,selected),out:GroupChoice660[]=[];
  const zones=plantZones(world,selected,things),pots=things.filter(s=>s.kind==='flower-pot'&&s.flower);
  if(zones.length&&!pots.length){
    // PlantUtility.ValidPlantTypesForGrowers: the plants valid for every one.
    const plants=zones.map(z=>new Set<GrowingPlant291>(growingCultureChoices(z,world))),common=[...plants[0]!].filter(p=>plants.every(set=>set.has(p)));
    const same=zones.every(z=>z.plant===zones[0]!.plant);
    if(common.length)out.push({id:'special-crop-select',label:'Culture',hint:'Choisir la même plante pour toute la sélection.',value:same?zones[0]!.plant:'',options:common.map(p=>({value:p,label:plantLabel(p)})),
      commands:value=>common.includes(value as GrowingPlant291)?zones.map(z=>({type:'growing-policy',zoneId:z.id,plant:value as GrowingPlant291,allowSow:z.allowSow,allowCut:z.allowCut})):[]});
  }else if(pots.length&&!zones.length&&world.schemaVersion>=441){
    const kind=(s:Structure)=>s.flower!.selectedSpecies??'daylily',same=pots.every(s=>kind(s)===kind(pots[0]!));
    out.push({id:'special-crop-select',label:'Fleur à semer',hint:'Choisir la même fleur pour tous les pots.',value:same?kind(pots[0]!):'',options:[{value:'daylily',label:'Hémérocalle'},{value:'rose',label:'Rosier'}],
      commands:value=>value==='daylily'||value==='rose'?pots.map(s=>({type:'flower-pot-plant',structureId:s.id,species:value})):[]});
  }
  const scanners=things.filter(s=>s.kind==='long-range-scanner');
  if(scanners.length){
    const ore=(s:Structure)=>s.deepScanner?.target412??'gold',same=scanners.every(s=>ore(s)===ore(scanners[0]!));
    out.push({id:'scanner-target',label:'Minerai recherché',hint:'Choisir le même minerai pour tous les scanners.',value:same?ore(scanners[0]!):'',options:SCAN_ORES_412.map(value=>({value,label:scanOreLabel412(value)})),
      commands:value=>(SCAN_ORES_412 as readonly string[]).includes(value)?scanners.map(s=>({type:'scanner-target412',structureId:s.id,ore:value as LocalOre256})):[]});
  }
  const launchers=things.filter(s=>s.kind==='pod-launcher'&&s.fuel);
  if(launchers.length){
    // Command_SetTargetFuelLevel: from 0 to the smallest tank.
    const max=POD_FUEL_CAPACITY_409,level=(s:Structure)=>Math.round((s.fuel!.targetTicks409??max*FUEL_UNIT_TICKS)/FUEL_UNIT_TICKS);
    out.push({id:'fuel-level',label:'Chimiocarburant voulu',hint:'Quantité que les colons apportent à chaque lanceur.',level:{value:level(launchers[0]!),max},
      commands:value=>{const quantity=Number(value);return Number.isInteger(quantity)&&quantity>=0&&quantity<=max?launchers.map(s=>({type:'pod-fuel-target409',launcherId:s.id,quantity})):[];}});
  }
  return out;
}

/** Building_Bed.SetBedOwnerTypeByInterface asks first when beds other than the
 * chosen one lose their owner: the names of all the owners concerned. `rooms`
 * tells the room of a bed, since a whole room changes together. */
export function prisonBedOwners660(world:World,bedIds:readonly number[],enabled:boolean,roomOf:(bed:Structure)=>number|undefined):string[] {
  const chosen=new Set(bedIds),beds=world.structures.filter(s=>isBedKind(s.kind)),rooms=new Set(beds.flatMap(b=>{const room=chosen.has(b.id)?roomOf(b):undefined;return room===undefined?[]:[room];}));
  const changed=beds.filter(b=>!!b.prisoner!==enabled&&(chosen.has(b.id)||rooms.has(roomOf(b)??-1)));
  const ownersOf=(ids:ReadonlySet<number>)=>world.pawns.filter(p=>p.bedId!==null&&ids.has(p.bedId)&&p.state!=='dead');
  if(!ownersOf(new Set(changed.filter(b=>b.id!==bedIds[0]).map(b=>b.id))).length)return [];
  return ownersOf(new Set(changed.map(b=>b.id))).map(p=>p.name);
}
