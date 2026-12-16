// Pure mapping from the visionOS module's facts to the shared contract in
// @nyc-tron/core/spatial-provider. No React, React Native or Expo imports,
// so node tests run it directly.
import type {
  SpatialCapabilities,
  SpatialMode,
  SpatialPermission,
  SpatialPermissionState,
  SpatialSessionEvent,
  SpatialStartRequest,
  SpatialStartResult,
} from "@nyc-tron/core/spatial-provider";
import type {
  NativeEvent,
  NativeOpenRequest,
  NativeOpenResult,
  NativePermission,
  NativePhase,
  NativeProbe,
  NativeSceneKind,
} from "./payload.ts";

export const allSpatialPermissions: readonly SpatialPermission[] = Object.freeze([
  "hand-tracking", "scene-understanding", "eye-tracking", "head-tracking", "spatial-anchors", "camera",
]);

/** Which declared scene serves each mode. */
export const sceneForMode: Readonly<Record<SpatialMode, NativeSceneKind>> = Object.freeze({
  window: "window",
  volume: "volume",
  "immersive-vr": "immersive-full",
  "immersive-ar": "immersive-mixed",
});

/**
 * Permissions backed by ARKit data providers. visionOS runs ARKit only while
 * an immersive space is open, so a window or volume session cannot require
 * them.
 */
export const arkitPermissions: readonly SpatialPermission[] = Object.freeze([
  "hand-tracking", "scene-understanding", "head-tracking", "spatial-anchors", "camera",
]);

/**
 * ARKit authorization -> contract state. A provider that reports
 * `isSupported == false` is `unsupported` whatever its authorization says;
 * a provider that needs no authorization type is `granted` when supported.
 */
export function toPermissionState(report: NativePermission): SpatialPermissionState {
  if (!report.supported) return "unsupported";
  switch (report.status) {
    case "allowed":
    case "notRequired": return "granted";
    case "denied": return "denied";
    case "notDetermined": return "prompt";
  }
}

export function toPermissionStates(
  reports: readonly NativePermission[],
): Partial<Record<SpatialPermission, SpatialPermissionState>> {
  const states: Partial<Record<SpatialPermission, SpatialPermissionState>> = {};
  for (const report of reports) {
    if ((allSpatialPermissions as readonly string[]).includes(report.permission)) {
      states[report.permission as SpatialPermission] = toPermissionState(report);
    }
  }
  return states;
}

/**
 * Modes the host can open right now: the scene is declared in its App body,
 * `.tronSpatialController()` is attached, and windows and volumes also need
 * UIApplicationSupportsMultipleScenes.
 */
export function availableModes(probe: NativeProbe): SpatialMode[] {
  if (!probe.isVisionOS || !probe.controllerAttached) return [];
  const declared = new Set(probe.declaredScenes);
  return (Object.keys(sceneForMode) as SpatialMode[]).filter(mode => {
    if (!declared.has(sceneForMode[mode])) return false;
    return mode.startsWith("immersive-") || probe.supportsMultipleScenes;
  });
}

export function toCapabilities(
  probe: NativeProbe | null,
  permissions: readonly NativePermission[],
  extraDetails: Readonly<Record<string, string | number | boolean>> = {},
): SpatialCapabilities {
  if (probe === null || !probe.isVisionOS) {
    return {
      platform: "visionos",
      available: false,
      modes: [],
      reason: "not-this-platform",
      permissions: {},
      details: { nativeModule: probe !== null, ...extraDetails },
    };
  }
  const modes = availableModes(probe);
  return {
    platform: "visionos",
    available: modes.length > 0,
    modes,
    ...(modes.length === 0 ? { reason: "feature-missing" as const } : {}),
    permissions: toPermissionStates(permissions),
    details: {
      nativeModule: true,
      osVersion: probe.osVersion,
      controllerAttached: probe.controllerAttached,
      supportsMultipleScenes: probe.supportsMultipleScenes,
      declaredScenes: probe.declaredScenes.join(","),
      handTrackingSupported: probe.handTrackingSupported,
      worldTrackingSupported: probe.worldTrackingSupported,
      planeDetectionSupported: probe.planeDetectionSupported,
      sceneReconstructionSupported: probe.sceneReconstructionSupported,
      immersiveSpaceOpen: probe.immersiveSpaceOpen,
      foreignImmersiveSpaceOpen: probe.foreignImmersiveSpaceOpen,
      ...extraDetails,
    },
  };
}

type Fallback = Extract<SpatialStartResult, { kind: "fallback" }>;

/**
 * `OpenImmersiveSpaceAction.Result` (and the coordinator's own refusals) ->
 * the contract. `null` means the scene opened and the session started.
 */
export function toStartFallback(result: NativeOpenResult): Fallback | null {
  const withMessage = (reason: Fallback["reason"], message: string): Fallback =>
    message ? { kind: "fallback", reason, message } : { kind: "fallback", reason };
  switch (result.outcome) {
    case "opened": return null;
    case "user-cancelled": return withMessage("start-failed", result.message || "The system or the user cancelled opening the space");
    case "error": return withMessage("start-failed", result.message);
    case "not-declared": return withMessage("mode-unsupported", result.message || "The app does not declare a scene for this mode");
    case "controller-missing": return withMessage("feature-missing", result.message || "No view carries .tronSpatialController()");
    case "busy": return withMessage("busy", result.message || "Another immersive space is open");
    case "not-this-platform": return withMessage("not-this-platform", result.message);
  }
}

/**
 * A scene's phase -> pause or resume. The session's own scene decides; the
 * main window only explains why: when both are in the background the whole
 * app is, otherwise the session's scene alone was hidden. A full immersive
 * space hides the main window while the session stays active, so the main
 * window going to the background never pauses a session by itself.
 */
export function phaseEvent(session: NativePhase, main: NativePhase): SpatialSessionEvent {
  switch (session) {
    case "active": return { type: "resumed" };
    case "inactive": return { type: "paused", reason: "system" };
    case "background": return { type: "paused", reason: main === "background" ? "app-background" : "hidden" };
  }
}

export interface SessionPhases {
  readonly session: NativePhase;
  readonly main: NativePhase;
}

export interface NativeEventOutcome {
  readonly phases: SessionPhases;
  readonly event?: SpatialSessionEvent;
  /** The scene may still be on screen; dismiss it. */
  readonly closeScene?: boolean;
}

/** One native event, as seen by the session `sessionId`. */
export function reduceNativeEvent(sessionId: string, phases: SessionPhases, event: NativeEvent): NativeEventOutcome {
  switch (event.type) {
    case "main-phase": {
      const next = { ...phases, main: event.phase };
      return { phases: next, event: phaseEvent(next.session, next.main) };
    }
    case "scene-phase": {
      if (event.sessionId !== sessionId) return { phases };
      const next = { ...phases, session: event.phase };
      return { phases: next, event: phaseEvent(next.session, next.main) };
    }
    case "dismissed":
      if (event.sessionId !== sessionId || !event.bySystem) return { phases };
      return { phases, event: { type: "ended", reason: "user" } };
    case "lost":
      if (event.sessionId !== sessionId) return { phases };
      return { phases, event: { type: "lost", reason: event.reason }, closeScene: true };
  }
}

/** Required permissions a window or volume session cannot have on visionOS. */
export function arkitPermissionsOutsideImmersion(request: SpatialStartRequest): SpatialPermission[] {
  if (request.mode === "immersive-vr" || request.mode === "immersive-ar") return [];
  return (request.requiredPermissions ?? []).filter(p => arkitPermissions.includes(p));
}

export function toOpenRequest(sessionId: string, request: SpatialStartRequest): NativeOpenRequest {
  return {
    sessionId,
    mode: request.mode,
    panelId: request.panel?.id ?? "",
    panelRole: request.panel?.role ?? "",
    panelWidth: request.panel?.width ?? 0,
    panelHeight: request.panel?.height ?? 0,
    requiredPermissions: [...(request.requiredPermissions ?? [])],
  };
}
