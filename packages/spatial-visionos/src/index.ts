// Web / default entry. No native module exists here, so the provider reports
// not-this-platform for every call. Native builds resolve index.native through
// the "react-native" export condition.
import type { SpatialProvider } from "@nyc-tron/core/spatial-provider";
import { createVisionOSProvider } from "./provider.ts";

export { NATIVE_MODULE_NAME } from "./payload.ts";
export type { VisionOSNativeModule } from "./provider.ts";

/** True when this binary links the visionOS module. Never on web. */
export function isVisionOSSpatialModuleLinked(): boolean {
  return false;
}

export function createVisionOSSpatialProvider(): SpatialProvider {
  return createVisionOSProvider(null);
}
