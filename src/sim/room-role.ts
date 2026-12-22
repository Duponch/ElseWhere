import { isAnimalBedKind440 } from './animal-bed-kinds-440.ts';
import { isBedKind } from './bed-kinds.ts';
import { schemaAtLeast } from './schema-range.ts';
import type { Pawn,Structure,World } from './types.ts';

/* RoomRoleDef and RoomRoleWorker_* (RimWorld 1.6.4871): each role scores the
 * things of a proper room, and Room.UpdateRoomStatsAndRole keeps the first
 * highest score in definition order. Without extensions the roles are the
 * fifteen of Rooms/RoomRoles.xml. The buildings give fixed scores; the beds
 * score by their use (medical, prisoners) and by their owners, which change
 * without any building being added or removed. */

export type RoomRole='none'|'room'|'bedroom'|'prison-cell'|'dining'|'recreation'|'hospital'|'laboratory'|'workshop'|'storeroom'|'barracks'|'prison-barracks'|'kitchen'|'tomb'|'barn';
export const ROOM_ROLE_LABEL:Readonly<Record<RoomRole,string>>=Object.freeze({none:'Aucun',room:'Pièce',bedroom:'Chambre','prison-cell':'Cellule',dining:'Salle à manger',recreation:'Salle de loisirs',hospital:'Hôpital',laboratory:'Laboratoire',
  workshop:'Atelier',storeroom:'Réserve',barracks:'Dortoir','prison-barracks':'Dortoir de prison',kitchen:'Cuisine',tomb:'Tombeau',barn:'Étable'});
/** RoomRoleDef.avoidViewingArtIfUnowned. */
export const ROOM_ROLE_PRIVATE:ReadonlySet<RoomRole>=new Set<RoomRole>(['bedroom','prison-cell','hospital','barracks','prison-barracks']);

type FurnitureRole='dining'|'recreation'|'laboratory'|'workshop'|'storeroom'|'kitchen'|'tomb'|'barn';
const FURNITURE_ORDER=['dining','recreation','laboratory','workshop','storeroom','kitchen','tomb','barn'] as const;
export const ROOM_ROLE_SCORE:Readonly<Record<FurnitureRole,number>>=Object.freeze({dining:12,recreation:7,laboratory:60,workshop:27,storeroom:1,kitchen:28,tomb:50,barn:7.6});
/** RoomRoleWorker_Room: any proper room, so a lone shelf (1) already makes a storeroom. */
export const PLAIN_ROOM_SCORE=.99;
export const BED_ROLE_SCORE=Object.freeze({bedroom:100000,hospital:100000,barracks:100100,cell:170000,medicalCell:100000,prisonBed:100100,medicalPrisonBed:50001});

const FURNITURE_KINDS:Readonly<Record<FurnitureRole,readonly Structure['kind'][]>>={
  // surfaceType Eat: the dining tables, not the end table nor the game tables.
  dining:['table','table-square','table-long','table-large'],
  // JoyGiverDef.thingDefs with countsForRecRoom.
  recreation:['horseshoes','hoopstone-ring','billiards-table','game-of-ur-board','chess-table','poker-table','tube-television','flatscreen-television','megascreen-television','telescope'],
  laboratory:['drug-lab','research-bench','hi-tech-research-bench'],
  workshop:['fueled-smithy','electric-smithy','brewery','electric-smelter','biofuel-refinery','machining-table','fabrication-bench','art-bench','stonecutter','tailor-bench','electric-tailor-bench'],
  // Building_Storage: a bookcase is not one, a hopper is.
  storeroom:['shelf','small-shelf','hopper'],
  // Production buildings with a recipe that gives food a person can eat: the
  // butcher table and the butcher spot make kibble; the campfire is no
  // production building.
  kitchen:['fueled-stove','electric-stove','butcher-table','butcher-spot'],
  tomb:['sarcophagus'],
  barn:[],
};
const ROLE_OF_KIND=new Map<string,FurnitureRole>(FURNITURE_ORDER.flatMap(role=>FURNITURE_KINDS[role].map(kind=>[kind,role] as const)));
const rules301=schemaAtLeast(301);
/** The role a building counts for, beds for people excepted. Before 301 the
 * electric crematorium and the multi-analyzer counted too. */
export function furnitureRoomRole(kind:Structure['kind'],version:number):FurnitureRole|undefined {
  const role=ROLE_OF_KIND.get(kind);if(role)return role;
  if(isAnimalBedKind440(kind))return 'barn';
  if(!rules301(version)){if(kind==='electric-crematorium')return 'workshop';if(kind==='multi-analyzer')return 'laboratory';}
  return undefined;
}
/** Whether a building takes part in a room's role at all. */
export const countsForRoomRole=(kind:Structure['kind'],version:number):boolean=>isBedKind(kind)||furnitureRoomRole(kind,version)!==undefined;

/** The owners of the beds of a map, read once per decision: Building_Bed.OwnersForReading. */
export class BedOwners {
  private byBed:Map<number,Pawn[]>|undefined;private partners:Map<number,Set<number>>|undefined;
  private readonly world:World;
  constructor(world:World){this.world=world;}
  of(bed:Structure):readonly Pawn[] {
    if(!this.byBed){
      this.byBed=new Map();
      for(const p of this.world.pawns)if(p.bedId!==null&&p.bedId!==undefined&&p.state!=='dead'){const held=this.byBed.get(p.bedId);if(held)held.push(p);else this.byBed.set(p.bedId,[p]);}
    }
    return this.byBed.get(bed.id)??[];
  }
  /** SpouseRelationUtility.GetLoveCluster: the person, their living partners and the partners of these. */
  loveCluster(pawn:Pawn):ReadonlySet<number> {
    if(!this.partners){
      this.partners=new Map();const alive=new Set<number>();for(const p of this.world.pawns)if(p.state!=='dead')alive.add(p.id);
      const join=(a:number,b:number)=>{let s=this.partners!.get(a);if(!s)this.partners!.set(a,s=new Set());s.add(b);};
      for(const l of this.world.relationships?.links??[])if((l.kind==='lover'||l.kind==='fiance'||l.kind==='spouse')&&alive.has(l.aId)&&alive.has(l.bId)){join(l.aId,l.bId);join(l.bId,l.aId);}
    }
    const cluster=new Set([pawn.id]),stack=[pawn.id];
    while(stack.length)for(const id of this.partners.get(stack.pop()!)??[])if(!cluster.has(id)){cluster.add(id);stack.push(id);}
    return cluster;
  }
}
/** RoomRoleWorker_Bedroom.IsBedroom, without the parents of children: one bed,
 * free or not, or several beds that all belong to one group of lovers. */
export function bedsMakeBedroom(beds:readonly Structure[],owners:BedOwners):boolean {
  let empty=0,owned=0,strangers=false,cluster:ReadonlySet<number>|undefined;
  for(const bed of beds){
    const people=owners.of(bed);
    if(!people.length){empty++;continue;}
    owned++;
    for(const p of people){cluster??=owners.loveCluster(p);if(!cluster.has(p.id))strangers=true;}
  }
  if(empty===1&&!owned||!empty&&owned===1)return true;
  return !empty&&!strangers;
}
/** RoomRoleWorker_PrisonCell and _PrisonBarracks over prisoner beds only. */
export function prisonRoomRole(ordinary:number,medical:number):{role:'prison-cell'|'prison-barracks';score:number}|undefined {
  const cell=ordinary===1?BED_ROLE_SCORE.cell:medical===1?BED_ROLE_SCORE.medicalCell:0;
  const barracks=ordinary+medical>1?ordinary*BED_ROLE_SCORE.prisonBed+medical*BED_ROLE_SCORE.medicalPrisonBed:0;
  if(!cell&&!barracks)return;
  return cell>=barracks?{role:'prison-cell',score:cell}:{role:'prison-barracks',score:barracks};
}

/** What the buildings of one room give; the beds stay to be judged. */
export interface RoomRoleParts {readonly counts:Partial<Record<FurnitureRole,number>>;readonly beds:readonly Structure[]}
function bedRole(beds:readonly Structure[],owners:BedOwners):{role:RoomRole;score:number}|undefined {
  if(!beds.length)return;
  const prisoner=beds.filter(b=>b.prisoner);
  if(prisoner.length===beds.length)return prisonRoomRole(beds.filter(b=>!b.medical).length,beds.filter(b=>b.medical).length);
  // A bed for prisoners among others cancels every role given by beds, the
  // hospital excepted when one of its medical beds is met first.
  if(prisoner.length){const first=beds.find(b=>b.prisoner||b.medical)!;return first.prisoner?undefined:{role:'hospital',score:BED_ROLE_SCORE.hospital};}
  const ordinary=beds.filter(b=>!b.medical).length,together=bedsMakeBedroom(beds,owners);
  if(ordinary===beds.length&&together)return {role:'bedroom',score:BED_ROLE_SCORE.bedroom};
  const barracks=together?0:ordinary*BED_ROLE_SCORE.barracks;
  if(ordinary<beds.length&&BED_ROLE_SCORE.hospital>=barracks)return {role:'hospital',score:BED_ROLE_SCORE.hospital};
  return barracks?{role:'barracks',score:barracks}:undefined;
}
/** The role of a proper room (Room.UpdateRoomStatsAndRole). */
export function roomRoleOf(parts:RoomRoleParts,owners:BedOwners):RoomRole {
  let role:RoomRole='room',best=PLAIN_ROOM_SCORE;
  for(const candidate of FURNITURE_ORDER){const score=(parts.counts[candidate]??0)*ROOM_ROLE_SCORE[candidate];if(score>best){best=score;role=candidate;}}
  const beds=bedRole(parts.beds,owners);
  return beds&&beds.score>=best?beds.role:role;
}
/** Room.Owners: nobody owns a room of another role, nor barracks where more
 * than one bed has an owner. */
export function roomOwners(role:RoomRole,beds:readonly Structure[],owners:BedOwners):readonly Pawn[] {
  if(role!=='bedroom'&&role!=='prison-cell'&&role!=='barracks'&&role!=='prison-barracks')return [];
  if(beds.length>1&&(role==='barracks'||role==='prison-barracks')&&beds.filter(b=>owners.of(b).length).length>1)return [];
  return beds.flatMap(b=>owners.of(b));
}
const ofPerson=(name:string)=>/^[aeiouàâäéèêëîïôöùûüœ]/i.test(name)?`d’${name}`:`de ${name}`;
/** Room.GetRoomRoleLabel: the role, with the first owner and the last other one. */
export function roomRoleTitle(role:RoomRole,people:readonly {name:string}[]):string {
  const label=ROOM_ROLE_LABEL[role],first=people[0],last=people.at(-1);
  if(!first)return label;
  return last&&last!==first?`${label} ${ofPerson(first.name)} et ${ofPerson(last.name)}`:`${label} ${ofPerson(first.name)}`;
}
