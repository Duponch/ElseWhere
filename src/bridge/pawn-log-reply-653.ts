import {pawnLog653,pawnLogMark653,validPawnLogQuery653,type PawnLogQuery653} from '../sim/pawn-log-653';
import type {PhraseLabels653} from '../sim/log-phrases-653';
import type {ResourceKind,StructureKind,World} from '../sim/types';
import {buildingLabels} from '../ui/building-labels';
import type {PawnLogReply653} from './pawn-log-wire-653';

const PLANTS:Partial<Record<ResourceKind,string>>={tree:'Arbre',berries:'Buisson',rock:'Roche','wild-plant':'Broussaille',rose:'Rosier'};
export const PHRASE_LABELS_653:PhraseLabels653={
  structure:kind=>buildingLabels[kind as StructureKind]??'Construction',
  resource:kind=>PLANTS[kind as ResourceKind]??'Plante',
};
/** The sentences are worked out in the Worker, for one person only. */
export function pawnLogReply653(world:World,query:PawnLogQuery653,mark?:string):PawnLogReply653 {
  if(!validPawnLogQuery653(query))throw Error('Journal demandé invalide.');
  const now=pawnLogMark653(world);
  return mark===now?{mark:now}:{mark:now,lines:pawnLog653(world,query,PHRASE_LABELS_653)};
}
