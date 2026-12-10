// Pure mapping from what the native module read on the device to the shared
// @nyc-tron/core/spatial-provider contract. No React, React Native or native
// imports: the web entry and node tests load this file directly.
import type {
  SpatialCapabilities,
  SpatialMode,
  SpatialPermission,
  SpatialPermissionState,
} from "@nyc-tron/core/spatial-provider";
import type { PicoNativeDetection, PicoNativePermissionState, PicoOpenXrProbe } from "./native.ts";

/** Pinned PICO Spatial SDK; the config plugin adds exactly this version. */
export const PICO_SPATIAL_SDK_VERSION = "6.2.8";
/** Khronos loader version, the same one ViroCore's renderer ships. */
export const OPENXR_LOADER_VERSION = "1.1.65";

export const PICO_HAND_TRACKING_PERMISSION = "com.picovr.permission.HAND_TRACKING";
export const PICO_SPATIAL_DATA_PERMISSION = "com.picovr.permission.SPATIAL_DATA";
export const PICO_EYE_TRACKING_PERMISSION = "com.picovr.permission.EYE_TRACKING";
export const ANDROID_CAMERA_PERMISSION = "android.permission.CAMERA";
/** Application meta-data PICO's OpenXR runtime reads to accept an app as an XR app. */
export const PICO_APP_TYPE_META_DATA = "pvr.app.type";

/**
 * Android permission behind each contract permission on PICO. PICO Spatial SDK
 * 6.2.8 made hand, mesh and plane data runtime grants; anchors, planes and
 * meshes share SPATIAL_DATA. Head tracking has no permission, so it is absent
 * and reported as "unsupported" for the permission flow.
 */
export const picoPermissionMap: Readonly<Partial<Record<SpatialPermission, string>>> = Object.freeze({
  "hand-tracking": PICO_HAND_TRACKING_PERMISSION,
  "scene-understanding": PICO_SPATIAL_DATA_PERMISSION,
  "spatial-anchors": PICO_SPATIAL_DATA_PERMISSION,
  "eye-tracking": PICO_EYE_TRACKING_PERMISSION,
  camera: ANDROID_CAMERA_PERMISSION,
});

/** Contract permissions reported in detect(). */
export const reportedPermissions: readonly SpatialPermission[] = Object.freeze([
  "hand-tracking", "scene-understanding", "spatial-anchors", "eye-tracking",
]);

/** Distinct Android permissions for the requested contract permissions, in request order. */
export function androidPermissionsFor(permissions: readonly SpatialPermission[]): string[] {
  const out: string[] = [];
  for (const permission of permissions) {
    const android = picoPermissionMap[permission];
    if (android !== undefined && !out.includes(android)) out.push(android);
  }
  return out;
}

/** An undeclared permission can never be granted, so it is "unsupported". */
export function toSpatialPermissionState(state: PicoNativePermissionState["state"] | undefined): SpatialPermissionState {
  switch (state) {
    case "granted": return "granted";
    case "denied": return "denied";
    case "prompt": return "prompt";
    default: return "unsupported";
  }
}

export function permissionStatesFor(
  permissions: readonly SpatialPermission[],
  records: readonly PicoNativePermissionState[],
): Partial<Record<SpatialPermission, SpatialPermissionState>> {
  const byAndroid = new Map(records.map(r => [r.permission, r.state] as const));
  const out: Partial<Record<SpatialPermission, SpatialPermissionState>> = {};
  for (const permission of permissions) {
    const android = picoPermissionMap[permission];
    out[permission] = android === undefined ? "unsupported" : toSpatialPermissionState(byAndroid.get(android));
  }
  return out;
}

const XR_SUCCESS = "XR_SUCCESS";

/**
 * True when the runtime itself says it is PICO's: its runtime name, or a
 * PICO / ByteDance vendor extension. Never the device model.
 */
export function isPicoOpenXrRuntime(probe: PicoOpenXrProbe): boolean {
  if (/pico/i.test(probe.runtimeName)) return true;
  return probe.extensions.some(name => name.startsWith("XR_PICO_") || name.startsWith("XR_BD_"));
}

/** Core passthrough extensions (XR_FB_passthrough, XR_HTC_passthrough, ...). */
export function passthroughExtensions(probe: PicoOpenXrProbe): string[] {
  return probe.extensions.filter(name => /^XR_[A-Z]+_passthrough$/.test(name));
}

const runtimeMissingResults = new Set(["XR_ERROR_RUNTIME_UNAVAILABLE", "XR_ERROR_RUNTIME_FAILURE", "XR_ERROR_INITIALIZATION_FAILED"]);

type Details = Record<string, string | number | boolean>;

function openXrDetails(probe: PicoOpenXrProbe): Details {
  const details: Details = { openXrLoaderVersion: OPENXR_LOADER_VERSION, openXrLoaderInit: probe.loaderInit };
  if (probe.enumerate) details.openXrEnumerate = probe.enumerate;
  if (probe.extensions.length > 0) details.openXrExtensions = probe.extensions.join(" ");
  if (probe.createInstance) details.openXrCreateInstance = probe.createInstance;
  if (probe.runtimeName) details.openXrRuntimeName = probe.runtimeName;
  if (probe.runtimeVersion) details.openXrRuntimeVersion = probe.runtimeVersion;
  if (probe.getSystem) details.openXrGetSystem = probe.getSystem;
  if (probe.systemName) details.openXrSystemName = probe.systemName;
  if (probe.getSystem === XR_SUCCESS) details.openXrVendorId = probe.vendorId;
  if (probe.blendModes.length > 0) details.openXrBlendModes = probe.blendModes.join(" ");
  return details;
}

/**
 * PICO OS 6 capabilities. Only `window` is offered: the SDK reports a
 * spatial platform and the React activity is in Shared Space, not a Stage.
 * Its WindowContainer is what the provider resizes.
 */
export function mapPicoOs6Capabilities(
  detection: PicoNativeDetection,
  permissions: Partial<Record<SpatialPermission, SpatialPermissionState>>,
): SpatialCapabilities {
  const details: Details = { sdkStatus: detection.sdkStatus };
  if (detection.sdkVersion) details.spatialSdkVersion = detection.sdkVersion;
  if (detection.sdkError) details.sdkError = detection.sdkError;
  if (detection.spaceState) details.spaceState = detection.spaceState;
  if (detection.containerType) details.containerType = detection.containerType;
  if (detection.containerError) details.containerError = detection.containerError;
  if (detection.containerName) details.containerName = detection.containerName;
  const unavailable = (reason: SpatialCapabilities["reason"]): SpatialCapabilities =>
    ({ platform: "pico-os6", available: false, modes: [], reason, permissions, details });

  switch (detection.sdkStatus) {
    case "not-linked": return unavailable("runtime-missing");
    case "check-failed": return unavailable("unknown");
    case "not-spatial-platform": return unavailable("not-this-platform");
    case "spatial-platform":
      // The OS gives every activity of a spatial app a WindowContainer; the
      // SDK's registry ("none") only knows containers the SDK opened.
      if (detection.containerType === "stage" || detection.spaceState === "full") return unavailable("feature-missing");
      return { platform: "pico-os6", available: true, modes: ["window"], permissions, details };
  }
}

/**
 * PICO OS 5 (and any PICO OpenXR runtime) capabilities, read through the
 * Khronos loader. `immersive-vr` needs a head-mounted system; `immersive-ar`
 * also needs a passthrough extension. Rendering belongs to the app's Viro
 * route, so these modes say what the runtime offers, not that a scene runs.
 */
export function mapPicoOpenXrCapabilities(
  probe: PicoOpenXrProbe,
  permissions: Partial<Record<SpatialPermission, SpatialPermissionState>>,
): SpatialCapabilities {
  const details = openXrDetails(probe);
  const unavailable = (reason: SpatialCapabilities["reason"]): SpatialCapabilities =>
    ({ platform: "pico-openxr", available: false, modes: [], reason, permissions, details });

  if (probe.loaderInit !== XR_SUCCESS) return unavailable("runtime-missing");
  if (probe.enumerate !== XR_SUCCESS) {
    return unavailable(runtimeMissingResults.has(probe.enumerate) ? "runtime-missing" : "unknown");
  }
  if (!isPicoOpenXrRuntime(probe)) return unavailable("not-this-platform");
  // PICO's runtime refuses an instance for an app that is not marked as an XR
  // app ("current activity is not marked as an xr app" on the OS 6 emulator).
  if (probe.createInstance !== XR_SUCCESS) return unavailable("feature-missing");
  if (probe.getSystem !== XR_SUCCESS) return unavailable("feature-missing");

  const passthrough = passthroughExtensions(probe);
  const modes: SpatialMode[] = passthrough.length > 0 ? ["immersive-vr", "immersive-ar"] : ["immersive-vr"];
  if (passthrough.length > 0) details.passthroughExtensions = passthrough.join(" ");
  return { platform: "pico-openxr", available: true, modes, permissions, details };
}

/** Capabilities when no native module is linked (web, iOS, an app built without it). */
export function unlinkedCapabilities(platform: "pico-os6" | "pico-openxr", entry: "web" | "native"): SpatialCapabilities {
  return {
    platform,
    available: false,
    modes: [],
    reason: entry === "web" ? "not-this-platform" : "runtime-missing",
    permissions: {},
    details: { entry, nativeModule: false },
  };
}
