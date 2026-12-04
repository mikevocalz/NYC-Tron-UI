// iOS / visionOS / Android entry (the "react-native" export condition).
// Apple builds link NYCTronSpatialVisionOS; on iOS it answers
// not-this-platform, and Android has no module at all.
import { requireOptionalNativeModule } from "expo";
import type { SpatialProvider } from "@nyc-tron/core/spatial-provider";
import { NATIVE_MODULE_NAME } from "./payload.ts";
import { createVisionOSProvider, type VisionOSNativeModule } from "./provider.ts";

export { NATIVE_MODULE_NAME } from "./payload.ts";
export type { VisionOSNativeModule } from "./provider.ts";

interface ExpoModulesV2Global {
  expoV2?: { modules?: Record<string, VisionOSNativeModule | undefined> };
}

const legacyNative = requireOptionalNativeModule<VisionOSNativeModule>(NATIVE_MODULE_NAME);

function nativeModule(): VisionOSNativeModule | null {
  const v2 = (globalThis as typeof globalThis & ExpoModulesV2Global).expoV2?.modules?.[NATIVE_MODULE_NAME];
  return v2 ?? legacyNative ?? null;
}

/** True when this binary links the visionOS module (any Apple build). */
export function isVisionOSSpatialModuleLinked(): boolean {
  return nativeModule() !== null;
}

export function createVisionOSSpatialProvider(): SpatialProvider {
  return createVisionOSProvider(nativeModule());
}
