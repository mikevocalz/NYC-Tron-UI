/**
 * Provider for apps whose immersive scene is a ViroReact navigator
 * (@reactvision/react-viro 3.3.x on the Expo 58 / React Native 0.88 stack).
 *
 * Viro owns rendering on Quest and PICO (VRActivity over OpenXR), on Android
 * XR and on visionOS (its ImmersiveSpace). This provider does not import Viro:
 * the app passes Viro's own platform flags, so a web or phone bundle that
 * never installs Viro still loads. The app also passes a host that mounts and
 * unmounts its navigator, because only the app knows which scene to show.
 */
import {
  createSpatialSession, validateSpatialStartRequest,
  type SpatialCapabilities, type SpatialMode, type SpatialProvider, type SpatialStartRequest, type SpatialStartResult,
} from "@nyc-tron/core/spatial-provider";

/**
 * The flags `@reactvision/react-viro` exports from `components/Utilities/ViroPlatform`
 * (same names): `import * as Viro from "@reactvision/react-viro"` satisfies it.
 */
export interface ViroPlatformFlags {
  readonly isXRHeadset: boolean;
  readonly isVisionOS: boolean | (() => boolean);
  readonly isMetaHorizonXR?: boolean;
  readonly isPico?: boolean;
  readonly hasOpenXRSupport?: boolean;
  readonly isWeb?: boolean;
}

/** App-owned navigator mount. `enter` resolves once Viro's scene is showing. */
export interface ViroImmersiveHost {
  enter(mode: "immersive-vr" | "immersive-ar"): Promise<void>;
  exit(): Promise<void>;
  /** Called when the user leaves the scene through system UI (Quest panel return, Digital Crown). */
  onExit(listener: () => void): () => void;
  /** Optional: AppState-style pause/resume from the host. */
  onVisibility?(listener: (visible: boolean) => void): () => void;
}

export interface ViroProviderOptions {
  readonly viro: ViroPlatformFlags;
  readonly host: ViroImmersiveHost;
  /** Set only when the app's Viro scene uses passthrough (ViroARScene or Quest passthrough). */
  readonly supportsPassthrough?: boolean;
}

/** Which modes Viro can present, from its own flags. Pure; tested. */
export function viroModes(flags: ViroPlatformFlags, supportsPassthrough: boolean): SpatialMode[] {
  const vision = typeof flags.isVisionOS === "function" ? flags.isVisionOS() : flags.isVisionOS;
  if (flags.isWeb === true) return [];
  if (vision) return supportsPassthrough ? ["immersive-vr", "immersive-ar"] : ["immersive-vr"];
  if (flags.isXRHeadset && flags.hasOpenXRSupport !== false) return supportsPassthrough ? ["immersive-vr", "immersive-ar"] : ["immersive-vr"];
  return [];
}

let nextId = 0;

export function createViroProvider(options: ViroProviderOptions): SpatialProvider {
  let active: ReturnType<typeof createSpatialSession> | null = null;
  const detect = async (): Promise<SpatialCapabilities> => {
    const f = options.viro;
    const modes = viroModes(f, options.supportsPassthrough === true);
    const vision = typeof f.isVisionOS === "function" ? f.isVisionOS() : f.isVisionOS;
    const details = {
      isXRHeadset: f.isXRHeadset, isVisionOS: vision, isMetaHorizonXR: f.isMetaHorizonXR === true,
      isPico: f.isPico === true, hasOpenXRSupport: f.hasOpenXRSupport === true, isWeb: f.isWeb === true,
    };
    return modes.length
      ? { platform: "viro", available: true, modes, permissions: {}, details }
      : { platform: "viro", available: false, modes, permissions: {}, details,
          reason: f.isXRHeadset && f.hasOpenXRSupport === false ? "runtime-missing" : "not-this-platform" };
  };
  return {
    platform: "viro",
    detect,
    // Viro asks for hand tracking and scene data itself when its OpenXR or
    // ARKit session starts; the provider cannot pre-grant them.
    async requestPermissions(permissions) {
      return Object.fromEntries(permissions.map(p => [p, "unsupported" as const]));
    },
    async start(request: SpatialStartRequest): Promise<SpatialStartResult> {
      validateSpatialStartRequest(request);
      const caps = await detect();
      if (!caps.available) return { kind: "fallback", reason: caps.reason ?? "not-this-platform" };
      if (!caps.modes.includes(request.mode)) return { kind: "fallback", reason: "mode-unsupported" };
      if (active && (active.snapshot().state === "active" || active.snapshot().state === "paused" || active.snapshot().state === "starting")) {
        return { kind: "fallback", reason: "busy" };
      }
      const mode = request.mode as "immersive-vr" | "immersive-ar";
      let leaving = false;
      const offs: Array<() => void> = [];
      const release = () => { for (const off of offs.splice(0)) off(); };
      const session = createSpatialSession({
        id: "viro-" + ++nextId, platform: "viro", mode,
        endNative: async () => {
          leaving = true;
          try {
            await options.host.exit();
            release();
          } catch (error) {
            leaving = false;
            throw error;
          }
        },
      });
      offs.push(options.host.onExit(() => {
        if (leaving) return;
        release();
        session.emit({ type: "ended", reason: "user" });
      }));
      if (options.host.onVisibility) {
        offs.push(options.host.onVisibility(visible =>
          session.emit(visible ? { type: "resumed" } : { type: "paused", reason: "app-background" })));
      }
      active = session;
      try {
        await options.host.enter(mode);
      } catch (error) {
        if (active === session) active = null;
        release();
        return { kind: "fallback", reason: "start-failed", message: error instanceof Error ? error.message : String(error) };
      }
      if (session.snapshot().state === "ended") return { kind: "fallback", reason: "start-failed" };
      session.emit({ type: "started" });
      return { kind: "started", session };
    },
  };
}
