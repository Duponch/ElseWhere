import {METAL_FLAK_HELMET_RENDER_ALIAS_503} from '../sim/metal-flak-helmet-503';
import {isNewMetalKnife502} from '../sim/metal-knife-content-502';
import {isUtilityApparel416} from '../sim/utility-apparel-content-416.ts';
import {isMortarShell404,MORTAR_BARREL_404} from '../sim/mortar-shells-404';
import {isNeolithicWeapon403,neolithicWeapon403} from '../sim/neolithic-weapons-403';
import {isBreachAxe402,breachAxeMaterial402} from '../sim/breach-axe-402';
import {isCoreDrug395} from '../sim/core-drugs-395';
import {eggSpeciesForItem256} from '../sim/animal-egg-content-v256';
import {ANIMAL_MEAT_ITEMS_256} from '../sim/animal-items-v256';
import {TREE_CARGO_START,TREE_CARGO_LIMIT,treeCargoKind,treeVisualParts,type TreeVisualTraits} from './tree-presentation';
import {ITEM_DEFINITIONS,type ItemId} from '../sim/items';
import {blockParts} from './block-presentation';
import {chunkParts} from './chunk-presentation';
import {weaponVisual} from './weapon-shape';
import {isSpacerFabric383,isSpecialApparel383} from '../sim/special-textiles-383';
import type {Placement} from './primitives';
import {newItemParts} from './new-assets/item-models';

/** Schema 353: a carried cowboy or bowler hat (or its workpiece) shows the
 * cloth tuque's cargo model; on the ground it keeps its own shape and colour.
 * Sharing the template avoids allocating additional resident vertices. */
const MARINE_CARGO:Readonly<Partial<Record<ItemId,ItemId>>>=Object.freeze({
 ...METAL_FLAK_HELMET_RENDER_ALIAS_503,
 'shield-belt':'flak-vest','unfinished-shield-belt':'flak-vest',
 'marine-armor':'recon-armor','marine-helmet':'recon-helmet',
 'unfinished-marine-armor':'recon-armor','unfinished-marine-helmet':'recon-helmet',
 chocolate:'pemmican',
});
const FIREARM_CARGO_401:Partial<Record<ItemId,ItemId>>={'charge-rifle':'assault-rifle','charge-lance':'sniper-rifle',minigun:'lmg',
 'frag-grenades':'revolver','emp-grenades':'revolver',molotovs:'revolver',
 'incendiary-launcher':'emp-launcher','smoke-launcher':'emp-launcher','triple-rocket-launcher':'emp-launcher','doomsday-rocket-launcher':'emp-launcher',
};
const plainLeatherCargo403=(item:ItemId):ItemId=>{
  const plain=item.replace('patchleather-','plainleather-') as ItemId;
  return sharedHatCargo353(plain)??plain;
};
const sharedHatCargo353=(id:ItemId):ItemId|undefined=>isNewMetalKnife502(id)?'plasteel-knife':FIREARM_CARGO_401[id]??((id==='orbital-power-beam-targeter'||id==='orbital-bombardment-targeter'||id==='tornado-generator')?'psychic-shock-lance':id==='flak-jacket'||id==='unfinished-flak-jacket'?'cloth-jacket':id==='psychic-foil-helmet'?'flak-helmet':id==='patchleather'?'plainleather':id.startsWith('patchleather-')?plainLeatherCargo403(id):id==='wood-war-mask'||id==='unfinished-war-mask'?'cloth-tuque':id==='unfinished-neolithic-weapon'?'unfinished-mace':isNeolithicWeapon403(id)?neolithicWeapon403(id).family==='club'?'wood-mace':neolithicWeapon403(id).family==='gladius'?'steel-longsword':'steel-spear':isBreachAxe402(id)?`${breachAxeMaterial402(id)}-mace`:id==='unfinished-breach-axe'?'unfinished-mace':(id.startsWith('psychic-')&&!isUtilityApparel416(id))||id.startsWith('neurotrainer-')?'glitterworld-medicine':id==='pila'?'wood-spear':(id.endsWith('-war-veil')||id==='unfinished-war-veil')?'cloth-tuque':(id.endsWith('-robe')||id==='unfinished-robe')?'cloth-duster':(id.endsWith('-hood')||id.endsWith('-tribal-headdress'))?'cloth-tuque':isCoreDrug395(id)?'penoxycyline':(id==='psychoid-leaves'||id==='smokeleaf-leaves')?'hops':MARINE_CARGO[id]??(id.endsWith('-cowboy-hat')||id.endsWith('-bowler-hat')||id.endsWith('-cloth-mask')?'cloth-tuque':isMortarShell404(id)&&id!=='shell-high-explosive'?'shell-high-explosive':id===MORTAR_BARREL_404?'steel':id==='bionic-leg'?'prosthetic-leg':id.startsWith('bionic-')?'prosthetic-arm':sharedDevilstrandCargo358(id)));
/** Schema 358: carried devilstrand and its garments show the cloth bolt and the
 * cloth garment of the same family (hats above: the cloth tuque). The resident
 * cargo geometry has 72 vertices of headroom, too few for new models, and every
 * older item keeps its cargo kind. On the ground they keep their own colour. */
function sharedDevilstrandCargo358(id:string):ItemId|undefined {
  if(id==='devilstrand'||isSpacerFabric383(id))return 'cloth';
  // 383: keep the finite carried geometry, not the old material identity.
  if(isSpecialApparel383(id))return `cloth-${id.slice(id.indexOf('-')+1)}` as ItemId;
  return id.startsWith('devilstrand-')?`cloth-${id.slice(12)}` as ItemId:undefined;
}
/** Distinct simulation Defs can already have byte-identical cargo parts.
 * Keep one actual range for each such group, including the same colours and
 * dimensions. The equality of every pair is a tested contract, not a new
 * visual approximation. Historical non-identical ranges keep their codes. */
export const EXACT_CARGO_GROUPS_383:readonly (readonly ItemId[])[]=Object.freeze([
 ['alphabeaver-meat','alpaca-meat','bison-meat','boomalope-meat','boomrat-meat','capybara-meat','caribou-meat','cassowary-meat','cat-meat','chinchilla-meat','cobra-meat','cougar-meat','donkey-meat','duck-meat','elephant-meat','elk-meat','fennec-fox-meat','goat-meat','grizzly-bear-meat','guinea-pig-meat','horse-meat','husky-meat','ibex-meat','iguana-meat','labrador-retriever-meat','lynx-meat','megasloth-meat','monkey-meat','panther-meat','pig-meat','raccoon-meat','rat-meat','rhinoceros-meat','squirrel-meat','thrumbo-meat','timber-wolf-meat','tortoise-meat','turkey-meat','warg-meat','yak-meat','yorkshire-terrier-meat'],
 ['cassowary-egg-fertilized','cassowary-egg-unfertilized','cobra-egg-fertilized','cobra-egg-unfertilized','duck-egg-fertilized','duck-egg-unfertilized','emu-egg-fertilized','emu-egg-unfertilized','iguana-egg-fertilized','iguana-egg-unfertilized','ostrich-egg-fertilized','ostrich-egg-unfertilized','tortoise-egg-fertilized','tortoise-egg-unfertilized','turkey-egg-fertilized','turkey-egg-unfertilized'],
 ['alpaca-wool','bison-wool','megasloth-wool'],
 ['bear-leather','bird-leather','chinchilla-fur','elephant-leather','guinea-pig-fur','heavy-fur','lizard-leather','panthera-fur','pig-leather','rhinoceros-leather','wolf-leather'],
 ['cloth-duster','unfinished-duster'],['cloth-pants','unfinished-pants'],['cloth-parka','unfinished-parka'],['cloth-shirt','unfinished-shirt'],['cloth-tribalwear','unfinished-tribalwear'],['cloth-tuque','unfinished-tuque'],
 ['flak-helmet','unfinished-flak-helmet'],['flak-pants','unfinished-flak-pants'],['flak-vest','unfinished-flak-vest'],
 ['heavy-fur-duster','megasloth-wool-duster'],['heavy-fur-jacket','megasloth-wool-jacket'],['heavy-fur-pants','megasloth-wool-pants'],['heavy-fur-parka','megasloth-wool-parka'],['heavy-fur-shirt','megasloth-wool-shirt'],['heavy-fur-tribalwear','megasloth-wool-tribalwear'],['heavy-fur-tshirt','megasloth-wool-tshirt'],
 ['legacy-portion','simple-meal'],['recon-armor','unfinished-recon-armor'],['recon-helmet','unfinished-recon-helmet'],['steel-plate-armor','unfinished-plate-armor'],['steel-simple-helmet','unfinished-simple-helmet'],
] as const);
const allCargoItems=Object.keys(ITEM_DEFINITIONS) as ItemId[];
const historicalVisualIds=allCargoItems.filter(id=>!id.endsWith('-corpse')&&(sharedHatCargo353(id)??id)===id).sort();
const historicalKinds=new Map(historicalVisualIds.map((item,ordinal)=>{
  const kind=200+ordinal;
  return [item,kind<TREE_CARGO_START?kind:kind+TREE_CARGO_LIMIT-TREE_CARGO_START] as const;
}));
const exactCargoAliases=new Map<ItemId,ItemId>();for(const group of EXACT_CARGO_GROUPS_383)for(const item of group.slice(1))exactCargoAliases.set(item,group[0]!);
/** Explicit visual order, independent of save IDs and insertion order. */
export const ITEM_VISUAL_IDS:readonly ItemId[]=Object.freeze(historicalVisualIds.filter(id=>!exactCargoAliases.has(id)));
// One lookup per actual cargo update: no repeated name/family tests.
const cargoKinds=new Map<ItemId,number>();for(const item of allCargoItems){const old=sharedHatCargo353(item)??item,base=exactCargoAliases.get(old)??old,kind=historicalKinds.get(base);if(kind!==undefined)cargoKinds.set(item,kind);}
export const itemCargoKind=(item:ItemId):number=>item==='minified-tree'?treeCargoKind():cargoKinds.get(item)??0;

type ItemArt='wood'|'book'|'cloth'|'leaf'|'corn'|'hay'|'hide'|'wool'|'tuque'|'parka'|'armor'|'tshirt'|'jacket'|'meal'|'crate'|'fuel'|'wort'|'component'|'medicine'|'rigid-material';

/** Classify each immutable catalogue definition once. Rebuilding a
 * placement never repeats garment-name or textile-family string tests. */
function itemArt(item:ItemId):ItemArt|undefined {
  switch(item){
    case 'wood':return 'wood';case 'novel':return 'book';
    case 'cloth':case 'devilstrand':case 'synthread':case 'hyperweave':return 'cloth';
    case 'berries':case 'agave-fruit':return 'leaf';
    case 'corn':return 'corn';case 'hay':return 'hay';
    case 'recon-armor':case 'unfinished-recon-armor':case 'marine-armor':case 'unfinished-marine-armor':return 'armor';
    case 'survival-meal':return 'meal';
    case 'chemfuel':return 'fuel';case 'wort':return 'wort';
    case 'advanced-component':return 'component';
    case 'glitterworld-medicine':case 'penoxycyline':return 'medicine';
  }
  const kind=ITEM_DEFINITIONS[item].kind;
  if(isMortarShell404(item))return 'crate';
  if(kind==='neurotrainer'||kind==='artifact')return 'component';
  if(kind==='textile')return item.includes('wool')?'wool':'hide';
  if(kind==='weapon')return 'rigid-material';
  if(item.endsWith('-tuque'))return 'tuque';
  if(item.endsWith('-parka'))return 'parka';
  if(item.endsWith('-tshirt'))return 'tshirt';
  if(item.endsWith('-jacket'))return 'jacket';
}
const itemArtById=new Map((Object.keys(ITEM_DEFINITIONS) as ItemId[]).map(item=>[item,itemArt(item)]));

/** Only broad readable regions receive an object-specific drawing. These
 * numbers address the shared immutable atlas and never affect geometry,
 * tint, cargo kind, simulation or the number of instances. */
function itemPartDesign(art:ItemArt|undefined,shape:Placement['shape'],sx:number,sy:number,sz:number,tint:number):number|undefined {
  switch(art){
    case'wood':if(shape==='item-log')return sx<.025?53:43;break;
    case'book':if(!shape&&sy===.024)return 41;break;
    case'cloth':if(shape==='item-log'||!shape)return 44;break;
    case'leaf':if(shape==='item-leaf')return 46;break;
    case'corn':if(shape==='item-leaf')return 46;if(shape==='item-log')return 56;break;
    case'hay':if(shape==='item-log')return 57;break;
    case'hide':if(shape==='item-leaf')return 45;break;
    case'wool':if(shape==='item-round')return 61;break;
    case'tuque':if(shape==='item-helmet')return 51;break;
    case'parka':if(shape==='item-coat')return 52;break;
    case'armor':if(shape==='item-shirt')return 47;break;
    case'tshirt':if(shape==='item-shirt')return 55;break;
    case'jacket':if(shape==='item-shirt')return 59;break;
    case'meal':if(shape==='item-ingot')return 48;break;
    case'crate':if(!shape&&sx>=.5)return 48;break;
    case'fuel':if(!shape&&sx>=.3&&sy>=.3)return 42;break;
    case'wort':if(shape==='item-disc'&&sy>.2)return 58;break;
    case'component':if(!shape&&sx>.3&&sz>.3)return 54;break;
    case'medicine':if(!shape&&sx>=.35&&sz>=.25)return 42;break;
    // The broad surfaces read as wood or metal. Narrow fittings and tiny
    // parts need no authored material ornament.
    case'rigid-material':if(!shape&&Math.max(sx,sy,sz)>.18&&Math.max(sy,sz)>.09)return (tint>>>16)>(tint&255)+25?49:50;break;
  }
}

/** Local ground assembly, centred on X/Z; never owns mutable gameplay state. */
export function itemGeometry(item:ItemId,quantity:number=ITEM_DEFINITIONS[item].stackLimit,anchor?:{x:number;z:number},tree?:TreeVisualTraits,activeColor?:number):Placement[] {
  const definition=ITEM_DEFINITIONS[item],color=activeColor??definition.color,parts:Placement[]=[],art=itemArtById.get(item);
  if(item.endsWith('-corpse'))return parts;
  if(item==='minified-tree')return centreItemParts(treeVisualParts(tree));
  // The new asset set's model, when this item has one (ground, cargo, portrait).
  const fresh=newItemParts(item,color);if(fresh)return fresh;
  const add=(shape:Placement['shape'],x:number,y:number,z:number,sx:number,sy:number,sz:number,tint:number=color,ry=0)=>{
    const part:Placement={shape,x,y,z,sx,sy,sz,color:tint,ry},design=itemPartDesign(art,shape,sx,sy,sz,tint);
    if(design!==undefined)part.surfaceDesign=design;
    parts.push(part);
  };
  const box=(x:number,y:number,z:number,sx:number,sy:number,sz:number,tint:number=color,ry=0)=>add(undefined,x,y,z,sx,sy,sz,tint,ry);
  const round=(x:number,y:number,z:number,sx:number,sy:number,sz:number,tint:number=color)=>add('item-round',x,y,z,sx,sy,sz,tint);
  const amount=Math.max(.65,Math.min(1,quantity/Math.max(1,definition.stackLimit)));
  if(item==='novel'){
    // Original cardboard covers and paper leaves, shared by ground/cargo/portraits.
    box(0,.025,0,.42,.028,.32);box(-.095,.071,.005,.18,.064,.275,0xe7dfbe);box(.095,.071,.005,.18,.064,.275,0xe7dfbe);
    box(-.105,.116,0,.205,.024,.32);box(.105,.116,0,.205,.024,.32);box(-.203,.07,0,.024,.10,.32,0x776647);
    box(0,.134,.018,.15,.009,.16,0xe9dfbd);box(0,.140,.008,.09,.004,.012,0x4c4938);box(0,.140,.039,.065,.004,.009,0x4c4938);
  }else if(item.startsWith('bionic-')&&item!=='bionic-leg'&&item!=='bionic-arm'&&item!=='bionic-spine'){
    // Compact authored organ models. Cargo uses the prior industrial rig; no
    // new resident cargo vertex budget is consumed.
    if(item==='bionic-eye'){round(0,.12,0,.25,.24,.25);add('item-disc',0,.13,.08,.16,.15,.10,0x634e3b);round(0,.14,.13,.07,.07,.05,0x293e43);}
    else{round(-.075,.13,.01,.24,.25,.23);round(.075,.13,.01,.24,.25,.23);box(0,.07,.04,.12,.12,.20,0x7b7463);box(-.09,.27,0,.065,.12,.055,0x839c9c);box(.09,.27,0,.065,.12,.055,0x839c9c);}
  }else if(item==='prosthetic-arm'||item==='prosthetic-leg'||item==='bionic-leg'||item==='bionic-arm'||item==='bionic-spine'||item==='unfinished-prosthetic'){
    // Original assembled limb, reused by ground, cargo and portrait batches.
    const leg=item==='prosthetic-leg'||item==='bionic-leg',unfinished=item==='unfinished-prosthetic';
    box(0,.12,-.18,.18,.16,.32);box(0,.12,.15,.15,.14,.30);
    add('item-disc',0,.12,-.01,.21,.16,.21,0x586b70);
    box(0,.12,-.36,.23,.19,.09,0x6e7f82);
    if(!unfinished){box(0,.11,.35,leg?.23:.19,.12,leg?.25:.15);box(0,.205,-.18,.06,.025,.24,0xe0dfc6);}
    else{box(.19,.07,.16,.10,.10,.18,0x788a8e);box(-.18,.04,-.05,.09,.055,.14,0xb99a5d);}
  }else if(item==='beer'){
    const count=quantity===1?1:quantity<5?2:3;
    for(let i=0;i<count;i++){
      const x=(i-(count-1)/2)*.20,z=i%2*.08-.04;
      add('item-disc',x,.16,z,.16,.30,.16,0x7c6847);add('item-disc',x,.35,z,.075,.13,.075,0x8c8055);
      add('item-disc',x,.43,z,.09,.025,.09,0xc6c8a9);box(x,.17,z+.082,.11,.12,.012,0xe4d6a6);
    }
  }else if(item===MORTAR_BARREL_404){
    box(0,.12,0,.65,.24,.31,color);
    box(-.28,.13,0,.09,.27,.34,0x89918b);
    box(.28,.13,0,.09,.27,.34,0x89918b);
    box(.334,.13,0,.018,.15,.18,0x303a34);
  }else if(isMortarShell404(item)){
    // Schema 357: up to four loose upright shells (body and fuze); a larger
    // stack is one closed ammunition crate, also the carried model. The
    // incendiary borrows the explosive cargo model (as the hats do), so the
    // resident cargo geometry grows by a single box within its vertex budget.
    if(quantity<5)for(let i=0;i<quantity;i++){
      const x=quantity===1?0:(i%2-.5)*.2,z=quantity<3?0:(Math.floor(i/2)-.5)*.2;
      add('item-disc',x,.15,z,.15,.30,.15,color);add('item-disc',x,.34,z,.08,.08,.08,0x9a9d96);
    }else box(0,.15,0,.52,.30,.36,color);
  }else if(item==='wort'){
    add('item-disc',0,.16,0,.43,.28,.43,0xa1aa8b);add('item-disc',0,.32,0,.45,.045,.45,0x6e8477);
    box(0,.355,0,.18,.05,.07,0xd1c6a0);box(0,.16,.215,.20,.12,.015,0xc4aa6c);
  }else if(item==='hops'||item==='psychoid-leaves'||item==='smokeleaf-leaves'){
    for(let i=0;i<5;i++){const a=i*2.4;add('item-nugget',Math.cos(a)*.16,.09+(i%2)*.09,Math.sin(a)*.14,.20,.17,.18,i%2?0x9fae6b:0xb7bf7d,a);}
    box(0,.055,0,.30,.025,.04,0x6c8d5b);
  }else if(item==='wood'){
    // Three short trunk sections, with the same nine existing pieces and
    // painted bark/end-grain charts. The stack clears the shelf above it.
    for(const [x,y,z,turn] of [[0,.12,-.105,-.035],[.01,.12,.105,.05],[-.015,.30,0,-.08]]){
      add('item-log',x!,y!,z!, .72*amount,.22,.22,color,turn);
      for(const side of [-1,1])add('item-log',x!+side*.359*amount*Math.cos(turn!),y!,z!-side*.359*amount*Math.sin(turn!),.008,.194,.194,0xc9ad77,turn);
    }
  }else if(definition.kind==='chunk')return centreItemParts(chunkParts(anchor?.x??0,anchor?.z??0,item));
  else if(definition.kind==='blocks')return centreItemParts(blockParts(anchor?.x??0,anchor?.z??0,item,Math.min(75,quantity)));
  else if(item==='steel'){
    add('item-nugget',-.12,.10,-.06,.39,.20,.31,color,.22);add('item-nugget',.16,.08,.07,.31,.16,.25,0x687c85,-.42);add('item-nugget',.02,.23,.01,.26,.20,.22,0x9cabb1,.35);
  }else if(item==='jade'){
    // Original faceted pieces, distinct from metal bars and cut blocks.
    add('item-nugget',-.12,.10,-.05,.32,.20,.29,color,.4);add('item-nugget',.15,.08,.08,.27,.16,.24,0x8bb7a1,-.3);add('item-nugget',0,.23,0,.23,.19,.20,0x689582,.1);
  }else if(item==='gold'||item==='plasteel'||item==='uranium'){
    for(const side of [-1,1])add('item-ingot',side*.15,.075,0,.25,.14,.44,color);
    add('item-ingot',0,.19,0,.27,.10,.40,color);
    if(item==='plasteel')for(const x of [-.075,.075])box(x,.245,0,.025,.018,.35,0xc3dedc);
  }else if(item==='silver'){
    for(const [x,z,h] of [[-.18,-.06,.06],[.06,-.1,.1],[.15,.13,.045],[-.10,.16,.035]])add('item-disc',x!,h!/2,z!, .20,h!, .20,color);
  }else if(definition.kind==='weapon'||item==='unfinished-bow'||item==='unfinished-gun'||item==='unfinished-knife'||item==='unfinished-mace'||item==='unfinished-longsword'||item==='unfinished-spear'){
    const weapon=weaponVisual(item==='unfinished-bow'?'short-bow':item==='unfinished-gun'?'bolt-action-rifle':item==='unfinished-knife'?'plasteel-knife':item==='unfinished-mace'?'steel-mace':item==='unfinished-breach-axe'?'steel-breach-axe':item==='unfinished-longsword'?'steel-longsword':item==='unfinished-spear'?'steel-spear':item);
    for(const [index,p] of (weapon?.parts??[]).entries()){
      // The knife blank has no sharpened point or fitted guard yet. Its broad
      // blade and bare tang reuse the original authored knife dimensions.
      if(item==='unfinished-knife'&&(index===1||index===3))continue;
      if(item==='unfinished-mace'&&index!==0&&index!==2)continue;
      if(item==='unfinished-longsword'&&index!==0&&index!==4)continue;
      if(item==='unfinished-spear'&&index!==0&&index!==5)continue;
      // The bow blank is the bare stave: no grip wrap, no string yet.
      if(item==='unfinished-bow'&&(index===0||index===7))continue;
      box(p.center[0]!, .07+p.center[2]!,p.center[1]!,p.size[0]!,p.size[2]!,p.size[1]!,item==='unfinished-bow'||item==='unfinished-gun'||item==='unfinished-knife'||item==='unfinished-mace'||item==='unfinished-longsword'||item==='unfinished-spear'?color:p.color);
    }
  }else if(item.endsWith('-plate-armor')||item==='unfinished-plate-armor'){
    add('item-vest',0,.13,0,.65,.24,.68,color);for(const side of [-1,1]){box(side*.28,.20,-.16,.21,.14,.24);box(side*.18,.08,.36,.24,.11,.28);}box(0,.27,.04,.22,.035,.29,0xb6bba7);
  }else if(item.endsWith('-simple-helmet')||item==='unfinished-simple-helmet'){
    add('item-helmet',0,.15,0,.39,.30,.37,color);add('item-disc',0,.04,.01,.46,.025,.40,color);box(0,.18,.13,.025,.18,.10,0xb6bba7);
  }else if(definition.kind==='apparel'||/^unfinished-(shirt|pants|tribalwear|duster|parka|tuque|flak|recon|marine|shield-belt|cowboy-hat|bowler-hat|hood|tribal-headdress|cloth-mask|robe|war-veil|war-mask)/.test(item)){
    if(item==='psychic-foil-helmet'){add('item-helmet',0,.135,0,.37,.22,.33,color);add('item-disc',0,.038,0,.39,.042,.35,0x59666e);return centreItemParts(parts);}
    if(item==='firefoam-pack'||item==='unfinished-firefoam-pack'){
      box(0,.12,0,.24,.22,.33,color);box(0,.125,0,.28,.10,.39,0xd7b887);box(.10,.25,.07,.07,.05,.14,0x645f52);return centreItemParts(parts);
    }
    if(item==='smokepop-belt'||item==='unfinished-smokepop-belt'){
      box(0,.04,0,.4,.06,.24,0x6d665c);box(.05,.101,.03,.20,.09,.16,color);box(.05,.16,.03,.13,.025,.11,0xbbb5b1);return centreItemParts(parts);
    }
    if(item==='psychic-shock-lance'||item==='psychic-insanity-lance'){
      box(0,.056,0,.105,.08,.42,color);box(0,.10,.13,.118,.053,.12,0xd6c6d1);box(0,.105,-.095,.079,.03,.09,0x574b55);return centreItemParts(parts);
    }
    if(item.endsWith('shield-belt')){box(0,.047,0,.35,.07,.29,color);box(0,.099,.04,.15,.045,.15,0x82ab99);return centreItemParts(parts);}
    if(item==='wood-war-mask'||item==='unfinished-war-mask'||item.endsWith('cloth-mask')||item.endsWith('war-veil')){box(0,.05,0,.33,.075,.23,color);box(0,.075,0,.24,.04,.22,color);return centreItemParts(parts);}
    if(item.endsWith('tuque')){add('item-helmet',0,.15,0,.36,.27,.34);add('item-disc',0,.045,0,.41,.07,.38);return centreItemParts(parts);}
    // Schema 353: a low crown on a wide brim; a tall round crown on a narrow one.
    if(item.endsWith('cowboy-hat')){add('item-helmet',0,.15,0,.30,.20,.27);add('item-disc',0,.035,0,.66,.035,.56);return centreItemParts(parts);}
    if(item.endsWith('bowler-hat')){add('item-helmet',0,.17,0,.33,.29,.33);add('item-disc',0,.035,0,.47,.03,.45);return centreItemParts(parts);}
    const marine=item.endsWith('marine-armor'),recon=marine||item.endsWith('recon-armor'),pants=item.endsWith('pants'),helmet=item.endsWith('helmet'),coat=item.endsWith('duster')||item.endsWith('parka'),vest=item.endsWith('vest')||item.endsWith('tribalwear');
    add(helmet?'item-helmet':pants?'item-pants':coat?'item-coat':vest?'item-vest':'item-shirt',0,helmet?.15:.055,0,helmet?.38:.65,helmet?.30:.085,helmet?.38:coat?.78:.66,color);
    if(recon){for(const side of [-1,1]){box(side*.18,.15,.06,.20,.09,.35,marine?0x4b5951:0x536a74);box(side*.29,.10,-.20,.16,.12,.19);}box(0,.15,-.16,.18,.07,.18,0xc0d0ce);}
    if(item.endsWith('parka'))add('item-helmet',0,.12,-.28,.22,.17,.20,0xc7ba9d);
    if(item.endsWith('duster'))for(const side of [-1,1])add('item-leaf',side*.08,.11,-.24,.13,.025,.20,0x9b825f,side*.35);
    if(item.endsWith('vest')&&!item.endsWith('tribalwear'))for(const side of [-1,1])add('item-ingot',side*.09,.12,0,.16,.04,.34,0x48594f);
    if(item.endsWith('recon-helmet')||item.endsWith('marine-helmet')){box(0,.16,.18,.30,.065,.05,item.endsWith('marine-helmet')?0x34433b:0x344a57);for(const side of [-1,1])box(side*.17,.08,.10,.06,.15,.16,0x657d84);}
    else if(helmet)add('item-disc',0,.04,.01,.45,.025,.39,0x424e51);
  }else if(definition.kind==='textile'){
    if(item==='cloth'||item==='devilstrand'||isSpacerFabric383(item)){box(0,.045,.04,.48,.065,.36);add('item-log',0,.13,-.12,.49,.19,.19);}
    else if(item.includes('wool')){round(-.13,.1,0,.25,.20,.25);round(.13,.1,0,.25,.20,.25);round(0,.22,0,.25,.20,.25);}
    else {add('item-leaf',0,.04,0,.58,.065,.65);add('item-leaf',.04,.095,.02,.50,.045,.56,color,.24);}
  }else if(item==='herbal-medicine'){
    // Folded paper dose with a medical cross, visibly distinct from a rooted plant.
    box(0,.045,0,.37,.09,.29,0xb8aa79);
    box(0,.097,0,.345,.018,.26,color);
    box(0,.11,0,.13,.012,.034,0xe9dfbd);
    box(0,.111,0,.035,.012,.13,0xe9dfbd);
  }else if(item==='medicine'||item==='glitterworld-medicine'||item==='neutroamine'||item==='milk'){
    if(item==='glitterworld-medicine'){
      box(0,.055,0,.48,.08,.28,0xe1e3d6);add('item-disc',-.04,.16,0,.12,.15,.12,color);box(.13,.105,0,.16,.04,.055,0x748c91);box(.24,.105,0,.07,.012,.015,0xc4d5d6);
    }else for(const x of [-.12,.12]){
      add('item-disc',x,.13,0,item==='milk'?.18:.13,.23,item==='milk'?.18:.13,color);
      add('item-disc',x,.265,0,.09,.07,.09,0xd8ddcf);add('item-disc',x,.308,0,.10,.022,.10,item==='milk'?0x7798b1:0x647f88);
    }
  }else if(item==='penoxycyline'||isCoreDrug395(item)){
    box(0,.03,0,.36,.05,.26,0xe7e1d2);
    for(const [x,z] of [[-.1,-.05],[0,.05],[.1,-.05]])add('item-disc',x!,.075,z!,.075,.035,.075,color);
  }else if(item==='chemfuel'){
    box(0,.16,0,.30,.30,.28);box(.07,.33,-.07,.08,.07,.09,0x687c60);
    for(const x of [-.10,.02])box(x,.35,.03,.035,.08,.045,0x596e5b);box(-.04,.40,.03,.15,.025,.045,0x596e5b);
  }else if(item==='skull'){
    box(0,.154,-.025,.24,.20,.25,color);
    box(0,.072,.077,.18,.11,.14,0xe7dcbf);
    for(const x of [-.060,.060])box(x,.142,.112,.061,.041,.013,0x6a6255);
    box(0,.064,.148,.108,.015,.013,0x9b8b73);
  }else if(definition.kind==='neurotrainer'||definition.kind==='artifact'){
    box(0,.05,0,.36,.095,.25,0x556d6c);
    box(0,.107,0,.32,.024,.21);
    box(.075,.125,0,.065,.016,.15,0xe1d8b4);
  }else if(item.includes('component')){
    if(item==='advanced-component'){
      box(0,.055,0,.38,.075,.31,0x52696a);box(0,.13,0,.22,.09,.20);for(const x of [-.07,0,.07])box(x,.19,0,.025,.06,.20,0xd2dbd5);
      for(const side of [-1,1])for(const z of [-.10,0,.10])box(side*.22,.06,z,.09,.025,.035,0xc3ac65);
    }else{
      add('item-disc',-.08,.075,0,.31,.09,.31);for(let i=0;i<6;i++){const a=i*Math.PI/3;box(-.08+Math.cos(a)*.17,.075,Math.sin(a)*.17,.08,.065,.07,color,a);}
      add('item-disc',-.08,.13,0,.09,.025,.09,0x52686c);box(.18,.07,.07,.15,.10,.20,0x71928b);
    }
  }else if(item==='unfinished-sculpture'){
    add('item-nugget',0,.19,0,.40,.38,.34);add('item-ingot',0,.055,0,.46,.11,.42);
  }else if(eggSpeciesForItem256(item)){
    // Original oval shells reuse the resident round mesh, never the meal plate.
    for(const [x,y,z] of [[-.13,.14,-.06],[.13,.14,.06],[0,.35,0]])round(x!,y!,z!,.23,.28,.20,color);
  }else if((ANIMAL_MEAT_ITEMS_256 as readonly string[]).includes(item)){
    // New meat has no invented legacy hare bone or species-index fallback.
    add('item-nugget',-.07,.11,0,.44,.20,.31,color,.20);
    add('item-nugget',.15,.09,.08,.27,.15,.25,color,-.35);
  }else if(item.endsWith('-meat')){
    const species=['hare','snow-hare','deer','muffalo','gazelle','dromedary','red-fox'].indexOf(item.replace('-meat',''));
    add('item-nugget',-.05,.10,0,.42,.18,.29,color,.15+species*.13);
    if(species<2||species===6){add('item-log',.19,.09,.04,.29,.09,.09,0xe2d4b5,-.3);round(.32,.09,.08,.08,.09,.10,0xe2d4b5);}
    else {add('item-disc',.07,.20,.02,.19,.035,.17,0xe2c9b6);add('item-disc',.07,.221,.02,.09,.009,.075,0x9d5149);}
    if(species===3||species===5)add('item-nugget',-.14,.22,-.02,.25,.15,.23,color,-.4);
  }else if(item==='berries'){
    for(const [x,y,z] of [[-.15,.07,-.08],[.05,.08,-.13],[.17,.08,.04],[-.09,.08,.12],[.03,.20,.01]])round(x!,y!,z!,.16,.15,.16);
    add('item-leaf',0,.25,-.04,.16,.025,.20,0x61834d,.4);
  }else if(item==='potato'){
    for(const [x,y,z,a] of [[-.14,.09,-.06,.3],[.13,.09,.01,-.3],[0,.22,.06,.8]])add('item-nugget',x!,y!,z!,.27,.18,.22,color,a);
  }else if(item==='hay'){
    // Eight long straw bundles retain a broken, fibrous outline; the bindings
    // surround the real volume instead of drawing stripes on a solid block.
    for(let layer=0;layer<2;layer++)for(let strand=0;strand<4;strand++){
      const turn=(strand%2?1:-1)*.035;
      add('item-log',(strand%2?1:-1)*.018,.063+layer*.085,(strand-1.5)*.10,
        (.64+(strand%3)*.035)*amount,.08,.115,strand%2?color:0xc8b66a,turn);
    }
    for(const x of [-.17,.17]){
      box(x,.204,0,.026,.020,.425,0x8b7952);box(x,.018,0,.026,.020,.425,0x8b7952);
      for(const side of [-1,1])box(x,.111,side*.211,.026,.186,.018,0x8b7952);
    }
  }else if(item==='kibble'){
    // Separate squat pellets, with an exposed lower ring and two upper layers.
    // The fixed assembly shares resident disc meshes with ground and cargo.
    for(let i=0;i<14;i++){
      const layer=i<8?0:i<12?1:2,index=i<8?i:i<12?i-8:i-12;
      const angle=index*2.4+layer*.6,radius=layer===0?.18:layer===1?.083:.043;
      add('item-disc',Math.cos(angle)*radius,.052+layer*.071,Math.sin(angle)*radius,
        .11,.082,.105,i%3===0?0xb9915d:i%3===1?color:0x8f704a,angle);
    }
  }else if(item==='rice'){
    for(let i=0;i<7;i++){const a=i*2.4,r=i<5?.17:.06;add('item-round',Math.cos(a)*r,.055+(i>4?.075:0),Math.sin(a)*r,.15,.075,.085,color,a);}
  }else if(item==='corn'){
    for(const z of [-.10,.10]){add('item-log',0,.09,z,.44,.14,.14,color,.13);add('item-leaf',-.04,.04,z,.50,.045,.14,0x78914c,.13);}
    for(const x of [-.14,0,.14])round(x,.17,-.10,.045,.035,.08,0xf0cf62);
  }else if(item==='agave-fruit'){
    round(0,.15,0,.37,.29,.34);for(let i=0;i<4;i++)add('item-leaf',Math.sin(i*Math.PI/2)*.09,.31,Math.cos(i*Math.PI/2)*.09,.11,.035,.30,0x5e8252,i*Math.PI/2);
  }else if(item==='pemmican'){
    // Original dried meat/grain pieces. Ground, cargo and portraits reuse
    // existing resident nugget/disc shapes; no per-unit objects or new mesh.
    for(let i=0;i<5;i++){
      const a=i*2.4,r=i===4?.035:.15;
      add('item-nugget',Math.cos(a)*r,.07+(i===4?.10:0),Math.sin(a)*r,.23,.12,.18,color,a);
    }
    for(const [x,z] of [[-.15,.04],[.09,-.13],[.10,.14]])add('item-disc',x!, .14,z!,.065,.035,.052,0xd1b173,.3);
  }else if(item==='survival-meal'){
    for(const x of [-.12,.12]){add('item-ingot',x,.06,0,.22,.09,.35);box(x,.115,-.15,.23,.025,.035,0x7f8657);}
  }else {
    // Plates carry separate physical portions. Richness and vegetarian/meat
    // recipes change the assembly itself, not a pattern painted on a cube.
    const lavish=item.includes('lavish'),paste=item==='nutrient-paste-meal',carnivore=item.startsWith('carnivore'),vegetarian=item.startsWith('vegetarian');
    add('item-disc',0,.035,0,lavish?.61:.53,.055,lavish?.53:.45,0xd8d4bd);
    if(paste){for(const x of [-.11,.11])round(x,.09,0,.20,.075,.28,color);}
    else{
      if(!carnivore)for(const [x,z] of [[-.12,-.04],[-.03,.12]])round(x!,.10,z!,.20,.10,.17,0xd9c695);
      if(!vegetarian)add('item-nugget',.12,.10,.02,.22,.12,.24,0xad6651);
      if(item!=='simple-meal'&&item!=='legacy-portion')for(const z of [-.10,.09])add('item-leaf',vegetarian?.11:-.11,.14,z,.16,.045,.15,0x6d914d,.3);
      if(lavish){round(.05,.19,-.13,.11,.11,.10,0xc48448);round(-.16,.17,.05,.10,.10,.10,0xb36759);}
    }
  }
  return centreItemParts(parts);
}

/** Bounds include the legacy rock radius (1), while new meshes use unit width. */
export function centreItemParts(parts:Placement[],centreY=false):Placement[] {
  let loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity,loZ=Infinity,hiZ=-Infinity;
  for(const p of parts){const c=Math.abs(Math.cos(p.ry??0)),s=Math.abs(Math.sin(p.ry??0)),r=p.shape==='rounded-rock'?1:.5;
    const x=r*(c*(p.sx??1)+s*(p.sz??1)),z=r*(s*(p.sx??1)+c*(p.sz??1));
    loX=Math.min(loX,p.x-x);hiX=Math.max(hiX,p.x+x);loZ=Math.min(loZ,p.z-z);hiZ=Math.max(hiZ,p.z+z);loY=Math.min(loY,p.y-r*(p.sy??1));hiY=Math.max(hiY,p.y+r*(p.sy??1));}
  if(Number.isFinite(loX))for(const p of parts){p.x-=(loX+hiX)/2;p.z-=(loZ+hiZ)/2;if(centreY)p.y-=(loY+hiY)/2;}
  return parts;
}
