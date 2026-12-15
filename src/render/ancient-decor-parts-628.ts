import type {World} from '../sim/types';
import {footprintCells} from '../sim/definitions';
import {isAncientDecor628} from '../sim/ancient-decor-data-628';
import type {Placement} from './primitives';
import {ModelBuilder,placeModel,type ModelPart} from './new-assets/model-builder';
import {ANCIENT_DECOR_MODELS_628} from './new-assets/ancient-decor-models-628';

/** Schema 628: the classic asset set draws the ruined Ancient* buildings with
 * the same family models as the new set, every primitive turned into a plain
 * box of its own extent (the classic set has no shape batch). Models are
 * built once per kind; all boxes enter the resident furniture batch, no scene
 * object, emitter or texture. */
const compiled=new Map<string,readonly ModelPart[]>();
export function ancientDecorParts628(w:Pick<World,'structures'>):Placement[] {
  const out:Placement[]=[];
  for(const s of w.structures){
    if(!isAncientDecor628(s.kind))continue;
    let parts=compiled.get(s.kind);
    if(!parts){const b=new ModelBuilder([0,0,0],true);ANCIENT_DECOR_MODELS_628[s.kind](b);parts=b.parts;compiled.set(s.kind,parts);}
    const cells=footprintCells(s);let x=0,z=0;for(const c of cells){x+=c.x;z+=c.z;}x/=cells.length;z/=cells.length;
    const boxes:Placement[]=[],shapes:Placement[]=[];
    placeModel(parts,x,0,z,(s.orientation??0)*Math.PI/2,s.id,{stuff:undefined,stuffColors:undefined,lit:true},boxes,shapes);
    out.push(...boxes);
    for(const p of shapes){delete p.shape;out.push(p);}
  }
  return out;
}
