import type {CommandResult,DesignateCommand,Job,Structure,World} from './types.ts';

/** Schema 656: Core PlaySettings.autoRebuild (off in a new game, so only "on"
 * is stored). A building of the player destroyed in the home area, by anything
 * but the player, leaves its own blueprint behind: same place, rotation and
 * material, provided its research is done and the place still admits it. */
export const AUTO_REBUILD_SCHEMA_656=656;
export interface AutoRebuildOwner656 {schemaVersion:unknown;autoRebuild656?:true}
export const autoRebuildActive656=(w:AutoRebuildOwner656):boolean=>Number(w.schemaVersion)>=AUTO_REBUILD_SCHEMA_656&&w.autoRebuild656===true;

/** Strict: absent, or exactly `true` from schema 656 as an own enumerable
 * data property (a map view forwards the campaign value by an accessor). */
export function validAutoRebuild656(input:Record<string,unknown>,version:number):boolean {
 const descriptor=Object.getOwnPropertyDescriptor(input,'autoRebuild656');
 const value=descriptor&&'value'in descriptor?descriptor.value:input.autoRebuild656;
 if(value===undefined)return true;
 if(version<AUTO_REBUILD_SCHEMA_656||value!==true)return false;
 return !descriptor||!('value'in descriptor)||descriptor.enumerable===true;
}
export type AutoRebuildCommand656={type:'auto-rebuild-mode';enabled:boolean};
export function applyAutoRebuildMode656(root:World,command:AutoRebuildCommand656):CommandResult {
 if(root.schemaVersion<AUTO_REBUILD_SCHEMA_656)return {ok:false,code:'invalid-command',reason:'Commande inconnue.'};
 const keys=Reflect.ownKeys(command);
 if(keys.length!==2||!keys.includes('type')||!keys.includes('enabled')||typeof command.enabled!=='boolean')return {ok:false,code:'invalid-command',reason:'Réglage de la reconstruction automatique invalide.'};
 if(command.enabled)root.autoRebuild656=true;else delete root.autoRebuild656;
 return {ok:true};
}

type Placer=(world:World,command:DesignateCommand)=>Job|undefined;
let placer:Placer|undefined;
/** The engine owns ordinary designation and imports the damage code: it hands
 * its own placement over once, so that the blueprint of a rebuilt building is
 * exactly the one the player would have placed. */
export const registerBlueprintPlacer656=(place:Placer):void=>{placer=place;};

/** The same placement for another automatic plan (a launcher's next pod, schema 658). */
export const placePlan656=(world:World,command:DesignateCommand):Job|undefined=>placer?.(world,command);

/** ThingUtility.CheckAutoRebuildOnDestroyed. Call once the original is gone. */
export function rebuildDestroyed656(world:World,source:Pick<Job,'x'|'z'|'orientation'|'material'>&{kind:Job['kind']|Structure['kind']}&Partial<Pick<Structure,'factionId'|'shelf'>>):Job|undefined {
 if(!placer||!autoRebuildActive656(world)||!world.home?.includes(source.z*world.width+source.x))return;
 if(source.factionId!==undefined&&source.factionId!==world.worldFactions?.playerFactionId)return;
 const job=placer(world,{type:'designate',kind:source.kind as DesignateCommand['kind'],x:source.x,z:source.z,orientation:source.orientation,
  ...source.material?{material:source.material}:{}});
 // Blueprint_Storage takes over the settings of the storage it replaces.
 if(job&&source.shelf)job.storage380={...structuredClone(source.shelf.settings)};
 return job;
}
