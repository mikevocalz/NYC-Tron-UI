// Web / default entry. Android resolves index.native through the
// "react-native" export condition. Off Android there is no Android XR, so
// this provider reports not-this-platform and never imports native code.
import type { SpatialProvider } from "@nyc-tron/core/spatial-provider";
import { createAndroidXrProvider } from "./provider.ts";

/** The Android XR provider for this platform. On web it is always unavailable. */
export function createAndroidXrSpatialProvider(): SpatialProvider {
  return createAndroidXrProvider(null, { runtime: "web" });
}

/** True when this binary links the Android XR module. Never on web. */
export function isAndroidXrModuleLinked(): boolean {
  return false;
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
