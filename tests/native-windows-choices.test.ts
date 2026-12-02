import {describe,expect,it,vi} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld} from '../src/sim/index';
import {SCHEMA_VERSION} from '../src/sim/types';
import {crashlandedProfile} from '../src/sim/game-profile';
import {enableCassandraRaids} from '../src/sim/cassandra-raids';
import {adoptFluIncidents} from '../src/sim/flu-incidents';
import {deconstructionCamp} from './scenarios/deconstruction';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema';
import {advanceQuests,enableQuests} from '../src/sim/quests';
import {isLetter352,retireMapDecisionLetters352,stackLetters352,validLetters352} from '../src/sim/letters-352';
import {buildNativeLetterDialog,decisionLetterCommand} from '../src/ui3d/native-letter-dialog';
import {NativeWindowStack} from '../src/ui3d/native-window-stack';
import type {NativePage} from '../src/ui3d/native-contract';

function asylum(){
 const world=deconstructionCamp(3);
 world.scenario={id:'crashlanded',revision:1,landing:{x:16,z:16}};
 world.gameProfile=crashlandedProfile();enableCassandraRaids(world);adoptFluIncidents(world);
 enableQuests(world);world.quests!.nextCheck=world.tick;advanceQuests(world);
 const quest=world.quests!.entries.at(-1)!,letter=stackLetters352(world.letters352).at(-1)!;
 expect(letter.offer).toEqual({kind:'asylum',id:quest.id,expiresAt:quest.expiresAt});
 return {world,quest,letter};
}
const page=(id:string,flags:Partial<NativePage>={}):NativePage=>({id,title:id,rows:[],...flags});

describe('retained native windows',()=>{
 it('retains layer order while raising an exposed peer and replacing a singleton type',()=>{
  const stack=new NativeWindowStack();
  const inspector=page('info-a',{layout:'info'}),files=page('files'),tab=page('tab',{windowLayer:'main'}),alert=page('alert',{windowLayer:'super'});
  stack.show(inspector);stack.show(files);stack.show(alert);stack.show(tab);
  expect(stack.pages).toEqual([tab,inspector,files,alert]);
  stack.focus(inspector);expect(stack.pages).toEqual([tab,files,inspector,alert]);
  const replacement=page('info-b',{layout:'info'});stack.show(replacement);
  stack.remove('alert');expect(stack.pages).toEqual([tab,files,replacement]);
  stack.refresh(item=>item.id==='files'?null:item);expect(stack.pages).toEqual([tab,replacement]);
 });
});

it('validates schema 386 before the number-only migration and grants no letter choices retroactively',()=>{
 const {world,letter}=asylum();
 const future=JSON.parse(asOldSchema(serializeWorld(world),386));
 expect(()=>deserializeWorld(JSON.stringify(future))).toThrow(/Invalid version386 save:.*letters/);

 const oldLetter=future.letters352.archive[future.letters352.archive.findIndex((entry:{id:number})=>entry.id===letter.id)];
 delete oldLetter.offer;
 delete oldLetter.mapId;
 const migrated=deserializeWorld(JSON.stringify(future));
 expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
 expect(serializeWorld(migrated)).toEqual(serializeWorld(numberOnlyWorld(future)));
 expect(migrated.letters352!.archive.find(entry=>entry.id===letter.id)).toEqual(oldLetter);
});

describe('letters with an actual decision',()=>{
 for(const accept of [true,false])it(accept?'accepts asylum once and archives the decision':'rejects asylum once and archives the decision',()=>{
  const {world,quest,letter}=asylum();
  expect(applyCommand(world,{type:'letter-dismiss',id:letter.id}).ok).toBe(false);
  const command=decisionLetterCommand(letter,world,accept)!;
  expect(applyCommand(world,command).ok).toBe(true);
  expect(quest.status).toBe(accept?'accepted':'refused');
  expect(letter.offer).toMatchObject({outcome:accept?'accepted':'rejected'});
  expect(stackLetters352(world.letters352)).not.toContain(letter);
  expect(applyCommand(world,command).ok).toBe(false);
  expect(deserializeWorld(serializeWorld(world)).letters352!.archive.find(entry=>entry.id===letter.id)).toEqual(letter);
  expect(validLetters352({tick:world.tick,letters352:world.letters352},386)).toBe(false);
 });

 it('archives only decisions on the retired map',()=>{
  const {world,letter}=asylum();letter.mapId=3;
  retireMapDecisionLetters352(world,4);expect(world.letters352!.stack).toContain(letter.id);
  retireMapDecisionLetters352(world,3);
  expect(letter.offer).toMatchObject({outcome:'unavailable'});
  expect(world.letters352!.stack).not.toContain(letter.id);
  expect(validLetters352({tick:world.tick,letters352:world.letters352},world.schemaVersion)).toBe(true);
 });

 it('expires in the offer scheduler, and disables decisions in the archive',async()=>{
  const {world,quest,letter}=asylum();
  const actions={answer:vi.fn(async()=>{}),dismiss:vi.fn(async()=>{}),close:vi.fn()};
  const dialog=buildNativeLetterDialog(letter,world.tick,true,false,actions);
  expect(dialog.forcePause).toBe(true);expect(dialog.closeOnCancel).toBe(false);
  await dialog.actions!.find(control=>control.id==='letter-postpone')!.onActivate();
  expect(actions.close).toHaveBeenCalledOnce();expect(actions.dismiss).not.toHaveBeenCalled();
  world.tick=quest.expiresAt-1;
  const final=buildNativeLetterDialog(letter,world.tick,true,false,actions,9);
  expect(final.actions!.find(action=>action.id==='letter-postpone')?.disabled).toBe(true);
  expect(decisionLetterCommand(letter,world,true)).not.toBeNull();
  world.tick=quest.expiresAt;advanceQuests(world);
  expect(quest.status).toBe('expired');expect(letter.offer).toMatchObject({outcome:'expired'});
  expect(world.letters352!.stack).not.toContain(letter.id);
  expect(decisionLetterCommand(letter,world,true)).toBeNull();
  expect(buildNativeLetterDialog(letter,world.tick,false,false,actions).actions!.map(action=>action.id)).toEqual(['letter-close']);
  expect(world.letters352!.archive.some(entry=>isLetter352(entry)&&entry.id===letter.id)).toBe(true);
 });
});
