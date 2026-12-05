/** Held weapons of the new asset set: the same boxes, poses and dyes as the
 * historical ones, painted in the reference page's weapon palette (dark gun
 * metal, warm wood, bright steel blades, cyan glow on spacer optics). */
export function newHeldWeaponColor(color:number):number {
  const r=color>>16&255,g=color>>8&255,b=color&255,lum=(.299*r+.587*g+.114*b)/255;
  if(b>r+28&&b>g)return 0x52f2ff;
  if(r>g+12&&g>b+8)return lum<.36?0x4f321e:lum<.5?0x6b472b:0x9c6e46;
  return lum>.72?0xd8e6ed:lum>.5?0x8e9ba8:lum>.36?0x454e59:0x23282e;
}
