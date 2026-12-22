import type {NativeControl} from './native-contract';
import {keyBound} from '../ui/key-bindings';
import type {CoreCommandBinding} from '../ui/physical-keys';

/** Core `Command.hotKey` of the inspector gizmos Elsewhere draws, by control
 * id. Each line names the Core class that sets the binding (1.6.4871). A
 * command keeps its key while it is shown; the key is printed in its corner
 * and pressing it activates the first shown, enabled gizmo that has it, as
 * `GizmoGridDrawer` (the first drawn command uses the key event). */
const EXACT:Readonly<Record<string,CoreCommandBinding>>=Object.freeze({
  // Pawn_DraftController.GetGizmos: Draft (R), FireAtWill (Misc6).
  'draft-pawn':'Command_ColonistDraft','fire-at-will':'Misc6',
  // PawnAttackGizmoUtility: ranged Misc1, melee Misc2.
  'target-shot':'Misc1','target-melee':'Misc2',
  // Designator_Strip (reverse designator).
  'strip-designate':'Misc11',
  // BuildCopyCommandUtility.BuildCopyCommand, Designator_Uninstall.
  'object-action-copy':'Misc11','uninstall':'Misc12',
  // CompForbiddable, CompFlickable, Designator_Cancel, Designator_Deconstruct.
  'object-action-material-permission':'Command_ItemForbid','object-action-power-toggle':'Command_TogglePower','object-action-cancel':'Designator_Cancel','object-action-deconstruct':'Designator_Deconstruct',
  // Reverse designators of a selected thing: Designator_Mine, PlantsHarvestWood,
  // PlantsCut, PlantsHarvest, Haul, SmoothSurface, ExtractTree, Strip, Claim.
  'object-action-mine':'Misc10','object-action-chop':'Misc1','object-action-cut':'Misc3','object-action-harvest':'Misc2','object-action-haul-chunks':'Misc12',
  'object-action-smooth-wall':'Misc5','object-action-extract':'Misc12','object-action-strip':'Misc11','object-action-claim':'Misc4',
  // Building_Door hold open; Building_Bed medical (Misc2) and prisoners (Misc3).
  'door-hold':'Misc3','special-medical-bed':'Misc2','special-prison-bed':'Misc3',
  // CompTempControl: −10 Misc5, −1 Misc4, reset Misc1, +1 Misc2, +10 Misc3.
  'climate--10':'Misc5','climate--1':'Misc4','climate-null':'Misc1','climate-1':'Misc2','climate-10':'Misc3',
  // Building_TurretGun hold fire.
  'turret-hold-fire':'Misc6','mortar-hold-fire':'Misc6','mortar-target':'Misc4','mortar-cancel':'Misc5',
  // CompPower.TryManualReconnect.
  'beacon-stockpile':'Misc1','sun-lamp-growing':'Misc2',
  'power-reconnect':'Misc2','gather-spot':'Command_TogglePower','refuel':'Command_ItemForbid',
  // Zone.GetGizmos delete (Deconstruct key), Zone_Growing allow sowing (Forbid key), PlantToGrowSettableUtility (Misc12).
  'delete-stockpile':'Designator_Deconstruct','delete-growing':'Designator_Deconstruct','allow-sow':'Command_ItemForbid','special-crop-allowSow':'Command_ItemForbid','special-crop-select':'Misc12',
  // Plan.GetGizmos: hide Misc2, delete Deconstruct key.
  'plan-hide':'Misc2','plan-delete':'Designator_Deconstruct',
  // Designator_Slaughter Misc7, Designator_ReleaseAnimalToWild Misc3, Designator_Tame Misc4, Designator_Hunt Misc11.
  'animal-slaughter':'Misc7','animal-release-wild':'Misc3','animal-tame':'Misc4','animal-hunt':'Misc11',
  // Building_CryptosleepCasket eject (Misc8); the spaceship casket shares it.
  'ship-casket-eject':'Misc8',
  'equipment-permission':'Command_ItemForbid','power':'Command_TogglePower',
});

export function coreGizmoHotKey(id:string):CoreCommandBinding|undefined {
  const key=id.startsWith('group-action-')?id.replace('group-action-', 'object-action-'):id;
  return Object.hasOwn(EXACT,key)?EXACT[key]:undefined;
}

/** The gizmos with their Core keys; a control that already names one keeps it. */
export function withCoreGizmoHotKeys(controls:readonly NativeControl[]):NativeControl[] {
  return controls.map(control=>{if(control.hotKey)return control;const hotKey=coreGizmoHotKey(control.id);return hotKey?{...control,hotKey}:control;});
}

/** The first shown, enabled gizmo bound to this physical key. */
export function gizmoForKey<T extends {control?:NativeControl}>(entries:readonly T[],code:string):T|undefined {
  return entries.find(entry=>!!entry.control?.hotKey&&!entry.control.disabled&&keyBound(entry.control.hotKey,{code}));
}
