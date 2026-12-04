import {isNewMetalFlakHelmet503,type NewMetalFlakHelmetItem503} from '../sim/metal-flak-helmet-503.ts';
import type {Drawing,PictoPalette} from './picto-artwork.ts';

/** Original 64-point helmet ink. The common shell matches the existing flak
 * subject; material pigments and three small marks remain distinct in SVG. */
const shell='M 10 36 Q 11 11 31 10 Q 52 11 54 35 L 49 40 L 46 49 L 37 50 L 35 37 Z';
const artwork:Readonly<Record<NewMetalFlakHelmetItem503,{readonly fill:string;readonly mark:string}>>=Object.freeze({
 'silver-flak-helmet':Object.freeze({fill:'#c5cbcd',mark:'M 25 17 L 25 30 M 30 16 L 30 29 M 35 17 L 35 29'}),
 'gold-flak-helmet':Object.freeze({fill:'#d5b66f',mark:'M 25 26 L 25 19 L 30 23 L 34 17 L 39 22 L 42 18 L 42 27 Z'}),
 'uranium-flak-helmet':Object.freeze({fill:'#718c75',mark:'M 26 19 L 39 19 L 39 28 L 26 28 Z M 30 22 L 35 22 L 35 25 L 30 25 Z'}),
});
export function drawMetalFlakHelmetArtwork503(d:Drawing,id:string,p:PictoPalette):boolean {
 if(!isNewMetalFlakHelmet503(id))return false;
 const a=artwork[id];d.path(shell,a.fill);d.line([[11,37],[45,36]],3,p.paper);
 d.path(a.mark,null,1.6,p.ink);d.line([[43,39],[41,47]],1.5,p.ink);return true;
}
export function metalFlakHelmetSvg503(item:NewMetalFlakHelmetItem503):string {
 const a=artwork[item];
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><path d="${shell}" fill="${a.fill}" stroke="#40392f" stroke-width="1.8" stroke-linejoin="round"/><path d="M 11 37 L 45 36" stroke="#eee6d4" stroke-width="3"/><path d="${a.mark}" stroke="#40392f" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M 43 39 L 41 47" stroke="#40392f" stroke-width="1.5"/></svg>`;
}
