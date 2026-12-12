import {importWandererJoin464} from './import-wanderer-join-464.ts';
import {plainCoreText} from './core-text.ts';
import {isSourceQuestSchema580,sourceQuestBody580,sourceQuestTitle580,validSourceQuest580,type SourceQuest580} from '../../sim/source-quest-580.ts';
import type {WorldMapRecord} from '../../sim/world-map-state.ts';
import {newEscapeShipSite419} from '../../sim/escape-ship-site-419.ts';
import {importUtilityCharges416} from './convert-items.ts';
import {importPodFlight421} from './import-pod-flights-421.ts';
import {importDelayedReward445} from './import-delayed-rewards-445.ts';
/** Authoritative saved world Sites, not newly generated quest rewards. The
 * ownership record stores the actual source Thing and timeout exactly where
 * the existing Site model can hold them. Historical quest cards that have
 * lost required source witnesses are reported, never reconstructed from
 * guessed destinations/reward rolls. */
import {resolveApparel,resolveWeapon,type ImportContext} from './convert.ts';
import {at,items,num,text,type XmlNode} from './xml.ts';
import {readThing,parseTile,type RwsThing} from './rws-save.ts';
import {lookup,isDropped} from './mapping.ts';
import {ITEM_MAP,APPAREL_MAP,WEAPON_MAP,QUALITY_MAP} from './map-items.ts';
import type {PackedFurniture} from '../../sim/furniture-rules.ts';
import {isolated} from './import-world-people.ts';
import {placeRwsPacked,rwsItemCondition} from './convert-items.ts';
import {ITEM_DEFINITIONS,type ItemId} from '../../sim/items.ts';
import {tradeRequestContent284,tradeRequestFamilyForItem284} from '../../sim/trade-request-content-284.ts';
import {tradeRewardManifest284} from '../../sim/trade-request-holder-284.ts';
import {validateTradeRequests284} from '../../sim/trade-request-save-284.ts';
import type {TradeRequest284,TradeRequests284} from '../../sim/trade-request-state-284.ts';
import {parseActiveApparelColor383} from '../../sim/apparel-active-color-383.ts';
import type {MaterialOwner,MaterialPile} from '../../sim/types.ts';
import {validatePileRecordShape} from '../../sim/material-record-save.ts';
import {planetTileCount} from '../../sim/planet-geography-256.ts';
import {validWorldRelationKind274} from '../../sim/world-diplomacy-274.ts';
import {WORLD_FACTION_DEFINITIONS_256,type WorldFactionRelationKind256} from '../../sim/world-faction-catalog.ts';
import type {ItemStash263,ItemStashThreat263,WorldSite263} from '../../sim/world-sites-state-263.ts';
import {validateWorldSites263} from '../../sim/world-sites-save-263.ts';
import {newQuestCalendar263} from '../../sim/world-quest-calendar-263.ts';
import {readCoreQuestCycle446} from './import-quest-cycle-446.ts';
import type {PeaceTalksSite293} from '../../sim/peace-talks-state-293.ts';
import {effectiveCore297} from '../../sim/core-phase-297.ts';
import {newApparelState} from '../../sim/apparel-rules.ts';
import {newWeaponState} from '../../sim/equipment-rules.ts';

const integer=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v);
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const goodKind=(s:string|undefined):WorldFactionRelationKind256|undefined=>s==='Hostile'?'hostile':s==='Neutral'?'neutral':s==='Ally'?'ally':undefined;
const sourceCore=(ctx:ImportContext,v:number):number=>effectiveCore297(ctx.w)+v-ctx.save.ticksGame;
const pastCore=(ctx:ImportContext,v:number):number=>Math.max(0,Math.min(ctx.w.tick*10,Math.floor(sourceCore(ctx,v)/10)*10));
const sourceWorldObjects=(ctx:ImportContext)=>items(ctx.save.world?.node,'worldObjects/worldObjects');
const sourceQuests=(ctx:ImportContext)=>items(ctx.save.game,'questManager/quests');
const questId=(q:XmlNode)=>num(q,'id')??0;
/** Core lists neither a `hidden` nor a `hiddenInUI` quest in its tabs. */
const unlistedQuest=(q:XmlNode)=>text(q,'hidden')==='True'||text(q,'hiddenInUI')==='True';
/** Schema 580: the active quest's own saved name and description (visible
 * text only), bound to the Site or request that this quest owns. A quest
 * without a usable name keeps Elsewhere's title; nothing is invented. */
function sourceQuestText580(ctx:ImportContext,q:XmlNode|undefined):SourceQuest580|undefined {
 if(!q||!isSourceQuestSchema580(ctx.w.schemaVersion))return undefined;
 const id=questId(q),rawName=text(q,'name'),rawBody=text(q,'description');
 const title=rawName===undefined?undefined:sourceQuestTitle580(plainCoreText(rawName));
 if(!title||!Number.isSafeInteger(id)||id<0)return undefined;
 const body=rawBody===undefined?undefined:sourceQuestBody580(plainCoreText(rawBody));
 const source:SourceQuest580={questId:id,title,...body?{body}:{},...unlistedQuest(q)?{hidden:true as const}:{}};
 return validSourceQuest580(source)?source:undefined;
}

/** The existing engine intentionally allows overlapping goodwill ranges for
 * hostile/neutral/ally. Preserve the original bilateral state (not the kind
 * recomputed by the old initialization thresholds), plus actual identity
 * data and lifecycle fields. No changes for a regenerated planet fallback. */
export function importFactionSnapshot(ctx:ImportContext):void {
 const {w,save,notes,factionIds}=ctx,registry=w.worldFactions;if(!registry||!factionIds)return;
 const source=items(save.world?.node,'factionManager/allFactions'),byLoad=new Map(source.map(n=>[`Faction_${num(n,'loadID')??0}`,n]));
 const loadById=new Map([...factionIds].map(([load,id])=>[id,load])),records=new Map(save.factions.map(f=>[f.loadId,f]));
 let factions=0,relations=0,adjusted=0;
 for(const f of registry.factions){
  const load=loadById.get(f.id),raw=load?byLoad.get(load):undefined;if(!raw)continue;
  const randomKey=num(raw,'randomKey')??0,spectrum=num(raw,'colorFromSpectrum')??0,name=text(raw,'name');
  if(integer(randomKey)&&randomKey>=0&&randomKey<=2147483646)f.randomKey=randomKey;
  if(spectrum>=0&&spectrum<=1&&Number.isFinite(spectrum))f.colorFromSpectrum=spectrum;
  if(name&&name.length<=80)f.name=name;
  else if(name)notes.lost('factions',`Nom source trop long pour le registre de faction (${load}).`);
  if(w.schemaVersion>=482){
   delete f.lastMilitaryAidRequestCore482;
   const clock=at(raw,'lastMilitaryAidRequestTick'),last=num(clock);
   // Core's omitted/default -9999999 means no prior request. Faction time
   // belongs to the shared campaign clock, not a local map's Rare frontier.
   // Keep the paid physical Core remainder; pastCore would lose up to9 ticks.
   if(clock&&!(integer(last)&&last<0)){
    if(integer(last)&&last>=0&&last<=save.ticksGame){
     const adopted=sourceCore(ctx,last);
     if(integer(adopted)&&adopted>=0&&adopted<=effectiveCore297(w)){
      f.lastMilitaryAidRequestCore482=adopted;
      notes.def('factions',`Dernière demande de renforts (${load})`,'exact','Horloge Core de campagne');
     }else notes.def('factions',`Dernière demande de renforts (${load})`,'dropped',undefined,'Horloge Core de campagne non représentable à la frontière physique admise.',1,'model');
    }else notes.def('factions',`Dernière demande de renforts (${load})`,'dropped',undefined,'Horloge Core source de demande de renforts incohérente.',1,'source');
   }
  }
  f.lifecycle259={revision:1,defeated:text(raw,'defeated')==='True',temporary:text(raw,'temporary')==='True'};factions++;
 }
 for(const r of registry.relations){
  const a=loadById.get(r.aId),b=loadById.get(r.bId);if(!a||!b)continue;
  const ar=records.get(a)?.relations.find(x=>x.other===b),br=records.get(b)?.relations.find(x=>x.other===a);
  // Prefer original player-facing direction where a directional relation
  // disagrees: the engine stores a single symmetric pair, never two aliases.
  const actual=a===save.playerFaction?ar??br:b===save.playerFaction?br??ar:ar??br;
  if(!actual)continue;
  const goodwill=Math.round(actual.goodwill),kind=goodKind(actual.kind),fa=registry.factions.find(f=>f.id===r.aId)!,fb=registry.factions.find(f=>f.id===r.bId)!;
  const permanent=WORLD_FACTION_DEFINITIONS_256[fa.def].permanentEnemy||WORLD_FACTION_DEFINITIONS_256[fb.def].permanentEnemy;
  if(!kind||!validWorldRelationKind274(goodwill,kind,w.schemaVersion)||permanent&&goodwill!==-100){adjusted++;continue;}
  if(ar&&br&&(ar.kind!==br.kind||ar.goodwill!==br.goodwill))adjusted++;
  r.goodwill=goodwill;r.kind=kind;relations++;
 }
 notes.mapped('factions',`${factions} identités/lifecycles et ${relations} relations de faction sauvegardées (nature et bonne volonté, sans recalcul des seuils).`);
 if(adjusted)notes.adapted('factions',`${adjusted} relations directionnelles ou valeurs non représentables dans le modèle bilatéral actuel.`);
}

/** One frozen original reward stack, no local stock owner/budget or reward
 * generator. Generic source piles can be divided only at catalogue limits. */
type QuestGoodsOwner=Extract<MaterialOwner,{type:'world-site263'|'trade-request284'}>;
function draftGoods(ctx:ImportContext,owner:QuestGoodsOwner,t:RwsThing,firstId=ctx.w.nextId,heldAt=ctx.w.tick):{piles:MaterialPile[];note?:string}|undefined {
 if(!integer(t.stack)||t.stack<1)return undefined;
 const m=lookup(ITEM_MAP,t.def),apparel=Object.hasOwn(APPAREL_MAP,t.def),weapon=Object.hasOwn(WEAPON_MAP,t.def);
 const gear=apparel?resolveApparel(t):weapon?resolveWeapon(t):undefined;
 if(gear&&'drop'in gear||!gear&&(!m||isDropped(m)))return undefined;
 const item=(gear&&'item'in gear?gear.item:m&&!isDropped(m)?m.to:'') as ItemId,def=ITEM_DEFINITIONS[item];
 if(!def||['corpse','mech-corpse','unfinished','plant','book'].includes(def.kind))return undefined;
 const {condition}=rwsItemCondition(ctx,t,item);
 if(condition.egg)return undefined; // frozen eggs use a distinct owner clock
 const frozen=condition.rot?{...condition.rot,atTick:heldAt,rate:0}:undefined;
 if(frozen)condition.rot=frozen;
 if(gear){
  if(apparel)condition.apparel=newApparelState(item as Parameters<typeof newApparelState>[0],undefined,ctx.w.schemaVersion);
  if(weapon)condition.weapon=newWeaponState(item as Parameters<typeof newWeaponState>[0]);
  const state=condition.apparel??condition.weapon;if(!state)return undefined;
  if(t.quality)state.quality=QUALITY_MAP[t.quality]??'normal';
  importUtilityCharges416(t,item,condition.apparel);
  if(t.hp!==undefined)state.hitPoints=clamp(Math.round(t.hp),1,state.hitPoints);
  if(owner.type==='trade-request284'&&condition.apparel&&text(t.node,'colorActive')==='True'){
   const color=parseActiveApparelColor383(text(t.node,'color'));if(!color)return undefined;
   condition.apparel.activeColor383=color;
  }
  delete condition.damage;
 }
 const out:MaterialPile[]=[];let remaining=t.stack;
 while(remaining>0&&out.length<64){const quantity=Math.min(remaining,def.stackLimit);remaining-=quantity;
  out.push({id:firstId+out.length,kind:def.kind,item,quantity,owner:{...owner},...structuredClone(condition)});
 }
 if(remaining>0)return undefined;
 const nextId=firstId+out.length,meta={width:1,height:1,tick:heldAt,nextId};
 if(out.some(p=>validatePileRecordShape(p as unknown as Record<string,unknown>,meta,ctx.w.schemaVersion,heldAt,undefined,owner.type==='world-site263'?owner.siteId:undefined,owner.type==='trade-request284'?owner:undefined).length))return undefined;
 const note=gear&&'item'in gear?gear.note:m&&!isDropped(m)&&'adapt'in m?m.adapt:undefined;
 return {piles:out,...note?{note}:{}};
}

function threatFromParts(ctx:ImportContext,node:XmlNode,parts:readonly XmlNode[]):{factionId:number|null;threat:ItemStashThreat263}|undefined {
 const active=parts.filter(p=>!['ItemStash','PossibleUnknownThreatMarker'].includes(text(p,'def')??''));
 if(!active.length)return {factionId:null,threat:{kind:'none'}};
 if(active.length!==1)return;
 const p=active[0]!,def=text(p,'def'),points=num(p,'parms/threatPoints')??num(node,'desiredThreatPoints');
 if(points===undefined||!Number.isFinite(points)||points<0||points>10000)return;
 if(def==='AmbushEdge'||def==='AmbushHidden')return {factionId:null,threat:{kind:def==='AmbushEdge'?'ambush-edge':'ambush-hidden',points}};
 if(def==='Manhunters'||def==='SleepingMechanoids')return {factionId:null,threat:{kind:def==='Manhunters'?'manhunters':'sleeping-mechanoids',points}};
 if(def==='Outpost'||def==='Turrets'||def==='BanditCamp'&&ctx.w.schemaVersion>=411){
  const source=text(node,'faction'),id=source?ctx.factionIds?.get(source):undefined;if(id===undefined)return;
  return {factionId:id,threat:{kind:def==='Turrets'?'turrets':'outpost',factionId:id,points}};
 }
 return undefined;
}
const partOfClass=(q:XmlNode|undefined,cls:string)=>items(q,'parts').find(p=>p.attrs?.Class===cls);
function expiration(q:XmlNode|undefined,node:XmlNode):number|undefined {
 const direct=num(node,'timeoutEndTick');if(direct!==undefined&&direct>=0)return direct;
 const timer=partOfClass(q,'QuestPart_WorldObjectTimeout'),enable=num(timer,'enableTick'),delay=num(timer,'delayTicks');
 return text(timer,'state')==='Enabled'&&integer(enable)&&integer(delay)&&delay>0?enable+delay:undefined;
}

export interface SecondaryShipPlan {commit():void}
type SecondaryShipImporter=(ctx:ImportContext,parent:string,site:ItemStash263)=>SecondaryShipPlan|undefined;
export function bindImportedEscapeShip(ctx:ImportContext,site:ItemStash263,map:Pick<WorldMapRecord,'id'|'createdAt'>):WorldMapRecord|undefined {
 const {w}=ctx;
 if(!w.worldFactions||!site.escapeShip419)return;
 // EscapeShipComp.PostMapGenerate marks exactly the actual reactor.
 const marked=ctx.map.things.filter(t=>t.def==='Ship_Reactor'&&text(t.node,'charlonsReactor')==='True');
 const reactorId=marked.length===1?ctx.thingIds.get(marked[0]!.id):undefined;
 if(reactorId===undefined||!w.structures.some(s=>s.kind==='ship-reactor'&&s.id===reactorId))return;
 site.mapId=map.id;site.factionId=w.worldFactions.playerFactionId;site.escapeShip419.reactorId=reactorId;
 return {id:map.id,tile:site.tile,kind:'quest-site',createdAt:map.createdAt,visit:null,
  encounters261:{revision:1},target263:{revision:1,kind:'quest-site',siteId:site.id,retained:{passStory:false,next:null,destination:null}}};
}

function importSite(ctx:ImportContext,node:XmlNode,q:XmlNode|undefined,secondary?:SecondaryShipImporter):{site?:WorldSite263;visitedMap?:WorldMapRecord;secondary?:SecondaryShipPlan;reason?:string} {
 const {w}=ctx,registry=w.worldSites263!,def=text(node,'def'),parts=items(node,'parts'),stash=parts.find(p=>text(p,'def')==='ItemStash');
 const bandit=w.schemaVersion>=411&&parts.some(p=>text(p,'def')==='BanditCamp');
 const escapeShip=w.schemaVersion>=419&&def==='EscapeShip';
 if(!escapeShip&&def!=='PeaceTalks'&&(def!=='Site'||!stash&&!bandit))return {reason:`Type de site ${parts.map(p=>text(p,'def')).join('/')||def||'?'} sans propriétaire équivalent.`};
 const tile=parseTile(text(node,'tile')),createdRaw=num(node,'creationGameTicks'),expiryRaw=expiration(q,node);
 if(tile===undefined||!w.planet||tile>=planetTileCount(w.planet)||createdRaw===undefined)return {reason:'Case ou date de création source inconnue.'};
 const onTile=w.worldMaps?.sites.find(s=>s.tile===tile);
 const importedShipMap=escapeShip&&w.schemaVersion>=420&&text(node,'faction')===ctx.save.playerFaction
   &&ctx.map.parent===`WorldObject_${num(node,'ID')}`&&onTile?.id===w.worldMaps?.rootMapId?onTile:undefined;
 if(onTile&&!importedShipMap||w.worldFactions?.settlements.some(s=>s.tile===tile)||registry.entries.some(s=>s.tile===tile&&!('closed'in s&&s.closed)))return {reason:'La case appartient déjà à un autre propriétaire du monde.'};
 if(escapeShip){
  const site=newEscapeShipSite419(registry.nextId,tile,pastCore(ctx,createdRaw),w.tick*10);
  const comps=items(node,'comps'),saved=comps.find(c=>c.attrs?.Class?.endsWith('EnterCooldownComp'));
  const end=num(saved,'endTick'),remaining=num(saved,'ticksLeft');
  const until=end||((remaining??0)>0?ctx.save.ticksGame+remaining!:undefined);
  if(until!==undefined&&sourceCore(ctx,until)>effectiveCore297(w))site.enterCooldownUntilCore=sourceCore(ctx,until);
  const faction=text(node,'faction');
  if(faction&&faction!=='null'){
   const visitedMap=importedShipMap?bindImportedEscapeShip(ctx,site,importedShipMap):undefined;
   if(visitedMap)return {site,visitedMap};
   if(faction===ctx.save.playerFaction&&secondary){
    try{
     const plan=secondary(ctx,`WorldObject_${num(node,'ID')}`,site);
     if(plan)return {site,secondary:plan};
    }catch(error){
     return {reason:`Carte du vaisseau visité refusée : ${error instanceof Error?error.message:String(error)}`};
    }
   }
   return {reason:'Vaisseau déjà visité : sa carte locale et son réacteur marqué doivent être repris ensemble.'};
  }
  return {site};
 }
 if(expiryRaw===undefined||sourceCore(ctx,expiryRaw)<=effectiveCore297(w))return {reason:'Délai de mission vivant introuvable ou déjà expiré.'};
 const createdAtCore=pastCore(ctx,createdRaw),expiresAtCore=sourceCore(ctx,expiryRaw),id=registry.nextId;
 if(def==='PeaceTalks'){
  const sourceFaction=text(node,'faction'),factionId=sourceFaction?ctx.factionIds?.get(sourceFaction):undefined;
  const tag=items(q,'tags').map(text=>text.text.trim()).find(t=>t.startsWith('PeaceTalks_'));
  if(factionId===undefined||!tag)return {reason:'Faction ou identité de pourparlers absente.'};
  const site:PeaceTalksSite293={kind:'peace-talks',id,tile,factionId,createdAtCore,expiresAtCore,mapId:null,questTag:tag};
  return {site};
 }
 const threat=threatFromParts(ctx,node,parts);if(!threat)return {reason:'Composition de menace du site pas encore représentable.'};
 const originals=(bandit?items(partOfClass(q,'QuestPart_DropPods'),'items'):items(stash,'things/innerList')).map(n=>readThing(n));
 if(!bandit&&!originals.length)return {reason:'Contenu physique de la cache non disponible.'};
 const absent:string[]=[],packed:PackedFurniture[]=[],packedOwners:ImportContext[]=[];
 const packedIds=new Set<string>();
 const startId=w.nextId,piles:MaterialPile[]=[],links:{original:RwsThing;item:MaterialPile;note?:string}[]=[];
 for(const t of originals){
  if(ctx.thingIds.has(t.id)||packedIds.has(t.id)||links.some(x=>x.original.id===t.id)){w.nextId=startId;return {reason:'Un objet de récompense appartient déjà à un autre propriétaire.'};}
  if(bandit&&t.def==='MinifiedThing'){
   const pending=isolated(ctx),center={x:Math.floor(w.width/2),z:Math.floor(w.height/2)};
   const pack=placeRwsPacked(pending,t,{type:'ground',...center});
   if(!pack||[...pending.thingIds.keys()].some(ref=>ctx.thingIds.has(ref)||packedIds.has(ref)||links.some(l=>l.original.id===ref))){absent.push(t.def);continue;}
   for(const ref of pending.thingIds.keys())packedIds.add(ref);
   pack.owner={type:'ground',x:0,z:0};packed.push(pack);packedOwners.push(pending);w.nextId=pending.w.nextId;
   continue;
  }
  const goods=draftGoods(ctx,{type:'world-site263',siteId:id},t);if(!goods||piles.length+goods.piles.length>64){if(bandit){absent.push(t.def);continue;}w.nextId=startId;return {reason:`Contenu de cache ${t.def} (${t.stack}) non représentable, pas de récompense de substitution.`};}
  w.nextId+=goods.piles.length;piles.push(...goods.piles);links.push({original:t,item:goods.piles[0]!,...goods.note?{note:goods.note}:{}});
 }
 const site:ItemStash263={kind:'item-stash',id,tile,...threat,createdAtCore,mapId:null,expiresAtCore,heldAtCore:w.tick*10,items:piles,
  ...bandit?{bandit411:{requesterId:ctx.factionIds?.get(text(node,'requestingFaction')??'')??null,rewardMapId:w.worldMaps?.rootMapId??0,...packed.length?{packedRewards:packed}:{}}}:{}};
 // Commit identity links only after the complete owner passes its validator.
 const candidate={...registry,nextId:id+1,entries:[...registry.entries,site]},errors=validateWorldSites263(candidate,w,new Set(),effectiveCore297(w));
 if(errors.length){w.nextId=startId;return {reason:`Validation du propriétaire du site : ${errors[0]}`};}
 for(const pending of packedOwners){
  for(const [ref,id] of pending.thingIds)ctx.thingIds.set(ref,id);
  for(const row of pending.notes.tallies.get('items')?.values()??[])ctx.notes.def('items',row.def,row.status,row.to,row.note,row.count,row.origin);
  ctx.notes.countBefore('items');ctx.notes.countAfter('items');
 }
 for(const def of absent)ctx.notes.def('items',`${def} (commission du camp)`, 'dropped',undefined,'Récompense du camp sans propriétaire compatible.');
 for(const {original,item,note} of links){ctx.thingIds.set(original.id,item.id);ctx.notes.countBefore('items');ctx.notes.countAfter('items');ctx.notes.def('items',`${original.def} (site)`,note?'adapted':'exact',item.item,note);}
 return {site};
}

/** The settlement component is the live contract. The accepted Quest and
 * the selected reward parts must independently describe those same goods. */
function importAcceptedTradeRequest(ctx:ImportContext,q:XmlNode):string|undefined {
 const {w,notes}=ctx,quest=questId(q),registry=w.worldFactions,homeMapId=w.worldMaps?.rootMapId;
 if(!ctx.geographic||!registry||homeMapId==null)return 'La commande requiert sa planète et sa colonie d’origine.';
 const offered=num(q,'appearanceTick'),accepted=num(q,'acceptanceTick'),offerExpires=num(q,'acceptanceExpireTick');
 if(!integer(offered)||!integer(accepted)||accepted<offered||!integer(offerExpires))return 'Offre ou acceptation absente du dossier Core.';
 const request=partOfClass(q,'QuestPart_InitiateTradeRequest'),source=text(request,'settlement'),requested=text(request,'requestedThingDef');
 const settlementNode=sourceWorldObjects(ctx).find(n=>text(n,'def')==='Settlement'&&`WorldObject_${num(n,'ID')}`===source);
 const quantity=num(request,'requestedCount'),duration=num(request,'requestDuration'),expiry=num(settlementNode,'expiration');
 if(!settlementNode||!integer(quantity)||!integer(duration)||expiry!==accepted+duration||text(settlementNode,'requestThingDef')!==requested||num(settlementNode,'requestCount')!==quantity)
  return 'La commande du dossier diffère du contrat actif du village.';
 const tile=parseTile(text(settlementNode,'tile')),factionId=ctx.factionIds?.get(text(settlementNode,'faction')??'');
 const settlement=registry.settlements.find(s=>s.tile===tile&&s.factionId===factionId);
 if(!settlement)return 'Le village destinataire du contrat est absent.';
 const mapping=lookup(ITEM_MAP,requested),apparel=lookup(APPAREL_MAP,requested),weapon=lookup(WEAPON_MAP,requested);
 const gear=apparel&&!isDropped(apparel)?apparel.to:weapon&&!isDropped(weapon)?weapon.to:undefined;
 const family=mapping&&!isDropped(mapping)?tradeRequestFamilyForItem284(mapping.to):gear?'item'in gear?tradeRequestFamilyForItem284(gear.item):'armor'in gear?gear.armor:gear.family:undefined;
 const content=tradeRequestContent284(family);
 if(!content)return 'La marchandise demandée est hors catalogue de commandes.';
 const fulfill=`Quest${quest}.settlement.TradeRequestFulfilled`,choicePart=partOfClass(q,'QuestPart_Choice');
 const [choice,...otherChoices]=items(choicePart,'choices'),rewards=items(choice,'rewards');
 if(!choice||otherChoices.length||text(choicePart,'inSignalChoiceUsed')!==fulfill||rewards.length!==1||rewards[0]?.attrs?.Class!=='Reward_Items')
  return 'Le choix de récompense actif ne peut pas être établi à partir des pièces Core.';
 const giveParts=items(q,'parts').filter(p=>p.attrs?.Class==='QuestPart_GiveToCaravan'&&text(p,'inSignal')===fulfill);
 const originals=giveParts.flatMap(p=>items(p,'items').map(n=>readThing(n))),refs=items(rewards[0],'items').map(n=>text(n));
 if(giveParts.some(p=>{const caravan=text(p,'caravan');return caravan!==undefined&&caravan!=='null';})
  ||!originals.length||refs.length!==originals.length||new Set(refs).size!==refs.length||originals.some(t=>!t.id||!refs.includes(`Thing_${t.id}`)||ctx.thingIds.has(t.id)))
  return 'Les objets du choix et ceux du donneur ne concordent pas.';
 const startAt=sourceCore(ctx,offered),prior=w.tradeRequests284;
 const id=prior?.nextId??1,optionId=1,owner={type:'trade-request284' as const,requestId:id,optionId};
 const piles:MaterialPile[]=[],links=new Map<string,MaterialPile>();
 for(const t of originals){
  const goods=draftGoods(ctx,owner,t,w.nextId+piles.length,Math.floor(startAt/10));
  if(!goods||goods.note||links.has(t.id)||piles.length+goods.piles.length>64)return `Récompense ${t.def} hors du contrat représentable.`;
  piles.push(...goods.piles);links.set(t.id,goods.piles[0]!);
 }
 const sourceText=sourceQuestText580(ctx,q);
 const entry:TradeRequest284={id,homeMapId,settlementId:settlement.id,factionId:settlement.factionId,tile:settlement.tile,settlementName:settlement.name,
  coreAccepted393:{questId:quest},...sourceText?{sourceQuest580:sourceText}:{},offeredAtCore:startAt,offerExpiresAtCore:sourceCore(ctx,offerExpires),durationCore:duration,
  family:content.family,quantity,baseMarketValue:content.baseMarketValue,options:[{id:optionId,goodwill:0,original:piles.map(tradeRewardManifest284),items:piles}],
  dismissed:text(q,'dismissed')==='True',status:'accepted',acceptedAtCore:sourceCore(ctx,accepted),expiresAtCore:sourceCore(ctx,expiry),selectedOptionId:optionId,cleanup:[]};
 const draft:TradeRequests284={revision:1,adoptedAtCore:Math.min(Math.floor(startAt/10)*10,prior?.adoptedAtCore??Infinity),nextId:id+1,entries:[...prior?.entries??[],entry]};
 const nextId=w.nextId+piles.length,validation={...w,nextId,tradeRequests284:draft};
 const errors=validateTradeRequests284(draft,validation,new Set());
 if(errors.length)return `Contrat Core absent du registre. ${errors[0]}`;
 w.nextId=nextId;w.tradeRequests284=draft;
 for(const [key,pile] of links){ctx.thingIds.set(key,pile.id);notes.countBefore('items');notes.countAfter('items');notes.def('items',`${pile.item} (commande)`,'exact',pile.item,'Original conservé chez le donneur jusqu’à la livraison.');}
 return undefined;
}

/** Count source roots as historical occurrences without creating a fake
 * selected quest. Source history lacks rejected opportunity draws and the
 * current calendar has narrower supported roots; disclose the adaptation. */
function importQuestCalendar(ctx:ImportContext,quests:readonly XmlNode[]):void {
 const {w,notes}=ctx,registry=w.worldSites263!;
 if(!registry.quest)return;
 const core=w.tick*10,original=registry.quest;
 const state=newQuestCalendar263(core,w.seed,w.pawns.filter(p=>(p.faction??'colony')==='colony'&&!p.prisoner&&p.state!=='dead').map(p=>p.id));state.rng=original.rng;
 if(w.schemaVersion>=446){
  const source=readCoreQuestCycle446(ctx.save,core);
  if(source){state.coreCycle446=source;notes.def('history','Graine des cycles mondiaux de quêtes Core','exact',String(source.worldRandom),'Valeur persistante signée du monde, même cible World et composant Core-only 20 ; les tirages de sélection restent privés.');}
 }
 const kind=(q:XmlNode):string|undefined=>{const root=text(q,'root');return root==='OpportunitySite_ItemStash'?'item-stash':root==='TradeRequest'?'trade-request':root==='OpportunitySite_PeaceTalks'?'peace-talks':undefined;};
 const supported=quests.filter(q=>kind(q)!==undefined).sort((a,b)=>(num(a,'appearanceTick')??0)-(num(b,'appearanceTick')??0)||questId(a)-questId(b));
 state.siteOffers=supported.length;state.opportunities=supported.length;state.recent=supported.slice(-5).reverse().map(q=>kind(q)!);
 const last=supported.at(-1),stamp=num(last,'appearanceTick');if(stamp!==undefined)state.previousHitInterval=Math.floor(pastCore(ctx,stamp)/1000);
 const adapt=num(ctx.save.game,'storyWatcher/watcherPopAdaptation/adaptDays');if(adapt!==undefined&&adapt>=0)state.populationAdaptationDays=Math.round(adapt*2)/2;
 registry.quest=state;
 notes.adapted('history',`Agenda des quêtes : ${supported.length} offres passées identifiables, mémoire récente des familles prises en charge et adaptation de population reprises ; RNG, consultations sans offre et dates non sauvegardées ne peuvent être déduits.`);
}

/** Cold conversion hook after the real source clock and faction/actor
 * namespaces are ready. Never reroll an actual reward or call a producer. */
import {emptyHistory407} from '../../sim/history-407.ts';
import {QUEST_RECEIPT_LIMIT_408,isQuestOutcome408,validQuestReceipt408,type QuestReceipt408} from '../../sim/quest-receipts-408.ts';

function retainClosedQuest408(ctx:ImportContext,q:XmlNode,id:number,root:string,title:string):boolean {
 if(ctx.w.schemaVersion<408||root==='?')return false;
 const rawOutcome=text(q,'endOutcome'),rawBody=text(q,'description'),body=rawBody===undefined?undefined:plainCoreText(rawBody).trim(),acceptedBy=text(q,'acceptedBy');
 const receipt:QuestReceipt408={id,root:root.slice(0,200),title:plainCoreText(title).trim().slice(0,300),
  outcome:isQuestOutcome408(rawOutcome)?rawOutcome:'Unknown',
  parts:items(q,'parts').flatMap(p=>p.attrs?.Class?[p.attrs.Class.slice(0,200)]:[]).slice(0,128),
  ...body?{body:body.slice(0,8192)}:{},...acceptedBy&&acceptedBy!=='null'?{acceptedBy:acceptedBy.slice(0,200)}:{},
  // From 580 a quest the player removed from Core's history (hiddenInUI) is
  // left out of the tab as well, like ShouldListNow does.
  ...text(q,'hidden')==='True'||isSourceQuestSchema580(ctx.w.schemaVersion)&&text(q,'hiddenInUI')==='True'?{hidden:true}:{}};
 for(const [xml,key] of [['appearanceTick','appearanceCore'],['acceptanceTick','acceptanceCore'],['cleanupTick','cleanupCore']] as const){
  const v=num(q,xml);if(v!==undefined&&Number.isSafeInteger(v)&&v>=0)receipt[key]=v;
 }
 const list=ctx.w.history407?.quests408;
 if(!validQuestReceipt408(receipt)||list&&(list.length>=QUEST_RECEIPT_LIMIT_408||list.some(q=>q.id===id)))return false;
 const history=ctx.w.history407??=emptyHistory407(Math.max(0,ctx.save.gameStartAbsTick));
 (history.quests408??=[]).push(receipt);
 return true;
}

export function importRwsWorldQuests(ctx:ImportContext,secondary?:SecondaryShipImporter,finishWorldPeople?:()=>void):Set<string> {
 importFactionSnapshot(ctx);
 const {w,notes}=ctx,quests=sourceQuests(ctx),nodes=sourceWorldObjects(ctx).filter(n=>text(n,'def')!=='Settlement');
 const restored=new Set<number>(),titledQuests=new Set<number>(),objectReasons=new Map<string,string>(),recovered=new Set<string>();
 if(w.planet&&w.worldFactions&&ctx.factionIds){
  const old=w.worldSites263;w.worldSites263={revision:1,nextId:1,entries:[],...old?.quest?{quest:old.quest}:{}};
  importQuestCalendar(ctx,quests);
  const flights=nodes.filter(n=>text(n,'def')==='TravellingTransporters');
  for(const n of nodes){
   if(text(n,'def')==='TravellingTransporters')continue;
   notes.countBefore('world');const sourceId=num(n,'ID')??0,sourceRef=`WorldObject_${sourceId}`,q=quests.find(q=>text(partOfClass(q,'QuestPart_SpawnWorldObject'),'worldObject')===sourceRef);
   const candidate=importSite(ctx,n,q,secondary);
   if(candidate.site){const state=w.worldSites263,entry=candidate.site;
    // Schema 580: the owning quest's own title and text ride with its Site
    // (an item stash; PeaceTalks too from schema 583).
    const titledKind=entry.kind==='item-stash'||entry.kind==='peace-talks'&&Number(w.schemaVersion)>=583;
    const source=titledKind?sourceQuestText580(ctx,q):undefined;
    if(source&&(entry.kind==='item-stash'||entry.kind==='peace-talks')&&!state.entries.some(s=>(s.kind==='item-stash'||s.kind==='peace-talks')&&s.sourceQuest580?.questId===source.questId))entry.sourceQuest580=source;
    const next={...state,nextId:state.nextId+1,entries:[...state.entries,entry]};
    const map=candidate.visitedMap,maps=w.worldMaps;
    const visitedMaps=map&&maps?{...maps,sites:maps.sites.map(s=>s.id===map.id?map:s)}:undefined;
    const errors=candidate.secondary?[]:validateWorldSites263(next,visitedMaps?{...w,worldMaps:visitedMaps}:w,new Set(),effectiveCore297(w));
    if(!errors.length){
     if(candidate.secondary){candidate.secondary.commit();recovered.add(sourceRef);}
     if(visitedMaps){
      w.worldMaps!.sites=visitedMaps.sites;
      // The discarded generator's Crashlanded scaffold belongs to settlements.
      delete w.scenario;
     }
     state.entries.push(entry);state.nextId++;notes.countAfter('world');
     const ship=entry.kind==='item-stash'&&entry.escapeShip419,titled=(entry.kind==='item-stash'||entry.kind==='peace-talks')&&!!entry.sourceQuest580;
     notes.def('world',`${text(n,'def')} #${sourceId}`,'adapted',ship?'vaisseau d’évasion':entry.kind,
      map||candidate.secondary?'Même carte et réacteur déjà marqué, repris sans régénération.':ship?'Même case et vaisseau sans échéance. Carte générée lors de la visite.':`Même case ${entry.tile} et délai. ${entry.kind==='item-stash'?titled?'Contenu réel, titre et texte de quête repris ; génération future de la carte encore adaptée.':'Contenu réel repris ; génération future de la carte et titre de quête encore adaptés.':entry.kind==='peace-talks'&&titled?'Titre et texte de quête repris.':''}`);
     if(q){restored.add(questId(q));if(titled)titledQuests.add(questId(q));}continue;
    }
    candidate.reason=`Validation de l’objet du monde : ${errors[0]}`;
   }
   const caravan=n.attrs?.Class==='Caravan'||text(n,'def')==='Caravan';
   const reason=caravan?'ElseWhere possède les groupes de caravane, mais leurs membres, fret et itinéraires RWS ne sont pas encore composés par l’importeur.':candidate.reason??'Type d’objet du monde non pris en charge.';objectReasons.set(sourceRef,reason);notes.def('world',`${text(n,'def')} #${sourceId}`,'dropped',undefined,reason,1,caravan?'importer':undefined);
  }
  for(const n of flights){
   notes.countBefore('world');
   const def=`TravellingTransporters #${num(n,'ID')??0}`,reason=importPodFlight421(ctx,n);
   if(reason)notes.def('world',def,'dropped',undefined,reason,1,'importer');
   else{
    notes.countAfter('world');
    notes.def('world',def,'adapted','capsules en vol','Propriétaires, destination et durée restante repris. Manifestes du groupe réunis.');
   }
  }
 }else for(const n of nodes){notes.countBefore('world');notes.def('world',`${text(n,'def')} #${num(n,'ID')??0}`,'dropped',undefined,'Planète exacte requise pour importer les objets du monde.');}
 finishWorldPeople?.();
 for(const q of quests){
  const id=questId(q),root=text(q,'root')??'?',name=text(q,'name')??root,ended=text(q,'ended')==='True',outcome=text(q,'endOutcome')??'Indéterminé';
  notes.countBefore('history');
  const wandererError=!ended&&root==='WandererJoins'?importWandererJoin464(ctx,q):undefined;
  if(!ended&&root==='WandererJoins'&&!wandererError){
   notes.countAfter('history');notes.def('history',`Quête ${id} : ${name}`,'adapted',root,'Même personne, mêmes biens et même lettre de décision. Entrée à pied selon la carte Elsewhere.');continue;
  }
  const delayedError=!ended&&root==='DelayedRewardDropPods'?importDelayedReward445(ctx,q):undefined;
  if(!ended&&root==='DelayedRewardDropPods'&&!delayedError){
   notes.countAfter('history');notes.def('history',`Quête ${id} : ${name}`,'adapted',root,'Délai Core, signaux et objets originaux repris. Capsules physiques à l’échéance ; placement local selon Elsewhere.');continue;
  }
  const unlisted=unlistedQuest(q)?' Quête cachée dans RimWorld : absente de l’onglet Quêtes, comme dans Core.':'';
  if(restored.has(id)){notes.countAfter('history');notes.def('history',`Quête ${id} : ${name}`,'adapted',root,titledQuests.has(id)?'Mission active et contenu physique repris ; titres et textes d’origine repris.'+unlisted:'Mission active et contenu physique repris ; le modèle ne porte pas les titres et textes de quête originaux.');continue;}
  const tradeError=!ended&&root==='TradeRequest'?importAcceptedTradeRequest(ctx,q):undefined;
  if(!ended&&root==='TradeRequest'&&!tradeError){
   const titled=w.tradeRequests284?.entries.some(r=>r.sourceQuest580?.questId===id);
   notes.countAfter('history');notes.def('history',`Quête ${id} : ${name}`,'adapted',root,titled?'Acceptation, échéance et récompense physique reprises ; titre et texte d’origine repris.'+unlisted:'Acceptation, échéance et récompense physique reprises. La carte est formulée par Elsewhere.');continue;
  }
  if(ended&&retainClosedQuest408(ctx,q,id,root,name)){
   notes.countAfter('history');notes.def('history',`Quête ${id} : ${name}`,'adapted',root,'Dossier clôturé et dates disponibles conservés ; la clôture ne recrée aucune récompense consommée.');
   continue;
  }
  const destination=text(partOfClass(q,'QuestPart_SpawnWorldObject'),'worldObject');
  const request=partOfClass(q,'QuestPart_InitiateTradeRequest'),requested=text(request,'requestedThingDef'),quantity=num(request,'requestedCount');
  const requestedMapping=requested?lookup(ITEM_MAP,requested):undefined;
  const requestFamily=requestedMapping&&!isDropped(requestedMapping)?tradeRequestFamilyForItem284(requestedMapping.to):undefined;
  const reason=ended?`Quête historique (${outcome}) : reçu complet (propriétaires, récompenses ou site d’origine) non conservé par Core après nettoyage ; aucun faux historique produit.`:wandererError??delayedError??tradeError??(destination&&objectReasons.get(destination)||'Type ou état de quête sans propriétaire complet dans Elsewhere.');
  notes.def('history',`Quête ${id} : ${name}`,'dropped',root,reason,1,!ended&&root==='TradeRequest'?(!requested||quantity===undefined?'source':requestFamily?'importer':'both'):undefined);
 }
 return recovered;
}
