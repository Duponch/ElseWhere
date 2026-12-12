/** Core saves "TaggedString" text: semantic markers `(*Tag)…(/Tag)` that the
 * game colours on display, and Unity rich-text tags already resolved
 * (`<color=#D09B61FF>`, `<b>`, `<i>`, `<size=N>`, `<material=N>`, `<quad …>`).
 * CompArt even stores the signature as the artist's coloured full name. The
 * player never sees those tags in RimWorld, so an import keeps only the
 * visible text. Only the known rich-text tags are removed: any other angle
 * bracket ("<3", "a<b") is ordinary text. Callers truncate after cleaning, so
 * their limits count visible characters. */
const MARKERS=/\(\*[^)]*\)|\(\/[A-Za-z]+\)/g;
const RICH=/<\/?(?:color|b|i|size|material)(?:=[^<>]*)?>|<quad\b[^<>]*>/gi;
export function plainCoreText(raw:string):string {
 return raw.replace(MARKERS,'').replace(RICH,'').replace(/\r\n?/g,'\n');
}
