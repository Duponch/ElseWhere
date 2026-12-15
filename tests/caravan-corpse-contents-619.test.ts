import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {afterEach,expect,test,vi} from 'vitest';
import {peaceTalksCamp473} from './scenarios/peace-talks-v473.ts';
import * as capture from '../src/sim/caravan-demand-capture-261.ts';
import * as chance from '../src/sim/caravan-incident-calculation-261.ts';
import {admitBornCaravan261,advanceCaravanIncidents261,caravanMapAllowed261} from '../src/sim/caravan-incidents-261.ts';
import {prepareDemandPayment261} from '../src/sim/caravan-demand-payment-261.ts';
import {validatePendingEncounterRecords261} from '../src/sim/caravan-pending-save-261.ts';
import {pileMarketValue} from '../src/sim/trade-prices.ts';
import {deserializeCampaign,serializeCampaign} from '../src/sim/serialization.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import type {EncounterGroup261} from '../src/sim/caravan-encounter-state-261.ts';
import type {AwayGroup} from '../src/sim/group-capture.ts';
import type {MaterialPile,Pawn,World} from '../src/sim/types.ts';

afterEach(()=>vi.restoreAllMocks());

/** Declared preparation (as the corpse value test): the peace-talks caravan, its clock moved to the
 * next incident frontier, carrying a human corpse whose dead person wears a mantle and holds meals. */
function carrying(){
 // The peace-talks preparation takes minutes: its serialised result is cached once in tmp/host-cache.
 const CACHE='tmp/host-cache/peace-talks-473-schema619.json';
 let raw:string,groupId:number;
 if(existsSync(CACHE)){const cached=JSON.parse(readFileSync(CACHE,'utf8')) as {raw:string;groupId:number};raw=cached.raw;groupId=cached.groupId;}
 else{const prepared=peaceTalksCamp473(false);raw=serializeCampaign(prepared.w);groupId=prepared.groupId;writeFileSync(CACHE,JSON.stringify({raw,groupId}));}
 const w=deserializeCampaign(raw) as World;
 const record=w.worldGroups!.groups.find(r=>r.state.id===groupId)! as EncounterGroup261,g=record.state as AwayGroup;
 let tile=g.tile;while(!caravanMapAllowed261(w,tile))tile++;g.tile=tile;
 admitBornCaravan261(w,record);w.tick=Math.ceil((w.tick+1)/100)*100;g.lastPersonalTick=w.tick;
 // The world persons share the moved clock, so that the payment's foreign recipients exist.
 w.worldPawns!.atCore=w.tick*10;
 const carrier=g.members.find(m=>!m.prisoner)!,template=g.members.find(m=>m!==carrier&&!m.prisoner)??carrier;
 const dead=structuredClone(template) as Pawn;dead.id=w.nextId++;dead.name='Défunt';dead.state='dead';
 dead.health={...(dead.health??createMedicalRecord(w.tick)),death:{tick:w.tick-10,cause:'blood-loss'}};
 const corpse:MaterialPile={id:w.nextId++,kind:'corpse',item:'human-corpse',quantity:1,owner:{type:'inventory',pawnId:carrier.id},humanCorpse:{pawnId:dead.id,carried595:{pawn:dead,items:[]}},rot:{progress:0,atTick:w.tick}} as MaterialPile;
 dead.body={observedAt:w.tick-10,pileId:corpse.id};
 const meals:MaterialPile={id:w.nextId++,kind:'food',item:'survival-meal',quantity:12,owner:{type:'inventory',pawnId:dead.id}} as MaterialPile;
 const jewel:MaterialPile={id:w.nextId++,kind:'silver',item:'silver',quantity:400,owner:{type:'inventory',pawnId:dead.id}} as MaterialPile;
 corpse.humanCorpse!.carried595!.items.push(meals,jewel);
 (g.items as MaterialPile[]).push(corpse);
 return {w,record,g,carrier,corpse,dead,meals,jewel};
}

test('what a carried human corpse holds is a candidate of the demand, at its own market value and mass',()=>{
 const f=carrying(),{w,g}=f;
 const captured=capture.captureCurrentDemand261(g,w.worldFactions!.playerFactionId,w.schemaVersion,w.tick);
 expect(captured.ok,captured.ok?'':captured.reason).toBe(true);
 if(!captured.ok)return;
 const ids=captured.capture.objects.map(o=>o.id);
 expect(ids).toContain(f.corpse.id);expect(ids).toContain(f.meals.id);expect(ids).toContain(f.jewel.id);
 expect(ids.indexOf(f.meals.id)).toBe(ids.indexOf(f.corpse.id)+1);
 const jewel=captured.capture.objects.find(o=>o.id===f.jewel.id)!;
 expect(jewel).toMatchObject({kind:'pile',quantity:400,apparel:false,equipmentDestroyedOnDrop:false});
 expect(jewel.unitMarketValue).toBe(pileMarketValue(f.jewel,w.schemaVersion));
 // The dead person's own possessions are never listed twice.
 expect(new Set(ids).size).toBe(ids.length);
 // The same capture of a caravan without a carried corpse has none of them.
 f.corpse.humanCorpse!.carried595!.items.length=0;
 const bare=capture.captureCurrentDemand261(g,w.worldFactions!.playerFactionId,w.schemaVersion,w.tick);
 expect(bare.ok&&bare.capture.objects.some(o=>o.id===f.jewel.id)).toBe(false);
},600_000);

test('a demand for what a corpse holds takes it from the dead person, and the corpse stays',()=>{
 const f=carrying(),{w,record,g}=f;
 vi.spyOn(chance,'caravanIncidentOccurs261').mockImplementation((_biome,incident)=>incident==='demand');
 vi.spyOn(capture,'selectCurrentDemand261').mockImplementation(()=>({kind:'selected',lines:[{kind:'pile',id:f.jewel.id,quantity:400},{kind:'pile',id:f.meals.id,quantity:5}],drawsUsed:0}));
 expect(advanceCaravanIncidents261(w)).toBe(true);
 const pending=record.pending261;expect(pending?.kind).toBe('demand');
 // The saved demand names what the dead person holds; a line whose goods are gone is refused.
 const demandErrors=()=>validatePendingEncounterRecords261(w,record,w,new Set<number>(),new Set<number>()).filter(e=>e.startsWith('Demanded'));
 expect(demandErrors()).toEqual([]);
 const heldBefore=f.corpse.humanCorpse!.carried595!,all=heldBefore.items;heldBefore.items=all.filter(p=>p!==f.jewel);
 expect(demandErrors()).toContain('Demanded goods are no longer held');
 heldBefore.items=all;expect(demandErrors()).toEqual([]);
 const plan=prepareDemandPayment261(w,record);
 expect(plan.ok,plan.ok?'':plan.reason).toBe(true);if(!plan.ok)return;
 const itemsBefore=g.items.map(p=>p.id),corpseId=f.corpse.id;
 expect(plan.current()).toBe(true);plan.commit();
 const after=record.state as AwayGroup;
 // The corpse and the caravan's own possessions are untouched.
 expect(after.items.map(p=>p.id)).toEqual(itemsBefore);
 const held=after.items.find(p=>p.id===corpseId)!.humanCorpse!.carried595!;
 expect(held.pawn.id).toBe(f.dead.id);
 // Gold gone, meals reduced by what was given.
 expect(held.items.map(p=>p.id)).toEqual([f.meals.id]);expect(held.items[0]!.quantity).toBe(7);
 expect(record.pending261).toBeUndefined();
},600_000);
