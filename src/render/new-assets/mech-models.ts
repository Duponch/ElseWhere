import type {ScytherVisualPart} from '../scyther-geometry';

/** Mechanoids of the new asset set, after the reference page's scyther,
 * lancer and pikeman: white armoured shell, dark joints, red optics, a
 * torso widening towards the shoulders. Same parts, bones, pivots and
 * clinical owners as the historical models (one box at most is added, the
 * resident limit stays 20), so poses, wounds and carcasses are unchanged. */

const PALETTE:Readonly<Record<number,number>>={
  // Scyther: body, joint, blade, sensor.
  0xa3b4b0:0xe4ebf0,0x627a79:0x2a313a,0xc8d3c8:0xc5d2dc,0xc8a981:0xff3b30,
  // Lancer and pikeman: shell, joint, sensor, cannon.
  0xb5bdad:0xdce4ec,0x617777:0x262d36,0xb99675:0xff4c42,0x77888a:0x3a4450,
};
export function newMechParts(parts:readonly ScytherVisualPart[]):readonly ScytherVisualPart[] {
  const out:ScytherVisualPart[]=[];
  for(const part of parts){
    const color=PALETTE[part.color]??part.color;
    // The first torso box becomes a chest that widens towards the shoulders.
    if(part.part==='torso'&&out.every(p=>p.part!=='torso')&&part.size[1]>.5){
      const [w,h,d]=part.size,[x,y,z]=part.center;
      out.push({...part,size:[w,h*.55,d],center:[x,y+h*.22,z],color});
      out.push({...part,size:[w*.7,h*.5,d*.82],center:[x,y-h*.25,z],color});
      continue;
    }
    out.push({...part,color});
  }
  return Object.freeze(out);
}
