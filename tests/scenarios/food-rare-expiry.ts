/** First local checkpoint containing the thing's Rare tick after the age threshold. */
export function firstRareFoodTick(id:number,firstSpoiledTick:number):number {
  for(let core=firstSpoiledTick*10;core<firstSpoiledTick*10+250;core++){
    if(core%250===id%250)return Math.ceil(core/10);
  }
  throw Error('Expected one Rare tick per 250 Core ticks');
}
