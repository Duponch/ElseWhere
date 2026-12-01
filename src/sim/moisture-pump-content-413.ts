import type {Terrain} from './types.ts';

/** Core MoisturePump, TerrainDef.driesTo and CompTerrainPump. */
export const MOISTURE_PUMP_413={maxRadius:6.9,durationCore:60*60000,intervalCore:250,researchPoints:1200} as const;
export const dryTerrain413:Readonly<Partial<Record<Terrain,Terrain>>>=Object.freeze({
  'marshy-soil':'soil-natural',
  'soft-sand':'sand',
  mud:'soil-natural',
  'water-shallow':'gravel',
  'ocean-shallow':'gravel',
  marsh:'soil-natural',
});

export function validDrainedBridge413(terrain:unknown,version:number):boolean {
  return version>=413&&(terrain==='soil-natural'||terrain==='sand'||terrain==='gravel'||terrain==='ice');
}

export function moistureRadius413(progressCore:number):number {
  return Math.min(MOISTURE_PUMP_413.maxRadius,progressCore*MOISTURE_PUMP_413.maxRadius/MOISTURE_PUMP_413.durationCore);
}
