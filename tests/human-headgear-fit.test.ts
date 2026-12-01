import {expect,test} from 'vitest';
import * as THREE from 'three/webgpu';
import {origamiHumanParts,HUMAN_REFERENCE_SCALE as S} from '../src/render/origami/human-geometry';
import {pawnGeometry} from '../src/render/pawn-geometry';
import {fitHumanBindPoint} from '../src/render/human-bind-fit';
import {humanHairFitTag,HUMAN_HAIR_MIN_BAND_HEIGHT,HUMAN_HAIR_SEAM_OVERLAP,HUMAN_OPEN_HEADGEAR_RIMS,HUMAN_HAIR_FITS,packHumanHeadgearFitRows} from '../src/render/human-headgear-fit';
import {apparelAppearance,apparelHeadgearCode,visibleHairMask} from '../src/render/character-apparel';
import {HAIR_MASKS} from '../src/render/pawn-appearance-shape';
import {HEAD_TYPES,HAIR_STYLES,type PawnAppearance} from '../src/sim/pawn-appearance';
import {APPAREL,newApparelState,type ApparelItem} from '../src/sim/apparel-rules';
import type {MaterialPile} from '../src/sim/types';
import {portraitDataUrl,setPortraitPersonalizedTextures,portraitPersonalizedTexturesEnabled} from '../src/ui/pawn-portrait';
import {actorMorphPoint,type ActorBakeSource} from '../src/render/origami/baked/actors/ActorAtlasModel';

type Point=readonly[number,number,number];
const caps=[
  [2,'apparel-flak-rim','apparel-flak-helmet'],
  [6,'apparel-tuque-cuff','apparel-tuque-cuff'],
  [8,'apparel-tuque-cuff','apparel-tuque-cuff'],
  [10,'apparel-simple-rim','apparel-simple-helmet'],
  [12,'apparel-cowboy-brim','apparel-cowboy-crown'],
  [14,'apparel-bowler-brim','apparel-bowler-crown'],
] as const;
const worn=(item:ApparelItem)=>apparelAppearance([{id:7,kind:'apparel',item,quantity:1,owner:{type:'apparel',pawnId:1},apparel:newApparelState(item)} as MaterialPile]);

test('packed hair metadata addresses the exact original float constants with one bounded static buffer',()=>{
  const {rows,rimRows,lockRows}=packHumanHeadgearFitRows();
  expect(rimRows).toBe(Math.max(...HUMAN_OPEN_HEADGEAR_RIMS.map(row=>row.code/2))+1);
  expect(lockRows).toBe(Math.max(...HUMAN_HAIR_FITS.map(row=>-row.fit))+1);
  expect(rows.byteLength).toBe((rimRows+lockRows)*4*Float32Array.BYTES_PER_ELEMENT);
  expect(rows.byteLength).toBeLessThanOrEqual(256);
  const occupied=new Set<number>();
  for(const row of HUMAN_OPEN_HEADGEAR_RIMS){
    const index=row.code>>>1;occupied.add(index);
    expect(Array.from(rows.subarray(index*4,index*4+4))).toEqual([row.y+HUMAN_HAIR_SEAM_OVERLAP,row.halfX,row.back,row.front].map(Math.fround));
  }
  for(const row of HUMAN_HAIR_FITS){
    const index=rimRows-row.fit;occupied.add(index);
    expect(Array.from(rows.subarray(index*4,index*4+4))).toEqual([row.bottom,row.top,row.back,row.crop?1:0].map(Math.fround));
  }
  for(let index=0;index<rimRows+lockRows;index++)if(!occupied.has(index))expect(Array.from(rows.subarray(index*4,index*4+4))).toEqual([0,0,0,0]);
});

test('every open rim fits all retained hairstyle pieces at its actual underside and morphed inner opening',()=>{
  const parts=origamiHumanParts(true,false,false,false,true);
  const points=(id:string)=>{
    const part=parts.find(p=>p.id===id)!;
    const p=part.geometry.getAttribute('position');
    return Array.from({length:p.count},(_,i)=>[p.getX(i)+part.at[0],p.getY(i)+part.at[1],p.getZ(i)+part.at[2]] as Point);
  };
  try{
    for(const [code,rimId,openingId]of caps){
      const rim=points(rimId),bottom=Math.min(...rim.map(p=>p[1])),top=Math.max(...rim.map(p=>p[1]));
      const opening=points(openingId),openingBottom=Math.min(...opening.map(p=>p[1]));
      const edge=opening.filter(p=>Math.abs(p[1]-openingBottom)<1e-6);
      const halfX=Math.max(...edge.map(p=>Math.abs(p[0]))),back=Math.min(...edge.map(p=>p[2])),front=Math.max(...edge.map(p=>p[2]));
      for(const head of HEAD_TYPES){
        const width=(head.width==='narrow'?.87:1)*(head.sex==='female'?.97:1);
        for(const style of HAIR_STYLES){
          const mask=visibleHairMask(HAIR_MASKS[style.shape],code);
          for(const part of parts.filter(p=>p.dye>=100&&p.dye<200&&(mask&2**(p.dye-100)))){
            const fit=humanHairFitTag(part.dye),source=points(part.id).map(([x,y,z])=>[x*S*width,y*S,z*S] as Point);
            const fitted=source.map(p=>fitHumanBindPoint(p,fit,0,head.sex==='female',code,S,width));
            const maxY=Math.max(...fitted.map(p=>p[1])),seam=fitted.filter(p=>Math.abs(p[1]-maxY)<1e-6);
            const label=`${code}/${head.id}/${style.id}/${part.id}`;
            // The hair enters the opaque rim thickness. A strict-below oracle
            // would accept the old visible gap and miss this actual seam.
            expect(maxY/S,label).toBeGreaterThan(bottom);
            expect(maxY/S,label).toBeLessThan(top);
            expect(maxY/S,label).toBeCloseTo(bottom+HUMAN_HAIR_SEAM_OVERLAP,6);
            for(const [x,,z]of seam){
              expect(Math.abs(x)/S,label).toBeLessThanOrEqual(halfX*width+1e-6);
              expect(z/S,label).toBeGreaterThanOrEqual(back-1e-6);
              expect(z/S,label).toBeLessThanOrEqual(front+1e-6);
            }
            const authoredHem=Math.min(...source.map(p=>p[1]));
            const expectedHem=[100,102,103].includes(part.dye)
              ? Math.min(authoredHem,(bottom+HUMAN_HAIR_SEAM_OVERLAP-HUMAN_HAIR_MIN_BAND_HEIGHT)*S)
              : authoredHem;
            expect(Math.min(...fitted.map(p=>p[1])),label).toBeCloseTo(expectedHem,7);
          }
        }
      }
    }
  }finally{for(const part of parts)part.geometry.dispose();}
});

test('short and long side locks taper around the ear and retain their back hem instead of shifting a flat plank',()=>{
  const parts=origamiHumanParts();
  try{
    for(const code of caps.map(row=>row[0]))for(const index of [4,5,8,9]){
      const part=parts.find(p=>p.dye===100+index)!,p=part.geometry.getAttribute('position');
      const original=Array.from({length:p.count},(_,i)=>[p.getX(i)+part.at[0],p.getY(i)+part.at[1],p.getZ(i)+part.at[2]] as Point);
      const bottom=Math.min(...original.map(p=>p[1])),hem=original.filter(p=>p[1]===bottom);
      const fitted=hem.map(p=>fitHumanBindPoint(p,humanHairFitTag(part.dye),0,false,code,1));
      expect(Math.min(...fitted.map(p=>p[2]))).toBeCloseTo(Math.min(...hem.map(p=>p[2])),6);
      expect(Math.max(...fitted.map(p=>p[2]))).toBeLessThan(Math.max(...hem.map(p=>p[2])));
      expect(Math.max(...fitted.map(p=>Math.abs(p[0])))).toBeLessThan(Math.max(...hem.map(p=>Math.abs(p[0]))));
    }
  }finally{for(const part of parts)part.geometry.dispose();}
});

test('the atlas scalar adapter keeps distinct real headgear fits instead of reducing equipment to a boolean',()=>{
  const geometry=pawnGeometry(true,false,false,false,true);
  try{
    geometry.setAttribute('aShape',new THREE.InstancedBufferAttribute(new Float32Array([0,0,0,0]),4));
    const equipment=new THREE.InstancedBufferAttribute(new Float32Array([0,0,2,0]),4);geometry.setAttribute('aEquipment',equipment);
    const dye=geometry.getAttribute('dye'),p=geometry.getAttribute('position');
    const vertex=Array.from({length:p.count},(_,i)=>i).filter(i=>dye.getX(i)===101).sort((a,b)=>p.getY(b)-p.getY(a))[0]!;
    const source={kind:'human',geometry} as ActorBakeSource;
    const flak=actorMorphPoint(source,vertex,0);equipment.setZ(0,12);const cowboy=actorMorphPoint(source,vertex,0);
    expect(cowboy[1]).toBeGreaterThan(flak[1]);
    equipment.setZ(0,0);const bare=actorMorphPoint(source,vertex,0);expect(bare[1]).toBeGreaterThan(cowboy[1]);
    for(const [code]of caps){
      equipment.setZ(0,code);
      for(let i=0;i<p.count;i+=3){
        if(!humanHairFitTag(dye.getX(i)))continue;
        const triangle=[0,1,2].map(c=>new THREE.Vector3(...actorMorphPoint(source,i+c,0)));
        expect(new THREE.Triangle(...triangle as [THREE.Vector3,THREE.Vector3,THREE.Vector3]).getArea(),`${code}/${dye.getX(i)}/${i}`).toBeGreaterThan(1e-12);
      }
    }
  }finally{geometry.dispose();}
});

test('portraits use the same fitted hairline under each open hat, while masks and veils keep hair, beard and eyes',()=>{
  const source=pawnGeometry(true,false,false,false,true),position=source.getAttribute('position'),dye=source.getAttribute('dye'),fit=source.getAttribute('bindPivot'),draw=source.index;
  const identity:PawnAppearance={version:1,sex:'male',bodyType:'Male',headType:'Male_AverageNormal',hair:'Long',beard:'Full',skinColor:0xc28e68,hairColor:0x3b271b};
  const personalized=portraitPersonalizedTexturesEnabled();setPortraitPersonalizedTextures(false);
  const yaw=.24,pitch=.18,eye=new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  const project=([x,y,z]:Point)=>[48+(x*Math.cos(yaw)-z*Math.sin(yaw))*91,9+(1.52-(y*Math.cos(pitch)-(x*Math.sin(yaw)+z*Math.cos(yaw))*Math.sin(pitch)))*89].map(n=>Number(n.toFixed(2))).join(',');
  const triangles=(tag:number,code:number)=>{
    const result:string[]=[];
    for(let i=0;i<(draw?.count??position.count);i+=3){
      const at=draw?.getX(i)??i;if(dye.getX(at)!==tag)continue;
      const p=[0,1,2].map(c=>{const v=draw?.getX(i+c)??i+c;return fitHumanBindPoint([position.getX(v),position.getY(v),position.getZ(v)],fit.getW(v),0,false,code,S);});
      if(new THREE.Triangle(...p.map(v=>new THREE.Vector3(...v)) as [THREE.Vector3,THREE.Vector3,THREE.Vector3]).getNormal(new THREE.Vector3()).dot(eye)>0)result.push(p.map(project).join(' '));
    }
    return result;
  };
  const polygons=(item?:ApparelItem)=>new Set([...decodeURIComponent(portraitDataUrl(identity,item?worn(item):apparelAppearance()).split(',')[1]!).matchAll(/<polygon points="([^"]+)"/g)].map(m=>m[1]!));
  try{
    for(const item of ['cloth-cowboy-hat','cloth-bowler-hat','cloth-tuque','steel-simple-helmet','flak-helmet','psychic-foil-helmet'] as const){
      const code=apparelHeadgearCode(worn(item)),actual=polygons(item),expected=triangles(code===12||code===14?100:101,code);
      expect(expected.length,item).toBeGreaterThan(0);for(const triangle of expected)expect(actual.has(triangle),item).toBe(true);
    }
    for(const item of Object.keys(APPAREL).filter(item=>['cloth-mask','war-veil'].includes(APPAREL[item as ApparelItem].family??'')).concat('wood-war-mask') as ApparelItem[]){
      expect(apparelHeadgearCode(worn(item)),item).toBe(0);
      const actual=polygons(item);for(const tag of [100,101,106,108,109,200,201,203,204,60])for(const triangle of triangles(tag,0))expect(actual.has(triangle),`${item}/${tag}`).toBe(true);
    }
    for(const item of ['recon-helmet','marine-helmet'] as const){
      const actual=polygons(item);for(const tag of [100,101,200,60])for(const triangle of triangles(tag,0))expect(actual.has(triangle),`${item}/${tag}`).toBe(false);
    }
  }finally{setPortraitPersonalizedTextures(personalized);source.dispose();}
});
