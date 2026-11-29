import type {DrawStyle} from '../ui/designator-draw-styles';

/** Original ink symbols on the style card. All three controls share its face. */
export function paintDrawStylePanel(ctx:CanvasRenderingContext2D,style:DrawStyle,ink:string,font:string):void {
  ctx.fillStyle=ctx.strokeStyle=ink;ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=2;
  for(const direction of [-1,1]){
    const x=direction<0?14:166;
    ctx.beginPath();ctx.moveTo(x-direction*4,20);ctx.lineTo(x+direction*3,27);ctx.lineTo(x-direction*4,34);ctx.stroke();
    ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(direction<0?'Q':'E',x-direction*22,27);
  }
  ctx.beginPath();
  switch(style){
    case 'line':ctx.moveTo(74,27);ctx.lineTo(106,27);break;
    case 'angled':ctx.moveTo(74,36);ctx.lineTo(83,36);ctx.lineTo(83,30);ctx.lineTo(91,30);ctx.lineTo(91,24);ctx.lineTo(99,24);ctx.lineTo(99,18);ctx.lineTo(106,18);break;
    case 'oval':case 'ring':ctx.ellipse(90,27,17,11,0,0,Math.PI*2);break;
    default:ctx.rect(74,17,32,20);
  }
  if(style==='rectangle'||style==='oval')ctx.fill();else ctx.stroke();
}
