import {expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {applyCommand} from '../src/sim/engine.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {newApparelState,conflictsWith} from '../src/sim/apparel-rules.ts';
import {drugPolicyFor265} from '../src/sim/alcohol-policy-265.ts';
import {caravanGearPeople658,caravanGearRefusal658} from '../src/sim/caravan-gear-658.ts';
import {caravanVisibility261,CARAVAN_NOT_MOVING_FACTOR_658,groupBodySize658,groupMovingNow658,groupVisibility261} from '../src/sim/caravan-incident-calculation-261.ts';
import {flushRegisteredMap} from '../src/sim/world-map-context.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import {sellable658,settlementSellable658} from '../src/sim/sellable-items-658.ts';
import {serializeCampaign,deserializeCampaign,validateWorld} from '../src/sim/serialization.ts';
import {tradeRefusal} from '../src/sim/trade-prices.ts';
import {caravanDealsIn332} from '../src/sim/trader-caravans-332.ts';
import {WORLD_FACTION_DEFINITIONS_256} from '../src/sim/world-faction-catalog.ts';
import {ITEM_DEFINITIONS,type ItemId} from '../src/sim/items.ts';
import {SCHEMA_VERSION,type MaterialPile,type World} from '../src/sim/types.ts';
import {abandonControls658,gearControls658,restockLines658,sellableRows658,visibilityRow658} from '../src/ui3d/native-caravan-road-658.ts';
import {away,harness,resumed,type Harness} from './helpers/group-admission-v412.ts';

/** Two members leave a prepared registry camp for real; what they carry was
 * put in the first one's pockets before the departure (declared). */
function road(prepare?:(f:Harness)=>void){
 const f=harness(),[a,b]=f.map.pawns.filter(p=>isColonist(p));
 addMaterial(f.map,'silver',7,{type:'inventory',pawnId:a!.id},'silver');const silver=f.map.piles.at(-1)!;
 prepare?.(f);flushRegisteredMap(f.map);
 const id=f.start([a!,b!]);
 expect(applyCommand(f.w,{type:'caravan-abandon658',groupId:id,thingId:silver.id,quantity:1},f.runtime)).toMatchObject({ok:false,reason:'Seule une caravane en route abandonne des biens.'});
 f.until(()=>f.w.worldGroups!.groups.some(r=>r.state.id===id&&'members'in r.state),3000);
 return {f,id,g:away(f,id),a:a!,b:b!,silver};
}
const sound=(w:World)=>{flushRegisteredMap(w);expect(validateWorld(w)).toEqual([]);const raw=serializeCampaign(w);expect(serializeCampaign(deserializeCampaign(raw))).toBe(raw);};
const refusal=(f:Harness,command:object)=>{const before=serializeCampaign(f.w),result=applyCommand(f.w,command as never,f.runtime);expect(result.ok).toBe(false);expect(serializeCampaign(f.w)).toBe(before);return result.reason;};

test('part of a pile, then all of it, is left behind for good; the caravan stays valid, saved and replayed alike',()=>{
 const {f,id,g,silver}=road(),before=g.items.filter(p=>p.item==='silver').reduce((n,p)=>n+p.quantity,0);
 expect(refusal(f,{type:'caravan-abandon658',groupId:id,thingId:silver.id,quantity:8})).toBe('La caravane n’en porte pas autant.');
 expect(refusal(f,{type:'caravan-abandon658',groupId:id,thingId:999_999,quantity:1})).toBe('Ce bien n’est plus dans la caravane.');
 f.command({type:'caravan-abandon658',groupId:id,thingId:silver.id,quantity:3});
 expect(silver.quantity).toBe(4);expect(g.items).toContain(silver);sound(f.w);
 const copy=resumed(f.w);
 for(const x of [f,copy]){x.command({type:'caravan-abandon658',groupId:id,thingId:silver.id,quantity:4});for(let i=0;i<30;i++)x.step();}
 expect(away(f,id).items.filter(p=>p.item==='silver').reduce((n,p)=>n+p.quantity,0)).toBe(before-7);
 expect(serializeCampaign(copy.w)).toBe(serializeCampaign(f.w));sound(f.w);
 // Worn clothes are not in the Items tab.
 const worn=away(f,id).items.find(p=>p.owner.type==='apparel');if(worn)expect(refusal(f,{type:'caravan-abandon658',groupId:id,thingId:worn.id,quantity:1})).toBe('Ce bien n’est plus dans la caravane.');
},120_000);

test('weapons and clothes change hands on the road at once; what does not fit rejoins the bags, what was put on is forced',()=>{
 const made:{revolver?:MaterialPile;spear?:MaterialPile;parka?:MaterialPile;second?:MaterialPile}={};
 const {f,id,g,a,b}=road(f=>{
  const a=f.map.pawns.find(p=>isColonist(p))!,owner=()=>({type:'inventory' as const,pawnId:a.id});
  const weapon=(item:'revolver'|'bolt-action-rifle'):MaterialPile=>{const p:MaterialPile={id:f.map.nextId++,kind:'weapon',item,quantity:1,owner:owner(),weapon:{hitPoints:100,quality:'good'}};f.map.piles.push(p);return p;};
  const coat=():MaterialPile=>{const p:MaterialPile={id:f.map.nextId++,kind:'apparel',item:'cloth-parka' as ItemId,quantity:1,owner:owner(),apparel:newApparelState('cloth-parka' as never)};f.map.piles.push(p);return p;};
  made.revolver=weapon('revolver');made.spear=weapon('bolt-action-rifle');made.parka=coat();made.second=coat();
 });
 const {revolver,spear,parka,second}=made as Required<typeof made>;
 expect(caravanGearPeople658(g)).toEqual([a,b]);
 const armed=g.items.find(p=>p.owner.type==='equipment'&&p.owner.pawnId===b.id);
 f.command({type:'caravan-gear658',groupId:id,pileId:revolver.id,pawnId:b.id});
 expect(revolver.owner).toEqual({type:'equipment',pawnId:b.id});if(armed)expect(armed.owner.type).toBe('inventory');sound(f.w);
 f.command({type:'caravan-gear658',groupId:id,pileId:spear.id,pawnId:b.id});
 expect(spear.owner).toEqual({type:'equipment',pawnId:b.id});expect(revolver.owner.type).toBe('inventory');sound(f.w);
 // From one person to the other without passing through a bag.
 f.command({type:'caravan-gear658',groupId:id,pileId:spear.id,pawnId:a.id});expect(spear.owner).toEqual({type:'equipment',pawnId:a.id});sound(f.w);
 expect(caravanGearRefusal658(g,spear,a)).toBe(`${a.name} s’en sert déjà.`);
 const replaced=g.items.filter(p=>p.owner.type==='apparel'&&p.owner.pawnId===b.id&&conflictsWith(p,parka));
 f.command({type:'caravan-gear658',groupId:id,pileId:parka.id,pawnId:b.id});
 expect(parka.owner).toEqual({type:'apparel',pawnId:b.id});expect(parka.apparel!.forced).toBe(true);for(const p of replaced)expect(p.owner.type).toBe('inventory');sound(f.w);
 f.command({type:'caravan-gear658',groupId:id,pileId:second.id,pawnId:b.id});
 expect(second.owner).toEqual({type:'apparel',pawnId:b.id});expect(parka.owner.type).toBe('inventory');expect(parka.apparel!.forced).toBeUndefined();sound(f.w);
 // Back to a bag, and the same play from the save.
 const copy=resumed(f.w);
 for(const x of [f,copy]){x.command({type:'caravan-gear658',groupId:id,pileId:second.id,pawnId:null});for(let i=0;i<20;i++)x.step();}
 expect(second.owner.type).toBe('inventory');expect(serializeCampaign(copy.w)).toBe(serializeCampaign(f.w));sound(f.w);
 expect(refusal(f,{type:'caravan-gear658',groupId:id,pileId:second.id,pawnId:null})).toBe('Cet objet est déjà dans un inventaire.');
 // EquipmentUtility.CanEquip: a coded weapon obeys one hand only.
 revolver.weapon!.biocode495={pawnId:a.id,name:a.name} as never;expect(caravanGearRefusal658(g,revolver,b)).toBeTruthy();expect(caravanGearRefusal658(g,revolver,a)).toBeUndefined();
},180_000);

test('a member’s drug policy changes on the road; the tab explains the visibility',()=>{
 const {f,id,g,a}=road();
 f.command({type:'drug-policy-create',name:'Route'});const policy=f.w.drugPolicies!.find(p=>p.name==='Route')!;
 f.command({type:'caravan-drug-policy658',groupId:id,pawnId:a.id,policyId:policy.id});
 expect(drugPolicyFor265(f.w,away(f,id).members.find(p=>p.id===a.id)!).name).toBe('Route');sound(f.w);
 expect(refusal(f,{type:'caravan-drug-policy658',groupId:id,pawnId:a.id,policyId:99})).toBe('Politique introuvable.');
 // CaravanVisibilityCalculator: 0→0, 1→0.2, 6→1, 12→1.12, three tenths when halted.
 expect([0,1,6,12,30].map(n=>Math.round(caravanVisibility261(n,true)*100))).toEqual([0,20,100,112,112]);expect(CARAVAN_NOT_MOVING_FACTOR_658).toBe(.3);
 f.command({type:'group-pause',groupId:id,paused:true});expect(groupMovingNow658(g)).toBe(false);expect(groupBodySize658(g)).toBe(2);
 expect(groupVisibility261(g)).toBeCloseTo(.36*.3,6);const row=visibilityRow658(g);expect(row.value).toBe('11 %');expect(row.detail).toBe('Taille totale des corps : 2. La caravane n’avance pas : × 30 %.');
});

test('the page offers the buttons of the Items and Gear tabs, with the reason of each refusal',()=>{
 const {f,id,g,a,b,silver}=road(f=>{const a=f.map.pawns.find(p=>isColonist(p))!;f.map.piles.push({id:f.map.nextId++,kind:'weapon',item:'revolver',quantity:1,owner:{type:'inventory',pawnId:a.id},weapon:{hitPoints:100,quality:'normal',biocode495:{pawnId:a.id,name:a.name} as never}});});
 const sent:object[]=[],asked:string[][]=[],ui={send:async(c:object)=>{sent.push(c);},confirm:(_id:string,_title:string,lines:readonly string[],apply:()=>Promise<unknown>)=>{asked.push([...lines]);void apply();},count:(_id:string,_title:string,_q:string,max:number,apply:(n:number)=>Promise<unknown>)=>{asked.push([String(max)]);void apply(2);}};
 const [all,some]=abandonControls658(id,silver,'argent',ui as never);expect(all!.label).toBe('Tout abandonner');void all!.onActivate();void some!.onActivate();
 expect(asked).toEqual([['Abandonner argent ×7 ?','Ce qui est abandonné est perdu pour de bon.'],['7']]);
 expect(sent).toEqual([{type:'caravan-abandon658',groupId:id,thingId:silver.id,quantity:7},{type:'caravan-abandon658',groupId:id,thingId:silver.id,quantity:2}]);
 const gun=g.items.find(p=>p.weapon?.biocode495)!,options=gearControls658(id,g,gun,ui as never)[0]!.select!.options;
 expect(options.find(o=>o.value===String(a.id))!.disabled).toBeUndefined();expect(options.find(o=>o.value===String(b.id))).toMatchObject({disabled:true});
 expect(gearControls658(id,g,silver,ui as never)).toEqual([]);expect(f.w.worldGroups!.groups).toHaveLength(1);
});

test('what a trader buys is what TraderKindDef.WillTrade accepts, for a post, a visitor, a caravan and a ship',()=>{
 const V=SCHEMA_VERSION,has=(t:Parameters<typeof sellable658>[0],...items:string[])=>items.map(i=>sellable658(t,V).items.includes(i as ItemId));
 expect(has({kind:'post',post:'outlander'},'steel','flak-vest','herbal-medicine','silver','skull')).toEqual([true,true,false,false,false]);
 expect(has({kind:'post',post:'neolithic'},'steel','flak-vest','herbal-medicine','chemfuel')).toEqual([true,false,true,false]);
 const people=(t:Parameters<typeof sellable658>[0])=>sellable658(t,V).people;
 expect([people({kind:'post',post:'neolithic'}),people({kind:'visitor',caravan:'outlander-slaver'}),people({kind:'visitor',caravan:'outlander-bulk'}),people({kind:'ship',ship:'pirate'}),people({kind:'ship',ship:'bulk'})]).toEqual([true,true,false,true,false]);
 expect(sellable658({kind:'ship',ship:'combat'},V).animals).toEqual([]);expect(sellable658({kind:'visitor',caravan:'tribe-war'},V).animals).toContain('grizzly-bear');
 expect(sellable658({kind:'visitor',caravan:'outlander-exotic'},V).buildings).toContain('telescope');expect(sellable658({kind:'visitor',caravan:'outlander-combat'},V).buildings).not.toContain('telescope');
 // The list never disagrees with a real pile in good condition.
 const deals=caravanDealsIn332('outlander-bulk',V),listed=new Set(sellable658({kind:'visitor',caravan:'outlander-bulk'},V).items);let compared=0;
 for(const item of Object.keys(ITEM_DEFINITIONS) as ItemId[]){
  const kind=ITEM_DEFINITIONS[item].kind;if(item==='silver'||kind==='weapon'||kind==='apparel')continue;
  const refused=tradeRefusal({id:1,kind,item,quantity:1,owner:{type:'ground',x:0,z:0}} as MaterialPile,'sell',0,undefined,'visitor',V,deals);
  if(refused===undefined){expect(listed.has(item),item).toBe(true);compared++;}else if(refused.startsWith('Ce visiteur')||refused.startsWith('Cet objet'))expect(listed.has(item),item).toBe(false);
 }
 expect(compared).toBeGreaterThan(20);
 const rows=sellableRows658({kind:'post',post:'outlander'},V);expect(rows.filter(r=>r.emphasis==='heading').at(-1)!.label).toMatch(/^Personnes et animaux · \d+$/);expect(rows.some(r=>r.label===ITEM_DEFINITIONS.steel.label)).toBe(true);expect(new Set(rows.map(r=>r.id)).size).toBe(rows.length);
 expect(restockLines658({nextInTicks:15_000})).toEqual(['Prochain réapprovisionnement dans 2,5 jours.']);
});

test('a foreign settlement shows it unless its faction is a permanent enemy',()=>{
 // The registers of the public colony Les Éclaircies, read as they are saved.
 const w=JSON.parse(readFileSync('public/test-saves/v419/les-eclaircies.json','utf8')) as World,r=w.worldFactions!;let shown=0,hidden=0;
 for(const s of r.settlements){
  const f=r.factions.find(f=>f.id===s.factionId)!,found=settlementSellable658(w,s.id),expected=f.id!==r.playerFactionId&&!f.hidden&&!WORLD_FACTION_DEFINITIONS_256[f.def].permanentEnemy;
  expect(!!found).toBe(expected);if(found){shown++;expect(found.trader).toEqual({kind:'post',post:f.def.startsWith('Tribe')?'neolithic':'outlander'});if(s.postId===null)expect(found.restock).toBe('never-visited');}else hidden++;
 }
 expect(shown).toBeGreaterThan(0);expect(hidden).toBeGreaterThan(0);
});
