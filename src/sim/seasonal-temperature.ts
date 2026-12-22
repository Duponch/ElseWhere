import {effectiveCore297} from './core-phase-297.ts';
import {climateTick,geographicLongitudeOffsetCore256,geographicSeasonTemperature256,seasonTemperature,siteClimateDefinition} from './site-climate.ts';
import type {World} from './types.ts';

/** Core MapTemperature.SeasonalTemp excludes weather and the daily cycle.
 * Historical nongeographic maps keep their existing local climate model. */
export function seasonalTemperature(w:World):number {
 if(!w.climate)return 21;
 const definition=siteClimateDefinition(w),civil=climateTick(w);
 return w.climate.revision===4?geographicSeasonTemperature256(definition,civil*10-geographicLongitudeOffsetCore256(definition.longitude)+effectiveCore297(w)-w.tick*10):seasonTemperature(definition.latitude,definition.meanTemperature,civil);
}
