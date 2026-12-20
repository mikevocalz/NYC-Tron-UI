// QNX shells can publish live physical obstructions through the shared provider.
// Never subscribe to browser viewport events or load the iOS/Android Expo module.
import { useReservedRegionsOverride } from "./ReservedRegionsOverride.tsx";
import { NO_REGIONS } from "./payload.ts";
export { ReservedRegionsOverride, useReservedRegionsOverride } from "./ReservedRegionsOverride.tsx";
export type { ReservedRegionsOverrideProps } from "./ReservedRegionsOverride.tsx";
export { useWindowControlsInsets } from "./useWindowControlsInsets.ts";

export function useReservedRegions() {
  return useReservedRegionsOverride() ?? NO_REGIONS;
}

// The override is app-supplied. Automatic sensor discovery is unavailable.
export function isReservedRegionsAvailable() { return false; }
export { NATIVE_MODULE_NAME, toRegions, regionsEqual, NO_WINDOW_CONTROLS, toWindowControlsInsets, windowControlsEqual } from "./payload.ts";
export type { FoldOcclusionType, FoldOrientation, FoldState, ReservedRegion, TitleBarInsets } from "./payload.ts";
