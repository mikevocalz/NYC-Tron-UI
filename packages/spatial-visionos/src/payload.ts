// What the NYCTronSpatialVisionOS module sends and receives, and the parsers
// that turn its untyped payloads into these shapes. A payload that does not
// parse is treated as "no answer", never as a supported device.

export const NATIVE_MODULE_NAME = "NYCTronSpatialVisionOS";

export type NativeSceneKind = "window" | "volume" | "immersive-full" | "immersive-mixed";
export type NativePhase = "active" | "inactive" | "background";
export type NativeAuthorization = "allowed" | "denied" | "notDetermined" | "notRequired";
export type NativeOpenOutcome =
  | "opened" | "user-cancelled" | "error" | "not-declared" | "controller-missing" | "busy" | "not-this-platform";

/** TronSpatialProbe (ios/Spatial/TronSpatialProbe.swift). */
export interface NativeProbe {
  readonly isVisionOS: boolean;
  readonly osVersion: string;
  readonly controllerAttached: boolean;
  readonly supportsMultipleScenes: boolean;
  readonly handTrackingSupported: boolean;
  readonly worldTrackingSupported: boolean;
  readonly planeDetectionSupported: boolean;
  readonly sceneReconstructionSupported: boolean;
  readonly declaredScenes: readonly NativeSceneKind[];
  readonly immersiveSpaceOpen: boolean;
  readonly foreignImmersiveSpaceOpen: boolean;
}

export interface NativePermission {
  readonly permission: string;
  readonly supported: boolean;
  readonly status: NativeAuthorization;
}

export interface NativeOpenRequest {
  readonly sessionId: string;
  readonly mode: string;
  readonly panelId: string;
  readonly panelRole: string;
  readonly panelWidth: number;
  readonly panelHeight: number;
  readonly requiredPermissions: readonly string[];
}

export interface NativeOpenResult {
  readonly outcome: NativeOpenOutcome;
  readonly message: string;
}

export type NativeEvent =
  | { readonly type: "scene-phase"; readonly sessionId: string; readonly phase: NativePhase }
  | { readonly type: "main-phase"; readonly phase: NativePhase }
  | { readonly type: "dismissed"; readonly sessionId: string; readonly bySystem: boolean }
  | { readonly type: "lost"; readonly sessionId: string; readonly reason: string };

const sceneKinds: readonly string[] = ["window", "volume", "immersive-full", "immersive-mixed"];
const phases: readonly string[] = ["active", "inactive", "background"];
const authorizations: readonly string[] = ["allowed", "denied", "notDetermined", "notRequired"];
const outcomes: readonly string[] = ["opened", "user-cancelled", "error", "not-declared", "controller-missing", "busy", "not-this-platform"];

type Fields = Record<string, unknown>;
const isObject = (value: unknown): value is Fields => typeof value === "object" && value !== null;
const bool = (value: unknown): boolean => value === true;
const text = (value: unknown): string => (typeof value === "string" ? value : "");

export function toProbe(payload: unknown): NativeProbe | null {
  if (!isObject(payload) || typeof payload.isVisionOS !== "boolean") return null;
  const declared = Array.isArray(payload.declaredScenes) ? payload.declaredScenes : [];
  return {
    isVisionOS: payload.isVisionOS,
    osVersion: text(payload.osVersion),
    controllerAttached: bool(payload.controllerAttached),
    supportsMultipleScenes: bool(payload.supportsMultipleScenes),
    handTrackingSupported: bool(payload.handTrackingSupported),
    worldTrackingSupported: bool(payload.worldTrackingSupported),
    planeDetectionSupported: bool(payload.planeDetectionSupported),
    sceneReconstructionSupported: bool(payload.sceneReconstructionSupported),
    declaredScenes: declared.filter((kind): kind is NativeSceneKind => typeof kind === "string" && sceneKinds.includes(kind)),
    immersiveSpaceOpen: bool(payload.immersiveSpaceOpen),
    foreignImmersiveSpaceOpen: bool(payload.foreignImmersiveSpaceOpen),
  };
}

export function toPermissions(payload: unknown): NativePermission[] {
  if (!Array.isArray(payload)) return [];
  return payload.flatMap(item => {
    if (!isObject(item) || typeof item.permission !== "string" || typeof item.status !== "string") return [];
    if (!authorizations.includes(item.status)) return [];
    return [{ permission: item.permission, supported: bool(item.supported), status: item.status as NativeAuthorization }];
  });
}

export function toOpenResult(payload: unknown): NativeOpenResult {
  if (!isObject(payload) || typeof payload.outcome !== "string" || !outcomes.includes(payload.outcome)) {
    return { outcome: "error", message: "The native module returned no open result" };
  }
  return { outcome: payload.outcome as NativeOpenOutcome, message: text(payload.message) };
}

export function toNativeEvent(payload: unknown): NativeEvent | null {
  if (!isObject(payload)) return null;
  const sessionId = text(payload.sessionId);
  const phase = text(payload.phase);
  switch (payload.type) {
    case "scene-phase":
      return sessionId && phases.includes(phase) ? { type: "scene-phase", sessionId, phase: phase as NativePhase } : null;
    case "main-phase":
      return phases.includes(phase) ? { type: "main-phase", phase: phase as NativePhase } : null;
    case "dismissed":
      return sessionId ? { type: "dismissed", sessionId, bySystem: bool(payload.bySystem) } : null;
    case "lost":
      return sessionId ? { type: "lost", sessionId, reason: text(payload.reason) || "lost" } : null;
    default:
      return null;
  }
}
