import {actors352} from './letter-producers-352.ts';
import {sendLetter352,type LetterTarget352} from './letters-352.ts';
import {sendWorldMessage659} from './messages-659.ts';
import {notices659,relativesNotice659} from './notices-659.ts';
import {recordIncidentTale659,recordTale659} from './tales-659.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import {activeThreat,isColonist} from './affiliation.ts';
import {playerHomeMap648} from './roaming-648.ts';
import {VerseRand,hashCombineInt} from './verse-rand.ts';
import type {CampaignState} from './world-map-state.ts';
import {TICKS_PER_DAY,type Pawn,type World} from './types.ts';

/* Core's letters and messages of an expedition (schema 659): entering an enemy
 * base or a site, a victory, a base destroyed, an empty pantry, a crisis. */
const tile=(at:number):LetterTarget352=>({kind:'tile',tile:at});
const caravan=(id:number):LetterTarget352=>({kind:'caravan',id});
export const caravanName659=(id:number):string=>`La caravane n° ${id}`;
/** A colonist of the map, drawn apart from the campaign's stream (Core draws it with Rand). */
function someColonist(map:World,salt:number):Pawn|undefined {
  const free=map.pawns.filter(p=>isColonist(p)&&!p.prisoner&&!p.visitor&&p.state!=='dead');
  return free.length?free[new VerseRand(hashCombineInt(hashCombineInt(map.seed,map.tick),salt)).range(0,free.length)]:undefined;
}

/** SettlementUtility.AttackNow. */
export function enteredEnemyBase659(map:World,members:readonly Pawn[],caravanId:number,settlement:string,generated:boolean):void {
  if(!notices659(map))return;
  sendLetter352(map,{cls:'neutral',title:'Attaque d’une colonie',text:`${caravanName659(caravanId)} pénètre dans ${settlement}. Ses habitants la défendront.`,targets:actors352(members.map(p=>p.id))});
  if(generated)relativesNotice659(map,foreigners(map,members),'settlement');
}
/** CaravanArrivalAction_VisitSite.DoEnter. A site that holds machines awake
 * enough to matter uses the red letter of its part (SitePartWorker). */
export function enteredSite659(map:World,members:readonly Pawn[],caravanId:number,generated:boolean):void {
  if(!notices659(map))return;
  sendLetter352(map,{cls:'neutral',title:'Arrivée sur le site',text:`${caravanName659(caravanId)} arrive sur le site visé.`,targets:actors352(members.map(p=>p.id))});
  if(generated)relativesNotice659(map,foreigners(map,members),'site',false);
}
const foreigners=(map:World,members:readonly Pawn[]):Pawn[]=>{const own=new Set(members);return map.pawns.filter(p=>!own.has(p)&&!isColonist(p)&&p.state!=='dead');};

/** SettlementDefeatUtility.CheckDefeated. */
export function settlementDefeated659(root:CampaignState,map:World,at:number,settlement:string,faction:{name:string;eliminated:boolean},gains:readonly {name:string;goodwill:number}[]):void {
  if(!notices659(map))return;
  const text=[`${settlement} est tombé : plus personne ne le défend. Vous pouvez le fouiller et en repartir quand vous voulez, tant qu’aucun ennemi ne revient.`,
    ...faction.eliminated?[`C’était la dernière colonie de ${faction.name} : cette faction n’existe plus.`]:[],
    ...gains.length?[`Ses ennemis vous en savent gré :\n${gains.map(g=>`  - ${g.name} : +20 (${g.goodwill})`).join('\n')}`]:[]].join('\n\n');
  sendLetter352(root as unknown as World,{cls:'positive',title:'Colonie ennemie détruite',text,targets:[tile(at)]});
  const teller=someColonist(map,0x5e77);if(teller)recordTale659(map,'CaravanAssaultSuccessful',[teller]);
}
/** CaravansBattlefield.CheckWonBattle. */
export function battlefieldWon659(root:CampaignState,map:World,at:number|undefined):void {
  if(!notices659(map))return;
  sendLetter352(root as unknown as World,{cls:'positive',title:'Embuscade repoussée',
    text:'La caravane a vaincu ses assaillants. Elle peut se soigner, ramasser ce qui traîne, puis se reformer pour reprendre la route.',targets:at===undefined?[]:[tile(at)]});
  const teller=someColonist(map,0xba77);if(teller)recordTale659(map,'CaravanAmbushDefeated',[teller]);
}
/** CaravanExitMapUtility.AddCaravanExitTaleIfShould: each free colonist who
 * leaves home on foot, or another map where an enemy is still up. */
export function caravanLeaves659(map:World,members:readonly Pawn[]):void {
  if(!notices659(map))return;
  const def=playerHomeMap648(map)?'CaravanFormed':map.pawns.some(p=>!isColonist(p)&&activeThreat(p))||(map.mechanoids??[]).some(m=>m.state!=='dead'&&m.state!=='downed')||(map.wildlife?.animals??[]).some(a=>!!a.manhunter&&a.state!=='dead')?'CaravanFled':undefined;
  if(def)for(const p of members)if(isColonist(p)&&!p.prisoner)recordTale659(map,def,[p]);
}
/** Caravan_NeedsTracker.TrySatisfyPawnsNeeds: told once, until there is food
 * again. The memory is the caravans' journal over the last day. */
export function caravanOutOfFood659(world:World,groupId:number):void {
  if(!notices659(world))return;
  const root=campaignAuthority(world),text=`${caravanName659(groupId)} n’a plus rien à manger.`,rows=root.worldGroups?.events??[];
  for(let i=rows.length-1;i>=0;i--){const row=rows[i]!;if(row.tick<=root.tick-TICKS_PER_DAY)break;if(row.message===text)return;}
  sendWorldMessage659(world,'ThreatBig',text,caravan(groupId));
}
/** MentalStateHandler.TryStartMentalState: an extreme break of a traveller. */
export const travellerBreaks659=(world:World,groupId:number,person:Pawn,crisis:string):void=>
  sendWorldMessage659(world,'ThreatSmall',`${person.name} craque en voyage : ${crisis}.`,caravan(groupId));
/** IncidentWorker_CaravanMeeting and _CaravanDemand: their tale (the caravan's
 * members tell it), and the relatives among the people met. */
export function caravanEncounter659(root:CampaignState,members:readonly Pawn[],incident:'meeting'|'demand',strangers:readonly Pawn[]):void {
  const world=root as unknown as World;
  if(!notices659(world))return;
  recordIncidentTale659(world,incident==='meeting'?'CaravanMeeting':'CaravanDemand',members);
  if(incident==='meeting')relativesNotice659(world,strangers,'road',false);
}
