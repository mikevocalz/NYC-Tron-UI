// PICO spatial providers over an injected native module. The native entry
// passes the NYCTronSpatialPico Expo module; the web entry passes null; tests
// pass a fake. Nothing here imports React Native.
import {
  createSpatialSession,
  missingSpatialPermissions,
  validateSpatialStartRequest,
  type SpatialCapabilities,
  type SpatialMode,
  type SpatialPermission,
  type SpatialPermissionState,
  type SpatialProvider,
  type SpatialSession,
  type SpatialSessionEvent,
  type SpatialStartRequest,
  type SpatialStartResult,
} from "@nyc-tron/core/spatial-provider";
import {
  androidPermissionsFor,
  mapPicoOpenXrCapabilities,
  mapPicoOs6Capabilities,
  permissionStatesFor,
  reportedPermissions,
  unlinkedCapabilities,
} from "./mapping.ts";
import type {
  PicoNativeDetection,
  PicoNativeModule,
  PicoNativeSessionEvent,
  PicoNativeWindowResult,
} from "./native.ts";

type PermissionStates = Readonly<Partial<Record<SpatialPermission, SpatialPermissionState>>>;

/** The size the root view measured after a resize request. */
export interface PicoObservedWindowSize {
  readonly widthPx: number;
  readonly heightPx: number;
  readonly widthMeters: number;
  readonly heightMeters: number;
}

/** Outcome of a resize request. `accepted` is the SDK's answer, not an observed size. */
export type PicoResizeResult =
  | { readonly kind: "requested"; readonly widthPx: number; readonly heightPx: number }
  | { readonly kind: "rejected"; readonly reason: string };

export interface PicoOs6Provider extends SpatialProvider {
  readonly platform: "pico-os6";
  /** Resizes the open window session's container to meters. */
  resizeWindow(size: { readonly width: number; readonly height: number }): Promise<PicoResizeResult>;
  /** Called with every size the window's root view measures while a session is open. */
  onWindowResized(listener: (size: PicoObservedWindowSize) => void): () => void;
}

/**
 * The app's immersive route (Viro on PICO OS 5). The provider never renders:
 * `enter` shows the app's scene for the mode and resolves once it runs;
 * `exit` tears it down. `onLost`, when given, reports a session the runtime
 * ended (tracking loss, headset removed, runtime stop).
 */
export interface PicoImmersiveHost {
  enter(mode: "immersive-vr" | "immersive-ar"): Promise<void>;
  exit(): Promise<void>;
  onLost?(listener: (reason: string) => void): () => void;
}

export interface PicoProviderOptions {
  /** The NYCTronSpatialPico module, or null when it is not linked. */
  readonly native: PicoNativeModule | null;
  /** "web" for the browser entry: no native module is expected there. */
  readonly entry: "web" | "native";
}

export interface PicoOpenXrProviderOptions extends PicoProviderOptions {
  readonly immersiveHost?: PicoImmersiveHost;
}

const nativeErrorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

async function permissionStates(native: PicoNativeModule | null, permissions: readonly SpatialPermission[]): Promise<PermissionStates> {
  if (native === null) return Object.fromEntries(permissions.map(p => [p, "unsupported"]));
  const records = await native.permissionStates(androidPermissionsFor(permissions));
  return permissionStatesFor(permissions, records);
}

async function requestPermissions(native: PicoNativeModule | null, permissions: readonly SpatialPermission[]): Promise<PermissionStates> {
  if (native === null) return Object.fromEntries(permissions.map(p => [p, "unsupported"]));
  const records = await native.requestPermissions(androidPermissionsFor(permissions));
  return permissionStatesFor(permissions, records);
}

function fallbackFor(caps: SpatialCapabilities, mode: SpatialMode): SpatialStartResult {
  if (!caps.available) return { kind: "fallback", reason: caps.reason ?? "unknown" };
  if (!caps.modes.includes(mode)) return { kind: "fallback", reason: "mode-unsupported" };
  return { kind: "fallback", reason: "unknown" };
}

async function permissionGate(
  provider: SpatialProvider,
  caps: SpatialCapabilities,
  request: SpatialStartRequest,
): Promise<SpatialStartResult | null> {
  const required = request.requiredPermissions ?? [];
  if (required.length === 0) return null;
  // Start is a user action, so the prompt may open here.
  const states = { ...caps.permissions, ...(await provider.requestPermissions(required)) };
  const missing = missingSpatialPermissions(required, states);
  return missing.length === 0 ? null : { kind: "fallback", reason: "permission-denied", message: missing.join(", ") };
}

function windowResultMessage(result: PicoNativeWindowResult): string {
  return result.error || "The PICO SDK did not accept the window request";
}

let sessionCounter = 0;

/** PICO OS 6 window provider (PICO Spatial SDK 6.2.8). */
export function createPicoOs6Provider(options: PicoProviderOptions): PicoOs6Provider {
  const { native, entry } = options;
  let active: (SpatialSession & { emit(event: SpatialSessionEvent): void }) | null = null;
  let stopEvents: (() => void) | null = null;
  const resizeListeners = new Set<(size: PicoObservedWindowSize) => void>();

  const release = () => {
    stopEvents?.();
    stopEvents = null;
    active = null;
  };

  const onNativeEvent = (event: PicoNativeSessionEvent) => {
    const session = active;
    if (session === null) return;
    switch (event.type) {
      case "paused":
        session.emit({ type: "paused", reason: event.reason === "hidden" ? "hidden" : "app-background" });
        return;
      case "resumed":
        session.emit({ type: "resumed" });
        return;
      case "lost":
        session.emit({ type: "lost", reason: event.reason || "lost" });
        release();
        return;
      case "resized": {
        const size: PicoObservedWindowSize = {
          widthPx: event.widthPx, heightPx: event.heightPx, widthMeters: event.widthMeters, heightMeters: event.heightMeters,
        };
        for (const listener of [...resizeListeners]) listener(size);
        return;
      }
    }
  };

  const provider: PicoOs6Provider = {
    platform: "pico-os6",

    async detect() {
      if (native === null) return unlinkedCapabilities("pico-os6", entry);
      let detection: PicoNativeDetection;
      try {
        detection = await native.detect();
      } catch (error) {
        return { ...unlinkedCapabilities("pico-os6", "native"), reason: "unknown", details: { error: nativeErrorMessage(error) } };
      }
      const permissions = detection.sdkStatus === "spatial-platform" ? await permissionStates(native, reportedPermissions) : {};
      return mapPicoOs6Capabilities(detection, permissions);
    },

    requestPermissions: permissions => requestPermissions(native, permissions),

    async start(request) {
      validateSpatialStartRequest(request);
      const caps = await provider.detect();
      if (!caps.available || request.mode !== "window") return fallbackFor(caps, request.mode);
      if (active !== null) return { kind: "fallback", reason: "busy" };
      const blocked = await permissionGate(provider, caps, request);
      if (blocked !== null) return blocked;
      if (native === null) return { kind: "fallback", reason: "runtime-missing" };

      // validateSpatialStartRequest guarantees a panel for window mode.
      const panel = request.panel!;
      const session = createSpatialSession({
        id: `pico-os6-window-${++sessionCounter}`,
        platform: "pico-os6",
        mode: "window",
        endNative: async () => {
          try {
            await native.closeWindow();
          } finally {
            release();
          }
        },
      });
      active = session;
      const subscription = native.addListener("session", onNativeEvent);
      stopEvents = () => subscription.remove();

      let result: PicoNativeWindowResult;
      try {
        result = await native.openWindow(panel.width, panel.height);
      } catch (error) {
        release();
        return { kind: "fallback", reason: "start-failed", message: nativeErrorMessage(error) };
      }
      if (!result.accepted) {
        release();
        return { kind: "fallback", reason: result.error === "BUSY" ? "busy" : "start-failed", message: windowResultMessage(result) };
      }
      session.emit({ type: "started" });
      return { kind: "started", session };
    },

    async resizeWindow(size) {
      if (active === null || native === null) return { kind: "rejected", reason: "NO_WINDOW_SESSION" };
      if (![size.width, size.height].every(n => Number.isFinite(n) && n > 0)) {
        throw new RangeError("Window size needs positive meters");
      }
      const result = await native.resizeWindow(size.width, size.height);
      return result.accepted
        ? { kind: "requested", widthPx: result.requestedWidthPx, heightPx: result.requestedHeightPx }
        : { kind: "rejected", reason: windowResultMessage(result) };
    },

    onWindowResized(listener) {
      resizeListeners.add(listener);
      return () => { resizeListeners.delete(listener); };
    },
  };
  return provider;
}

/**
 * PICO OS 5 / OpenXR provider. Detection reads the OpenXR runtime; a session
 * hands rendering to the app's immersive host (its Viro route). Without a
 * host, start() returns a fallback and the app stays inline.
 */
export function createPicoOpenXrProvider(options: PicoOpenXrProviderOptions): SpatialProvider {
  const { native, entry, immersiveHost } = options;
  let active: (SpatialSession & { emit(event: SpatialSessionEvent): void }) | null = null;

  const provider: SpatialProvider = {
    platform: "pico-openxr",

    async detect() {
      if (native === null) return unlinkedCapabilities("pico-openxr", entry);
      let detection: PicoNativeDetection;
      try {
        detection = await native.detect();
      } catch (error) {
        return { ...unlinkedCapabilities("pico-openxr", "native"), reason: "unknown", details: { error: nativeErrorMessage(error) } };
      }
      const caps = mapPicoOpenXrCapabilities(detection.openXr, {});
      if (!caps.available) return caps;
      const permissions = await permissionStates(native, reportedPermissions);
      return { ...caps, permissions, details: { ...caps.details, immersiveHost: immersiveHost !== undefined } };
    },

    requestPermissions: permissions => requestPermissions(native, permissions),

    async start(request) {
      validateSpatialStartRequest(request);
      const caps = await provider.detect();
      const mode = request.mode;
      if (!caps.available || !caps.modes.includes(mode) || (mode !== "immersive-vr" && mode !== "immersive-ar")) {
        return fallbackFor(caps, mode);
      }
      if (active !== null) return { kind: "fallback", reason: "busy" };
      if (immersiveHost === undefined) {
        return { kind: "fallback", reason: "start-failed", message: "No immersive host: pass the app's Viro route as immersiveHost" };
      }
      const blocked = await permissionGate(provider, caps, request);
      if (blocked !== null) return blocked;

      let stopLost: (() => void) | undefined;
      const session = createSpatialSession({
        id: `pico-openxr-${++sessionCounter}`,
        platform: "pico-openxr",
        mode,
        endNative: async () => {
          stopLost?.();
          active = null;
          await immersiveHost.exit();
        },
      });
      try {
        await immersiveHost.enter(mode);
      } catch (error) {
        return { kind: "fallback", reason: "start-failed", message: nativeErrorMessage(error) };
      }
      active = session;
      stopLost = immersiveHost.onLost?.(reason => {
        stopLost?.();
        active = null;
        session.emit({ type: "lost", reason });
      });
      session.emit({ type: "started" });
      return { kind: "started", session };
    },
  };
  return provider;
}

export interface PicoSpatialProviders {
  readonly os6: PicoOs6Provider;
  readonly openXr: SpatialProvider;
  /** Pass to chooseSpatialProvider: OS 6 first, then OpenXR. */
  readonly ordered: readonly SpatialProvider[];
}

export function createPicoProviders(options: PicoOpenXrProviderOptions): PicoSpatialProviders {
  const os6 = createPicoOs6Provider(options);
  const openXr = createPicoOpenXrProvider(options);
  return { os6, openXr, ordered: [os6, openXr] };
}
