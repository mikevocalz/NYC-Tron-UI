/**
 * WebXR Device API provider (https://www.w3.org/TR/webxr/).
 *
 * The provider asks the browser what it supports, starts an immersive session
 * from a user action and reports the session's real lifecycle: visibility
 * changes, the user leaving through the browser or headset UI, and the
 * session ending under the page. Drawing belongs to the app's renderer
 * (Viro's web renderer, three.js, raw WebGL), which receives the XRSession
 * through `host.attach` and returns its own teardown.
 *
 * The inline page stays mounted the whole time. Every refusal becomes a
 * fallback result so the caller can keep showing the 2D screen.
 */
import {
  createSpatialSession, validateSpatialStartRequest,
  type SpatialCapabilities, type SpatialMode, type SpatialPermission, type SpatialPermissionState,
  type SpatialProvider, type SpatialStartRequest, type SpatialStartResult, type SpatialUnavailableReason,
} from "@nyc-tron/core/spatial-provider";

/** The subset of the WebXR IDL this provider touches. */
export interface WebXRSessionLike {
  readonly visibilityState?: "visible" | "visible-blurred" | "hidden";
  readonly enabledFeatures?: readonly string[];
  end(): Promise<void>;
  addEventListener(type: "end" | "visibilitychange", listener: () => void): void;
  removeEventListener(type: "end" | "visibilitychange", listener: () => void): void;
}
export interface WebXRSystemLike {
  isSessionSupported(mode: "immersive-vr" | "immersive-ar" | "inline"): Promise<boolean>;
  requestSession(mode: "immersive-vr" | "immersive-ar", init?: { requiredFeatures?: string[]; optionalFeatures?: string[] }): Promise<WebXRSessionLike>;
}

/** The app's renderer. `attach` runs once per session and returns its cleanup. */
export interface WebXRHost {
  attach(session: WebXRSessionLike, mode: "immersive-vr" | "immersive-ar"): Promise<() => void> | (() => void);
}

export interface WebXRProviderOptions {
  /** Defaults to `globalThis.navigator.xr`. Pass a polyfill or emulator here. */
  readonly xr?: WebXRSystemLike | null;
  /** Defaults to `globalThis.isSecureContext`. */
  readonly isSecureContext?: boolean;
  readonly host: WebXRHost;
}

const immersiveModes = ["immersive-vr", "immersive-ar"] as const;
type ImmersiveMode = typeof immersiveModes[number];

/**
 * WebXR feature descriptors per contract permission. The browser shows its
 * own prompt for these when the session starts; there is no separate request.
 */
export const webxrFeatureFor: Readonly<Partial<Record<SpatialPermission, string>>> = Object.freeze({
  "hand-tracking": "hand-tracking",
  "spatial-anchors": "anchors",
  "scene-understanding": "plane-detection",
  "camera": "camera-access",
  "head-tracking": "local-floor",
});

function errorName(error: unknown): string {
  return typeof error === "object" && error !== null && "name" in error ? String((error as { name: unknown }).name) : "";
}

/** Maps a requestSession rejection onto the contract's fallback reasons. */
export function webxrStartFailure(error: unknown): SpatialStartResult {
  const name = errorName(error);
  const message = error instanceof Error ? error.message : String(error);
  if (name === "NotSupportedError") return { kind: "fallback", reason: "feature-missing", message };
  if (name === "SecurityError") return { kind: "fallback", reason: "policy-blocked", message };
  if (name === "NotAllowedError") return { kind: "fallback", reason: "permission-denied", message };
  if (name === "InvalidStateError") return { kind: "fallback", reason: "busy", message };
  return { kind: "fallback", reason: "start-failed", message };
}

let nextId = 0;

export function createWebXRProvider(options: WebXRProviderOptions): SpatialProvider {
  const resolveXR = (): WebXRSystemLike | null =>
    options.xr !== undefined ? options.xr : ((globalThis as { navigator?: { xr?: WebXRSystemLike } }).navigator?.xr ?? null);
  const secure = () => options.isSecureContext ?? (globalThis as { isSecureContext?: boolean }).isSecureContext === true;
  let starting = false;
  let active: ReturnType<typeof createSpatialSession> | null = null;

  async function detect(): Promise<SpatialCapabilities> {
    const xr = resolveXR();
    const base = { platform: "webxr" as const, permissions: {}, details: { secureContext: secure() } };
    if (!xr) return { ...base, available: false, modes: [], reason: "not-this-platform", details: { ...base.details, navigatorXR: false } };
    if (!secure()) return { ...base, available: false, modes: [], reason: "insecure-context", details: { ...base.details, navigatorXR: true } };
    const modes: SpatialMode[] = [];
    const details: Record<string, string | number | boolean> = { ...base.details, navigatorXR: true };
    let reason: SpatialUnavailableReason | undefined;
    for (const mode of immersiveModes) {
      try {
        const supported = await xr.isSessionSupported(mode);
        details[mode] = supported === true;
        if (supported === true) modes.push(mode);
      } catch (error) {
        details[mode] = false;
        details[mode + "Error"] = errorName(error) || "Error";
        if (errorName(error) === "SecurityError") reason = "policy-blocked";
      }
    }
    // Features are granted per session; until then the browser can only prompt.
    const permissions: Partial<Record<SpatialPermission, SpatialPermissionState>> = {};
    for (const permission of Object.keys(webxrFeatureFor) as SpatialPermission[]) if (modes.length) permissions[permission] = "prompt";
    return modes.length
      ? { platform: "webxr", available: true, modes, permissions, details }
      : { platform: "webxr", available: false, modes, permissions, details, reason: reason ?? "feature-missing" };
  }

  async function start(request: SpatialStartRequest): Promise<SpatialStartResult> {
    validateSpatialStartRequest(request);
    if (!(immersiveModes as readonly string[]).includes(request.mode)) return { kind: "fallback", reason: "mode-unsupported" };
    const xr = resolveXR();
    if (!xr) return { kind: "fallback", reason: "not-this-platform" };
    if (!secure()) return { kind: "fallback", reason: "insecure-context" };
    if (active && active.snapshot().state !== "ended" && active.snapshot().state !== "lost") return { kind: "fallback", reason: "busy" };
    const mode = request.mode as ImmersiveMode;
    const features = (list: readonly SpatialPermission[] | undefined) =>
      [...new Set((list ?? []).map(p => webxrFeatureFor[p]).filter((f): f is string => f !== undefined))];
    const requiredFeatures = features(request.requiredPermissions);
    const unmapped = (request.requiredPermissions ?? []).filter(p => webxrFeatureFor[p] === undefined);
    if (unmapped.length) return { kind: "fallback", reason: "feature-missing", message: "WebXR has no feature for " + unmapped.join(", ") };
    const optionalFeatures = features(request.optionalPermissions).filter(f => !requiredFeatures.includes(f));

    let xrSession: WebXRSessionLike;
    try {
      xrSession = await xr.requestSession(mode, { requiredFeatures, optionalFeatures });
    } catch (error) {
      return webxrStartFailure(error);
    }

    let endingByApp = false;
    let detach: (() => void) | null = null;
    const session = createSpatialSession({
      id: "webxr-" + ++nextId, platform: "webxr", mode,
      endNative: async () => {
        endingByApp = true;
        try {
          await xrSession.end();
        } catch (error) {
          endingByApp = false;
          throw error;
        }
        cleanup();
      },
    });
    const onVisibility = () => {
      if (xrSession.visibilityState === "hidden") session.emit({ type: "paused", reason: "hidden" });
      else session.emit({ type: "resumed" });
    };
    const onEnd = () => {
      cleanup();
      // The page did not ask for this: the user left through system UI, or the
      // device went away. Either way the inline page takes over again.
      if (!endingByApp) session.emit({ type: "ended", reason: "user" });
    };
    function cleanup() {
      xrSession.removeEventListener("visibilitychange", onVisibility);
      xrSession.removeEventListener("end", onEnd);
      const d = detach; detach = null; d?.();
    }
    xrSession.addEventListener("visibilitychange", onVisibility);
    xrSession.addEventListener("end", onEnd);
    try {
      detach = await options.host.attach(xrSession, mode);
    } catch (error) {
      cleanup();
      await xrSession.end().catch(() => undefined);
      return { kind: "fallback", reason: "start-failed", message: error instanceof Error ? error.message : String(error) };
    }
    if (session.snapshot().state === "ended") {
      // The user may leave while the renderer is attaching asynchronously.
      cleanup();
      return { kind: "fallback", reason: "start-failed" };
    }
    active = session;
    session.emit({ type: "started" });
    if (xrSession.visibilityState === "hidden") session.emit({ type: "paused", reason: "hidden" });
    return { kind: "started", session };
  }

  return {
    platform: "webxr",
    detect,
    // WebXR has no standalone permission request: features are prompted when
    // the session starts. Report what the browser would do, not a grant.
    async requestPermissions(permissions) {
      const caps = await detect();
      const result: Partial<Record<SpatialPermission, SpatialPermissionState>> = {};
      for (const p of permissions) result[p] = caps.available && webxrFeatureFor[p] !== undefined ? "prompt" : "unsupported";
      return result;
    },
    async start(request) {
      if (starting) return { kind: "fallback", reason: "busy" };
      starting = true;
      try {
        return await start(request);
      } finally {
        starting = false;
      }
    },
  };
}
