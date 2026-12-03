// The Android XR SpatialProvider over an injected native module. index.native
// passes the linked Expo module; tests pass a fake. A null module is the
// web/phone answer: not-this-platform, no prompts, inline fallback.
import {
  createSpatialSession, missingSpatialPermissions, validateSpatialStartRequest,
  type SpatialCapabilities, type SpatialPermission, type SpatialProvider, type SpatialStartResult,
} from "@nyc-tron/core/spatial-provider";
import {
  allPermissionsUnsupported, androidPermissionsFor, androidXrSpatialPermissions, capabilitiesFromNative,
  permissionStatesFromNative, sessionEventFromNative, startFallbackFromNative,
} from "./mapping.ts";
import type { AndroidXrNative } from "./native-records.ts";

export interface AndroidXrProviderOptions {
  /** Shown in `details.runtime` when there is no native module. */
  readonly runtime?: string;
}

function unavailable(runtime: string, error?: unknown): SpatialCapabilities {
  return {
    platform: "android-xr",
    available: false,
    modes: [],
    reason: error === undefined ? "not-this-platform" : "unknown",
    permissions: allPermissionsUnsupported(),
    details: error === undefined
      ? { runtime }
      : { runtime, error: error instanceof Error ? error.message : String(error) },
  };
}

export function createAndroidXrProvider(native: AndroidXrNative | null, options: AndroidXrProviderOptions = {}): SpatialProvider {
  const runtime = options.runtime ?? (native ? "android" : "no-native-module");
  let running: { id: string } | null = null;
  let counter = 0;

  const readPermissions = async (requested: readonly SpatialPermission[]) => {
    if (!native) return allPermissionsUnsupported(requested);
    const names = androidPermissionsFor(requested);
    const records = names.length > 0 ? await native.permissionStates(names) : [];
    return permissionStatesFromNative(requested, records);
  };

  return {
    platform: "android-xr",

    async detect() {
      if (!native) return unavailable(runtime);
      try {
        const detection = await native.detect();
        const permissions = await readPermissions(androidXrSpatialPermissions);
        return capabilitiesFromNative(detection, permissions);
      } catch (error) {
        return unavailable(runtime, error);
      }
    },

    async requestPermissions(permissions) {
      if (!native) return allPermissionsUnsupported(permissions);
      const names = androidPermissionsFor(permissions);
      const records = names.length > 0 ? await native.requestPermissions(names) : [];
      return permissionStatesFromNative(permissions, records);
    },

    async start(request): Promise<SpatialStartResult> {
      validateSpatialStartRequest(request);
      if (!native) return { kind: "fallback", reason: "not-this-platform" };
      if (running) return { kind: "fallback", reason: "busy", message: `Session ${running.id} is running` };

      const required = request.requiredPermissions ?? [];
      if (required.length > 0) {
        const states = await readPermissions(required);
        const missing = missingSpatialPermissions(required, states);
        if (missing.length > 0) {
          return { kind: "fallback", reason: "permission-denied", message: `Not granted: ${missing.join(", ")}` };
        }
      }

      let result;
      try {
        result = await native.startSession(request.mode, request.panel?.width ?? null, request.panel?.height ?? null);
      } catch (error) {
        return { kind: "fallback", reason: "start-failed", message: error instanceof Error ? error.message : String(error) };
      }
      const fallback = startFallbackFromNative(result);
      if (fallback) return fallback;

      const id = `android-xr-${++counter}`;
      const token = { id };
      running = token;
      const session = createSpatialSession({
        id,
        platform: "android-xr",
        mode: request.mode,
        endNative: () => native.endSession(),
      });
      const subscription = native.addListener("session", payload => {
        const event = sessionEventFromNative(payload);
        if (event) session.emit(event);
      });
      session.subscribe(snapshot => {
        if (snapshot.state !== "ended" && snapshot.state !== "lost") return;
        subscription.remove();
        if (running === token) running = null;
      });
      session.emit({ type: "started" });
      return { kind: "started", session };
    },
  };
}
