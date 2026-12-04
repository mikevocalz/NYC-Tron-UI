// Horizon OS facts -> SpatialCapabilities. Pure, so every branch is tested
// without a headset. Nothing is reported that the running device did not say.
import type { SpatialCapabilities, SpatialMode, SpatialUnavailableReason } from "@nyc-tron/core/spatial-provider";
import type { HorizonSignals, OpenXrProbe, PermissionFact } from "./native-contract.ts";
import { XR_EXT_HAND_TRACKING, XR_FB_PASSTHROUGH, XR_SUCCESS, xrResultName } from "./openxr.ts";
import { questPermissionStates, questPermissions } from "./permissions.ts";

/** FLAG_ACTIVITY_LAUNCH_ADJACENT needs Android 7.0 (API 24). */
const MIN_SDK_FOR_ADJACENT_PANEL = 24;

export interface QuestFacts {
  /** Null when the native module is not linked into this binary. */
  readonly signals: HorizonSignals | null;
  /** Null when the probe did not run (off Horizon OS) or threw. */
  readonly openXr: OpenXrProbe | null;
  readonly permissionFacts: readonly PermissionFact[];
  /** The app supplied an immersive host (its Viro route). */
  readonly immersiveHost: boolean;
}

export function unavailable(reason: SpatialUnavailableReason, details: SpatialCapabilities["details"] = {}): SpatialCapabilities {
  return { platform: "quest", available: false, modes: [], reason, permissions: {}, details };
}

/**
 * - window: the app's own panel plus a second panel activity, when Horizon OS
 *   reports itself and the panel activity is in the manifest.
 * - immersive-vr: the OpenXR loader reached a runtime (XR_SUCCESS) and the app
 *   supplied the immersive host that wraps Viro.
 * - immersive-ar: immersive-vr plus XR_FB_passthrough from that runtime.
 * - volume: never. Horizon OS volumetric windows (JSDK 207) are not wired here.
 */
export function questCapabilities(facts: QuestFacts): SpatialCapabilities {
  const { signals, openXr } = facts;
  if (signals === null) return unavailable("runtime-missing", { nativeModule: false });

  const details: Record<string, string | number | boolean> = {
    nativeModule: true,
    horizonOs: signals.horizonOs,
    "feature:horizonos.software.horizon_os": signals.featureHorizonOs,
    "feature:oculus.hardware.standalone_vr": signals.featureStandaloneVr,
    "feature:android.hardware.vr.headtracking": signals.featureHeadTracking,
    panelActivityDeclared: signals.panelActivityDeclared,
    androidSdkInt: signals.androidSdkInt,
    immersiveHost: facts.immersiveHost,
  };
  if (signals.metaVrSdkVersion !== null) details.metaVrSdkVersion = signals.metaVrSdkVersion;
  if (signals.horizonOsDisplayName !== null) details.horizonOsDisplayName = signals.horizonOsDisplayName;
  if (!signals.horizonOs) return unavailable("not-this-platform", details);

  const runtimeReady = openXr !== null && openXr.loaderLoaded && openXr.result === XR_SUCCESS;
  if (openXr !== null) {
    details.openXrLoaderLoaded = openXr.loaderLoaded;
    details.openXrResult = xrResultName(openXr.result);
    details.openXrExtensionCount = openXr.extensions.length;
    details[XR_FB_PASSTHROUGH] = openXr.extensions.includes(XR_FB_PASSTHROUGH);
    details[XR_EXT_HAND_TRACKING] = openXr.extensions.includes(XR_EXT_HAND_TRACKING);
  }

  const modes: SpatialMode[] = [];
  if (signals.panelActivityDeclared && signals.androidSdkInt >= MIN_SDK_FOR_ADJACENT_PANEL) modes.push("window");
  if (runtimeReady && facts.immersiveHost) {
    modes.push("immersive-vr");
    if (openXr.extensions.includes(XR_FB_PASSTHROUGH)) modes.push("immersive-ar");
  }

  const permissions = questPermissionStates(questPermissions, facts.permissionFacts, signals.featureHeadTracking);
  if (modes.length === 0) {
    const reason: SpatialUnavailableReason = runtimeReady ? "feature-missing" : "runtime-missing";
    return { platform: "quest", available: false, modes, reason, permissions, details };
  }
  return { platform: "quest", available: true, modes, permissions, details };
}
