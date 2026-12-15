import {beforeAll,expect,test} from 'vitest';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createStartingCandidateRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {deserializeCampaign,serializeCampaign,validateWorld} from '../src/sim/serialization.ts';
import {prepareRescueSite447} from '../src/sim/rescue-site-447.ts';
import {validateRescueSite447} from '../src/sim/rescue-site-save-447.ts';
import {prepareItemStashTransfer263} from '../src/sim/world-site-holder-263.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {applyOfferHelp447,processOfferHelp447} from '../src/sim/offer-help-447.ts';
import {releaseWork} from '../src/sim/work-release.ts';
import {registeredMap} from '../src/sim/world-map-context.ts';
import {combatApparelEnvironment490} from '../src/sim/combat-gear-570.ts';
import {equipCivilian575} from '../src/sim/civilian-gear-575.ts';
import {drawSlaveApparel580,type VillagerApparelEnvironment53} from '../src/sim/assist-villager-apparel-53.ts';
import {slaveApparelEnvironment580} from '../src/sim/prisoner-joiner-gear-580.ts';
import {apparelMaximum525} from '../src/sim/apparel-durability-525.ts';
import {ticksUntilRot,rotRateAtTemperature} from '../src/sim/food-preservation.ts';
import {groupAmbientTemperature256} from '../src/sim/group-provision-age.ts';
import {newWeaponState} from '../src/sim/equipment-rules.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {medicalCamp} from './scenarios/health.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {asOldSchema,withHistoricalTamenessDeadlines593,withoutAncientDecor628} from './scenarios/old-schema.ts';
import {VerseRand} from '../src/sim/verse-rand.ts';
import {SCHEMA_VERSION,TICKS_PER_DAY,type MaterialPile,type World} from '../src/sim/types.ts';
import type {GearKind575} from '../src/sim/trader-kinds-575.ts';
import type {WorldFactionDef256} from '../src/sim/world-faction-catalog.ts';

/** Same declared geographic campaign as the rescue Site tests (447). */
function drain<T>(it:Generator<unknown,T,void>):T {for(;;){const next=it.next();if(next.done)return next.value;}}
let raw:string;
beforeAll(()=>{
 const settings={...defaultWorldGenerationSettings(),rainfall:4 as const,temperature:2 as const};
 const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Secours déclaré447'}));
 const geography=captureGeneratedGeography256(draft),startingParty=startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017),'crashlanded');
 const root=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario:'crashlanded',startingParty},{shrines750:ACTUAL_SHRINES_750_256}));
 for(let elapsed=0;elapsed<500&&root.startingArrival?.phase!=='opened';elapsed++)stepWorld(root);
 expect(root.startingArrival?.phase).toBe('opened');
 root.worldSites263??={revision:1,nextId:1,entries:[]};raw=serializeCampaign(root);
},180000);

const setVersion=(w:World,v:number)=>{(w as {schemaVersion:number}).schemaVersion=v;};
const xorshift=(seed:number)=>{let x=seed>>>0||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296;};};
/** The native apparel random of equipCombatPawn490 over one stream. */
const apparelRandom=(seed:number)=>{const draw=xorshift(seed),value=()=>Math.fround(draw());
 return {value,float:(a:number,b:number)=>a===b?a:Math.fround(Math.fround(value()*Math.fround(b-a))+a),integerValue:()=>Math.trunc(draw()*0x100000000)|0};};
/** Core IndustrialBasic of Elsewhere's catalogue (no headgear: apparelAllowHeadgearChance 0). */
const INDUSTRIAL_BASIC=/-(parka|pants|tshirt|shirt)$/;
const COAT=/-(parka|duster|jacket|tribalwear)$/;
const held=(site:{rescue447?:{held?:{items:MaterialPile[]}}})=>site.rescue447!.held!.items;

function birth(version?:number){
 const root=deserializeCampaign(raw) as World;if(version!==undefined)setVersion(root,version);
 const nextId=root.nextId,random=new VerseRand(318777),offer=prepareRescueSite447(root,'prisoner-joiner',500,random);
 if(!offer.ok)throw Error(offer.reason);
 offer.commit();
 const origin=root.worldMaps!.sites.find(site=>site.kind==='settlement')!,home=registeredMap(root,origin.id)!;
 const captor=root.worldFactions!.factions.find(f=>f.id===offer.site.factionId)!.def as WorldFactionDef256;
 return {root,site:offer.site,random,nextId,home,captor};
}

test('the captive who wants to join is born a Core Slave: IndustrialBasic Poor clothes, 20 pemmicans and no weapon (schema 580)',()=>{
 expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(580);
 const {root,site,nextId,home,captor}=birth(),items=held(site),pawn=site.rescue447!.held!.pawn;
 expect(pawn.prisoner).toBeDefined();
 expect(items.every(i=>'pawnId' in i.owner&&i.owner.pawnId===pawn.id)).toBe(true);
 expect(new Set(items.map(i=>i.id)).size).toBe(items.length);
 expect(items.every(i=>i.id>nextId&&i.id<root.nextId)).toBe(true);
 // No weaponTags: GenerateGearFor leaves the hands empty.
 expect(items.some(i=>i.owner.type==='equipment')).toBe(false);
 // ApparelWarmthNeededNow at the Site tile: only Warm survives apparelIgnoreSeasons.
 const environment=slaveApparelEnvironment580(root,home,site.tile,captor),[now,next]=environment.twelfthTemperatures!;
 const seasonal=[now,next].map(t=>t<12?'warm':t>20?'cool':'any').find(t=>t!=='any');
 const apparel=items.filter(i=>i.owner.type==='apparel');
 expect(apparel.length).toBeGreaterThan(0);
 for(const i of apparel){
  if(seasonal!=='warm')expect(i.item).toMatch(INDUSTRIAL_BASIC);
  // itemQuality Poor, one step either way on its two Values.
  expect(['awful','poor','normal']).toContain(i.apparel!.quality);
  const maximum=apparelMaximum525(i.item as never,i.apparel);
  expect(i.apparel!.hitPoints).toBeGreaterThanOrEqual(1);
  expect(i.apparel!.hitPoints).toBeLessThanOrEqual(Math.round(.8*maximum)+1);
 }
 // invFoodDef Pemmican, invNutrition 1: exactly 20 (RoundRandom of 20.0).
 const inventory=items.filter(i=>i.owner.type==='inventory');
 expect(inventory).toHaveLength(1);
 expect(inventory[0]).toMatchObject({kind:'food',item:'pemmican',quantity:20});
 // The Site holds the person unspawned: its food age is suspended there.
 expect(inventory[0]!.rot).toEqual({progress:0,atTick:site.heldAtCore/10,rate:0});
});

test('a warm layer is added on a cold Site tile, among the captor tech level\'s clothes, and not on a temperate one',()=>{
 const count=(environment:VillagerApparelEnvironment53)=>{
  const families=new Map<string,number>();
  for(let seed=1;seed<=200;seed++)for(const a of drawSlaveApparel580({appearance:{sex:'male'},traits:[]} as never,environment,apparelRandom(seed*7919),SCHEMA_VERSION)){
   const family=a.item.replace(/^.*-(?=[a-z]+$)/,'');families.set(family,(families.get(family)??0)+1);
  }
  return families;
 };
 const temperate=count({twelfthTemperatures:[15,15]}),hot=count({twelfthTemperatures:[30,30]}),cold=count({twelfthTemperatures:[-20,-20]}),tribal=count({twelfthTemperatures:[-20,-20],neolithicHome580:true});
 // No warmth needed: IndustrialBasic only, no headgear; Cool is discarded by apparelIgnoreSeasons.
 for(const family of temperate.keys())expect(['parka','pants','tshirt','shirt']).toContain(family);
 expect(hot).toEqual(temperate);
 // Cold: AddFreeWarmthAsNeeded over every apparel the HomeFaction may wear.
 const coats=(m:Map<string,number>)=>(m.get('parka')??0)+(m.get('duster')??0)+(m.get('jacket')??0)+(m.get('tribalwear')??0);
 expect(coats(cold)).toBeGreaterThan(coats(temperate)*5);
 expect(cold.get('tuque')).toBeGreaterThan(0);
 expect(cold.has('tribalwear')).toBe(false);
 // A Neolithic captor's free warm layer admits tribalwear (CorrectFactionForApparel).
 expect(tribal.get('tribalwear')).toBeGreaterThan(0);
});

test('the Site tile environment reads the tile\'s own local twelfths and the captor\'s tech level',()=>{
 const {root,home,site}=birth();
 // At the home tile itself the local date and climate are the map's own.
 const climate=home.climate;if(climate?.revision!==4)throw Error('Geographic home climate required');
 const own=slaveApparelEnvironment580(root,home,climate.tileId,'Pirate');
 expect(own.twelfthTemperatures).toEqual(combatApparelEnvironment490(home).twelfthTemperatures);
 expect(own.neolithicHome580).toBeUndefined();
 expect(slaveApparelEnvironment580(root,home,site.tile,'TribeRough').neolithicHome580).toBe(true);
 expect(slaveApparelEnvironment580(root,home,site.tile,'OutlanderRough').neolithicHome580).toBeUndefined();
 // Without a geographic planet, the player's map climate (declared adaptation).
 expect(slaveApparelEnvironment580({planet:undefined},home,site.tile,'Pirate').twelfthTemperatures).toEqual(combatApparelEnvironment490(home).twelfthTemperatures);
});

test('the gear is deterministic and drawn on a private stream: the quest draws are those of 579, which keeps its shirt',()=>{
 const a=birth(),b=birth(),old=birth(579);
 expect(JSON.stringify(a.site.rescue447!.held)).toBe(JSON.stringify(b.site.rescue447!.held));
 // The quest's Verse stream and every Site promise are unchanged by the gear.
 expect(a.random.state).toEqual(old.random.state);
 for(const key of ['tile','factionId','expiresAtCore','threat'] as const)expect(a.site[key]).toEqual(old.site[key]);
 expect(a.site.rescue447!.name).toBe(old.site.rescue447!.name);
 const pawn=a.site.rescue447!.held!.pawn,oldPawn=old.site.rescue447!.held!.pawn;
 for(const key of ['id','name','appearance','background','traits','skills'] as const)expect(pawn[key]).toEqual(oldPawn[key]);
 // Schema 579: the historical shirt alone.
 expect(held(old.site).map(i=>[i.item,i.owner.type])).toEqual([['cloth-shirt','apparel']]);
 expect(old.root.nextId).toBe(old.nextId+2);
});

test('the held Slave and its suspended food survive saving; 580 validation refuses a weapon and a running food age, 579 did not',()=>{
 const {root,site}=birth();
 expect(validateWorld(root)).toEqual([]);
 const saved=serializeCampaign(root);expect(serializeCampaign(deserializeCampaign(saved))).toBe(saved);
 expect(validateRescueSite447(site,root,new Set(),root.tick*10)).toEqual([]);
 const pawnId=site.rescue447!.pawnId,context={...root,nextId:root.nextId+1} as World;
 const armed=structuredClone(site);
 held(armed).push({id:root.nextId,kind:'weapon',item:'revolver',quantity:1,owner:{type:'equipment',pawnId},weapon:newWeaponState('revolver')});
 expect(validateRescueSite447(armed,context,new Set(),root.tick*10)).toContain('Rescue prisoner holds a weapon (Core Slave has no weaponTags).');
 const running=structuredClone(site),food=held(running).find(i=>i.item==='pemmican')!;food.rot={progress:0,atTick:food.rot!.atTick};
 expect(validateRescueSite447(running,root,new Set(),root.tick*10)).toContain('Held rescue food age is not suspended at its holder.');
 const shifted=structuredClone(site);held(shifted).find(i=>i.item==='pemmican')!.rot!.atTick-=1;
 expect(validateRescueSite447(shifted,root,new Set(),root.tick*10)).toContain('Held rescue food age is not suspended at its holder.');
 // Below 580 nothing new is refused.
 for(const [label,changed,ctx] of [['armed',armed,context],['running',running,root]] as const){
  const errors=validateRescueSite447(changed,{...ctx,schemaVersion:579} as unknown as World,new Set(),root.tick*10);
  expect(errors.filter(e=>e.startsWith('Rescue prisoner holds')||e.startsWith('Held rescue food')),label).toEqual([]);
 }
});

/** Declared bounded admission map, as in the 447 transfer test. */
function admissionMap(root:World):World {
 const map=medicalCamp(1,32,root.tick);map.schemaVersion=SCHEMA_VERSION;map.worldFactions=root.worldFactions;map.worldSites263=root.worldSites263;map.nextId=root.nextId;map.structures=[];map.resources=[];map.site={revision:3} as World['site'];map.tiles=map.tiles.map(()=>({terrain:'soil-natural'}));
 return map;
}
test('schema 619: twenty days held at the Site tile age the captive\'s pemmican by the temperature of those days, and he arrives with a 0.8 food need',()=>{
 const {root,site}=birth(),original=site.rescue447!.held!,food=original.items.find(i=>i.item==='pemmican')!,quantity=food.quantity;
 root.tick+=20*TICKS_PER_DAY;
 const transfer=prepareItemStashTransfer263(root,site,admissionMap(root),1,{minX:14,minZ:14,maxX:18,maxZ:18});expect(transfer).not.toBeNull();
 transfer!.commit();
 // The Site's own tile is not frozen all year long: the shelf life shortens, by less than the elapsed days.
 expect(food.rot!.atTick).toBe(root.tick);expect(food.rot!.rate).toBeUndefined();
 expect(food.rot!.progress).toBeGreaterThan(0);expect(food.rot!.progress).toBeLessThanOrEqual(20*TICKS_PER_DAY);
 expect(food.quantity).toBe(quantity);expect(original.pawn.hunger).toBe(80);
});
test('on the real Site map every possession stays the captive\'s and its food age resumes from the transfer; it joins with them',()=>{
 const {root,site}=birth(),original=site.rescue447!.held!,pawn=original.pawn,items=[...original.items];
 // Ten in-game hours elapse while the Site holds the captive.
 root.tick+=TICKS_PER_DAY/2.4;
 const map=admissionMap(root);

 const food=items.find(i=>i.item==='pemmican')!,heldTick=site.heldAtCore/10;
 // Schema 619: Core's Site ticked the captive's inventory, which rotted at the temperature of the Site tile hour by hour.
 let expected=0;for(let from=heldTick;from<root.tick;from+=2500){const to=Math.min(root.tick,from+2500);expected+=(to-from)*rotRateAtTemperature(groupAmbientTemperature256(root,{tile:site.tile} as never,Math.floor((from+to)/2)*10));}
 expect(expected).toBeGreaterThanOrEqual(0);expect(expected).toBeLessThanOrEqual(root.tick-heldTick);
 const transfer=prepareItemStashTransfer263(root,site,map,1,{minX:14,minZ:14,maxX:18,maxZ:18});expect(transfer).not.toBeNull();
 transfer!.commit();
 expect(map.pawns.find(p=>p.id===pawn.id)).toBe(pawn);
 for(const item of items)expect(map.piles.find(p=>p.id===item.id)).toBe(item);
 expect(food.rot).toEqual({progress:expected,atTick:root.tick});
 expect(ticksUntilRot(food,root.tick)).toBe(70*TICKS_PER_DAY-expected);
 expect(ticksUntilRot(food,root.tick+100)).toBe(70*TICKS_PER_DAY-expected-100);
 expect(pawn.hunger).toBe(80);
 // Offer help: one contact, one join, every belonging kept.
 const actor=map.pawns[0]!;actor.x=pawn.x-1;actor.z=pawn.z;
 expect(applyOfferHelp447(map,{pawnId:actor.id,patientId:pawn.id}).ok).toBe(true);
 const context={search:()=>null,move:()=>{throw Error('Adjacent contact moved');},release:()=>releaseWork(map,actor),event:()=>{}};
 processOfferHelp447(map,actor,context);
 expect(pawn.faction).toBe('colony');expect(pawn.prisoner).toBeUndefined();
 for(const item of items){expect(map.piles.find(p=>p.id===item.id)).toBe(item);expect('pawnId' in item.owner&&item.owner.pawnId).toBe(pawn.id);}
 expect(food.quantity).toBe(20);expect(food.owner.type).toBe('inventory');
});

test('a 579 save migrates to 580 by its number only: the held captive keeps its shirt',()=>{
 const {root,site}=birth(579);setVersion(root,SCHEMA_VERSION);
 expect(validateWorld(root)).toEqual([]);
 const current=serializeCampaign(root),migrated=deserializeCampaign(asOldSchema(current,579));
 // Below 593 the starting pet's first Tameness deadline is the historical 7.5 days (legacy-pets-593.ts).
 // The ship chunk drop (597) and man in black (598) states are adopted on the
 // first played step, never on load: the migrated save has neither yet.
 const lazy=JSON.parse(withoutAncientDecor628(withHistoricalTamenessDeadlines593(current))) as Record<string,unknown>;
 const strip=(o:unknown):void=>{if(!o||typeof o!=='object')return;if(Array.isArray(o)){o.forEach(strip);return;}
  const r=o as Record<string,unknown>;delete r.shipChunkDrop;delete r.strangerInBlack;
  // The named regions of the planet (607) are absent below their schema.
  if(r.revision===3&&r.geography&&typeof r.geography==='object')delete (r.geography as Record<string,unknown>).features;
  Object.values(r).forEach(strip);};
 strip(lazy);
 expect(serializeCampaign(migrated)).toBe(JSON.stringify(lazy));
 const entry=(migrated as World).worldSites263!.entries.find(s=>s.id===site.id)!;
 expect(held(entry as typeof site).map(i=>i.item)).toEqual(['cloth-shirt']);
},120_000);

test('every existing gear kind draws byte-identical gear at 579 and 580 (the Slave adds no draw to them)',()=>{
 const kinds:GearKind575[]=['villager','town-guard','town-councilman','mercenary-gunner','space-refugee','town-trader','tribal-trader','tribal-warrior','tribal-penitent','pirate','mercenary-elite','grenadier-destructive','thrasher'];
 const gear=(version:number,kind:GearKind575,seed:number,environment:VillagerApparelEnvironment53)=>{
  const w=deconstructionCamp(2,32);setVersion(w,version);
  const p=startingPawn(w.nextId,'Témoin',1,1,0,55,w.seed+seed,w.tick,w.schemaVersion);p.faction='outlanders';
  const made=equipCivilian575(w,p,kind,w.nextId+1,xorshift(seed*7919),environment);
  return JSON.stringify({made,health:p.health});
 };
 for(const environment of [{twelfthTemperatures:[15,16]},{twelfthTemperatures:[-15,-10]}] as VillagerApparelEnvironment53[])
  for(const kind of kinds)for(const seed of [1,2,3,57])expect(gear(580,kind,seed,environment),`${kind} ${seed}`).toBe(gear(579,kind,seed,environment));
});
