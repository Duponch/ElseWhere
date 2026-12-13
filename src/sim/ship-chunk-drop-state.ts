/** Schema and shapes of Core's ship chunk drop (ship-chunk-drop.ts), kept
 * free of imports so the bomb wave validator can read them. */
import type {Cell} from './types.ts';
export const SHIP_CHUNK_DROP_SCHEMA=597;
export const SHIP_CHUNK_CHECK_INTERVAL=100;
export const SHIP_CHUNK_EXPLOSION_RADIUS=2;
/** GenMath.RoundRandom(Bomb 50 x explosionDamageFactor .5). */
export const SHIP_CHUNK_EXPLOSION_DAMAGE=25;
export const SHIP_CHUNK_INCOMING_LIMIT=64;
export const isShipChunkDropSchema=(version:unknown):boolean=>typeof version==='number'&&Number.isSafeInteger(version)&&version>=SHIP_CHUNK_DROP_SCHEMA;
/** A chunk in flight: Core's ShipChunkIncoming skyfaller, its inner chunk
 * not yet a Thing of the map. Times are absolute Core ticks. */
export interface ShipChunkIncoming {bornAtCore:number;impactCore:number;roofHit:boolean;cell:Cell}
export interface ShipChunkDropState {revision:1;rng:number;incoming:ShipChunkIncoming[]}
