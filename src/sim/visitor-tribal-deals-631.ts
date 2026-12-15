/** Schema 631: what a tribal visitor trades (Core `Visitor_Neolithic_Standard`). A leaf
 * module, so the price rules can import it without a cycle.
 *
 * Handled besides what any trader handles (BuyExpensiveSimple, art, instruments, the
 * drug category): pemmican, herbal medicine, and the Cloth/Chocolate MultiDef. The
 * outlander visitor's industrial wares (components, industrial medicine, survival
 * meals, reinforced barrels) are not in the tribal list. */
export const TRIBAL_VISITOR_DEALS_631:ReadonlySet<string>=new Set(['pemmican','herbal-medicine','cloth','chocolate','short-bow','recurve-bow','greatbow','pila']);
export const TRIBAL_VISITOR_UNHANDLED_631:ReadonlySet<string>=new Set(['component','survival-meal','medicine','reinforced-barrel']);
