import type {Drawing,PictoPalette} from './picto-artwork';

/** Original 64-point strawberry rosette, shared by SVG and native ink. */
export function drawStrawberry435(d:Drawing,p:PictoPalette):void {
 d.line([[17,55],[47,55]],1.8,p.wood);
 d.path('M 31 52 Q 28 34 31 17',null,2,p.green);
 d.path('M 30 37 Q 9 40 10 23 Q 26 20 30 37 Z',p.sage);
 d.path('M 31 29 Q 31 9 49 12 Q 51 27 31 29 Z',p.green);
 d.path('M 32 45 Q 39 29 55 34 Q 54 49 32 45 Z',p.sage);
 for(const [x,y,scale] of [[22,42,1],[43,37,.8]] as const){
  d.path(`M ${x-8*scale} ${y-7*scale} Q ${x} ${y-12*scale} ${x+8*scale} ${y-7*scale} Q ${x+11*scale} ${y} ${x} ${y+12*scale} Q ${x-11*scale} ${y} ${x-8*scale} ${y-7*scale} Z`,p.red);
  d.shape([[x-8*scale,y-7*scale],[x-3*scale,y-9*scale],[x,y-6*scale],[x+4*scale,y-9*scale],[x+8*scale,y-7*scale],[x+3*scale,y-4*scale],[x,y-6*scale],[x-4*scale,y-4*scale]],p.green,true,1.2);
  for(const [dx,dy] of [[-3,-1],[3,0],[-2,5],[2,6]] as const)d.ellipse(x+dx*scale,y+dy*scale,.7*scale,1.1*scale,p.ochre,0);
 }
}
