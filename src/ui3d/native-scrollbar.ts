import {NATIVE_INK,NATIVE_SCROLL} from './native-ui-scale';

/** One scroll bar style for every scrolling region (windows, inspector cards,
 * float menus): a thin rounded track and thumb painted against the outer side
 * of Core's 16-point lane, so `NATIVE_SCROLL.gap` points of paper always
 * separate the content from the bar. `x, y, w, h` is the lane (or the thumb's
 * slice of it), in the context's units; `scale` converts interface points to
 * those units. */
export function paintScrollPill(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,axis:'x'|'y',thumb:boolean,scale=1):void{
  const bar=Math.min(NATIVE_SCROLL.bar*scale,axis==='y'?w:h);
  const rect=axis==='y'?{x:x+w-bar,y,w:bar,h}:{x,y:y+h-bar,w,h:bar};
  const r=Math.min(rect.w,rect.h)/2;
  if(rect.w<=0||rect.h<=0)return;
  ctx.save();
  ctx.fillStyle=thumb?NATIVE_INK.scrollThumb:NATIVE_INK.scrollTrack;
  ctx.beginPath();
  ctx.moveTo(rect.x+r,rect.y);
  ctx.lineTo(rect.x+rect.w-r,rect.y);ctx.arc(rect.x+rect.w-r,rect.y+r,r,-Math.PI/2,0);
  ctx.lineTo(rect.x+rect.w,rect.y+rect.h-r);ctx.arc(rect.x+rect.w-r,rect.y+rect.h-r,r,0,Math.PI/2);
  ctx.lineTo(rect.x+r,rect.y+rect.h);ctx.arc(rect.x+r,rect.y+rect.h-r,r,Math.PI/2,Math.PI);
  ctx.lineTo(rect.x,rect.y+r);ctx.arc(rect.x+r,rect.y+r,r,Math.PI,Math.PI*1.5);
  ctx.closePath();ctx.fill();
  ctx.restore();
}
export function scrollThumb(height:number,viewport:number,content:number,minimum=28):number{
  return Math.min(height,Math.max(minimum,height*viewport/Math.max(1,content)));
}

/** A vertical track and thumb sharing the same lane. */
export function paintScrollLane(ctx:CanvasRenderingContext2D,laneX:number,y:number,height:number,offset:number,max:number,contentHeight:number,minimum=28,viewport=height):void{
  const lane=NATIVE_SCROLL.lane,thumb=scrollThumb(height,viewport,contentHeight,minimum),top=y+(height-thumb)*(max>0?offset/max:0);
  paintScrollPill(ctx,laneX,y,lane,height,'y',false);
  paintScrollPill(ctx,laneX,top,lane,thumb,'y',true);
}
