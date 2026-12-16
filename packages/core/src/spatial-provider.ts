/**
 * Engine-neutral contract shared by every spatial provider (Android XR,
 * visionOS, Meta Quest, PICO OS 6, PICO OS 5 / OpenXR, Viro and WebXR).
 *
 * A provider reports what the running device can do, asks for the
 * permissions a session needs, and starts or ends one session at a time. It
 * never owns navigation or product state: the app keeps both above the
 * provider, and the inline (2D) presentation stays mounted while a session
 * runs so a lost or refused session returns the user to the same screen.
 *
 * This module is pure TypeScript with no React, React Native or native
 * imports, so web, native and test hosts can all load it.
 */
import { validateSpatialPanel, type SpatialPanelSpec } from "./spatial.ts";

export type SpatialPlatform =
  | "android-xr" | "visionos" | "quest" | "pico-os6" | "pico-openxr" | "viro" | "webxr";

/**
 * `window`: a 2D panel the system places in the shared space (Home Space,
 * Shared Space, Horizon OS panel, PICO WindowContainer).
 * `volume`: bounded 3D content beside other apps.
 * `immersive-vr` / `immersive-ar`: the app owns the whole space, without or
 * with passthrough.
 */
export type SpatialMode = "window" | "volume" | "immersive-vr" | "immersive-ar";
export const spatialModes: readonly SpatialMode[] = Object.freeze(["window", "volume", "immersive-vr", "immersive-ar"]);

export type SpatialPermission = "hand-tracking" | "scene-understanding" | "eye-tracking" | "head-tracking" | "spatial-anchors" | "camera";
export type SpatialPermissionState = "granted" | "denied" | "prompt" | "unsupported";

/** Why spatial presentation is unavailable. `unknown` never means supported. */
export type SpatialUnavailableReason =
  | "not-this-platform"   // e.g. an Android phone asked for Android XR
  | "runtime-missing"     // the SDK or OpenXR runtime is not installed
  | "feature-missing"     // the runtime lacks a required extension/feature
  | "insecure-context"    // WebXR outside https/localhost
  | "permission-denied"
  | "policy-blocked"      // Permissions-Policy, enterprise policy
  | "unknown";

export interface SpatialCapabilities {
  readonly platform: SpatialPlatform;
  /** True only when at least one mode is supported right now. */
  readonly available: boolean;
  readonly modes: readonly SpatialMode[];
  readonly reason?: SpatialUnavailableReason;
  readonly permissions: Readonly<Partial<Record<SpatialPermission, SpatialPermissionState>>>;
  /**
   * Provider facts that explain the result: SDK/runtime versions, OpenXR
   * extension names, system feature flags. Diagnostic only.
   */
  readonly details: Readonly<Record<string, string | number | boolean>>;
}

export type SpatialSessionState = "starting" | "active" | "paused" | "ended" | "lost";

export type SpatialSessionEvent =
  | { readonly type: "started" }
  | { readonly type: "paused"; readonly reason: "hidden" | "app-background" | "system" }
  | { readonly type: "resumed" }
  | { readonly type: "ended"; readonly reason: "user" | "app" }
  | { readonly type: "lost"; readonly reason: string };

export interface SpatialSessionSnapshot {
  readonly id: string;
  readonly platform: SpatialPlatform;
  readonly mode: SpatialMode;
  readonly state: SpatialSessionState;
  readonly reason?: string;
}

export interface SpatialSession {
  readonly id: string;
  readonly platform: SpatialPlatform;
  readonly mode: SpatialMode;
  snapshot(): SpatialSessionSnapshot;
  /** Listener receives every state change; returns an unsubscribe function. */
  subscribe(listener: (snapshot: SpatialSessionSnapshot) => void): () => void;
  /** Idempotent. Resolves after the native or browser session has ended. */
  end(): Promise<void>;
}

export interface SpatialStartRequest {
  readonly mode: SpatialMode;
  /** Panel geometry in meters for window/volume modes. */
  readonly panel?: SpatialPanelSpec;
  /** Permissions the session cannot run without. */
  readonly requiredPermissions?: readonly SpatialPermission[];
  /** Permissions the session uses when granted. */
  readonly optionalPermissions?: readonly SpatialPermission[];
}

export type SpatialStartResult =
  | { readonly kind: "started"; readonly session: SpatialSession }
  | { readonly kind: "fallback"; readonly reason: SpatialUnavailableReason | "mode-unsupported" | "busy" | "start-failed"; readonly message?: string };

export interface SpatialProvider {
  readonly platform: SpatialPlatform;
  /** Re-run whenever the app returns to the foreground; capabilities change. */
  detect(): Promise<SpatialCapabilities>;
  /** Must be called from a user action on platforms that show a prompt. */
  requestPermissions(permissions: readonly SpatialPermission[]): Promise<Readonly<Partial<Record<SpatialPermission, SpatialPermissionState>>>>;
  /** Must be called from a user action. Never throws for an unsupported device: returns a fallback. */
  start(request: SpatialStartRequest): Promise<SpatialStartResult>;
}

/** Throws on a malformed request so a caller bug is not reported as a device limit. */
export function validateSpatialStartRequest(request: SpatialStartRequest): SpatialStartRequest {
  if (!spatialModes.includes(request.mode)) throw new RangeError("Unknown spatial mode");
  if (request.panel !== undefined) validateSpatialPanel(request.panel);
  if ((request.mode === "window" || request.mode === "volume") && request.panel === undefined) {
    throw new TypeError("Window and volume sessions need panel geometry in meters");
  }
  return request;
}

/** Legal lifecycle transitions. `ended` and `lost` are terminal. */
export function nextSpatialSessionState(state: SpatialSessionState, event: SpatialSessionEvent): SpatialSessionState {
  if (state === "ended" || state === "lost") return state;
  switch (event.type) {
    case "started": return state === "starting" ? "active" : state;
    case "paused": return state === "active" ? "paused" : state;
    case "resumed": return state === "paused" ? "active" : state;
    case "ended": return "ended";
    case "lost": return "lost";
  }
}

/**
 * Small session object providers can reuse. The provider calls `emit` from
 * its native/browser callbacks and passes the real teardown as `endNative`.
 */
export function createSpatialSession(options: {
  readonly id: string;
  readonly platform: SpatialPlatform;
  readonly mode: SpatialMode;
  readonly endNative: () => Promise<void> | void;
}): SpatialSession & { emit(event: SpatialSessionEvent): void } {
  let snapshot: SpatialSessionSnapshot = { id: options.id, platform: options.platform, mode: options.mode, state: "starting" };
  const listeners = new Set<(s: SpatialSessionSnapshot) => void>();
  let ending: Promise<void> | null = null;
  const emit = (event: SpatialSessionEvent) => {
    if (snapshot.state === "ended" || snapshot.state === "lost") return;
    const state = nextSpatialSessionState(snapshot.state, event);
    const reason = "reason" in event ? event.reason : undefined;
    if (state === snapshot.state && reason === snapshot.reason) return;
    snapshot = { id: options.id, platform: options.platform, mode: options.mode, state, ...(reason === undefined ? {} : { reason }) };
    for (const listener of [...listeners]) listener(snapshot);
  };
  return {
    id: options.id,
    platform: options.platform,
    mode: options.mode,
    snapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    emit,
    end() {
      if (snapshot.state === "ended" || snapshot.state === "lost") return Promise.resolve();
      ending ??= Promise.resolve().then(() => options.endNative()).then(
        () => emit({ type: "ended", reason: "app" }),
        error => {
          // Concurrent callers share one attempt. A failed exit can be retried.
          ending = null;
          throw error;
        },
      );
      return ending;
    },
  };
}

export interface SpatialProviderChoice {
  readonly provider: SpatialProvider | null;
  readonly capabilities: readonly SpatialCapabilities[];
  /** Set when no provider supports the mode; the app stays inline. */
  readonly fallbackReason?: SpatialUnavailableReason | "mode-unsupported";
}

/**
 * Picks the first provider, in the app's order, whose detected capabilities
 * include the mode. A provider that throws while detecting is skipped and
 * reported as `unknown`, never as supported.
 */
export async function chooseSpatialProvider(providers: readonly SpatialProvider[], mode: SpatialMode): Promise<SpatialProviderChoice> {
  if (!spatialModes.includes(mode)) throw new RangeError("Unknown spatial mode");
  const capabilities: SpatialCapabilities[] = [];
  for (const provider of providers) {
    let caps: SpatialCapabilities;
    try {
      caps = await provider.detect();
    } catch (error) {
      caps = { platform: provider.platform, available: false, modes: [], reason: "unknown", permissions: {},
        details: { error: error instanceof Error ? error.message : String(error) } };
    }
    capabilities.push(caps);
    if (caps.available && caps.modes.includes(mode)) return { provider, capabilities };
  }
  const anyAvailable = capabilities.some(c => c.available);
  return { provider: null, capabilities, fallbackReason: anyAvailable ? "mode-unsupported" : capabilities.find(c => c.reason)?.reason ?? "not-this-platform" };
}

/** Which of the requested permissions block a start. */
export function missingSpatialPermissions(
  required: readonly SpatialPermission[],
  states: Readonly<Partial<Record<SpatialPermission, SpatialPermissionState>>>,
): SpatialPermission[] {
  return required.filter(p => states[p] !== "granted");
}
