// Pure mapping from what the Android XR module reads to the shared
// @nyc-tron/core/spatial-provider contract. No React Native or native import,
// so node tests and the web entry load it as is.
import type {
  SpatialCapabilities, SpatialMode, SpatialPermission, SpatialPermissionState,
  SpatialSessionEvent, SpatialStartResult, SpatialUnavailableReason,
} from "@nyc-tron/core/spatial-provider";
import { JETPACK_XR_VERSIONS, type NativeDetection, type NativePermissionState, type NativeSessionEvent, type NativeStartResult } from "./native-records.ts";

/**
 * Contract permission -> Android XR runtime permission
 * (androidx.xr.runtime.manifest.ManifestPermission, runtime-manifest 1.0.0).
 * Anchors on Android XR need scene understanding. `camera` has no Android XR
 * provider permission here: the provider never asks for it.
 */
export const ANDROID_XR_PERMISSIONS: Readonly<Record<SpatialPermission, string | null>> = Object.freeze({
  "hand-tracking": "android.permission.HAND_TRACKING",
  "head-tracking": "android.permission.HEAD_TRACKING",
  "eye-tracking": "android.permission.EYE_TRACKING_COARSE",
  "scene-understanding": "android.permission.SCENE_UNDERSTANDING_COARSE",
  "spatial-anchors": "android.permission.SCENE_UNDERSTANDING_COARSE",
  camera: null,
});

const allPermissions = Object.keys(ANDROID_XR_PERMISSIONS) as SpatialPermission[];
const permissionStates: readonly SpatialPermissionState[] = ["granted", "denied", "prompt", "unsupported"];

/** Distinct Android permission names behind the given contract permissions. */
export function androidPermissionsFor(permissions: readonly SpatialPermission[]): string[] {
  const names = new Set<string>();
  for (const permission of permissions) {
    const name = ANDROID_XR_PERMISSIONS[permission];
    if (name) names.add(name);
  }
  return [...names];
}

/**
 * Contract permission states from the native per-Android-permission states.
 * Anything the module did not report, or reported with an unknown state, is
 * `unsupported`: never assumed granted.
 */
export function permissionStatesFromNative(
  requested: readonly SpatialPermission[],
  records: readonly NativePermissionState[],
): Partial<Record<SpatialPermission, SpatialPermissionState>> {
  const byName = new Map(records.map(r => [r.permission, r.state]));
  const out: Partial<Record<SpatialPermission, SpatialPermissionState>> = {};
  for (const permission of requested) {
    const name = ANDROID_XR_PERMISSIONS[permission];
    const state = name ? byName.get(name) : undefined;
    out[permission] = permissionStates.includes(state as SpatialPermissionState) ? state as SpatialPermissionState : "unsupported";
  }
  return out;
}

export function allPermissionsUnsupported(requested: readonly SpatialPermission[] = allPermissions): Partial<Record<SpatialPermission, SpatialPermissionState>> {
  return Object.fromEntries(requested.map(p => [p, "unsupported" as const]));
}

export { allPermissions as androidXrSpatialPermissions };

/**
 * Modes the scene's SpatialCapability set allows.
 *
 * In Full Space SceneCore reports the real set, so each Full Space mode is
 * listed only when its capabilities are present. In Home Space SceneCore does
 * not report Full Space capabilities until the system has switched, so the
 * Full Space modes are listed as requestable when the device has the Android
 * XR spatial API, and start() checks the capabilities after the switch and
 * falls back with `mode-unsupported` if they are missing. `details`
 * carries `fullSpaceVerified` so callers can tell the two apart.
 */
export function modesFromNative(detection: NativeDetection): SpatialMode[] {
  if (detection.session !== "ready") return [];
  const caps = new Set(detection.capabilities);
  if (!detection.fullSpace) {
    return detection.featureSpatialApi ? ["window", "volume", "immersive-vr", "immersive-ar"] : ["window"];
  }
  const modes: SpatialMode[] = ["window"];
  const content3d = caps.has("spatial-3d-content");
  if (content3d) modes.push("volume");
  if (content3d && (caps.has("passthrough-control") || caps.has("app-environment"))) modes.push("immersive-vr");
  if (content3d && caps.has("passthrough-control")) modes.push("immersive-ar");
  return modes;
}

/** Why the device cannot present spatially, from the Session creation result. */
export function unavailableReason(detection: NativeDetection): SpatialUnavailableReason | undefined {
  switch (detection.session) {
    case "ready": return undefined;
    case "skipped": return detection.featureOpenXr ? "feature-missing" : "not-this-platform";
    case "unsupported-device": return "not-this-platform";
    case "apk-required": return "runtime-missing";
    case "timed-out":
    case "failed":
    case "no-activity":
      return "unknown";
  }
}

export function capabilitiesFromNative(
  detection: NativeDetection,
  permissions: Partial<Record<SpatialPermission, SpatialPermissionState>>,
): SpatialCapabilities {
  const modes = modesFromNative(detection);
  const reason = modes.length > 0 ? undefined : unavailableReason(detection) ?? "unknown";
  const details: Record<string, string | number | boolean> = {
    sdkInt: detection.sdkInt,
    featureXrApiSpatial: detection.featureSpatialApi,
    featureXrApiOpenXr: detection.featureOpenXr,
    session: detection.session,
    capabilities: [...detection.capabilities].sort().join(","),
    fullSpace: detection.fullSpace,
    fullSpaceVerified: detection.fullSpace,
    ...JETPACK_XR_VERSIONS,
  };
  if (detection.sessionDetail) details.sessionDetail = detection.sessionDetail;
  if (typeof detection.passthroughOpacity === "number") details.passthroughOpacity = detection.passthroughOpacity;
  if (detection.activeMode) details.activeMode = detection.activeMode;
  return {
    platform: "android-xr",
    available: modes.length > 0,
    modes,
    ...(reason === undefined ? {} : { reason }),
    permissions,
    details,
  };
}

const fallbackReasons = new Set([
  "not-this-platform", "runtime-missing", "feature-missing", "insecure-context", "permission-denied",
  "policy-blocked", "unknown", "mode-unsupported", "busy", "start-failed",
]);

/** null when the native start succeeded. */
export function startFallbackFromNative(result: NativeStartResult): Extract<SpatialStartResult, { kind: "fallback" }> | null {
  if (result.fallback === null || result.fallback === undefined) return null;
  const reason = fallbackReasons.has(result.fallback) ? result.fallback : "start-failed";
  return {
    kind: "fallback",
    reason: reason as Extract<SpatialStartResult, { kind: "fallback" }>["reason"],
    ...(result.message ? { message: result.message } : {}),
  };
}

/** Native lifecycle record -> contract event; null for a record this version does not know. */
export function sessionEventFromNative(event: NativeSessionEvent): SpatialSessionEvent | null {
  switch (event.type) {
    case "paused": return { type: "paused", reason: "app-background" };
    case "resumed": return { type: "resumed" };
    case "lost": return { type: "lost", reason: event.reason || "lost" };
    case "ended": return { type: "ended", reason: "user" };
    default: return null;
  }
}
