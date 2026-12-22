import {mechanoidDefinition,type MechanoidKind} from './mechanoid-definition.ts';
import {isCarePatient,isColonist} from './affiliation.ts';
import {actors352,cell352} from './letter-producers-352.ts';
import {isLetter352,sendLetter352,type LetterClass352,type LetterTarget352} from './letters-352.ts';
import {sendMessage659} from './messages-659.ts';
import {rememberRelatives659,relativeSeen659,rememberStrike659,recentlyStruck659} from './notices-state-659.ts';
import {recordTale659} from './tales-659.ts';
import {campaignLivingObservers} from './campaign-people.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {relationshipIndex} from './relationship-runtime.ts';
import {RELATIONSHIP_IMPORTANCE,type RelationshipViewKind} from './relationship-state.ts';
import {relationLabel617,relationSexOfPawn} from './relationship-labels-617.ts';
import {OPINION_RELATION_LABELS} from './social-state.ts';
import {buildingLabels} from './building-labels.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {ORE_DEFINITIONS} from './ore.ts';
import {caveRadialPattern256} from './local-cave-radial-256.ts';
import {foggedCell256} from './exploration-state-256.ts';
import type {Pawn,StructureKind,World} from './types.ts';

/* The letters and messages that Core sends when something important happens
 * (schema 659). Each producer is called where the event is committed: nothing
 * scans per tick. Below schema 659 they return at once. */
export const NOTICES_SCHEMA_659=659;
export const notices659=(w:{readonly schemaVersion?:unknown}):boolean=>Number(w.schemaVersion)>=NOTICES_SCHEMA_659;
/** PawnUtility.ShouldSendNotificationAbout: the player's people, and those the
 * colony holds or treats. */
export const noticed659=(p:Pawn):boolean=>isColonist(p)||isCarePatient(p);
const lower=(text:string):string=>text?text[0]!.toLocaleLowerCase('fr-FR')+text.slice(1):text;
export const buildingName659=(kind:StructureKind):string=>lower(buildingLabels[kind]);
export const itemName659=(item:ItemId):string=>lower(ITEM_DEFINITIONS[item].label);
export const mechName659=(kind:MechanoidKind|undefined):string=>mechanoidDefinition(kind??'scyther').label;
const letter=(world:World,cls:LetterClass352,title:string,text:string,targets:readonly LetterTarget352[]=[]):void=>{
  if(notices659(world))sendLetter352(world,{cls,title,text,targets});
};
const bullets=(lines:readonly string[],max=16):string=>[...lines.slice(0,max).map(line=>`  - ${line}`),...lines.length>max?[`  - … et ${lines.length-max} de plus`]:[]].join('\n');

/* ---------------------------------------------------------- prison break */
/** PrisonBreakUtility.StartPrisonBreak: one ThreatBig letter, every escaping
 * prisoner named and targeted. */
export function prisonBreakLetter659(world:World,escaping:readonly Pawn[]):void {
  letter(world,'threat-big','Évasion',`Des prisonniers tentent de s’échapper :\n\n${bullets(escaping.map(p=>p.name))}`,actors352(escaping.map(p=>p.id)));
}

/* ------------------------------------------------- relatives among arrivals */
export type ArrivalKind659='raid'|'visitors'|'caravan'|'aid'|'ambush'|'road'|'settlement'|'site'|'orbit'|'pod';
const RELATIVES_HEADER:Readonly<Record<ArrivalKind659,string>>={
  raid:'Des assaillants ont un lien avec vos gens :',visitors:'Des visiteurs ont un lien avec vos gens :',caravan:'Des membres de cette caravane ont un lien avec vos gens :',
  aid:'Des combattants venus vous aider ont un lien avec vos gens :',ambush:'Des membres de cette embuscade ont un lien avec vos gens :',road:'Des voyageurs rencontrés ont un lien avec vos gens :',
  settlement:'Des habitants ont un lien avec vos gens :',site:'Des personnes présentes ici ont un lien avec vos gens :',orbit:'Des personnes à bord ont un lien avec vos gens :',pod:'La personne sortie de cette capsule a un lien avec vos gens :',
};
interface Kin659 {arrival:Pawn;rows:{name:string;relation:string}[]}
/** PawnRelationUtility.Notify_PawnsSeenByPlayer: the arrivals related to a
 * free colonist or a prisoner, each with the most important relation. Core
 * tells a raider's relatives every time, the others' only once. */
function relativesOf(world:World,arrivals:readonly Pawn[],evenIfSeen:boolean):Kin659[] {
  const root=campaignAuthority(world);
  if(!root.relationships?.links.length)return [];
  const index=relationshipIndex(root),own=campaignLivingObservers(world).map(slot=>slot.pawn).filter(p=>(isColonist(p)&&!p.visitor||!!p.prisoner)&&p.state!=='dead');
  const out:Kin659[]=[];
  for(const arrival of arrivals){
    if(arrival.state==='dead'||!evenIfSeen&&relativeSeen659(world,arrival.id))continue;
    const rows:Kin659['rows']=[];
    for(const mate of own){
      if(mate.id===arrival.id)continue;
      // What the colonist is to the arrival, most important relation first.
      const kinds=index.kinds(arrival.id,mate.id) as readonly RelationshipViewKind[];if(!kinds.length)continue;
      const kind=[...kinds].sort((a,b)=>RELATIONSHIP_IMPORTANCE[b]-RELATIONSHIP_IMPORTANCE[a])[0]!;
      rows.push({name:mate.name,relation:lower(relationLabel617(OPINION_RELATION_LABELS,kind,relationSexOfPawn(mate,world.seed)))});
    }
    if(rows.length)out.push({arrival,rows});
  }
  return out;
}
/** Adds the relatives to the letter just sent about this arrival (the same
 * tick), or sends the separate NeutralEvent one of Notify_…_Send. */
export function relativesNotice659(world:World,arrivals:readonly Pawn[],kind:ArrivalKind659,attach=true):void {
  if(!notices659(world)||!arrivals.length)return;
  const kin=relativesOf(world,arrivals,kind==='raid'||kind==='ambush');
  if(!kin.length)return;
  rememberRelatives659(world,kin.map(k=>k.arrival.id));
  const text=`${RELATIVES_HEADER[kind]}\n\n${kin.slice(0,8).map(k=>`${k.arrival.name} :\n${bullets(k.rows.map(r=>`${r.relation} : ${r.name}`),6)}`).join('\n\n')}`;
  const root=campaignAuthority(world),state=root.letters352,last=attach?state?.archive.find(entry=>entry.id===state.stack.at(-1)):undefined;
  if(last&&isLetter352(last)&&last.tick===root.tick){
    const suffix=` : ${kin[0]!.rows[0]!.relation}`;
    if(last.title.length+suffix.length<=120)last.title+=suffix;
    last.text=`${last.text}\n\n${text}`.slice(0,1200);
    return;
  }
  letter(world,'neutral',`Lien familial : ${kin[0]!.arrival.name}`,text,actors352([kin[0]!.arrival.id]));
}

/* ----------------------------------------------------------- area revealed */
/** FogGrid.NotifyAreaRevealed. Core stays silent for an area entirely on
 * screen and under 600 cells; the simulation does not know the camera, so a
 * pocket of fewer than ten open cells plays that part. */
export const AREA_REVEALED_MIN_659=10;
export function areaRevealed659(world:World,cells:readonly number[],origin?:{x:number;z:number}):void {
  if(!notices659(world)||cells.length<2)return;
  let open=0;for(const i of cells)if(world.tiles[i]?.terrain!=='rock')open++;
  const at=origin?[cell352(origin)]:[cell352({x:cells[0]!%world.width,z:Math.floor(cells[0]!/world.width)})];
  const inside=new Set(cells),machine=(world.mechanoids??[]).find(m=>inside.has(m.z*world.width+m.x));
  if(machine)letter(world,'threat-big','Zone découverte','Une zone cachée vient de s’ouvrir. Des mécanoïdes s’y trouvent.',[...actors352([machine.id])]);
  else if(open>=AREA_REVEALED_MIN_659)letter(world,'neutral','Zone découverte','Une zone cachée vient de s’ouvrir.',at);
}

/* ------------------------------------------------------------ craftsmanship */
/** QualityUtility.SendCraftNotification: a masterwork or legendary product. */
export function craftNotice659(world:World,maker:Pawn,quality:string|undefined,thing:string,description?:string):void {
  if(quality!=='masterwork'&&quality!=='legendary'||!isColonist(maker))return;
  const legendary=quality==='legendary';
  letter(world,'positive',legendary?'Ouvrage légendaire':'Chef-d’œuvre',
    `${maker.name} a réalisé un ouvrage ${legendary?'légendaire':'digne d’un maître'} : ${thing}.${description?`\n\n${description}`:''}`,[cell352(maker)]);
}
/** CompleteConstruction and FinishRecipeAndStartStoringProduct: a tale for a
 * long work (9 500 of construction, 10 000 of crafting, in Core work units). */
export const LONG_CONSTRUCTION_659=9500,LONG_CRAFT_659=10000;

/* ------------------------------------------------------------- roof collapse */
/** RoofCollapseBufferResolver: a letter naming what was crushed, else the
 * quiet message. */
export function roofCollapseNotice659(world:World,crushed:readonly string[],first:{x:number;z:number},count:number):void {
  if(!notices659(world)||!count)return;
  if(crushed.length)letter(world,'negative','Toit effondré',`Un toit s’est effondré. Il a écrasé :\n\n${bullets(crushed)}`,[cell352(first)]);
  else sendMessage659(world,'SilentInput','Un toit s’est effondré.',cell352(first));
}

/* ----------------------------------------------------------------- ore */
type OreKind=keyof typeof ORE_DEFINITIONS;
/** MineStrikeManager.MineableIsValuable: market value of a full vein cell. */
export const ORE_VALUE_659:Readonly<Record<OreKind,number>>=Object.freeze({
  jade:200,steel:76,machinery:64,silver:40,gold:400,uranium:240,plasteel:360,
});
const orePhrase=(ore:OreKind)=>lower(ORE_DEFINITIONS[ore].label);
/** CheckStruckOre: another valuable ore uncovered beside the mined cell, not
 * already in sight nearby nor announced within twelve cells for fifteen days. */
export function struckOre659(world:World,miner:Pawn,cell:{x:number;z:number},mined:OreKind|undefined):void {
  if(!notices659(world)||!isColonist(miner)||miner.prisoner)return;
  const core=effectiveCore297(campaignAuthority(world)),width=world.width;
  const oreAt=(x:number,z:number):OreKind|undefined=>{
    if(x<0||z<0||x>=width||z>=world.height)return;
    const tile=world.tiles[z*width+x]!;return tile.terrain==='rock'?tile.ore as OreKind|undefined:undefined;
  };
  for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]] as const){
    const x=cell.x+dx,z=cell.z+dz,ore=oreAt(x,z);
    if(!ore||ore===mined||ORE_VALUE_659[ore]<=10)continue;
    const pattern=caveRadialPattern256(5.9);let visible=false;
    for(let i=1;i<pattern.count&&!visible;i++){
      const [ox,oz]=pattern.offsets[i]!;if(Math.abs(ox)<=1&&Math.abs(oz)<=1)continue;
      visible=oreAt(x+ox,z+oz)===ore&&!foggedCell256(world,(z+oz)*width+x+ox);
    }
    if(visible||recentlyStruck659(world,{x,z},ore,core))continue;
    rememberStrike659(world,{x,z,def:ore,core});
    sendMessage659(world,'PositiveEvent',`Un filon apparaît : ${orePhrase(ore)}.`,cell352({x,z}));
    recordTale659(world,'StruckMineable',[miner],{detail:orePhrase(ore)});
  }
}
/** Mineable.TrySpawnYield: MinedValuable for a very valuable cell, and
 * CaravanRemoteMining away from a player home. */
export function minedValuable659(world:World,miner:Pawn,ore:OreKind,home:boolean):void {
  if(!notices659(world))return;
  if(ORE_VALUE_659[ore]>100)recordTale659(world,'MinedValuable',[miner],{detail:orePhrase(ore)});
  if(ORE_VALUE_659[ore]>10&&!home)recordTale659(world,'CaravanRemoteMining',[miner],{detail:orePhrase(ore)});
}

/* ------------------------------------------------------------- social life */
export function breakupNotice659(world:World,a:Pawn,b:Pawn):void {
  if(!notices659(world))return;
  recordTale659(world,'Breakup',[a,b]);
  if(noticed659(a)||noticed659(b))letter(world,'negative',`Rupture : ${a.name}`,`${a.name} met fin à sa relation avec ${b.name}.`,actors352([a.id,b.id]));
}
/** InteractionWorker_MarriageProposal: both answers send a letter. */
export function proposalNotice659(world:World,a:Pawn,b:Pawn,accepted:boolean,separated:boolean):void {
  if(!notices659(world)||!noticed659(a)&&!noticed659(b))return;
  if(accepted)letter(world,'positive',`Fiançailles : ${a.name}`,`${a.name} a demandé ${b.name} en mariage. ${b.name} a accepté. La cérémonie aura lieu dans quelques jours.`,actors352([a.id,b.id]));
  else letter(world,'negative','Demande en mariage refusée',`${a.name} a demandé ${b.name} en mariage. ${b.name} a refusé.${separated?` ${a.name} et ${b.name} se séparent.`:''}`,actors352([a.id,b.id]));
}
/** GatheringWorker.SendLetter: a PositiveEvent letter for a party or a wedding. */
export function gatheringLetter659(world:World,organizer:Pawn,partner?:Pawn):void {
  if(partner)letter(world,'positive','Mariage',`${organizer.name} et ${partner.name} vont se marier. Vos gens sont invités à la cérémonie.`,actors352([organizer.id,partner.id]));
  else letter(world,'positive','Fête',`${organizer.name} organise une fête. Les membres de la colonie qui le peuvent vont s’y rendre.`,actors352([organizer.id]));
}
/* ------------------------------------------------------------------- sleep */
/** Need_Rest.NeedInterval, involuntary sleep: message and Exhausted tale. */
export function exhaustionNotice659(world:World,pawn:Pawn):void {
  if(!notices659(world))return;
  if(noticed659(pawn))sendMessage659(world,'NegativeEvent',`${pawn.name} tombe de sommeil et s’endort sur place.`,actors352([pawn.id])[0]);
  recordTale659(world,'Exhausted',[pawn]);
}
