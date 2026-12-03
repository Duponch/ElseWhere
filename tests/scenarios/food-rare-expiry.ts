/** First local checkpoint containing the thing's Rare tick after the age threshold. */
export function firstRareFoodTick(id:number,firstSpoiledTick:number):number {
  for(let core=firstSpoiledTick*10;core<firstSpoiledTick*10+250;core++){
    if(core%250===id%250)return Math.ceil(core/10);
  }
  throw Error('Expected one Rare tick per 250 Core ticks');
}

/** A pile already spoiled at this closed checkpoint can leave on any phase of the next one. */
export function nextRareFoodTick(id:number,tick:number):number {
  const due=firstRareFoodTick(id,tick);
  return due===tick?due+25:due;
}
