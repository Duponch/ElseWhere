import type * as THREE from 'three/webgpu';
import type {GraphicsStyleContext} from './graphics-style';

/** The two independent paint layers of a personalized texture:
 * - 'full': base paint (Pastel/Gouache grain) with the custom drawings;
 * - 'neutral': base paint only, the drawings removed;
 * - 'drawings': the drawings alone over a flat neutral colour, used while the
 *   base paint is switched off but the drawings stay on. */
export type PersonalizedPixelMode='full'|'neutral'|'drawings';
export function personalizedPixelMode(drawings:boolean,basePaint:boolean):PersonalizedPixelMode {
  return drawings?basePaint?'full':'drawings':'neutral';
}

/** Swap immutable pixels on the existing texture at a settings boundary.
 * Producers keep their existing one-read material and ownership. The pixel
 * builder receives the drawings flag and the complete layer mode; builders
 * cache each variant, so no Canvas or allocation is repeated per toggle. */
export function bindPersonalizedTexture(context:GraphicsStyleContext|undefined,map:THREE.DataTexture,
  pixels:(enabled:boolean,mode:PersonalizedPixelMode)=>Uint8Array):()=>void {
  const apply=(enabled:boolean)=>{
    const data=pixels(enabled,personalizedPixelMode(enabled,context?.basePaint??true)),image=map.image;
    if(!(data instanceof Uint8Array)||data.length!==image.width*image.height*4)
      throw Error('Personalized texture must keep its exact RGBA dimensions');
    if(image.data!==data){image.data=data;map.needsUpdate=true;}
  };
  let unsubscribe=()=>{},closed=false;
  const release=()=>{if(closed)return;closed=true;unsubscribe();map.removeEventListener('dispose',release);};
  if(context)unsubscribe=context.trackPersonalizedTextures(apply);else apply(true);
  map.addEventListener('dispose',release);
  return release;
}
