/** Core 1.6.4871 BookcaseBase and both concrete ThingDefs. Bookcase storage
 * uses the existing shelf owner/identity, with its own fixed book-only rule,
 * capacity and storage-group tag. Individual books remain original items. */
export type BookcaseKind383='bookcase'|'small-bookcase';
export const BOOKCASE_SCHEMA_383=383;
export const isBookcaseKind383=(kind:unknown):kind is BookcaseKind383=>kind==='bookcase'||kind==='small-bookcase';
export const BOOKCASE_MAX_PER_CELL_383=5;
export const BOOKCASE_FACTS_383=Object.freeze({
  bookcase:Object.freeze({defName:'Bookcase',stuff:20,coreWork:500,hitPoints:100,mass:8,cells:2}),
  'small-bookcase':Object.freeze({defName:'BookcaseSmall',stuff:10,coreWork:250,hitPoints:50,mass:4,cells:1}),
});
/** Verse's per-structure MaxHitPoints finalisation uses Float32 and
 * midpoint-to-even. In particular the wooden small bookcase has 32 HP,
 * not the JS Math.round result 33; an undamaged source should stay healthy. */
export function bookcaseMaxHp383(kind:BookcaseKind383,factor:number):number {
  const v=Math.fround(Math.fround(BOOKCASE_FACTS_383[kind].hitPoints)*Math.fround(factor)),floor=Math.floor(v);
  return v-floor===.5?floor+floor%2:Math.round(v);
}

/** Core RoomStatWorker_ReadingBonus: diminishing return per five books in
 * all bookcases in the room, capped at 20%. Not a fixed bonus per building. */
export function bookcaseRoomBonus383(books:number):number {
  const filled=books/BOOKCASE_MAX_PER_CELL_383;
  return 1+Math.min(.2,Math.min(1,filled)*.04+Math.max(0,Math.min(1,filled-1))*.02+Math.max(0,Math.min(1,filled-2))*.01+Math.max(0,filled-3)*.005);
}
