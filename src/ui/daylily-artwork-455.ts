import type {Drawing,PictoPalette} from './picto-artwork';

/** Original stem, long leaves and six broad petals, shared by the resource
 * pictogram, crop choice, native ink and exported SVG. */
export function drawDaylily455(d:Drawing,p:PictoPalette):void {
 d.line([[16,55],[49,55]],1.8,p.wood);
 d.path('M 32 54 Q 34 36 31 22',null,2,p.green);
 d.path('M 31 53 Q 10 46 12 32 Q 27 37 31 53 Z',p.sage);
 d.path('M 32 52 Q 51 41 52 28 Q 34 35 32 52 Z',p.green);
 d.path('M 31 26 Q 19 15 23 5 Q 35 8 34 22 Z',p.ochre);
 d.path('M 31 25 Q 34 8 46 8 Q 47 20 34 27 Z',p.ochre);
 d.path('M 33 25 Q 49 17 56 26 Q 49 36 34 29 Z',p.ochre);
 d.path('M 32 26 Q 46 32 43 43 Q 30 39 29 28 Z',p.ochre);
 d.path('M 31 26 Q 25 42 13 38 Q 15 26 28 24 Z',p.ochre);
 d.path('M 29 25 Q 11 26 9 15 Q 21 9 31 23 Z',p.ochre);
 d.ellipse(32,26,4.2,3.8,p.red);
 d.line([[32,26],[28,18]],1,p.wood);d.line([[33,25],[40,20]],1,p.wood);
}
