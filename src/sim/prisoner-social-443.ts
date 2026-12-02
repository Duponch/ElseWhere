import {factionOf,isColonist} from './affiliation.ts';
import type {Pawn} from './types.ts';

export function prisonerPair443(a:Pawn,b:Pawn,version:number):boolean {
 return !!a.prisoner&&!!b.prisoner&&prisonerSocialPeers443(a,b,version);
}

export function prisonerSocialPeers443(a:Pawn,b:Pawn,version:number):boolean {
 if(version<443||!a.prisoner&&!b.prisoner||a.prisoner?.breakout?.active||b.prisoner?.breakout?.active||a.prisoner?.escape||b.prisoner?.escape)return false;
 if(a.prisoner?.releasedAt!==undefined||b.prisoner?.releasedAt!==undefined)return false;
 const first=a.worldAffiliation259,second=b.worldAffiliation259;
 return first&&second?first.factionId!==null&&first.factionId===second.factionId:factionOf(a)===factionOf(b);
}

export const freeColonistPair443=(a:Pawn,b:Pawn):boolean=>isColonist(a)&&isColonist(b)&&!a.prisoner&&!b.prisoner;
