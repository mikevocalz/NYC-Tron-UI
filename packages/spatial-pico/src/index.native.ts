// React Native entry. Android builds link the NYCTronSpatialPico Expo
// Modules 2 module; SDK 58 exposes v2 modules on globalThis.expoV2.modules.
// iOS and builds without the module get providers that report unavailable.
import { Platform } from "react-native";
import { NATIVE_MODULE_NAME, type PicoNativeModule } from "./native.ts";
import { createPicoProviders as createProviders, type PicoImmersiveHost, type PicoSpatialProviders } from "./provider.ts";

interface ExpoModulesV2Global {
  expoV2?: { modules?: Record<string, PicoNativeModule | undefined> };
}

function nativeModule(): PicoNativeModule | null {
  if (Platform.OS !== "android") return null;
  return (globalThis as typeof globalThis & ExpoModulesV2Global).expoV2?.modules?.[NATIVE_MODULE_NAME] ?? null;
}

export interface CreatePicoSpatialProvidersOptions {
  /** The app's Viro route for PICO OS 5 / OpenXR immersive sessions. */
  readonly immersiveHost?: PicoImmersiveHost;
}

export function createPicoSpatialProviders(options: CreatePicoSpatialProvidersOptions = {}): PicoSpatialProviders {
  const native = nativeModule();
  // Off Android the module never exists, which is "not this platform"; on
  // Android a missing module means the app was built without it.
  const entry = Platform.OS === "android" ? "native" : "web";
  return createProviders({ native, entry, immersiveHost: options.immersiveHost });
}

/** True when this binary links the NYCTronSpatialPico module. */
export function isPicoNativeModuleLinked(): boolean {
  return nativeModule() !== null;
}

export * from "./shared.ts";
