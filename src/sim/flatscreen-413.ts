/** Core FlatscreenTelevision, Buildings_Joy and ResearchProjects. */
export const FLATSCREEN_413={researchPoints:2000,workCore:40000,maxHitPoints:80,power:330,joyGain:1.4,distance:6,width:6} as const;
export const isTelevision=(kind:unknown):boolean=>kind==='tube-television'||kind==='flatscreen-television'||kind==='megascreen-television';
