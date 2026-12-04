import { RotaryKnob } from "@nyc-tron/ui/components/shell/RotaryKnob";
import type { ArcKnobProps } from "./ArcKnob.types.ts";
export type { ArcKnobProps } from "./ArcKnob.types.ts";

/**
 * Browser build: NYC-Tron's RotaryKnob with the same range, preview and
 * single-commit contract as the SwiftUI and Compose knob. Arrow keys, Home,
 * End, Page keys, typed entry and the screen-reader adjustable actions come
 * from RotaryKnob.
 */
export function ArcKnob({ label, value, minimum, maximum, step, size = 112, enabled = true, onPreview, onCommit, onError }: ArcKnobProps) {
  if (![minimum, maximum, step, value, size].every(Number.isFinite) || maximum <= minimum || step <= 0 || size <= 0) {
    throw new RangeError("Invalid ArcKnob bounds or size");
  }
  const commit = (next: number) => {
    try { Promise.resolve(onCommit(next)).catch(error => onError?.(error)); }
    catch (error) { onError?.(error); }
  };
  return <RotaryKnob label={label} value={value} min={minimum} max={maximum} step={step} size={Math.max(44, size)}
    disabled={!enabled} onPreview={onPreview} onCommit={commit} />;
}
