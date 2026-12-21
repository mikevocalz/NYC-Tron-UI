/**
 * Older shell name for the shared precision scrubber. Both names are the same
 * component: bounded numeric entry, pointer precision modes, cancellation,
 * screen-reader adjustment and one async-aware commit boundary.
 */
import {PrecisionScrubber} from "./PrecisionScrubber.tsx";
import type {PrecisionScrubberProps} from "./PrecisionScrubber.tsx";

/** @deprecated Use `PrecisionScrubber` from `@nyc-tron/ui/components/shell/PrecisionScrubber`. Same component. */
export const NumericScrubField:typeof PrecisionScrubber=PrecisionScrubber;
/** @deprecated Use `PrecisionScrubberProps`. */
export type NumericScrubFieldProps=PrecisionScrubberProps;
