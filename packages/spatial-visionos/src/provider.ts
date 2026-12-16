// The visionOS SpatialProvider over the NYCTronSpatialVisionOS module. The
// module is passed in, so the default (web) entry, the native entry and node
// tests share this file; with no module every call reports
// not-this-platform.
import {
  createSpatialSession,
  missingSpatialPermissions,
  validateSpatialStartRequest,
  type SpatialCapabilities,
  type SpatialPermission,
  type SpatialPermissionState,
  type SpatialProvider,
  type SpatialSession,
  type SpatialStartRequest,
  type SpatialStartResult,
} from "@nyc-tron/core/spatial-provider";
import {
  allSpatialPermissions,
  arkitPermissionsOutsideImmersion,
  reduceNativeEvent,
  toCapabilities,
  toOpenRequest,
  toPermissionStates,
  toStartFallback,
  type SessionPhases,
} from "./mapping.ts";
import { toNativeEvent, toOpenResult, toPermissions, toProbe, type NativeEvent, type NativeOpenRequest } from "./payload.ts";

export interface NativeSubscription { remove(): void }

/** The JS face of ios/Module/NYCTronSpatialVisionOSModule.swift. */
export interface VisionOSNativeModule {
  probe(): Promise<unknown>;
  queryPermissions(names: readonly string[]): Promise<unknown>;
  requestPermissions(names: readonly string[]): Promise<unknown>;
  open(request: NativeOpenRequest): Promise<unknown>;
  close(sessionId: string): Promise<void>;
  addListener(eventName: "event", listener: (payload: unknown) => void): NativeSubscription;
}

type PermissionStates = Readonly<Partial<Record<SpatialPermission, SpatialPermissionState>>>;

let sessionCounter = 0;
const nextSessionId = () => `visionos-${Date.now().toString(36)}-${(sessionCounter += 1)}`;
const unsupported = (permissions: readonly SpatialPermission[]): PermissionStates =>
  Object.fromEntries(permissions.map(p => [p, "unsupported" as const]));
const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

export function createVisionOSProvider(native: VisionOSNativeModule | null): SpatialProvider {
  let active: SpatialSession | null = null;

  async function detect(): Promise<SpatialCapabilities> {
    if (!native) return toCapabilities(null, []);
    try {
      const probe = toProbe(await native.probe());
      if (!probe?.isVisionOS) return toCapabilities(probe, []);
      const permissions = toPermissions(await native.queryPermissions(allSpatialPermissions));
      return toCapabilities(probe, permissions);
    } catch (error) {
      return { platform: "visionos", available: false, modes: [], reason: "unknown", permissions: {}, details: { error: errorText(error) } };
    }
  }

  async function permissionStates(permissions: readonly SpatialPermission[], prompt: boolean): Promise<PermissionStates> {
    if (!native || permissions.length === 0) return unsupported(permissions);
    const reports = toPermissions(await (prompt ? native.requestPermissions(permissions) : native.queryPermissions(permissions)));
    return { ...unsupported(permissions), ...toPermissionStates(reports) };
  }

  async function requestPermissions(permissions: readonly SpatialPermission[]): Promise<PermissionStates> {
    return permissionStates(permissions, true);
  }

  async function start(request: SpatialStartRequest): Promise<SpatialStartResult> {
    validateSpatialStartRequest(request);
    if (active) return { kind: "fallback", reason: "busy", message: "A visionOS session is already running" };
    const capabilities = await detect();
    if (!native || !capabilities.available) return { kind: "fallback", reason: capabilities.reason ?? "unknown" };
    if (!capabilities.modes.includes(request.mode)) return { kind: "fallback", reason: "mode-unsupported" };

    const outsideImmersion = arkitPermissionsOutsideImmersion(request);
    if (outsideImmersion.length > 0) {
      return { kind: "fallback", reason: "feature-missing",
        message: `visionOS delivers ${outsideImmersion.join(", ")} only inside an immersive space` };
    }

    const required = request.requiredPermissions ?? [];
    let states = await permissionStates(required, false);
    const undecided = required.filter(p => states[p] === "prompt");
    if (undecided.length > 0) states = { ...states, ...(await permissionStates(undecided, true)) };
    const missing = missingSpatialPermissions(required, states);
    if (missing.length > 0) {
      const reason = missing.some(p => states[p] === "unsupported") ? "feature-missing" : "permission-denied";
      return { kind: "fallback", reason, message: `Missing: ${missing.join(", ")}` };
    }

    return open(native, request);
  }

  async function open(module: VisionOSNativeModule, request: SpatialStartRequest): Promise<SpatialStartResult> {
    const id = nextSessionId();
    // Scene phase events can arrive before open() resolves; hold them.
    let deliver: ((event: NativeEvent) => void) | null = null;
    const early: NativeEvent[] = [];
    const subscription = module.addListener("event", payload => {
      const event = toNativeEvent(payload);
      if (!event) return;
      if (deliver) deliver(event);
      else early.push(event);
    });

    let fallback;
    try {
      fallback = toStartFallback(toOpenResult(await module.open(toOpenRequest(id, request))));
    } catch (error) {
      fallback = { kind: "fallback" as const, reason: "start-failed" as const, message: errorText(error) };
    }
    if (fallback) {
      subscription.remove();
      return fallback;
    }

    const session = createSpatialSession({
      id,
      platform: "visionos",
      mode: request.mode,
      endNative: () => module.close(id),
    });
    active = session;
    session.subscribe(snapshot => {
      if (snapshot.state !== "ended" && snapshot.state !== "lost") return;
      subscription.remove();
      if (active === session) active = null;
    });

    let phases: SessionPhases = { session: "active", main: "active" };
    deliver = event => {
      const outcome = reduceNativeEvent(id, phases, event);
      phases = outcome.phases;
      if (outcome.closeScene) module.close(id).catch(() => undefined);
      if (outcome.event) session.emit(outcome.event);
    };
    session.emit({ type: "started" });
    for (const event of early.splice(0)) deliver(event);
    return { kind: "started", session };
  }

  return { platform: "visionos", detect, requestPermissions, start };
}
