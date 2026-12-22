import {animalCore256,isAnimalSpecies256} from './animal-core-v256.ts';
import {animalSpecies} from './animal-species.ts';
import {applyTaming,handlingSkill,tameRefusal} from './animal-handling.ts';
import {manhunterOnDamageChance348,manhunterOnTameFailChance348} from './animal-manhunter-revenge-348.ts';
import {designateSlaughter,slaughterRefusal} from './animal-slaughter.ts';
import {animalLabel364,designateReleaseWild364} from './execute-release-364.ts';
import {equippedWeapon} from './equipment-rules.ts';
import {foggedCell256} from './exploration-state-256.ts';
import {footprintCells} from './definitions.ts';
import {pawnBody} from './health-rules.ts';
import {designateHunt,isHuntingWeapon} from './hunting.ts';
import type {HuntingCommand} from './hunting-state.ts';
import {isColonist} from './affiliation.ts';
import {claimRoadProp256,roadPropCanClaim256} from './local-road-prop-ownership-256.ts';
import type {DomesticCommand} from './domestic-state.ts';
import {applyWildHumanTaming470,wildHumanTameable470} from './wild-man-taming-470.ts';
import type {WildAnimal} from './wildlife-state.ts';
import {workPriority} from './work-types.ts';
import type {AreaCommand,Cell,Command,CommandResult,World} from './types.ts';

/** The Architect's Hunt, Tame, Slaughter and Claim designators (Core
 * Designator_Hunt, Designator_Tame, Designator_Slaughter, Designator_Claim):
 * a filled rectangle over the known cells, each order going to every thing
 * that accepts it. The orders themselves are those of the inspector and of
 * the animal tables; nothing new is saved. */
export type ThingAreaAction='hunt'|'tame'|'slaughter'|'claim';
export const isThingAreaAction=(action:unknown):action is ThingAreaAction=>action==='hunt'||action==='tame'||action==='slaughter'||action==='claim';

/** Designator_Hunt and Designator_Tame.ShowDesignationWarnings. */
export const REVENGE_WARNING_CHANCE=.015;
const say=(w:World,message:string):void=>{w.events.push({tick:w.tick,type:'command',message});if(w.events.length>80)w.events.splice(0,w.events.length-80);};
const percent=(chance:number):string=>`${Math.round(chance*100)} %`;
const speciesLabel=(a:WildAnimal):string=>animalSpecies(a.species).label;
const living=(a:WildAnimal):boolean=>a.state!=='dead'&&!a.health?.death;

/** CanDesignateThing of the three animal designators, their order still absent. */
function acceptsOrder(w:World,action:Exclude<ThingAreaAction,'claim'>,a:WildAnimal):boolean {
  if(!living(a))return false;
  if(action==='hunt')return !a.domestic&&!a.traderCarrier390&&!w.hunting?.targets.includes(a.id);
  if(action==='tame')return !a.taming?.designated&&!tameRefusal(w,a);
  return !a.domestic?.slaughter&&!a.manhunter&&!slaughterRefusal(w,a);
}
interface AreaTargets {cells:Set<number>;animals:WildAnimal[];people:number[];structures:number[]}
type Bounds={minX:number;maxX:number;minZ:number;maxZ:number};
function targetsIn(w:World,action:ThingAreaAction,b:Bounds):AreaTargets {
  const out:AreaTargets={cells:new Set(),animals:[],people:[],structures:[]};
  const known=(c:Cell):number=>{
    if(c.x<b.minX||c.x>b.maxX||c.z<b.minZ||c.z>b.maxZ)return -1;
    const i=c.z*w.width+c.x;return foggedCell256(w,i)?-1:i;
  };
  if(action==='claim'){
    for(const s of w.structures){
      if(!roadPropCanClaim256(w,s))continue;
      let found=false;for(const c of footprintCells(s)){const i=known(c);if(i>=0){out.cells.add(i);found=true;}}
      if(found)out.structures.push(s.id);
    }
    return out;
  }
  for(const a of w.wildlife?.animals??[]){const i=known(a);if(i>=0&&acceptsOrder(w,action,a)){out.cells.add(i);out.animals.push(a);}}
  if(action==='tame')for(const p of w.pawns){const i=known(p);if(i>=0&&wildHumanTameable470(w,p)&&!p.wildMan470!.designated){out.cells.add(i);out.people.push(p.id);}}
  return out;
}
function bounds(w:World,command:AreaCommand):Bounds|undefined {
  const inside=(c:unknown):c is Cell=>!!c&&typeof c==='object'&&Number.isInteger((c as Cell).x)&&Number.isInteger((c as Cell).z)&&(c as Cell).x>=0&&(c as Cell).z>=0&&(c as Cell).x<w.width&&(c as Cell).z<w.height;
  if(!inside(command.from)||!inside(command.to))return undefined;
  return {minX:Math.min(command.from.x,command.to.x),maxX:Math.max(command.from.x,command.to.x),minZ:Math.min(command.from.z,command.to.z),maxZ:Math.max(command.from.z,command.to.z)};
}
const OUTSIDE={ok:false as const,code:'out-of-bounds' as const,reason:'Rectangle hors de la carte.'};
/** Read-only preview of the rectangle (queryArea contract). */
export function queryThingArea(w:World,command:AreaCommand&{action:ThingAreaAction}):{ok:false;reason:string;code:CommandResult['code']}|{ok:true;bounds:Bounds;cells:number[];selected:number;skipped:number} {
  const b=bounds(w,command);if(!b)return OUTSIDE;
  const cells=[...targetsIn(w,command.action,b).cells].sort((x,y)=>x-y),selected=(b.maxX-b.minX+1)*(b.maxZ-b.minZ+1);
  return {ok:true,bounds:b,cells,selected,skipped:selected-cells.length};
}
export function applyThingArea(w:World,command:AreaCommand&{action:ThingAreaAction}):CommandResult {
  const b=bounds(w,command);if(!b)return OUTSIDE;
  const {action}=command,targets=targetsIn(w,action,b);let affected=0;
  const ordered:WildAnimal[]=[];
  for(const structureId of targets.structures)if(claimRoadProp256(w,{type:'claim-road-prop',structureId}).ok)affected++;
  for(const a of targets.animals)if(give(w,action as Exclude<ThingAreaAction,'claim'>,a.id).ok){affected++;ordered.push(a);}
  for(const pawnId of targets.people)if(applyWildHumanTaming470(w,{pawnId,enabled:true}).ok)affected++;
  if(!affected)return {ok:false,code:'missing-target',reason:'Aucune case compatible dans ce rectangle.'};
  if(action!=='claim')warn(w,action,ordered);
  return {ok:true,affected,skipped:(b.maxX-b.minX+1)*(b.maxZ-b.minZ+1)-targets.cells.size};
}

/** RemoveAllDesignationsOn: Hunt and Tame replace each other. */
function give(w:World,action:Exclude<ThingAreaAction,'claim'>,animalId:number):CommandResult {
  if(action==='slaughter')return designateSlaughter(w,{type:'slaughter',animalId,enabled:true});
  if(action==='tame'){
    const result=applyTaming(w,{type:'tame',animalId,enabled:true});
    if(result.ok&&w.hunting?.targets.includes(animalId))designateHunt(w,{type:'hunt',animalId,enabled:false});
    return result;
  }
  const result=designateHunt(w,{type:'hunt',animalId,enabled:true});
  if(result.ok&&w.wildlife?.animals.find(a=>a.id===animalId)?.taming?.designated)applyTaming(w,{type:'tame',animalId,enabled:false});
  return result;
}
/** One animal's order from the inspector or the tables: the same replacement
 * and the same warnings as the rectangle. */
export function orderAnimal(w:World,command:HuntingCommand|Extract<DomesticCommand,{type:'tame'|'slaughter'}>):CommandResult {
  if(command.enabled!==true)return command.type==='hunt'?designateHunt(w,command):command.type==='tame'?applyTaming(w,command):designateSlaughter(w,command);
  const animal=w.wildlife?.animals.find(a=>a.id===command.animalId),fresh=!!animal&&acceptsOrder(w,command.type,animal);
  const result=give(w,command.type,command.animalId);
  if(result.ok&&fresh)warn(w,command.type,[animal!]);
  return result;
}

/** ShowDesignationWarnings: once per kind of animal for Hunt and Tame, once
 * per bonded animal for Slaughter. */
function warn(w:World,action:Exclude<ThingAreaAction,'claim'>,animals:readonly WildAnimal[]):void {
  if(action==='slaughter'){
    for(const a of animals){
      const bond=a.startingPet?.bondedPawnId,human=bond===undefined?undefined:w.pawns.find(p=>p.id===bond&&p.state!=='dead');
      if(human)say(w,`${animalLabel364(a)} est lié à ${human.name} : l’abattre lui causera de la peine.`);
    }
    return;
  }
  const kinds=new Map<string,WildAnimal>();for(const a of animals)if(!kinds.has(a.species))kinds.set(a.species,a);
  if(!kinds.size)return;
  const colonists=w.pawns.filter(p=>isColonist(p)&&!p.prisoner&&p.state!=='dead');
  if(action==='hunt'){
    const hunters=colonists.filter(p=>workPriority(p,'hunt')>0);
    if(!hunters.length)say(w,'Aucun colon n’est affecté à la chasse.');
    else if(!hunters.some(p=>p.state!=='downed'&&isHuntingWeapon(equippedWeapon(w,p)?.item)))say(w,'Aucun chasseur ne porte une arme de chasse. Équipez un chasseur d’une arme à distance adaptée.');
    for(const a of kinds.values()){
      const race=isAnimalSpecies256(a.species)?animalCore256(a.species).race.manhunterOnDamageChance:manhunterOnDamageChance348(w,a);
      if(race>=REVENGE_WARNING_CHANCE)say(w,`Attention, ${speciesLabel(a)} : ${percent(manhunterOnDamageChance348(w,a))} de chances d’attaquer en cas de blessure. Le risque dépend de la distance et de la discrétion du chasseur.`);
    }
    return;
  }
  const active=colonists.filter(p=>workPriority(p,'handle')>0),able=(active.length?active:colonists).filter(p=>{const c=pawnBody(p).capacities;return c.talking>0&&c.manipulation>0;});
  let best=able[0];for(const p of able)if((p.skills.animals?.level??0)>(best!.skills.animals?.level??0))best=p;
  for(const a of kinds.values()){
    const chance=manhunterOnTameFailChance348(a);
    if(chance>=REVENGE_WARNING_CHANCE)say(w,`Attention, ${speciesLabel(a)} : ${percent(chance)} de chances d’attaquer si l’apprivoisement échoue.`);
    const needed=handlingSkill(a.species),level=best?.skills.animals?.level??0;
    if(best&&needed>level)say(w,`Personne ne sait apprivoiser ${speciesLabel(a)} : il faut ${needed} en Animaux, ${best.name} a ${level}.`);
  }
}

/** Every animal holding an order the Cancel tool removes. */
export function orderedAnimals(w:World):WildAnimal[] {
  const hunted=w.hunting?.targets.length?new Set(w.hunting.targets):undefined;
  return (w.wildlife?.animals??[]).filter(a=>living(a)&&(hunted?.has(a.id)||a.taming?.designated||a.domestic?.slaughter||a.domestic?.release364));
}
/** Designator_Cancel removes the designations of the things in its cells:
 * here those of the animals and of the wild people. Only after the ordinary
 * cancellation succeeded or found nothing else to cancel. */
export function cancelAnimalOrders(w:World,command:Command,result:CommandResult):CommandResult {
  const rect=command.type==='area'&&command.action==='cancel'?command:command.type==='cancel'?{from:{x:command.x,z:command.z},to:{x:command.x,z:command.z},cells:undefined}:undefined;
  if(!rect||!result.ok&&result.code!=='missing-target')return result;
  const b={minX:Math.min(rect.from.x,rect.to.x),maxX:Math.max(rect.from.x,rect.to.x),minZ:Math.min(rect.from.z,rect.to.z),maxZ:Math.max(rect.from.z,rect.to.z)},mask=rect.cells?new Set(rect.cells):undefined;
  const inside=(c:Cell):boolean=>{const i=c.z*w.width+c.x;return !foggedCell256(w,i)&&(mask?mask.has(i):c.x>=b.minX&&c.x<=b.maxX&&c.z>=b.minZ&&c.z<=b.maxZ);};
  let removed=0;
  for(const a of orderedAnimals(w)){
    if(!inside(a))continue;
    const animalId=a.id;let done=false;
    if(w.hunting?.targets.includes(animalId))done=designateHunt(w,{type:'hunt',animalId,enabled:false}).ok||done;
    if(a.taming?.designated)done=applyTaming(w,{type:'tame',animalId,enabled:false}).ok||done;
    if(a.domestic?.slaughter)done=designateSlaughter(w,{type:'slaughter',animalId,enabled:false}).ok||done;
    if(a.domestic?.release364)done=designateReleaseWild364(w,{type:'release-wild',animalId,enabled:false}).ok||done;
    if(done)removed++;
  }
  for(const p of w.pawns)if(p.wildMan470?.designated&&inside(p)&&applyWildHumanTaming470(w,{pawnId:p.id,enabled:false}).ok)removed++;
  if(!removed)return result;
  if(result.ok)return typeof result.affected==='number'?{...result,affected:result.affected+removed}:result;
  return {ok:true,affected:removed,skipped:0};
}
