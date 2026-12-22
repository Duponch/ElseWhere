import { orbitalKindShort626 } from '../sim/orbital-arms-626.ts';
import {adjustedCount} from './native-quantity';
import type { NativeControl, NativeGesture, NativePage, NativeRow, NativeUiState } from './native-contract';
import {personalOrderCommands378} from '../ui/order-queue-378';
import type { Cell, Command, MaterialPile, Pawn, Structure, World } from '../sim/types';
import {groupPackedMassGrams258} from '../sim/group-freight-mass-258';
import {travelPackLabel256} from '../ui/group-travel-readers-256';
import {packedBuildingDetail654} from './native-post-extras-654';
import {hasBuildingCard} from './native-stat-card';
import type { TradeLine } from '../sim/trade-state';
import { isColonist } from '../sim/affiliation';
import { registeredMapId } from '../sim/world-map-context';
import { visitorMayTrade, visitorMerchantLabel } from '../sim/visitors';
import { negotiatorRefusal, tradingAtContact } from '../sim/trade-contact';
import { tradeGoods, quoteTrade } from '../sim/trade-goods';
import { giftFaction645, quoteTradeGift645 } from '../sim/trade-gift-645';
import { orbitalAtContact, orbitalTradeGoods, orbitalTradeReason, quoteOrbitalTrade } from '../sim/orbital-rules';
import { tradeImprovement } from '../sim/trade-negotiator';
import { tradePriceInspirationOffset360 } from '../sim/inspirations-360';
import { ITEM_DEFINITIONS } from '../sim/items';
import { weaponLabel,QUALITY_LABELS } from '../sim/equipment-rules';
import { apparelHitPointsMaximum525, apparelLabel } from '../sim/apparel-rules';
import { isSculptureMaterial, sculptureMaxHitPoints } from '../sim/furniture-stats';
import {NATIVE_MESSAGE,NATIVE_TRADE} from './native-dialog-metrics';
import {sellableRows658} from './native-caravan-road-658';
import {visitorSellable658,type SellableTrader658} from '../sim/sellable-items-658';

export interface NativeLocalTradeOptions {
  readState: () => NativeUiState;
  command: (command: Command) => Promise<unknown>;
  /** Main supplies its existing guarded deferred-resume callback. */
  resume: () => Promise<unknown>;
  show: (page: NativePage) => void;
  close: () => void;
  isCurrent: () => boolean;
  /** Information card of a good, above the trade. */
  showInfo?: (pile: MaterialPile) => void;
  /** The same for a packed building (schema 654). */
  showBuilding?: (building: Structure) => void;
  /** No other window waits for an answer (the contact may open the trade). */
  mayOpen?: () => boolean;
  focusPawn: (id: number) => void;
  focusCell?: (cell: Cell) => void;
  /** Presentation: the trade window opens (Core Dialog_Trade CommsWindow_Open). */
  opened?: () => void;
}
interface Scope { epoch: number | undefined; seed: number; mapId: number | undefined }
import {animalSpecies} from '../sim/animal-species.ts';
import {actualAnimalName256} from '../sim/starting-pet-state-256.ts';

interface Good {
  key: string; id: number; packed: boolean; side: 'buy' | 'sell'; available: number;
  unitPrice: number; label: string; icon?:string;detail?: string; refusal?: string; pile?:MaterialPile; building?:Structure;
}
type Quote = { ok: false; reason: string } | { ok: true; signature: string; net: number; paid: number; forgone: number; gain?: number };
interface Confirmation { lines: TradeLine[]; signature: string; net: number; paid: number; forgone: number; acceptShortfall: boolean;stamp:string|undefined;gift?:{silver:number;gain:number} }
const prefix = 'native-local-trade-';
const message = (cause: unknown) => cause instanceof Error ? cause.message : String(cause);
const formatter=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2});
const money = (amount: number) => formatter.format(amount);
const fold=(value:string)=>value.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('fr');
const sortLabels={catalogue:'Ordre du catalogue',name:'Nom',price:'Prix unitaire',stock:'Stock disponible'} as const;
const filterLabels={all:'Tous les biens',buy:'Achats',sell:'Ventes',negotiable:'Échanges possibles'} as const;
type TradeSort=keyof typeof sortLabels;
type TradeFilter=keyof typeof filterLabels;
function pileLabel(pile: MaterialPile): string {
  return pile.book ? `${pile.book.title} · ${QUALITY_LABELS[pile.book.quality]} · ${60-(pile.damage??0)}/60 PV` : pile.weapon ? weaponLabel(pile) : pile.apparel ? `${apparelLabel(pile)} · ${pile.apparel.hitPoints}/${apparelHitPointsMaximum525(pile)} PV` : ITEM_DEFINITIONS[pile.item].label;
}

/** Local contact and orbital trading retain their original real owners,
 * contact checks, price quotes, delivery and finite stocks. No DOM controller
 * or hidden legacy field supplies a choice, quantity or command. */
export function createNativeLocalTrade(options: NativeLocalTradeOptions) {
  let mode: 'visitors' | 'orbital' = 'visitors', active = false, disposed = false, pending = false;
  let scope: Scope | undefined, generation = 0, pawnId: number | undefined, peerId: number | undefined, consoleId: number | undefined;
  let error = '', acceptShortfall = false, confirmation: Confirmation | undefined, gift = false, sellable658 = false;
  let search='',sort:TradeSort='catalogue',filter:TradeFilter='all',observedStamp:string|undefined;
  const quantities = new Map<string, number>();
  const ownsPage = (id: string | undefined) => !!id?.startsWith(prefix);
  function sameScope(state: NativeUiState): boolean {
    return !!scope && !!state.world && state.epoch === scope.epoch && state.world.seed === scope.seed && registeredMapId(state.world) === scope.mapId;
  }
  function current(): World {
    const state = options.readState();
    if (!sameScope(state)) throw Error('La carte ou la colonie a changé. Rouvrez le commerce.');
    return state.world!;
  }
  function resetBasket(): void { quantities.clear(); acceptShortfall = false; confirmation = undefined; }
  function selectedPawn(world: World): Pawn | undefined { return world.pawns.find(pawn => pawn.id === pawnId); }
  function peers(world: World) {
    return mode === 'visitors'
      ? world.pawns.filter(pawn => visitorMayTrade(world, pawn)).map(pawn => ({ id: pawn.id, label: visitorMerchantLabel(world, pawn) }))
      : (world.orbital?.ships ?? []).filter(ship => ship.announced && ship.departAt > world.tick).map(ship => ({ id: ship.id, label: `${ship.name} · ${orbitalKindShort626(ship.kind)} · départ dans ${ship.departAt - world.tick} pas` }));
  }
  function syncChoices(world: World): void {
    const people = world.pawns.filter(pawn => isColonist(pawn) && pawn.state !== 'dead'), choices = peers(world);
    const before = `${pawnId}:${peerId}:${consoleId}`;
    if (!people.some(pawn => pawn.id === pawnId)) pawnId = people.find(pawn => mode === 'visitors' ? pawn.trade : pawn.orbitalTrade)?.id ?? people[0]?.id;
    const pawn = selectedPawn(world);
    if (mode === 'visitors' && pawn?.trade) peerId = pawn.trade.traderId;
    else if (mode === 'orbital' && pawn?.orbitalTrade) { peerId = pawn.orbitalTrade.shipId; consoleId = pawn.orbitalTrade.consoleId; }
    else if (!choices.some(peer => peer.id === peerId)) peerId = choices[0]?.id;
    if (mode === 'orbital' && !world.structures.some(structure => structure.kind === 'comms-console' && structure.id === consoleId)) consoleId = world.structures.find(structure => structure.kind === 'comms-console')?.id;
    if (before !== `${pawnId}:${peerId}:${consoleId}`) resetBasket();
  }
  function sellableTrader658(world: World): SellableTrader658 | undefined {
    if (mode === 'visitors') { const trader = world.pawns.find(pawn => pawn.id === peerId); return trader && visitorSellable658(world, trader); }
    const ship = world.orbital?.ships.find(ship => ship.id === peerId); return ship && { kind: 'ship', ship: ship.kind };
  }
  function ready(world: World): boolean {
    const pawn = selectedPawn(world); if (!pawn) return false;
    if (mode === 'visitors') { const trader = world.pawns.find(pawn => pawn.id === peerId); return !!trader && tradingAtContact(world, pawn, trader); }
    const ship = world.orbital?.ships.find(ship => ship.id === peerId); return !!ship && orbitalAtContact(world, pawn, ship);
  }
  function taskStamp(world: World): string | undefined {
    const pawn = selectedPawn(world), task = mode === 'visitors' ? pawn?.trade : pawn?.orbitalTrade;
    if (!task) return;
    return mode === 'visitors' && pawn?.trade ? `${pawn.id}:${pawn.trade.traderId}:${pawn.trade.startedAt}`
      : pawn?.orbitalTrade ? `${pawn.id}:${pawn.orbitalTrade.shipId}:${pawn.orbitalTrade.consoleId}:${pawn.orbitalTrade.startedAt}` : undefined;
  }
  async function send(command: Command): Promise<void> {
    const result = await options.command(command);
    if (result && typeof result === 'object' && 'ok' in result && result.ok === false) throw Error('reason' in result ? String(result.reason) : 'La commande de commerce a été refusée.');
  }
  async function run(action: () => Promise<unknown>, token = generation): Promise<boolean> {
    if (disposed || !active || pending || !options.isCurrent() || token !== generation) return false;
    try { current(); } catch (cause) { error = message(cause); paint(); return false; }
    if (options.readState().busy || options.readState().fault) return false;
    pending = true; error = ''; paint();
    let success = false;
    try { await action(); success = true; } catch (cause) { if (token === generation) error = message(cause); }
    finally { if (token === generation) { pending = false; if (active && options.isCurrent()) paint(); } }
    return success;
  }
  function button(id: string, label: string, action: (gesture?:NativeGesture) => unknown, disabled = false, selected = false, hint?: string): NativeControl {
    const token = generation,dialog=confirmation,choice=`${pawnId}:${peerId}:${consoleId}`,locked=disabled||pending||options.readState().busy||!!options.readState().fault;
    return { id: `${prefix}${id}`, label, active: selected, hint, disabled: locked,
      onActivate: gesture => {if(locked||confirmation!==dialog||choice!==`${pawnId}:${peerId}:${consoleId}`)return;return run(async () => {
        if(confirmation!==dialog||choice!==`${pawnId}:${peerId}:${consoleId}`)throw Error('Le contact commercial a changé.');await action(gesture);
      }, token);} };
  }
  function choices(id: string, label: string, value: number | undefined, entries: { id: number; label: string }[], change: (id: number) => void, locked: boolean): NativeRow {
    return { id: `${prefix}${id}`, label, value: entries.find(entry => entry.id === value)?.label ?? 'Aucun choix disponible', controls: entries.map(entry => button(`${id}-${entry.id}`, entry.label, () => { change(entry.id); resetBasket(); }, locked, entry.id === value)) };
  }
  function goods(world: World): { goods: Good[]; silver: number; merchantSilver: number } {
    const pawn = selectedPawn(world); if (!pawn || !ready(world)) return { goods: [], silver: 0, merchantSilver: 0 };
    const trader = world.pawns.find(person => person.id === peerId), ship = world.orbital?.ships.find(ship => ship.id === peerId);
    const localStock=mode === 'visitors' && trader ? tradeGoods(world,pawn,trader) : undefined;
    const stock = localStock ?? (mode === 'orbital' && ship ? orbitalTradeGoods(world, pawn, ship) : undefined);
    if (!stock) return { goods: [], silver: 0, merchantSilver: 0 };
    const result: Good[] = stock.goods.map(good => ({ key: `pile:${good.pile.id}`, id: good.pile.id, packed: false, side: good.side, available: good.available, unitPrice: good.unitPrice, refusal: good.refusal, label: pileLabel(good.pile),icon:`item-${good.pile.item}`,pile:good.pile }));
    for (const good of stock.artGoods) {
      const building = good.packed.building, kind = building.kind;
      if (kind !== 'small-sculpture' && kind !== 'large-sculpture' && kind !== 'grand-sculpture') {
        // Schema 654: furniture, televisions, telescope and exotic buildings, with their mass, state and author.
        result.push({key:`packed:${building.id}`,id:building.id,packed:true,side:good.side,available:1,unitPrice:good.unitPrice,icon:kind,building,
          label:travelPackLabel256({building,owner:{type:'inventory',pawnId:0}}),detail:packedBuildingDetail654(building,groupPackedMassGrams258(good.packed,world.schemaVersion),world.schemaVersion)||undefined});
        continue;
      }
      const max = isSculptureMaterial(building.material) ? sculptureMaxHitPoints(kind, building.material) : 0;
      result.push({ key: `packed:${building.id}`, id: building.id, packed: true, side: good.side, available: 1, unitPrice: good.unitPrice,icon:kind,building,
        label: `${kind === 'small-sculpture' ? 'Petite sculpture' : kind==='grand-sculpture'?'Sculpture monumentale':'Grande sculpture'} · ${building.material ? ITEM_DEFINITIONS[building.material].label : 'Matière inconnue'} · ${building.quality ?? 'normal'}`,
        detail: `${max - (building.damage ?? 0)}/${max} PV · Auteur ${building.art?.inscription391?.author ?? (building.art?.authorId === undefined ? 'inconnu' : world.pawns.find(pawn => pawn.id === building.art?.authorId)?.name ?? `#${building.art.authorId}`)} · Objet ${building.id}` });
    }
    for(const {animal,unitPrice} of localStock?.animalGoods??[])result.push({
      key:`animal:${animal.id}`,id:animal.id,packed:false,side:'buy',available:1,unitPrice,
      label:`${animalSpecies(animal.species).label} · ${animal.sex==='female'?'Femelle':'Mâle'}`,
    });
    // Schema 626: the slaves of a slaver caravan, bought as free colonists.
    for(const good of localStock?.slaveGoods626??[])result.push({key:`slave:${good.pawn.id}`,id:good.pawn.id,packed:false,side:'buy',available:1,unitPrice:good.unitPrice,
      label:`${good.pawn.name} · esclave`,detail:'Rejoint la colonie avec ses vêtements ; le reste est jeté.',...good.refusal?{refusal:good.refusal}:{}});
    // Schema 639: the people and animals a ship in orbit sells, delivered by capsule.
    for(const good of (stock as {shipPawns639?:import('../sim/orbital-pawns-639').OrbitalPawnGood639[]}).shipPawns639??[]){
      const spec=good.spec;
      result.push(spec.kind==='slave'
        ?{key:`slave:${spec.id}`,id:spec.id,packed:false,side:'buy',available:1,unitPrice:good.unitPrice,label:good.label,detail:'Arrive en capsule et rejoint la colonie.',...good.refusal?{refusal:good.refusal}:{}}
        :{key:`animal:${spec.id}`,id:spec.id,packed:false,side:'buy',available:1,unitPrice:good.unitPrice,label:`${animalSpecies(spec.species).label} · ${spec.sex==='female'?'Femelle':'Mâle'}`,detail:'Arrive en capsule et rejoint la colonie.',...good.refusal?{refusal:good.refusal}:{}});
    }
    // Schema 615: the colony's prisoners and animals the merchant may buy.
    // Schema 636: a ship in orbit is shown them too (orbital-pawn-sale-636.ts).
    for(const good of stock.pawnGoods??[])result.push(good.kind==='prisoner'
      ?{key:`prisoner:${good.pawn.id}`,id:good.pawn.id,packed:false,side:'sell',available:1,unitPrice:good.unitPrice,label:`${good.pawn.name} · prisonnier`,...good.refusal?{refusal:good.refusal}:{}}
      :{key:`sell-animal:${good.animal.id}`,id:good.animal.id,packed:false,side:'sell',available:1,unitPrice:good.unitPrice,
        label:`${actualAnimalName256(good.animal)??animalSpecies(good.animal.species).label} · ${animalSpecies(good.animal.species).label} · ${good.animal.sex==='female'?'Femelle':'Mâle'}`,...good.refusal?{refusal:good.refusal}:{}});
    const silver = stock.silver.reduce((sum, pile) => sum + pile.quantity, 0);
    // Schema 645: in gift mode only the colony's goods and its silver are shown.
    if (gift && mode === 'visitors') return { goods: [...result.filter(good => good.side === 'sell'), ...silver ? [{ key: 'gift-silver', id: 0, packed: false, side: 'sell' as const, available: silver, unitPrice: 1, label: 'Argent', icon: 'item-silver' }] : []], silver, merchantSilver: 0 };
    return { goods: result, silver, merchantSilver: stock.merchantSilver.reduce((sum, pile) => sum + pile.quantity, 0) };
  }
  function lines(): TradeLine[] {
    return [...quantities].filter(([key, quantity]) => quantity !== 0 && key !== 'gift-silver').map(([key, quantity]):TradeLine => key.startsWith('animal:') ? {animalId:Number(key.slice(7)),quantity:1 as const}
      : key.startsWith('slave:') ? {slaveId:Number(key.slice(6)),quantity:1 as const}
      : key.startsWith('prisoner:') ? {prisonerId:Number(key.slice(9)),quantity:-1 as const}
      : key.startsWith('sell-animal:') ? {animalId:Number(key.slice(12)),quantity:-1 as const}
      : key.startsWith('packed:') ? { packedId: Number(key.slice(7)), quantity } : { pileId: Number(key.slice(5)), quantity });
  }
  function quote(world: World, basket: TradeLine[]): Quote {
    if (pawnId === undefined || peerId === undefined) return { ok: false, reason: 'Choisissez un négociateur et un partenaire commercial.' };
    if (gift && mode === 'visitors') { const q = quoteTradeGift645(world, pawnId, peerId, basket, giftSilver()); return q.ok ? { ok: true, signature: q.signature, net: 0, paid: 0, forgone: 0, gain: q.gain } : q; }
    return mode === 'visitors' ? quoteTrade(world, pawnId, peerId, basket) : quoteOrbitalTrade(world, pawnId, peerId, basket);
  }
  function giftSilver(): number { return -(quantities.get('gift-silver') ?? 0); }
  function giftTarget(world: World) { const trader = mode === 'visitors' ? world.pawns.find(person => person.id === peerId) : undefined; return trader ? giftFaction645(world, trader) : undefined; }
  function toggleGift(): void { gift = !gift; resetBasket(); }
  async function editQuantity(key: string, text: string, token: number,stamp:string|undefined): Promise<boolean> {
    if(confirmation)return false;
    return run(async () => {
      const world=current();if(stamp!==taskStamp(world)||confirmation)throw Error('Le contact commercial a changé.');
      const good = goods(world).goods.find(good => good.key === key), value = Number(text);
      if (!good || good.refusal) throw Error(good?.refusal ?? 'Ce bien n’est plus disponible au contact.');
      if (!text.trim() || !Number.isSafeInteger(value) || value < 0 || value > good.available || value > 250000) throw Error(`Choisissez un entier de 0 à ${Math.min(good.available, 250000)}.`);
      if (value) quantities.set(key, good.side === 'buy' ? value : -value); else quantities.delete(key);
      acceptShortfall = false; confirmation = undefined;
    }, token);
  }
  function goodRow(good: Good,index:number,stamp:string|undefined): NativeRow {
    const quantity=quantities.get(good.key)??0,count = Math.abs(quantity), token = generation;
    const value=`${good.side === 'buy' ? 'Acheter' : gift ? 'Offrir' : 'Vendre'} · stock ${good.available} · ${money(good.unitPrice)} argent/unité`;
    return { id: `${prefix}good-${good.key}`, label: good.label, value,region:'catalogue',
      tradeEntry:{side:good.side,available:good.available,unitPrice:good.unitPrice,quantity,refused:!!good.refusal,index,icon:good.icon},
      hint:[good.label,value,good.packed?`Objet n° ${good.id}`:`Lot n° ${good.id}`,good.detail,good.refusal].filter(Boolean).join('\n'),
      detail: [good.detail, good.refusal].filter(Boolean).join(' · ') || undefined,
      ...!good.refusal ? { input: { value: String(count), kind: 'number' as const, onCommit: (value: string) => editQuantity(good.key, value, token,stamp) } } : {},
      controls: [
        button(`good-${good.key}-none`, '<<', () => editQuantityNow(good.key, stamp, () => 0), !!good.refusal || count <= 0, false, 'Ne rien transférer'),
        button(`good-${good.key}-less`, '−', gesture => editQuantityNow(good.key, stamp, (value, max) => adjustedCount(value, -1, 0, max, gesture)), !!good.refusal || count <= 0),
        button(`good-${good.key}-more`, '+', gesture => editQuantityNow(good.key, stamp, (value, max) => adjustedCount(value, 1, 0, max, gesture)), !!good.refusal || count >= Math.min(good.available, 250000)),
        button(`good-${good.key}-all`, '>>', () => editQuantityNow(good.key, stamp, (_value, max) => max), !!good.refusal || count >= Math.min(good.available, 250000), false, 'Tout transférer'),
        ...good.pile && options.showInfo ? [button(`good-${good.key}-info`, 'i', () => options.showInfo!(good.pile!), false, false, `Informations : ${good.label}`)]
          : good.building && options.showBuilding && hasBuildingCard(good.building.kind) ? [button(`good-${good.key}-info`, 'i', () => options.showBuilding!(good.building!), false, false, `Informations : ${good.label}`)] : [],
      ] };
  }
  function editQuantityNow(key: string, stamp: string | undefined, adjust: (value: number, max: number) => number): void {
    const world=current();if(stamp!==taskStamp(world)||confirmation)throw Error('Le contact commercial a chang?.');
    const good = goods(world).goods.find(good => good.key === key);
    if (!good || good.refusal) throw Error(good?.refusal ?? 'Le stock disponible a chang?.');
    const value = adjust(Math.abs(quantities.get(key) ?? 0), Math.min(good.available, 250000));
    if (value) quantities.set(key, good.side === 'buy' ? value : -value); else quantities.delete(key);
    acceptShortfall = false; confirmation = undefined;
  }
  function visibleGoods(stock:readonly Good[]):Good[]{
    const needle=fold(search.trim()),visible=stock.filter(good=>(filter==='all'||filter==='negotiable'&&!good.refusal||filter===good.side)&&(!needle||fold([good.label,good.detail,good.refusal].filter(Boolean).join(' ')).includes(needle)));
    if(sort==='name')visible.sort((a,b)=>a.label.localeCompare(b.label,'fr')||a.key.localeCompare(b.key));
    else if(sort==='price')visible.sort((a,b)=>a.unitPrice-b.unitPrice||a.key.localeCompare(b.key));
    else if(sort==='stock')visible.sort((a,b)=>b.available-a.available||a.key.localeCompare(b.key));
    return visible;
  }
  function viewChange(token:number,stamp:string|undefined,write:()=>void):void{
    if(!active||disposed||pending||confirmation||token!==generation||!options.isCurrent()||!sameScope(options.readState()))return;
    const world=current();if(!ready(world)||taskStamp(world)!==stamp)return;write();paint();
  }
  function searchRow(stamp:string|undefined):NativeRow{
    const token=generation,control=<T extends string>(id:string,value:T,labels:Record<T,string>,write:(value:T)=>void):NativeControl=>({
      ...button(id,labels[value],()=>{}),select:{value,options:Object.entries<string>(labels).map(([value,label])=>({value,label})),onChange:value=>{
        if(!Object.hasOwn(labels,value))return;viewChange(token,stamp,()=>write(value as T));
      }}
    });
    return {id:`${prefix}search`,label:'Rechercher',region:'navigation',hint:'Filtrer ou trier la liste sans modifier le panier.',input:{value:search,placeholder:'Rechercher une marchandise',maxLength:160,onCommit:value=>viewChange(token,stamp,()=>{search=value;})},controls:[control('filter',filter,filterLabels,value=>{filter=value;}),control('sort',sort,sortLabels,value=>{sort=value;})]};
  }
  function status(world: World): string {
    const pawn = selectedPawn(world);
    if (mode === 'visitors') {
      if (!world.visitors) return 'Cette partie conserve son calendrier historique. Vous pouvez autoriser les prochaines visites.';
      if (!world.pawns.some(person => person.id === peerId && visitorMayTrade(world, person))) return 'Aucun marchand disponible. Les visiteurs ne commercent pas tous.';
      if (!pawn) return 'Aucun négociateur disponible.';
      if (pawn.trade?.traderId === peerId) return ready(world) ? `Au contact · avantage du négociateur ${(tradeImprovement(pawn, tradePriceInspirationOffset360(pawn)) * 100).toFixed(1)} %` : 'Le négociateur rejoint le marchand.';
      return negotiatorRefusal(pawn, world.schemaVersion) ?? 'Rejoindre reprend le temps si nécessaire. La partie se met en pause au contact.';
    }
    if (!world.orbital) return 'Le calendrier orbital sera adopté par les événements futurs.';
    const ship = world.orbital.ships.find(ship => ship.id === peerId && ship.announced && ship.departAt > world.tick), console = world.structures.find(structure => structure.id === consoleId);
    if (!ship) return 'Aucun vaisseau détecté. Alimenter une console permet de découvrir les vaisseaux encore en orbite.';
    if (!console) return 'Construisez une console de communication et une balise, puis alimentez-les.';
    if (!pawn) return 'Aucun négociateur disponible.';
    return ready(world) ? `Au contact · avantage du négociateur ${(tradeImprovement(pawn, tradePriceInspirationOffset360(pawn)) * 100).toFixed(1)} %` : pawn.orbitalTrade?.shipId === peerId ? 'Le négociateur rejoint la console.' : orbitalTradeReason(world, pawn, ship, console) ?? 'Rejoindre reprend le temps. La partie se met en pause au contact.';
  }
  function contactReason(world: World): string | undefined {
    const pawn = selectedPawn(world); if (!pawn) return 'Choisissez un négociateur.';
    if (mode === 'visitors') return !world.pawns.some(person => person.id === peerId && visitorMayTrade(world, person)) ? 'Choisissez un marchand disponible.' : pawn.trade ? 'Un contact est déjà engagé.' : negotiatorRefusal(pawn, world.schemaVersion);
    const ship = world.orbital?.ships.find(ship => ship.id === peerId), console = world.structures.find(structure => structure.id === consoleId);
    return !ship ? 'Choisissez un vaisseau détecté.' : pawn.orbitalTrade ? 'Un appel est déjà engagé.' : orbitalTradeReason(world, pawn, ship, console);
  }
  async function approach(gesture?:NativeGesture): Promise<void> {
    const world = current(), reason = contactReason(world); if (reason) throw Error(reason);
    if (mode === 'visitors') { options.focusPawn(peerId!); for(const order of personalOrderCommands378(world,{ type: 'order-trade', pawnId: pawnId!, traderId: peerId! },!!gesture?.shift))await send(order); }
    else { const console = world.structures.find(structure => structure.id === consoleId)!; options.focusCell?.(console); for(const order of personalOrderCommands378(world,{ type: 'order-orbital-trade', pawnId: pawnId!, shipId: peerId!, consoleId: consoleId! },!!gesture?.shift))await send(order); }
    await options.resume();
  }
  async function cancelTask(): Promise<void> {
    const world = current(), pawn = selectedPawn(world), stamp = taskStamp(world);
    if (!pawn || !stamp) return;
    await send(mode === 'visitors' ? { type: 'cancel-trade', pawnId: pawn.id } : { type: 'cancel-orbital-trade', pawnId: pawn.id });
    resetBasket();
  }
  async function finishClose(): Promise<void> {
    const token = generation, wasCurrent = options.isCurrent();
    if (!active || pending) return;
    if (wasCurrent && sameScope(options.readState())) {
      const succeeded = await run(cancelTask, token); if (!succeeded) return;
    }
    if (token !== generation) return;
    active = false; resetBasket();
    if (wasCurrent && options.isCurrent()) options.close();
  }
  function confirmQuote(): void {
    const world=current(),basket = lines(), checked = quote(world, basket);
    if (!checked.ok) throw Error(checked.reason);
    if (checked.forgone && !acceptShortfall) throw Error('Le partenaire manque d’argent. Acceptez explicitement la perte indiquée ou réduisez les ventes.');
    confirmation = { lines: structuredClone(basket), signature: checked.signature, net: checked.net, paid: checked.paid, forgone: checked.forgone, acceptShortfall,stamp:taskStamp(world),...gift&&mode==='visitors'?{gift:{silver:giftSilver(),gain:checked.gain??0}}:{} };
  }
  async function execute(captured:Confirmation): Promise<void> {
    if (confirmation!==captured) throw Error('Vérifiez à nouveau le panier.');
    const world=current();if(taskStamp(world)!==captured.stamp)throw Error('Le contact commercial a changé. Revenez au panier.');
    const checked = captured.gift ? (()=>{const q=quoteTradeGift645(world, pawnId!, peerId!, captured.lines, captured.gift!.silver);return q.ok?{ok:true as const,signature:q.signature,net:0,paid:0,forgone:0}:q;})() : quote(world, captured.lines);
    if (!checked.ok || checked.signature !== captured.signature) throw Error(checked.ok ? 'Le panier, ses prix ou ses propriétaires ont changé. Revenez au panier et vérifiez les nouvelles valeurs.' : checked.reason);
    if (checked.forgone && !captured.acceptShortfall) throw Error('La perte d’argent exige une acceptation explicite.');
    const command: Command = captured.gift ? { type: 'trade-gift', pawnId: pawnId!, traderId: peerId!, lines: captured.lines, silver: captured.gift.silver, quote: captured.signature }
      : mode === 'visitors'
      ? { type: 'trade-execute', pawnId: pawnId!, traderId: peerId!, lines: captured.lines, quote: captured.signature, acceptShortfall: captured.acceptShortfall }
      : { type: 'orbital-trade-execute', pawnId: pawnId!, shipId: peerId!, lines: captured.lines, quote: captured.signature, acceptShortfall: captured.acceptShortfall };
    const token = generation;
    await send(command);
    if (token !== generation || !sameScope(options.readState())) return;
    resetBasket(); active = false;
    if (options.isCurrent()) options.close();
  }
  function paint(): void {
    if (!active || disposed || !options.isCurrent()) return;
    let world: World;
    try { world = current(); } catch (cause) {
      options.show({ id: `${prefix}stale`, title: 'Commerce interrompu', modal: true, rows: [{ id: 'stale', label: message(cause) }], actions: [{ id: `${prefix}stale-close`, label: 'Fermer', onActivate: () => { active = false; options.close(); } }], onClose: () => { active = false; options.close(); },closeOwnsNavigation:true }); return;
    }
    syncChoices(world);
    const pawn = selectedPawn(world), locked = !!(mode === 'visitors' ? pawn?.trade : pawn?.orbitalTrade), atContact = ready(world),stamp=taskStamp(world),token=generation;
    if(stamp!==observedStamp){observedStamp=stamp;resetBasket();}
    const partnerKind=mode==='visitors'?'Marchand':'Vaisseau',title=mode==='visitors'?'Visiteurs et commerce':'Commerce orbital';
    const rows: NativeRow[] = [];
    if (error) rows.push({ id: `${prefix}error`, label: error,region:atContact?'navigation':undefined });
    if (confirmation) {
      const q = confirmation;
      rows.push(q.gift ? { id: `${prefix}confirmed-total`, label: 'Bonne volonté', value: `${q.gift.gain >= 0 ? '+' : ''}${q.gift.gain}`, detail: `${q.gift.silver ? `${money(q.gift.silver)} argent offert. ` : ''}Rien n’est payé en retour ; les mêmes biens seront vérifiés avant la remise.` } : { id: `${prefix}confirmed-total`, label: q.net >= 0 ? 'À payer' : 'À recevoir', value: `${money(q.net >= 0 ? q.net : -q.paid)} argent`, detail: q.forgone ? `${money(q.forgone)} argent abandonné explicitement.` : 'Le prix et les mêmes stocks seront vérifiés avant la commande.' });
      const stock = new Map(goods(world).goods.map(good=>[good.key,good]));
      for (const line of q.lines) { const key = 'slaveId' in line ? `slave:${line.slaveId}` : 'prisonerId' in line && line.prisonerId !== undefined ? `prisoner:${line.prisonerId}` : 'animalId' in line && line.animalId !== undefined ? `${line.quantity > 0 ? 'animal' : 'sell-animal'}:${line.animalId}` : 'packedId' in line && line.packedId !== undefined ? `packed:${line.packedId}` : `pile:${line.pileId}`; rows.push({ id: `${prefix}confirmed-${key}`, label: stock.get(key)?.label ?? `Objet ${key}`, value: `${q.gift ? 'Offrir' : line.quantity > 0 ? 'Acheter' : 'Vendre'} × ${Math.abs(line.quantity)}` }); }
      const checked = q.gift ? (()=>{const g=quoteTradeGift645(world, pawnId!, peerId!, q.lines, q.gift!.silver);return g.ok?{ok:true as const,signature:g.signature}:g;})() : quote(world, q.lines), stale = !checked.ok || checked.signature !== q.signature||q.stamp!==stamp;
      if (stale) rows.push({ id: `${prefix}quote-changed`, label: checked.ok ? 'Le devis a changé.' : checked.reason, detail: 'Revenez au panier et vérifiez les nouvelles valeurs.' });
      const accept=button('confirm-apply',q.gift?'Offrir les cadeaux':'Conclure l’échange',()=>execute(q),stale);
      options.show({ id: `${prefix}confirm`, title: q.gift ? 'Confirmer les cadeaux' : 'Confirmer l’échange', modal: true, forcePause:true, closable: !pending, layout:'message',width:NATIVE_MESSAGE.width,height:NATIVE_MESSAGE.height,rows,
        actions: [button('confirm-back', 'Revoir le panier', () => { confirmation = undefined; }),accept], onAccept:()=>accept.onActivate(),onClose: () => { if (token===generation&&confirmation===q&&!pending) { confirmation = undefined; paint(); } },closeOwnsNavigation:true }); return;
    }
    // Schema 658: Dialog_Trade's button that opens Dialog_SellableItems.
    const seller=sellableTrader658(world);
    if(sellable658&&atContact&&seller){
      const back=()=>{sellable658=false;};
      options.show({id:`${prefix}sellable`,title:mode==='visitors'?'Ce que ce marchand achète':'Ce que ce vaisseau achète',modal:true,forcePause:true,width:8.2,rows:sellableRows658(seller,world.schemaVersion),
        actions:[button('sellable-back','Retour',back)],onClose:()=>{back();paint();},closeOwnsNavigation:true});return;
    }
    sellable658=false;
    const closePage=()=>{if(token===generation&&!confirmation)return finishClose();},close:NativeControl={id:`${prefix}close`,label:'Fermer',disabled:pending||options.readState().busy,onActivate:closePage};
    const contactActions=[...locked?[button('cancel-contact',mode==='visitors'?'Annuler le contact':'Annuler l’appel',cancelTask)]:[],...pawn?[button('focus-negotiator','Repérer le négociateur',()=>options.focusPawn(pawn.id))]:[]];
    if(!atContact){
      rows.push(choices('negotiator', 'Négociateur', pawnId, world.pawns.filter(pawn => isColonist(pawn) && pawn.state !== 'dead').map(pawn => ({ id: pawn.id, label: `${pawn.name} · Social ${pawn.skills.social?.level ?? 0}` })), id => { pawnId = id; }, locked));
      rows.push(choices('partner', partnerKind, peerId, peers(world), id => { peerId = id; }, locked));
      if (mode === 'orbital') rows.push(choices('console', 'Console de communication', consoleId, world.structures.filter(structure => structure.kind === 'comms-console').map(structure => ({ id: structure.id, label: `Console ${structure.id} · ${structure.x}, ${structure.z}` })), id => { consoleId = id; }, locked));
      const reason=contactReason(world);
      rows.push({id:`${prefix}contact`,label:'Contact réel',detail:status(world),controls:[
        ...mode==='visitors'&&!world.visitors?[button('enable-visitors','Autoriser les prochaines visites',()=>send({type:'enable-visitors'}))]:[button('approach',mode==='visitors'?'Rejoindre le marchand':'Rejoindre la console',approach,!!reason,false,reason)],...contactActions,
      ]});
      options.show({id:`${prefix}${mode}`,title,modal:true,closable:!pending,width:8.2,rows,actions:[close],onClose:()=>{void closePage();},closeOwnsNavigation:true});return;
    }
    if (atContact) {
      const stock = goods(world),visible=visibleGoods(stock.goods),partner=peers(world).find(entry=>entry.id===peerId)?.label??'Partenaire indisponible';
      const console=mode==='orbital'?world.structures.find(structure=>structure.id===consoleId):undefined;
      rows.push({id:`${prefix}negotiator`,label:`Négociateur : ${pawn?.name??'—'}`,value:`${partnerKind} : ${partner}`,region:'navigation',hint:[pawn?`Social ${pawn.skills.social?.level??0}`:'',status(world),console?`Console ${console.id} · ${console.x}, ${console.z}`:''].filter(Boolean).join('\n')});
      const stockRules=mode === 'visitors'
        ? 'Biens au foyer ou en réserve, accessibles et libres de réservation. Les achats sont déposés au contact, puis rangés par les colons. Les provisions personnelles sont exclues.'
        : 'Seuls les biens au sol couverts par une balise alimentée et libres de réservation sont vendables. Les achats et l’argent reçu arrivent en capsule, puis sont rangés. Ce canal échange des marchandises, sans animaux, équipement ou sculptures.';
      rows.push({id:`${prefix}funds`,label:'Argent disponible',value:`Colonie ${money(stock.silver)} · ${partnerKind} ${money(stock.merchantSilver)}`,region:'navigation',hint:stockRules,detail:mode==='visitors'?'Stocks libres de réservation · Dépôt au contact.':'Stocks sous balise alimentée · Livraison en capsules.'},
        searchRow(stamp),{id:`${prefix}contact`,label:'Contact réel',value:status(world),region:'navigation',controls:contactActions},
        {id:`${prefix}stock-heading`,label:'Marchandises',region:'toolbar',tradeHeading:true,hint:'Stock de la colonie et prix de vente à gauche ; prix d’achat et stock du partenaire à droite. Chaque ligne représente un lot réel.'});
      rows.push(...visible.map((good,index)=>goodRow(good,index,stamp)));
      if (!visible.length) rows.push({id:`${prefix}no-goods`,region:'catalogue',label:stock.goods.length?'Aucun bien ne correspond aux filtres.':'Aucun bien négociable disponible au contact.'});
      const basket = lines(), checked = quote(world, basket);
      const visibleKeys=new Set(visible.map(good=>good.key)),hidden=[...quantities].filter(([key,value])=>value!==0&&!visibleKeys.has(key)).length;
      const target=giftTarget(world);if(gift&&!target)gift=false;
      rows.push({id:`${prefix}total`,label:gift?'Cadeaux':'Panier',region:'details',value:checked.ok?gift?`Bonne volonté : ${(checked.gain??0)>=0?'+':''}${checked.gain??0}`:`${checked.net>=0?'À payer':'À recevoir'} : ${money(checked.net>=0?checked.net:-checked.paid)} argent`:checked.reason,detail:`${basket.length} lot(s) dans le panier · ${visible.length} / ${stock.goods.length} affichés${hidden?` · ${hidden} lot(s) du panier masqués par les filtres`:''}.`});
      if (checked.ok && checked.forgone) rows.push({ id: `${prefix}shortfall`, label: `${money(checked.forgone)} argent sans contrepartie`,region:'details', value: acceptShortfall ? 'Perte acceptée explicitement' : 'Acceptation requise', controls: [button('accept-shortfall', acceptShortfall ? 'Refuser cette perte' : 'Accepter cette perte', () => { acceptShortfall = !acceptShortfall; }, false, acceptShortfall)] });
      options.show({id:`${prefix}${mode}`,title,modal:true,forcePause:true,closable:!pending,width:NATIVE_TRADE.width,layout:'trade',contentKey:`${search}:${sort}:${filter}`,rows,
        actions:[...target?[button('gift-mode',gift?'Revenir au commerce':'Offrir des cadeaux',toggleGift,false,gift,gift?'Revenir aux achats et aux ventes.':`Offrir des biens à ${target.name} pour gagner sa bonne volonté. Rien n’est payé en retour.`)]:[],...seller?[button('sellable','Montrer ce qu’il achète',()=>{sellable658=true;},false,false,mode==='visitors'?'Tout ce que ce marchand accepte d’acheter, que vous en ayez ou non.':'Tout ce que ce vaisseau accepte d’acheter, que vous en ayez ou non.')]:[],button('clear-basket','Vider le panier',resetBasket,!basket.length&&!giftSilver()),button('check-quote',gift?'Vérifier les cadeaux':'Vérifier le panier',confirmQuote,!checked.ok||!!checked.forgone&&!acceptShortfall,false,checked.ok?'Vérifie tous les lots, même masqués par un filtre. Une confirmation distincte reste nécessaire.':checked.reason),close],onClose:()=>{void closePage();},closeOwnsNavigation:true});
    }
  }
  /** Core JobDriver_TradeWithPawn opens Dialog_Trade at contact, whoever gave
   * the order (the trader's right-click menu included). Once per contact. */
  let answered: string | undefined;
  function openAtContact(): void {
    const state = options.readState(), world = state.world;
    if (!world || state.busy || state.fault || pending || !options.mayOpen?.()) return;
    const pawn = world.pawns.find(person => person.trade?.phase === 'ready' && !person.trade.dismiss657);
    const trader = pawn && world.pawns.find(person => person.id === pawn.trade!.traderId);
    if (!pawn || !trader || !tradingAtContact(world, pawn, trader)) return;
    const stamp = `${state.epoch}:${pawn.id}:${trader.id}:${pawn.trade!.startedAt}`;
    if (stamp === answered) return;
    answered = stamp;
    void open('visitors', undefined, pawn.id).catch(() => undefined);
  }
  async function open(next: 'visitors' | 'orbital', preferredConsole?: number, negotiator?: number): Promise<void> {
    if (disposed || pending) return;
    if (active && options.isCurrent()) { await finishClose(); if (active) return; }
    const state = options.readState(), world = state.world;
    if (!world) throw Error('Affichez une carte locale pour commercer avec ses habitants.');
    if (state.busy || state.fault) throw Error(state.fault ?? 'Une opération est encore en cours.');
    mode = next; active = true; generation++; scope = { epoch: state.epoch, seed: world.seed, mapId: registeredMapId(world) };
    pawnId = negotiator; peerId = undefined; consoleId = preferredConsole; error = ''; gift = false; search='';sort='catalogue';filter='all';observedStamp=undefined;resetBasket(); syncChoices(world);
    options.opened?.();
    // Establish the owned page before normal guarded renders may inspect it.
    options.show({ id: `${prefix}${mode}`, title: mode === 'visitors' ? 'Visiteurs et commerce' : 'Commerce orbital', modal: true, rows: [] });
    paint();
  }
  return {
    openVisitors: () => open('visitors'), openOrbital: (consoleId?: number) => open('orbital', consoleId), ownsPage,
    update(): void { if (disposed) return; if (!active) { openAtContact(); return; } if (options.isCurrent()) paint(); },
    dispose(): void { disposed = true; active = false; generation++; resetBasket(); },
  };
}
