import {drawCrashedShipArtwork462} from './crashed-ship-artwork-462';
import type {Drawing,PictoPalette} from './picto-artwork';

/** Additional catalogue subjects in the same 64-point ink as the original set.
 * Material variants carry the pigment of their actual delivered item. */
export function drawCatalogueArtwork(d:Drawing,id:string,material:string|undefined,p:PictoPalette):boolean {
 const fill=material??p.sage;
 if(drawCrashedShipArtwork462(d,id,p))return true;
 if(material!==undefined&&id.startsWith('neurotrainer-')){
  // The Core skill variants all use the same physical SkillNeurotrainer.
  d.path('M 13 39 L 13 27 Q 13 21 20 18 L 45 14 Q 52 15 53 24 L 52 38 Q 50 45 43 46 L 23 50 Q 15 48 13 39 Z',p.silver);
  d.path('M 18 28 L 23 23 L 43 20 Q 48 20 48 25 L 47 35 L 22 40 L 18 36 Z',p.darkBlue);
  d.line([[24,32],[29,31],[34,25],[36,32],[42,30]],1.8,p.paper);
  d.line([[22,45],[40,41]],1.5,p.wood);
  return true;
 }
 switch(id){
 case 'rocket-swarm-turret':
  d.shape([[8,51],[25,43],[46,44],[56,52],[41,59],[16,57]],p.stone);
  d.shape([[22,49],[24,27],[40,26],[44,50],[34,54]],p.darkBlue);
  d.shape([[12,21],[40,9],[56,16],[57,33],[24,43],[11,36]],p.ochre);
  d.shape([[12,21],[25,26],[24,43],[11,36]],p.wood);
  for(const [x,y] of [[17,27],[21,31],[17,35]] as const)d.ellipse(x,y,1.8,1.8,p.ink,0);
  d.line([[28,29],[51,21],[51,28],[28,36]],1.5,p.paper);break;
 case 'ornate-door':
  d.path('M 10 57 L 10 24 Q 12 11 31 6 Q 52 10 54 24 L 54 57 Z',p.wood);
  d.path('M 16 54 L 16 26 Q 19 14 31 12 Q 46 15 48 27 L 48 54 Z',p.ochre);
  d.shape([[31,20],[42,32],[32,47],[22,33]],p.paper);
  d.ellipse(32,33,3.8,3.8,p.plum);d.ellipse(43,37,2,2,p.ink,0);d.line([[8,57],[56,57]],2);break;
 case 'watermill-generator':
  d.path('M 5 51 Q 12 45 20 51 Q 27 57 34 50 Q 43 45 51 51',null,2,p.blue);
  d.path('M 6 55 Q 14 50 21 55 Q 28 59 35 54 Q 42 49 49 54 Q 55 58 60 54',null,2,p.blue);
  d.shape([[31,19],[43,10],[57,19],[57,43],[32,43]],p.wood);
  d.line([[29,20],[42,9],[59,19]],2.5,p.ink);d.rect(43,27,9,13,p.darkBlue);
  d.ellipse(25,36,16,17,p.ochre);d.ellipse(25,36,11,12,p.paper);
  for(const end of [[25,20],[41,35],[25,52],[9,36]] as const)d.line([[25,36],end],2.7,p.wood);
  d.ellipse(25,36,3.3,3.3,p.stone);break;
 case 'psychite-refining':
  d.path('M 9 31 Q 30 25 51 31 Q 50 47 40 51 L 39 55 L 24 55 L 22 50 Q 13 46 9 31 Z',p.stone);
  d.ellipse(30,31,20,5,p.plum);
  d.path('M 29 30 L 43 9 Q 49 5 53 10 Q 55 14 49 19 L 35 34 Z',p.wood);
  d.path('M 24 28 Q 11 25 10 13 Q 22 13 27 25 Z',p.sage);break;
 case 'go-juice-production':case 'go-juice':
  d.path('M 14 40 L 38 16 L 48 26 L 24 51 L 17 51 Z',p.blue);
  d.shape([[31,16],[36,11],[53,28],[48,33]],p.silver);
  d.line([[42,16],[52,6],[59,13],[49,23]],3,p.ink);
  d.line([[19,46],[9,55]],2.5,p.darkBlue);d.line([[29,33],[33,37]],1.8,p.paper);
  if(id==='go-juice-production')d.path('M 9 24 Q 1 19 9 10 Q 17 18 9 24 Z',p.ochre);break;
 case 'psychoid-brewing':case 'psychite-tea':
  d.path('M 7 28 Q 23 22 45 27 L 43 42 Q 40 50 27 51 Q 14 51 10 42 Z',p.paper);
  d.path('M 45 33 Q 59 28 57 39 Q 55 47 43 45',null,3.5,p.wood);
  d.ellipse(26,28,18,4,p.plum);d.path('M 7 52 Q 32 59 56 50',null,2,p.wood);
  if(id==='psychoid-brewing')d.path('M 19 21 Q 13 16 20 8 M 30 20 Q 24 15 32 5 M 41 22 Q 36 16 42 11',null,2,p.green);
  else d.path('M 26 40 Q 19 44 17 34 Q 25 34 26 40 Z',p.sage);break;
 case 'wake-up-production':case 'wake-up':
  d.path('M 12 39 L 36 15 Q 44 8 52 15 Q 60 23 52 31 L 28 55 Q 21 61 13 54 Q 6 47 12 39 Z',p.paper);
  d.path('M 24 27 L 36 15 Q 44 8 52 15 Q 60 23 52 31 L 40 43 Z',p.red);
  d.line([[17,43],[23,36]],1.8,p.ochre);
  if(id==='wake-up-production')d.line([[10,19],[15,9],[21,14],[25,6]],2.5,p.ochre);break;
 case 'transport-pods':
  d.path('M 17 42 Q 14 19 26 7 Q 32 2 38 7 Q 50 21 47 42 L 42 50 L 22 50 Z',p.silver);
  d.path('M 21 36 L 43 36 L 42 46 L 22 46 Z',p.ochre);
  d.ellipse(32,23,7,9,p.darkBlue);d.line([[17,44],[10,56],[24,51]],4,p.wood);d.line([[47,44],[54,56],[40,51]],4,p.wood);break;
 case 'mortars':
  d.shape([[7,51],[24,44],[48,46],[56,54],[34,58]],p.stone);
  d.line([[28,40],[19,51]],3,p.ink);d.line([[34,32],[45,51]],3,p.ink);
  d.shape([[20,45],[39,13],[51,19],[30,51]],p.darkBlue);
  d.ellipse(45,16,7,4.5,p.ink,1.5,p.silver);d.line([[27,38],[38,20]],1.5,p.paper);break;
 case 'charged-shot':
  d.path('M 9 38 Q 27 37 40 27 M 9 47 Q 27 46 38 37 M 15 26 Q 23 26 29 21',null,2.6,p.blue);
  d.shape([[44,9],[36,26],[43,26],[37,47],[56,21],[49,21],[54,7]],p.ochre);
  d.ellipse(14,15,2.3,2.3,p.darkBlue,0);break;
 case 'multibarrel-weapons':
  for(const y of [20,30,40])d.shape([[9,y+8],[42,y-1],[53,y+1],[18,y+13]],p.silver);
  d.shape([[23,24],[31,22],[38,45],[30,48]],p.darkBlue);
  for(const y of [20,30,40])d.ellipse(49,y,5,3.4,p.ink,1.3,p.silver);break;
 case 'cocoa':
  d.path('M 17 44 Q 30 26 36 9 Q 48 9 53 19 Q 46 32 26 36',p.sage);
  d.path('M 10 48 Q 11 36 25 29 Q 39 26 44 36 Q 45 49 32 55 Q 14 61 10 48 Z',p.ochre);
  d.path('M 14 52 Q 25 34 38 33 M 22 55 Q 36 43 42 37',null,1.5,p.wood);break;
 case 'shield-belts':case 'shield-belt':
  d.path('M 6 25 Q 33 12 57 25 L 57 39 Q 34 51 6 39 Z',p.wood);
  d.path('M 22 21 L 42 21 L 46 32 Q 43 46 32 51 Q 20 44 18 32 Z',p.silver);
  d.path('M 26 27 L 38 27 L 39 34 Q 37 42 32 44 Q 26 39 25 33 Z',p.blue);
  d.line([[8,34],[16,32]],1.6,p.paper);d.line([[48,32],[56,34]],1.6,p.paper);break;
 case 'marine-armor':
  d.shape([[25,9],[39,9],[42,16],[52,17],[59,28],[54,38],[45,36],[44,49],[39,56],[24,56],[20,49],[19,36],[10,38],[5,28],[12,17],[22,16]],fill);
  d.shape([[20,20],[44,20],[48,28],[40,38],[24,38],[16,28]],p.silver);
  d.shape([[27,21],[37,21],[42,27],[36,34],[28,34],[22,27]],p.darkBlue);
  d.line([[25,44],[39,44],[40,50],[24,50]],1.5,p.ink);break;
 case 'marine-helmet':
  d.path('M 12 36 Q 10 17 24 11 Q 43 6 52 22 L 53 39 L 46 50 L 20 50 L 13 43 Z',fill);
  d.shape([[15,28],[49,27],[45,39],[39,42],[24,41],[18,37]],p.darkBlue);
  d.line([[21,33],[44,32]],1.6,p.blue);d.line([[25,47],[39,47]],2,p.silver);break;
 case 'psychic-foil-helmet':
  d.shape([[10,44],[14,25],[25,18],[31,5],[37,15],[46,20],[54,45],[45,52],[18,52]],p.silver);
  d.line([[15,32],[29,27],[32,12],[39,28],[50,32]],2,p.plum);
  d.line([[19,41],[26,36],[34,44],[43,36],[49,42]],1.8,p.paper);break;
 case 'psychic-animal-pulser':
  d.path('M 7 34 Q 18 26 24 18 L 42 18 Q 53 22 56 35 L 54 47 L 42 54 L 19 52 L 8 45 Z',p.sage);
  d.path('M 19 41 Q 19 35 26 32 Q 31 25 36 32 Q 44 36 43 43 Q 40 48 31 44 Q 20 48 19 41 Z',p.wood);
  for(const [x,y] of [[20,29],[27,24],[35,24],[42,29]] as const)d.ellipse(x,y,2,2.5,p.paper,1.2);
  d.path('M 12 21 Q 19 10 32 9 Q 45 9 52 18',null,2,p.green);break;
 case 'psychic-soothe-pulser':
  d.path('M 10 42 Q 7 35 14 28 L 25 21 L 44 21 Q 51 26 55 38 L 52 48 L 39 55 L 20 53 Z',p.plum);
  d.ellipse(32,38,12,10,p.paper);d.path('M 25 39 Q 32 27 40 38 Q 35 45 25 39 Z',p.blue,1.5);
  d.path('M 15 22 Q 32 9 49 22 M 20 12 Q 32 3 44 12',null,2,p.darkBlue);break;
 case 'techprof-subpersona-core':
  d.shape([[9,22],[27,9],[49,12],[56,24],[54,44],[35,55],[13,50]],p.darkBlue);
  d.shape([[17,24],[29,16],[44,17],[48,28],[44,44],[31,48],[20,42]],p.ochre);
  d.path('M 29 38 Q 22 31 29 27 Q 34 20 40 28 Q 43 35 36 38 L 36 42 L 31 42 Z',p.paper,1.4);
  d.line([[29,30],[38,30]],1.4,p.blue);break;
 case 'healer-mech-serum':
  d.path('M 19 21 L 22 16 L 42 16 L 46 22 L 47 50 Q 45 56 32 56 Q 20 56 17 50 Z',p.silver);
  d.rect(22,9,20,8,p.darkBlue);d.path('M 22 27 Q 33 31 42 26 L 42 47 Q 31 53 22 47 Z',p.sage);
  d.line([[26,37],[38,37]],2.7,p.paper);d.line([[32,31],[32,43]],2.7,p.paper);break;
 case 'reinforced-barrel':
  d.shape([[9,42],[45,12],[54,16],[55,24],[19,54],[10,49]],p.silver);
  d.line([[22,31],[30,39]],4,p.darkBlue);d.line([[34,21],[42,30]],4,p.darkBlue);
  d.ellipse(50,18,5,4,p.ink,1.8,p.stone);d.line([[18,44],[39,27]],1.4,p.paper);break;
 case 'shell-emp':
  d.shape([[20,55],[20,25],[27,12],[38,12],[44,25],[44,55]],fill);
  d.rect(18,48,28,8,p.stone);
  d.shape([[33,20],[24,34],[30,34],[28,45],[40,31],[34,31],[39,20]],p.ochre, true,1.3);break;
 case 'shell-smoke':
  d.path('M 21 53 L 21 24 Q 21 13 32 10 Q 43 14 43 24 L 43 53 Z',fill);
  d.rect(19,47,26,8,p.stone);
  d.path('M 25 36 Q 21 32 27 30 Q 25 25 32 26 Q 36 24 38 29 Q 45 30 39 37 Z',p.paper,1.3);break;
 case 'shell-firefoam':
  d.path('M 18 51 L 18 23 Q 19 13 28 11 L 36 11 Q 45 14 46 23 L 46 51 Q 32 57 18 51 Z',fill);
  d.ellipse(32,30,9,10,p.paper,1.4);d.ellipse(29,31,2,2,p.blue,1);
  d.line([[19,45],[45,45]],2,p.ink);break;
 case 'shell-antigrain':
  d.shape([[16,52],[18,25],[26,14],[26,8],[38,8],[38,14],[46,25],[48,52],[38,55],[26,55]],fill);
  d.ellipse(32,34,10,9,p.darkBlue);
  d.line([[27,34],[37,34]],2,p.paper);d.line([[32,29],[32,39]],2,p.paper);break;
 case 'simple-prosthetic-heart':
  d.path('M 15 27 L 17 15 L 23 12 L 30 24 L 35 13 L 44 14 L 46 29 Q 52 36 45 46 L 33 54 L 21 47 Q 13 42 15 27 Z',p.silver);
  d.ellipse(32,36,11,10,p.darkBlue);d.line([[24,37],[29,37],[33,31],[36,40],[42,36]],1.8,p.paper);break;
 case 'cochlear-implant':
  d.path('M 15 39 Q 10 26 21 20 Q 36 11 47 23 Q 56 35 45 46 Q 33 57 21 47',null,5,p.silver);
  d.path('M 25 42 Q 17 34 27 27 Q 35 22 41 28 Q 46 35 39 41 Q 33 45 29 39 Q 26 33 34 33',null,2.4,p.darkBlue);
  d.rect(10,38,14,9,p.ochre);break;
 case 'power-claw':
  d.shape([[11,39],[16,25],[33,23],[43,34],[34,47],[22,53],[12,49]],p.stone);
  d.path('M 27 26 Q 28 9 39 7 L 37 21 L 32 29 M 36 29 Q 44 11 55 13 L 49 24 L 42 33 M 41 35 Q 51 26 59 31 L 49 39 L 41 42',p.silver);
  d.line([[16,40],[29,35],[34,40]],2,p.darkBlue);break;
 case 'joywire':
  d.path('M 9 47 Q 10 30 21 30 Q 32 31 31 41 Q 29 51 40 48 Q 49 46 48 31',null,4,p.plum);
  d.shape([[39,19],[46,12],[56,15],[58,26],[49,34],[40,28]],p.silver);
  d.path('M 44 24 Q 49 31 54 21',null,1.8,p.ochre);break;
 case 'painstopper':
  d.shape([[13,23],[22,12],[45,13],[53,24],[53,42],[43,52],[20,50],[12,41]],p.darkBlue);
  d.rect(20,21,24,23,p.silver);
  d.path('M 23 34 L 28 34 L 33 26 L 37 37 L 42 37 M 23 43 L 42 23',null,2.3,p.red);break;
 case 'heart':
  d.path('M 14 29 Q 11 19 24 16 L 27 9 L 33 10 L 34 20 L 39 12 L 45 15 L 43 24 Q 53 30 46 46 L 33 56 Q 17 49 14 29 Z',p.red);
  d.path('M 23 24 Q 33 26 34 34 L 31 44 M 33 31 L 41 28',null,1.6,p.paper);break;
 case 'lung':
  d.line([[33,10],[33,27],[23,33],[18,41]],4,p.wood);d.line([[33,27],[43,34],[46,42]],3,p.wood);
  d.path('M 29 21 Q 21 18 14 31 Q 6 42 10 50 Q 19 57 29 49 Z',p.plum);
  d.path('M 37 21 Q 46 19 53 33 Q 60 46 53 52 Q 47 56 37 50 Z',p.plum);
  d.line([[18,44],[23,37],[28,34]],1.5,p.paper);d.line([[38,34],[44,38],[48,45]],1.5,p.paper);break;
 case 'kidney':
  d.path('M 12 34 Q 14 18 29 13 Q 44 9 49 21 Q 51 31 39 34 Q 35 36 39 44 Q 40 53 29 55 Q 14 54 12 34 Z',p.plum);
  d.path('M 40 31 Q 28 34 29 42 M 39 34 Q 48 38 52 49',null,2,p.paper);break;
 case 'liver':
  d.path('M 8 32 Q 11 21 24 18 Q 43 13 55 24 L 56 36 Q 52 47 41 46 L 31 47 Q 25 53 17 48 Q 6 43 8 32 Z',p.red);
  d.path('M 21 49 Q 28 38 30 29 Q 35 23 41 22 M 30 32 L 44 34',null,1.6,p.wood);break;
 case 'archotech-arm':
  d.shape([[13,9],[27,8],[33,15],[26,28],[34,37],[44,39],[49,45],[45,55],[40,49],[34,53],[30,49],[33,44],[20,38],[14,29],[16,20]],p.silver);
  d.ellipse(21,27,5,5,p.darkBlue);d.line([[23,17],[20,25],[25,33],[38,43]],2,p.sage);break;
 case 'archotech-eye':
  d.path('M 6 32 Q 15 16 32 16 Q 49 15 58 31 Q 45 50 31 48 Q 15 46 6 32 Z',p.silver);
  d.ellipse(32,32,12,12,p.darkBlue);d.ellipse(32,32,7,7,p.sage);d.ellipse(32,32,3,3,p.ink,0);
  d.line([[10,31],[19,32]],1.3,p.ochre);d.line([[45,32],[54,31]],1.3,p.ochre);break;
 case 'archotech-leg':
  d.shape([[19,8],[35,8],[41,15],[34,28],[35,35],[29,47],[39,49],[48,48],[53,54],[49,58],[17,58],[16,51],[21,34],[15,27]],p.silver);
  d.ellipse(27,30,7,6,p.darkBlue);d.line([[27,13],[26,23],[30,33],[24,47],[25,53],[42,53]],2,p.sage);break;
 case 'war-mask':
  d.path('M 14 19 L 25 11 L 41 12 L 51 19 L 50 44 L 32 56 L 14 43 Z',fill);
  d.shape([[19,28],[28,26],[26,33],[20,33]],p.ink);d.shape([[36,26],[45,28],[44,33],[38,33]],p.ink);
  d.line([[32,20],[30,42],[34,42]],2.3,p.paper);d.line([[23,45],[32,48],[41,44]],2.5,p.red);break;
 case 'breach-axe':
  d.shape([[10,53],[13,59],[47,18],[43,13]],p.wood);
  d.path('M 28 16 Q 41 12 51 6 L 57 15 L 55 30 L 45 36 L 41 25 L 30 27 Z',fill);
  d.line([[52,12],[52,23],[47,29]],1.8,p.paper);break;
 case 'club':
  d.path('M 10 52 L 33 20 Q 41 7 51 10 Q 60 16 53 28 L 19 57 Q 12 61 10 52 Z',fill);
  d.path('M 31 29 Q 45 23 49 15 M 17 48 L 22 53',null,1.7,p.wood);break;
 case 'gladius':
  d.shape([[19,37],[34,15],[54,8],[51,25],[29,44]],fill);
  d.line([[24,39],[47,15]],1.7,p.paper);d.line([[15,35],[32,47]],4,p.wood);d.line([[22,41],[12,54]],4,p.wood);d.ellipse(11,54,3,3,p.ochre);break;
 case 'ikwa':
  d.line([[11,56],[41,24]],4,p.wood);
  d.path('M 31 31 Q 35 12 55 7 Q 54 24 37 35 Z',fill);
  d.line([[35,31],[49,14]],1.6,p.paper);d.line([[30,34],[35,38]],2,p.ochre);break;
 case 'neolithic-weapon':
  d.path('M 8 53 Q 17 40 33 23 L 39 28 L 15 60 Z',p.wood);
  d.shape([[27,25],[36,11],[51,9],[56,17],[46,29],[34,32]],p.stone);
  d.line([[34,29],[45,16],[49,20]],1.5,p.paper);break;
 case 'chocolate':
  d.shape([[12,29],[40,11],[54,19],[54,34],[28,53],[12,43]],p.wood);
  d.shape([[12,29],[40,11],[54,19],[27,38]],'#86583e');
  d.line([[21,23],[36,31]],1.4,p.paper);d.line([[31,17],[45,25]],1.4,p.paper);d.line([[20,33],[47,15]],1.4,p.paper);break;
 case 'chicken-egg':
  d.path('M 17 40 C 17 27 25 12 33 12 C 41 13 48 29 48 41 Q 48 53 33 54 Q 18 53 17 40 Z','#e0c49f');
  d.line([[22,36],[23,31],[26,27]],1.5,p.paper);break;
 case 'goose-egg':
  d.path('M 13 41 C 13 28 23 8 32 7 C 42 7 52 27 52 41 Q 52 56 33 57 Q 14 57 13 41 Z','#e9e3ce');
  d.path('M 18 41 Q 18 32 24 24',null,1.6,p.silver);break;
 case 'frag-grenades':
  d.path('M 12 38 Q 11 27 23 22 L 39 22 Q 51 25 52 39 Q 50 53 32 56 Q 14 53 12 38 Z',p.sage);
  d.rect(25,13,14,11,p.stone);d.ellipse(44,14,6,6,p.paper,1.8);
  d.path('M 17 34 L 46 34 M 18 44 L 46 44 M 27 26 L 27 51 M 37 25 L 38 50',null,1.5,p.green);break;
 case 'emp-grenades':
  d.shape([[13,25],[22,19],[46,23],[50,43],[42,51],[18,49],[11,41]],p.darkBlue);
  d.rect(24,12,16,9,p.silver);d.shape([[32,25],[22,36],[29,36],[26,45],[42,32],[34,32],[38,25]],p.ochre);break;
 case 'molotovs':
  d.path('M 20 30 Q 23 25 24 21 L 24 12 L 37 12 L 37 22 Q 37 26 44 31 Q 49 37 47 51 Q 38 58 20 53 Q 15 49 20 30 Z',p.ochre);
  d.path('M 29 14 L 35 7 L 43 10 L 48 5 L 51 14 L 43 19 L 36 16 Z',p.paper);
  d.line([[22,43],[41,43]],3,p.red);break;
 case 'incendiary-launcher':
  d.shape([[8,41],[18,29],[39,22],[52,14],[57,20],[48,31],[28,39],[25,49],[17,51],[18,42]],p.wood);
  d.line([[36,29],[49,22]],3,p.red);d.line([[11,43],[8,50]],2,p.ink);break;
 case 'smoke-launcher':
  d.shape([[8,39],[17,30],[49,22],[55,26],[53,34],[22,42],[19,50],[11,50],[13,42]],p.darkBlue);
  d.path('M 48 15 Q 50 7 56 10 Q 61 11 59 17 Q 56 23 50 20',p.silver,1.4);d.line([[25,36],[43,30]],2,p.paper);break;
 case 'triple-rocket-launcher':
  for(const y of [19,27,35])d.shape([[7,y+11],[48,y],[57,y+4],[18,y+17]],p.stone);
  d.shape([[21,31],[29,28],[37,44],[28,48]],p.wood);
  for(const y of [19,27,35])d.ellipse(54,y+2,4,3,p.ink,1.5,p.ochre);break;
 case 'doomsday-rocket-launcher':
  d.shape([[7,36],[44,17],[53,19],[58,26],[53,32],[16,51],[7,47]],p.darkBlue);
  d.ellipse(52,24,5,5,p.ink,2,p.red);d.line([[14,39],[40,26]],2.5,p.ochre);d.line([[21,47],[21,55]],4,p.wood);break;
 case 'charge-rifle':
  d.shape([[7,42],[15,32],[24,30],[34,21],[54,16],[58,21],[57,26],[34,35],[29,46],[22,46],[23,39],[14,47]],p.darkBlue);
  d.line([[29,31],[39,26],[49,24]],2.7,p.blue);d.line([[36,29],[42,27]],1.4,p.paper);break;
 case 'charge-lance':
  d.shape([[6,48],[13,36],[25,31],[47,14],[57,12],[59,17],[47,26],[31,38],[25,51],[18,51],[20,43],[13,49]],p.silver);
  d.line([[29,35],[43,23],[55,16]],2.5,p.plum);d.line([[30,42],[40,34]],1.6,p.darkBlue);break;
 case 'minigun':
  d.shape([[8,34],[22,28],[30,19],[40,21],[39,26],[56,21],[59,27],[57,34],[37,40],[32,49],[18,49],[12,43]],p.darkBlue);
  d.ellipse(26,39,9,9,p.ochre);d.ellipse(26,39,3,3,p.stone);
  d.line([[40,29],[56,25]],1.7,p.paper);d.line([[40,35],[55,31]],1.7,p.silver);break;
 case 'pila':
  d.line([[10,54],[44,20]],3,p.wood);
  d.shape([[36,26],[40,15],[55,7],[49,23],[40,30]],p.silver);
  d.line([[14,49],[10,44]],2,p.red);d.line([[17,47],[13,42]],2,p.red);break;
 case 'elephant-tusk':
  d.path('M 8 47 Q 33 57 48 39 Q 57 28 52 11 Q 48 25 39 30 Q 27 38 11 34 Z',p.paper);
  d.path('M 15 43 Q 35 46 47 35',null,1.6,p.ochre);break;
 case 'yayo':
  d.shape([[9,39],[37,29],[55,36],[29,49]],p.silver);
  d.path('M 16 38 Q 24 34 28 25 Q 34 14 40 32 Q 47 33 49 36 L 29 45 Z',p.paper);
  d.line([[20,34],[26,32]],1.3,p.wood);break;
 case 'flake':
  d.shape([[11,43],[13,31],[23,25],[29,32],[25,45]],p.ochre);
  d.shape([[25,33],[30,19],[43,13],[48,25],[39,36]],p.wood);
  d.shape([[33,47],[40,34],[53,34],[57,44],[44,51]],p.paper);break;
 case 'smokeleaf-joint':
  d.path('M 11 48 L 43 16 L 51 22 L 21 56 Z',p.paper);
  d.line([[40,19],[46,25]],3,p.wood);d.line([[15,47],[22,52]],2.4,p.ink);
  d.path('M 45 13 Q 40 8 46 5 M 51 15 Q 54 10 58 11',null,1.6,p.blue);break;
 case 'luciferium':
  for(const [x,y] of [[14,35],[27,19],[38,37]] as const){
   d.path(`M ${x} ${y} L ${x+13} ${y-8} Q ${x+19} ${y-10} ${x+20} ${y-4} Q ${x+21} ${y} ${x+16} ${y+3} L ${x+4} ${y+11} Q ${x-2} ${y+12} ${x-3} ${y+7} Q ${x-4} ${y+3} ${x} ${y} Z`,p.red);
   d.line([[x+2,y+2],[x+13,y-5]],1.5,p.paper);
  }break;
 case 'smokeleaf-leaves':
  d.path('M 31 43 Q 13 44 7 29 L 22 34 L 13 16 L 27 26 L 31 7 L 36 26 L 49 16 L 42 33 L 57 28 Q 51 42 35 43 Z',p.sage);
  d.line([[31,54],[33,30]],2,p.green);break;
 case 'psychoid-leaves':
  d.path('M 24 47 Q 8 42 9 28 Q 23 25 32 35 Q 27 16 38 11 Q 52 10 56 20 Q 54 34 37 42 Z',p.green);
  d.path('M 20 53 Q 33 45 47 22 M 32 42 L 18 34',null,1.7,p.paper);d.ellipse(37,13,3,3,p.plum);break;
 case 'hood':
  d.path('M 11 52 L 13 35 Q 14 14 30 8 Q 49 10 52 32 L 55 52 L 38 56 L 27 52 Z',fill);
  d.path('M 22 35 Q 16 25 25 17 Q 32 14 40 22 Q 46 27 43 36 L 34 41 Z',p.paper);
  d.line([[33,42],[28,52]],1.7,p.wood);break;
 case 'tribal-headdress':
  d.path('M 16 35 Q 7 25 10 13 Q 20 16 24 31 Q 16 15 22 6 Q 33 10 34 30 Q 31 11 42 7 Q 48 17 43 30 Q 49 15 57 18 Q 57 32 48 38 Z',fill);
  d.path('M 12 37 Q 33 23 54 36 L 49 47 Q 33 39 16 49 Z',p.ochre);
  d.line([[18,40],[25,36],[32,41],[40,35],[48,39]],1.8,p.paper);break;
 case 'cloth-mask':
  d.path('M 19 29 Q 8 20 7 33 Q 7 42 19 42 M 45 29 Q 55 20 57 33 Q 57 42 46 42',null,2,p.wood);
  d.path('M 17 28 Q 24 28 32 23 Q 40 28 47 28 L 46 42 Q 32 57 18 42 Z',fill);
  d.path('M 24 37 Q 33 39 41 37 M 25 42 Q 32 46 40 42',null,1.4,p.paper);break;
 case 'robe':
  d.shape([[24,9],[40,9],[53,17],[58,34],[48,39],[43,30],[46,55],[18,55],[21,30],[16,39],[6,33],[11,18]],fill);
  d.line([[24,10],[36,28],[27,55]],2,p.paper);d.line([[22,33],[43,33]],2.5,p.wood);break;
 case 'war-veil':
  d.path('M 11 25 Q 15 11 32 10 Q 48 10 53 25 L 52 49 Q 34 61 13 48 Z',fill);
  d.path('M 14 27 Q 32 22 50 27 L 49 34 Q 32 30 15 35 Z',p.ink);
  d.line([[18,44],[24,39],[30,46],[38,39],[44,45]],1.7,p.paper);break;
 default:return false;
 }
 return true;
}
