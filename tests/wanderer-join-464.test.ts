import {expect,test} from 'vitest';
import {malariaGeographicCamp454} from './scenarios/malaria-geography-v454.ts';
import {VerseRand} from '../src/sim/verse-rand.ts';
import {offerWandererJoin464,answerWandererJoin464,advanceWandererJoin464,WANDERER_JOIN_TIMEOUT_464,type WandererWorld464,type WandererOwner464} from '../src/sim/wanderer-join-464.ts';
import {validateWandererJoins464,validWandererQuestBirth464} from '../src/sim/wanderer-join-save-464.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {setDeclaredSubsystemTick297} from './scenarios/initial-core-clock-v492.ts';
import {withHistoricalVersion} from './scenarios/old-schema.ts';
import {readFileSync} from 'node:fs';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {importWandererJoin464} from '../src/import/rimworld/import-wanderer-join-464.ts';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {decisionLetterCommand} from '../src/ui3d/native-letter-dialog.ts';
import {isLetter352} from '../src/sim/letters-352.ts';

/** Uses the existing openly declared, validated geographic preparation. No
 * forced incident outcome or historical off-map person is manufactured. */
function offer(){
 const w=malariaGeographicCamp454('temperate-forest',1).w as WandererWorld464;
 // The disease preparation deliberately has no WorldPawn subsystem. Declare
 // an empty owner at this isolated frontier, without native slot/birth history
 // or pretending that its preceding nine days were simulated.
 w.worldPawns={revision:1,atCore:w.tick*10,lastSuccessfulCore:0,currentRate:1,owners:[]};
 expect(offerWandererJoin464(w,new VerseRand(464))).toBe(true);
 const pending=w.wandererJoins464!.pending!,row=w.worldPawns!.owners.find(r=>r.actor.id===pending.pawnId) as WandererOwner464;
 return {w,pending,row};
}
test('the actual offered person and possessions precede the choice and reload exactly',()=>{
 const {w,pending,row}=offer();
 expect(pending.expiresAt-pending.openedAt).toBe(WANDERER_JOIN_TIMEOUT_464);
 expect(row.questBirth464).toEqual({kind:'wanderer-join',atCore:w.tick*10,mapId:0});
 expect(row.originMapId).toBeNull();expect(row.actor.background).toBeDefined();expect(row.items.some(i=>i.kind==='apparel')).toBe(true);
 expect(w.pawns.some(p=>p.id===pending.pawnId)).toBe(false);expect(validateWandererJoins464(w,w.schemaVersion)).toEqual([]);
 expect(validateWorld(w)).toEqual([]);const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);
 expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(text),463))).toThrow();
 const snapshot=new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,1,true)));
 expect(snapshot.status,snapshot.status==='applied'?undefined:JSON.stringify(snapshot)).toBe('applied');
 if(snapshot.status!=='applied')throw Error('Missing adopted wanderer offer');
 const letter=snapshot.world.letters352!.archive.filter(isLetter352).find(e=>e.offer?.kind==='arrival'&&e.offer.id===pending.id)!;
 expect(decisionLetterCommand(letter,snapshot.world,true)).toEqual({type:'answer-arrival',offerId:pending.id,accept:true});
 const before=JSON.stringify(row);advanceWandererJoin464(w);expect(JSON.stringify(row)).toBe(before);
});
test('acceptance transfers the same actor and item, consuming no new identity',()=>{
 const {w,pending,row}=offer(),actor=row.actor,item=row.items[0]!,next=w.nextId,background=JSON.stringify(actor.background),skills=JSON.stringify(actor.skills);
 expect(answerWandererJoin464(w,pending.id,true)).toEqual({ok:true});
 expect(w.pawns.find(p=>p.id===actor.id)).toBe(actor);expect(w.piles.find(p=>p.id===item.id)).toBe(item);
 expect(w.worldPawns!.owners.includes(row)).toBe(false);expect(w.nextId).toBe(next);
 expect(JSON.stringify(actor.background)).toBe(background);expect(JSON.stringify(actor.skills)).toBe(skills);
 expect(actor.faction).toBe('colony');expect(actor.worldAffiliation259!.factionId).toBe(w.worldFactions!.playerFactionId);
 expect(validateWorld(w)).toEqual([]);const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);
 expect(answerWandererJoin464(w,pending.id,true).ok).toBe(false);
});
test('refusal preserves the world original and grants DeniedJoining only once',()=>{
 const {w,pending,row}=offer(),actor=row.actor,item=row.items[0]!,next=w.nextId;
 expect(answerWandererJoin464(w,pending.id,false)).toEqual({ok:true});
 expect(w.worldPawns!.owners.find(r=>r.actor.id===actor.id)?.actor).toBe(actor);expect(row.items[0]).toBe(item);expect(row.keepForever).toBeUndefined();
 expect(w.nextId).toBe(next);expect(w.pawns[0]!.deniedJoining).toContain(w.tick+6*6000);
 expect(answerWandererJoin464(w,pending.id,false).ok).toBe(false);expect(validateWorld(w)).toEqual([]);
});
test('timeout releases the quest keep without applying refusal thoughts',()=>{
 const {w,pending,row}=offer(),before=w.pawns.map(p=>p.deniedJoining);
 // Declared deadline check only: no six thousand fake played ticks. The
 // civil WorldPawn lane is deliberately not claimed as exercised here.
 setDeclaredSubsystemTick297(w,pending.expiresAt);advanceWandererJoin464(w);
 expect(w.wandererJoins464!.pending).toBeUndefined();expect(row.keepForever).toBeUndefined();
 expect(w.pawns.map(p=>p.deniedJoining)).toEqual(before);
 expect(w.letters352!.archive.some(e=>'offer'in e&&e.offer?.kind==='arrival'&&e.offer.outcome==='expired')).toBe(true);
});
test('the off-map birth witness rejects future, substituted and extra provenance',()=>{
 const {w,row}=offer();expect(validWandererQuestBirth464(row,463,w.tick*10)).toBe(false);
 for(const patch of [{originMapId:0},{originUnrecorded391:true},{questBirth464:{...row.questBirth464,kind:'not-a-quest'}},{questBirth464:{...row.questBirth464,extra:1}}])expect(validWandererQuestBirth464({...row,...patch} as WandererOwner464,w.schemaVersion,w.tick*10)).toBe(false);
});

/** Declared source graph atop the actual admitted person. This isolates graph
 * continuation; it does not claim that a native save produced this XML. */
function importedOffer(extra=''){
 const {w,row,pending}=offer(),opened=w.tick*10,expires=opened+60000;
 delete row.questBirth464;row.originUnrecorded391=true;delete row.keepForever;delete w.wandererJoins464;
 const letter=w.letters352!.archive.find(e=>'offer'in e&&e.offer?.kind==='arrival')!;
 if(!('cls'in letter))throw Error('Missing declared letter');delete letter.offer;letter.source407={coreTick:opened,sourceId:7,targetRefs:[],quest:'Quest_5'};
 const sourceLetter=`<li Class="ChoiceLetter_AcceptJoiner"><ID>7</ID><quest>Quest_5</quest><def>AcceptJoiner</def><arrivalTick>${opened}</arrivalTick><disappearAtTick>${expires}</disappearAtTick><signalAccept>Quest_5.Accept</signalAccept><signalReject>Quest_5.Reject</signalReject><overrideMap>Map_0</overrideMap></li>`;
 const save={...readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),ticksGame:opened,game:parseXml(`<game><history><archive><archivables>${sourceLetter}</archivables></archive></history></game>`)};
 const map={...save.maps[0]!,parent:'MapParent_0',node:parseXml('<map><uniqueID>0</uniqueID></map>')};
 const ctx=new ImportContext(save,map,w,new ImportNotes(),true);ctx.thingIds.set('Human1',pending.pawnId);
 const end=(signal:string,outcome:string)=>`<li Class="QuestPart_QuestEnd"><inSignal>${signal}</inSignal><outcome>${outcome}</outcome></li>`;
 const q=parseXml(`<li><id>5</id><root>WandererJoins</root><parts>
 <li Class="QuestPart_Pass"><inSignal>Quest_5.Accept</inSignal><outSignal>accept-inner</outSignal></li>
 <li Class="QuestPart_SetFaction"><inSignal>accept-inner</inSignal><faction>${save.playerFaction}</faction><things><li>Thing_Human1</li></things></li>
 <li Class="QuestPart_PawnsArrive"><inSignal>accept-inner</inSignal><mapParent>MapParent_0</mapParent><pawns><li>Thing_Human1</li></pawns></li>${end('accept-inner','Success')}
 <li Class="QuestPart_GiveDiedOrDownedThoughts"><inSignal>Quest_5.Reject</inSignal><aboutPawn>Thing_Human1</aboutPawn><thoughtsKind>DeniedJoining</thoughtsKind></li>${end('Quest_5.Reject','Fail')}
 <li Class="QuestPart_Delay"><state>Enabled</state><enableTick>${opened}</enableTick><delayTicks>60000</delayTicks><outSignalsCompleted><li>timeout</li></outSignalsCompleted></li>${end('timeout','Fail')}${extra}</parts></li>`);
 return {w,row,ctx,q,letter};
}
test('RWS binds its existing ChoiceLetter and retained original without duplicating either',()=>{
 const {w,row,ctx,q,letter}=importedOffer(),actor=row.actor,item=row.items[0]!,next=w.nextId,archive=w.letters352!.archive.length;
 expect(importWandererJoin464(ctx,q)).toBeUndefined();expect(w.nextId).toBe(next);expect(w.letters352!.archive.length).toBe(archive);
 expect(row.questBirth464).toBeUndefined();expect(row.originUnrecorded391).toBe(true);expect(validateWandererJoins464(w,w.schemaVersion)).toEqual([]);
 expect('offer'in letter&&letter.offer?.kind).toBe('arrival');expect(answerWandererJoin464(w,w.wandererJoins464!.pending!.id,true)).toEqual({ok:true});
 expect(w.pawns.find(p=>p.id===actor.id)).toBe(actor);expect(w.piles.find(p=>p.id===item.id)).toBe(item);
});
test('RWS refuses additional choice effects before changing the imported person or archive',()=>{
 const {w,ctx,q}=importedOffer('<li Class="QuestPart_RandomBranch"><inSignal>Quest_5.Accept</inSignal></li>'),before=JSON.stringify(w);
 expect(importWandererJoin464(ctx,q)).toContain('sans équivalent');expect(JSON.stringify(w)).toBe(before);
});
