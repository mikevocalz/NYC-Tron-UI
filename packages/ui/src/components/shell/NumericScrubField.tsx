/**
 * Older shell name for the shared precision scrubber. Both names are the same
 * component: bounded numeric entry, pointer precision modes, cancellation,
 * screen-reader adjustment and one async-aware commit boundary.
 */
// Re-exported, not redeclared: NumericScrubField keeps PrecisionScrubber's declaration identity.
export {
  /** @deprecated Use `PrecisionScrubber` from `@nyc-tron/ui/components/shell/PrecisionScrubber`. Same component. */
  PrecisionScrubber as NumericScrubField,
} from "./PrecisionScrubber.tsx";
export type {
  /** @deprecated Use `PrecisionScrubberProps`. */
  PrecisionScrubberProps as NumericScrubFieldProps,
} from "./PrecisionScrubber.tsx";
