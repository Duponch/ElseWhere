import {expect,test} from 'vitest';
import {CORE_INTERACTIONS_407} from '../src/sim/history-core-defs-407.ts';
import {battleName653,battlePhrase653,interactionPhrase653,type PhraseContext653} from '../src/sim/log-phrases-653.ts';
import type {BattleActor653,BattleEntry653} from '../src/sim/battle-log-653.ts';
import {frenchSentence653,nounOf653} from '../src/sim/log-text-fr-653.ts';
import {sidedPart} from '../src/sim/part-side-label.ts';
import {animalBodyModel} from '../src/sim/body-model.ts';
import {PHRASE_LABELS_653} from '../src/bridge/pawn-log-reply-653.ts';
import {ITEM_DEFINITIONS} from '../src/sim/items.ts';

const actors=new Map<string,BattleActor653>([
  ['pawn:1',{k:'pawn:1',n:'Élise',g:1,f:1,r:14,m:3}],['pawn:2',{k:'pawn:2',n:'Rourke',f:2,r:5,m:9}],
  ['animal:3',{k:'animal:3',s:'hare'}],['mech:4',{k:'mech:4',s:'lancer',f:3}],
]);
const context:PhraseContext653={actors,labels:PHRASE_LABELS_653,faction:id=>({1:'Nouvelle-Aube',2:'Les Crocs noirs',3:'Mécanoïdes'} as Record<number,string>)[id]};
const say=(entry:Omit<BattleEntry653,'i'|'t'>,i=7)=>battlePhrase653({i,t:1,...entry},context);
const sound=(text:string)=>{
  expect(text).toMatch(/^[«A-ZÀ-ÖØ-Þ]/);expect(text).toMatch(/[.!?»]$/);
  // Nothing left unresolved, no broken contraction or missing elision.
  expect(text).not.toMatch(/[[\]{}_]|undefined|ERR| {2}|'|,,/);
  expect(text).not.toMatch(/(?<!\p{L})(?:de le|de les|à le|à les|de un|de une)(?!\p{L})/u);
  expect(text).not.toMatch(/(?<!\p{L})(?:[ldjmtsn]e|la|que) [aeiouyéèêâîôûœ]/iu);
};

test('every interaction of the game has varied sentences, the same number always tells the same one',()=>{
  const counts:Record<string,number>={};
  for(const def of CORE_INTERACTIONS_407){
    const read=(id:number)=>interactionPhrase653({id,def,extras:[]},{name:'Élise',facts:'f'},{name:'Rourke',facts:'m'}),seen=new Set<string>();
    for(let id=1;id<=60;id++){const text=read(id);sound(text);seen.add(text);}
    counts[def]=seen.size;
    expect(read(5)).toBe(read(5));
  }
  // A break-up and a proposal have no subject to vary: as many as in Core.
  expect(Object.entries(counts).filter(([,n])=>n<=10)).toEqual([['Breakup',4],['MarriageProposal',3]]);
  // The number of an imported entry is that of the source game.
  expect(interactionPhrase653({id:1,sourceId:42,def:'Chitchat',extras:[]},{name:'A',facts:'f'},{name:'B',facts:'m'})).toBe(interactionPhrase653({id:42,def:'Chitchat',extras:[]},{name:'A',facts:'f'},{name:'B',facts:'m'}));
});

test('the outcome of an interaction follows it, animals without a name are named after their species',()=>{
  const plain=interactionPhrase653({id:9,def:'RomanceAttempt',extras:[]},{name:'Élise',facts:'f'},{name:'Rourke',facts:'m'});
  const told=interactionPhrase653({id:9,def:'RomanceAttempt',extras:['Sentence_RomanceAttemptRejected']},{name:'Élise',facts:'f'},{name:'Rourke',facts:'m'});
  expect(told.startsWith(plain)).toBe(true);expect(told.length).toBeGreaterThan(plain.length+10);sound(told);
  const texts=Array.from({length:40},(_,i)=>interactionPhrase653({id:i+1,def:'TameAttempt',extras:[]},{name:'Rourke',facts:'m'},{facts:'hare:f'}));
  for(const text of texts)sound(text);
  expect(texts.some(text=>text.includes('lièvre'))).toBe(true);
});

test('shots, blows, explosions and falls name the weapon and the parts, with the right gender',()=>{
  const every:Omit<BattleEntry653,'i'|'t'>[]=[
    {k:'fire',a:'pawn:1',b:'pawn:2',w:'bolt-action-rifle'},{k:'fire',a:'pawn:2',b:'mech:4',w:'assault-rifle',u:1},{k:'fire',a:'pawn:2',w:'molotovs'},{k:'fire',a:'b:mini-turret',b:'mech:4',w:'mini-turret-gun',u:1},
    {k:'hit',a:'pawn:1',b:'pawn:2',w:'revolver',d:['left-leg']},{k:'hit',a:'pawn:1',b:'pawn:2',w:'recurve-bow',d:['left-hand','!left-radius']},{k:'hit',a:'pawn:1',b:'b:wall',o:'pawn:2',w:'revolver'},
    {k:'hit',a:'pawn:1',o:'pawn:2',w:'revolver',y:'miss'},{k:'hit',a:'pawn:1',b:'mech:4',w:'revolver',y:'deflect',d:['torso']},{k:'hit',b:'pawn:1',w:'revolver',d:['torso']},
    {k:'melee',a:'pawn:1',b:'pawn:2',w:'steel-longsword',q:'steel-longsword-edge',x:'cut',d:['left-arm']},{k:'melee',a:'pawn:2',b:'pawn:1',q:'left-fist',x:'blunt',y:'miss'},{k:'melee',a:'animal:3',b:'pawn:1',q:'teeth',x:'bite',y:'dodge'},
    {k:'blast',a:'pawn:2',b:'pawn:1',x:'bomb',w:'frag-grenades',d:['torso','left-arm']},{k:'blast',b:'pawn:1',x:'flame',d:['torso']},{k:'blast',b:'mech:4',x:'emp',w:'emp-grenades',a:'pawn:1'},{k:'blast',b:'pawn:1',x:'extinguish'},{k:'blast',b:'pawn:1',x:'smoke'},
    {k:'harm',b:'pawn:1',x:'ceiling',d:['head']},{k:'harm',b:'animal:3',x:'fire',d:['torso']},{k:'harm',b:'pawn:2',x:'spike-trap',d:['left-leg']},{k:'harm',b:'pawn:2',x:'power-beam'},{k:'harm',b:'pawn:2',x:'tornado'},
    {k:'state',b:'pawn:1',x:'downed',a:'pawn:2',h:'gunshot',q:'left-leg'},{k:'state',b:'pawn:2',x:'died',h:'blood-loss'},{k:'state',b:'animal:3',x:'exploded',a:'pawn:1'},
    {k:'stun',b:'pawn:2',a:'pawn:1'},{k:'item',a:'pawn:1',b:'pawn:2',w:'psychic-insanity-lance'},
  ];
  for(const entry of every){
    const seen=new Set<string>();
    for(let i=1;i<=80;i++){const text=say(entry,i);sound(text);seen.add(text);}
    expect(seen.size,JSON.stringify(entry)).toBeGreaterThan(entry.k==='stun'||entry.k==='item'||entry.k==='harm'||entry.k==='blast'?0:4);
  }
  const leg=Array.from({length:60},(_,i)=>say({k:'hit',a:'pawn:1',b:'pawn:2',w:'revolver',d:['left-leg']},i+1));
  expect(leg.filter(text=>text.includes('jambe gauche')).length).toBeGreaterThan(40);
  // The recipient's gender: Élise is « touchée », never « touché ».
  const her=Array.from({length:200},(_,i)=>say({k:'hit',a:'pawn:2',b:'pawn:1',w:'revolver',d:['left-leg']},i+1)).filter(text=>/^Élise a été/.test(text));
  expect(her.length).toBeGreaterThan(5);for(const text of her)expect(text).toMatch(/^Élise a été \p{L}+(?:ée|ie|te|ue|se)(?!\p{L})/u);
});

test('Battle.GetName: one, two, one side, two sides, more',()=>{
  const battle=(...e:Omit<BattleEntry653,'i'|'t'>[])=>battleName653({i:3,t:1,e:e.map((x,i)=>({i:i+1,t:1,...x}))},context);
  expect(battle({k:'harm',b:'pawn:1',x:'fire'})).toContain('Élise');
  const duel=battle({k:'fire',a:'pawn:1',b:'pawn:2',w:'revolver'});expect(duel).toContain('Élise');expect(duel).toContain('Rourke');
  const extra=new Map(actors).set('pawn:5',{k:'pawn:5',n:'Ana',g:1,f:1}).set('pawn:6',{k:'pawn:6',n:'Bo',f:1}),wide={...context,actors:extra};
  const named=(...e:Omit<BattleEntry653,'i'|'t'>[])=>battleName653({i:3,t:1,e:e.map((x,i)=>({i:i+1,t:1,...x}))},wide);
  expect(named({k:'melee',a:'pawn:1',b:'pawn:5',x:'blunt',q:'left-fist'},{k:'melee',a:'pawn:1',b:'pawn:6',x:'blunt',q:'left-fist'})).toContain('Nouvelle-Aube');
  const war=named({k:'fire',a:'pawn:1',b:'pawn:2',w:'revolver'},{k:'fire',a:'pawn:5',b:'pawn:2',w:'revolver'});expect(war).toContain('Nouvelle-Aube');expect(war).toContain('Crocs noirs');
  const brawl=named({k:'fire',a:'pawn:1',b:'pawn:2',w:'revolver'},{k:'fire',a:'mech:4',b:'pawn:2',w:'lancer-gun'});expect(brawl).not.toContain('Nouvelle-Aube');
});

test('French details: elisions, contractions, the side of a part, every item has a gender and an article',()=>{
  expect(frenchSentence653('Élise a vu l\'arme de Ana et le chien de le voisin, à les pieds de Hugo.')).toBe('Élise a vu l’arme d’Ana et le chien du voisin, aux pieds de Hugo.');
  expect(['Oreille','Patte avant','Pied avant','Œil','Épaule'].map(name=>sidedPart(name,'right'))).toEqual(['Oreille droite','Patte avant droite','Pied avant droit','Œil droit','Épaule droite']);
  const labels=Object.values(animalBodyModel('hare').byId).map(p=>p!.label);expect(labels).toContain('Oreille droite');expect(labels).not.toContain('Oreille droit');
  for(const item of Object.values(ITEM_DEFINITIONS))expect(nounOf653(item.label).n.length).toBeGreaterThan(0);
});
