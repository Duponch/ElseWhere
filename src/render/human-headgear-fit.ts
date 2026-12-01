import type {HumanPoint} from './origami/human-reference';

/** Original bind units. Geometry and both render adapters use these authored
 * rim boxes, including the same clearance as the rest of the head apparel. */
export const HUMAN_HEADGEAR_CLEARANCE=.008;
const rim=(code:number,id:string,size:HumanPoint,at:HumanPoint,openingWidth:number,openingDepth:number,openingZ:number)=>({
  code,id,size,at,
  y:at[1]-size[1]/2-HUMAN_HEADGEAR_CLEARANCE/4,
  halfX:openingWidth/2+HUMAN_HEADGEAR_CLEARANCE,
  back:openingZ-openingDepth/2-HUMAN_HEADGEAR_CLEARANCE,
  front:openingZ+openingDepth/2+HUMAN_HEADGEAR_CLEARANCE,
});
const flak=rim(2,'apparel-flak-rim',[.47,.035,.45],[0,1.535,.01],.44,.44,-.01);
const tuque=rim(6,'apparel-tuque-cuff',[.45,.075,.45],[0,1.565,-.01],.45,.45,-.01);
export const HUMAN_OPEN_HEADGEAR_RIMS=Object.freeze([
  flak,tuque,{...tuque,code:8},
  rim(10,'apparel-simple-rim',[.47,.035,.45],[0,1.55,.01],.44,.44,0),
  rim(12,'apparel-cowboy-brim',[.74,.025,.66],[0,1.59,-.01],.42,.42,-.01),
  rim(14,'apparel-bowler-brim',[.53,.025,.51],[0,1.595,-.01],.43,.43,-.01),
]);

/** Close the seam inside the rim's thickness, away from coplanar cap faces. */
export const HUMAN_HAIR_SEAM_OVERLAP=.001;
export const HUMAN_HAIR_MIN_BAND_HEIGHT=.01;
export const HUMAN_HAIR_SWEEP_SLOPE=.17;
export const HUMAN_HAIR_SIDE_HEM_WIDTH=.9;
export const HUMAN_HAIR_SIDE_HEM_DEPTH=.6;
export const HUMAN_HAIR_BACK_FIT=-1;
export const HUMAN_HAIR_SIDE_FIT=-2;
export const HUMAN_HAIR_CROP_FIT=-3;
export const HUMAN_HAIR_LONG_BACK_FIT=-4;
export const HUMAN_HAIR_LONG_SIDE_FIT=-5;
export const HUMAN_HAIR_FRINGE_FIT=-6;
export const HUMAN_HAIR_SWEPT_FIT=-7;

/** Shared authored boxes keep fitting bounds tied to the actual hairstyles. */
export const HUMAN_HAIR_BOXES:readonly (readonly [HumanPoint,HumanPoint])[]=[
  [[.40,.14,.40],[0,1.60,-.02]],
  [[.40,.20,.11],[0,1.50,-.18]],
  [[.397,.105,.07],[0,1.56,.184]],[[.397,.105,.07],[0,1.56,.184]],
  [[.11,.17,.37],[-.195,1.51,-.015]],[[.11,.17,.37],[.195,1.51,-.015]],
  [[.40,.47,.13],[0,1.32,-.19]],
  [[.20,.20,.18],[0,1.58,-.26]],
  [[.10,.45,.37],[-.205,1.40,-.015]],[[.10,.45,.37],[.205,1.40,-.015]],
  [[.10,.23,.34],[0,1.66,-.02]],[[.23,.115,.29],[0,1.70,-.03]],
  [[.124,.115,.105],[-.104,1.65,.205]],[[.124,.115,.105],[.104,1.65,.205]],
  [[.355,.035,.34],[0,1.615,-.01]],
];
const lock=(fit:number,index:number,side=false,crop=false)=>{
  const [size,at]=HUMAN_HAIR_BOXES[index]!;
  return {fit,bottom:at[1]-size[1]/2-(index===3?size[0]/2*HUMAN_HAIR_SWEEP_SLOPE:0),top:at[1]+size[1]/2,back:at[2]-size[2]/2,side,crop};
};
export const HUMAN_HAIR_FITS=Object.freeze([
  lock(HUMAN_HAIR_CROP_FIT,0,false,true),lock(HUMAN_HAIR_FRINGE_FIT,2,false,true),lock(HUMAN_HAIR_SWEPT_FIT,3,false,true),
  lock(HUMAN_HAIR_BACK_FIT,1),lock(HUMAN_HAIR_SIDE_FIT,4,true),
  lock(HUMAN_HAIR_LONG_BACK_FIT,6),lock(HUMAN_HAIR_LONG_SIDE_FIT,8,true),
]);

/** Cold immutable shader metadata: actual even headgear codes index the first
 * domain, negative bind tags index the second. Neutral padded rows keep both
 * domains directly addressable without a select chain or a frame-time writer. */
export function packHumanHeadgearFitRows():{rows:Float32Array;rimRows:number;lockRows:number} {
  const rimRows=Math.max(...HUMAN_OPEN_HEADGEAR_RIMS.map(row=>row.code>>>1))+1;
  const lockRows=Math.max(...HUMAN_HAIR_FITS.map(row=>-row.fit))+1;
  const rows=new Float32Array((rimRows+lockRows)*4);
  for(const row of HUMAN_OPEN_HEADGEAR_RIMS)rows.set([row.y+HUMAN_HAIR_SEAM_OVERLAP,row.halfX,row.back,row.front],(row.code>>>1)*4);
  for(const row of HUMAN_HAIR_FITS)rows.set([row.bottom,row.top,row.back,row.crop?1:0],(rimRows-row.fit)*4);
  return {rows,rimRows,lockRows};
}
export function humanHairFitTag(dye:number):number {
  if(dye===100)return HUMAN_HAIR_CROP_FIT;
  if(dye===102)return HUMAN_HAIR_FRINGE_FIT;
  if(dye===103)return HUMAN_HAIR_SWEPT_FIT;
  if(dye===101)return HUMAN_HAIR_BACK_FIT;
  if(dye===104||dye===105)return HUMAN_HAIR_SIDE_FIT;
  if(dye===106)return HUMAN_HAIR_LONG_BACK_FIT;
  if(dye===108||dye===109)return HUMAN_HAIR_LONG_SIDE_FIT;
  return 0;
}
export const humanUpperHeadWidth=(head:number)=>(head%6>=3?.87:1)*(head>=6?.97:1);
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));

/** CPU counterpart of the resident vertex fit, after the common head morph.
 * Lock hems stay in place; their upper edges meet this hat's actual opening.
 * Side locks taper around the ear instead of translating a rectangular plank. */
export function fitHumanHairPoint([x,y,z]:HumanPoint,fit:number,headgear:number,scale:number,headWidth=1):HumanPoint {
  const profile=HUMAN_OPEN_HEADGEAR_RIMS.find(row=>row.code===headgear);
  if(!profile||fit>=0)return [x,y,z];
  const rimY=(profile.y+HUMAN_HAIR_SEAM_OVERLAP)*scale;
  const row=HUMAN_HAIR_FITS.find(row=>row.fit===fit);
  if(!row)return [x,y,z];
  const along=clamp((y/scale-row.bottom)/(row.top-row.bottom),0,1);
  // Keep the entire fitted face nonsingular, including crown/fringe wholly
  // above a low rim. The tiny band avoids flattened metric/contour faces.
  const bottom=row.crop?Math.min(row.bottom*scale,rimY-HUMAN_HAIR_MIN_BAND_HEIGHT*scale):row.bottom*scale;
  y=bottom+along*(rimY-bottom);
  if(row.side){
    x*=HUMAN_HAIR_SIDE_HEM_WIDTH+(1-HUMAN_HAIR_SIDE_HEM_WIDTH)*along;
    z=row.back*scale+(z-row.back*scale)*(HUMAN_HAIR_SIDE_HEM_DEPTH+(1-HUMAN_HAIR_SIDE_HEM_DEPTH)*along);
  }
  const halfX=profile.halfX*scale*headWidth;
  x+=(clamp(x,-halfX,halfX)-x)*along;
  z+=(clamp(z,profile.back*scale,profile.front*scale)-z)*along;
  return [x,y,z];
}
