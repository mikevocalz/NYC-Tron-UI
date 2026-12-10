// Contract permissions -> Horizon OS / Android permission names, and the
// state each one is in. Pure; the native side only reports raw facts.
import type { SpatialPermission, SpatialPermissionState } from "@nyc-tron/core/spatial-provider";
import type { PermissionFact } from "./native-contract.ts";

/**
 * Android permissions behind each contract permission, in preference order.
 * The first one the app declares is the one requested. Sources (Meta docs):
 * - hand-tracking: com.oculus.permission.HAND_TRACKING (native "Enable Hand Tracking").
 * - scene-understanding: com.oculus.permission.USE_SCENE ("Spatial Data Permission").
 * - eye-tracking: com.oculus.permission.EYE_TRACKING (Movement OpenXR API reference);
 *   horizonos.permission.EYE_TRACKING is its Horizon OS name (port-an-existing-app).
 * - spatial-anchors: com.oculus.permission.USE_ANCHOR_API (Spatial Anchors setup).
 * - camera: horizonos.permission.HEADSET_CAMERA or android.permission.CAMERA
 *   (passthrough camera, "AOSP features on Horizon OS").
 * - head-tracking: no permission; reported from the headtracking system feature.
 */
export const questPermissionNames: Readonly<Record<SpatialPermission, readonly string[]>> = Object.freeze({
  "hand-tracking": Object.freeze(["com.oculus.permission.HAND_TRACKING"]),
  "scene-understanding": Object.freeze(["com.oculus.permission.USE_SCENE"]),
  "eye-tracking": Object.freeze(["com.oculus.permission.EYE_TRACKING", "horizonos.permission.EYE_TRACKING"]),
  "spatial-anchors": Object.freeze(["com.oculus.permission.USE_ANCHOR_API"]),
  "camera": Object.freeze(["horizonos.permission.HEADSET_CAMERA", "android.permission.CAMERA"]),
  "head-tracking": Object.freeze([]),
});

export const questPermissions: readonly SpatialPermission[] =
  Object.freeze(Object.keys(questPermissionNames) as SpatialPermission[]);

/** Every Android name the provider may ask the native side about. */
export function androidPermissionNames(permissions: readonly SpatialPermission[]): string[] {
  return [...new Set(permissions.flatMap(p => questPermissionNames[p] ?? []))];
}

/** The fact for the name the app declares, or the first name's fact. */
export function factFor(permission: SpatialPermission, facts: readonly PermissionFact[]): PermissionFact | undefined {
  const names = questPermissionNames[permission] ?? [];
  const byName = new Map(facts.map(f => [f.name, f]));
  return names.map(n => byName.get(n)).find(f => f?.declared) ?? byName.get(names[0] ?? "");
}

/**
 * State before asking. Android reports "not granted, no rationale" both for a
 * permission never asked and for one denied for good (or revoked in
 * Settings); the request history separates them.
 * `afterRequest`: the user just answered, so anything not granted is denied.
 */
export function permissionState(fact: PermissionFact | undefined, afterRequest = false): SpatialPermissionState {
  if (!fact || !fact.declared) return "unsupported";
  if (fact.granted) return "granted";
  if (afterRequest) return "denied";
  if (fact.requestedBefore && !fact.showRationale) return "denied";
  return "prompt";
}

/** States for `permissions` on a device whose Horizon OS signals are known. */
export function questPermissionStates(
  permissions: readonly SpatialPermission[],
  facts: readonly PermissionFact[],
  headTrackingFeature: boolean,
  afterRequest = false,
): Partial<Record<SpatialPermission, SpatialPermissionState>> {
  const states: Partial<Record<SpatialPermission, SpatialPermissionState>> = {};
  for (const permission of permissions) {
    states[permission] = permission === "head-tracking"
      ? (headTrackingFeature ? "granted" : "unsupported")
      : permissionState(factFor(permission, facts), afterRequest);
  }
  return states;
}
