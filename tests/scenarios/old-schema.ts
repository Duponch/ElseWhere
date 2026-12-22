import {orbitalMayHold338} from '../../src/sim/orbital-trade-338.ts';
import {isOrbitalMelee631} from '../../src/sim/orbital-melee-631.ts';
import {isPostArm636} from '../../src/sim/commercial-arms-636.ts';
import {isPostGood631} from '../../src/sim/commercial-goods-631.ts';
import {expandedFurnitureMetal474,expandedLeisureFurnitureMetal} from '../../src/sim/furniture-stats.ts';
import {isUtilityApparel416,isPackWorkpiece416,isPackRecipe416} from '../../src/sim/utility-apparel-content-416.ts';
import {EXOTIC_STOCK_CARGO_SCHEMA_450,isPsychicLanceStock450} from '../../src/sim/exotic-stock-cargo-450.ts';
import {isFarmAnimalItem454} from '../../src/sim/farm-animals-454.ts';
import {isNewMetalKnife502,METAL_KNIFE_SCHEMA_502} from '../../src/sim/metal-knife-content-502.ts';
import {isNewMetalFlakHelmet503,METAL_FLAK_HELMET_SCHEMA_503} from '../../src/sim/metal-flak-helmet-503.ts';
import {LEGACY_TRAIT_IDS} from '../../src/sim/traits.ts';
import {readFileSync} from 'node:fs';
import {FIRST_TIME_RECORD_652} from '../../src/sim/pawn-records-652.ts';
import {BASE_TARGET_KINDS_651} from '../../src/sim/world-target-building-263.ts';
import {isAncientDecor628,isAncientActive630} from '../../src/sim/ancient-decor-data-628.ts';
import {gunzipSync} from 'node:zlib';
import {isCoreBackstoryId370} from '../../src/sim/core-backstories-370.ts';
import {isTextileApparelItem308,isTextileMaterial308} from '../../src/sim/textile-apparel-308.ts';
import {isGarmentItem312,isHatItem353,LEGACY_APPAREL_MATERIALS308} from '../../src/sim/apparel-definitions.ts';
import type {OrdinaryApparelItem279} from '../../src/sim/apparel-trade-279.ts';
import {isCookingAnimalProduct353} from '../../src/sim/cooking-ingredients-353.ts';
import {isDevilstrandItem358} from '../../src/sim/devilstrand-358.ts';
import {isHumanLeather422,isSpecialApparel383,isSpecialTextileMaterial383,isFutureSpecialTextileItem383} from '../../src/sim/special-textiles-383.ts';
import {isHumanButcheryItem422,unavailableEcologyItem} from '../../src/sim/cave-products-256.ts';
import {createDefaultApparelPolicyRegistry} from '../../src/sim/apparel-policy.ts';
import {initialFoodPolicies} from '../../src/sim/food-policy.ts';
import {deserializeWorld,serializeWorld} from '../../src/sim/serialization.ts';
import {SCHEMA_TANTRUMS} from '../../src/sim/tantrum-variants.ts';
import {SCHEMA_BINGES_CATATONIA} from '../../src/sim/catatonic-state.ts';
import {SCHEMA_GRUDGES} from '../../src/sim/grudge-rules.ts';
import {SCHEMA_MALICIOUS} from '../../src/sim/malicious-state.ts';
import {SCHEMA_REMAINING_BREAKS} from '../../src/sim/remaining-breaks-state.ts';
import {medicalStatus} from '../../src/sim/injury-state.ts';
import {SCHEMA_VERSION,type World} from '../../src/sim/types.ts';
import {captureHumanOwners} from '../../src/sim/human-owners.ts';
import {isBarrier} from '../../src/sim/barriers.ts';
import {CONCURRENT_PARTNER_VERSION,IMPLIED_FAMILY_THOUGHTS_580,isLivingRelationshipPerson} from '../../src/sim/relationship-state.ts';
import {APPAREL,type ApparelItem} from '../../src/sim/apparel-rules.ts';
import {NATIVE_APPAREL_DURABILITY_SCHEMA_525} from '../../src/sim/apparel-durability-525.ts';
import {NATIVE_STARTING_HUMAN_SCHEMA_496,nativeHumanNameLabel256,type NativeHumanIdentity256} from '../../src/sim/native-human-identity-256.ts';
import {SCHEMA_593} from '../../src/sim/schema-593.ts';
import {isWiderSmelterInput660} from '../../src/sim/smelting-content.ts';
import {tamenessPeriod593} from '../../src/sim/legacy-pets-593.ts';
import type {WildAnimal} from '../../src/sim/wildlife-state.ts';
import {PAWN_WEALTH_SCHEMA} from '../../src/sim/pawn-wealth-schema.ts';
const FIRST_DAYS_KINDS_343=['slept-in-cold','slept-in-heat','slept-outside','slept-on-ground','soaking-wet','darkness'];
const TRAIT_LINK_IDS_362:readonly string[]=['undergrounder','tortured-artist','wimp'];
const MOOD_POOL_KINDS_350=['sleep-disturbed','nuzzled','released-prisoner','bonded-animal-died','bonded-animal-lost'];

/** A current save relabelled as an older schema must first drop the content
 * that the older schema could not hold; strict validation still refuses it.
 * Schema 308: the new leather and wool garments in apparel policies; schema
 * 312: the T-shirts and jackets; schema 332: the trader caravan agenda of a
 * home visitor calendar (an arrived caravan group is kept, and refused);
 * schema 341: the recent-incident records of the Misc and World calendars
 * (a concurrent raid group is kept, and refused); schema 343: the
 * CrashedTogether opinions, the NewColonyOptimism of a new game and the
 * sleep, soaking-wet and darkness memories (an emptied social state that
 * never interacted, and an emptied memory list, are removed); schema 344: the
 * campaign's simple Work tab setting (an older game always has manual
 * priorities); schema 345: the room size need; schema 349: the tutorial
 * lessons' record (a 347/348 tutorial had none); schema 350: the mood pool
 * memories, RescuedMe opinions, the psychic drone/soothe calendar and the
 * animals' nuzzle check (a break of a 350 kind is kept, and refused);
 * schema 352: the campaign's letters, stack, archive and pins; schema 353:
 * the cowboy and bowler hats in apparel policies and bill filters, and the
 * eggs and insect jelly in bill filters; schema 358: the devilstrand garments
 * and material in apparel policies and the devilstrand key of bill filters;
 * schema 359: the outdoors need;
 * schema 361: the trait ids of the Core trait set (a person keeps only the
 * nine older ids, and none at all if it held no older one; faction leaders
 * and departed visitors keep none); schema 362: the Undergrounder, Tortured
 * artist and Wimp degrees, the indoors need, the wimp's record marker and
 * the not-mood marker of a crisis; schema 368: the Pyromaniac degree (a
 * fire-starting spree is kept, and refused). Schema 376: the game's planet
 * geometry (revision 2) is kept, and refused: site climates depend on its
 * tile centres. Schema 480's imported assault Lords keep their original
 * roster and provenance in a rejection fixture. For a neutral older save,
 * take the checkpoint before import, without deleting foreign people.
 * A geographic game meant to be relabelled as an older
 * schema is generated with `terrain: 'historical'`. Schema 377: the timers
 * and the trail of a lead task (the task itself is kept). Schema 481 keeps
 * waiting mechanical originals and their request intact for rejection.
 * Take number-only 480 fixtures before the water raid, without editing it.
 * Schema 482 keeps active allied Lords, the fighters and faction aid times
 * for a future-field rejection. Take neutral 481 fixtures before an arrival
 * or a radio request, with no synthetic removal of allied ownership.
 * Schema 483 keeps new workbench and sarcophagus material pairs for rejection.
 * A neutral 482 checkpoint retains its original ordinary materials and bills.
 * Schema 484 keeps unplaced water recovery and vanished identities for
 * rejection; a neutral 483 checkpoint is taken before the blocked emergence.
 * Schema 485 keeps deposited single human doses and Core claims on merged
 * deposits for rejection. Take neutral 484 fixtures before importing the task.
 * Schema 486 keeps the local external harm clock for rejection. Take neutral
 * 485 fixtures before an injury, with the original threat state intact.
 * Schema 487 keeps solid backstory identifiers in a rejection fixture. A
 * neutral 486 fixture uses its original shuffled histories before admission.
 * Schema 488 keeps the surgical collection, real cargo and Core deposit
 * receipts for rejection. Take a neutral 487 checkpoint before binding the
 * imported collection, with its normal medicine stocks and patient request.
 * Schema 489 keeps the allied Lord's panic counters and fleeing state for
 * rejection. Take neutral 488 fixtures before creating the new group.
 * Schema 490 keeps the actual pawn and possessions held in each allied pod
 * for rejection. Take neutral 489 fixtures before the calls that prepare
 * these originals, or use a pod prepared by the historical constructor.
 * Schema 491 changes the prospective tribal draw. The prepared manifests
 * already use schema 490 fields, so no projection rewrites held gear. For
 * a control of old draws, generate from a declared schema 490 world.
 * Schema 492 changes the prospective Guard and Councilman draw. Take its
 * schema 491 control from the original role producer, keeping all items.
 * Schema 493 keeps the mixed surgery ledger for future-field rejection.
 * Take neutral 492 fixtures before importing the ledger, with the original
 * pieces and medicines still available to the doctor.
 * Schema 494 admits the piece-and-medicine collection before the deposits are
 * known. Take the 493 fixture before binding the imported 4/7 driver to the
 * doctor, preserving the original prescription, cargo and source quantities.
 * Schema 495 can biocode existing guns. The old fixture removes the future
 * lock wherever the original weapon is held, while retaining the weapon.
 * Schema 496 keeps the native starting identity, its names and its owned
 * family and goods together for rejection. Neutral 495 fixtures use the
 * historical birth constructor. Schema 497 removes the extra biometric
 * bill filter when projecting a fixture. Schema 498 uses the existing
 * prepared assault manifests: do not rewrite any saved wardrobe. Schema 499
 * keeps all direct relationship types. Keep their dates and endpoints intact
 * for a pre-499 rejection fixture. For neutral migration use a graph already
 * admitted by the old contract. Schema 500 generates additional ordinary
 * clothes and inventory during a relative's birth. Already owned goods
 * carry no future field and are kept in historical fixtures. Schema 501
 * keeps the loose goods and their receipt together for a pre-501 rejection.
 * A neutral fixture is saved before the loose goods have been generated.
 * Schema 502's knife filters are projected to the historical catalogue.
 * Actual weapons and melee tools remain present for a rejection fixture.
 * Schema 503 projects the new helmet choices out of historical filters.
 * A fixture keeps any actual new helmet so its older schema can refuse it.
 * At schemas 504 and 505 the generated allied wardrobes still use the same
 * prepared manifests. Historical neutral fixtures keep the goods as saved.
 * The choices and birth surnames from 506 can be removed from a fixture.
 * Schema 507's actual loose eggs and weapons keep their manifests and stuff
 * receipts for rejection. For a neutral fixture, prepare the older arrival.
 * From 511 keep the water effects and marked deadline lane for rejection.
 * Neutral water fixtures use the original spawn-only queue. From 512 the
 * actual loose apparel receipts keep their stuff and pigment for rejection.
 * Schema 513 creates physical books with their generation receipts. Keep both
 * records for historical rejection. Prepare an older arrival for neutrality.
 * Schema 514 keeps packed furniture, its receipt and both actual identities
 * for historical rejection, including after the pod has opened. Schema 515
 * changes prospective native names. The chooser receipt is transient and
 * the saved person's existing typed name survives historical renumbering.
 * The schema 516 scar lottery only affects births. Keep saved clinical
 * records, including any scars that existed before this rule. Schema 517
 * changes prospective origin weights without rewriting any existing link.
 * The birth of a new book author changes in 518. Keep all existing authors,
 * book subjects and Thing identities verbatim in historical fixtures.
 * Schema 519 changes the pregame discovery order. Preserve existing people,
 * their clothes and the graph already generated. Schema 520 changes the
 * birth lottery. Every existing scar and prosthesis remains legal. Schema
 * 521 changes which owner writes a new book at map birth. Existing books
 * and the current set of WorldPawn owners stay as saved. In 522 the story
 * can generate actual relatives. Keep previously saved people and links.
 * The births of leaders in 523 and author retries in 524 keep existing
 * people and books. A projected pre-525 garment loses the new maximum
 * receipt and uses the historical bounds. Real old saves skip projection.
 * Schemas 526 through 528 retain every bed, clinical and rest value, and change their next pulse.
 * Schema 529 admits a wider actual raid export. A renumbered newer export keeps
 * its real objects so older rejection checks can exercise the original limit.
 * Schemas 530 through 532 retain research, buildings and mining contributions.
 * Schema 533 keeps the training pickup and the current feeding phase for
 * rejection; prepare a neutral fixture before either job is offered.
 * Schema 534 keeps the Insectoid cold hediff for historical rejection.
 * A neutral fixture is saved before the first exposure. Schema 535 preserves
 * the held butcher product and any valid existing storage reservation.
 * Schema 536 preserves actual animal frostbite for strict historical refusal.
 * Save the animal before the first wound to build a neutral fixture.
 * Schema 537 changes the next thermal opportunity. Existing burns were
 * already valid in historical saves and remain part of the fixture.
 * Schema 538 keeps a prison-break Lord and its member links for historical
 * rejection. Fixtures exercising historical starts save before the revolt.
 * Schema 539 keeps an actual floor reservation for historical rejection.
 * A fixture saved before admission migrates without inventing a reservation.
 * Schema 540 retains the original bed observation and disturbance clocks.
 * The awake ordinary LayDown posture in 541 is refused historically.
 * Schema 542 retains the actual introductory raider and its goods. Before
 * the ordinary ClassicIntro the fixture migrates without inventing a raider.
 * Schema 543 retains a revolt's disjoint owners for strict historical refusal.
 * A fixture saved before that revolt migrates without inventing a group.
 * Schema 544 derives the Lord's avoidance from the existing map and mandate.
 * Schema 545 keeps the step counter and the exact noise timestamp for
 * historical refusal. Before any step, migration leaves the pawn intact.
 * Schema 546 keeps the actual Smart introduction for historical refusal.
 * Schema 547 keeps the RWS prison record and its source Lord for strict
 * historical refusal. Native prisoners do not gain any field on migration.
 * Schema 548 keeps every saved beauty level, and changes its next reading. */
export function asOldSchema(json:string,version:number):string {
  const raw=JSON.parse(json) as Record<string,unknown>;
  raw.schemaVersion=version;
  stripFutureContent(raw,version);
  if(version<407)dropRecordedTales659(raw);
  if(version<652)dropRecordCounts652(raw);
  if(version<648)dropHumanPredation648(raw);
  if(version<NATIVE_APPAREL_DURABILITY_SCHEMA_525&&json.includes('"maximum525"'))stripApparelMaximum525(raw);
  if(version<SCHEMA_593&&json.includes('"nextDecay"'))restoreTamenessDeadlines593(raw);
  return JSON.stringify(raw);
}

/** Lot 659 records most of Core's tales of a native game. A save older than
 * the History tab (407) holds none; a later one may keep them, the field is
 * that of 407. */
const TALES_BEFORE_659:ReadonlySet<unknown>=new Set(['ExecutedPrisoner','KilledColonist','KilledColonyAnimal','SoldPrisoner','ButcheredHumanlikeCorpse','AteRawHumanlikeMeat','VisitedGrave','BuiltSnowman','Marriage','LaunchedShip','FinishedResearchProject','Infestation','ShipPartCrash']);
function dropRecordedTales659(raw:Record<string,unknown>):void {
  const history=raw.history407 as {startAbsCore?:number;tales?:{def?:unknown}[]}|undefined;
  if(!history?.tales||history.startAbsCore!==0)return;
  history.tales=history.tales.filter(tale=>TALES_BEFORE_659.has(tale?.def));
  if(Object.keys(history).every(key=>key==='startAbsCore'||(history[key as 'tales'])?.length===0))delete raw.history407;
}
/** Lot 652 counts actions (kills, meals, tends...) in the existing records of
 * a person. A native game had only durations there before it. */
function dropRecordCounts652(raw:Record<string,unknown>):void {
  const history=raw.history407 as {startAbsCore?:number;tales?:unknown[];playLog?:unknown[];series?:unknown[];pawnRecords?:{values:number[]}[]}|undefined;
  if(!history?.pawnRecords||history.startAbsCore!==0)return;
  for(const row of history.pawnRecords)row.values=row.values.map((value,i)=>i<FIRST_TIME_RECORD_652?0:value);
  history.pawnRecords=history.pawnRecords.filter(row=>row.values.some(value=>value!==0));
  if(!history.pawnRecords.length)delete history.pawnRecords;
  if(!history.pawnRecords&&Object.keys(history).every(key=>key==='startAbsCore'||(history[key as 'tales'])?.length===0))delete raw.history407;
}
/** Schema 648: before it, a predator hunted animals only. */
function dropHumanPredation648(raw:Record<string,unknown>):void {
  const animals=(raw.wildlife as {animals?:Record<string,unknown>[]}|undefined)?.animals;if(!animals)return;
  const piles=(raw.piles as {corpse?:{animalId?:number}}[]|undefined)??[];
  for(const a of animals){
    const hunt=a.predation as {targetId?:number}|undefined;if(!hunt)continue;
    if(animals.some(t=>t.id===hunt.targetId)||piles.some(p=>p.corpse?.animalId===hunt.targetId))continue;
    delete a.predation;a.path=[];
  }
}
/** Schema 631: a post's stock holds only silver, medicine, components, luciferium
 * and the textiles its players sold it (never more than they sold or gave). */
function dropPostGoods631(post:Record<string,unknown>):void {
  const keep=new Set(['silver','medicine','component','luciferium','cloth','muffalo-wool']),stock=(post.stock as {item?:string;quantity:number}[]).filter(p=>keep.has(String(p.item)));
  const sold=(post.sold as Record<string,number>|undefined)??{},gifts=((post.gifts274 as {totals?:Record<string,number>}|undefined)?.totals)??{};
  for(const item of ['cloth','muffalo-wool']){
    let excess=stock.filter(p=>p.item===item).reduce((n,p)=>n+p.quantity,0)-((sold[item]??0)+(gifts[item]??0));
    for(let i=stock.length-1;i>=0&&excess>0;i--){
      const pile=stock[i]!;if(pile.item!==item)continue;
      const cut=Math.min(excess,pile.quantity);pile.quantity-=cut;excess-=cut;if(!pile.quantity)stock.splice(i,1);
    }
  }
  post.stock=stock;
}
/** Schema 628: the ruined Ancient* buildings, their deconstruction jobs and
 * their two filth kinds (Filth_MachineBits, Filth_OilSmear) of a world. */
function dropAncientDecor628(o:Record<string,unknown>):void {
  if(Array.isArray(o.structures))o.structures=(o.structures as {kind?:unknown}[]).filter(s=>!isAncientDecor628(s?.kind));
  if(Array.isArray(o.jobs))o.jobs=(o.jobs as {deconstruction?:{kind?:unknown}}[]).filter(j=>!isAncientDecor628(j?.deconstruction?.kind));
  const filth=o.filth as {items?:{kind?:unknown}[]}|undefined;
  if(filth&&Array.isArray(filth.items))filth.items=filth.items.filter(f=>f?.kind!=='machine-bits'&&f?.kind!=='oil-smear');
}
/** Schema 630: the hermetic crate and the fuel node, whoever was opening a crate,
 * the node's blast waves and whoever sheltered from one. */
function dropAncientActive630(o:Record<string,unknown>):void {
  const gone=new Set<unknown>();
  if(Array.isArray(o.structures))o.structures=(o.structures as {id?:unknown;kind?:unknown}[]).filter(s=>{const drop=isAncientActive630(s?.kind);if(drop)gone.add(s.id);return !drop;});
  if(Array.isArray(o.jobs))o.jobs=(o.jobs as {deconstruction?:{kind?:unknown}}[]).filter(j=>!isAncientActive630(j?.deconstruction?.kind));
  const filth630=o.filth as {items?:{kind?:unknown}[]}|undefined;
  if(filth630&&Array.isArray(filth630.items))filth630.items=filth630.items.filter(f=>f?.kind!=='fuel-puddle');
  if(Array.isArray(o.bombWaves)){o.bombWaves=(o.bombWaves as {fuelNode630?:unknown}[]).filter(w=>!w?.fuelNode630);if(!(o.bombWaves as unknown[]).length)delete o.bombWaves;}
  if(Array.isArray(o.pawns))for(const p of o.pawns as {openCasket?:{casketId?:unknown};bombRefuge?:{sourceId?:unknown};path?:unknown[];state?:unknown}[]){
    if(p?.openCasket&&gone.has(p.openCasket.casketId)){delete p.openCasket;p.path=[];p.state='idle';}
    if(p?.bombRefuge&&gone.has(p.bombRefuge.sourceId))delete p.bombRefuge;
  }
}
/** The current save without the ruined Ancient* decor a new map holds from
 * schema 628: what a number-only migration of the same save below 628 gives
 * back, since an old save never had any. */
export function withoutAncientDecor628(json:string):string {
  const raw=JSON.parse(json) as Record<string,unknown>;
  dropAncientDecor628(raw);
  return JSON.stringify(raw);
}
/** From schema 593 a domestic animal's Tameness deadline follows its species'
 * Core period (6 to 12 days, legacy-pets-593.ts), the first one of a starting
 * pet included; before, every period was 7.5 days. A deadline later than its
 * holder's clock + 7.5 days can only come from a 593 period: it returns to the
 * same start + 7.5 days. The arrival pods count from tick 0, as their
 * validation does. Any other deadline is kept. */
/** The current save with only that change: what a number-only migration of
 * the same save below 593 gives back. */
export function withHistoricalTamenessDeadlines593(json:string):string {
  const raw=JSON.parse(json) as Record<string,unknown>;
  restoreTamenessDeadlines593(raw);
  return JSON.stringify(raw);
}
function restoreTamenessDeadlines593(raw:Record<string,unknown>):void {
  const historical=45000;
  const clockOf=(row:Record<string,unknown>,around:number):number=>{
    for(const key of ['shipCryptosleepHeldAt277','heldAt','tick']){const v=row[key];if(Number.isSafeInteger(v)&&(v as number)>=0)return Math.min(around,v as number);}
    return around;
  };
  const pending:[unknown,number][]=[[raw,clockOf(raw,Number.MAX_SAFE_INTEGER)]];
  while(pending.length){
    const [node,around]=pending.pop()!;
    if(Array.isArray(node)){for(const v of node)if(v&&typeof v==='object')pending.push([v,around]);continue;}
    const row=node as Record<string,unknown>,now=clockOf(row,around);
    for(const key in row){const v=row[key];if(v&&typeof v==='object')pending.push([v,key==='startingArrival'?0:now]);}
    const domestic=row.domestic as {nextDecay?:unknown}|undefined;
    if(typeof row.species!=='string'||!domestic||typeof domestic!=='object'||typeof domestic.nextDecay!=='number'||domestic.nextDecay<=now+historical)continue;
    const period=tamenessPeriod593(row.species as WildAnimal['species'],SCHEMA_593);
    domestic.nextDecay=Math.min(now+historical,domestic.nextDecay-Math.max(0,period-historical));
  }
}

/** A manufactured object built as a historical fixture owns the historical
 * maximum in every holder, including nested groups, pods and trade offers. */
function stripApparelMaximum525(raw:Record<string,unknown>):void {
  const pending:unknown[]=[raw];
  while(pending.length){
    const value=pending.pop();
    if(!value||typeof value!=='object')continue;
    const row=value as Record<string,unknown>;
    const apparel=row.apparel as Record<string,unknown>|undefined;
    if(typeof row.item==='string'&&Object.hasOwn(APPAREL,row.item)&&apparel&&Object.hasOwn(apparel,'maximum525')){
      delete apparel.maximum525;
      if(typeof apparel.hitPoints==='number')apparel.hitPoints=Math.min(apparel.hitPoints,APPAREL[row.item as ApparelItem].hitPoints);
    }
    for(const child of Object.values(row))if(child&&typeof child==='object')pending.push(child);
  }
}

/** Ordinary trade at its introduction: five families, seven original
 * materials, and the two tuques already held by the old clothing catalogue. */
export const HISTORICAL_APPAREL_TRADE_279:readonly OrdinaryApparelItem279[]=[
  ...(['tribalwear','shirt','pants','duster','parka'] as const).flatMap(family=>LEGACY_APPAREL_MATERIALS308.map(material=>`${material}-${family}` as const)),
  'cloth-tuque','muffalo-wool-tuque',
];

/** These fixture clocks are declared at a macro boundary, before any move
 * is played. Leave later job, item and transport forgeries in place. */
export function asPreparedLegacyClockFixture(json:string,version:277|278|281):string {
  const raw=JSON.parse(asOldSchema(json,version)) as World;
  const maps=[raw,...raw.worldMaps?.sites.flatMap(site=>site.map?[site.map]:[])??[],...raw.secondarySite?.map?[raw.secondarySite.map]:[]];
  for(const owner of maps){
    const map=owner as Pick<World,'pawns'|'phaseCore297'|'corePathBudget297'>;
    if(map.phaseCore297!==undefined&&map.phaseCore297!==0||map.pawns.some(p=>p.motion!==undefined))throw Error('Historical fixture requires a declared whole tick');
    delete map.phaseCore297;delete map.corePathBudget297;
  }
  const omitPreparedDefaults=(value:unknown):void=>{
    if(!value||typeof value!=='object')return;
    if(Array.isArray(value)){for(const entry of value)omitPreparedDefaults(entry);return;}
    const data=value as Record<string,unknown>;
    if(data.corpseWear284===false)delete data.corpseWear284;
    const priorities=data.priorities as Record<string,unknown>|undefined;
    if(priorities){delete priorities.smith;delete priorities.tailor;}
    for(const [key,child] of Object.entries(data))if(key!=='tiles'&&key!=='resources'&&key!=='planet')omitPreparedDefaults(child);
  };
  omitPreparedDefaults(raw);
  return JSON.stringify(raw);
}

/** A deliberately played current fixture may have native408 time counters or
 * graph samples although its test covers an older task. Omit only that later
 * instrumentation before declaring the fixture historical. A recorded tale,
 * interaction, quest or imported absolute-history anchor is never discarded.
 * This is explicit fixture projection, never part of ordinary asOldSchema or
 * a production migration, and does not touch any actor/task/motion/clock. */
export function asOldSchemaWithoutGeneratedHistory407(json:string,version:number):string {
  if(version>=407)throw Error('Generated history projection requires a pre407 fixture');
  const raw=JSON.parse(json) as World,history=raw.history407;
  if(history&&(history.startAbsCore!==0||history.tales.length||history.playLog.length||history.quests408?.length))
    throw Error('Cannot omit recorded historical events from a fixture');
  delete raw.history407;
  return asOldSchema(JSON.stringify(raw),version);
}

/** The pre-237 defaults of a prepared, single-map teaching camp. Keep its
 * plants, buildings, jobs and physical ownership, including test forgeries. */
export function asPreparedTeachingCamp(json:string,version:9|219|220|221|222|223|224|225|227|228|234|235|236=234):string {
  const raw=JSON.parse(asOldSchema(json,version)) as Record<string,unknown>;
  for(const key of ['phaseCore297','corePathBudget297','drugPolicies','nextDrugPolicyId','deterioration','worldMaps','worldGroups'])delete raw[key];
  for(const pawn of raw.pawns as Record<string,unknown>[])delete pawn.mental;
  if(version===9)return JSON.stringify(raw);
  const {apparelPolicies}=createDefaultApparelPolicyRegistry(true,true,true,false,false,false,false);
  raw.apparelPolicies=apparelPolicies.map(policy=>({
    ...policy,allowedItems:policy.allowedItems.filter(item=>item!=='recon-armor'),
  }));
  raw.foodPolicies=initialFoodPolicies(true,true,true,true,true,true,version>=227,false,false,false,version);
  return JSON.stringify(raw);
}
function strip(value:unknown,version:number):void {
  if(Array.isArray(value)){for(const v of value)strip(v,version);return;}
  if(!value||typeof value!=='object')return;
  const o=value as Record<string,unknown>;
  if(version<508&&o.recipe==='make-flak-helmet'&&o.filters&&typeof o.filters==='object'){
    const filters=o.filters as Record<string,unknown>;
    delete filters.silver;delete filters.gold;delete filters.uranium;
  }
  // Schema 554: the knife takes every metal, sculptures the four other metals.
  if(version<554&&o.filters&&typeof o.filters==='object'&&!Array.isArray(o.filters)){
    const filters=o.filters as Record<string,unknown>;
    if(o.recipe==='make-plasteel-knife'){delete filters.steel;delete filters.uranium;delete filters.silver;delete filters.gold;}
    if(o.recipe==='small-sculpture'||o.recipe==='large-sculpture'||o.recipe==='grand-sculpture'){delete filters.silver;delete filters.gold;delete filters.plasteel;delete filters.uranium;}
  }
  if(version<506){delete o.birthLastName506;delete o.marriageName506;}
  // Tantrum variants (tantrum-variants): their crises are newer than the save.
  if(version<SCHEMA_TANTRUMS&&o.crisis&&typeof o.crisis==='object'&&['targeted-tantrum','bedroom-tantrum','sadistic-rage'].includes(String((o.crisis as {kind?:unknown}).kind)))delete o.crisis;
  // Mood drug binges and catatonia (drug-binges-mood, catatonic-state): the
  // chemical a mood binge names, the catatonic breakdown.
  if(version<SCHEMA_BINGES_CATATONIA){
    delete o.catatonic600;
    if(o.kind==='drug-binge'&&o.withdrawalBinge398&&o.notMood362!==true)delete o.withdrawalBinge398;
  }
  // Grudges (grudges): HarmedMe and BotchedMySurgery opinion memories.
  if(version<SCHEMA_GRUDGES&&typeof o.rng==='number'&&Array.isArray(o.memories))o.memories=(o.memories as {kind?:unknown}[]).filter(m=>m?.kind!=='harmed-me'&&m?.kind!=='botched-my-surgery');
  // Schema 611 (bandit-camp-offer-611): the bandit camps offered and not yet
  // accepted, the reward chosen at an acceptance and the offers' letters.
  if(version<611){
    delete o.offers611;
    if(o.bandit411&&typeof o.bandit411==='object')delete (o.bandit411 as Record<string,unknown>).accepted611;
    const letters=o.letters352 as {stack?:number[];archive?:{id:number;offer?:{kind?:unknown}}[];pinned?:number[]}|undefined;
    if(letters&&typeof letters==='object'&&Array.isArray(letters.archive)){
      const gone=new Set(letters.archive.filter(entry=>entry?.offer?.kind==='bandit-camp').map(entry=>entry.id));
      if(gone.size){
        letters.archive=letters.archive.filter(entry=>!gone.has(entry.id));
        if(Array.isArray(letters.stack))letters.stack=letters.stack.filter(id=>!gone.has(id));
        if(Array.isArray(letters.pinned))letters.pinned=letters.pinned.filter(id=>!gone.has(id));
      }
    }
  }
  // Schema 624 (commerce-caravanes-restes-624): a prisoner sold to a caravan keeps walking out as a released one.
  if(version<624)delete o.sold624;
  // Schema 614 (raid-breach-614): a raid group's breach Lord and its breaching jobs.
  if(version<614){delete o.breach614;if(o.trash581&&typeof o.trash581==='object'&&(o.trash581 as {giver?:unknown}).giver==='breach614')delete o.trash581;}
  // Schema 622 (raid-breach-restes-622): a breach Lord's solo attacker and the
  // targets kept by its escort and backup duties, a raider's shot at a wall.
  if(version<622){
    if(Array.isArray(o.duties)&&'perlinSeed' in o){delete o.soloId;for(const d of o.duties as Record<string,unknown>[])if(d&&typeof d==='object'){delete d.solo;if(d.kind!=='breach')delete d.target;}}
    if(o.trash581&&typeof o.trash581==='object'&&(o.trash581 as {act?:unknown}).act==='shoot')delete o.trash581;
  }
  // Schema 638 (raids-arrivee-638): a raider's sapping job in natural rock
  // (the raider thinks its duty again), and the burst a breaching machine is
  // firing at the wall (the burst is lost; the machine warms up again).
  if(version<638)delete o.sap638;
  // Schema 657: a staged raid gathered at its entry, and machines only walked in.
  if(version<657){
    const arrival=o.arrival333 as {centers?:{x:number;z:number}[];stages657?:unknown}|undefined,stage=o.stage330 as {point?:unknown}|undefined;
    if(arrival&&typeof arrival==='object'&&arrival.stages657){delete arrival.stages657;if(stage&&arrival.centers?.[0])stage.point={...arrival.centers[0]};}
    delete o.arrival657;
  }
  // Schema 658: grouped transport pods, their arrivals and their hauled passengers.
  if(version<658)withoutPodGroups658(o);
  // Schema 659 (avis-recits-sante-659): the Core type of a journal line, and
  // the letter targets that are a caravan or a tile of the planet.
  if(version<659){
    delete o.core659;
    if(Array.isArray(o.targets)&&'cls' in o)o.targets=(o.targets as {kind?:unknown}[]).filter(t=>t?.kind!=='caravan'&&t?.kind!=='tile');
  }
  // Schema 656 (gestion-colonie-656): a bill's own storage and counted storage.
  if(version<656){delete o.store656;delete o.count656;}
  // Schema 660 (reserves-filtres): special filters and the whole smelting list.
  if(version<660){
    delete o.refused660;
    if((o.recipe==='smelt-weapon'||o.recipe==='smelt-apparel')&&o.filters&&typeof o.filters==='object')
      for(const item of Object.keys(o.filters))if(isWiderSmelterInput660(item))delete (o.filters as Record<string,unknown>)[item];
  }
  // Schema 650 (sapeurs-butin-650): the goods of a raider still in its pod or
  // of a raid machine; the sappers' Lord, a sapping job at a wall or struck in
  // melee, a machine's one, and the grenade of JobGiver_AISapper.
  if(version<650){
    delete o.loot650;delete o.sapper650;delete o.sap650;
    // A sapper's Goto lasts 500 Core ticks before it thinks again (20 local ticks before).
    if(o.raid&&o.faction==='outlaws'&&typeof o.planCooldown==='number')o.planCooldown=Math.min(20,o.planCooldown);
    if(o.sap638&&typeof o.sap638==='object'&&('structureId' in o.sap638||'melee' in o.sap638))delete o.sap638;
    if(o.trash581&&typeof o.trash581==='object'&&(o.trash581 as {giver?:unknown}).giver==='sapper650')delete o.trash581;
  }
  // Schema 651 (colonies-etrangeres-651): the Lords of a settlement's defence
  // and the faction of its new furniture (none carried one before).
  if(version<651){
    delete o.base651;
    // The square table of an ancient ruin already carried its absent owner.
    if((BASE_TARGET_KINDS_651 as readonly unknown[]).includes(o.kind)&&'factionId' in o&&'footprint' in o&&!(o.kind==='table-square'&&o.factionId===null))delete o.factionId;
  }
  // Schema 644 (siege-644): a raid group's siege Lord; a siege camp's faction
  // mortar or barricade (none existed before) loses its faction field.
  // Schema 647 (raids-enlevement-647): a home raid's assault Lord and a raider's steal job.
  if(version<647){delete o.assault647;delete o.steal647;}
  if(version<644){delete o.siege644;if((o.kind==='mortar'||o.kind==='barricade')&&'factionId' in o&&'footprint' in o)delete o.factionId;}
  // Schema 649 (ramper-mortier-649): a crawling downed person (its route is
  // dropped with it), the manning job, forced target and shell filter of a mortar.
  if(version<659){delete o.selfTend659;if(o.confusion&&typeof o.confusion==='object')delete (o.confusion as {grief659?:unknown}).grief659;if(o.prisoner&&o.equipmentTask){delete o.equipmentTask;o.path=[];o.state='idle';}}
  if(version<649){if(o.crawl649){o.path=[];delete o.crawl649;}delete o.forced649;delete o.man649;delete o.shells649;delete o.holdFire649;}
  if(version<638&&Array.isArray(o.duties)&&'perlinSeed' in o)
    for(const d of o.duties as Record<string,unknown>[])if(d&&typeof d==='object'&&d.shot&&typeof d.shot==='object'&&'shots' in (d.shot as object))delete d.shot;
  // Schema 635 (raids-percee-fin-635): natural rock as a breaching target (a
  // negative id) and a mechanoid breach Lord's record of harmed machines.
  if(version<635){
    if(Array.isArray(o.duties)&&'perlinSeed' in o){
      delete o.harmed635;if(typeof o.targetId==='number'&&o.targetId<0){o.targetId=null;delete o.soloId;}
      for(const d of o.duties as Record<string,unknown>[])if(d&&typeof d==='object'&&d.target&&typeof d.target==='object'&&Number((d.target as {id?:unknown}).id)<0){delete d.target;delete d.shot;}
    }
    if(o.trash581&&typeof o.trash581==='object'&&Number((o.trash581 as {targetId?:unknown}).targetId)<0)delete o.trash581;
  }
  // Schema 612 (mech-defenders-612): the centipede blaster, centipede gunner
  // and termite, their corpses, shots, thump explosions and burst stances.
  if(version<612){
    const added=['centipede-blaster','centipede-gunner','termite'],guns=['heavy-charge-blaster','mech-minigun','thump-cannon'];
    if(Array.isArray(o.mechanoids))o.mechanoids=(o.mechanoids as {mechKind?:unknown}[]).filter(m=>!added.includes(String(m?.mechKind)));
    if(Array.isArray(o.projectiles))o.projectiles=(o.projectiles as {weaponItem?:unknown}[]).filter(p=>!guns.includes(String(p?.weaponItem)));
    if(Array.isArray(o.bombWaves)&&(o.bombWaves as {thump612?:unknown}[]).some(w=>w?.thump612)){o.bombWaves=(o.bombWaves as {thump612?:unknown}[]).filter(w=>!w?.thump612);if(!(o.bombWaves as unknown[]).length)delete o.bombWaves;}
    if(Array.isArray(o.piles))o.piles=(o.piles as {item?:unknown}[]).filter(p=>!added.some(kind=>p?.item===`${kind}-corpse`));
  }
  // Schema 610 (prison-thoughts-610): RescuedMeByOfferingHelp, then the escape, imprisonment and rescue moods.
  if(version<610&&typeof o.rng==='number'&&Array.isArray(o.memories))o.memories=(o.memories as {kind?:unknown}[]).filter(m=>m?.kind!=='rescued-me-offering-help');
  if(version<610&&Array.isArray(o.roomMemories)){o.roomMemories=(o.roomMemories as {kind?:unknown}[]).filter(m=>m?.kind!=='colony-prisoner-escaped'&&m?.kind!=='was-imprisoned'&&m?.kind!=='rescued');if(!(o.roomMemories as unknown[]).length)delete o.roomMemories;}
  // Schema 615 (pawn-trade-615): the sale thoughts and the sold prisoners' departures.
  if(version<615&&typeof o.rng==='number'&&Array.isArray(o.memories))o.memories=(o.memories as {kind?:unknown}[]).filter(m=>m?.kind!=='sold-my-loved-one'&&m?.kind!=='sold-my-bonded-animal');
  if(version<615&&Array.isArray(o.roomMemories)){o.roomMemories=(o.roomMemories as {kind?:unknown}[]).filter(m=>m?.kind!=='prisoner-sold'&&m?.kind!=='sold-my-loved-one'&&m?.kind!=='sold-my-bonded-animal');if(!(o.roomMemories as unknown[]).length)delete o.roomMemories;}
  if(version<615&&Array.isArray(o.prisonDepartures)){
    const sold=new Set((o.prisonDepartures as {reason?:unknown;pawnId?:unknown}[]).filter(d=>d?.reason==='sold').map(d=>d.pawnId));
    o.prisonDepartures=(o.prisonDepartures as {reason?:unknown}[]).filter(d=>d?.reason!=='sold');
    const links=(o.relationships as {links?:{aId:unknown;bId:unknown}[]}|undefined)?.links;
    if(sold.size&&Array.isArray(links))(o.relationships as {links:unknown[]}).links=links.filter(l=>!sold.has(l.aId)&&!sold.has(l.bId));
  }
  if(version<615&&o.trade&&typeof o.trade==='object'&&Array.isArray((o.trade as {recent?:unknown}).recent)){
    type Line={item?:string;kind?:string;quantity:number;prisonerId?:number;animalId?:number};
    const t=o.trade as {count:number;silverPaid:number;silverReceived:number;forgone:number;bought:Record<string,number>;sold:Record<string,number>;artBought?:Record<string,number>;artSold?:Record<string,number>;recent:{silver:number;forgone:number;lines:Line[]}[]};
    const sale=(r:{lines:Line[]})=>r.lines.some(l=>l.prisonerId!==undefined||l.animalId!==undefined&&l.quantity===-1);
    const less=(totals:Record<string,number>|undefined,key:string,n:number)=>{if(!totals)return;totals[key]=(totals[key]??0)-n;if(!totals[key])delete totals[key];};
    for(const r of t.recent.filter(sale)){
      t.count--;t.silverPaid-=Math.max(0,r.silver);t.silverReceived-=Math.max(0,-r.silver);t.forgone-=r.forgone;
      for(const l of r.lines)if(l.item)less(l.quantity>0?t.bought:t.sold,l.item,Math.abs(l.quantity));else if(l.kind)less(l.quantity>0?t.artBought:t.artSold,l.kind,1);
    }
    t.recent=t.recent.filter(r=>!sale(r));if(!t.recent.length)delete o.trade;
  }
  // Schema 613 (guilt-613, guilt-thoughts-613): the guilt, the justified executions and the innocent prisoner's death.
  // Schema 657: the medicine to carry (personal-stock-657); tasks taking a count of a pile end.
  // Schema 660: double beds were civil only.
  if(version<660&&Array.isArray(o.structures)&&Array.isArray(o.pawns))withoutDoubleBedRoles660(o);
  // Schema 660: the mark of a task ordered from the work menu, and such orders in the queue.
  if(version<660&&Object.hasOwn(o,'priorities')){
    delete o.workOrder660;if(o.draftedWork660){delete o.draftedWork660;o.path=[];o.state='idle';}
    if(Array.isArray(o.orderedQueue378)){o.orderedQueue378=(o.orderedQueue378 as {type?:unknown}[]).filter(c=>c?.type!=='order-work-660');if(!(o.orderedQueue378 as unknown[]).length)delete o.orderedQueue378;}
  }
  if(version<657){
    delete o.personalStock657;
    if((o.trade as {dismiss657?:unknown}|undefined)?.dismiss657){delete o.trade;o.state='idle';o.path=[];}
    if((o.equipmentTask as {action?:unknown}|undefined)?.action==='stock657'){delete o.equipmentTask;o.state='idle';o.path=[];o.planCooldown=0;if((o.orders as {active?:unknown}|undefined)?.active==='equipment')(o.orders as {active:unknown}).active=null;}
  }
  if(version<613){
    delete o.guilt613;
    if(Array.isArray(o.deathThoughts)){o.deathThoughts=(o.deathThoughts as {kind?:unknown}[]).filter(m=>m?.kind!=='guest-executed-justified613'&&m?.kind!=='colonist-executed-justified613'&&m?.kind!=='prisoner-died-innocent613');if(!(o.deathThoughts as unknown[]).length)delete o.deathThoughts;}
  }
  // Schema 616 (guilty-execution-616): Pawn_GuiltTracker.awaitingExecution.
  if(version<616&&o.guilt613&&typeof o.guilt613==='object')delete (o.guilt613 as Record<string,unknown>).awaitingExecution616;
  // Schema 616 (caravan-banish-616): PrisonerBanishedToDie and BondedAnimalBanished.
  if(version<616&&Array.isArray(o.deathThoughts)){o.deathThoughts=(o.deathThoughts as {kind?:unknown}[]).filter(m=>m?.kind!=='prisoner-banished-to-die616'&&m?.kind!=='bonded-animal-banished616');if(!(o.deathThoughts as unknown[]).length)delete o.deathThoughts;}
  // Schema 621 (quest-asker-621): the faction leader who reported a stash or a downed refugee.
  if(version<621)delete o.asker621;
  // Schema 637 (quest-prefs-637): a dismissed site quest and the reward preferences.
  if(version<637){delete o.dismissed637;delete o.rewardPrefs637;}
  // Schema 618 (joy-outdoors-618): a walk or a grave visit under way, and the VisitedGrave tales.
  if(version<618&&Array.isArray(o.pawns))for(const p of o.pawns as Record<string,unknown>[]){
    const joy=p?.recreation as {task?:{activity?:unknown}|null}|undefined,activity=joy?.task?.activity;
    if(activity!=='go-for-walk'&&activity!=='visit-grave')continue;
    joy!.task=null;p.path=[];p.state='idle';
  }
  if(version<618&&o.history407&&Array.isArray((o.history407 as {tales?:unknown}).tales)){const history=o.history407 as {tales:{def?:unknown}[]};history.tales=history.tales.filter(t=>t?.def!=='VisitedGrave');}
  // Schema 641 (special-buildings-641): no psychic emanator, vanometric cell or
  // infinite chemreactor, built, packed, under installation or offered.
  if(version<641){
    const special641=(k:unknown)=>k==='psychic-emanator'||k==='vanometric-power-cell'||k==='infinite-chemreactor';
    delete o.chemfuelSpawn641;delete o.packed641;
    if(Array.isArray(o.structures))o.structures=(o.structures as {kind?:unknown}[]).filter(s=>!special641(s?.kind));
    if(Array.isArray(o.jobs))o.jobs=(o.jobs as {kind?:unknown}[]).filter(j=>!special641(j?.kind));
    if(Array.isArray(o.packed))o.packed=(o.packed as {building?:{kind?:unknown}}[]).filter(p=>!special641(p?.building?.kind));
    if(Array.isArray(o.packedRewards)){o.packedRewards=(o.packedRewards as {building?:{kind?:unknown}}[]).filter(p=>!special641(p?.building?.kind));if(!(o.packedRewards as unknown[]).length)delete o.packedRewards;}
  }
  // Schema 623 (snowman-623): a snowman builder under way, the snowmen and the BuiltSnowman tales.
  if(version<623&&Array.isArray(o.pawns))for(const p of o.pawns as Record<string,unknown>[]){
    const joy=p?.recreation as {task?:{activity?:unknown}|null}|undefined;
    if(joy?.task?.activity!=='build-snowman')continue;
    joy.task=null;p.path=[];p.state='idle';
  }
  if(version<623&&Array.isArray(o.structures))o.structures=(o.structures as {kind?:unknown}[]).filter(s=>s?.kind!=='snowman');
  if(version<623&&o.history407&&Array.isArray((o.history407 as {tales?:unknown}).tales)){const history=o.history407 as {tales:{def?:unknown}[]};history.tales=history.tales.filter(t=>t?.def!=='BuiltSnowman');}
  // Schema 628 (ancient-decor-628): the ruined Ancient* buildings, their deconstruction jobs and their two filth kinds.
  if(version<628)dropAncientDecor628(o);
  // Schema 630 (ancient-crate-630): the hermetic crate and the fuel node, with their orders, blast waves and wicks.
  if(version<630)dropAncientActive630(o);
  // Schema 631 (commercial-goods-631): the goods a post stocks beyond medicine, components and luciferium, and the counters of what bought them.
  if(version<631)delete o.goods631;
  if(version<631&&Array.isArray(o.stock)&&typeof o.stockedAt==='number'&&typeof o.generation==='number')dropPostGoods631(o);
  // Schema 636 (commercial-arms-636): a post stocks no weapon, garment, armour, implant or artefact, and no ledger counts one.
  if(version<636&&version>=631&&Array.isArray(o.stock)&&typeof o.stockedAt==='number'&&typeof o.generation==='number')o.stock=(o.stock as {item?:unknown}[]).filter(p=>!isPostArm636(p?.item));
  if(version<636&&version>=631&&o.goods631&&typeof o.goods631==='object'){const g=o.goods631 as Record<string,unknown>;for(const k of Object.keys(g))if(isPostArm636(k))delete g[k];if(!Object.keys(g).length)delete o.goods631;}
  // Schema 642 (post-buyback-642): a post buys nothing from caravans but cloth and muffalo wool and stocks no ExoticMisc good, so it holds no such pile and counts none.
  if(version<642){
    delete o.sold642;
    const before642=(item:unknown)=>isPostGood631(item)||isPostArm636(item)||['silver','medicine','component','luciferium','cloth','muffalo-wool'].includes(item as string);
    if(Array.isArray(o.stock)&&typeof o.stockedAt==='number'&&typeof o.generation==='number')o.stock=(o.stock as {item?:unknown}[]).filter(p=>before642(p?.item));
    if(o.goods631&&typeof o.goods631==='object'){const g=o.goods631 as Record<string,unknown>;for(const k of Object.keys(g))if(!before642(k))delete g[k];if(!Object.keys(g).length)delete o.goods631;}
  }
  // Schema 654 (post-extras-state-654): a post holds no packed building, person, animal nor book, and no ledger counts one.
  if(version<654){
    delete o.packed654;delete o.pawns654;delete o.units654;
    // Schema 654 (turret-pack-654): no small turret, foam turret or mortar is packed, nor ordered to be.
    const turret654=(kind:unknown)=>kind==='mini-turret'||kind==='foam-turret'||kind==='mortar';
    if(Array.isArray(o.packed)&&(o.packed as {building?:{kind?:unknown}}[]).some(p=>turret654(p?.building?.kind))){o.packed=(o.packed as {building?:{kind?:unknown}}[]).filter(p=>!turret654(p?.building?.kind));if(!(o.packed as unknown[]).length&&o.width===undefined)delete o.packed;}
    if(Array.isArray(o.jobs))o.jobs=(o.jobs as {furniture?:{kind?:unknown}}[]).filter(j=>!turret654(j?.furniture?.kind));
    // Nor does a hauler bring a packed building to a transport pod; an emptied pod has no contents.
    const pod=o.podContents409 as {people?:unknown[];animals?:unknown[];piles?:unknown[];packed654?:unknown}|undefined;
    if(pod?.packed654&&!pod.people?.length&&!pod.animals?.length&&!pod.piles?.length)delete o.podContents409;
    if(Array.isArray(o.podLoadOrders410)){o.podLoadOrders410=o.podLoadOrders410.filter(line=>line?.kind!=='packed654');if(!(o.podLoadOrders410 as unknown[]).length)delete o.podLoadOrders410;}
    if(Array.isArray(o.pawns)&&Array.isArray(o.packed))for(const p of o.pawns as {id:number;x:number;z:number;haul?:{whole?:boolean;destination?:{type?:string}}|null;state?:string;path?:unknown[]}[])if(p.haul?.whole&&p.haul.destination?.type==='transport-pod410'){
      p.haul=null;p.path=[];p.state='idle';for(const pack of o.packed as {owner:{type:string;pawnId?:number;x?:number;z?:number}}[])if(pack.owner.type==='pawn'&&pack.owner.pawnId===p.id)pack.owner={type:'ground',x:p.x,z:p.z};
    }
    const book654=(item:unknown)=>item==='textbook'||item==='novel'||item==='schematic';
    if(Array.isArray(o.stock)&&typeof o.stockedAt==='number'&&typeof o.generation==='number')o.stock=(o.stock as {item?:unknown}[]).filter(p=>!book654(p?.item));
    for(const key of ['goods631','sold642'])if(o[key]&&typeof o[key]==='object'){const g=o[key] as Record<string,unknown>;for(const k of Object.keys(g))if(book654(k))delete g[k];if(!Object.keys(g).length)delete o[key];}
  }
  // Schema 632 (rot-stink-632): the gas grid, the lingering marks, exposure and lung rot.
  if(version<632){delete o.rotStink632;delete o.rotStinkAt632;delete o.rotExposure632;delete o.lungRot632;}
  // Schema 633 (gestes-autrui-633): a person held by a drafted colonist, a
  // prisoner escort and a dressing task; none existed before.
  if(version<633){
    const rescue=o.rescue as {hold633?:boolean;escort633?:boolean}|undefined,task=o.equipmentTask as {action?:string}|undefined;
    if(rescue&&(rescue.hold633||rescue.escort633)||task?.action==='dress'){
      delete o.rescue;delete o.equipmentTask;
      const orders=o.orders as {active:unknown}|undefined;if(orders)orders.active=null;
      o.path=[];o.state='idle';
    }
  }
  // Schema 643 (attache-animaux-643): an animal roped to a spot, a rope job
  // toward a hitching spot and an unroping; none existed before.
  if(version<643){
    if(o.domestic&&typeof o.domestic==='object')delete (o.domestic as Record<string,unknown>).rope643;
    const handling=o.animalHandling as {kind?:string;hitch643?:boolean}|undefined;
    if(handling&&(handling.hitch643||handling.kind==='unrope643')){delete o.animalHandling;o.path=[];o.state='idle';}
    // The drafted carry into a casket (the person is put down where it is).
    if((o.cryptosleepTask as {drafted643?:boolean}|undefined)?.drafted643){delete o.cryptosleepTask;o.path=[];o.state='idle';}
    // The walk to a pod with a held person (the person stays in the arms).
    const held=o.rescue as {pod643?:number}|undefined;
    if(held?.pod643!==undefined){delete held.pod643;(o.orders as {active:unknown}).active=null;o.path=[];o.state='idle';}
  }
  // Schema 648 (predateurs-enclos-648): a predator's warning of the player
  // and a tame roamer's roaming state; neither existed before.
  if(version<648){
    delete o.predatorNotice648;
    if(o.predation&&typeof o.predation==='object')delete (o.predation as Record<string,unknown>).warned648;
    if(o.domestic&&typeof o.domestic==='object')delete (o.domestic as Record<string,unknown>).roam648;
  }
  // Schema 646 (creation-partie-646): a game profile's Custom difficulty, the
  // new difficulties and Commitment mode; a game profile had none before.
  if(version<646&&typeof o.saveMode==='string'&&typeof o.storyteller==='string'){
    delete o.customDifficulty646;if(o.saveMode==='commitment')o.saveMode='reloadable';
    if(!['community-builder','adventure-story','strive-to-survive'].includes(String(o.difficulty)))o.difficulty='adventure-story';
  }
  // Schema 645 (diplomatie-645): a faction's natural goodwill timer and trader
  // requests, a guest's tend counter; none existed before.
  if(version<645){delete o.diplomacy645;delete o.tended645;}
  // Schema 640 (administer-drug-640): a drug administration task, the forced-drug
  // opinions of the doctor and their moods; none existed before.
  if(version<640){
    const task=o.equipmentTask as {action?:string}|undefined;
    if(task?.action==='administer640'){
      delete o.equipmentTask;
      const orders=o.orders as {active:unknown}|undefined;if(orders)orders.active=null;
      o.path=[];o.state='idle';
    }
    if(Array.isArray(o.roomMemories)){o.roomMemories=(o.roomMemories as {kind?:unknown}[]).filter(m=>m?.kind!=='forced-drugs-mood'&&m?.kind!=='forced-luciferium-mood');if(!(o.roomMemories as unknown[]).length)delete o.roomMemories;}
    if(o.social&&typeof o.social==='object'){
      const social=o.social as Record<string,unknown>;
      if(Array.isArray(social.memories)&&social.memories.some(m=>{const k=(m as {kind?:unknown})?.kind;return k==='forced-me-drugs'||k==='forced-me-luciferium';})){
        social.memories=(social.memories as {kind?:unknown}[]).filter(m=>m?.kind!=='forced-me-drugs'&&m?.kind!=='forced-me-luciferium');
        if(!(social.memories as unknown[]).length&&Object.keys(social).every(k=>k==='rng'||k==='memories'))delete o.social;
      }
    }
  }
  // Schema 634 (thoughts-634): the opinion about a raw human flesh eater.
  if(version<634&&o.social&&typeof o.social==='object'){
    const social=o.social as Record<string,unknown>;
    if(Array.isArray(social.memories)&&social.memories.some(m=>(m as {kind?:unknown})?.kind==='ate-raw-human-opinion')){
      social.memories=(social.memories as {kind?:unknown}[]).filter(m=>m?.kind!=='ate-raw-human-opinion');
      if(!(social.memories as unknown[]).length&&Object.keys(social).every(k=>k==='rng'||k==='memories'))delete o.social;
    }
  }
  // Schema 620 (thoughts-audit-620): PyroUsed and the divorce, honeymoon and refused-proposal memories.
  if(version<620&&Array.isArray(o.roomMemories)){o.roomMemories=(o.roomMemories as {kind?:unknown}[]).filter(m=>m?.kind!=='pyro-used');if(!(o.roomMemories as unknown[]).length)delete o.roomMemories;}
  if(version<620&&Array.isArray(o.romanceMemories)){
    const added=['honeymoon-opinion','divorced-opinion','divorced-mood','rejected-proposal-opinion','rejected-proposal-mood','refused-proposal-opinion'];
    o.romanceMemories=(o.romanceMemories as {kind?:unknown}[]).filter(m=>!added.includes(String(m?.kind)));
    if(!(o.romanceMemories as unknown[]).length)delete o.romanceMemories;
  }
  // Schema 626 (slave-trade-626): FreedFromSlavery, the receipts of a bought slave and the slaves of a caravan group.
  // Schema 654 (trader-packs-654): no receipt of a packed building other than a work signed on the map or a telescope.
  if(version<654&&o.trade&&typeof o.trade==='object'&&Array.isArray((o.trade as {recent?:unknown}).recent)){
    type Line={item?:string;kind?:string;quantity:number;packedId?:number;art?:unknown};
    const t=o.trade as {count:number;silverPaid:number;silverReceived:number;forgone:number;bought:Record<string,number>;sold:Record<string,number>;artBought?:Record<string,number>;artSold?:Record<string,number>;recent:{silver:number;forgone:number;lines:Line[]}[]};
    const packed=(r:{lines:Line[]})=>r.lines.some(l=>l.packedId!==undefined&&!l.art&&l.kind!=='telescope');
    const less=(totals:Record<string,number>|undefined,key:string,n:number)=>{if(!totals)return;totals[key]=(totals[key]??0)-n;if(!totals[key])delete totals[key];};
    for(const r of t.recent.filter(packed)){
      t.count--;t.silverPaid-=Math.max(0,r.silver);t.silverReceived-=Math.max(0,-r.silver);t.forgone-=r.forgone;
      for(const l of r.lines)if(l.item)less(l.quantity>0?t.bought:t.sold,l.item,Math.abs(l.quantity));else if(l.kind)less(l.quantity>0?t.artBought:t.artSold,l.kind,1);
    }
    t.recent=t.recent.filter(r=>!packed(r));if(!t.recent.length)delete o.trade;
  }
  if(version<626)delete o.slaveIds626;
  if(version<626&&Array.isArray(o.roomMemories)){o.roomMemories=(o.roomMemories as {kind?:unknown}[]).filter(m=>m?.kind!=='freed-from-slavery');if(!(o.roomMemories as unknown[]).length)delete o.roomMemories;}
  if(version<626&&o.trade&&typeof o.trade==='object'&&Array.isArray((o.trade as {recent?:unknown}).recent)){
    type Line={item?:string;kind?:string;quantity:number;slaveId?:number};
    const t=o.trade as {count:number;silverPaid:number;silverReceived:number;forgone:number;bought:Record<string,number>;sold:Record<string,number>;artBought?:Record<string,number>;artSold?:Record<string,number>;recent:{silver:number;forgone:number;lines:Line[]}[]};
    const bought=(r:{lines:Line[]})=>r.lines.some(l=>l.slaveId!==undefined);
    const less=(totals:Record<string,number>|undefined,key:string,n:number)=>{if(!totals)return;totals[key]=(totals[key]??0)-n;if(!totals[key])delete totals[key];};
    for(const r of t.recent.filter(bought)){
      t.count--;t.silverPaid-=Math.max(0,r.silver);t.silverReceived-=Math.max(0,-r.silver);t.forgone-=r.forgone;
      for(const l of r.lines)if(l.item)less(l.quantity>0?t.bought:t.sold,l.item,Math.abs(l.quantity));else if(l.kind)less(l.quantity>0?t.artBought:t.artSold,l.kind,1);
    }
    t.recent=t.recent.filter(r=>!bought(r));if(!t.recent.length)delete o.trade;
  }
  // Schema 625 (romance-relations-625): CheatedOnMe and CheatedOnMeMood, RescuedRelative and FailedToRescueRelative, the relative of a rescue Site.
  if(version<625)delete o.relative625;
  if(version<625&&Array.isArray(o.romanceMemories)){
    o.romanceMemories=(o.romanceMemories as {kind?:unknown}[]).filter(m=>m?.kind!=='cheated-opinion'&&m?.kind!=='cheated-mood'&&m?.kind!=='rescued-relative-mood'&&m?.kind!=='failed-rescue-relative-mood');
    if(!(o.romanceMemories as unknown[]).length)delete o.romanceMemories;
  }
  // Malicious breaks (malicious-breaks): a jailbreaker's or slaughterer's
  // crisis, with the slaughterer's own slaughter job.
  if(version<SCHEMA_MALICIOUS&&Array.isArray(o.pawns))for(const p of o.pawns as Record<string,unknown>[]){
    const mental=p?.mental as {crisis?:{kind?:unknown}}|undefined,kind=mental?.crisis?.kind;
    if(kind!=='jailbreaker'&&kind!=='slaughterer')continue;
    delete mental!.crisis;p.path=[];
    if(kind==='slaughterer'&&(p.animalHandling as {kind?:unknown}|undefined)?.kind==='slaughter')delete p.animalHandling;
    if(p.state==='moving'||p.state==='working')p.state='idle';
  }
  // Schema 608 (remaining-breaks-state): the corpse obsession and giving up.
  if(version<SCHEMA_REMAINING_BREAKS&&Array.isArray(o.pawns))for(const p of o.pawns as Record<string,unknown>[]){
    const mental=p?.mental as {crisis?:{kind?:unknown}}|undefined,kind=mental?.crisis?.kind;
    if(kind!=='corpse-obsession'&&kind!=='give-up-exit')continue;
    delete mental!.crisis;p.path=[];
    if(p.state==='moving'||p.state==='working')p.state='idle';
  }
  // Schema 574: Pawn_MindState's combat drug and harm clocks.
  if(version<574){delete o.harmAt574;delete o.combatDrugAt574;delete o.combatDrugIngest574;}
  // Schema 580: an imported Core quest's title and text on its Site or trade request.
  if(version<580)delete o.sourceQuest580;
  // Schema 580: the thoughts of Core's implied blood relations, and the fiancé loss (refused before 580).
  if(version<580){
    const died=new Set(IMPLIED_FAMILY_THOUGHTS_580.map(r=>`${r}-died`)),lost=new Set(['fiance-lost',...IMPLIED_FAMILY_THOUGHTS_580.map(r=>`${r}-lost`)]);
    if(Array.isArray(o.familyBereavement)){o.familyBereavement=o.familyBereavement.filter(m=>!died.has(String((m as {kind?:unknown}).kind)));if(!(o.familyBereavement as unknown[]).length)delete o.familyBereavement;}
    if(Array.isArray(o.lostMemories))o.lostMemories=(o.lostMemories as {kind?:unknown}[]).filter(m=>!lost.has(String(m?.kind)));
  }
  // Schema 580: a deep drill's infestation date, its tunnel and assault Lord, the recent drill infestation.
  if(version<580){
    delete o.lastInfestationCore580;delete o.drillSpawned580;
    if(o.spawnedByInfestationThingComp===true)o.spawnedByInfestationThingComp=false;
    if(Array.isArray(o.recent341)){o.recent341=o.recent341.filter(id=>id!=='deep-drill-infestation');if(!(o.recent341 as unknown[]).length)delete o.recent341;}
  }
  // Pawn wealth schema: a colony wealth sample prices the pawns of the player.
  if(version<PAWN_WEALTH_SCHEMA&&typeof o.pawnsKnown==='number'&&Array.isArray(o.unpricedPawnIds)&&typeof o.items==='number'&&typeof o.structures==='number'&&typeof o.floors==='number'){
    o.pawnsKnown=0;o.knownTotal=o.items+o.structures+o.floors+0;o.knownStorytellerWealth=o.items+0+(o.structures+o.floors)*.5;
  }
  // Schema 598: the man in black's trigger (StorytellerComp_Triggered).
  if(version<598)delete o.strangerInBlack;
  // Schema 627: Core's GameEnder, born with the first fall of the colony.
  if(version<627)delete o.gameEnder627;
  // Schema 629: Randy Random's RandomMain comp (the Randy profile itself is refused below 629 by the validator).
  if(version<629)delete o.randyMain629;
  // Schema 597: Core's ship chunk drop: its calendar and chunks in flight, a
  // chunk's explosion wave and the recent incident it records.
  if(version<597){
    if(Array.isArray(o.bombWaves)){o.bombWaves=o.bombWaves.filter(w=>!(w&&typeof w==='object'&&(w as {shipChunkDrop?:unknown}).shipChunkDrop));if(!(o.bombWaves as unknown[]).length)delete o.bombWaves;}
    delete o.shipChunkDrop;
    if(Array.isArray(o.recent341)){o.recent341=o.recent341.filter(id=>id!=='ship-chunk-drop');if(!(o.recent341 as unknown[]).length)delete o.recent341;}
  }
  // Schema 583: an imported PeaceTalks site's own quest title and text.
  if(version<583&&o.kind==='peace-talks'&&typeof o.questTag==='string')delete o.sourceQuest580;
  // Schema 583: KilledMy* social memories about a human killer.
  if(version<583&&typeof o.rng==='number'&&Array.isArray(o.memories))o.memories=(o.memories as {kind?:unknown}[]).filter(m=>!(typeof m?.kind==='string'&&m.kind.startsWith('killed-my-')));
  // Schema 582: a mechanoid's trash job and a raider's grenade throw job.
  if(version<582){
    // A mechanoid's trash job, with the structure melee order it holds (it has
    // no marker: the job names its target) and its recovery on that target.
    const job=o.trash582 as {targetId?:unknown}|undefined;
    const melee=o.melee as {order?:{structure?:unknown;targetId?:unknown}|null;strike?:{structure?:unknown;targetId?:unknown}|null}|undefined;
    if(job&&typeof job==='object'&&melee&&typeof melee==='object'){
      if(melee.order?.structure&&melee.order.targetId===job.targetId)melee.order=null;
      if(melee.strike?.structure&&melee.strike.targetId===job.targetId)melee.strike=null;
      if(!melee.order&&!melee.strike)delete o.melee;
    }
    delete o.trash582;
    const trash=o.trash581 as {act?:unknown;post?:unknown}|undefined;
    if(trash&&typeof trash==='object'&&trash.act==='throw')delete o.trash581;
  }
  // Schema 581: a raider's trash job and the structure melee order it holds.
  if(version<581){
    delete o.trash581;
    const melee=o.melee as {order?:{auto?:unknown}|null;strike?:unknown}|undefined;
    if(melee&&typeof melee==='object'&&melee.order?.auto==='trash581'){if(melee.strike)melee.order=null;else delete o.melee;}
  }
  if(version<NATIVE_STARTING_HUMAN_SCHEMA_496&&typeof o.name==='string'&&typeof o.nativeHuman==='object'&&o.nativeHuman!==null){
    const identity=o.nativeHuman as NativeHumanIdentity256;
    if(identity.startingName496===true){
      const {startingName496:_future,birthLastName506:_futureSurname,...historical}=identity;
      o.nativeHuman=historical;
      o.name=nativeHumanNameLabel256(historical);
    }
  }
  if(version<METAL_KNIFE_SCHEMA_502)for(const key of ['filters','items']){
    const filter=o[key];if(filter&&typeof filter==='object'&&!Array.isArray(filter))for(const item of Object.keys(filter))if(isNewMetalKnife502(item))delete (filter as Record<string,unknown>)[item];
  }
  if(version<METAL_FLAK_HELMET_SCHEMA_503){
    if(Array.isArray(o.allowedItems))o.allowedItems=o.allowedItems.filter(item=>!isNewMetalFlakHelmet503(item));
    for(const key of ['filters','items']){
      const filter=o[key];if(filter&&typeof filter==='object'&&!Array.isArray(filter))for(const item of Object.keys(filter))if(isNewMetalFlakHelmet503(item))delete (filter as Record<string,unknown>)[item];
    }
  }
  if(version<497&&o.smeltFilter)delete o.biocodeFilter497;
  if(version<495&&o.kind==='weapon'&&o.weapon&&typeof o.weapon==='object')delete (o.weapon as Record<string,unknown>).biocode495;
  if(version<457)delete o.organDecay457;
  if(version<458){
    delete o.common458;
    if(Array.isArray(o.deathThoughts))o.deathThoughts=o.deathThoughts.filter(m=>m?.kind!=='colonist-euthanized458'&&m?.kind!=='guest-euthanized458');
  }
  if(version<459)delete o.removePart459;
  if(version<462){delete o.crashedShip462;delete o.crashedShipIncoming462;delete o.shipCrashHistory462;delete o.poisonLeaflessCore462;}
  if(version<462&&o.destroyed&&typeof o.destroyed==='object'){
    const ledger=o.destroyed as {count:number;lost?:object;natural?:Record<string,number>;items?:object;resources?:object};
    if(ledger.natural){
      for(const key of ['defoliator-ship-part','psychic-droner-ship-part']){
        ledger.count-=ledger.natural[key]??0;
        delete ledger.natural[key];
      }
      if(!Object.keys(ledger.natural).length)delete ledger.natural;
      if(ledger.count===0&&!Object.keys(ledger.lost??{}).length&&!ledger.items&&!ledger.resources)delete o.destroyed;
    }
  }
  if(version<463)delete o.herdMigration463;
  if(version<464){delete o.wandererJoins464;delete o.questBirth464;}
  // Schema 604: Core's ransom demand, its local calendar and its letters.
  if(version<604){
    delete o.ransomDemands604;
    const letters=o.letters352 as {stack?:number[];archive?:{id:number;offer?:{kind?:unknown}}[];pinned?:number[]}|undefined;
    if(letters&&typeof letters==='object'&&Array.isArray(letters.archive)){
      const gone=new Set(letters.archive.filter(entry=>entry?.offer?.kind==='ransom').map(entry=>entry.id));
      if(gone.size){
        letters.archive=letters.archive.filter(entry=>!gone.has(entry.id));
        if(Array.isArray(letters.stack))letters.stack=letters.stack.filter(id=>!gone.has(id));
        if(Array.isArray(letters.pinned))letters.pinned=letters.pinned.filter(id=>!gone.has(id));
      }
    }
  }
  if(version<465){delete o.meteorites465;delete o.meteorite465;}
  if(version<466){delete o.surgery466;delete o.operation466;}
  // An actual wild human remains a future identity in old-schema rejection
  // fixtures. Only the new local handling task can be omitted from a draft.
  if(version<470)delete o.wildManTame470;
  if(version<461)delete o.infestation461;
  if(version<460){
    delete o.exciseCarcinoma460;
    // Keep an actual surgery-failure death and its receipt for strict old-reader rejection.
  }
  if(version<456){
    delete o.insectIngredient456;
    if(o.filters&&typeof o.filters==='object'&&'recipe' in o)delete (o.filters as Record<string,unknown>)['megaspider-meat'];
    if(Array.isArray(o.roomMemories))o.roomMemories=o.roomMemories.filter(m=>m?.kind!=='ate-insect-raw'&&m?.kind!=='ate-insect-cooked');
  }
  // The schema 455 ground crop is physical state. Keep it in future-rejection
  // fixtures, while the historical potted flower remains valid in schema 454.
  // Catalogue defaults must be historical. Physical animals, garments, raw
  // piles and jobs stay present so explicit future-owner fixtures still fail.
  if(version<454){
    for(const key of ['allowed','allowedItems','allowedMaterials','items'])if(Array.isArray(o[key]))o[key]=(o[key] as unknown[]).filter(v=>!isFarmAnimalItem454(v));
    for(const key of Object.keys(o))if(isFarmAnimalItem454(key))delete o[key];
  }
  if(version<453)delete o.loadedReset453;
  // Schema 657: a fed wild animal on its way out (season, temperature, chance).
  if(version<657&&'species' in o&&o.exiting&&Number(o.food)>0&&!o.herdMigration463&&o.exitAtCore382===undefined){delete o.exiting;o.path=[];}
  if(version<452){
    delete o.lastMassAnimalInsanityCore452;
    if('species' in o&&o.species!=='thrumbo')delete o.exitAtCore382;
  }
  if(version<EXOTIC_STOCK_CARGO_SCHEMA_450){
    const cargo=(pile:Partial<World['piles'][number]>|null)=>{
      const owner=pile?.owner?.type,orbital=owner==='orbital-ship'||owner==='orbital-cargo';
      return isPsychicLanceStock450(pile?.item)&&(owner==='inventory'||orbital)||orbital&&pile?.item==='elephant-tusk';
    };
    for(const key of ['piles','items','stock'])if(Array.isArray(o[key]))o[key]=o[key].filter(pile=>!cargo(pile));
  }
  // Schema 449 resumes a real bill pickup with compatible cargo. Preserve
  // that active reservation so the historical reader rejects it.
  // Keep World eclipse provenance in historical weather fixtures for strict rejection.
  // Schema 448 accepts the real Corunan hair and beard definitions. Keep those
  // values when relabelling a fixture so a historical reader rejects them.
  // Schema 447 rescue sites hold a real person and gear and may own an
  // active OfferHelp job. Keep both records so an older schema rejects them.
  // Schema 446 retains real sleep groups, bed-viewing tasks, quest tickets
  // and Core cycle seeds for historical rejection. None has a retroactive default.
  // Keep the new pursuit plan and concrete pending reward owners for rejection.
  // MineVein has no default. Keep actual vein designations for historical rejection.
  if(version<436&&o.richExplorerGrant436===true){delete o.richExplorerGrant436;delete o.gunTurrets;}
  // The old forms have neither surface paint nor a species choice in pots.
  if(version<438)delete o.paint438;
  if(version<441)delete o.selectedSpecies;
  if(version<440){
    const later=(kind:unknown)=>kind==='animal-sleeping-box'||kind==='animal-bed';
    if(Array.isArray(o.structures))o.structures=o.structures.filter(s=>!later(s?.kind));
    if(Array.isArray(o.jobs))o.jobs=o.jobs.filter(j=>!later(j?.kind));
    if(Array.isArray(o.packed))o.packed=o.packed.filter(p=>!later(p?.building?.kind));
  }
  if(version<442){
    if(Array.isArray(o.structures))o.structures=o.structures.filter(s=>s?.kind!=='megascreen-television');
    if(Array.isArray(o.packed))o.packed=o.packed.filter(p=>p?.building?.kind!=='megascreen-television');
  }
  // Schema 435 adds no strawberry defaults. Actual strawberry plants, zones,
  // and work are retained so the historical validator rejects the future crop.
  // An actual ground daylily and its zone or work likewise survive relabelling
  // for strict pre-455 rejection. The historical flower pot needs no rewrite.
  if(version<434){
    delete o.lightColor;
    if(Array.isArray(o.structures))o.structures=o.structures.filter(s=>s?.kind!=='flood-light');
    if(Array.isArray(o.jobs))o.jobs=o.jobs.filter(j=>j?.kind!=='flood-light');
    if(Array.isArray(o.packed))o.packed=o.packed.filter(p=>p?.building?.kind!=='flood-light');
  }
  // Future active and queued recipe work is deliberately kept for rejection.
  if(version<433&&Array.isArray(o.bills))o.bills=o.bills.filter(bill=>bill?.recipe!=='smelt-or-destroy');
  if(version<431){
    const haul=o.haul as {partialStorage431?:true}|undefined;
    if(haul?.partialStorage431&&version>=44){
      o.haul=null;o.interruptedCargo=true;o.state='idle';o.path=[];o.planCooldown=0;
      const orders=o.orders as {active?:unknown}|undefined;if(orders?.active==='haul')orders.active=null;
    }
  }
  if(version<421){
    const futureOrbital=(item:unknown)=>item==='orbital-power-beam-targeter'||item==='orbital-bombardment-targeter'||item==='tornado-generator';
    const diseases=o.immuneDiseases as Record<string,unknown>|undefined;
    if(diseases&&Object.hasOwn(diseases,'scaria-infection')){
      delete diseases['scaria-infection'];
      if(!Object.keys(diseases).length)delete o.immuneDiseases;
    }
    if(o.body===undefined)delete o.scaria261;
    delete o.scaria421;
    const manhunter=o.manhunter as {medical417?:true;permanent261?:true}|undefined;
    if(manhunter?.medical417&&manhunter.permanent261)delete o.manhunter;
    delete o['orbital-power-beam-targeter'];
    delete o['orbital-bombardment-targeter'];
    delete o.orbitalBeams421;
    delete o.orbitalBombardments421;
    delete o.tornadoes421;
    delete o['tornado-generator'];
    if(Array.isArray(o.bombWaves)){
      const retained=o.bombWaves.filter(wave=>wave?.orbitalRadius421===undefined);
      if(retained.length)o.bombWaves=retained;else delete o.bombWaves;
    }
    if(Array.isArray(o.podLoadOrders410)){
      const retained=o.podLoadOrders410.filter(line=>line?.kind!=='animal');
      if(retained.length)o.podLoadOrders410=retained;else delete o.podLoadOrders410;
    }
    if((o.animalRescue as {transportPod421?:unknown}|undefined)?.transportPod421===true){
      delete o.animalRescue;
      o.state='idle';
      o.path=[];
    }
    if(Array.isArray(o.piles))o.piles=o.piles.filter(p=>!futureOrbital(p?.item));
    if(Array.isArray(o.items))o.items=o.items.filter(p=>!futureOrbital(p?.item));
    if(Array.isArray(o.allowedItems))o.allowedItems=o.allowedItems.filter(item=>!futureOrbital(item));
    if((o.utilityApparelJob416 as {kind?:string}|undefined)?.kind==='orbital-target-421'){
      delete o.utilityApparelJob416;
      o.state='idle';
    }
  }
  if(version<420){
    const futureFlak=(item:unknown)=>item==='flak-jacket'||item==='unfinished-flak-jacket';
    delete o['flak-jacket'];
    delete o['unfinished-flak-jacket'];
    delete o.animalRng420;
    if(o.immuneDiseases&&typeof o.immuneDiseases==='object'){
      const diseases=o.immuneDiseases as Record<string,unknown>;
      delete diseases['animal-flu'];delete diseases['animal-plague'];
      if(!Object.keys(diseases).length)delete o.immuneDiseases;
    }
    if(Array.isArray(o.piles))o.piles=o.piles.filter(p=>!futureFlak(p?.item));
    if(Array.isArray(o.items))o.items=o.items.filter(p=>!futureFlak(p?.item));
    if(Array.isArray(o.allowedItems))o.allowedItems=o.allowedItems.filter(item=>!futureFlak(item));
    if(Array.isArray(o.bills))o.bills=o.bills.filter(bill=>bill?.recipe!=='make-flak-jacket');
    if((o.cooking as {recipe?:unknown}|undefined)?.recipe==='make-flak-jacket'){o.cooking=null;o.path=[];o.state='idle';}
  }
  if(version<419){
    if(Array.isArray(o.entries))o.entries=o.entries.filter(entry=>!entry?.escapeShip419);
    if(o.revision===1&&Object.hasOwn(o,'contentsKnown')&&Array.isArray(o.animals))o.animals=[];
    if((o.alcohol as {lastDoseTick?:unknown}|undefined)?.lastDoseTick===null)delete o.alcohol;
  }
  if(version<418){
    delete o['death-acidifier'];
    if(Array.isArray(o.piles))o.piles=o.piles.filter(p=>p?.item!=='death-acidifier');
    if(Array.isArray(o.items))o.items=o.items.filter(p=>p?.item!=='death-acidifier');
    if(Array.isArray(o.artificialParts)){
      o.artificialParts=o.artificialParts.filter(p=>p?.kind!=='death-acidifier');
      if(!(o.artificialParts as unknown[]).length)delete o.artificialParts;
    }
    if((o.surgeryRequest as {implant?:unknown}|undefined)?.implant==='death-acidifier')delete o.surgeryRequest;
    if((o.surgery as {implant?:unknown}|undefined)?.implant==='death-acidifier'){delete o.surgery;o.path=[];o.state='idle';}
    const conditions=o.animalAgeConditions as {cases?:{part:unknown}[]}|undefined;
    if(Array.isArray(conditions?.cases))conditions.cases=conditions.cases.filter(c=>c.part!==null);
  }
  if(version<417){
    delete o['resurrector-mech-serum'];
    delete o.resurrection417;
    delete o.revival417;
    if(typeof o.immunity==='number'&&Array.isArray(o.cases))o.cases=o.cases.filter(c=>c?.part!==null);
    if(Array.isArray(o.piles))o.piles=o.piles.filter(p=>p?.item!=='resurrector-mech-serum');
    if((o.utilityApparelJob416 as {kind?:string}|undefined)?.kind==='reload-417'||(o.utilityApparelJob416 as {kind?:string}|undefined)?.kind==='resurrect-417'){
      delete o.utilityApparelJob416;o.path=[];o.state='idle';
    }
    if(o.psychicBerserk417!==undefined){delete o.psychicBerserk417;delete o.ranged;delete o.melee;o.path=[];}
    if((o.manhunter as {psychic417?:boolean}|undefined)?.psychic417||(o.manhunter as {medical417?:boolean}|undefined)?.medical417){
      delete o.manhunter;delete o.strike;o.path=[];o.state='idle';
    }
    const health=o.health as import('../../src/sim/injury-types.ts').MedicalRecord|undefined;
    if(health?.body!==undefined&&health.psychicShockUntil416!==undefined){
      delete health.psychicShockUntil416;
      const state=medicalStatus(health);
      o.state=state==='mobile'?'idle':state;
    }
  }
  if(version<416){
    const future=(item:unknown)=>item==='skull'||isUtilityApparel416(item)||isPackWorkpiece416(item);
    delete o.charges416;delete o.psychicShockUntil416;delete o.smokepopBelt;
    if(o.project==='smokepop-belt')o.project=null;
    if(o.utilityApparelJob416){delete o.utilityApparelJob416;o.path=[];o.state='idle';}
    for(const key of ['allowedItems','allowed'])if(Array.isArray(o[key]))o[key]=o[key].filter(item=>!future(item));
    for(const key of ['items','piles','cargo','inventory'])if(Array.isArray(o[key]))o[key]=o[key].filter(p=>!future((p as {item?:unknown})?.item));
    if(Array.isArray(o.bills))o.bills=o.bills.filter(bill=>!isPackRecipe416((bill as {recipe?:unknown})?.recipe));
    if(o.cooking&&isPackRecipe416((o.cooking as {recipe?:unknown}).recipe)){o.cooking=null;o.path=[];o.state='idle';}
    for(const key of ['filters','items','bought','sold'])if(o[key]&&typeof o[key]==='object'&&!Array.isArray(o[key]))
      for(const item of Object.keys(o[key]))if(future(item))delete (o[key] as Record<string,unknown>)[item];
    for(const item of Object.keys(o))if(future(item))delete o[item];
  }
  if(version<415){
    delete o.animalsReleased415;delete o.petRescues415;
    if(Object.hasOwn(o,'defendMaster415')){delete o.defendMaster415;o.path=[];if(o.state==='moving')o.state='idle';}
    if(Array.isArray(o.pawns)){
      const pawns=o.pawns as World['pawns'];
      const wildlife=o.wildlife as World['wildlife'];
      for(const task of wildlife?.petRescues415??[])if(task.kind==='human'&&task.phase==='carry'){
        const patient=pawns.find(p=>p.id===task.patientId);
        if(patient){patient.motion=null;patient.moveCooldown=0;}
      }
      for(const s of (o.structures??[]) as World['structures']){
        const order=s.rocketSwarm414?.order;
        if(order?.operatorId===undefined||(!order.approach415&&version>=414))continue;
        const operator=pawns.find(p=>p.id===order.operatorId);
        if(operator){operator.path=[];if(operator.state==='moving'||operator.state==='working')operator.state='idle';}
      }
    }
    const swarm=o.rocketSwarm414 as import('../../src/sim/rocket-swarm-414.ts').RocketSwarm414|undefined;
    if(swarm?.order?.approach415)delete swarm.order;
  }
  if(version<414){
    const research=o.research as World['research'];
    const training=o.training as import('../../src/sim/animal-training-state-282.ts').AnimalTrainingState282|undefined;
    if(training&&typeof training==='object'){delete training.release;delete training.rescue;}
    const newBuilding=(kind:unknown)=>kind==='watermill-generator'||kind==='ornate-door'||kind==='rocket-swarm-turret';
    const removingProject=research?.project==='watermill-generator'||research?.project==='rocket-swarm-turret';
    if(research){delete research.watermillGenerator;delete research.rocketSwarmTurret;if(removingProject)research.project=null;}
    const removed=new Set<number>();
    if(Array.isArray(o.structures)){
      o.structures=(o.structures as World['structures']).filter(s=>{
        if(!newBuilding(s.kind))return true;
        removed.add(s.id);return false;
      });
      for(const s of o.structures as World['structures'])if(s.power?.parentId&&removed.has(s.power.parentId)){
        s.power.parentId=null;s.power.on=false;
      }
    }
    if(Array.isArray(o.jobs))o.jobs=(o.jobs as World['jobs']).filter(j=>!newBuilding(j.kind)&&!newBuilding(j.deconstruction?.kind)&&!newBuilding(j.fixBreakdown?.kind)&&!newBuilding(j.flick?.kind)&&!(j.repair&&removed.has(j.repair.structureId)));
    if(Array.isArray(o.projectiles)){
      const projectiles=(o.projectiles as NonNullable<World['projectiles']>).filter(p=>!p.rocketSwarm414);
      if(projectiles.length)o.projectiles=projectiles;else delete o.projectiles;
    }
    if(Array.isArray(o.bombWaves)){
      const waves=(o.bombWaves as NonNullable<World['bombWaves']>).filter(p=>{
        if(p.rocketTurret414)removed.add(p.sourceId);
        return !p.rocketSwarm414&&!p.rocketTurret414;
      });
      if(waves.length)o.bombWaves=waves;else delete o.bombWaves;
    }
    const destroyed=o.destroyed as {lost?:Record<string,number>}|undefined;
    if(destroyed?.lost)delete destroyed.lost.chemfuel;
    for(const p of (Array.isArray(o.pawns)?o.pawns:[]) as World['pawns']){
      const drop=(id:number|null)=>{
        const pile=(o.piles as World['piles']|undefined)?.find(q=>q.id===id);
        if(pile)pile.owner={type:'ground',x:p.x,z:p.z};
      };
      if(p.bombRefuge&&removed.has(p.bombRefuge.sourceId)){delete p.bombRefuge;p.path=[];p.state='idle';}
      if(removingProject&&p.research){delete p.research;p.path=[];p.state='idle';}
      const task=p.animalHandling;
      if(task?.kind==='train'&&(task.trainable==='release'||task.trainable==='rescue')){
        drop(task.carryPileId);delete p.animalHandling;p.path=[];p.state='idle';
      }
      if(p.haul?.destination.type==='fuel'&&removed.has(p.haul.destination.structureId)){
        drop(p.haul.carryPileId);p.haul=null;p.path=[];p.state='idle';if(p.orders.active==='haul')p.orders.active=null;
      }
      if(p.orders)p.orders.queue=p.orders.queue.filter(item=>typeof item==='number'||!('destination'in item)||item.destination.type!=='fuel'||!removed.has(item.destination.structureId));
    }
  }
  if(version<413){
    const newBuilding=(kind:unknown)=>kind==='wall-torch'||kind==='moisture-pump'||kind==='flatscreen-television';
    const research=o.research as World['research'];
    const removingProject=research?.project==='moisture-pump'||research?.project==='flatscreen-television';
    if(research){delete research.moisturePump;delete research.flatscreenTelevision;if(removingProject)research.project=null;}
    if(Array.isArray(o.structures)){
      const torches=new Set((o.structures as World['structures']).filter(s=>s.kind==='wall-torch').map(s=>s.id));
      const screens=new Set((o.structures as World['structures']).filter(s=>s.kind==='flatscreen-television').map(s=>s.id));
      o.structures=(o.structures as World['structures']).filter(s=>!newBuilding(s.kind));
      for(const p of (o.pawns??[]) as World['pawns']){
        if(removingProject&&p.research){delete p.research;p.path=[];p.state='idle';}
        if(p.recreation.task?.activity==='watch-television'&&screens.has(p.recreation.task.buildingId!)){
          p.recreation.task=null;p.path=[];p.state='idle';
        }
        if(p.haul?.destination.type==='fuel'&&torches.has(p.haul.destination.structureId)){
          if(p.haul.carryPileId!==null){
            const pile=(o.piles as World['piles']|undefined)?.find(pile=>pile.id===p.haul?.carryPileId);
            if(pile)pile.owner={type:'ground',x:p.x,z:p.z};
          }
          p.haul=null;p.path=[];p.state='idle';if(p.orders.active==='haul')p.orders.active=null;
        }
        p.orders.queue=p.orders.queue.filter(item=>typeof item==='number'||!('destination'in item)||item.destination.type!=='fuel'||!torches.has(item.destination.structureId));
      }
    }
    if(Array.isArray(o.jobs))o.jobs=(o.jobs as World['jobs']).filter(j=>!newBuilding(j.kind)&&!newBuilding(j.deconstruction?.kind)&&!newBuilding(j.furniture?.kind)&&!newBuilding(j.flick?.kind));
    if(Array.isArray(o.packed))o.packed=(o.packed as World['packed']).filter(p=>!newBuilding(p.building.kind));
    if((o.lastDischarge as {kind?:unknown}|undefined)?.kind==='flatscreen-television')delete o.lastDischarge;
    if(o.bridge===true&&['soil-natural','sand','gravel','ice'].includes(String(o.terrain)))delete o.bridge;
  }
  if(version<412){
    const newTrap=(kind:unknown)=>kind==='ied-emp'||kind==='ied-smoke'||kind==='ied-firefoam'||kind==='ied-antigrain';
    const newCargo=(p:World['piles'][number])=>p.item==='elephant-tusk'||p.item==='reinforced-barrel'&&p.owner.type==='inventory';
    if(Array.isArray(o.piles)){
      const removedCargo=new Set((o.piles as World['piles']).filter(newCargo).map(p=>p.id));
      if(removedCargo.size){
        o.piles=(o.piles as World['piles']).filter(p=>!removedCargo.has(p.id));
        for(const p of (o.pawns??[]) as World['pawns']){
          if(p.equipmentTask&&removedCargo.has(p.equipmentTask.itemId)){delete p.equipmentTask;p.path=[];p.state='idle';}
          if(p.droppedWeaponId!==undefined&&removedCargo.has(p.droppedWeaponId))delete p.droppedWeaponId;
        }
      }
    }
    if(Array.isArray(o.items))o.items=o.items.filter(p=>!p||typeof p!=='object'||!('owner' in p)||!newCargo(p as World['piles'][number]));
    delete o['elephant-tusk'];
    if(Array.isArray(o.injuries))o.injuries=o.injuries.filter(i=>(i as {kind?:unknown}).kind!=='beam-wound');
    if(Array.isArray(o.structures)){
      const scanners=new Set((o.structures as World['structures']).filter(s=>s.kind==='long-range-scanner').map(s=>s.id));
      o.structures=(o.structures as World['structures']).filter(s=>!['marriage-spot','party-spot','long-range-scanner'].includes(s.kind)&&!newTrap(s.kind));
      for(const p of (o.pawns??[]) as World['pawns'])if(p.deepWork&&scanners.has(p.deepWork.structureId)){
        delete p.deepWork;p.path=[];p.state='idle';
      }
    }
    if(Array.isArray(o.jobs))o.jobs=(o.jobs as World['jobs']).filter(j=>j.kind!=='long-range-scanner'&&!newTrap(j.furniture?.kind??j.deconstruction?.kind??j.kind));
    if(Array.isArray(o.packed))o.packed=(o.packed as World['packed']).filter(p=>!newTrap(p.building.kind));
    if(Array.isArray(o.bombWaves))o.bombWaves=o.bombWaves.filter(b=>!(b as {ied357?:{special412?:unknown}}).ied357?.special412);
    if(Array.isArray(o.entries))o.entries=o.entries.filter(e=>!(e as {mineral412?:unknown})?.mineral412);
    if(Array.isArray(o.links))o.links=o.links.filter(l=>(l as {kind?:unknown}).kind!=='fiance');
    if(Array.isArray(o.romanceMemories)){
      o.romanceMemories=o.romanceMemories.filter(m=>!['newlywed','wedding-guest'].includes(String((m as {kind?:unknown}).kind)));
      if(!(o.romanceMemories as unknown[]).length)delete o.romanceMemories;
    }
    if((o.last as {kind?:unknown}|undefined)?.kind==='marriage-proposal')delete o.last;
    if(Array.isArray(o.familyBereavement)){
      o.familyBereavement=o.familyBereavement.filter(m=>(m as {kind?:unknown}).kind!=='fiance-died');
      if(!(o.familyBereavement as unknown[]).length)delete o.familyBereavement;
    }
    const party=o.party292 as World['party292'];
    if(party?.active?.wedding412){
      for(const p of (o.pawns??[]) as World['pawns'])if(p.recreation.task?.activity==='party'){
        p.recreation.task=null;p.path=[];p.state='idle';
      }
      if(party.active.wedding412.priorPartyStartCore===undefined)delete party.lastStartedAtCore;
      else party.lastStartedAtCore=party.active.wedding412.priorPartyStartCore;
      delete party.active;
    }
  }
  if(version<411){
    if(Array.isArray(o.entries))o.entries=o.entries.filter(e=>!(e as {bandit411?:unknown})?.bandit411);
    if(Array.isArray(o.recent)&&o.recent.includes('bandit-camp')){
      o.recent=o.recent.filter(x=>x!=='bandit-camp');o.siteOffers=(o.recent as unknown[]).length;
    }
    const future=(v:unknown)=>v==='techprof-subpersona-core'||v==='healer-mech-serum'||v==='archotech-arm'||v==='archotech-eye'||v==='archotech-leg';
    if(Array.isArray(o.artificialParts)){
      o.artificialParts=o.artificialParts.filter(p=>!future((p as {kind?:unknown}).kind));
      if(!(o.artificialParts as unknown[]).length)delete o.artificialParts;
    }
    if(Array.isArray(o.piles))o.piles=o.piles.filter(p=>!future((p as {item?:unknown}).item));
    if(Array.isArray(o.orderedQueue378))o.orderedQueue378=o.orderedQueue378.filter(c=>(c as {action?:unknown}).action!=='use-artifact411');
    if((o.equipmentTask as {action?:unknown}|undefined)?.action==='use-artifact411'){
      delete o.equipmentTask;
      if(o.orders&&typeof o.orders==='object')(o.orders as {active:unknown}).active=null;
      o.path=[];o.state='idle';
    }
    delete o['techprof-subpersona-core'];delete o['healer-mech-serum'];
    delete o['archotech-arm'];delete o['archotech-eye'];delete o['archotech-leg'];
  }
  if(version<410){
    delete o.podLoadOrders410;delete o.sniperTurret;
    if(o.project==='uranium-slug-turret')o.project=null;
    for(const key of ['structures','jobs','projectiles'])if(Array.isArray(o[key]))
      o[key]=(o[key] as {kind?:string;weaponItem?:string}[]).filter(s=>s.kind!=='uranium-slug-turret'&&s.weaponItem!=='uranium-slug-turret-gun');
    if(Array.isArray(o.podFlights409)){
      o.podFlights409=(o.podFlights409 as {arrival?:{kind?:string}}[]).filter(f=>f.arrival?.kind!=='target410');
      if(!(o.podFlights409 as unknown[]).length)delete o.podFlights409;
    }
    if(o.haul&&typeof o.haul==='object'&&(o.haul as {destination?:{type?:string}}).destination?.type==='transport-pod410')o.haul=null;
  }
  if(version<409){
    delete o.ancientBed409;delete o.podContents409;delete o.podFlights409;delete o.transportPods;
    if(o.project==='transport-pods')o.project=null;
    for(const key of ['structures','jobs'])if(Array.isArray(o[key]))o[key]=(o[key] as {kind?:string}[]).filter(s=>!['transport-pod','pod-launcher','caravan-packing-spot'].includes(s.kind??''));
  }
  if(version<394&&Array.isArray(o.allowed))o.allowed=o.allowed.filter(item=>item!=='chocolate');
  if(version<403&&Array.isArray(o.allowed))o.allowed=o.allowed.filter(item=>typeof item!=='string'||item!=='chicken-meat'&&!item.startsWith('chicken-egg-')&&!item.startsWith('goose-egg-'));
  if(version<408&&Array.isArray(o.allowedItems))o.allowedItems=o.allowedItems.filter(item=>item!=='psychic-foil-helmet');
  if(version<403&&Array.isArray(o.allowedItems))o.allowedItems=o.allowedItems.filter(item=>item!=='wood-war-mask'&&(typeof item!=='string'||!item.startsWith('patchleather-')));
  if(version<403&&Array.isArray(o.allowedMaterials))o.allowedMaterials=o.allowedMaterials.filter(m=>m!=='patchleather');
  if(version<402&&Array.isArray(o.allowedItems))o.allowedItems=o.allowedItems.filter(item=>typeof item!=='string'||!item.endsWith('-war-veil')&&!item.endsWith('-robe'));
  if(version<400&&Array.isArray(o.allowedItems))o.allowedItems=o.allowedItems.filter(item=>typeof item!=='string'||!item.endsWith('-tribal-headdress'));
  if(version<400&&o.filters&&typeof o.filters==='object'&&!Array.isArray(o.filters))delete (o.filters as Record<string,unknown>).neurotrainer;
  if(version<399&&Array.isArray(o.allowedItems))o.allowedItems=o.allowedItems.filter(item=>typeof item!=='string'||!item.endsWith('-hood'));
  if(version<396&&Array.isArray(o.allowedItems))o.allowedItems=o.allowedItems.filter(item=>item!=='shield-belt');
  if(version<395&&'beer' in o&&typeof o.name==='string')delete o.coreDrugs395;
  if(version<397&&o.coreDrugs395&&typeof o.coreDrugs395==='object'){
    const drugs=o.coreDrugs395 as Record<string,unknown>;
    delete drugs['smokeleaf-joint'];delete drugs['psychite-tea'];delete drugs.luciferium;delete drugs['wake-up'];
    if(!Object.keys(drugs).length)delete o.coreDrugs395;
  }
  if(version<394&&Array.isArray(o.allowedItems))o.allowedItems=o.allowedItems.filter(item=>typeof item!=='string'||!item.endsWith('-cloth-mask'));
  if(version<393&&Array.isArray(o.allowedItems))o.allowedItems=o.allowedItems.filter(item=>item!=='marine-armor'&&item!=='marine-helmet');
  if(version<392){delete o.chemicalDesire392;delete o.colonyOptimism392;}
  if(version<383&&Object.hasOwn(o,'beer')&&Object.hasOwn(o,'ambrosia383'))delete o.ambrosia383;
  if(version<383&&Object.hasOwn(o,'activeColor383'))delete o.activeColor383;
  if(version<383){
    if(Array.isArray(o.allowedItems)&&Array.isArray(o.allowedMaterials)){o.allowedItems=o.allowedItems.filter(i=>!isSpecialApparel383(i));o.allowedMaterials=o.allowedMaterials.filter(m=>!isSpecialTextileMaterial383(m));}
    if(typeof o.recipe==='string'&&o.filters&&typeof o.filters==='object'&&!Array.isArray(o.filters))for(const k of Object.keys(o.filters))if(isFutureSpecialTextileItem383(k)||isSpecialTextileMaterial383(k))delete (o.filters as Record<string,unknown>)[k];
    if(o.items&&typeof o.items==='object'&&!Array.isArray(o.items))for(const k of Object.keys(o.items))if(isFutureSpecialTextileItem383(k))delete (o.items as Record<string,unknown>)[k];
  }
  if(version<382&&o.research&&typeof o.research==='object'&&!Array.isArray(o.research)){
    const research=o.research as Record<string,unknown>;delete research.electricity;delete research.passiveCooler;
  }
  // Schema 382 introduces an opt-in dye storage category. A fixture of an
  // older newly created zone/shelf keeps its own flags and no future key.
  if(version<382&&o.filters&&typeof o.filters==='object'&&!Array.isArray(o.filters))delete (o.filters as Record<string,unknown>).dye;
  if(Array.isArray(o.allowed)&&typeof o.name==='string'&&Number.isSafeInteger(o.id))o.allowed=o.allowed.filter(id=>!unavailableEcologyItem(id,version));
  if(version<423&&typeof o.recipe==='string'&&o.filters&&typeof o.filters==='object'&&!Array.isArray(o.filters)){delete (o.filters as Record<string,unknown>)['alphabeaver-meat'];delete (o.filters as Record<string,unknown>)['alphabeaver-corpse'];}
  if(version<422){
    // Human leather did not exist before 422: remove it from every list the
    // historical transport check reads (policies, storage, trade, losses).
    for(const key of ['allowedItems','allowedMaterials'])if(Array.isArray(o[key]))o[key]=(o[key] as unknown[]).filter(i=>!isHumanLeather422(i));
    for(const key of ['items','filters','bought','sold','lost','lostTextiles'])if(o[key]&&typeof o[key]==='object'&&!Array.isArray(o[key]))
      for(const k of Object.keys(o[key] as object))if(isHumanLeather422(k))delete (o[key] as Record<string,unknown>)[k];
    if(typeof o.recipe==='string'&&o.filters&&typeof o.filters==='object'&&!Array.isArray(o.filters))for(const k of Object.keys(o.filters))if(isHumanButcheryItem422(k)||o.recipe==='butcher-creature'&&k==='human-corpse')delete (o.filters as Record<string,unknown>)[k];
  }
  // A custom title can be omitted; a real banishment/departure or queued
  // intent cannot be erased to manufacture a historical save.
  if(version<378&&o.identity378&&typeof o.identity378==='object'&&!Object.hasOwn(o.identity378,'banishedAt'))delete o.identity378;
  // Schema 374: the tainted apparel filter of a policy and the tainted option of a bill's apparel count.
  if(version<374){
    if(Array.isArray(o.allowedItems)&&Object.hasOwn(o,'taintedAllowed374'))delete o.taintedAllowed374;
    if(typeof o.includeEquipped==='boolean'&&Object.hasOwn(o,'includeTainted374'))delete o.includeTainted374;
  }
  // Schema 377: the leading timers and the handler's trail of a lead task.
  // Schema 657: a rope job toward a less crowded pen is an ordinary one before.
  if(version<657&&o.kind==='lead')delete o.balanced657;
  if(version<377&&o.kind==='lead'&&Object.hasOwn(o,'markerId')){delete o.ropeUntil377;delete o.ropeWait377;delete o.trail377;}
  // Schema 360: a pawn's active inspiration.
  if(version<360&&Object.hasOwn(o,'inspiration360'))delete o.inspiration360;
  // Schema 368: the Pyromaniac degree.
  if(version<368&&Array.isArray(o.traits)&&o.traits.every(id=>typeof id==='string')&&o.traits.includes('pyromaniac')){
    const kept=(o.traits as string[]).filter(id=>id!=='pyromaniac');
    if(kept.length)o.traits=kept;else delete o.traits;
  }
  // Schema 362: the three new trait degrees and what they hold.
  if(version<362){
    if(Array.isArray(o.traits)&&o.traits.every(id=>typeof id==='string')&&o.traits.some(id=>TRAIT_LINK_IDS_362.includes(id as string))){
      const kept=(o.traits as string[]).filter(id=>!TRAIT_LINK_IDS_362.includes(id));
      if(kept.length)o.traits=kept;else delete o.traits;
    }
    if(Object.hasOwn(o,'indoors362'))delete o.indoors362;
    if(Object.hasOwn(o,'wimp362'))delete o.wimp362;
    if(Object.hasOwn(o,'notMood362'))delete o.notMood362;
  }  // Schema 361: the Core trait set; an older save holds only the nine old ids.
  if(version<361&&Array.isArray(o.traits)&&o.traits.every(id=>typeof id==='string')){
    const kept=(o.traits as string[]).filter(id=>(LEGACY_TRAIT_IDS as readonly string[]).includes(id));
    if(kept.length)o.traits=kept;else delete o.traits;
  }
  // Faction leaders and departed visitors held no traits at all before 361.
  if(version<361&&o.pawn&&typeof o.pawn==='object'&&(Object.hasOwn(o,'factionId')&&Object.hasOwn(o,'clock')||Object.hasOwn(o,'group')&&Object.hasOwn(o,'tick')&&Object.hasOwn(o,'items')))delete (o.pawn as Record<string,unknown>).traits;
  if(version<358){
    if(Array.isArray(o.allowedItems)&&Array.isArray(o.allowedMaterials)){o.allowedItems=(o.allowedItems as unknown[]).filter(i=>!isDevilstrandItem358(i));o.allowedMaterials=(o.allowedMaterials as unknown[]).filter(m=>m!=='devilstrand');}
    if(typeof o.recipe==='string'&&o.filters&&typeof o.filters==='object'&&!Array.isArray(o.filters))for(const k of Object.keys(o.filters))if(isDevilstrandItem358(k))delete (o.filters as Record<string,unknown>)[k];
  }
  if(version<353){
    if(Array.isArray(o.allowedItems)&&Array.isArray(o.allowedMaterials))o.allowedItems=(o.allowedItems as unknown[]).filter(i=>!isHatItem353(i));
    if(typeof o.recipe==='string'&&o.filters&&typeof o.filters==='object'&&!Array.isArray(o.filters))for(const k of Object.keys(o.filters))if(isCookingAnimalProduct353(k)||isHatItem353(k))delete (o.filters as Record<string,unknown>)[k];
  }
  if(version<312&&Array.isArray(o.allowedItems)&&Array.isArray(o.allowedMaterials)){
    o.allowedItems=(o.allowedItems as unknown[]).filter(i=>!isGarmentItem312(i)&&(version>=308||!isTextileApparelItem308(i)));
    if(version<308)o.allowedMaterials=(o.allowedMaterials as unknown[]).filter(m=>!isTextileMaterial308(m));
  }
  if(version<332&&o.profile==='cassandra-visitors-v1'&&Object.hasOwn(o,'caravan332'))delete o.caravan332;
  if(version<341&&(o.profile==='cassandra-misc-v1'||o.profile==='cassandra-world-v1')&&Object.hasOwn(o,'recent341'))delete o.recent341;
  if(version<350){
    if(Array.isArray(o.roomMemories)){o.roomMemories=(o.roomMemories as {kind?:unknown}[]).filter(m=>!MOOD_POOL_KINDS_350.includes(String(m?.kind)));if(!(o.roomMemories as unknown[]).length)delete o.roomMemories;}
    const social=o.social as Record<string,unknown>|undefined;
    if(social&&typeof social==='object'&&Array.isArray(social.memories)){
      social.memories=(social.memories as {kind?:unknown}[]).filter(m=>m?.kind!=='rescued-me');
      if(!(social.memories as unknown[]).length&&Object.keys(social).every(k=>k==='rng'||k==='memories'))delete o.social;
    }
    if(o.revision===1&&typeof o.nextMoveOrderIsWait==='boolean')delete o.nuzzle350;
    if(o.profile==='cassandra-misc-v1')for(const k of ['psychicDrones350','psychicSoothes350','lastPsychicDrone350','lastPsychicSoothe350','psychic350'])delete o[k];
  }
  // Schema 370: a Core backstory pair (an older person keeps no recorded past).
  if(version<370&&o.background&&typeof o.background==='object'&&isCoreBackstoryId370((o.background as Record<string,unknown>).childhood))delete o.background;
  // Schema 359: the outdoors need of colonists and prisoners.
  if(version<359&&Object.hasOwn(o,'outdoors359'))delete o.outdoors359;
  // Schema 345: the room size need of colonists and prisoners.
  if(version<345&&Object.hasOwn(o,'roomSize345'))delete o.roomSize345;
  if(version<343){
    if(Array.isArray(o.lostMemories))o.lostMemories=(o.lostMemories as {kind?:unknown}[]).filter(m=>m?.kind!=='new-colony-start343');
    if(Array.isArray(o.roomMemories)){o.roomMemories=(o.roomMemories as {kind?:unknown}[]).filter(m=>!FIRST_DAYS_KINDS_343.includes(String(m?.kind)));if(!(o.roomMemories as unknown[]).length)delete o.roomMemories;}
    const social=o.social as Record<string,unknown>|undefined;
    if(social&&typeof social==='object'&&Array.isArray(social.memories)){
      social.memories=(social.memories as {kind?:unknown}[]).filter(m=>m?.kind!=='crashed-together');
      if(!(social.memories as unknown[]).length&&Object.keys(social).every(k=>k==='rng'||k==='memories'))delete o.social;
    }
  }
  // Schema 605: the person of a carried human corpse eaten on the road.
  if(version<605)delete o.corpseEaten605;
  // Schema 606: the numerical name of an animal joining the colony, and a bond
  // formed in play (its human had no obedience receipt before).
  if(version<606&&o.startingPet&&typeof o.startingPet==='object'){
    const pet=o.startingPet as Record<string,unknown>;
    if(pet.numerical===true)delete o.startingPet;
    else if(pet.bondedPawnId!==undefined&&pet.obedience===undefined)delete pet.bondedPawnId;
  }
  // Schema 607: the named regions of the planet.
  if(version<607&&o.revision===3&&o.geography&&typeof o.geography==='object')delete (o.geography as Record<string,unknown>).features;
  for(const v of Object.values(o))if(v&&typeof v==='object')strip(v,version);
}
/** What any old save of `current` becomes once migrated: the content a later
 * schema gives only at creation is absent (schema 343: the CrashedTogether
 * opinions and NewColonyOptimism of a new Crashlanded colony). */
export const asMigratedCurrent=(current:string):string=>serializeWorld(deserializeWorld(asOldSchema(current,342)));
/** What a pre-353 save of `current` becomes once migrated: a new game's
 * apparel policies also allow the schema 353 hats, which an older save cannot
 * hold and the number-only migration does not add. */
export const asMigratedFrom352=(current:string):string=>serializeWorld(deserializeWorld(asOldSchema(current,352)));
/** Same for a pre-358 save: a new game's policies and tailoring bills also
 * allow devilstrand, which the number-only migration does not add. */
export const asMigratedFrom357=(current:string):string=>serializeWorld(deserializeWorld(asOldSchema(current,357)));
/** Same as asOldSchema on a parsed save or an in-memory world (mutated). */
export function stripFutureContent(value:unknown,version:number):void {
  // Schema 582: a mechanoid's strike recovery on a trashed (non-barrier)
  // building outlives its job; no mechanoid strikes one below 582.
  if(version<582&&value&&typeof value==='object'&&!Array.isArray(value)){
    const world=value as World;
    if(Array.isArray(world.mechanoids)&&Array.isArray(world.structures))for(const m of world.mechanoids){
      const strike=m.melee?.strike;if(!strike?.structure)continue;
      const s=world.structures.find(t=>t.id===strike.targetId);
      if(s&&!isBarrier(s)){m.melee!.strike=null;if(!m.melee!.order)delete m.melee;}
    }
  }
  if(version<CONCURRENT_PARTNER_VERSION&&value&&typeof value==='object'&&!Array.isArray(value)){
    const world=value as World;
    if(world.relationships?.links.length&&Array.isArray(world.pawns)&&Array.isArray(world.structures)){
      const {people,pawnOwners}=captureHumanOwners({...world,schemaVersion:SCHEMA_VERSION}),occupied=new Set<number>();
      world.relationships.links=world.relationships.links.filter(link=>{
        if(link.kind!=='lover'&&link.kind!=='fiance'&&link.kind!=='spouse')return true;
        if(!isLivingRelationshipPerson(people.get(link.aId))||!isLivingRelationshipPerson(people.get(link.bId)))return true;
        if(occupied.has(link.aId)||occupied.has(link.bId))return false;
        occupied.add(link.aId);occupied.add(link.bId);return true;
      });
      const pair=(a:number,b:number)=>`${Math.min(a,b)}:${Math.max(a,b)}`;
      const allowed=new Set(world.relationships.links.filter(link=>link.kind==='lover'||link.kind==='spouse').map(link=>pair(link.aId,link.bId)));
      for(const row of pawnOwners){
        const pawn=row.pawn,task=pawn?.coupleTask285;
        if(pawn&&task&&!allowed.has(pair(pawn.id,task.otherId))){delete pawn.coupleTask285;pawn.path=[];pawn.state='idle';}
      }
    }
  }
  // Schema 626: the slaves of a slaver caravan (members of the group, with their people and goods) do not exist.
  if(version<626&&value&&typeof value==='object'&&!Array.isArray(value)){
    const world=value as World,groups=world.visitors?.groups;
    if(Array.isArray(groups)&&Array.isArray(world.pawns)){
      const slaves=new Set<number>();
      for(const g of groups){for(const id of g.slaveIds626??[])slaves.add(id);delete g.slaveIds626;}
      if(slaves.size){
        for(const g of groups){g.members=g.members.filter(id=>!slaves.has(id));if(g.lord389?.lostMembers){g.lord389.lostMembers=g.lord389.lostMembers.filter(id=>!slaves.has(id));if(!g.lord389.lostMembers.length)delete g.lord389.lostMembers;}}
        world.pawns=world.pawns.filter(p=>!slaves.has(p.id));
        world.piles=world.piles.filter(i=>!('pawnId' in i.owner&&slaves.has(i.owner.pawnId)));
      }
    }
  }
  // Schema 631: the prisoners sold to a caravan and taken along (members of the group, with their goods) do not exist.
  if(version<631&&value&&typeof value==='object'&&!Array.isArray(value)){
    const world=value as World,groups=world.visitors?.groups;
    if(Array.isArray(groups)&&Array.isArray(world.pawns)){
      const sold=new Set<number>();
      for(const g of groups){for(const id of g.soldIds631??[])sold.add(id);delete g.soldIds631;}
      if(sold.size){
        for(const g of groups){g.members=g.members.filter(id=>!sold.has(id));if(g.lord389?.lostMembers){g.lord389.lostMembers=g.lord389.lostMembers.filter(id=>!sold.has(id));if(!g.lord389.lostMembers.length)delete g.lord389.lostMembers;}}
        world.pawns=world.pawns.filter(p=>!sold.has(p.id));
        world.piles=world.piles.filter(i=>!('pawnId' in i.owner&&sold.has(i.owner.pawnId)));
      }
    }
  }
  // Schema 654 (trader-packs-654): no ship holds a packed building; a capsule that carries only them does not exist.
  if(version<654&&value&&typeof value==='object'&&!Array.isArray(value)){
    const world=value as World,state=world.orbital;
    if(state&&Array.isArray(state.ships)&&Array.isArray(state.pending)&&Array.isArray(world.piles)){
      for(const ship of state.ships)delete ship.packs654;
      const cargo=new Set(world.piles.flatMap(p=>p.owner.type==='orbital-cargo'?[p.owner.deliveryId]:[]));
      state.pending=state.pending.filter(d=>{const packed=!!d.packs654;delete d.packs654;return !packed||!!d.pawns639||cargo.has(d.id);});
    }
  }
  // Schema 639 (orbital-pawns-639): no ship sells a person or an animal; a capsule that carries only them does not exist.
  if(version<639&&value&&typeof value==='object'&&!Array.isArray(value)){
    const world=value as World,state=world.orbital;
    if(state&&Array.isArray(state.ships)&&Array.isArray(state.pending)&&Array.isArray(world.piles)){
      for(const ship of state.ships)delete ship.pawns639;
      const cargo=new Set(world.piles.flatMap(p=>p.owner.type==='orbital-cargo'?[p.owner.deliveryId]:[]));
      state.pending=state.pending.filter(d=>{const peopled=!!d.pawns639;delete d.pawns639;return !peopled||cargo.has(d.id);});
    }
  }
  // Schema 631: a combat supplier carries no melee weapon (orbital-melee-631), in its stock or in a delivery.
  if(version<631&&value&&typeof value==='object'&&!Array.isArray(value)){
    const world=value as World,state=world.orbital;
    if(state&&Array.isArray(world.piles)){
      const badDeliveries=new Set<number>();
      for(const p of world.piles)if(p.owner.type==='orbital-cargo'&&isOrbitalMelee631(p.item))badDeliveries.add(p.owner.deliveryId);
      state.pending=(state.pending??[]).filter(d=>!badDeliveries.has(d.id));
      world.piles=world.piles.filter(p=>!(p.owner.type==='orbital-ship'&&isOrbitalMelee631(p.item))&&!(p.owner.type==='orbital-cargo'&&badDeliveries.has(p.owner.deliveryId)));
    }
  }
  // Schema 626: the orbital combat suppliers and slave ships do not exist, nor do their guns, armour, shells and barrels in a delivery.
  if(version<626&&value&&typeof value==='object'&&!Array.isArray(value)){
    const world=value as World,state=world.orbital;
    if(state&&Array.isArray(state.ships)&&Array.isArray(world.piles)){
      const gone=new Set(state.ships.filter(s=>s.kind==='combat'||s.kind==='pirate').map(s=>s.id));
      state.ships=state.ships.filter(s=>!gone.has(s.id));
      const known=(item:string)=>orbitalMayHold338('bulk',item as never,625)||orbitalMayHold338('exotic',item as never,625);
      const badDeliveries=new Set<number>();
      for(const p of world.piles)if(p.owner.type==='orbital-cargo'&&!known(p.item))badDeliveries.add(p.owner.deliveryId);
      if(Array.isArray(state.pending))for(const d of state.pending)if(gone.has(d.shipId))badDeliveries.add(d.id);
      state.pending=(state.pending??[]).filter(d=>!badDeliveries.has(d.id));
      world.piles=world.piles.filter(p=>!(p.owner.type==='orbital-ship'&&gone.has(p.owner.shipId))&&!(p.owner.type==='orbital-cargo'&&badDeliveries.has(p.owner.deliveryId)));
    }
  }
  if(version<344&&value&&typeof value==='object'&&!Array.isArray(value))delete (value as Record<string,unknown>).simpleWorkTab344;
  // Schema 578: the campaign's automatic home area setting (absent: on).
  if(version<578&&value&&typeof value==='object'&&!Array.isArray(value))delete (value as Record<string,unknown>).autoHomeOff578;
  // Schema 653: the campaign's combat log, and what an interaction keeps of an animal or of a gender.
  if(version<653&&value&&typeof value==='object'&&!Array.isArray(value)){
    delete (value as Record<string,unknown>).battleLog653;
    const log=(value as {history407?:{playLog?:Record<string,unknown>[]}}).history407?.playLog;
    if(Array.isArray(log))for(const entry of log){delete entry.initiator653;delete entry.recipient653;}
  }
  // Schema 655: the player's own scenario, the state it left on the colony's map, its stamp.
  if(version<655&&value&&typeof value==='object'&&!Array.isArray(value)){
    const w=value as {gameProfile?:Record<string,unknown>;miscIncidents?:Record<string,unknown>;scenario?:{id?:unknown};bombWaves?:{scenarioDeath655?:unknown}[]};
    if(w.gameProfile&&typeof w.gameProfile==='object')delete w.gameProfile.scenario655;
    if(Array.isArray(w.bombWaves)){w.bombWaves=w.bombWaves.filter(wave=>!wave?.scenarioDeath655);if(!w.bombWaves.length)delete w.bombWaves;}
    if(w.miscIncidents&&typeof w.miscIncidents==='object')delete w.miscIncidents.scenario655;
    if(w.scenario?.id==='custom')w.scenario.id='crashlanded';
  }
  // Schema 656: the campaign's automatic rebuild setting (absent: off).
  if(version<656&&value&&typeof value==='object'&&!Array.isArray(value))delete (value as Record<string,unknown>).autoRebuild656;
  // Schema 657: the names given by the player (absent: none).
  if(version<657&&value&&typeof value==='object'&&!Array.isArray(value))delete (value as Record<string,unknown>).names657;
  // Schema 660: the default care of each group (absent: Core's own).
  if(version<660&&value&&typeof value==='object'&&!Array.isArray(value))delete (value as Record<string,unknown>).medicalDefaults660;
  if(version<659&&value&&typeof value==='object'&&!Array.isArray(value))delete (value as Record<string,unknown>).notices659;
  // Schema 607: the campaign's region names display setting (absent: shown).
  if(version<607&&value&&typeof value==='object'&&!Array.isArray(value))delete (value as Record<string,unknown>).worldFeaturesHidden607;
  // Schema 352: the campaign's letters, their stack and archive.
  if(version<352&&value&&typeof value==='object'&&!Array.isArray(value))delete (value as Record<string,unknown>).letters352;
  // Schema 349: the lessons' record of a tutorial game.
  if(version<349&&value&&typeof value==='object'&&!Array.isArray(value)){const tutorial=((value as Record<string,{tutorial347?:Record<string,unknown>}>).gameProfile)?.tutorial347;if(tutorial)delete tutorial.lessons349;}
  // The same domain walk includes future local services and catalogue defaults.
  if(version<SCHEMA_VERSION)strip(value,version);
}

/** A current save renumbered to an older schema still lists human leather
 * (schema 422) in its default filters and policies, and the historical
 * textile check rejects it before any later rule. Drop just that material so
 * a rejection test reaches the rule it actually checks. */
export function withoutHumanLeather422(json:string):string {
  const visit=(value:unknown):unknown=>{
    if(Array.isArray(value))return value.filter(v=>!isHumanLeather422(v)).map(visit);
    if(!value||typeof value!=='object')return value;
    const o=value as Record<string,unknown>;
    for(const key of Object.keys(o)){if(isHumanLeather422(key))delete o[key];else o[key]=visit(o[key]);}
    return o;
  };
  return JSON.stringify(visit(JSON.parse(json)));
}

/** Bytes emitted by a released historical engine. Leave the received fields
 * intact so the real historical validator and migration see the same input. */
export function readHistoricalSave(file:URL):string {
  const contents=readFileSync(file);
  return (file.pathname.endsWith('.gz')?gunzipSync(contents):contents).toString('utf8');
}

/** The reference for a number-only migration step from `version`: the same
 * content saved one schema later, then migrated like the old one. Comparing a
 * migrated `version` save with it checks that the step `version`→`version+1`
 * changes only the number, while later steps (308 and 312 extend apparel
 * policies, for example) apply to both alike. Comparing with `current` itself
 * no longer works: a new game holds more than an old save gains by migration
 * (352 letters, 353 hats and 358 devilstrand in new apparel policies). */
export function asNumberOnly(current:string,version:number):string {
  return serializeWorld(deserializeWorld(asOldSchema(current,version+1)));
}
/** Use this for already historical data when testing only another version's admission. */
export function withHistoricalVersion(old:Record<string,unknown>,version:number):string {
  return JSON.stringify({...old,schemaVersion:version});
}
/** The same reference for a parsed old save already relabelled and stripped. */
export function numberOnlyWorld(old:Record<string,unknown>):World {
  return deserializeWorld(withHistoricalVersion(old,Number(old.schemaVersion)+1));
}

/** Explicit test-only historical projection. Ordinary asOldSchema preserves
 * a recorded forced utility loss so the old validator can refuse it. A fixture
 * exercising a different old rule may deliberately remove only this content. */
export function withoutForcedUtilityLoss473(json:string):string {
  const visit=(value:unknown):void=>{
    if(!value||typeof value!=='object')return;
    if(Array.isArray(value)){for(const entry of value)visit(entry);return;}
    const row=value as Record<string,unknown>;
    if(Array.isArray(row.injuries)&&Array.isArray(row.missing)&&Number.isSafeInteger(row.nextInjuryId))
      row.missing=row.missing.filter(part=>!part||typeof part!=='object'||(part as {part?:unknown}).part!=='waist');
    for(const child of Object.values(row))visit(child);
  };
  const value=JSON.parse(json);visit(value);return JSON.stringify(value);
}

/** Project an undamaged test fixture through the original steel conversion. */
export function withoutFurnitureMetals474(json:string):string {
  const raw=JSON.parse(json) as unknown;
  const visit=(value:unknown):void=>{
    if(!value||typeof value!=='object')return;
    if(Array.isArray(value)){for(const entry of value)visit(entry);return;}
    const record=value as Record<string,unknown>;
    if(expandedFurnitureMetal474(record.kind,record.material)){
      if(record.damage!==undefined||record.frameDamage!==undefined)throw Error('Historical metal furniture requires an undamaged prepared fixture');
      record.material='steel';
    }
    for(const entry of Object.values(record))visit(entry);
  };
  visit(raw);return JSON.stringify(raw);
}

/** Return an undamaged and undelivered leisure fixture to its historical Stuff. */
export function withoutLeisureFurnitureMetals(json:string):string {
  const raw=JSON.parse(json) as unknown;
  const visit=(value:unknown):void=>{
    if(!value||typeof value!=='object')return;
    if(Array.isArray(value)){for(const entry of value)visit(entry);return;}
    const record=value as Record<string,unknown>;
    if(expandedLeisureFurnitureMetal(record.kind,record.material)){
      if(record.damage!==undefined||record.frameDamage!==undefined||record.construction==='frame')
        throw Error('Historical leisure metal requires a prepared undamaged fixture');
      record.material='steel';
    }
    for(const entry of Object.values(record))visit(entry);
  };
  visit(raw);return JSON.stringify(raw);
}

/** Explicit prepared-fixture projection only. asOldSchema itself retains a
 * new source pickup so a historical validator can refuse the future state. */
export function withoutUnlocatedSurgery475(json:string):string {
 const raw=JSON.parse(json) as unknown;
 const visit=(value:unknown):void=>{
  if(!value||typeof value!=='object')return;
  if(Array.isArray(value)){for(const entry of value)visit(entry);return;}
  const row=value as Record<string,unknown>,task=row.surgery;
  if(task&&typeof task==='object'&&!Array.isArray(task)&&!Object.hasOwn(task,'spot')&&!Object.hasOwn(task,'bedId')){
   const pickup=task as Record<string,unknown>,medicine=pickup.medicine as Record<string,unknown>|undefined;
   if(pickup.phase!=='pickup'||pickup.progress!==0||pickup.workCore!==0||!medicine||medicine.carryPileId!==null||medicine.quantity!==1
    ||!['anesthetize','euthanize'].includes(String(pickup.common458))&&pickup.removePart459!==true
    ||Object.keys(pickup).some(k=>!['patientId','part','phase','medicine','progress','workCore','common458','removePart459'].includes(k)))throw Error('Historical surgery projection requires a prepared unlocated single-dose pickup');
   delete row.surgery;row.path=[];row.state='idle';row.moveCooldown=0;row.planCooldown=0;delete row.motion;
  }
  for(const entry of Object.values(row))visit(entry);
 };
 visit(raw);return JSON.stringify(raw);
}

/** The ordinary pre-Smart raid has the same existing people and receipts.
 * Project only the future decision authority at the old test boundary. */
export function withoutSmartRaid477(json:string):string {
 const raw=JSON.parse(json) as unknown;
 function visit(value:unknown):void {
  if(!value||typeof value!=='object')return;
  if(Array.isArray(value)){for(const entry of value)visit(entry);return;}
  const row=value as Record<string,unknown>;
  if(Object.hasOwn(row,'smart477')){
   if(row.smart477!==true||!Array.isArray(row.members)||row.stage330!==undefined)throw Error('Historical raid projection requires the Smart Lord');
   delete row.smart477;
  }
  for(const entry of Object.values(row))visit(entry);
 }
 visit(raw);return JSON.stringify(raw);
}

/** Retire only a prepared operating job whose source stack is larger than one dose. */
/** Schema 660: a medical or prison double bed becomes a civil one again, and
 * whoever used it or was carried there stops. */
function withoutDoubleBedRoles660(world:Record<string,unknown>):void {
 type Row=Record<string,unknown>;
 const rows=[...world.structures as Row[],...((world.packed as {building:Row}[]|undefined)??[]).map(p=>p.building)],ids=new Set<unknown>();
 for(const bed of rows)if(/^(double-|royal-bed)/.test(String(bed?.kind))&&(bed.medical||bed.prisoner)){delete bed.medical;delete bed.prisoner;ids.add(bed.id);}
 if(!ids.size)return;
 for(const p of world.pawns as Row[]){
  if(ids.has(p.bedId)){p.bedId=null;delete p.bedSlot;}
  if(ids.has((p.mapBed as Row|undefined)?.bedId))delete p.mapBed;
  if(ids.has((p.rescue as Row|undefined)?.bedId)){delete p.rescue;p.path=[];p.state='idle';(p.orders as Row).active=null;}
  if(ids.has((p.need as Row|undefined)?.bedId)){p.need=null;p.path=[];delete p.medicalSleep;if(p.state!=='downed')p.state='idle';}
 }
}
export function withoutSurgerySourceStack478(json:string):string {
 const raw=JSON.parse(json) as unknown;
 const visit=(value:unknown):void=>{
  if(!value||typeof value!=='object')return;
  if(Array.isArray(value)){for(const entry of value)visit(entry);return;}
  const row=value as Record<string,unknown>;
  if(Array.isArray(row.pawns)&&Array.isArray(row.piles)){
   const sources=new Set(row.piles.filter(p=>p.kind==='medicine'&&p.owner?.type==='ground'&&p.quantity>1).map(p=>p.id));
   for(const p of row.pawns){
    const task=p.surgery;
    if(!task||Object.hasOwn(task,'spot')||Object.hasOwn(task,'bedId')||!sources.has(task.medicine?.sourcePileId))continue;
    const prepared=JSON.stringify(p);
    const retired=task.touch476===true?withoutSurgeryTouch476(prepared):withoutUnlocatedSurgery475(prepared);
    const projection=JSON.parse(retired);
    delete p.surgery;delete p.motion;
    Object.assign(p,projection);
   }
  }
  for(const entry of Object.values(row))visit(entry);
 };
 visit(raw);return JSON.stringify(raw);
}

function withoutPodGroups658(row:Record<string,unknown>):void {
  // TimedDetectionRaids of the attacked settlements and the quest sites, and SetNotifiedSilently.
  const pressure=row.campPressure as {notifyAtCore?:unknown;alert?:unknown}|undefined;
  if(pressure&&(row.kind==='foreign-settlement'||row.kind==='quest-site'))delete row.campPressure;
  else if(pressure?.notifyAtCore===null)pressure.alert=true;
 for(const key of ['podGroup658','autoPod658','pods658','drop658','mode658','trade658'])delete row[key];
 if(row.kind==='give658'){row.kind='caravan';delete row.groupId;}
 // A carrier emptied by a helper, and the animals alone that wait for one.
 if((row.haul as Record<string,unknown>|null|undefined)?.unload658!==undefined){row.haul=null;row.path=[];row.state='idle';delete row.motion;row.moveCooldown=0;}
 if(Array.isArray(row.groups))row.groups=row.groups.filter(g=>!(g?.state?.phase==='unloading'&&g.state.memberIds?.length===0));
 if((row.rescue as Record<string,unknown>|undefined)?.load658!==undefined){delete row.rescue;row.path=[];row.state='idle';delete row.motion;row.moveCooldown=0;}
 if(Array.isArray(row.podLoadOrders410)){
  const seen=new Set<string>();
  row.podLoadOrders410=row.podLoadOrders410.filter(o=>{const key=`${o.kind}:${o.id}`;if(seen.has(key))return false;seen.add(key);return true;}).slice(0,256);
 }
}
/** A Touch contract cannot be relabelled as the old OnCell contract. Retire
 * only this prepared future task, keeping its actual ground dose and intent. */
export function withoutSurgeryTouch476(json:string):string {
 const raw=JSON.parse(json) as unknown;
 const visit=(value:unknown):void=>{
  if(!value||typeof value!=='object')return;
  if(Array.isArray(value)){for(const entry of value)visit(entry);return;}
  const row=value as Record<string,unknown>,task=row.surgery;
  if(task&&typeof task==='object'&&!Array.isArray(task)&&Object.hasOwn(task,'touch476')){
   const pickup={...task} as Record<string,unknown>;
   if(pickup.touch476!==true||Object.hasOwn(pickup,'spot')||Object.hasOwn(pickup,'bedId'))throw Error('Historical Touch projection requires the actual resolved unlocated Touch contract');
   delete pickup.touch476;
   withoutUnlocatedSurgery475(JSON.stringify({surgery:pickup}));
   delete row.surgery;row.path=[];row.state='idle';row.moveCooldown=0;row.planCooldown=0;delete row.motion;
  }
  for(const entry of Object.values(row))visit(entry);
 };
 visit(raw);return JSON.stringify(raw);
}

/** A fixture played at the current schema, aged before 545: no pawn had
 * walked under the clamor rule yet, so its two step fields did not exist. */
export function withoutSleepClamor545(json:string):string {
 const raw=JSON.parse(json) as unknown;
 function visit(value:unknown):void {
  if(!value||typeof value!=='object')return;
  if(Array.isArray(value)){for(const entry of value)visit(entry);return;}
  const row=value as Record<string,unknown>;
  delete row.stepsUntilClamor545;delete row.lastSleepClamorCore545;
  for(const entry of Object.values(row))visit(entry);
 }
 visit(raw);return JSON.stringify(raw);
}
