import {APPAREL,isApparelItem,newApparelState} from './apparel-rules.ts';
import {colonyWealth} from './colony-wealth.ts';
import {WEAPON_QUALITIES} from './equipment-rules.ts';
import {dropRetainingIdentity} from './ground-placement.ts';
import {groupCaravanPileMass256} from './group-caravan-mass-256.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {cell352,journalLetter352} from './letter-producers-352.ts';
import {LONGSWORD_ITEMS_270} from './longsword-content-270.ts';
import {MACE_ITEMS_269} from './mace-content-269.ts';
import {refreshStock} from './materials.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {curve320} from './population-intent-320.ts';
import {SPEAR_ITEMS_272} from './spear-content-272.ts';
import {tradeCatalogueEntry} from './trade-catalogue.ts';
import {pileMarketValue} from './trade-prices.ts';
import {visitorRandom,type VisitorGroup} from './visitor-state.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

const WEALTH_CHANCE=[[30000,1],[80000,.1],[300000,0]] as const;
const FRIENDSHIP_CHANCE=[[-30,0],[0,1]] as const;
const WEALTH_VALUE=[[10000,.25],[100000,1]] as const;

export const visitorGiftChance389=(wealth:number,goodwill:number)=>.25*curve320(wealth,WEALTH_CHANCE)*curve320(goodwill,FRIENDSHIP_CHANCE);

// Core VisitorGift categories, restricted to definitions represented locally.
// Built on first use: reading imported tables at module load breaks under import cycles.
let branchesCache: readonly {weight:number;items:readonly ItemId[]}[]|undefined;
function giftBranches(): readonly {weight:number;items:readonly ItemId[]}[] {
  if(branchesCache)return branchesCache;
  const apparel=Object.keys(APPAREL).filter((item):item is ItemId=>
    isApparelItem(item as ItemId)&&(APPAREL[item as keyof typeof APPAREL].family!==undefined
      ||/plate-armor$|simple-helmet$|^flak-(vest|pants|helmet)$/.test(item)));
  branchesCache=[
    {weight:.8,items:['silver']},
    {weight:1,items:['plasteel','uranium','gold']},
    {weight:1,items:['medicine','glitterworld-medicine','component','advanced-component']},
    {weight:1,items:apparel},
    {weight:1,items:['revolver','bolt-action-rifle','pump-shotgun','autopistol','machine-pistol','chain-shotgun',
      'heavy-smg','lmg','assault-rifle','sniper-rifle','emp-launcher','short-bow','recurve-bow','greatbow','plasteel-knife',
      ...MACE_ITEMS_269,...LONGSWORD_ITEMS_270,...SPEAR_ITEMS_272]},
  ];
  return branchesCache;
}

type Gift = Omit<MaterialPile,'id'>;
type Offer={gift:Gift;unit:number;maximum:number;minimum:number;mass:number};
function offer(item:ItemId,random:()=>number,version:number):Offer|undefined {
  const entry=tradeCatalogueEntry(item);
  if(!entry)return;
  const definition=ITEM_DEFINITIONS[item];
  const gift:Gift={item,kind:definition.kind,quantity:1,owner:{type:'ground',x:0,z:0}};
  if(entry.hasQuality){
    const gaussian=Math.sqrt(-2*Math.log(Math.max(1/4294967296,random())))*Math.sin(2*Math.PI*random());
    const quality=WEAPON_QUALITIES[Math.max(2,Math.min(6,Math.floor(2.5+gaussian)))]!;
    if(definition.kind==='weapon')gift.weapon={quality,hitPoints:entry.maxHitPoints};
    if(isApparelItem(item))gift.apparel={...newApparelState(item,undefined,version),quality};
  }
  const unit=pileMarketValue(gift,version);
  if(unit===undefined||unit<=0)return;
  return {gift,unit,maximum:definition.stackLimit,minimum:item==='uranium'?10:1,
    mass:groupCaravanPileMass256({...gift,id:1},true,version)??1};
}

function assortment(items:readonly ItemId[],budget:number,random:()=>number,version:number):Gift[] {
  const offers=items.flatMap(item=>{const candidate=offer(item,random,version);return candidate?[candidate]:[];});
  if(!offers.length)return [];
  const capacity=offers.map(row=>row.unit*row.maximum).sort((a,b)=>a-b);
  const median=(capacity[Math.floor(capacity.length/2)]!+capacity[Math.floor((capacity.length-1)/2)]!)/2;
  const threshold=.2*budget/Math.ceil(budget/median);
  const selected:Offer[]=[];
  let minimum=0,maximum=0;
  while(maximum<.9*budget){
    const choices=offers.filter(row=>row.unit*row.maximum>=threshold&&Math.max(threshold,row.unit*row.minimum)<=budget-minimum);
    if(!choices.length)break;
    const scale=.85*Math.max(...choices.map(row=>Math.max(threshold,row.unit*row.minimum)));
    const weights=choices.map(row=>Math.min(1,row.unit*row.maximum/scale)**2);
    let ticket=random()*weights.reduce((sum,n)=>sum+n,0);
    const row=choices.find((_,i)=>(ticket-=weights[i]!)<0)??choices.at(-1)!;
    selected.push({...row,gift:structuredClone(row.gift)});
    minimum+=Math.max(threshold,row.unit*row.minimum);
    maximum+=row.unit*row.maximum;
  }
  if(!selected.length)return [];
  selected.sort((a,b)=>b.unit/b.mass-a.unit/a.mass);
  let remaining=budget-selected.reduce((sum,row)=>sum+row.unit,0);
  function fill(row:Offer,value:number,limit=row.maximum):void {
    const added=Math.max(0,Math.min(limit-row.gift.quantity,Math.floor(Math.min(value,remaining)/row.unit)));
    row.gift.quantity+=added;
    remaining-=added*row.unit;
  }
  const firstShare=.1*remaining/selected.length;
  for(const row of selected)fill(row,firstShare);
  for(const row of selected)fill(row,remaining,row.minimum);
  const share=remaining/selected.length;
  for(const row of selected)fill(row,share);
  for(const row of selected)fill(row,remaining);
  return selected.map(row=>row.gift);
}

export function generateVisitorGift389(wealth:number,random:()=>number,version:number):Gift[] {
  const factor=curve320(wealth,WEALTH_VALUE);
  const available=giftBranches().map(({weight,items})=>({weight,gifts:assortment(items,(100+400*random())*factor,random,version)}))
    .filter(row=>row.gifts.length);
  let ticket=random()*available.reduce((sum,row)=>sum+row.weight,0);
  return (available.find(row=>(ticket-=row.weight)<0)??available.at(-1))?.gifts??[];
}

export function giveVisitorGift389(w:World,g:VisitorGroup,members:readonly Pawn[]):void {
  const registry=w.worldFactions;
  if(!registry||g.hostile||g.lord389?.lostMembers?.length)return;
  const giver=members.find(p=>p.state!=='dead'&&p.state!=='downed'&&p.worldAffiliation259?.factionId!=null);
  const id=giver?.worldAffiliation259?.factionId;
  if(!giver||id==null||id===registry.playerFactionId)return;
  const relation=registry.relations.find(r=>r.aId===Math.min(id,registry.playerFactionId)&&r.bId===Math.max(id,registry.playerFactionId));
  if(!relation||relation.kind==='hostile'||relation.goodwill<=-30)return;

  // A departure can execute once. Its private draw neither advances the
  // calendar nor samples wealth on a draw that fails the unscaled chance.
  const rng={rng:((w.seed^Math.imul(g.id,0x9e3779b1)^g.startedAt^0xa32e389)>>>0)||1};
  const random=()=>visitorRandom(rng),draw=random();
  if(draw>=.25)return;
  const wealth=colonyWealth(w).knownTotal;
  if(draw>=visitorGiftChance389(wealth,relation.goodwill))return;
  const gifts=generateVisitorGift389(wealth,random,w.schemaVersion),placed:MaterialPile[]=[];
  for(const gift of gifts){
    if(w.piles.length>=32768||!Number.isSafeInteger(w.nextId+1))break;
    const pile={...gift,id:w.nextId};
    if(dropRetainingIdentity(w,pile,giver)){
      appendPileEntries(w.piles,pile);
      w.nextId++;
      placed.push(pile);
    }
  }
  const last=placed.at(-1);
  if(!last||last.owner.type!=='ground')return;
  refreshStock(w);
  const faction=registry.factions.find(f=>f.id===id)?.name??giver.name;
  const items=placed.map(p=>p.quantity+' × '+ITEM_DEFINITIONS[p.item].label).join(', ');
  w.events.push({tick:w.tick,type:'command',message:faction+' vous laisse des cadeaux. '+items+'.'});
  if(w.events.length>80)w.events.splice(0,w.events.length-80);
  journalLetter352(w,'positive','Cadeaux de '+faction,[cell352(last.owner)]);
}
