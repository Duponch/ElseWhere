import {draftedFlickJob660,draftedRepairable660} from '../sim/drafted-work-660.ts';
import {offerHelpOption447} from '../sim/offer-help-447';
import type {SimulationClient} from '../bridge/SimulationClient';
import type {Cell, Command, Pawn, World} from '../sim/types';
import {draftedOrdersActive346} from '../sim/drafted-orders-346';
import {groundPilesAt} from '../sim/ground-placement';
import {mayPickUp657} from '../sim/personal-stock-657';
import {equippedWeapon} from '../sim/equipment-rules';
import {canCapturePatient} from '../sim/capture';
import {isHolding633} from '../sim/carry-state-633';
import {apparelLabel} from '../sim/apparel-rules';
import {isBedKind} from '../sim/bed-kinds';
import {arrestTarget384} from '../sim/arrest';
import type {OrderOption} from '../sim/player-orders';
import {isColonist} from '../sim/affiliation';
import {footprintContains} from '../sim/definitions';
import {isAncientCasket256} from '../sim/ancient-casket-state-256';
import {isAncientCrate630} from '../sim/ancient-crate-630';
import {stripTargetsAt351} from '../sim/strip-351';
import {firePosition} from '../sim/fire-rules';
import {queryFirefoamUseReason290} from '../sim/firefoam-manual-290';
import {shipCasketOptions277} from '../ui/ship-casket-controls-277';
import {cryptosleepOptions271} from '../ui/cryptosleep-controls-271';
import {contextConsumesFood, tacticalAttackPolicy, tacticalPawns, tacticalRescuePolicy, tacticalTendingPolicy} from '../ui/order-menu';
import type {NativeControl, NativePage, NativeRow} from './native-contract';
import {pawnShortName} from '../ui/pawn-short-name';
import {NATIVE_MESSAGE} from './native-dialog-metrics';
import {FLOAT_MENU_PRIORITY as Priority} from './native-float-menu';
import {personalOrderCommands378} from '../ui/order-queue-378';
import {isSchema290OrLater} from '../sim/schema-compatibility-257';
import {visitorMayTrade} from '../sim/visitors';
import {combatTarget,hostileTarget} from '../sim/combat-target';

/** Methods must be bound by the host. Optional readers preserve the current
 * selection/map while a worker query or a native confirmation is pending. */
export interface NativeOrderClient {
  orderOptions: SimulationClient['orderOptions'];
  command: SimulationClient['command'];
  currentWorld?: () => World | undefined;
  currentSelectedPawnIds?: () => readonly number[];
  isCurrent?: () => boolean;
  queueHeld?: () => boolean;
  close?: () => void;
  report?: (message: string, error?: boolean) => void;
}
let revision = 0;
let retirePage: (() => void) | undefined;

/** Schema 346: the one selected colonist, when it is drafted. Core's drafted
 * ordinary providers are Multiselect = false. */
function draftedOrdinaryActor346(world: World, ids: readonly number[], selected: readonly Pawn[]): Pawn | undefined {
  return draftedOrdersActive346(world.schemaVersion) && ids.length === 1 && selected.length === 1 && selected[0]!.draft ? selected[0] : undefined;
}
/** A cell with something the drafted actor may equip, wear, eat or drink, or
 * its own cell while it holds a weapon (DropEquipment). Read locally so that a
 * plain drafted move stays immediate. */
function draftedCellContext346(world: World, actor: Pawn, at: Cell): boolean {
  // Schema 633: the held person's destinations, or a downed person to carry.
  const held633 = Number(world.schemaVersion) >= 633 && (isHolding633(actor) ? actor.x === at.x && actor.z === at.z || world.structures.some(structure => isBedKind(structure.kind) && footprintContains(structure, at))
    : world.pawns.some(person => person !== actor && person.state === 'downed' && person.x === at.x && person.z === at.z));
  return held633 || groundPilesAt(world, at).some(pile => pile.kind === 'weapon' || pile.kind === 'apparel' || Number(world.schemaVersion) >= 657 && mayPickUp657(world, actor, pile))
    || stripTargetsAt351(world, at).some(target => target.pawn !== actor)
    || contextConsumesFood(world, new Set([actor.id]), at)
    || world.structures.some(structure => (draftedRepairable660(world, actor, structure) || !!draftedFlickJob660(world, structure)) && footprintContains(structure, at))
    || actor.x === at.x && actor.z === at.z && !!equippedWeapon(world, actor);
}
/** A downed outsider the actor may capture. */
function draftedTarget346(world: World, targetId: number,actor:Pawn): Pawn | undefined {
  const target = world.pawns.find(pawn => pawn.id === targetId);
  return target && (Number(world.schemaVersion)>=657&&visitorMayTrade(world,target)||Number(world.schemaVersion)>=633&&target!==actor&&target.state==='downed'&&!isHolding633(actor)||canCapturePatient(target,world.schemaVersion)||arrestTarget384(world,actor,target) || stripTargetsAt351(world, target).some(strippable => strippable.pawn === target)) ? target : undefined;
}
/** The options of Core's drafted ordinary providers among the worker's menu. */
export function draftedOption346(option: OrderOption, targetId: number | undefined): boolean {
  const gesture = option.gesture633;
  if (gesture) return targetId === undefined || gesture.type === 'order-carry633' && gesture.patientId === targetId || gesture.type === 'order-trade' && gesture.traderId === targetId;
  if (option.work660) return targetId === undefined;
  return targetId === undefined ? option.consumePileId !== undefined || option.equipmentItemId !== undefined || option.stripTargetId !== undefined : option.capturePatientId === targetId || option.arrestPatientId===targetId || option.stripTargetId === targetId;
}

/** Retire the displayed context as well as its pending query. In particular,
 * a cancelled query must not leave its "Vérification des accès…" page behind. */
export function cancelNativeOrderPage(): void {
  const retire = retirePage;
  retirePage = undefined;
  revision++;
  retire?.();
}

const errorText = (error: unknown): string => error instanceof Error ? error.message : String(error);
const sameIds = (left: readonly number[], right: readonly number[]): boolean => left.length === right.length && [...left].sort((a, b) => a - b).every((id, index) => id === [...right].sort((a, b) => a - b)[index]);
/** Providers whose label is not "Prioritize …" in Core. */
const DIRECT_WORK_660: ReadonlySet<string> = new Set(['clean-room', 'Repair']);
const optionKey = (option: OrderOption): string => JSON.stringify([option.jobId,option.offerHelpPatientId447, option.openCasketId, option.stripTargetId, option.consumePileId, option.arrestPatientId, option.capturePatientId, option.equipmentItemId, option.equipmentAction, option.feedPatientId, option.tendPatientId, option.rescuePatientId, option.cookStationId, option.haulTarget,option.animalId,option.animalAction,option.animalRescueId,option.gesture633,option.work660]);

function optionCommand(option: OrderOption, pawnId: number, queue: boolean): Command {
  if(option.gesture633)return option.gesture633;
  if(option.work660)return option.work660;
  if(option.offerHelpPatientId447!==undefined)return {type:'order-offer-help447',pawnId,patientId:option.offerHelpPatientId447};
  if(option.animalId!==undefined&&option.animalAction)return {type:'order-animal-378',pawnId,animalId:option.animalId,action:option.animalAction,queue};
  if(option.animalRescueId!==undefined)return {type:'order-animal-rescue',pawnId,animalId:option.animalRescueId};
  if (option.openCasketId !== undefined) return {type: 'order-open-casket', pawnId, casketId: option.openCasketId};
  if (option.stripTargetId !== undefined) return {type: 'order-strip', pawnId, targetId: option.stripTargetId};
  if (option.consumePileId !== undefined) return {type: 'order-consume', pawnId, pileId: option.consumePileId, queue:false};
  if (option.arrestPatientId !== undefined) return {type: 'order-arrest', pawnId, patientId: option.arrestPatientId, queue};
  if (option.capturePatientId !== undefined) return {type: 'order-capture', pawnId, patientId: option.capturePatientId, queue};
  if (option.equipmentItemId !== undefined) {
    if (!option.equipmentAction) throw new Error('Action d’équipement indisponible.');
    return {type: 'order-equipment', pawnId, itemId: option.equipmentItemId, action: option.equipmentAction, queue};
  }
  if (option.feedPatientId !== undefined) return {type: 'order-feed', pawnId, patientId: option.feedPatientId, queue};
  if (option.tendPatientId !== undefined) return {type: 'order-tend', pawnId, patientId: option.tendPatientId, queue};
  if (option.rescuePatientId !== undefined) return {type: 'order-rescue', pawnId, patientId: option.rescuePatientId, queue};
  if (option.cookStationId !== undefined) return {type: 'order-cook', pawnId, structureId: option.cookStationId, queue};
  if (option.haulTarget) return {type: 'order-haul', pawnId, target: option.haulTarget, queue};
  return {type: 'order-job', pawnId, jobId: option.jobId, queue};
}

/** FloatMenuOption Priority from Core providers; ordinary WorkGiver orders
 * are Default, not sorted by their translated names or work-table priority. */
function optionPriority(option:OrderOption):number {
  if(option.low660)return Priority.VeryLow;
  if(option.gesture633?.type==='order-trade')return Priority.InitiateSocial;
  if(option.gesture633)return option.gesture633.type==='order-carry633'||option.gesture633.type==='order-carried-to-bed633'||option.gesture633.type==='order-carried-to-casket643'||option.gesture633.type==='order-carried-to-pod643'?Priority.RescueOrCapture:Priority.High;
  if(option.offerHelpPatientId447!==undefined||option.rescuePatientId!==undefined||option.capturePatientId!==undefined||option.animalRescueId!==undefined)return Priority.RescueOrCapture;
  if(option.arrestPatientId!==undefined||option.openCasketId!==undefined||option.equipmentItemId!==undefined&&option.equipmentAction!=='drop')return Priority.High;
  return Priority.Default;
}

/** The context is 3D-page data. x/y are retained for the renderer callback
 * contract and never become browser/CSS layout coordinates. The worker remains
 * the final command authority, including physical contact and reservations. */
export async function nativeOrderPage(
  world: World,
  selectedPawnIds: readonly number[],
  cell: Cell,
  _x: number,
  _y: number,
  queue: boolean,
  targetId: number | undefined,
  client: NativeOrderClient,
  show: (page: NativePage) => void
): Promise<void> {
  cancelNativeOrderPage();
  const token = revision, ids = [...new Set(selectedPawnIds)], selection = new Set(ids), at = {x: cell.x, z: cell.z};
  let busy = false, shown = false;
  const invalidate = (): boolean => {
    if (revision !== token) return false;
    revision++;
    retirePage = undefined;
    return true;
  };
  const close = (): void => { if (invalidate() && shown) client.close?.(); };
  retirePage = () => { if (shown) client.close?.(); };
  const current = (): boolean => {
    if (revision !== token) return false;
    if (client.isCurrent?.() === false) { close(); return false; }
    return true;
  };
  const latest = (): World => client.currentWorld ? client.currentWorld() ?? world : world;
  // Core Pawn_JobTracker.TryTakeOrderedJob reads KeyBindingDefOf.QueueOrder
  // (Shift) when the option is chosen, not when the menu opened.
  let chosenWithShift: boolean|undefined;
  const shift = (): boolean => chosenWithShift ?? client.queueHeld?.() ?? queue;
  const read = (): World | undefined => {
    if (!current()) return;
    const live = client.currentWorld ? client.currentWorld() : world;
    if (!live || live.seed !== world.seed || live.width !== world.width || live.height !== world.height || live.tick < world.tick || client.currentSelectedPawnIds && !sameIds(ids, client.currentSelectedPawnIds())) { close(); return; }
    return live;
  };
  // Core FloatMenuMap: the orders open at the mouse as a float menu, not as a
  // modal window; confirmations stay modal dialogs.
  const menuAt = Number.isFinite(_x) && Number.isFinite(_y) && (_x !== 0 || _y !== 0) ? {x: _x, y: _y} : undefined;
  const present = (page: NativePage): void => {
    if (!current()) return;
    shown = true;
    const menu = page.id === 'native-orders' && menuAt;
    show({...page, modal: !menu, ...(menu ? {floatMenu: menuAt} : {}), width: page.width ?? (menu ? 4.6 : 6.2), ...(client.close ? {onClose: close} : {})});
  };
  /** Core Selector.HandleMapClicks: no float menu when there is no option;
   * only this query's own loading page is closed, other windows stay. */
  const nothing = (): void => { if (current()) close(); };
  const message = (title: string, text: string): void => present({id: 'native-orders', title, rows: [{id: 'order-message', label: text}]});
  const fail = (error: unknown): void => {
    if (!current()) return;
    const text = errorText(error); client.report?.(text, true);
    present({id: 'native-orders', title: 'Ordre refusé', rows: [{id: 'order-refusal', label: text}], actions: [{id: 'orders-refresh', label: 'Vérifier de nouveau', onActivate: () => nativeOrderPage(latest(), ids, at, _x, _y, queue, targetId, client, show)}]});
  };
  const finish = (text: string): void => {
    if (!current()) return;
    invalidate(); client.report?.(text);
    if (client.close) client.close();
    else show({id: 'native-order-result', title: 'Ordre accepté', modal: true, rows: [{id: 'order-result', label: text}]});
  };
  type PreparedOrders = Command|readonly Command[]|undefined;
  const run = async (prepare: (live: World) => PreparedOrders | Promise<PreparedOrders>, text: string): Promise<void> => {
    if (busy) return;
    const live = read(); if (!live) return;
    busy = true;
    try {
      const command = await prepare(live);
      if (!command || !read()) return;
      const commands:readonly Command[]=Array.isArray(command)?command:[command as Command];
      let accepted=0;
      for(const order of commands){
        if(!read())return;
        try{await client.command(order);accepted++;}
        catch(error){if(accepted)throw new Error(`${accepted}/${commands.length} ordres acceptés. ${errorText(error)}`);throw error;}
      }
      finish(text);
    } catch (error) { fail(error); }
    finally { busy = false; }
  };
  const commandRow = (id: string, label: string, enabled: boolean, reason: string | undefined, prepare: (live: World) => PreparedOrders | Promise<PreparedOrders>, success: string, detail?: string,priority:number=Priority.Default): NativeRow => ({
    id, label, ...(reason ? {value: reason} : {}), ...(detail ? {detail} : {}),
    controls: [{id: `${id}-execute`, label: enabled ? label : 'Indisponible', disabled: !enabled, hint: reason, floatMenuPriority:priority, onActivate: gesture => { chosenWithShift = gesture===undefined?undefined:!!gesture.shift; return run(prepare, success); }}]
  });

  if (!Number.isInteger(at.x) || !Number.isInteger(at.z) || at.x < 0 || at.z < 0 || at.x >= world.width || at.z >= world.height) { message('Ordres', 'Cette case est hors de la carte.'); return; }
  const selected = world.pawns.filter(pawn => selection.has(pawn.id) && isColonist(pawn) && !pawn.prisoner);
  const tactical = selected.some(pawn => pawn.draft);
  // Schema 346: one selected drafted colonist keeps Core's drafted float menu
  // options (Equip, Wear, DropEquipment, Ingest, CapturePawn: Drafted = true,
  // Multiselect = false) beside its drafted goto and attacks.
  const actor346 = draftedOrdinaryActor346(world, ids, selected);
  const service = world.structures.some(structure => (isAncientCasket256(structure) || isAncientCrate630(structure) || structure.kind === 'cryptosleep-casket' || structure.kind === 'ship-cryptosleep-casket' || isSchema290OrLater(world.schemaVersion) && structure.kind === 'firefoam-popper') && footprintContains(structure, at) && (targetId === undefined || targetId === structure.id))
    || !actor346 && contextConsumesFood(world, selection, at, targetId)
    || targetId === undefined && world.structures.some(structure => (structure.kind === 'mini-turret'||structure.kind==='autocannon-turret'||structure.kind==='uranium-slug-turret') && structure.x === at.x && structure.z === at.z);
  const orderRow = (option: OrderOption, pawnId: number, cell: Cell = at): NativeRow => {
    const direct = option.gesture633 !== undefined || option.work660 && DIRECT_WORK_660.has(option.work660.type === 'order-work-660' ? option.work660.giver : option.work660.type) || option.openCasketId !== undefined || option.consumePileId !== undefined || option.arrestPatientId!==undefined || option.capturePatientId!==undefined;
    const label = option.enabled && !direct ? `${queue ? 'Mettre en file :' : 'Prioriser :'} ${option.label}` : option.label;
    return commandRow(`order-${optionKey(option)}`, label, option.enabled, option.reason, async () => {
      const queued = shift();
      if (Number(world.schemaVersion)<378&&queued && option.openCasketId !== undefined) throw new Error('Ouvrir est un ordre direct ; relâchez Maj.');
      if (Number(world.schemaVersion)<378&&queued && option.consumePileId !== undefined) throw new Error('Consommer est un ordre direct ; relâchez Maj.');
      const fresh = (await client.orderOptions(pawnId, cell.x, cell.z, queued)).find(candidate => optionKey(candidate) === optionKey(option));
      if (!read()) return;
      if (!fresh?.enabled) throw new Error(fresh?.reason ?? 'Ce travail ou cet objet n’est plus disponible sur cette case.');
      return personalOrderCommands378(latest(),optionCommand(fresh, pawnId, queued),queued);
    }, option.arrestPatientId !== undefined ? 'Tentative d’arrestation demandée ; l’acceptation sera vérifiée au contact.' : 'Ordre accepté.', option.warnings?.join(' · '),optionPriority(option));
  };
  /** Core DressOtherPawn: one entry per garment, then the choice of the person. */
  const orderRows633 = (options: readonly OrderOption[], pawnId: number, cell: Cell, back: () => void): NativeRow[] => {
    const rows: NativeRow[] = [], garments = new Map<number, OrderOption[]>(), patients = new Map<number, OrderOption[]>();
    for (const option of options) {
      // Schema 640: Core's Administer_<drug> bills, grouped by person.
      if (option.gesture633?.type === 'order-administer640') {
        const list = patients.get(option.gesture633.patientId);
        if (list) list.push(option); else patients.set(option.gesture633.patientId, [option]);
        continue;
      }
      // Core PickUpSome: a slider from one to what the colonist may carry.
      if (option.gesture633?.type === 'order-pick-up657' && option.pickUpTo657 && option.enabled) {
        const gesture = option.gesture633, id = `order-pick-up-${gesture.pileId}`, most = option.pickUpTo657, page = (count: number): void => {
          if (!current()) return;
          present({id: 'native-orders', title: option.label, rows: [{id: `${id}-count`, label: 'Quantité', compact: true, controls: [{id: `${id}-slider`, label: 'Quantité', kind: 'slider', onActivate: () => undefined, slider: {min: 1, max: most, step: 1, value: count, format: String, update: value => page(value)}}]},
            commandRow(`${id}-some`, `Ramasser ×${count}`, true, undefined, () => ({...gesture, count}), 'Ordre accepté.', undefined, Priority.High)], actions: [{id: `${id}-back`, label: 'Retour', onActivate: back}]});
        };
        rows.push({id: `${id}-partial`, label: option.label, controls: [{id: `${id}-partial-execute`, label: option.label, floatMenuPriority: Priority.High, onActivate: () => page(1)}]});
        continue;
      }
      if (option.gesture633?.type !== 'order-dress633') { rows.push(orderRow(option, pawnId, cell)); continue; }
      const list = garments.get(option.gesture633.itemId);
      if (list) list.push(option); else garments.set(option.gesture633.itemId, [option]);
    }
    for (const [itemId, list] of garments) {
      const pile = latest().piles.find(candidate => candidate.id === itemId), label = `Forcer quelqu’un à porter ${pile ? apparelLabel(pile) : 'ce vêtement'}…`;
      rows.push({id: `order-dress-${itemId}`, label, controls: [{id: `order-dress-${itemId}-execute`, label, floatMenuPriority: Priority.High, onActivate: () => {
        if (!current()) return;
        present({id: 'native-orders', title: label, rows: list.map(option => orderRow(option, pawnId, cell)), actions: [{id: 'order-dress-back', label: 'Retour', onActivate: back}]});
      }}]});
    }
    for (const [patientId, list] of patients) {
      const patient = latest().pawns.find(candidate => candidate.id === patientId), label = `Faire prendre une drogue à ${patient?.name ?? 'cette personne'}…`;
      rows.push({id: `order-administer-${patientId}`, label, controls: [{id: `order-administer-${patientId}-execute`, label, floatMenuPriority: Priority.High, onActivate: () => {
        if (!current()) return;
        present({id: 'native-orders', title: label, rows: list.map(option => orderRow(option, pawnId, cell)), actions: [{id: 'order-administer-back', label: 'Retour', onActivate: back}]});
      }}]});
    }
    return rows;
  };
  /** The worker's own option query, kept to the drafted providers. */
  const draftedRows346 = async (actorId: number, self: boolean, cell: Cell = at): Promise<NativeRow[] | undefined> => {
    const options = await client.orderOptions(actorId, cell.x, cell.z, queue);
    if (!read()) return;
    return orderRows633(options.filter(option => draftedOption346(option, self ? undefined : targetId)), actorId, cell, () => { void nativeOrderPage(latest(), ids, at, _x, _y, queue, targetId, client, show); });
  };

  if (tactical && !service) {
    const tacticalIds = new Set(selected.map(pawn => pawn.id));
    const cell346 = !!actor346 && (targetId === undefined || targetId === actor346.id) && draftedCellContext346(world, actor346, at);
    if (targetId === undefined || cell346) {
      const pawns = tacticalPawns(world, tacticalIds,queue);
      const move = (live: World): Command => {
        const eligible = tacticalPawns(live, tacticalIds,shift());
        if (!eligible.length) throw new Error('Mobilisez un colon libre et capable de se déplacer.');
        return {type: 'draft-move', pawnIds: eligible.map(pawn => pawn.id), target: at, queue: shift()};
      };
      const moved = `${queue ? 'Déplacement en file' : 'Déplacement'} demandé vers ${at.x}, ${at.z}.`;
      if (cell346) {
        message(pawnShortName(actor346!.name), 'Vérification des accès…');
        try {
          const rows = await draftedRows346(actor346!.id, true); if (!rows) return;
          const reason = pawns.length ? undefined : 'Mobilisez un colon libre et capable de se déplacer.';
          rows.push(commandRow('drafted-goto', 'Aller ici', !reason, reason, move, moved,undefined,Priority.GoHere));
          // Core FloatMenu title: the single selected pawn's LabelCap.
          present({id: 'native-orders', title: pawnShortName(actor346!.name), rows});
        } catch (error) { fail(error); }
        return;
      }
      if (!pawns.length) { nothing(); return; }
      await run(move, moved);
      return;
    }
    const policy = tacticalAttackPolicy(world, tacticalIds, targetId, queue), tending = tacticalTendingPolicy(world, tacticalIds, targetId, queue), rescue = tacticalRescuePolicy(world, tacticalIds, targetId, queue);
    const rows: NativeRow[] = [];
    if (policy.reason) rows.push({id: 'tactical-reason', label: policy.reason});
    if (tacticalIds.size === 1) {
      const actor = [...tacticalIds][0]!;
      for (const option of shipCasketOptions277(world, actor, at, queue, targetId)) rows.push(commandRow(`ship-${JSON.stringify(option.command)}`, option.label, option.enabled, option.reason, live => {
        const fresh = shipCasketOptions277(live, actor, at, shift(), targetId).find(candidate => JSON.stringify(candidate.command) === JSON.stringify(option.command));
        if (!fresh?.enabled) throw new Error(fresh?.reason ?? 'Cette action de caisson spatial n’est plus disponible.');
        return personalOrderCommands378(live,fresh.command,shift());
      }, 'Ordre de caisson spatial accepté.',undefined,option.command.type==='order-carry-ship-casket'?Priority.RescueOrCapture:Priority.High));
    }
    if(tacticalIds.size===1){const actor=[...tacticalIds][0]!,help=offerHelpOption447(world,actor,targetId);if(help)rows.push(commandRow('offer-help447',help.label,help.enabled,help.reason,()=>({type:'order-offer-help447',pawnId:actor,patientId:targetId}),'Aide proposée au contact.',undefined,Priority.RescueOrCapture));}
    if (rescue) rows.push(commandRow('tactical-rescue', rescue.label, rescue.enabled, rescue.reason, live => {
      const fresh = tacticalRescuePolicy(live, tacticalIds, targetId, shift());
      if (!fresh?.enabled || fresh.pawnId === undefined) throw new Error(fresh?.reason ?? 'Secours indisponible.');
      return {type: 'order-rescue', pawnId: fresh.pawnId, patientId: fresh.patientId, queue: Number(live.schemaVersion)>=378&&shift()};
    }, `Secours demandé pour ${policy.target}.`,undefined,Priority.RescueOrCapture));
    if (tending) rows.push(commandRow('tactical-tend', tending.label, tending.enabled, tending.reason, live => {
      const fresh = tacticalTendingPolicy(live, tacticalIds, targetId, shift());
      if (!fresh?.enabled || fresh.pawnId === undefined) throw new Error(fresh?.reason ?? 'Soins mobilisés indisponibles.');
      return personalOrderCommands378(live,{type: 'order-drafted-tend', pawnId: fresh.pawnId, patientId: fresh.patientId, queue:false},shift());
    }, `Soins demandés pour ${policy.target}.`));
    if (tending?.medicine) rows.push(commandRow('tactical-tend-dry', `Soigner ${policy.target} (sans médicament)`, true, undefined, live => {
      const fresh = tacticalTendingPolicy(live, tacticalIds, targetId, shift());
      if (!fresh?.enabled || fresh.pawnId === undefined) throw new Error(fresh?.reason ?? 'Soins mobilisés indisponibles.');
      return personalOrderCommands378(live,{type: 'order-drafted-tend', pawnId: fresh.pawnId, patientId: fresh.patientId, queue:false, dry:true},shift());
    }, `Soins sans médicament demandés pour ${policy.target}.`));
    if (!policy.reason) {
      if (policy.drafted < policy.selected) rows.push({id: 'tactical-excluded', label: `${policy.selected - policy.drafted} membre(s) non mobilisé(s) ou indisponible(s) exclus.`});
      const target=combatTarget(world,targetId),attackPriority=target&&selected.some(p=>hostileTarget(p,target,world))?Priority.AttackEnemy:Priority.VeryLow;
      for (const option of policy.options) rows.push(commandRow(`attack-${option.kind}`, option.label, option.enabled, option.reason, live => {
        const fresh = tacticalAttackPolicy(live, tacticalIds, targetId, shift()), accepted = fresh.options.find(candidate => candidate.kind === option.kind);
        if (!accepted?.enabled) throw new Error(fresh.reason ?? accepted?.reason ?? 'Cette attaque n’est plus disponible.');
        return personalOrderCommands378(live,{type: option.kind, pawnIds: accepted.pawnIds, targetId},shift());
      }, `${option.kind === 'shoot' ? 'Tir' : 'Mêlée'} demandé sur ${policy.target}.`,undefined,attackPriority));
    }
    const captive346 = actor346 ? draftedTarget346(world, targetId,actor346) : undefined;
    if (actor346 && captive346) {
      try { const extra = await draftedRows346(actor346.id, false, {x: captive346.x, z: captive346.z}); if (!extra) return; rows.unshift(...extra); }
      catch (error) { fail(error); return; }
    }
    if (!rows.length) { nothing(); return; }
    present({id: 'native-orders', title: tacticalIds.size === 1 ? pawnShortName(selected.find(pawn => tacticalIds.has(pawn.id))!.name) : 'Ordres', rows});
    return;
  }

  const pawn = ids.length === 1 ? world.pawns.find(person => person.id === ids[0]) : undefined;
  // Core FloatMenuMakerMap: the work providers are single-select, a pawn that
  // cannot take orders (prisoner, outsider, mental state) gets no menu.
  if (!pawn || !isColonist(pawn) || pawn.prisoner || pawn.mental?.crisis) { nothing(); return; }
  message(pawnShortName(pawn.name), 'Vérification des accès…');
  try {
    const options = await client.orderOptions(pawn.id, at.x, at.z, queue);
    const live = read(); if (!live) return;
    const rows: NativeRow[] = [];
    let firefoamCount = 0;
    if (isSchema290OrLater(live.schemaVersion)) {
      for (const structure of live.structures.filter(structure => (structure.kind === 'firefoam-popper'||structure.kind==='foam-turret') && footprintContains(structure, at)).sort((a, b) => a.id - b.id)) {
        firefoamCount++;
        const reason = queue&&Number(live.schemaVersion)<378 ? 'Déclenchement direct ; relâchez Maj.' : queryFirefoamUseReason290(live, pawn.id, structure.id);
        rows.push(commandRow(`firefoam-${structure.id}`, 'Déclencher sur place : mousse anti-incendie', !reason, reason, currentWorld => {
          const refusal = shift()&&Number(currentWorld.schemaVersion)<378 ? 'Déclenchement direct ; relâchez Maj.' : queryFirefoamUseReason290(currentWorld, pawn.id, structure.id);
          if (refusal) throw new Error(refusal);
          return personalOrderCommands378(currentWorld,{type: 'firefoam-trigger', pawnId: pawn.id, structureId: structure.id},shift());
        }, 'Déclenchement demandé : trajet et travail au contact.'));
      }
    }
    const ship = shipCasketOptions277(live, pawn.id, at, queue);
    for (const option of ship) rows.push(commandRow(`ship-${JSON.stringify(option.command)}`, option.label, option.enabled, option.reason, currentWorld => {
      const fresh = shipCasketOptions277(currentWorld, pawn.id, at, shift()).find(candidate => JSON.stringify(candidate.command) === JSON.stringify(option.command));
      if (!fresh?.enabled) throw new Error(fresh?.reason ?? 'Cette action de caisson spatial n’est plus disponible.');
      return personalOrderCommands378(currentWorld,fresh.command,shift());
    }, 'Ordre de caisson spatial accepté.',undefined,option.command.type==='order-carry-ship-casket'?Priority.RescueOrCapture:Priority.High));

    const cryptosleep = cryptosleepOptions271(live, pawn.id, at, queue);
    for (const option of cryptosleep) {
      const prepare = (currentWorld: World, confirmed = false): PreparedOrders => {
        const fresh = cryptosleepOptions271(currentWorld, pawn.id, at, shift()).find(candidate => JSON.stringify(candidate.command) === JSON.stringify(option.command));
        if (!fresh?.enabled) throw new Error(fresh?.reason ?? 'Cette action de cryptosommeil n’est plus disponible.');
        if (fresh.confirmLast && fresh.command.type === 'order-enter-cryptosleep') {
          if (confirmed) return personalOrderCommands378(currentWorld,{...fresh.command, confirmLastColonist: true},shift());
          const name = currentWorld.pawns.find(person => person.id === pawn.id)?.name ?? 'Ce colon';
          const cancel: NativeControl = {id: 'cryptosleep-cancel', label: 'Annuler', onActivate: () => nativeOrderPage(latest(), ids, at, _x, _y, queue, targetId, client, show)};
          const accept: NativeControl = {id: 'cryptosleep-confirm', label: 'Entrer en cryptosommeil', onActivate: () => run(next => prepare(next, true), 'Ordre de cryptosommeil accepté.')};
          present({id: 'native-cryptosleep-confirm', title: 'Dernier colon hors des caissons', layout:'message',forcePause:true,onAccept:()=>accept.onActivate(),width:NATIVE_MESSAGE.width,height:NATIVE_MESSAGE.height,rows: [{id: 'last-colon', label: `${name} est le dernier colon libre encore présent hors des caissons. Une autre personne devra ouvrir son caisson sur place. Continuer ?`}], actions: [cancel, accept]});
          return;
        }
        return personalOrderCommands378(currentWorld,fresh.command,shift());
      };
      rows.push(commandRow(`cryptosleep-${JSON.stringify(option.command)}`, option.label, option.enabled, option.reason, currentWorld => prepare(currentWorld), 'Ordre de cryptosommeil accepté.',undefined,option.command.type==='order-carry-cryptosleep'?Priority.RescueOrCapture:Priority.High));
    }

    rows.push(...orderRows633(options, pawn.id, at, () => { void nativeOrderPage(latest(), ids, at, _x, _y, queue, targetId, client, show); }));
    const fire = live.fires?.items.find(candidate => { const position = firePosition(live, candidate); return position?.x === at.x && position.z === at.z; });
    if (fire) rows.push(commandRow(`fire-${fire.id}`, 'Prioriser : éteindre le feu', true, undefined, currentWorld => {
      const currentFire = currentWorld.fires?.items.find(candidate => candidate.id === fire.id), position = currentFire && firePosition(currentWorld, currentFire);
      if (!position || position.x !== at.x || position.z !== at.z) throw new Error('Ce feu n’est plus présent sur cette case.');
      return personalOrderCommands378(currentWorld,{type: 'order-extinguish', pawnId: pawn.id, fireId: fire.id},shift());
    }, 'Extinction prioritaire demandée.'));
    // Core: an empty option list opens no float menu, and the menu carries
    // only its options (disabled ones with their reason), no explanatory line.
    if (!rows.length) { nothing(); return; }
    present({id: 'native-orders', title: pawnShortName(pawn.name), rows});
  } catch (error) { fail(error); }
}
