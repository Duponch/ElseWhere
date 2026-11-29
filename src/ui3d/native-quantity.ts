import type {NativeGesture} from './native-contract';

/** Core GenUI.CurrentAdjustmentMultiplier. */
export function adjustmentMultiplier(gesture?: NativeGesture): number {
  return (gesture?.ctrl ? 10 : 1) * (gesture?.shift ? 100 : 1);
}

export function adjustedCount(value: number, direction: -1 | 1, min: number, max: number, gesture?: NativeGesture): number {
  return Math.max(min, Math.min(max, value + direction * adjustmentMultiplier(gesture)));
}
