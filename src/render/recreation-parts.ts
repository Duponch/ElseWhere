import type { Structure,World } from '../sim/types';
import { buildingMaterialColor } from './building-material-color';
import type { Placement } from './primitives';
import { WORLD_SCALE } from '../world/scale';
import { tvActive } from '../sim/television-recreation';
import { joyTableParts354 } from './joy-table-parts354';

const BOARD_STEP=.078;
const BOARD_TOP=WORLD_SCALE.tableHeight+.025;
const DARK_SQUARES=Array.from({length:8},(_,row)=>Array.from({length:8},(_,column)=>({row,column})))
  .flat().filter(({row,column})=>(row+column)%2===1);
const CHESS_PIECES=Array.from({length:8},(_,column)=>({column,row:column%3===0?1:0,light:true}))
  .concat(Array.from({length:8},(_,column)=>({column,row:column%3===0?6:7,light:false})));

/** Fixed coloured boxes share the prepared furniture material and geometry. */
export function televisionParts(world:World):Placement[] {
  const parts:Placement[]=[];
  for(const tv of world.structures){
    if(tv.kind==='telescope'){telescopeParts(tv,parts);continue;}
    if(tv.kind!=='tube-television'&&tv.kind!=='flatscreen-television'&&tv.kind!=='megascreen-television')continue;
    const ry=tv.orientation*Math.PI/2,c=Math.cos(ry),s=Math.sin(ry);
    const part=(x:number,z:number,y:number,sx:number,sy:number,sz:number,color:number)=>
      parts.push({targetId:tv.id,key:tv.id,x:tv.x+x*c+z*s,z:tv.z+z*c-x*s,y,sx,sy,sz,ry,color});
    if(tv.kind==='megascreen-television'){
      const active=tvActive(tv);
      part(1,0,.09,2.38,.18,.54,0x69716c);
      for(const x of [.25,1.75])part(x,-.025,.42,.13,.64,.18,0x85948c);
      part(1,0,1.01,2.85,1.12,.18,0x788780);
      part(1,.103,1.015,2.65,.91,.025,0x344c47);
      part(1,.12,1.015,2.52,.79,.015,active?0xb7d4cb:0x556b63);
      part(2.26,.125,.48,.075,.035,.02,active?0xc2d7a1:0x686b55);
      continue;
    }
    if(tv.kind==='flatscreen-television'){
      const active=tvActive(tv);
      part(.5,0,.09,1.52,.17,.48,0x6a685c);
      for(const x of [.1,.9])part(x,0,.38,.115,.54,.15,0x829089);
      part(.5,0,.83,1.84,.77,.17,0x788780);
      part(.5,.093,.825,1.70,.63,.03,0x38483f);
      part(.5,.112,.825,1.59,.53,.013,active?0xb7d4cb:0x5e6d65);
      part(1.26,.116,.536,.063,.029,.018,active?0xbfd493:0x686b55);
      continue;
    }
    part(0,0,.18,.62,.36,.48,0x8e8372);
    part(0,0,.58,.84,.46,.66,0xa8a08f);
    part(-.065,.337,.59,.61,.34,.025,0x444c4a);
    part(-.065,.354,.59,.53,.26,.013,tvActive(tv)?0xa8cec5:0x555f60);
    part(.325,.345,.65,.045,.055,.035,0xd4c7aa);
    part(.325,.345,.52,.045,.055,.035,0xd4c7aa);
    for(const x of [-.23,.23])part(x,0,.025,.07,.05,.34,0x635e53);
  }
  return parts;
}

function telescopeParts(scope:Structure,parts:Placement[]):void {
  const ry=scope.orientation*Math.PI*.5,c=Math.cos(ry),s=Math.sin(ry);
  const part=(x:number,z:number,y:number,sx:number,sy:number,sz:number,color:number)=>
    parts.push({targetId:scope.id,key:scope.id,x:scope.x+x*c+z*s,z:scope.z+z*c-x*s,y,sx,sy,sz,ry,color});
  part(-.23,.15,.25,.08,.50,.09,0x766a54);
  part(.23,.15,.25,.08,.50,.09,0x766a54);
  part(0,-.22,.25,.08,.50,.09,0x766a54);
  part(0,0,.49,.46,.10,.38,0x8e8773);
  part(0,0,.72,.20,.40,.28,0x8b9b97);
  part(0,-.17,.90,.23,.22,.46,0xbab3a1);
  part(0,-.42,.90,.25,.24,.035,0x576f6e);
  part(0,.10,.82,.10,.10,.19,0x6f6553);
}

/** All details join the resident furniture batch when structure content changes. */
export function recreationParts(world: World): Placement[] {
  const parts: Placement[]=televisionParts(world);
  parts.push(...joyTableParts354(world.structures));
  for(const pin of world.structures)if(pin.kind==='chess-table') {
    const {x,z}=pin,color=buildingMaterialColor(pin.material,0xa98559);
    parts.push({targetId:pin.id,x,z,y:WORLD_SCALE.tableHeight-.035,sx:.84,sy:.07,sz:.84,color},
      {targetId:pin.id,x,z,y:BOARD_TOP-.012,sx:.69,sy:.024,sz:.69,color:0xdacda8});
    for(const dx of [-.33,.33])for(const dz of [-.33,.33])
      parts.push({targetId:pin.id,x:x+dx,z:z+dz,y:(WORLD_SCALE.tableHeight-.07)/2,sx:.09,sy:WORLD_SCALE.tableHeight-.07,sz:.09,color});
    for(const {row,column} of DARK_SQUARES)
      parts.push({targetId:pin.id,x:x+(column-3.5)*BOARD_STEP,z:z+(row-3.5)*BOARD_STEP,y:BOARD_TOP+.002,sx:BOARD_STEP,sy:.006,sz:BOARD_STEP,color:0x496659});
    for(const {row,column,light} of CHESS_PIECES)
      parts.push({targetId:pin.id,x:x+(column-3.5)*BOARD_STEP,z:z+(row-3.5)*BOARD_STEP,y:BOARD_TOP+.035,sx:.038,sy:.06,sz:.038,color:light?0xf0e4c6:0x35443f});
  }else if(pin.kind==='horseshoes') {
    const {x,z}=pin;
    parts.push({targetId:pin.id,x,z,y:.025,sx:.72,sy:.05,sz:.72,color:0x887252},
      {targetId:pin.id,x,z,y:WORLD_SCALE.horseshoeHeight/2,sx:.09,sy:WORLD_SCALE.horseshoeHeight,sz:.09,color:buildingMaterialColor(pin.material,0xc9a875)});
    for(const [dx,dz,sx,sz] of [[-.19,.12,.045,.23],[-.01,.12,.045,.23],[-.1,.215,.22,.045]])
      parts.push({targetId:pin.id,x:x+dx!,z:z+dz!,y:.07,sx:sx!,sy:.04,sz:sz!,color:0x727b7d});
  }
  return parts;
}
