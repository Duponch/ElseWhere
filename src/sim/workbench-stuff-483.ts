import type {ConstructionMaterial} from './building-materials.ts';

/** Additional pairs only: an existing blueprint keeps its paid recipe and HP. */
export const WORKBENCH_STUFF_SCHEMA_483=483;
export const WORKBENCH_METALS_483=Object.freeze(['silver','gold','plasteel','uranium'] as const);
export const WORKBENCH_STUFF_FACTS_483=Object.freeze({
 'butcher-table':{stuff:75,wood:20,steel:0,components:0,work:2000,hp:180},
 'tailor-bench':{stuff:75,wood:0,steel:0,components:0,work:2000,hp:180},
 'electric-tailor-bench':{stuff:75,wood:0,steel:50,components:2,work:2500,hp:180},
 stonecutter:{stuff:75,wood:0,steel:30,components:0,work:2000,hp:180},
 'research-bench':{stuff:75,wood:0,steel:25,components:0,work:2800,hp:250},
 'hi-tech-research-bench':{stuff:150,wood:0,steel:100,components:10,work:5000,hp:250},
 sarcophagus:{stuff:60,wood:0,steel:0,components:0,work:2400,hp:250},
});
export type WorkbenchStuffKind483=keyof typeof WORKBENCH_STUFF_FACTS_483;
export const workbenchStuffKind483=(kind:unknown):kind is WorkbenchStuffKind483=>typeof kind==='string'&&Object.hasOwn(WORKBENCH_STUFF_FACTS_483,kind);
export function additionalWorkbenchStuff483(kind:unknown,material:unknown):material is ConstructionMaterial {
 return material==='steel'?kind==='butcher-table':material==='jade'?kind==='research-bench':
  typeof material==='string'&&(WORKBENCH_METALS_483 as readonly string[]).includes(material)&&workbenchStuffKind483(kind);
}
