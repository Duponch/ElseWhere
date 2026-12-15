import {expect,it} from 'vitest';
import type {World} from '../src/sim/types.ts';
import {
  GAME_ENDER_COUNTDOWN_TICKS,GAME_ENDER_SCHEMA_627,NEW_WANDERERS_DELAY_TICKS,NEW_WANDERERS_RESPITE_TICKS,
  applyGameEnderWanderers627,threatsBlocked627,validGameEnder627,
} from '../src/sim/game-ender-627.ts';
import {adoptStrangerInBlack} from '../src/sim/stranger-in-black.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {campaignLetters352,type Letter352} from '../src/sim/letters-352.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import {controlledInjury} from './scenarios/health.ts';
import {malariaGeographicCamp454} from './scenarios/malaria-geography-v454.ts';
import {withHistoricalVersion} from './scenarios/old-schema.ts';

/** Two colonists, a Cassandra colony that once counted three: the man in black
 * (which needs three greatest colonists) must not rescue the fall under test. */
function camp():World {
  const w=malariaGeographicCamp454('temperate-forest',2).w;
  adoptStrangerInBlack(w);w.strangerInBlack!.greatestPopulation=2;
  return w;
}
const fall=(w:World)=>{for(const p of w.pawns.filter(isColonist))controlledInjury(w,p,'head',50000);};
const letters=(w:World):Letter352[]=>(campaignLetters352(w)?.archive??[]).filter((e):e is Letter352=>'cls'in e&&e.offer?.kind==='game-ended');
const toTen=(w:World)=>stepWorld(w,10-w.tick%10);

it('is silent while a colonist stands and never creates a field for a colony that did not fall',()=>{
  const w=camp();
  stepWorld(w,120);
  expect(w.gameEnder627).toBeUndefined();expect(letters(w)).toEqual([]);
  expect(threatsBlocked627(w,true)).toBe(false);expect(threatsBlocked627(w,false)).toBe(false);
});

it('ends the game after the last free colonist is gone: the game over letter 400 Core ticks later, then the choice',()=>{
  const w=camp();
  fall(w);toTen(w);
  const since=w.tick;
  expect(w.gameEnder627).toEqual({revision:1,created:0,endingSince:since});
  expect(threatsBlocked627(w,true)).toBe(true);expect(threatsBlocked627(w,false)).toBe(true);
  stepWorld(w,GAME_ENDER_COUNTDOWN_TICKS-1);expect(letters(w)).toEqual([]);
  stepWorld(w,1);
  expect(letters(w).map(l=>[l.title,l.offer])).toEqual([['Fin de partie',{kind:'game-ended',id:1}]]);
  const first=w.gameEnder627!.letterId!;
  expect(campaignLetters352(w)!.stack).toContain(first);
  // The letter cannot be dismissed while the colony is lost.
  expect(applyCommand(w,{type:'letter-dismiss',id:first})).toMatchObject({ok:false});
  // The refusal when it is not yet a choice.
  expect(applyCommand(w,{type:'game-ended-wanderers',letterId:first})).toMatchObject({ok:false});
  stepWorld(w,NEW_WANDERERS_DELAY_TICKS-1);
  expect(letters(w).length).toBe(1);
  stepWorld(w,1);
  const all=letters(w);expect(all.map(l=>l.title)).toEqual(['Fin de partie','De nouveaux vagabonds ?']);
  expect(all[1]!.offer).toEqual({kind:'game-ended',id:1,choice:true});
  expect(campaignLetters352(w)!.stack).not.toContain(first);expect(campaignLetters352(w)!.stack).toContain(all[1]!.id);
  expect(w.gameEnder627).toMatchObject({endingSince:since,letterId:all[1]!.id,choice:true});
  expect(validateWorld(w)).toEqual([]);
});

it('takes the ending back when a colonist stands again',()=>{
  const w=camp(),proto=structuredClone(w.pawns.find(isColonist)!);
  fall(w);toTen(w);
  stepWorld(w,GAME_ENDER_COUNTDOWN_TICKS);expect(letters(w).length).toBe(1);
  const letter=w.gameEnder627!.letterId!;
  // Someone stands again (a person walking in, here a copy of a colonist).
  proto.id=w.nextId++;w.pawns.push(proto);
  stepWorld(w,10);
  expect(w.gameEnder627).toEqual({revision:1,created:0});
  expect(campaignLetters352(w)!.stack).not.toContain(letter);
  expect(threatsBlocked627(w,true)).toBe(false);
});

it('creates new wanderers from the choice: three persons with their possessions, five days without big threats',()=>{
  const w=camp();
  fall(w);toTen(w);
  stepWorld(w,GAME_ENDER_COUNTDOWN_TICKS+NEW_WANDERERS_DELAY_TICKS);
  const choice=letters(w).at(-1)!,before=w.pawns.length;
  expect(choice.offer).toMatchObject({choice:true});
  expect(applyCommand(w,{type:'game-ended-wanderers',letterId:choice.id+1})).toMatchObject({ok:false});
  const copy=deserializeWorld(serializeWorld(w));
  expect(applyCommand(w,{type:'game-ended-wanderers',letterId:choice.id})).toEqual({ok:true});
  expect(w.pawns.length).toBe(before+3);
  const joined=w.pawns.slice(before);
  expect(joined.every(p=>isColonist(p)&&p.state==='idle')).toBe(true);
  for(const p of joined)expect(p.x===0||p.z===0||p.x===w.width-1||p.z===w.height-1).toBe(true);
  expect(new Set(joined.map(p=>`${p.x},${p.z}`)).size).toBe(3);
  for(const p of joined)expect(w.piles.some(i=>i.owner.type==='apparel'&&i.owner.pawnId===p.id)).toBe(true);
  const state=w.gameEnder627!;
  expect(state).toEqual({revision:1,created:1,newWanderersTick:w.tick});
  expect(campaignLetters352(w)!.stack).not.toContain(choice.id);
  expect(letters(w).length).toBe(2);
  const joinLetter=campaignLetters352(w)!.archive.at(-1) as Letter352;expect(joinLetter).toMatchObject({title:'Nouveaux vagabonds',cls:'positive'});
  expect(threatsBlocked627(w,true)).toBe(true);expect(threatsBlocked627(w,false)).toBe(false);
  expect(validateWorld(w)).toEqual([]);
  // Replayed on the saved copy: the same people, the same cells, the same bytes.
  expect(applyCommand(copy,{type:'game-ended-wanderers',letterId:choice.id})).toEqual({ok:true});
  expect(serializeWorld(copy)).toBe(serializeWorld(w));
  // Save and reload, then the respite ends exactly five days later.
  const text=serializeWorld(w),reloaded=deserializeWorld(text);expect(serializeWorld(reloaded)).toBe(text);
  const at=state.newWanderersTick!;
  expect(threatsBlocked627({tick:at+NEW_WANDERERS_RESPITE_TICKS-1,gameEnder627:state},true)).toBe(true);
  expect(threatsBlocked627({tick:at+NEW_WANDERERS_RESPITE_TICKS,gameEnder627:state},true)).toBe(false);
  // Nothing more to answer: the choice is gone.
  expect(applyCommand(w,{type:'game-ended-wanderers',letterId:choice.id})).toMatchObject({ok:false});
  // The new colony does not end again while its people stand.
  stepWorld(w,200);expect(w.gameEnder627!.endingSince).toBeUndefined();
});

it('validates the state strictly and refuses it before schema 627',()=>{
  const w=camp();fall(w);toTen(w);
  const raw={gameEnder627:w.gameEnder627};
  expect(validGameEnder627(raw,w.schemaVersion,w)).toBe(true);
  expect(validGameEnder627(raw,GAME_ENDER_SCHEMA_627-1,w)).toBe(false);
  const state=w.gameEnder627 as unknown as Record<string,unknown>;
  state.extra=1;expect(validGameEnder627(raw,w.schemaVersion,w)).toBe(false);delete state.extra;
  state.endingSince=w.tick+1;expect(validGameEnder627(raw,w.schemaVersion,w)).toBe(false);state.endingSince=w.tick;
  state.letterId=0;expect(validGameEnder627(raw,w.schemaVersion,w)).toBe(false);delete state.letterId;
  state.choice=true;expect(validGameEnder627(raw,w.schemaVersion,w)).toBe(false);delete state.choice;
  state.newWanderersTick=w.tick+1;expect(validGameEnder627(raw,w.schemaVersion,w)).toBe(false);delete state.newWanderersTick;
  expect(validGameEnder627({},w.schemaVersion,w)).toBe(true);
  const text=serializeWorld(w);
  expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(text),GAME_ENDER_SCHEMA_627-1))).toThrow();
  expect(applyGameEnderWanderers627(w,{type:'game-ended-wanderers',letterId:1,extra:true})).toMatchObject({ok:false});
});
