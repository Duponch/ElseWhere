import {PAWN_PORTRAIT_BACKDROP} from '../ui/pawn-portrait';

/** A colonist portrait taped on the cardboard of a window: a square print on
 * photo paper, the image contained in its square (never stretched, whatever the
 * frame) with one thin print border, equal on the four sides. The print itself
 * is square (`photoPrintRect`), centred in the frame it is given. The tape
 * that holds it is its own transparent piece across the top edge
 * (`drawPhotoTape`). Pure canvas, painted once when a piece is (re)drawn. */
export const PHOTO_PAPER='#b5a994';
const PHOTO_EDGE='rgba(58,44,29,.28)';
const TAPE_FILL='rgba(221,197,138,.9)';
const TAPE_SHADE='rgba(120,88,38,.16)';
const TAPE_EDGE='rgba(110,80,34,.5)';

/** Stable small hash of a string: the tilt and the tape angles depend on the
 * portrait, never on the frame or a random draw. */
export function photoSeed(text:string):number{let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
/** The slight tilt of a taped photo, in radians (about ±1.4°). */
export function photoTilt(seed:number):number{return ((seed%1000)/1000-.5)*.05;}

/** The square print placed in a frame of `width × height`: as large as the
 * frame allows, centred, so a tall or wide frame never stretches it. */
export function photoPrintRect(width:number,height:number):{x:number;y:number;size:number}{
  const size=Math.max(1,Math.min(width,height));
  return {x:(width-size)/2,y:(height-size)/2,size};
}
/** The square image area inside a photo of `width × height`, with the same
 * border on the four sides. */
export function photoImageRect(width:number,height:number):{x:number;y:number;size:number}{
  const border=Math.max(2,Math.round(Math.min(width,height)*.075));
  const size=Math.max(1,Math.min(width-border*2,height-border*2));
  return {x:(width-size)/2,y:(height-size)/2,size};
}

/** Paints the photo on a canvas of `width × height` pixels (the piece's own
 * canvas). The background must already be the photo paper. */
export function drawTapedPhoto(ctx:CanvasRenderingContext2D,image:CanvasImageSource,width:number,height:number):void{
  const {x,y,size}=photoImageRect(width,height);
  ctx.save();
  ctx.fillStyle=PHOTO_PAPER;ctx.fillRect(0,0,width,height);
  ctx.fillStyle=PAWN_PORTRAIT_BACKDROP;ctx.fillRect(x,y,size,size);
  ctx.drawImage(image,x,y,size,size);
  ctx.strokeStyle=PHOTO_EDGE;ctx.lineWidth=Math.max(1,size/96);ctx.strokeRect(x+.5,y+.5,size-1,size-1);
  ctx.restore();
}
/** The strip of tape that holds the photo, on its own transparent canvas of
 * `width × height` pixels: a translucent band with torn short ends. */
export function drawPhotoTape(ctx:CanvasRenderingContext2D,width:number,height:number,seed:number):void{
  ctx.clearRect(0,0,width,height);
  const teeth=5,inset=height*.18,step=(height-inset*2)/teeth,torn=width*.035;
  const edge=(x:number,dir:number)=>{const points:[number,number][]=[];for(let i=0;i<=teeth;i++){const r=((seed>>>(i*3))&7)/7;points.push([x+dir*torn*(i%2?r:.15),inset+i*step]);}return points;};
  const left=edge(torn,1),right=edge(width-torn,-1).reverse();
  ctx.beginPath();ctx.moveTo(left[0]![0],left[0]![1]);
  for(const [x,y] of left)ctx.lineTo(x,y);
  for(const [x,y] of right)ctx.lineTo(x,y);
  ctx.closePath();
  ctx.fillStyle=TAPE_FILL;ctx.fill();
  ctx.fillStyle=TAPE_SHADE;ctx.fillRect(torn,inset+(height-inset*2)*.55,width-torn*2,(height-inset*2)*.45);
  ctx.strokeStyle=TAPE_EDGE;ctx.lineWidth=Math.max(1,height*.04);
  ctx.beginPath();ctx.moveTo(torn,inset);ctx.lineTo(width-torn,inset);ctx.moveTo(torn,height-inset);ctx.lineTo(width-torn,height-inset);ctx.stroke();
}
