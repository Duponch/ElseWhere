import {LEGACY_BEARD_STYLES,LEGACY_HAIR_STYLES,type BeardId,type HairId,type PawnAppearance} from './pawn-appearance.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';

/** Core HairsGeneral.xml and BeardDefs.xml, in DefDatabase order after
 * excluding zero-weight styles. Both cultures use factors of one. */
const urbanHair=LEGACY_HAIR_STYLES.map(style=>style.id);
const tribalHair:readonly HairId[]=[
 'ShaveTopBraid','BraidedKnot','Keeper','Primal','Warden','Elder',
 'Locks','Savage','Sticky','Shaved','Tuft','ScorpionTail',
];
const tribalBeard:readonly BeardId[]=[
 'NoBeard','Bushy','Norse','BeardCurly','BushyStyled','StacheAndChops','Braided','TriBraid','Seer','Urist',
];

const f=Math.fround;
type StyleRandom=Pick<WorldGenerationRandom,'value'>;

function lottery<T>(choices:readonly T[],weight:(choice:T)=>number,random:StyleRandom):T {
 const total=choices.reduce((sum,choice)=>f(sum+weight(choice)),0);
 let remaining=f(total*random.value());
 for(const choice of choices){
  remaining=f(remaining-weight(choice));
  if(remaining<=0)return choice;
 }
 // For these two Core cultures the last positive entry always consumes the
 // float32 remainder, including a draw of exactly one.
 throw Error('Starting style draw exceeded its Core catalogue');
}

export function drawStartingStyles448(random:StyleRandom,sex:PawnAppearance['sex'],tribal:boolean):Pick<PawnAppearance,'hair'|'beard'> {
 // No Ideology, so gender likelihood is 100 for all styles. All four Core
 // requests allow only Adult developmental stages, including teenagers.
 const hair=lottery<HairId>(tribal?tribalHair:urbanHair,()=>100,random);
 if(sex==='female')return {hair,beard:'NoBeard'};
 const beard=tribal?lottery(tribalBeard,id=>id==='NoBeard'?1000:f(f(.3)*100),random)
  :lottery(LEGACY_BEARD_STYLES,style=>f(f(style.weight)*100),random).id;
 return {hair,beard};
}
