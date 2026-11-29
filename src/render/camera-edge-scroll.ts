/** Core `CameraDriver.CalculateCurInputDollyVect`, screen-edge part: active
 * in full screen only, when the player's option allows it and no window is
 * under the pointer. The four corners (200, 255 × 250, 225 × 250, 255 px)
 * never scroll; the side bands are 20 px, the bottom band 6 px and only after
 * the pointer has rested there 0.28 s (Core's main buttons sit there).
 * Pixels are interface pixels, as Core's `UI.MousePositionOnUI`. Pure state
 * machine: the caller owns the timer value and the pointer. */
export const EDGE_SCROLL={band:20,bottomBand:6,bottomDelay:.28,rateRatio:35/50,shiftFactor:2.4} as const;

export interface EdgeScrollState {bottomSince:number}
export const newEdgeScrollState=():EdgeScrollState=>({bottomSince:-1});

/** Unit direction of the edge dolly (x right, y up on screen), before the rate. */
export function edgeScrollDirection(x:number,y:number,width:number,height:number,nowSeconds:number,state:EdgeScrollState):{x:number;y:number} {
  const result={x:0,y:0};let bottom=false;
  // Core rect, rect2, rect3, rect4: the corners measured from the top-left.
  const corner=x<200&&y<200||x>=width-250&&y<255||x<225&&y>=height-250||x>=width-250&&y>=height-250;
  if(!corner&&x>=0&&y>=0&&x<=width&&y<=height){
    if(x<EDGE_SCROLL.band)result.x-=1;
    if(x>width-EDGE_SCROLL.band)result.x+=1;
    if(y<EDGE_SCROLL.band)result.y+=1;
    if(y>height-EDGE_SCROLL.bottomBand){
      if(state.bottomSince<0)state.bottomSince=nowSeconds;
      if(nowSeconds-state.bottomSince>=EDGE_SCROLL.bottomDelay)result.y-=1;
      bottom=true;
    }
  }
  if(!bottom)state.bottomSince=-1;
  return result;
}
