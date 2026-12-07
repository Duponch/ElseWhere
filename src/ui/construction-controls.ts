import { constructionMaterials, validConstructionMaterial, type ConstructionMaterial } from '../sim/construction-materials';
import { BUILDING_MATERIALS } from '../sim/building-materials';
import {SCHEMA_VERSION} from '../sim/types';
import { footprintCells } from '../sim/definitions';
import type { Job, JobKind, Structure, World } from '../sim/types';
import {CONSTRUCTION_STUFF_KINDS,constructionCostText,constructionDeliveryText,constructionMaterialLabel} from './construction-material-presentation';

const stuffable = CONSTRUCTION_STUFF_KINDS;
export const defaultPlacementMaterial = (tool:string):ConstructionMaterial =>
  validConstructionMaterial(tool,'wood')?'wood':constructionMaterials(tool)[0]!;
export const placementMaterial = (tool:string, material:ConstructionMaterial):ConstructionMaterial|undefined =>
  tool==='brewery'||tool==='fermenting-barrel'?'wood':(tool==='torch-lamp'||tool==='wall-torch')?'wood':tool==='rocket-swarm-turret'||tool==='watermill-generator'||tool==='moisture-pump'||tool==='flatscreen-television'||tool==='vent'||tool==='tool-cabinet'||tool==='ied-high-explosive'||tool==='ied-incendiary'||tool==='ied-emp'||tool==='ied-smoke'||tool==='ied-firefoam'||tool==='ied-antigrain'?'steel':(tool==='firefoam-popper'||tool==='ship-cryptosleep-casket'||tool==='ship-beam'||tool==='ship-engine'||tool==='ship-reactor'||tool==='cryptosleep-casket'||tool==='fueled-smithy'||tool==='electric-smithy'||tool==='geothermal-generator'||tool==='electric-smelter'||tool==='biofuel-refinery'||tool==='chemfuel-generator'||tool==='nutrient-paste-dispenser'||tool==='hopper'||tool==='orbital-beacon'||tool==='comms-console'||tool==='deep-drill'||tool==='ground-scanner'||tool==='long-range-scanner'||tool==='vitals-monitor'||tool==='hydroponics-basin'||tool==='tube-television'||tool==='mini-turret'||tool==='foam-turret'||tool==='autocannon-turret'||tool==='uranium-slug-turret'||tool==='mortar')?'steel':tool==='machining-table'||tool==='hi-tech-research-bench'&&Number(SCHEMA_VERSION)<483||tool==='multi-analyzer'||tool==='fabrication-bench'||tool==='heater'||tool==='wind-turbine'||tool==='power-conduit'||tool==='waterproof-conduit'||tool==='hidden-conduit'||tool==='power-switch'||tool==='battery'||tool==='solar-generator'||tool==='fueled-stove'||tool==='electric-stove'||tool==='cooler'||tool==='wood-generator'||tool==='flood-light'||tool==='standing-lamp'||tool==='sun-lamp'||tool==='wall-lamp'?'steel':stuffable.has(tool) ? validConstructionMaterial(tool,material)?material:defaultPlacementMaterial(tool) : tool === 'butcher-table' || tool === 'campfire' || tool === 'passive-cooler' ? 'wood' : undefined;

export function constructionControls(onChange:()=>void) {
  const control = document.getElementById('construction-material-controls')!;
  const select = document.getElementById('construction-material') as HTMLSelectElement;
  let previousTool='';
  select.onchange = onChange;
  return {
    material(tool:string) { return placementMaterial(tool, select.value as ConstructionMaterial); },
    update(tool:string, hint:string):string {
      control.hidden = !stuffable.has(tool);
      if(stuffable.has(tool)&&tool!==previousTool) {
        const preferred=select.value;
        select.replaceChildren(...constructionMaterials(tool).map(material=>{
          const option=document.createElement('option');option.value=material;option.textContent=constructionMaterialLabel(material);return option;
        }));
        select.value=validConstructionMaterial(tool,preferred)?preferred:defaultPlacementMaterial(tool);previousTool=tool;
      }
      const material = placementMaterial(tool, select.value as ConstructionMaterial);
      if (!material&&tool!=='build-bridge') return hint;
      const rest=(tool==='bed'||tool==='double-bed'||tool==='royal-bed')&&material&&BUILDING_MATERIALS[material].restFactor<1?' · Efficacité du repos : 90 %':'';
      return `${constructionCostText({kind:tool as JobKind,material},true)} à livrer${rest} · ${hint}`;
    },
  };
}

export function constructionDeliveryLabel(world:World, job:Job):string {
  return constructionDeliveryText(world,job);
}

export function structureFootprintLabel(structure:Structure):string {
  const cells=footprintCells(structure),xs=cells.map(c=>c.x),zs=cells.map(c=>c.z);
  return `${Math.max(...xs)-Math.min(...xs)+1} × ${Math.max(...zs)-Math.min(...zs)+1}`;
}
