import type {Drawing,PictoPalette} from './picto-artwork';

/** Original folded hull and its two visibly distinct emitters. */
export function drawCrashedShipArtwork462(d:Drawing,id:string,p:PictoPalette):boolean {
 if(id!=='defoliator-ship-part'&&id!=='psychic-droner-ship-part')return false;
 const psychic=id==='psychic-droner-ship-part';
 d.shape([[5,45],[11,29],[27,22],[49,25],[59,42],[48,53],[22,55]],psychic?p.plum:p.sage);
 d.shape([[11,29],[25,33],[27,22]],p.silver);d.shape([[25,33],[50,32],[49,25],[27,22]],p.stone);
 d.shape([[25,33],[50,32],[59,42],[34,47]],p.silver);d.line([[25,33],[22,55]],2,p.ink);
 d.line([[9,43],[20,45]],1.5,p.wood);d.line([[36,49],[48,46]],1.5,p.darkBlue);
 if(psychic){
  d.line([[39,31],[40,14]],2.5,p.darkBlue);d.ellipse(40,12,4,4,p.plum);
  d.path('M 33 8 Q 28 13 33 19',null,1.8,p.plum);d.path('M 47 7 Q 53 13 47 20',null,1.8,p.plum);
 }else{
  d.line([[37,32],[39,13]],2.2,p.green);d.path('M 39 22 Q 30 18 32 10 Q 40 11 39 22 Z',p.green);
  d.path('M 40 25 Q 50 21 51 12 Q 42 13 40 25 Z',p.ochre);d.line([[31,37],[43,35]],3,p.darkBlue);
 }
 return true;
}
