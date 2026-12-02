import { isColonist } from './affiliation.ts';
import { isBedKind } from './bed-kinds.ts';
import { captureRoomQuality } from './room-quality.ts';
import { relationshipIndex } from './relationship-runtime.ts';
import type { RoomTopology } from './room-topology.ts';
import type { MoodThought } from './mood.ts';
import type { Pawn,Structure,World } from './types.ts';

export type RelationshipTopology=RoomTopology|(()=>RoomTopology);
/** Owned rooms, not current positions or a fabricated shared night. The engine
 * lends its phase topology; standalone inspections use the existing cache. */
export function relationshipHousingThought(world:World,pawn:Pawn,topology?:RelationshipTopology):MoodThought|undefined {
  if(world.schemaVersion<195||!world.relationships?.links.length||!isColonist(pawn)||pawn.prisoner||pawn.visitor||pawn.state==='dead')return;
  const index=relationshipIndex(world);
  const ownedBed=(p:Pawn)=>world.structures.find(s=>s.id===p.bedId&&isBedKind(s.kind)&&!s.medical&&!s.prisoner);
  let partner:Pawn|undefined,rooms:RoomTopology|undefined,a:Structure|undefined;
  // ThoughtWorker_WantToSleepWithSpouseOrLover: any eligible partner's
  // shared owned bed/room satisfies the thought, not just the first pair.
  for(const other of world.pawns){
    if(other===pawn||!isColonist(other)||other.prisoner||other.visitor||other.state==='dead'||other.health?.death
      ||!index.kinds(pawn.id,other.id).some(kind=>kind==='lover'||kind==='fiance'||kind==='spouse'))continue;
    if(!partner){partner=other;a=ownedBed(pawn);}
    const b=ownedBed(other);
    if(a&&b){
      if(a.id===b.id)return;
      rooms??=typeof topology==='function'?topology():topology??captureRoomQuality(world).topology;
      const one=rooms.at(a.x,a.z),two=rooms.at(b.x,b.z);
      if(one?.kind==='space'&&two?.kind==='space'&&!one.touchesMapEdge&&!two.touchesMapEdge&&one.id===two.id)return;
    }
  }
  if(!partner)return;
  return {id:'want-shared-room',label:`Dormir près de ${partner.name}`,offset:-4,kind:'situation',
    description:'Partenaire vivant présent ; attribuez deux places de couchage civiles dans la même pièce intérieure. Les positions actuelles ne valent pas une chambre commune.'};
}
