// iOS / Android entry. Android: SDK 58 exposes @ExpoModule objects on
// globalThis.expoV2.modules (the module is Expo Modules 2, like
// @nyc-tron/reserved-regions). iOS has no Android XR, and an Android binary
// without the module linked gets the same not-this-platform provider: no
// throw, inline fallback.
import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";
import type { SpatialProvider } from "@nyc-tron/core/spatial-provider";
import { createAndroidXrProvider } from "./provider.ts";
import { NATIVE_MODULE_NAME, type AndroidXrNative } from "./native-records.ts";

interface ExpoModulesV2Global {
  expoV2?: { modules?: Record<string, AndroidXrNative | undefined> };
}

function nativeModule(): AndroidXrNative | null {
  if (Platform.OS !== "android") return null;
  const v2 = (globalThis as typeof globalThis & ExpoModulesV2Global).expoV2?.modules?.[NATIVE_MODULE_NAME];
  return v2 ?? requireOptionalNativeModule<AndroidXrNative>(NATIVE_MODULE_NAME) ?? null;
}

/** The Android XR provider for this platform. */
export function createAndroidXrSpatialProvider(): SpatialProvider {
  return createAndroidXrProvider(nativeModule(), { runtime: Platform.OS });
}

/** True when this binary links the Android XR module (Android only). */
export function isAndroidXrModuleLinked(): boolean {
  return nativeModule() !== null;
}

export { createAndroidXrProvider } from "./provider.ts";
export type { AndroidXrProviderOptions } from "./provider.ts";
export {
  ANDROID_XR_PERMISSIONS, androidPermissionsFor, capabilitiesFromNative, modesFromNative,
  permissionStatesFromNative, sessionEventFromNative, startFallbackFromNative, unavailableReason,
} from "./mapping.ts";
export { JETPACK_XR_VERSIONS, NATIVE_MODULE_NAME } from "./native-records.ts";
export type {
  AndroidXrNative, NativeDetection, NativePermissionState, NativeSessionCreation, NativeSessionEvent,
  NativeStartResult, NativeSubscription,
} from "./native-records.ts";
