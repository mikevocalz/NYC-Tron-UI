// The Meta Quest (Horizon OS) SpatialProvider. Platform-neutral: it talks to
// the native module through QuestNative, so node tests run it with a fake and
// index.native.ts binds the real Expo Modules 2 object.
import {
  createSpatialSession, missingSpatialPermissions, validateSpatialStartRequest,
  type SpatialCapabilities, type SpatialMode, type SpatialPermission, type SpatialPermissionState,
  type SpatialProvider, type SpatialSession, type SpatialSessionEvent, type SpatialStartRequest, type SpatialStartResult,
} from "@nyc-tron/core/spatial-provider";
import { questCapabilities, unavailable } from "./capabilities.ts";
import type { AppStateEvent, NativeSubscription, OpenXrProbe, PanelEvent, QuestNative } from "./native-contract.ts";
import { androidPermissionNames, questPermissionStates, questPermissions } from "./permissions.ts";

/**
 * The app's immersive route. On Quest, immersive rendering belongs to Viro
 * (its VRActivity carries com.oculus.intent.category.VR and owns the OpenXR
 * session); this package never starts a second renderer. `enter` resolves
 * once the immersive activity is up and rejects if it could not start.
 * `onExit` reports an exit the app did not ask for (the user quit from the
 * Meta menu, the system finished the activity) and returns an unsubscribe.
 */
export interface QuestImmersiveHost {
  enter(mode: "immersive-vr" | "immersive-ar"): Promise<void>;
  exit(): Promise<void>;
  onExit(callback: () => void): () => void;
}

export interface QuestSpatialProviderOptions {
  /** Without a host, immersive modes are not reported and start() falls back. */
  readonly immersiveHost?: QuestImmersiveHost;
}

/** Window sessions also report panel focus. Focus loss is not a pause. */
export interface QuestWindowSession extends SpatialSession {
  isFocused(): boolean;
  onFocusChange(listener: (focused: boolean) => void): () => void;
}

export function isQuestWindowSession(session: SpatialSession): session is QuestWindowSession {
  return session.platform === "quest" && session.mode === "window" &&
    typeof (session as Partial<QuestWindowSession>).onFocusChange === "function";
}

type Emitting = SpatialSession & { emit(event: SpatialSessionEvent): void };

let sessionCounter = 0;
const nextSessionId = () => `quest-${Date.now().toString(36)}-${++sessionCounter}`;

/** Panel event -> session event. `focus`/`blur` and `created` before start are handled by the caller. */
export function panelEventToSessionEvent(event: PanelEvent): SpatialSessionEvent | null {
  switch (event.type) {
    case "created": return { type: "started" };
    case "resumed": return { type: "resumed" };
    case "paused": return { type: "paused", reason: "hidden" };
    case "closed": return { type: "ended", reason: event.reason === "app" ? "app" : "user" };
    case "destroyed": return { type: "lost", reason: "panel-destroyed" };
    default: return null;
  }
}

export function appEventToSessionEvent(event: AppStateEvent): SpatialSessionEvent {
  return event.type === "background" ? { type: "paused", reason: "app-background" } : { type: "resumed" };
}

export function createQuestSpatialProvider(native: QuestNative | null, options: QuestSpatialProviderOptions = {}): SpatialProvider {
  const host = options.immersiveHost;
  // A start in flight counts as busy, so two quick taps cannot open two sessions.
  let active: SpatialSession | "starting" | null = null;

  async function probe(): Promise<OpenXrProbe | null> {
    try {
      return await native!.probeOpenXr();
    } catch {
      return null;
    }
  }

  async function detect(): Promise<SpatialCapabilities> {
    if (native === null) return unavailable("runtime-missing", { nativeModule: false });
    const signals = native.readSignals();
    // The probe talks to the OpenXR runtime broker; skip it off Horizon OS.
    const openXr = signals.horizonOs ? await probe() : null;
    const permissionFacts = signals.horizonOs ? native.permissionFacts(androidPermissionNames(questPermissions)) : [];
    return questCapabilities({ signals, openXr, permissionFacts, immersiveHost: host !== undefined });
  }

  async function requestPermissions(permissions: readonly SpatialPermission[]): Promise<Partial<Record<SpatialPermission, SpatialPermissionState>>> {
    if (native === null) return Object.fromEntries(permissions.map(p => [p, "unsupported"]));
    const signals = native.readSignals();
    if (!signals.horizonOs) return Object.fromEntries(permissions.map(p => [p, "unsupported"]));
    const facts = await native.requestPermissions(androidPermissionNames(permissions));
    return questPermissionStates(permissions, facts, signals.featureHeadTracking, true);
  }

  /** Forwards whole-app foreground/background into the session until it ends. */
  function followApp(session: Emitting): NativeSubscription {
    return native!.addListener("app", event => session.emit(appEventToSessionEvent(event)));
  }

  function untilTerminal(session: SpatialSession, cleanup: () => void): void {
    const unsubscribe = session.subscribe(snapshot => {
      if (snapshot.state !== "ended" && snapshot.state !== "lost") return;
      unsubscribe();
      cleanup();
      if (active === session) active = null;
    });
  }

  async function startWindow(request: SpatialStartRequest): Promise<SpatialStartResult> {
    const id = nextSessionId();
    const panel = request.panel!;
    const session = createSpatialSession({ id, platform: "quest", mode: "window", endNative: () => native!.closePanel(id).then(() => undefined) });
    let focused = false;
    const focusListeners = new Set<(focused: boolean) => void>();
    const panelSubscription = native!.addListener("panel", event => {
      if (event.sessionId !== id) return;
      if (event.type === "focus" || event.type === "blur") {
        focused = event.type === "focus";
        for (const listener of [...focusListeners]) listener(focused);
        return;
      }
      const mapped = panelEventToSessionEvent(event);
      if (mapped) session.emit(mapped);
    });
    const appSubscription = followApp(session);
    const windowSession: QuestWindowSession & Emitting = Object.assign(session, {
      isFocused: () => focused,
      onFocusChange(listener: (focused: boolean) => void) {
        focusListeners.add(listener);
        return () => { focusListeners.delete(listener); };
      },
    });
    active = windowSession;
    untilTerminal(windowSession, () => {
      panelSubscription.remove();
      appSubscription.remove();
      focusListeners.clear();
    });
    let opened = false;
    try {
      opened = await native!.openPanel({ sessionId: id, panelId: panel.id, role: panel.role });
    } catch {
      opened = false;
    }
    if (!opened) {
      session.emit({ type: "lost", reason: "panel-launch-failed" });
      return { kind: "fallback", reason: "start-failed", message: "Horizon OS did not open the panel activity." };
    }
    return { kind: "started", session: windowSession };
  }

  async function startImmersive(mode: "immersive-vr" | "immersive-ar", immersive: QuestImmersiveHost): Promise<SpatialStartResult> {
    const id = nextSessionId();
    const session = createSpatialSession({ id, platform: "quest", mode, endNative: () => immersive.exit() });
    const stopExit = immersive.onExit(() => session.emit({ type: "ended", reason: "user" }));
    const appSubscription = followApp(session);
    active = session;
    untilTerminal(session, () => {
      stopExit();
      appSubscription.remove();
    });
    try {
      await immersive.enter(mode);
    } catch (error) {
      session.emit({ type: "lost", reason: "immersive-enter-failed" });
      return { kind: "fallback", reason: "start-failed", message: error instanceof Error ? error.message : String(error) };
    }
    const state = session.snapshot().state;
    if (state === "ended" || state === "lost") {
      // The user left the immersive activity before enter() resolved.
      return { kind: "fallback", reason: "start-failed", message: "The immersive session ended while it was starting." };
    }
    session.emit({ type: "started" });
    return { kind: "started", session };
  }

  async function start(request: SpatialStartRequest): Promise<SpatialStartResult> {
    validateSpatialStartRequest(request);
    if (active !== null) return { kind: "fallback", reason: "busy" };
    active = "starting";
    try {
      const result = await startChecked(request);
      if (active === "starting") active = null;
      return result;
    } catch (error) {
      if (active === "starting") active = null;
      throw error;
    }
  }

  async function startChecked(request: SpatialStartRequest): Promise<SpatialStartResult> {
    const capabilities = await detect();
    if (!capabilities.available) return { kind: "fallback", reason: capabilities.reason ?? "unknown" };
    const mode: SpatialMode = request.mode;
    if (!capabilities.modes.includes(mode)) {
      const message = (mode === "immersive-vr" || mode === "immersive-ar") && host === undefined
        ? "No immersive host: pass the app's Viro route as immersiveHost."
        : undefined;
      return { kind: "fallback", reason: "mode-unsupported", ...(message ? { message } : {}) };
    }
    const missing = missingSpatialPermissions(request.requiredPermissions ?? [], capabilities.permissions);
    if (missing.length > 0) {
      return { kind: "fallback", reason: "permission-denied", message: `Not granted: ${missing.join(", ")}` };
    }
    if (mode === "window") return startWindow(request);
    if ((mode === "immersive-vr" || mode === "immersive-ar") && host !== undefined) return startImmersive(mode, host);
    return { kind: "fallback", reason: "mode-unsupported" };
  }

  return { platform: "quest", detect, requestPermissions, start };
}

/** The provider on a platform that is not Horizon OS (web, iOS). */
export function notThisPlatformQuestProvider(details: SpatialCapabilities["details"]): SpatialProvider {
  return {
    platform: "quest",
    detect: async () => unavailable("not-this-platform", details),
    requestPermissions: async permissions => Object.fromEntries(permissions.map(p => [p, "unsupported" as const])),
    async start(request) {
      validateSpatialStartRequest(request);
      return { kind: "fallback", reason: "not-this-platform" };
    },
  };
}
