import type {Structure,World} from '../../sim/types';
import type {Placement} from '../primitives';
import {isPowerTransmitter} from '../../sim/power-grid';
import {footprintCells} from '../../sim/definitions';
import {ModelBuilder,placeModel,type ModelPart} from './model-builder';

/** Power conduits of the new asset set: a small junction box and round
 * cables, copper like the reference's geothermal pipes. Arms reach the same
 * neighbouring transmitters as the historical conduits; hidden conduits are
 * drawn only when the overlay asks for them, as before. */
export const NEW_CONDUIT_KINDS:ReadonlySet<Structure['kind']>=new Set(['power-conduit','waterproof-conduit','hidden-conduit']);
const PALETTE={
  'power-conduit':{box:0x3b424a,cable:0xc4773e},
  'waterproof-conduit':{box:0x2c3f4c,cable:0x52798b},
  'hidden-conduit':{box:0x4f7f80,cable:0x79b4b4},
} as const;
const DIRECTIONS=[[-1,0],[1,0],[0,-1],[0,1]] as const;

function conduitCell(kind:keyof typeof PALETTE,mask:number):(b:ModelBuilder)=>void {
  const {box,cable}=PALETTE[kind];
  return b=>{
    b.box(0.20, 0.08, 0.20, box, { pos: [0, 0.05, 0], mat: 'metal' });
    b.box(0.12, 0.03, 0.12, cable, { pos: [0, 0.105, 0], mat: 'metal' });
    DIRECTIONS.forEach(([dx, dz], i) => {
      if (!(mask & (1 << i))) return;
      // A cylinder lying along the arm, from the box to the cell edge.
      b.cyl(0.035, 0.035, 0.42, 6, cable, { pos: [dx * 0.29, 0.05, dz * 0.29], rot: dx ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0], mat: 'metal' });
    });
  };
}

const cache=new Map<string,readonly ModelPart[]>();
/** Junctions and cables of the given conduits. */
export function newConduitParts(world:World,subjects:readonly Structure[],showHidden:boolean,boxes:Placement[],shapes:Placement[]):void {
  const conduits=subjects.filter(s=>NEW_CONDUIT_KINDS.has(s.kind)&&(showHidden||s.kind!=='hidden-conduit'));
  if(!conduits.length)return;
  const transmitters=new Set<number>();
  for(const s of world.structures)if(isPowerTransmitter(s.kind))for(const c of footprintCells(s))transmitters.add(c.z*world.width+c.x);
  for(const s of conduits){
    let mask=0;
    DIRECTIONS.forEach(([dx,dz],i)=>{const x=s.x+dx,z=s.z+dz;if(x>=0&&z>=0&&x<world.width&&z<world.height&&transmitters.has(z*world.width+x))mask|=1<<i;});
    const kind=s.kind as keyof typeof PALETTE,key=`${kind}:${mask}`;
    let parts=cache.get(key);if(!parts){const b=new ModelBuilder();conduitCell(kind,mask)(b);parts=b.parts;cache.set(key,parts);}
    placeModel(parts,s.x,0,s.z,0,s.id,{stuff:undefined,lit:true},boxes,shapes);
  }
}
