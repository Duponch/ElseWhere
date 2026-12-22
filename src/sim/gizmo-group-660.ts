import type {BillReservePausePolicy289} from './bill-pause-state-289.ts';
import type {BillWorkerPolicy283} from './bill-worker-state-283.ts';
import type {BillSettings} from './cooking-types.ts';
import type {ProductionRecipe} from './production-recipes.ts';
import type {Command,CommandResult,World} from './types.ts';

/** Schema 660, a button shared by several selected things (Core
 * GizmoGridDrawer.DrawGizmoGrid): one click runs the button of each of them in
 * the same frame. Here it is one command, so no tick and no snapshot falls
 * between two things. Each part keeps its own checks: a refused one changes
 * nothing and leaves the others alone, like a disabled gizmo of the group. */
export interface GizmoGroupCommand660 {type:'gizmo-group-660';commands:readonly Command[]}
/** BillUtility.Clipboard pasted on one bench: a whole bill or nothing. */
export interface BillPasteCommand660 {
  type:'bill-paste-660';structureId:number;recipe:ProductionRecipe;settings:BillSettings;
  worker?:BillWorkerPolicy283;pause?:BillReservePausePolicy289;
}

/** Core Selector.MaxNumSelected is 200; a thing sends at most a few parts. */
export const GIZMO_GROUP_MAX_660=1024;
/** The buttons of things and zones only: no order to a person, no voyage. */
export const GIZMO_GROUP_COMMANDS_660:ReadonlySet<string>=new Set<Command['type']>([
  'designate','area','cancel-job','cancel-resource','cancel-pile','claim-road-prop','extract-tree','strip-designate',
  'material-forbid','construction-forbid-379','door-policy','apparel-permission','weapon-permission','egg-forbid',
  'power-flick','power-reconnect-660','heater-adjust','cooler-adjust','refuel-policy','pod-fuel-target409','gather-spot',
  'medical-bed','prison-bed','animal-spot-medical',
  'turret-hold-fire','turret-auto-reload','mortar-hold-fire','mortar-fire','mortar-cancel','mortar-extract-660','rocket-swarm-fire','rocket-swarm-cancel',
  'spike-trap-auto-rebuild','firefoam-auto-rebuild','wind-auto-cut','shelf-policy','shelf-unlink','grave-policy','bill-paste-660',
  'growing-policy','flower-pot-plant','scanner-target412','service-order','mortar-shells',
]);

type Apply=(world:World,command:Command)=>CommandResult;
const invalid=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});

export function applyGizmoGroup660(world:World,command:GizmoGroupCommand660,apply:Apply):CommandResult {
  const parts=command.commands;
  if(!Array.isArray(parts)||!parts.length||parts.length>GIZMO_GROUP_MAX_660||Reflect.ownKeys(command).length!==2
    ||parts.some(part=>!part||typeof part!=='object'||!GIZMO_GROUP_COMMANDS_660.has((part as Command).type)))return invalid('Commande groupée invalide.');
  let refused:CommandResult|undefined,affected=0,skipped=0;
  for(const part of parts as readonly Command[]){
    const result=apply(world,part);
    if(result.ok)affected++;else {skipped++;refused??=result;}
  }
  return affected?{ok:true,affected,...skipped?{skipped}:{}}:refused!;
}

/** Bill.Clone added at the end of the bench's stack: recipe, settings, reserve
 * pause and worker. Bill.ValidateSettings forgets a person who is gone and
 * keeps the skill range. Any other refusal takes the added bill away. */
export function applyBillPaste660(world:World,command:BillPasteCommand660,apply:Apply):CommandResult {
  const bills=()=>world.structures.find(s=>s.id===command.structureId)?.bills;
  const before=new Set(bills()?.map(b=>b.id)),{structureId}=command;
  const added=apply(world,{type:'bill-add',structureId,recipe:command.recipe});if(!added.ok)return added;
  const billId=bills()?.find(b=>!before.has(b.id))?.id;if(billId===undefined)return invalid('Facture collée introuvable.');
  const undo=(refusal:CommandResult):CommandResult=>{apply(world,{type:'bill-remove',structureId,billId});return refusal;};
  const updated=apply(world,{type:'bill-update',structureId,billId,settings:command.settings});if(!updated.ok)return undo(updated);
  if(command.pause){const paused=apply(world,{type:'bill-pause-policy',structureId,billId,policy:command.pause});if(!paused.ok)return undo(paused);}
  if(command.worker){
    let worker=apply(world,{type:'bill-worker-policy',structureId,billId,policy:command.worker});
    if(!worker.ok&&command.worker.pawnId!==null)worker=apply(world,{type:'bill-worker-policy',structureId,billId,policy:{...command.worker,pawnId:null}});
    if(!worker.ok)return undo(worker);
  }
  return {ok:true};
}
